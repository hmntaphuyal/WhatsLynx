"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const node_path_1 = __importDefault(require("node:path"));
const types_1 = require("../shared/types");
const app_identity_1 = require("./app-identity");
const settings_store_1 = require("./settings-store");
const security_1 = require("./security");
const window_1 = require("./window");
const tray_1 = require("./tray");
let settingsStore;
let isQuitting = false;
let hasUnread = false;
// Must be called before app is ready. Used only for minimal/CI/container debugging.
if (process.platform === 'linux' && process.env.WHATSLYNX_DISABLE_GPU === '1') {
    electron_1.app.disableHardwareAcceleration();
}
// Set the Windows AppUserModelID before app.whenReady() and before any
// BrowserWindow exists. This is required for correct Shell/Taskbar branding.
(0, app_identity_1.configureAppIdentity)();
function getDesktopEnv() {
    return process.env.XDG_CURRENT_DESKTOP || process.env.DESKTOP_SESSION || 'Unknown';
}
function buildAboutInfo() {
    return {
        name: types_1.APP_NAME,
        version: electron_1.app.getVersion(),
        description: types_1.APP_DESCRIPTION,
        developer: types_1.APP_DEVELOPER,
        license: types_1.APP_LICENSE,
        repository: types_1.APP_REPO,
        // homepage intentionally omitted until an official website is configured
        disclaimer: 'WhatsLynx is an independent desktop application and is not affiliated with, endorsed by, or sponsored by WhatsApp or Meta. WhatsApp is a trademark of its respective owner.',
        electron: process.versions.electron,
        chrome: process.versions.chrome,
        node: process.versions.node,
        platform: `${process.platform} ${process.arch}`,
        desktopEnv: getDesktopEnv()
    };
}
function setAppMenu() {
    const template = [
        {
            label: 'File',
            submenu: [
                {
                    label: 'Settings',
                    accelerator: 'CmdOrCtrl+,',
                    click: () => (0, window_1.openSettingsWindow)()
                },
                { type: 'separator' },
                {
                    label: 'Reload WhatsApp',
                    accelerator: 'CmdOrCtrl+R',
                    click: () => (0, window_1.reloadMainWindow)(false)
                },
                {
                    label: 'Hard Reload',
                    accelerator: 'CmdOrCtrl+Shift+R',
                    click: () => (0, window_1.reloadMainWindow)(true)
                },
                { type: 'separator' },
                {
                    label: 'Quit',
                    accelerator: 'CmdOrCtrl+Q',
                    click: () => void requestQuit()
                }
            ]
        },
        {
            label: 'View',
            submenu: [
                { role: 'resetZoom', accelerator: 'CmdOrCtrl+0' },
                { role: 'zoomIn', accelerator: 'CmdOrCtrl+=' },
                { role: 'zoomIn', accelerator: 'CmdOrCtrl+Plus', visible: false },
                { role: 'zoomOut', accelerator: 'CmdOrCtrl+-' },
                { type: 'separator' },
                { role: 'togglefullscreen', accelerator: 'F11' }
            ]
        },
        {
            label: 'Window',
            submenu: [
                {
                    label: 'Close Window',
                    accelerator: 'CmdOrCtrl+W',
                    click: () => {
                        const focused = electron_1.BrowserWindow.getFocusedWindow();
                        if (!focused)
                            return;
                        if (focused === window_1.windows.mainWindow) {
                            handleMainWindowCloseRequest();
                        }
                        else {
                            focused.close();
                        }
                    }
                },
                { role: 'minimize' }
            ]
        },
        {
            label: 'Help',
            submenu: [
                {
                    label: 'About WhatsLynx',
                    click: () => {
                        const win = (0, window_1.openAboutWindow)();
                        if (!win.isVisible())
                            win.show();
                        win.focus();
                    }
                },
                {
                    label: 'Project on GitHub',
                    click: () => void electron_1.shell.openExternal(types_1.APP_REPO)
                },
                {
                    label: 'Report an Issue',
                    click: () => void electron_1.shell.openExternal(`${types_1.APP_REPO}/issues`)
                }
            ]
        }
    ];
    const menu = electron_1.Menu.buildFromTemplate(template);
    electron_1.Menu.setApplicationMenu(menu);
}
function broadcastSettings() {
    const settings = settingsStore.get();
    for (const win of [window_1.windows.mainWindow, window_1.windows.settingsWindow, window_1.windows.aboutWindow]) {
        if (win && !win.isDestroyed()) {
            win.webContents.send('settings:changed', settings);
        }
    }
}
function applyStartupSetting(enabled) {
    // XDG autostart integration via Electron; works on common Linux desktop environments.
    // Electron 45 removed `openAsHidden` from LoginItemSettings on Linux.
    const settings = settingsStore.get();
    void settings; // retained for future platform-specific startup behavior
    electron_1.app.setLoginItemSettings({ openAtLogin: enabled });
}
function wireIpc() {
    electron_1.ipcMain.handle('settings:get', () => settingsStore.get());
    electron_1.ipcMain.handle('settings:update', (_event, patch) => {
        const next = settingsStore.update(patch ?? {});
        (0, window_1.applySettingsToWindows)(next);
        applyStartupSetting(next.launchAtStartup);
        broadcastSettings();
        return next;
    });
    electron_1.ipcMain.handle('settings:reset', () => {
        const next = settingsStore.reset();
        (0, window_1.applySettingsToWindows)(next);
        applyStartupSetting(next.launchAtStartup);
        broadcastSettings();
        return next;
    });
    electron_1.ipcMain.handle('app:get-about', () => buildAboutInfo());
    electron_1.ipcMain.handle('app:open-external', async (_event, url) => {
        if (typeof url !== 'string')
            return { ok: false };
        await (0, security_1.openExternalSafely)(url, window_1.windows.mainWindow ?? undefined);
        return { ok: true };
    });
    electron_1.ipcMain.handle('app:open-settings', () => {
        (0, window_1.openSettingsWindow)();
    });
    electron_1.ipcMain.handle('app:open-about', () => {
        (0, window_1.openAboutWindow)();
    });
    electron_1.ipcMain.handle('app:reload', () => {
        (0, window_1.reloadMainWindow)(false);
    });
    electron_1.ipcMain.handle('app:clear-session', async () => {
        await (0, window_1.clearWhatsAppSession)();
        (0, window_1.reloadMainWindow)(true);
        return { ok: true };
    });
    electron_1.ipcMain.handle('app:logout', async () => {
        await (0, window_1.clearWhatsAppSession)();
        if (window_1.windows.mainWindow && !window_1.windows.mainWindow.isDestroyed()) {
            await window_1.windows.mainWindow.loadURL(types_1.WHATSAPP_URL);
        }
        return { ok: true };
    });
    electron_1.ipcMain.handle('app:quit', async () => {
        await requestQuit();
    });
    electron_1.ipcMain.handle('app:show-main', () => {
        (0, window_1.showMainWindow)();
    });
}
function handleMainWindowCloseRequest() {
    const win = window_1.windows.mainWindow;
    if (!win)
        return;
    const settings = settingsStore.get();
    if (!isQuitting && settings.closeToTray) {
        win.hide();
        return;
    }
    win.close();
}
async function requestQuit() {
    const settings = settingsStore.get();
    if (settings.confirmBeforeQuit) {
        const ok = await (0, window_1.confirmQuit)(window_1.windows.mainWindow);
        if (!ok)
            return;
    }
    isQuitting = true;
    electron_1.app.quit();
}
function wireMainWindowEvents(win) {
    win.on('close', (event) => {
        const settings = settingsStore.get();
        if (!isQuitting && settings.closeToTray) {
            event.preventDefault();
            win.hide();
            return;
        }
    });
    win.webContents.on('page-title-updated', (_event, title) => {
        // WhatsApp Web typically uses "(n) WhatsApp" or similar when unread.
        const match = title.match(/\((\d+)\)/);
        const count = match ? parseInt(match[1], 10) : 0;
        hasUnread = count > 0;
        (0, tray_1.setTrayUnreadBadge)(hasUnread);
        electron_1.app.setBadgeCount?.(count);
        win.setTitle(title.includes(types_1.APP_NAME) ? title : `${title} - ${types_1.APP_NAME}`);
    });
    win.webContents.on('focus', () => {
        hasUnread = false;
        (0, tray_1.setTrayUnreadBadge)(false);
    });
    win.webContents.setWindowOpenHandler(({ url }) => {
        // handled globally in security.ts, but keep a defensive fallback
        if ((0, security_1.isAllowedWhatsAppUrl)(url))
            return { action: 'deny' };
        void (0, security_1.openExternalSafely)(url, win);
        return { action: 'deny' };
    });
    // Handle file downloads with a save dialog.
    win.webContents.session.on('will-download', async (event, item) => {
        const defaultPath = node_path_1.default.join(electron_1.app.getPath('downloads'), item.getFilename());
        const { canceled, filePath } = await electron_1.dialog.showSaveDialog(win, {
            title: 'Save file',
            defaultPath
        });
        if (canceled || !filePath) {
            item.cancel();
            return;
        }
        item.setSavePath(filePath);
    });
}
function wireDisplayMediaHandling() {
    const ses = (0, window_1.getSession)();
    ses.setDisplayMediaRequestHandler((_request, callback) => {
        // Deny by default; WhatsApp Web screen sharing support varies and requires explicit UX.
        // Returning without streams denies the request.
        callback({});
    });
}
function logRuntimeVersions() {
    console.info('[runtime] Electron:', process.versions.electron);
    console.info('[runtime] Chromium:', process.versions.chrome);
    console.info('[runtime] Node:', process.versions.node);
}
async function createApp() {
    settingsStore = new settings_store_1.SettingsStore();
    (0, security_1.configureAppSecurity)(() => window_1.windows.mainWindow);
    // App identity is configured at module startup, before any BrowserWindow.
    logRuntimeVersions();
    if (process.platform === 'linux') {
        // Align Linux desktop identity: executable/desktop file name, WM_CLASS,
        // StartupWMClass, and Electron desktop name all use "whatslynx".
        if (typeof electron_1.app.setDesktopName === 'function') {
            electron_1.app.setDesktopName('whatslynx');
        }
        electron_1.app.commandLine.appendSwitch('class', 'whatslynx');
        electron_1.app.commandLine.appendSwitch('name', 'whatslynx');
    }
    wireIpc();
    setAppMenu();
    wireDisplayMediaHandling();
    const settings = settingsStore.get();
    // Expose settings getter for session permission handler.
    global.__whatslynxGetSettings = () => settingsStore.get();
    const win = (0, window_1.createMainWindow)(settings, { hidden: settings.startMinimized });
    wireMainWindowEvents(win);
    // Show window when not start-minimized; start-minimized still creates window for tray use.
    if (settings.startMinimized) {
        // Keep hidden; tray will allow showing.
    }
    (0, tray_1.createTray)({
        getMainWindow: () => window_1.windows.mainWindow,
        showMainWindow: () => (0, window_1.showMainWindow)(),
        hideMainWindow: () => (0, window_1.hideMainWindow)(),
        reload: () => (0, window_1.reloadMainWindow)(false),
        openSettings: () => (0, window_1.openSettingsWindow)(),
        openAbout: () => (0, window_1.openAboutWindow)(),
        quit: () => void requestQuit(),
        isCloseToTrayEnabled: () => settingsStore.get().closeToTray
    });
    applyStartupSetting(settings.launchAtStartup);
    // If WhatsApp requests notification permission, our handler allows it for the origin.
    // Also show a friendly native notification when app is ready in dev? No.
}
const gotLock = electron_1.app.requestSingleInstanceLock();
if (!gotLock) {
    electron_1.app.quit();
}
else {
    electron_1.app.on('second-instance', () => {
        const win = window_1.windows.mainWindow;
        if (win) {
            if (win.isMinimized())
                win.restore();
            win.show();
            win.focus();
        }
        else {
            (0, window_1.showMainWindow)();
        }
    });
    electron_1.app.whenReady().then(async () => {
        // Ensure the persistent session exists early.
        (0, window_1.getSession)();
        await createApp();
    }).catch((error) => {
        console.error('[main] Failed to start:', error);
        electron_1.dialog.showErrorBox('WhatsLynx failed to start', String(error));
        electron_1.app.quit();
    });
}
electron_1.app.on('activate', () => {
    if (window_1.windows.mainWindow)
        (0, window_1.showMainWindow)();
});
electron_1.app.on('before-quit', () => {
    isQuitting = true;
});
electron_1.app.on('window-all-closed', () => {
    // On Linux, keep app running only if tray behavior is intended; quitting is explicit.
    // But if no windows exist at all, quit.
    if (process.platform !== 'darwin') {
        electron_1.app.quit();
    }
});
//# sourceMappingURL=main.js.map
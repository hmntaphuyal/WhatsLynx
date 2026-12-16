import { app, BrowserWindow, dialog, ipcMain, Menu, shell, type MenuItemConstructorOptions } from 'electron';
import path from 'node:path';
import { APP_DESCRIPTION, APP_NAME, APP_REPO, APP_DEVELOPER, APP_LICENSE, WHATSAPP_URL, type AboutInfo, type SettingsPatch } from '../shared/types';
import { configureAppIdentity } from './app-identity';
import { SettingsStore } from './settings-store';
import { configureAppSecurity, isAllowedWhatsAppUrl, openExternalSafely } from './security';
import {
  applySettingsToWindows,
  clearWhatsAppSession,
  confirmQuit,
  createMainWindow,
  getSession,
  hideMainWindow,
  openAboutWindow,
  openSettingsWindow,
  reloadMainWindow,
  showMainWindow,
  windows
} from './window';
import { createTray, setTrayUnreadBadge } from './tray';

let settingsStore: SettingsStore;
let isQuitting = false;
let hasUnread = false;

// Must be called before app is ready. Used only for minimal/CI/container debugging.
if (process.platform === 'linux' && process.env.WHATSLYNX_DISABLE_GPU === '1') {
  app.disableHardwareAcceleration();
}

// Set the Windows AppUserModelID before app.whenReady() and before any
// BrowserWindow exists. This is required for correct Shell/Taskbar branding.
configureAppIdentity();

function getDesktopEnv(): string {
  return process.env.XDG_CURRENT_DESKTOP || process.env.DESKTOP_SESSION || 'Unknown';
}

function buildAboutInfo(): AboutInfo {
  return {
    name: APP_NAME,
    version: app.getVersion(),
    description: APP_DESCRIPTION,
    developer: APP_DEVELOPER,
    license: APP_LICENSE,
    repository: APP_REPO,
    // homepage intentionally omitted until an official website is configured
    disclaimer:
      'WhatsLynx is an independent desktop application and is not affiliated with, endorsed by, or sponsored by WhatsApp or Meta. WhatsApp is a trademark of its respective owner.',
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
    platform: `${process.platform} ${process.arch}`,
    desktopEnv: getDesktopEnv()
  };
}

function setAppMenu(): void {
  const template: MenuItemConstructorOptions[] = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Settings',
          accelerator: 'CmdOrCtrl+,',
          click: () => openSettingsWindow()
        },
        { type: 'separator' },
        {
          label: 'Reload WhatsApp',
          accelerator: 'CmdOrCtrl+R',
          click: () => reloadMainWindow(false)
        },
        {
          label: 'Hard Reload',
          accelerator: 'CmdOrCtrl+Shift+R',
          click: () => reloadMainWindow(true)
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
            const focused = BrowserWindow.getFocusedWindow();
            if (!focused) return;
            if (focused === windows.mainWindow) {
              handleMainWindowCloseRequest();
            } else {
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
            const win = openAboutWindow();
            if (!win.isVisible()) win.show();
            win.focus();
          }
        },
        {
          label: 'Project on GitHub',
          click: () => void shell.openExternal(APP_REPO)
        },
        {
          label: 'Report an Issue',
          click: () => void shell.openExternal(`${APP_REPO}/issues`)
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

function broadcastSettings(): void {
  const settings = settingsStore.get();
  for (const win of [windows.mainWindow, windows.settingsWindow, windows.aboutWindow]) {
    if (win && !win.isDestroyed()) {
      win.webContents.send('settings:changed', settings);
    }
  }
}

function applyStartupSetting(enabled: boolean): void {
  // XDG autostart integration via Electron; works on common Linux desktop environments.
  // Electron 45 removed `openAsHidden` from LoginItemSettings on Linux.
  const settings = settingsStore.get() as typeof settingsStore extends { get(): infer T } ? T & { openAsHidden?: boolean } : never;
  void settings; // retained for future platform-specific startup behavior
  app.setLoginItemSettings({ openAtLogin: enabled });
}

function wireIpc(): void {
  ipcMain.handle('settings:get', () => settingsStore.get());

  ipcMain.handle('settings:update', (_event, patch: SettingsPatch) => {
    const next = settingsStore.update(patch ?? {});
    applySettingsToWindows(next);
    applyStartupSetting(next.launchAtStartup);
    broadcastSettings();
    return next;
  });

  ipcMain.handle('settings:reset', () => {
    const next = settingsStore.reset();
    applySettingsToWindows(next);
    applyStartupSetting(next.launchAtStartup);
    broadcastSettings();
    return next;
  });

  ipcMain.handle('app:get-about', () => buildAboutInfo());

  ipcMain.handle('app:open-external', async (_event, url: string) => {
    if (typeof url !== 'string') return { ok: false };
    await openExternalSafely(url, windows.mainWindow ?? undefined);
    return { ok: true };
  });

  ipcMain.handle('app:open-settings', () => {
    openSettingsWindow();
  });

  ipcMain.handle('app:open-about', () => {
    openAboutWindow();
  });

  ipcMain.handle('app:reload', () => {
    reloadMainWindow(false);
  });

  ipcMain.handle('app:clear-session', async () => {
    await clearWhatsAppSession();
    reloadMainWindow(true);
    return { ok: true };
  });

  ipcMain.handle('app:logout', async () => {
    await clearWhatsAppSession();
    if (windows.mainWindow && !windows.mainWindow.isDestroyed()) {
      await windows.mainWindow.loadURL(WHATSAPP_URL);
    }
    return { ok: true };
  });

  ipcMain.handle('app:quit', async () => {
    await requestQuit();
  });

  ipcMain.handle('app:show-main', () => {
    showMainWindow();
  });
}

function handleMainWindowCloseRequest(): void {
  const win = windows.mainWindow;
  if (!win) return;
  const settings = settingsStore.get();
  if (!isQuitting && settings.closeToTray) {
    win.hide();
    return;
  }
  win.close();
}

async function requestQuit(): Promise<void> {
  const settings = settingsStore.get();
  if (settings.confirmBeforeQuit) {
    const ok = await confirmQuit(windows.mainWindow);
    if (!ok) return;
  }
  isQuitting = true;
  app.quit();
}


function wireMainWindowEvents(win: BrowserWindow): void {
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
    setTrayUnreadBadge(hasUnread);
    app.setBadgeCount?.(count);
    win.setTitle(title.includes(APP_NAME) ? title : `${title} - ${APP_NAME}`);
  });

  win.webContents.on('focus', () => {
    hasUnread = false;
    setTrayUnreadBadge(false);
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    // handled globally in security.ts, but keep a defensive fallback
    if (isAllowedWhatsAppUrl(url)) return { action: 'deny' };
    void openExternalSafely(url, win);
    return { action: 'deny' };
  });

  // Handle file downloads with a save dialog.
  win.webContents.session.on('will-download', async (event, item) => {
    const defaultPath = path.join(app.getPath('downloads'), item.getFilename());
    const { canceled, filePath } = await dialog.showSaveDialog(win, {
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

function wireDisplayMediaHandling(): void {
  const ses = getSession();
  ses.setDisplayMediaRequestHandler((_request, callback) => {
    // Deny by default; WhatsApp Web screen sharing support varies and requires explicit UX.
    // Returning without streams denies the request.
    callback({});
  });
}

function logRuntimeVersions(): void {
  console.info('[runtime] Electron:', process.versions.electron);
  console.info('[runtime] Chromium:', process.versions.chrome);
  console.info('[runtime] Node:', process.versions.node);
}

async function createApp(): Promise<void> {
  settingsStore = new SettingsStore();
  configureAppSecurity(() => windows.mainWindow);

  // App identity is configured at module startup, before any BrowserWindow.
  logRuntimeVersions();
  if (process.platform === 'linux') {
    // Align Linux desktop identity: executable/desktop file name, WM_CLASS,
    // StartupWMClass, and Electron desktop name all use "whatslynx".
    if (typeof (app as unknown as { setDesktopName?: (name: string) => void }).setDesktopName === 'function') {
      (app as unknown as { setDesktopName: (name: string) => void }).setDesktopName('whatslynx');
    }
    app.commandLine.appendSwitch('class', 'whatslynx');
    app.commandLine.appendSwitch('name', 'whatslynx');
  }

  wireIpc();
  setAppMenu();
  wireDisplayMediaHandling();

  const settings = settingsStore.get();
  // Expose settings getter for session permission handler.
  (global as unknown as { __whatslynxGetSettings?: () => typeof settings }).__whatslynxGetSettings = () => settingsStore.get();
  const win = createMainWindow(settings, { hidden: settings.startMinimized });
  wireMainWindowEvents(win);

  // Show window when not start-minimized; start-minimized still creates window for tray use.
  if (settings.startMinimized) {
    // Keep hidden; tray will allow showing.
  }

  createTray({
    getMainWindow: () => windows.mainWindow,
    showMainWindow: () => showMainWindow(),
    hideMainWindow: () => hideMainWindow(),
    reload: () => reloadMainWindow(false),
    openSettings: () => openSettingsWindow(),
    openAbout: () => openAboutWindow(),
    quit: () => void requestQuit(),
    isCloseToTrayEnabled: () => settingsStore.get().closeToTray
  });

  applyStartupSetting(settings.launchAtStartup);

  // If WhatsApp requests notification permission, our handler allows it for the origin.
  // Also show a friendly native notification when app is ready in dev? No.
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const win = windows.mainWindow;
    if (win) {
      if (win.isMinimized()) win.restore();
      win.show();
      win.focus();
    } else {
      showMainWindow();
    }
  });

  app.whenReady().then(async () => {
    // Ensure the persistent session exists early.
    getSession();
    await createApp();
  }).catch((error) => {
    console.error('[main] Failed to start:', error);
    dialog.showErrorBox('WhatsLynx failed to start', String(error));
    app.quit();
  });
}

app.on('activate', () => {
  if (windows.mainWindow) showMainWindow();
});

app.on('before-quit', () => {
  isQuitting = true;
});

app.on('window-all-closed', () => {
  // On Linux, keep app running only if tray behavior is intended; quitting is explicit.
  // But if no windows exist at all, quit.
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

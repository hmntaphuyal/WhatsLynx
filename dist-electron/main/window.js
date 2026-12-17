"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.windows = void 0;
exports.getSession = getSession;
exports.rendererDevUrl = rendererDevUrl;
exports.resolveRendererFile = resolveRendererFile;
exports.createMainWindow = createMainWindow;
exports.showMainWindow = showMainWindow;
exports.hideMainWindow = hideMainWindow;
exports.reloadMainWindow = reloadMainWindow;
exports.clearWhatsAppSession = clearWhatsAppSession;
exports.getMainWindowUrl = getMainWindowUrl;
exports.openSettingsWindow = openSettingsWindow;
exports.openAboutWindow = openAboutWindow;
exports.applySettingsToWindows = applySettingsToWindows;
exports.confirmQuit = confirmQuit;
const electron_1 = require("electron");
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const types_1 = require("../shared/types");
const app_icon_1 = require("./app-icon");
const security_1 = require("./security");
const user_agent_1 = require("./user-agent");
const window_state_1 = require("./window-state");
exports.windows = {
    mainWindow: null,
    settingsWindow: null,
    aboutWindow: null
};
// Keep the historical partition key so existing WhatsApp Web sessions remain valid.
// Intentional compatibility exception (not user-facing branding): renaming this would
// orphan existing local WhatsApp Web session data for users upgrading in place.
const PARTITION = 'persist:whatslinux';
let userAgentConfigured = false;
function configureSessionUserAgent(ses) {
    const chromeVersion = process.versions.chrome || '0.0.0.0';
    const ua = (0, user_agent_1.buildChromeUserAgent)(chromeVersion);
    if (!userAgentConfigured) {
        const before = ses.getUserAgent();
        ses.setUserAgent(ua);
        userAgentConfigured = true;
        console.info('[ua] Chromium version:', chromeVersion);
        console.info('[ua] Default UA:', before);
        console.info('[ua] Applied UA:', ua);
    }
    return ua;
}
function getSession() {
    const ses = electron_1.session.fromPartition(PARTITION);
    configureSessionUserAgent(ses);
    return ses;
}
function preloadPath() {
    // dist-electron/main/window.js -> ../../preload/preload.js
    return node_path_1.default.join(__dirname, '../preload/preload.js');
}
function rendererDevUrl(name) {
    if (electron_1.app.isPackaged || !process.env.VITE_DEV_SERVER_URL)
        return null;
    return `${process.env.VITE_DEV_SERVER_URL}/src/renderer/${name}/index.html`;
}
function resolveRendererFile(name) {
    // __dirname = <app>/dist-electron/main (source tree or app.asar).
    // Renderer build output is <app>/dist-renderer/src/renderer/<name>/index.html.
    const candidate = node_path_1.default.resolve(__dirname, '../../dist-renderer/src/renderer', name, 'index.html');
    if (!node_fs_1.default.existsSync(candidate)) {
        throw new Error(`Packaged ${name} renderer HTML is missing: ${candidate}`);
    }
    console.info(`[renderer] ${name} HTML:`, candidate);
    return candidate;
}
function rendererHtml(name) {
    const devUrl = rendererDevUrl(name);
    if (devUrl)
        return devUrl;
    return resolveRendererFile(name);
}
function applyTheme(mode) {
    electron_1.nativeTheme.themeSource = mode;
}
function createMainWindow(settings, opts = {}) {
    if (exports.windows.mainWindow && !exports.windows.mainWindow.isDestroyed())
        return exports.windows.mainWindow;
    const state = settings.restoreWindowSize ? (0, window_state_1.loadWindowState)() : { width: 1200, height: 800, isMaximized: false, isFullScreen: false };
    const ses = getSession();
    const whatsappUserAgent = configureSessionUserAgent(ses);
    (0, security_1.configurePermissionHandler)(ses, () => {
        const getter = global.__whatslynxGetSettings;
        return getter ? getter() : settings;
    });
    const win = new electron_1.BrowserWindow({
        width: state.width,
        height: state.height,
        x: state.x,
        y: state.y,
        minWidth: 420,
        minHeight: 500,
        show: false,
        title: types_1.APP_NAME,
        icon: (0, app_icon_1.resolveWindowIcon)(),
        autoHideMenuBar: true,
        backgroundColor: electron_1.nativeTheme.shouldUseDarkColors ? '#111b21' : '#f0f2f5',
        webPreferences: {
            preload: preloadPath(),
            session: ses,
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
            webSecurity: true,
            allowRunningInsecureContent: false,
            spellcheck: true
        }
    });
    exports.windows.mainWindow = win;
    (0, security_1.hardenWebContents)(win.webContents, () => exports.windows.mainWindow);
    win.webContents.setUserAgent(whatsappUserAgent);
    applyTheme(settings.theme);
    win.webContents.setZoomFactor(settings.zoomLevel);
    win.once('ready-to-show', () => {
        if (opts.hidden || settings.startMinimized)
            return;
        if (state.isFullScreen)
            win.setFullScreen(true);
        if (state.isMaximized)
            win.maximize();
        win.show();
    });
    win.on('close', () => {
        (0, window_state_1.saveWindowState)(win);
        // actual close-to-tray handling is wired from main.ts through event; default allow.
    });
    win.on('closed', () => {
        exports.windows.mainWindow = null;
    });
    win.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL) => {
        if (errorCode === -3)
            return; // aborted
        console.error('[main] Failed to load:', { errorCode, errorDescription, validatedURL });
    });
    win.webContents.on('did-finish-load', () => {
        const currentUrl = win.webContents.getURL();
        if (currentUrl.startsWith('https://web.whatsapp.com')) {
            console.info('[whatsapp] Loaded URL:', currentUrl);
            console.info('[whatsapp] Effective UA:', win.webContents.getUserAgent());
            console.info('[whatsapp] Versions:', {
                electron: process.versions.electron,
                chrome: process.versions.chrome,
                node: process.versions.node
            });
        }
    });
    void win.loadURL(settings.startUrl || types_1.WHATSAPP_URL).catch((error) => {
        console.error('[main] Failed to load WhatsApp Web URL:', error);
    });
    return win;
}
function showMainWindow() {
    const win = exports.windows.mainWindow;
    if (!win)
        return;
    if (win.isMinimized())
        win.restore();
    win.show();
    win.focus();
}
function hideMainWindow() {
    exports.windows.mainWindow?.hide();
}
function reloadMainWindow(ignoreCache = false) {
    const win = exports.windows.mainWindow;
    if (!win)
        return;
    if (ignoreCache)
        win.webContents.reloadIgnoringCache();
    else
        win.webContents.reload();
}
async function clearWhatsAppSession() {
    const ses = getSession();
    await ses.clearStorageData({
        storages: ['cookies', 'localstorage', 'indexdb', 'serviceworkers', 'cachestorage', 'filesystem']
    });
    await ses.clearCache();
}
function getMainWindowUrl() {
    return exports.windows.mainWindow?.webContents.getURL() || '';
}
function createChildWindow(name, title, size, options = {}) {
    const parent = exports.windows.mainWindow && !exports.windows.mainWindow.isDestroyed() ? exports.windows.mainWindow : undefined;
    const win = new electron_1.BrowserWindow({
        width: size.width,
        height: size.height,
        minWidth: 420,
        minHeight: 420,
        parent,
        modal: Boolean(options.modal && parent),
        show: false,
        title,
        icon: (0, app_icon_1.resolveWindowIcon)(),
        autoHideMenuBar: true,
        resizable: true,
        backgroundColor: electron_1.nativeTheme.shouldUseDarkColors ? '#1a1f24' : '#f6f8fa',
        webPreferences: {
            preload: preloadPath(),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
            webSecurity: true,
            allowRunningInsecureContent: false
        }
    });
    (0, security_1.hardenWebContents)(win.webContents, () => exports.windows.mainWindow);
    win.webContents.setWindowOpenHandler(({ url }) => {
        if ((0, security_1.isAllowedInternalAppUrl)(url) || (0, security_1.isAllowedWhatsAppUrl)(url))
            return { action: 'deny' };
        void Promise.resolve().then(() => __importStar(require('./security'))).then(({ openExternalSafely }) => openExternalSafely(url, exports.windows.mainWindow ?? undefined));
        return { action: 'deny' };
    });
    win.once('ready-to-show', () => win.show());
    const target = rendererHtml(name);
    if (target.startsWith('http://') || target.startsWith('https://')) {
        void win.loadURL(target).catch((error) => {
            console.error(`[main] Failed to load ${name} window URL:`, error);
        });
    }
    else {
        void win.loadFile(target).catch((error) => {
            console.error(`[main] Failed to load ${name} window file:`, error);
        });
    }
    return win;
}
function openSettingsWindow() {
    if (exports.windows.settingsWindow && !exports.windows.settingsWindow.isDestroyed()) {
        exports.windows.settingsWindow.show();
        exports.windows.settingsWindow.focus();
        return exports.windows.settingsWindow;
    }
    const settingsWindow = createChildWindow('settings', `${types_1.APP_NAME} Settings`, { width: 860, height: 720 });
    exports.windows.settingsWindow = settingsWindow;
    settingsWindow.on('closed', () => {
        if (exports.windows.settingsWindow === settingsWindow)
            exports.windows.settingsWindow = null;
    });
    return settingsWindow;
}
function openAboutWindow() {
    if (exports.windows.aboutWindow && !exports.windows.aboutWindow.isDestroyed()) {
        exports.windows.aboutWindow.show();
        exports.windows.aboutWindow.focus();
        return exports.windows.aboutWindow;
    }
    const aboutWindow = createChildWindow('about', `About ${types_1.APP_NAME}`, { width: 620, height: 680 }, { modal: true });
    exports.windows.aboutWindow = aboutWindow;
    aboutWindow.on('closed', () => {
        if (exports.windows.aboutWindow === aboutWindow)
            exports.windows.aboutWindow = null;
    });
    return aboutWindow;
}
function applySettingsToWindows(settings) {
    applyTheme(settings.theme);
    for (const win of [exports.windows.mainWindow, exports.windows.settingsWindow, exports.windows.aboutWindow]) {
        if (!win || win.isDestroyed())
            continue;
        win.webContents.setZoomFactor(settings.zoomLevel);
    }
}
async function confirmQuit(parent) {
    const candidate = parent ?? exports.windows.mainWindow;
    const owner = candidate && !candidate.isDestroyed() ? candidate : undefined;
    const options = {
        type: 'question',
        buttons: ['Quit', 'Cancel'],
        defaultId: 0,
        cancelId: 1,
        noLink: true,
        title: `Quit ${types_1.APP_NAME}`,
        message: `Quit ${types_1.APP_NAME}?`,
        detail: 'WhatsApp Web will be closed.'
    };
    const result = owner
        ? await electron_1.dialog.showMessageBox(owner, options)
        : await electron_1.dialog.showMessageBox(options);
    return result.response === 0;
}
//# sourceMappingURL=window.js.map
import { app, BrowserWindow, dialog, nativeTheme, session } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { APP_NAME, WHATSAPP_URL, type AppSettings } from '../shared/types';
import { resolveWindowIcon } from './app-icon';
import { configurePermissionHandler, hardenWebContents, isAllowedInternalAppUrl, isAllowedWhatsAppUrl } from './security';
import { buildChromeUserAgent } from './user-agent';
import { loadWindowState, saveWindowState } from './window-state';

export interface WindowRefs {
  mainWindow: BrowserWindow | null;
  settingsWindow: BrowserWindow | null;
  aboutWindow: BrowserWindow | null;
}

export const windows: WindowRefs = {
  mainWindow: null,
  settingsWindow: null,
  aboutWindow: null
};

// Keep the historical partition key so existing WhatsApp Web sessions remain valid.
// Intentional compatibility exception (not user-facing branding): renaming this would
// orphan existing local WhatsApp Web session data for users upgrading in place.
const PARTITION = 'persist:whatslinux';
let userAgentConfigured = false;

function configureSessionUserAgent(ses: Electron.Session): string {
  const chromeVersion = process.versions.chrome || '0.0.0.0';
  const ua = buildChromeUserAgent(chromeVersion);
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

export function getSession() {
  const ses = session.fromPartition(PARTITION);
  configureSessionUserAgent(ses);
  return ses;
}

function preloadPath(): string {
  // dist-electron/main/window.js -> ../../preload/preload.js
  return path.join(__dirname, '../preload/preload.js');
}

export function rendererDevUrl(name: 'settings' | 'about'): string | null {
  if (app.isPackaged || !process.env.VITE_DEV_SERVER_URL) return null;
  return `${process.env.VITE_DEV_SERVER_URL}/src/renderer/${name}/index.html`;
}

export function resolveRendererFile(name: 'settings' | 'about'): string {
  // __dirname = <app>/dist-electron/main (source tree or app.asar).
  // Renderer build output is <app>/dist-renderer/src/renderer/<name>/index.html.
  const candidate = path.resolve(__dirname, '../../dist-renderer/src/renderer', name, 'index.html');
  if (!fs.existsSync(candidate)) {
    throw new Error(`Packaged ${name} renderer HTML is missing: ${candidate}`);
  }
  console.info(`[renderer] ${name} HTML:`, candidate);
  return candidate;
}

function rendererHtml(name: 'settings' | 'about'): string {
  const devUrl = rendererDevUrl(name);
  if (devUrl) return devUrl;
  return resolveRendererFile(name);
}

function applyTheme(mode: AppSettings['theme']): void {
  nativeTheme.themeSource = mode;
}

export function createMainWindow(settings: AppSettings, opts: { hidden?: boolean } = {}): BrowserWindow {
  if (windows.mainWindow && !windows.mainWindow.isDestroyed()) return windows.mainWindow;

  const state = settings.restoreWindowSize ? loadWindowState() : { width: 1200, height: 800, isMaximized: false, isFullScreen: false };
  const ses = getSession();
  const whatsappUserAgent = configureSessionUserAgent(ses);
  configurePermissionHandler(ses, () => {
    const getter = (global as unknown as { __whatslynxGetSettings?: () => AppSettings }).__whatslynxGetSettings;
    return getter ? getter() : settings;
  });

  const win = new BrowserWindow({
    width: state.width,
    height: state.height,
    x: state.x,
    y: state.y,
    minWidth: 420,
    minHeight: 500,
    show: false,
    title: APP_NAME,
    icon: resolveWindowIcon(),
    autoHideMenuBar: true,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#111b21' : '#f0f2f5',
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

  windows.mainWindow = win;
  hardenWebContents(win.webContents, () => windows.mainWindow);
  win.webContents.setUserAgent(whatsappUserAgent);
  applyTheme(settings.theme);
  win.webContents.setZoomFactor(settings.zoomLevel);

  win.once('ready-to-show', () => {
    if (opts.hidden || settings.startMinimized) return;
    if (state.isFullScreen) win.setFullScreen(true);
    if (state.isMaximized) win.maximize();
    win.show();
  });

  win.on('close', () => {
    saveWindowState(win);
    // actual close-to-tray handling is wired from main.ts through event; default allow.
  });

  win.on('closed', () => {
    windows.mainWindow = null;
  });

  win.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL) => {
    if (errorCode === -3) return; // aborted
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

  void win.loadURL(settings.startUrl || WHATSAPP_URL).catch((error) => {
    console.error('[main] Failed to load WhatsApp Web URL:', error);
  });
  return win;
}

export function showMainWindow(): void {
  const win = windows.mainWindow;
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

export function hideMainWindow(): void {
  windows.mainWindow?.hide();
}

export function reloadMainWindow(ignoreCache = false): void {
  const win = windows.mainWindow;
  if (!win) return;
  if (ignoreCache) win.webContents.reloadIgnoringCache();
  else win.webContents.reload();
}

export async function clearWhatsAppSession(): Promise<void> {
  const ses = getSession();
  await ses.clearStorageData({
    storages: ['cookies', 'localstorage', 'indexdb', 'serviceworkers', 'cachestorage', 'filesystem']
  });
  await ses.clearCache();
}

export function getMainWindowUrl(): string {
  return windows.mainWindow?.webContents.getURL() || '';
}

function createChildWindow(
  name: 'settings' | 'about',
  title: string,
  size: { width: number; height: number },
  options: { modal?: boolean } = {}
): BrowserWindow {
  const parent = windows.mainWindow && !windows.mainWindow.isDestroyed() ? windows.mainWindow : undefined;
  const win = new BrowserWindow({
    width: size.width,
    height: size.height,
    minWidth: 420,
    minHeight: 420,
    parent,
    modal: Boolean(options.modal && parent),
    show: false,
    title,
    icon: resolveWindowIcon(),
    autoHideMenuBar: true,
    resizable: true,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#1a1f24' : '#f6f8fa',
    webPreferences: {
      preload: preloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false
    }
  });

  hardenWebContents(win.webContents, () => windows.mainWindow);
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedInternalAppUrl(url) || isAllowedWhatsAppUrl(url)) return { action: 'deny' };
    void import('./security').then(({ openExternalSafely }) => openExternalSafely(url, windows.mainWindow ?? undefined));
    return { action: 'deny' };
  });

  win.once('ready-to-show', () => win.show());
  const target = rendererHtml(name);
  if (target.startsWith('http://') || target.startsWith('https://')) {
    void win.loadURL(target).catch((error) => {
      console.error(`[main] Failed to load ${name} window URL:`, error);
    });
  } else {
    void win.loadFile(target).catch((error) => {
      console.error(`[main] Failed to load ${name} window file:`, error);
    });
  }
  return win;
}

export function openSettingsWindow(): BrowserWindow {
  if (windows.settingsWindow && !windows.settingsWindow.isDestroyed()) {
    windows.settingsWindow.show();
    windows.settingsWindow.focus();
    return windows.settingsWindow;
  }
  const settingsWindow = createChildWindow('settings', `${APP_NAME} Settings`, { width: 860, height: 720 });
  windows.settingsWindow = settingsWindow;
  settingsWindow.on('closed', () => {
    if (windows.settingsWindow === settingsWindow) windows.settingsWindow = null;
  });
  return settingsWindow;
}

export function openAboutWindow(): BrowserWindow {
  if (windows.aboutWindow && !windows.aboutWindow.isDestroyed()) {
    windows.aboutWindow.show();
    windows.aboutWindow.focus();
    return windows.aboutWindow;
  }
  const aboutWindow = createChildWindow('about', `About ${APP_NAME}`, { width: 620, height: 680 }, { modal: true });
  windows.aboutWindow = aboutWindow;
  aboutWindow.on('closed', () => {
    if (windows.aboutWindow === aboutWindow) windows.aboutWindow = null;
  });
  return aboutWindow;
}

export function applySettingsToWindows(settings: AppSettings): void {
  applyTheme(settings.theme);
  for (const win of [windows.mainWindow, windows.settingsWindow, windows.aboutWindow]) {
    if (!win || win.isDestroyed()) continue;
    win.webContents.setZoomFactor(settings.zoomLevel);
  }
}

export async function confirmQuit(parent?: BrowserWindow | null): Promise<boolean> {
  const candidate = parent ?? windows.mainWindow;
  const owner = candidate && !candidate.isDestroyed() ? candidate : undefined;
  const options: Electron.MessageBoxOptions = {
    type: 'question',
    buttons: ['Quit', 'Cancel'],
    defaultId: 0,
    cancelId: 1,
    noLink: true,
    title: `Quit ${APP_NAME}`,
    message: `Quit ${APP_NAME}?`,
    detail: 'WhatsApp Web will be closed.'
  };
  const result = owner
    ? await dialog.showMessageBox(owner, options)
    : await dialog.showMessageBox(options);
  return result.response === 0;
}

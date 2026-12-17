import { app, dialog, shell, type BrowserWindow, type Session, type WebContents } from 'electron';
import { isAllowedWhatsAppUrl as isAllowedWhatsAppUrlShared, isAllowedInternalAppUrl as isAllowedInternalAppUrlShared } from '../shared/url';

const ALLOWED_PERMISSIONS = new Set([
  'notifications',
  // Chromium maps both microphone and camera access to the "media" permission
  // for WhatsApp Web. speaker-selection allows choosing the Windows audio output
  // device during calls.
  'media',
  'speaker-selection',
  'mediaKeySystem',
  'clipboard-sanitized-write',
  'fullscreen'
]);

export function isAllowedWhatsAppUrl(target: string): boolean {
  return isAllowedWhatsAppUrlShared(target);
}

export function isAllowedInternalAppUrl(target: string): boolean {
  if (app.isPackaged) return isAllowedInternalAppUrlShared(target);
  return isAllowedInternalAppUrlShared(target, process.env.VITE_DEV_SERVER_URL);
}

export async function openExternalSafely(target: string, owner?: BrowserWindow): Promise<void> {
  let url: URL;
  try {
    url = new URL(target);
  } catch {
    return;
  }

  if (!['https:', 'http:', 'mailto:'].includes(url.protocol)) return;

  const detail = `Open this link in your default browser?\n\n${url.toString()}`;
  const result = owner
    ? await dialog.showMessageBox(owner, {
        type: 'question',
        buttons: ['Open', 'Cancel'],
        defaultId: 0,
        cancelId: 1,
        noLink: true,
        title: 'Open external link',
        message: 'Open external link',
        detail
      })
    : await dialog.showMessageBox({
        type: 'question',
        buttons: ['Open', 'Cancel'],
        defaultId: 0,
        cancelId: 1,
        noLink: true,
        title: 'Open external link',
        message: 'Open external link',
        detail
      });

  if (result.response === 0) {
    await shell.openExternal(url.toString());
  }
}

const hardenedContents = new WeakSet<WebContents>();

export function hardenWebContents(contents: WebContents, getMainWindow: () => BrowserWindow | null): void {
  if (hardenedContents.has(contents)) return;
  hardenedContents.add(contents);
  contents.setWindowOpenHandler(({ url }) => {
    if (isAllowedWhatsAppUrl(url)) {
      // WhatsApp Web occasionally opens popups; keep them out of app and in browser only if not WhatsApp.
      // For WhatsApp origin we deny creating a new Electron window.
      return { action: 'deny' };
    }
    void openExternalSafely(url, getMainWindow() ?? undefined);
    return { action: 'deny' };
  });

  contents.on('will-navigate', (event, url) => {
    const current = contents.getURL();
    const isMainWhatsApp = isAllowedWhatsAppUrl(url);
    const isInternal = isAllowedInternalAppUrl(url);

    if (isMainWhatsApp || isInternal) return;

    // Allow internal dev server navigation only for app-owned windows.
    event.preventDefault();
    if (isAllowedWhatsAppUrl(current) || !current) {
      void openExternalSafely(url, getMainWindow() ?? undefined);
    }
  });

  contents.on('will-attach-webview', (event) => {
    event.preventDefault();
  });
}

export function configurePermissionHandler(
  ses: Session,
  getSettings: () => { notificationsEnabled: boolean }
): void {
  ses.setPermissionRequestHandler((webContents, permission, callback, details) => {
    const requestingUrl = (details as { requestingUrl?: string }).requestingUrl || webContents?.getURL() || '';
    const allowedOrigin = isAllowedWhatsAppUrl(requestingUrl);
    const allowedPermission = ALLOWED_PERMISSIONS.has(permission);
    const settings = getSettings();

    if (permission === 'notifications' && !settings.notificationsEnabled) {
      console.info('[security] Denied notifications because notifications are disabled in settings');
      callback(false);
      return;
    }

    if (allowedOrigin && allowedPermission) {
      callback(true);
      return;
    }

    console.info(`[security] Denied permission '${permission}' for ${requestingUrl}`);
    callback(false);
  });

  ses.setPermissionCheckHandler((...args: any[]) => {
    // Electron signature varies by version: (webContents, permission, requestingOrigin, details)
    const permission = String(args[1] ?? '');
    const requestingOrigin = String(args[2] ?? '');
    if (permission === 'notifications' && !getSettings().notificationsEnabled) return false;
    return isAllowedWhatsAppUrl(requestingOrigin) && ALLOWED_PERMISSIONS.has(permission);
  });
}

export function configureAppSecurity(getMainWindow: () => BrowserWindow | null): void {
  app.on('web-contents-created', (_event, contents) => {
    hardenWebContents(contents, getMainWindow);
  });
}

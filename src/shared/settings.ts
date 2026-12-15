import { DEFAULT_SETTINGS, type AppSettings, type SettingsPatch, WHATSAPP_ORIGIN } from './types';

export function sanitizeZoomLevel(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return DEFAULT_SETTINGS.zoomLevel;
  return Math.min(2, Math.max(0.5, Math.round(num * 100) / 100));
}

export function sanitizeSettings(input: unknown): AppSettings {
  const raw = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const theme = raw.theme === 'light' || raw.theme === 'dark' || raw.theme === 'system' ? raw.theme : DEFAULT_SETTINGS.theme;

  let startUrl = DEFAULT_SETTINGS.startUrl;
  if (typeof raw.startUrl === 'string') {
    try {
      const parsed = new URL(raw.startUrl);
      if (parsed.origin === WHATSAPP_ORIGIN) startUrl = parsed.toString();
    } catch {
      // keep default
    }
  }

  return {
    launchAtStartup: typeof raw.launchAtStartup === 'boolean' ? raw.launchAtStartup : DEFAULT_SETTINGS.launchAtStartup,
    minimizeToTray: typeof raw.minimizeToTray === 'boolean' ? raw.minimizeToTray : DEFAULT_SETTINGS.minimizeToTray,
    closeToTray: typeof raw.closeToTray === 'boolean' ? raw.closeToTray : DEFAULT_SETTINGS.closeToTray,
    startMinimized: typeof raw.startMinimized === 'boolean' ? raw.startMinimized : DEFAULT_SETTINGS.startMinimized,
    restoreWindowSize: typeof raw.restoreWindowSize === 'boolean' ? raw.restoreWindowSize : DEFAULT_SETTINGS.restoreWindowSize,
    confirmBeforeQuit: typeof raw.confirmBeforeQuit === 'boolean' ? raw.confirmBeforeQuit : DEFAULT_SETTINGS.confirmBeforeQuit,
    theme,
    zoomLevel: sanitizeZoomLevel(raw.zoomLevel),
    notificationsEnabled: typeof raw.notificationsEnabled === 'boolean' ? raw.notificationsEnabled : DEFAULT_SETTINGS.notificationsEnabled,
    notificationSound: typeof raw.notificationSound === 'boolean' ? raw.notificationSound : DEFAULT_SETTINGS.notificationSound,
    startUrl
  };
}

export function mergeSettings(current: AppSettings, patch: SettingsPatch): AppSettings {
  return sanitizeSettings({ ...current, ...patch });
}

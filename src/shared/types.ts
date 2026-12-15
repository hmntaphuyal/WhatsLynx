export type ThemeMode = 'system' | 'light' | 'dark';

export interface AppSettings {
  launchAtStartup: boolean;
  minimizeToTray: boolean;
  closeToTray: boolean;
  startMinimized: boolean;
  restoreWindowSize: boolean;
  confirmBeforeQuit: boolean;
  theme: ThemeMode;
  zoomLevel: number;
  notificationsEnabled: boolean;
  notificationSound: boolean;
  startUrl: string;
}

export const DEFAULT_SETTINGS: AppSettings = {
  launchAtStartup: false,
  minimizeToTray: true,
  closeToTray: true,
  startMinimized: false,
  restoreWindowSize: true,
  confirmBeforeQuit: false,
  theme: 'system',
  zoomLevel: 1,
  notificationsEnabled: true,
  notificationSound: true,
  startUrl: 'https://web.whatsapp.com/'
};

export const WHATSAPP_ORIGIN = 'https://web.whatsapp.com';
export const WHATSAPP_URL = `${WHATSAPP_ORIGIN}/`;
export const APP_ID = 'org.whatslynx.desktop';
export const APP_NAME = 'WhatsLynx';
export const APP_REPO = 'https://github.com/hkshemanta/whatslinux';
export const APP_LICENSE = 'MIT';
export const APP_DEVELOPER = 'Hemanta P.';

export interface AboutInfo {
  name: string;
  version: string;
  description: string;
  developer: string;
  license: string;
  repository: string;
  homepage?: string;
  disclaimer: string;
  electron: string;
  chrome: string;
  node: string;
  platform: string;
  desktopEnv: string;
}

export type SettingsPatch = Partial<AppSettings>;

export interface WhatsLynxApi {
  getSettings: () => Promise<AppSettings>;
  updateSettings: (patch: SettingsPatch) => Promise<AppSettings>;
  resetSettings: () => Promise<AppSettings>;
  getAbout: () => Promise<AboutInfo>;
  openExternal: (url: string) => Promise<{ ok: boolean }>;
  openSettings: () => Promise<void>;
  openAbout: () => Promise<void>;
  reloadWhatsApp: () => Promise<void>;
  clearSession: () => Promise<{ ok: boolean }>;
  logout: () => Promise<{ ok: boolean }>;
  quit: () => Promise<void>;
  showMainWindow: () => Promise<void>;
  onSettingsChanged: (callback: (settings: AppSettings) => void) => () => void;
}

declare global {
  interface Window {
    whatsLynx?: WhatsLynxApi;
  }
}

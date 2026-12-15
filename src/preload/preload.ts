import { contextBridge, ipcRenderer } from 'electron';
import type { AppSettings, SettingsPatch, WhatsLynxApi } from '../shared/types';

const api: WhatsLynxApi = {
  getSettings: () => ipcRenderer.invoke('settings:get'),
  updateSettings: (patch: SettingsPatch) => ipcRenderer.invoke('settings:update', patch),
  resetSettings: () => ipcRenderer.invoke('settings:reset'),
  getAbout: () => ipcRenderer.invoke('app:get-about'),
  openExternal: (url: string) => ipcRenderer.invoke('app:open-external', url),
  openSettings: () => ipcRenderer.invoke('app:open-settings'),
  openAbout: () => ipcRenderer.invoke('app:open-about'),
  reloadWhatsApp: () => ipcRenderer.invoke('app:reload'),
  clearSession: () => ipcRenderer.invoke('app:clear-session'),
  logout: () => ipcRenderer.invoke('app:logout'),
  quit: () => ipcRenderer.invoke('app:quit'),
  showMainWindow: () => ipcRenderer.invoke('app:show-main'),
  onSettingsChanged: (callback: (settings: AppSettings) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, settings: AppSettings) => callback(settings);
    ipcRenderer.on('settings:changed', listener);
    return () => ipcRenderer.removeListener('settings:changed', listener);
  }
};

contextBridge.exposeInMainWorld('whatsLynx', api);

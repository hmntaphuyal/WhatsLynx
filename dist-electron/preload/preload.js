"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const api = {
    getSettings: () => electron_1.ipcRenderer.invoke('settings:get'),
    updateSettings: (patch) => electron_1.ipcRenderer.invoke('settings:update', patch),
    resetSettings: () => electron_1.ipcRenderer.invoke('settings:reset'),
    getAbout: () => electron_1.ipcRenderer.invoke('app:get-about'),
    openExternal: (url) => electron_1.ipcRenderer.invoke('app:open-external', url),
    openSettings: () => electron_1.ipcRenderer.invoke('app:open-settings'),
    openAbout: () => electron_1.ipcRenderer.invoke('app:open-about'),
    reloadWhatsApp: () => electron_1.ipcRenderer.invoke('app:reload'),
    clearSession: () => electron_1.ipcRenderer.invoke('app:clear-session'),
    logout: () => electron_1.ipcRenderer.invoke('app:logout'),
    quit: () => electron_1.ipcRenderer.invoke('app:quit'),
    showMainWindow: () => electron_1.ipcRenderer.invoke('app:show-main'),
    onSettingsChanged: (callback) => {
        const listener = (_event, settings) => callback(settings);
        electron_1.ipcRenderer.on('settings:changed', listener);
        return () => electron_1.ipcRenderer.removeListener('settings:changed', listener);
    }
};
electron_1.contextBridge.exposeInMainWorld('whatsLynx', api);
//# sourceMappingURL=preload.js.map
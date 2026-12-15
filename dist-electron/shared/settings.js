"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sanitizeZoomLevel = sanitizeZoomLevel;
exports.sanitizeSettings = sanitizeSettings;
exports.mergeSettings = mergeSettings;
const types_1 = require("./types");
function sanitizeZoomLevel(value) {
    const num = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(num))
        return types_1.DEFAULT_SETTINGS.zoomLevel;
    return Math.min(2, Math.max(0.5, Math.round(num * 100) / 100));
}
function sanitizeSettings(input) {
    const raw = (input && typeof input === 'object' ? input : {});
    const theme = raw.theme === 'light' || raw.theme === 'dark' || raw.theme === 'system' ? raw.theme : types_1.DEFAULT_SETTINGS.theme;
    let startUrl = types_1.DEFAULT_SETTINGS.startUrl;
    if (typeof raw.startUrl === 'string') {
        try {
            const parsed = new URL(raw.startUrl);
            if (parsed.origin === types_1.WHATSAPP_ORIGIN)
                startUrl = parsed.toString();
        }
        catch {
            // keep default
        }
    }
    return {
        launchAtStartup: typeof raw.launchAtStartup === 'boolean' ? raw.launchAtStartup : types_1.DEFAULT_SETTINGS.launchAtStartup,
        minimizeToTray: typeof raw.minimizeToTray === 'boolean' ? raw.minimizeToTray : types_1.DEFAULT_SETTINGS.minimizeToTray,
        closeToTray: typeof raw.closeToTray === 'boolean' ? raw.closeToTray : types_1.DEFAULT_SETTINGS.closeToTray,
        startMinimized: typeof raw.startMinimized === 'boolean' ? raw.startMinimized : types_1.DEFAULT_SETTINGS.startMinimized,
        restoreWindowSize: typeof raw.restoreWindowSize === 'boolean' ? raw.restoreWindowSize : types_1.DEFAULT_SETTINGS.restoreWindowSize,
        confirmBeforeQuit: typeof raw.confirmBeforeQuit === 'boolean' ? raw.confirmBeforeQuit : types_1.DEFAULT_SETTINGS.confirmBeforeQuit,
        theme,
        zoomLevel: sanitizeZoomLevel(raw.zoomLevel),
        notificationsEnabled: typeof raw.notificationsEnabled === 'boolean' ? raw.notificationsEnabled : types_1.DEFAULT_SETTINGS.notificationsEnabled,
        notificationSound: typeof raw.notificationSound === 'boolean' ? raw.notificationSound : types_1.DEFAULT_SETTINGS.notificationSound,
        startUrl
    };
}
function mergeSettings(current, patch) {
    return sanitizeSettings({ ...current, ...patch });
}
//# sourceMappingURL=settings.js.map
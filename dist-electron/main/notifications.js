"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.showNotification = showNotification;
exports.focusMainWindow = focusMainWindow;
const electron_1 = require("electron");
const types_1 = require("../shared/types");
function showNotification(options) {
    if (!electron_1.Notification.isSupported())
        return;
    const notification = new electron_1.Notification({
        title: options.title || types_1.APP_NAME,
        body: options.body,
        silent: options.silent
    });
    if (options.onClick) {
        notification.on('click', options.onClick);
    }
    notification.show();
}
function focusMainWindow(win) {
    if (!win)
        return;
    if (win.isMinimized())
        win.restore();
    win.show();
    win.focus();
}
//# sourceMappingURL=notifications.js.map
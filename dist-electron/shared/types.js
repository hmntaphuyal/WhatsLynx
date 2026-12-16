"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.APP_DEVELOPER = exports.APP_LICENSE = exports.WHATSAPP_URL = exports.WHATSAPP_ORIGIN = exports.APP_REPO = exports.APP_DESCRIPTION = exports.APP_NAME = exports.APP_ID = exports.DEFAULT_SETTINGS = void 0;
exports.DEFAULT_SETTINGS = {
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
var app_identity_1 = require("./app-identity");
Object.defineProperty(exports, "APP_ID", { enumerable: true, get: function () { return app_identity_1.APP_ID; } });
Object.defineProperty(exports, "APP_NAME", { enumerable: true, get: function () { return app_identity_1.APP_NAME; } });
Object.defineProperty(exports, "APP_DESCRIPTION", { enumerable: true, get: function () { return app_identity_1.APP_DESCRIPTION; } });
Object.defineProperty(exports, "APP_REPO", { enumerable: true, get: function () { return app_identity_1.APP_REPO; } });
exports.WHATSAPP_ORIGIN = 'https://web.whatsapp.com';
exports.WHATSAPP_URL = `${exports.WHATSAPP_ORIGIN}/`;
exports.APP_LICENSE = 'MIT';
exports.APP_DEVELOPER = 'Hemanta P.';
//# sourceMappingURL=types.js.map
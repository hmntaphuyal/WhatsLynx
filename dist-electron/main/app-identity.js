"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.configureAppIdentity = configureAppIdentity;
const electron_1 = require("electron");
const app_identity_1 = require("../shared/app-identity");
/**
 * Must run at module startup, before `app.whenReady()` and before any
 * BrowserWindow is created. Windows shell grouping (Taskbar, Alt+Tab, jump
 * lists, Settings) is keyed by this AppUserModelID.
 */
function configureAppIdentity() {
    const appUserModelId = (0, app_identity_1.resolveAppUserModelId)({
        platform: process.platform,
        packaged: electron_1.app.isPackaged,
        env: process.env,
        paths: [process.execPath, electron_1.app.getAppPath(), process.env.APP_PACKAGE_PATH]
    });
    electron_1.app.setName(app_identity_1.APP_NAME);
    electron_1.app.setAppUserModelId(appUserModelId);
    console.info('[identity] appUserModelId:', appUserModelId);
    return appUserModelId;
}
//# sourceMappingURL=app-identity.js.map
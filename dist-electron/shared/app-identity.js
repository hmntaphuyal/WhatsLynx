"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WINDOWS_MAX_VERSION_TESTED = exports.WINDOWS_MIN_VERSION = exports.WINDOWS_AUMID = exports.WINDOWS_PACKAGE_FAMILY_NAME = exports.WINDOWS_APPLICATION_ID = exports.WINDOWS_PUBLISHER_DISPLAY_NAME = exports.WINDOWS_PUBLISHER = exports.WINDOWS_IDENTITY_NAME = exports.APP_REPO = exports.APP_DESCRIPTION = exports.APP_NAME = exports.APP_ID = void 0;
exports.isWindowsMsixContext = isWindowsMsixContext;
exports.resolveAppUserModelId = resolveAppUserModelId;
const app_identity_json_1 = __importDefault(require("./app-identity.json"));
/**
 * Single source of truth for runtime and package identity.
 *
 * `APP_ID` is used for development/unpackaged builds and for Electron's
 * non-MSIX app identity. The Windows values must stay identical to the
 * generated AppxManifest.xml; `scripts/validate-appx-manifest.cjs` enforces
 * that during Windows packaging.
 */
exports.APP_ID = app_identity_json_1.default.appId;
exports.APP_NAME = app_identity_json_1.default.name;
exports.APP_DESCRIPTION = app_identity_json_1.default.description;
exports.APP_REPO = app_identity_json_1.default.repository;
exports.WINDOWS_IDENTITY_NAME = app_identity_json_1.default.windows.identityName;
exports.WINDOWS_PUBLISHER = app_identity_json_1.default.windows.publisher;
exports.WINDOWS_PUBLISHER_DISPLAY_NAME = app_identity_json_1.default.windows.publisherDisplayName;
exports.WINDOWS_APPLICATION_ID = app_identity_json_1.default.windows.applicationId;
exports.WINDOWS_PACKAGE_FAMILY_NAME = app_identity_json_1.default.windows.packageFamilyName;
exports.WINDOWS_AUMID = app_identity_json_1.default.windows.aumid;
exports.WINDOWS_MIN_VERSION = app_identity_json_1.default.windows.minVersion;
exports.WINDOWS_MAX_VERSION_TESTED = app_identity_json_1.default.windows.maxVersionTested;
function normalized(value) {
    return value.toLowerCase().replace(/\//g, '\\');
}
function isWindowsAppsPath(value) {
    return normalized(value).includes('\\windowsapps\\');
}
function hasPackageFamilyPath(value) {
    return normalized(value).includes(normalized(exports.WINDOWS_PACKAGE_FAMILY_NAME));
}
/**
 * Detect an installed MSIX context without trusting only `app.isPackaged`.
 * Packaged but unpackaged Windows builds (for example win-unpacked) keep the
 * development AUMID so they cannot masquerade as the Store/MSIX package.
 */
function isWindowsMsixContext(context) {
    if (context.platform !== 'win32' || !context.packaged)
        return false;
    const envFamily = context.env.APP_PACKAGE_FAMILY_NAME || context.env.PACKAGE_FAMILY_NAME;
    const fullName = context.env.APP_PACKAGE_FULL_NAME || context.env.PACKAGE_FULL_NAME;
    if (envFamily && normalized(envFamily) === normalized(exports.WINDOWS_PACKAGE_FAMILY_NAME))
        return true;
    if (fullName && normalized(fullName).startsWith(`${normalized(exports.WINDOWS_PACKAGE_FAMILY_NAME)}_`))
        return true;
    return context.packaged && context.paths.some((value) => {
        if (!value)
            return false;
        return isWindowsAppsPath(value) || hasPackageFamilyPath(value);
    });
}
function resolveAppUserModelId(context) {
    return isWindowsMsixContext(context) ? exports.WINDOWS_AUMID : exports.APP_ID;
}
//# sourceMappingURL=app-identity.js.map
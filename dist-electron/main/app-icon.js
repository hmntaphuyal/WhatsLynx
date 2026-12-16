"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveWindowsIco = resolveWindowsIco;
exports.resolveWindowIcon = resolveWindowIcon;
exports.resolveTrayIcon = resolveTrayIcon;
const electron_1 = require("electron");
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
function firstExisting(candidates) {
    for (const candidate of candidates) {
        if (candidate && node_fs_1.default.existsSync(candidate))
            return candidate;
    }
    return null;
}
function projectRoot() {
    // __dirname is <project>/dist-electron/main in source and dev builds.
    return node_path_1.default.resolve(__dirname, '../..');
}
/**
 * Locate the Windows ICO outside the ASAR when packaged, with safe fallbacks
 * for unpackaged builds and development.
 */
function resolveWindowsIco() {
    if (process.platform !== 'win32')
        return null;
    if (electron_1.app.isPackaged) {
        return firstExisting([
            node_path_1.default.join(process.resourcesPath, 'icons', 'icon.ico'),
            node_path_1.default.join(electron_1.app.getAppPath(), 'build', 'icons', 'icon.ico')
        ]);
    }
    return firstExisting([node_path_1.default.join(projectRoot(), 'build', 'icons', 'icon.ico')]);
}
let warnedAboutIcoFallback = false;
function warnIfMissingWindowsIco() {
    if (warnedAboutIcoFallback)
        return;
    warnedAboutIcoFallback = true;
    console.warn('[icon] Windows ICO not found; falling back to PNG. Run `npm run icons:windows` and rebuild.');
}
function resolveWindowIcon() {
    const windowsIco = resolveWindowsIco();
    if (windowsIco)
        return windowsIco;
    if (process.platform === 'win32')
        warnIfMissingWindowsIco();
    const base = electron_1.app.isPackaged ? electron_1.app.getAppPath() : process.cwd();
    return node_path_1.default.join(base, 'build', 'icons', 'png', '256x256.png');
}
function resolveTrayIcon() {
    const windowsIco = resolveWindowsIco();
    if (windowsIco)
        return windowsIco;
    if (process.platform === 'win32')
        warnIfMissingWindowsIco();
    const base = electron_1.app.isPackaged ? electron_1.app.getAppPath() : process.cwd();
    return node_path_1.default.join(base, 'build', 'icons', 'png', '32x32.png');
}
//# sourceMappingURL=app-icon.js.map
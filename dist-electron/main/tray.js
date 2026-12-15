"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createTray = createTray;
exports.destroyTray = destroyTray;
exports.setTrayUnreadBadge = setTrayUnreadBadge;
const electron_1 = require("electron");
const node_path_1 = __importDefault(require("node:path"));
const types_1 = require("../shared/types");
let tray = null;
function resolveIconPath() {
    const base = electron_1.app.isPackaged ? electron_1.app.getAppPath() : process.cwd();
    return node_path_1.default.join(base, 'build', 'icons', 'png', '32x32.png');
}
function createTray(handlers) {
    if (tray)
        return tray;
    const iconPath = resolveIconPath();
    let image = electron_1.nativeImage.createFromPath(iconPath);
    if (image.isEmpty()) {
        // Fallback empty icon to avoid crash; Electron will show a blank placeholder.
        image = electron_1.nativeImage.createEmpty();
    }
    tray = new electron_1.Tray(image);
    tray.setToolTip(types_1.APP_NAME);
    const rebuildMenu = () => {
        const win = handlers.getMainWindow();
        const visible = win?.isVisible() ?? false;
        const contextMenu = electron_1.Menu.buildFromTemplate([
            {
                label: visible ? 'Hide WhatsLynx' : 'Show WhatsLynx',
                click: () => {
                    if (visible)
                        handlers.hideMainWindow();
                    else
                        handlers.showMainWindow();
                }
            },
            { label: 'Reload WhatsApp', click: () => handlers.reload() },
            { type: 'separator' },
            { label: 'Settings', click: () => handlers.openSettings() },
            {
                label: 'About WhatsLynx',
                click: () => {
                    handlers.openAbout();
                }
            },
            { type: 'separator' },
            {
                label: 'Quit',
                click: () => handlers.quit()
            }
        ]);
        tray?.setContextMenu(contextMenu);
    };
    rebuildMenu();
    tray.on('click', () => {
        const win = handlers.getMainWindow();
        if (!win) {
            handlers.showMainWindow();
            return;
        }
        if (win.isVisible())
            handlers.hideMainWindow();
        else
            handlers.showMainWindow();
        rebuildMenu();
    });
    tray.on('double-click', () => {
        handlers.showMainWindow();
        rebuildMenu();
    });
    // Refresh menu occasionally when window state changes.
    const win = handlers.getMainWindow();
    if (win) {
        win.on('show', rebuildMenu);
        win.on('hide', rebuildMenu);
    }
    return tray;
}
function destroyTray() {
    if (tray) {
        tray.destroy();
        tray = null;
    }
}
function setTrayUnreadBadge(hasUnread) {
    if (!tray)
        return;
    // Cross-desktop tray badge support is inconsistent; use tooltip as reliable fallback.
    tray.setToolTip(hasUnread ? `${types_1.APP_NAME} (unread messages)` : types_1.APP_NAME);
}
//# sourceMappingURL=tray.js.map
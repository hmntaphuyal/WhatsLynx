"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadWindowState = loadWindowState;
exports.saveWindowState = saveWindowState;
const electron_1 = require("electron");
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const DEFAULT_STATE = {
    width: 1200,
    height: 800,
    isMaximized: false,
    isFullScreen: false
};
function stateFile() {
    return node_path_1.default.join(electron_1.app.getPath('userData'), 'window-state.json');
}
function loadWindowState() {
    try {
        if (!node_fs_1.default.existsSync(stateFile()))
            return { ...DEFAULT_STATE };
        const raw = JSON.parse(node_fs_1.default.readFileSync(stateFile(), 'utf8'));
        const state = {
            width: typeof raw.width === 'number' ? raw.width : DEFAULT_STATE.width,
            height: typeof raw.height === 'number' ? raw.height : DEFAULT_STATE.height,
            x: typeof raw.x === 'number' ? raw.x : undefined,
            y: typeof raw.y === 'number' ? raw.y : undefined,
            isMaximized: Boolean(raw.isMaximized),
            isFullScreen: Boolean(raw.isFullScreen)
        };
        return ensureVisible(state);
    }
    catch {
        return { ...DEFAULT_STATE };
    }
}
function saveWindowState(win) {
    try {
        const bounds = win.isMaximized() || win.isFullScreen() ? win.getNormalBounds() : win.getBounds();
        const state = {
            width: bounds.width,
            height: bounds.height,
            x: bounds.x,
            y: bounds.y,
            isMaximized: win.isMaximized(),
            isFullScreen: win.isFullScreen()
        };
        node_fs_1.default.mkdirSync(node_path_1.default.dirname(stateFile()), { recursive: true });
        node_fs_1.default.writeFileSync(stateFile(), JSON.stringify(state, null, 2), 'utf8');
    }
    catch (error) {
        console.error('[window-state] Failed to save window state:', error);
    }
}
function ensureVisible(state) {
    if (state.x === undefined || state.y === undefined)
        return state;
    const displays = electron_1.screen.getAllDisplays();
    const visible = displays.some((display) => {
        const area = display.workArea;
        return (state.x >= area.x - 100 &&
            state.y >= area.y - 100 &&
            state.x < area.x + area.width &&
            state.y < area.y + area.height);
    });
    if (!visible) {
        return { width: state.width, height: state.height, isMaximized: state.isMaximized, isFullScreen: state.isFullScreen };
    }
    return state;
}
//# sourceMappingURL=window-state.js.map
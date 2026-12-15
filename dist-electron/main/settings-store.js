"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SettingsStore = void 0;
const electron_1 = require("electron");
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const types_1 = require("../shared/types");
const settings_1 = require("../shared/settings");
class SettingsStore {
    filePath;
    data;
    constructor() {
        this.filePath = node_path_1.default.join(electron_1.app.getPath('userData'), 'settings.json');
        this.data = this.load();
    }
    load() {
        try {
            if (!node_fs_1.default.existsSync(this.filePath))
                return { ...types_1.DEFAULT_SETTINGS };
            const raw = JSON.parse(node_fs_1.default.readFileSync(this.filePath, 'utf8'));
            return (0, settings_1.sanitizeSettings)(raw);
        }
        catch (error) {
            console.error('[settings] Failed to load settings, using defaults:', error);
            return { ...types_1.DEFAULT_SETTINGS };
        }
    }
    save() {
        try {
            node_fs_1.default.mkdirSync(node_path_1.default.dirname(this.filePath), { recursive: true });
            node_fs_1.default.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), 'utf8');
        }
        catch (error) {
            console.error('[settings] Failed to save settings:', error);
        }
    }
    get() {
        return { ...this.data };
    }
    update(patch) {
        this.data = (0, settings_1.mergeSettings)(this.data, patch);
        this.save();
        return this.get();
    }
    reset() {
        this.data = { ...types_1.DEFAULT_SETTINGS };
        this.save();
        return this.get();
    }
}
exports.SettingsStore = SettingsStore;
//# sourceMappingURL=settings-store.js.map
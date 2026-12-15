import { app } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_SETTINGS, type AppSettings, type SettingsPatch } from '../shared/types';
import { mergeSettings, sanitizeSettings } from '../shared/settings';

export class SettingsStore {
  private filePath: string;
  private data: AppSettings;

  constructor() {
    this.filePath = path.join(app.getPath('userData'), 'settings.json');
    this.data = this.load();
  }

  private load(): AppSettings {
    try {
      if (!fs.existsSync(this.filePath)) return { ...DEFAULT_SETTINGS };
      const raw = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
      return sanitizeSettings(raw);
    } catch (error) {
      console.error('[settings] Failed to load settings, using defaults:', error);
      return { ...DEFAULT_SETTINGS };
    }
  }

  private save(): void {
    try {
      fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
      fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), 'utf8');
    } catch (error) {
      console.error('[settings] Failed to save settings:', error);
    }
  }

  get(): AppSettings {
    return { ...this.data };
  }

  update(patch: SettingsPatch): AppSettings {
    this.data = mergeSettings(this.data, patch);
    this.save();
    return this.get();
  }

  reset(): AppSettings {
    this.data = { ...DEFAULT_SETTINGS };
    this.save();
    return this.get();
  }
}

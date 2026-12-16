import { app } from 'electron';
import fs from 'node:fs';
import path from 'node:path';

function firstExisting(candidates: string[]): string | null {
  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function projectRoot(): string {
  // __dirname is <project>/dist-electron/main in source and dev builds.
  return path.resolve(__dirname, '../..');
}

/**
 * Locate the Windows ICO outside the ASAR when packaged, with safe fallbacks
 * for unpackaged builds and development.
 */
export function resolveWindowsIco(): string | null {
  if (process.platform !== 'win32') return null;

  if (app.isPackaged) {
    return firstExisting([
      path.join(process.resourcesPath, 'icons', 'icon.ico'),
      path.join(app.getAppPath(), 'build', 'icons', 'icon.ico')
    ]);
  }

  return firstExisting([path.join(projectRoot(), 'build', 'icons', 'icon.ico')]);
}

let warnedAboutIcoFallback = false;

function warnIfMissingWindowsIco(): void {
  if (warnedAboutIcoFallback) return;
  warnedAboutIcoFallback = true;
  console.warn('[icon] Windows ICO not found; falling back to PNG. Run `npm run icons:windows` and rebuild.');
}

export function resolveWindowIcon(): string {
  const windowsIco = resolveWindowsIco();
  if (windowsIco) return windowsIco;
  if (process.platform === 'win32') warnIfMissingWindowsIco();

  const base = app.isPackaged ? app.getAppPath() : process.cwd();
  return path.join(base, 'build', 'icons', 'png', '256x256.png');
}

export function resolveTrayIcon(): string {
  const windowsIco = resolveWindowsIco();
  if (windowsIco) return windowsIco;
  if (process.platform === 'win32') warnIfMissingWindowsIco();

  const base = app.isPackaged ? app.getAppPath() : process.cwd();
  return path.join(base, 'build', 'icons', 'png', '32x32.png');
}

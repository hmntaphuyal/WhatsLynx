#!/usr/bin/env node
/**
 * Generates all Windows MSIX tile/icon assets from the master logo.
 *
 * Critical: Square44x44Logo targetsize and unplated variants are what Windows
 * uses for taskbar/start/search/app list. Missing unplated assets causes the
 * small icon-on-plate appearance reported by users. Windows 10 light-theme
 * scale variants, a full-bleed medium tile, and a padded package logo address
 * the Start/install-dialog surfaces without changing the taskbar assets.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const logo = path.join(root, 'src', 'assets', 'whatslynx-logo.png');
const outDir = path.join(root, 'build', 'appx');
const renderer = path.join(root, 'scripts', 'render-appx-assets.cjs');
const electron = process.env.ELECTRON_BIN || path.join(root, 'node_modules', 'electron', 'dist', 'electron');

if (!fs.existsSync(logo)) {
  console.error(`Master logo not found: ${logo}`);
  process.exit(1);
}
if (!fs.existsSync(electron)) {
  console.error(`Electron binary not found: ${electron}. Run npm install first.`);
  process.exit(1);
}

fs.mkdirSync(outDir, { recursive: true });

const spawnEnv = { ...process.env };
delete spawnEnv.ELECTRON_RUN_AS_NODE;

const result = spawnSync(
  electron,
  ['--no-sandbox', renderer, logo, outDir],
  { stdio: 'inherit', env: spawnEnv }
);

if (result.error) {
  console.error(result.error);
  process.exit(1);
}
if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

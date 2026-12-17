#!/usr/bin/env node
/**
 * Generates PNG icons from the official WhatsLynx master logo, then rebuilds
 * the Windows ICO. Electron's embedded Chromium renders each size while
 * preserving the original aspect ratio and transparency.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildWindowsIco } from './build-windows-ico.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const logo = path.join(root, 'src', 'assets', 'whatslynx-logo.png');
const outDir = path.join(root, 'build', 'icons', 'png');
const renderer = path.join(root, 'scripts', 'render-icons.cjs');
const electron = process.env.ELECTRON_BIN || path.join(root, 'node_modules', 'electron', 'dist', 'electron');
const sizes = [512, 256, 128, 64, 48, 32, 24, 16];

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
  ['--no-sandbox', renderer, logo, outDir, ...sizes.map(String)],
  { stdio: 'inherit', env: spawnEnv }
);

if (result.error) {
  console.error(result.error);
  process.exit(1);
}
if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

try {
  buildWindowsIco();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}

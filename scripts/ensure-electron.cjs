#!/usr/bin/env node
/**
 * Ensures the Electron binary is present after install.
 * This guards against environments where Electron's postinstall script was skipped.
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const electronDir = path.join(__dirname, '..', 'node_modules', 'electron');
const pathTxt = path.join(electronDir, 'path.txt');
const distDir = path.join(electronDir, 'dist');

function hasBinary() {
  try {
    if (!fs.existsSync(pathTxt)) return false;
    const rel = fs.readFileSync(pathTxt, 'utf8').trim();
    if (!rel) return false;
    return fs.existsSync(path.join(distDir, rel));
  } catch {
    return false;
  }
}

if (hasBinary()) {
  process.exit(0);
}

const installJs = path.join(electronDir, 'install.js');
if (!fs.existsSync(installJs)) {
  console.warn('[ensure-electron] electron/install.js not found; skipping.');
  process.exit(0);
}

console.log('[ensure-electron] Electron binary missing. Running electron/install.js...');
const result = spawnSync(process.execPath, [installJs], {
  stdio: 'inherit',
  env: process.env
});
process.exit(result.status ?? 1);

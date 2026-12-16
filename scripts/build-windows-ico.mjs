#!/usr/bin/env node
/**
 * Builds build/icons/icon.ico from the generated PNG icons.
 *
 * ICO entries embed PNG data, which produces clean, lossless icons for all
 * Windows shell surfaces. The 24x24 entry is required for small taskbar and
 * file-explorer icon sizes.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pngDir = path.join(root, 'build', 'icons', 'png');
const icoPath = path.join(root, 'build', 'icons', 'icon.ico');
export const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256];

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function pngForSize(size) {
  const file = path.join(pngDir, `${size}x${size}.png`);
  assert(fs.existsSync(file), `Missing source PNG: ${file}`);
  const data = fs.readFileSync(file);
  assert(data.subarray(0, 8).equals(PNG_SIGNATURE), `Not a valid PNG: ${file}`);

  const width = data.readUInt32BE(16);
  const height = data.readUInt32BE(20);
  assert(width === size && height === size, `Unexpected PNG dimensions in ${file}: ${width}x${height}, expected ${size}x${size}`);
  return data;
}

function icoByteSize(size) {
  return size === 256 ? 0 : size;
}

function buildIco(entries) {
  const header = Buffer.alloc(6 + entries.length * 16);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(entries.length, 4);

  let offset = header.length;
  entries.forEach((entry, index) => {
    const base = 6 + index * 16;
    header[base] = icoByteSize(entry.size);
    header[base + 1] = icoByteSize(entry.size);
    header[base + 2] = 0; // palette colors
    header[base + 3] = 0; // reserved
    header.writeUInt16LE(1, base + 4); // color planes
    header.writeUInt16LE(32, base + 6); // bits per pixel
    header.writeUInt32LE(entry.data.length, base + 8);
    header.writeUInt32LE(offset, base + 12);
    offset += entry.data.length;
  });

  return Buffer.concat([header, ...entries.map((entry) => entry.data)]);
}

export function buildWindowsIco() {
  const entries = ICO_SIZES.map((size) => ({ size, data: pngForSize(size) }));
  const ico = buildIco(entries);
  fs.mkdirSync(path.dirname(icoPath), { recursive: true });
  fs.writeFileSync(icoPath, ico);
  console.log(`Generated ${icoPath} (${entries.map((entry) => `${entry.size}x${entry.size}`).join(', ')})`);
  return icoPath;
}

export function inspectWindowsIco(file = icoPath) {
  assert(fs.existsSync(file), `ICO not found: ${file}`);
  const data = fs.readFileSync(file);
  assert(data.length >= 6, 'ICO header is truncated');
  assert(data.readUInt16LE(0) === 0, 'ICO reserved field must be 0');
  assert(data.readUInt16LE(2) === 1, 'ICO type must be 1');

  const count = data.readUInt16LE(4);
  assert(count === ICO_SIZES.length, `ICO contains ${count} entries, expected ${ICO_SIZES.length}`);

  return Array.from({ length: count }, (_unused, index) => {
    const base = 6 + index * 16;
    assert(base + 16 <= data.length, 'ICO directory is truncated');

    const widthByte = data[base];
    const heightByte = data[base + 1];
    const size = widthByte === 0 ? 256 : widthByte;
    const planes = data.readUInt16LE(base + 4);
    const bitsPerPixel = data.readUInt16LE(base + 6);
    const bytes = data.readUInt32LE(base + 8);
    const offset = data.readUInt32LE(base + 12);
    const payload = data.subarray(offset, offset + bytes);

    assert(size === ICO_SIZES[index], `ICO entry ${index} is ${size}x${size}, expected ${ICO_SIZES[index]}x${ICO_SIZES[index]}`);
    assert(heightByte === widthByte, `ICO entry ${index} is not square`);
    assert(planes === 1 && bitsPerPixel === 32, `ICO entry ${index} must be 32 bpp`);
    assert(bytes > 0 && offset + bytes <= data.length, `ICO entry ${index} has invalid offset/size`);
    assert(payload.subarray(0, 8).equals(PNG_SIGNATURE), `ICO entry ${index} is not PNG-encoded`);

    const pngWidth = payload.readUInt32BE(16);
    const pngHeight = payload.readUInt32BE(20);
    assert(pngWidth === size && pngHeight === size, `ICO entry ${index} has embedded PNG dimensions ${pngWidth}x${pngHeight}`);

    return { size, bytes, offset, planes, bitsPerPixel, format: 'PNG' };
  });
}

function checkWindowsIco() {
  const entries = inspectWindowsIco();
  console.log(`Validated ${icoPath}: ${entries.map((entry) => `${entry.size}x${entry.size} (${entry.format})`).join(', ')}`);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    if (process.argv.includes('--check')) checkWindowsIco();
    else buildWindowsIco();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

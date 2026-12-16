import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ICO_SIZES, inspectWindowsIco } from '../scripts/build-windows-ico.mjs';

describe('build/icons/icon.ico', () => {
  it('contains valid PNG entries for every required Windows size', () => {
    const entries = inspectWindowsIco(path.resolve(process.cwd(), 'build/icons/icon.ico'));

    expect(entries.map((entry: { size: number }) => entry.size)).toEqual(ICO_SIZES);
    expect(entries.every((entry: { format: string }) => entry.format === 'PNG')).toBe(true);
  });
});

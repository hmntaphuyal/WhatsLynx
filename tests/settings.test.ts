import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../src/shared/types';
import { mergeSettings, sanitizeSettings, sanitizeZoomLevel } from '../src/shared/settings';

describe('settings sanitization', () => {
  it('returns defaults for invalid input', () => {
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings('bad')).toEqual(DEFAULT_SETTINGS);
  });

  it('clamps zoom level', () => {
    expect(sanitizeZoomLevel(0.1)).toBe(0.5);
    expect(sanitizeZoomLevel(3)).toBe(2);
    expect(sanitizeZoomLevel(1.234)).toBe(1.23);
    expect(sanitizeZoomLevel('nope')).toBe(DEFAULT_SETTINGS.zoomLevel);
  });

  it('only allows official WhatsApp start URL', () => {
    const bad = sanitizeSettings({ startUrl: 'https://example.com' });
    expect(bad.startUrl).toBe(DEFAULT_SETTINGS.startUrl);

    const good = sanitizeSettings({ startUrl: 'https://web.whatsapp.com/' });
    expect(good.startUrl).toBe('https://web.whatsapp.com/');
  });

  it('merges partial settings safely', () => {
    const merged = mergeSettings(DEFAULT_SETTINGS, { theme: 'dark', zoomLevel: 1.2, closeToTray: false });
    expect(merged.theme).toBe('dark');
    expect(merged.zoomLevel).toBe(1.2);
    expect(merged.closeToTray).toBe(false);
    expect(merged.startUrl).toBe(DEFAULT_SETTINGS.startUrl);
  });
});

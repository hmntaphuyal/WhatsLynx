import { describe, expect, it } from 'vitest';
import { isAllowedInternalAppUrl, isAllowedWhatsAppUrl } from '../src/shared/url';

describe('security URL allowlist', () => {
  it('allows only official WhatsApp origin', () => {
    expect(isAllowedWhatsAppUrl('https://web.whatsapp.com/')).toBe(true);
    expect(isAllowedWhatsAppUrl('https://web.whatsapp.com/send?phone=123')).toBe(true);
    expect(isAllowedWhatsAppUrl('http://web.whatsapp.com/')).toBe(false);
    expect(isAllowedWhatsAppUrl('https://whatsapp.com/')).toBe(false);
    expect(isAllowedWhatsAppUrl('https://evil.example.com/https://web.whatsapp.com/')).toBe(false);
    expect(isAllowedWhatsAppUrl('not-a-url')).toBe(false);
  });

  it('allows internal file URLs and dev server URLs', () => {
    expect(isAllowedInternalAppUrl('file:///tmp/index.html')).toBe(true);
    expect(isAllowedInternalAppUrl('http://localhost:5173/settings', 'http://localhost:5173')).toBe(true);
    expect(isAllowedInternalAppUrl('http://localhost:5173/settings')).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { buildChromeUserAgent, sanitizeUserAgentForWhatsApp } from '../src/main/user-agent';

describe('Chrome-style User-Agent', () => {
  it('uses the real Chromium version and omits Electron token', () => {
    const ua = buildChromeUserAgent('156.0.8078.129');
    expect(ua).toContain('Chrome/156.0.8078.129');
    expect(ua).not.toContain('Electron/');
    expect(ua).toContain('Safari/537.36');
  });

  it('sanitizes fallback UA (defensive: strips legacy brand tokens too)', () => {
    // Intentional legacy token string: verifies defensive cleanup only.
    const ua = sanitizeUserAgentForWhatsApp('Mozilla/5.0 Electron/33.4.11 WhatsLinux/0.1.0', '156.0.8078.129');
    expect(ua).toContain('Chrome/156.0.8078.129');
    expect(ua).not.toContain('Electron/');
    expect(ua).not.toContain('WhatsLinux/');
  });
});

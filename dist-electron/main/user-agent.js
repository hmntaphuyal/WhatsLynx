"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildChromeUserAgent = buildChromeUserAgent;
exports.sanitizeUserAgentForWhatsApp = sanitizeUserAgentForWhatsApp;
function buildChromeUserAgent(chromeVersion, platform = process.platform) {
    const ver = chromeVersion?.trim() || '0.0.0.0';
    if (platform === 'darwin') {
        return `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${ver} Safari/537.36`;
    }
    if (platform === 'win32') {
        return `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${ver} Safari/537.36`;
    }
    // Linux (X11) UA is broadly compatible; WhatsApp Web works well with Chrome-style UA.
    return `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${ver} Safari/537.36`;
}
function sanitizeUserAgentForWhatsApp(defaultUa, chromeVersion) {
    // Prefer a clean Chrome UA. If we must fall back, strip Electron tokens.
    const chromeUa = buildChromeUserAgent(chromeVersion);
    if (chromeUa.includes(`Chrome/${chromeVersion}`))
        return chromeUa;
    return defaultUa
        .replace(/\sElectron\/\S+/g, '')
        .replace(/\sWhatsLynx\/\S+/gi, '')
        .replace(/\sWhatsLinux\/\S+/gi, '')
        .trim();
}
//# sourceMappingURL=user-agent.js.map
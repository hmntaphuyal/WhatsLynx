"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WHATSAPP_ORIGIN = void 0;
exports.isAllowedWhatsAppUrl = isAllowedWhatsAppUrl;
exports.isAllowedInternalAppUrl = isAllowedInternalAppUrl;
exports.WHATSAPP_ORIGIN = 'https://web.whatsapp.com';
function isAllowedWhatsAppUrl(target) {
    try {
        const url = new URL(target);
        return url.protocol === 'https:' && url.origin === exports.WHATSAPP_ORIGIN;
    }
    catch {
        return false;
    }
}
function isAllowedInternalAppUrl(target, devServerUrl) {
    if (target.startsWith('file://'))
        return true;
    if (devServerUrl && target.startsWith(devServerUrl))
        return true;
    return false;
}
//# sourceMappingURL=url.js.map
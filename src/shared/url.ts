export const WHATSAPP_ORIGIN = 'https://web.whatsapp.com';

export function isAllowedWhatsAppUrl(target: string): boolean {
  try {
    const url = new URL(target);
    return url.protocol === 'https:' && url.origin === WHATSAPP_ORIGIN;
  } catch {
    return false;
  }
}

export function isAllowedInternalAppUrl(target: string, devServerUrl?: string): boolean {
  if (target.startsWith('file://')) return true;
  if (devServerUrl && target.startsWith(devServerUrl)) return true;
  return false;
}

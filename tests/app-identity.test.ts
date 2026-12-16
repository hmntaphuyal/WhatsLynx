import { describe, expect, it } from 'vitest';
import {
  APP_ID,
  WINDOWS_APPLICATION_ID,
  WINDOWS_AUMID,
  WINDOWS_PACKAGE_FAMILY_NAME,
  isWindowsMsixContext,
  resolveAppUserModelId
} from '../src/shared/app-identity';

describe('Windows application identity', () => {
  it('uses the exact installed MSIX identity', () => {
    expect(WINDOWS_PACKAGE_FAMILY_NAME).toBe('HemantaP.WhatsLynx_zfgrnstb7352g');
    expect(WINDOWS_APPLICATION_ID).toBe('WhatsLynx');
    expect(WINDOWS_AUMID).toBe('HemantaP.WhatsLynx_zfgrnstb7352g!WhatsLynx');
  });

  it('detects an installed MSIX runtime from environment or WindowsApps path', () => {
    const installedPath = 'C:\\Program Files\\WindowsApps\\HemantaP.WhatsLynx_0.1.0.0_x64__zfgrnstb7352g';

    expect(isWindowsMsixContext({
      platform: 'win32',
      packaged: true,
      env: {},
      paths: [installedPath]
    })).toBe(true);

    expect(isWindowsMsixContext({
      platform: 'win32',
      packaged: true,
      env: { APP_PACKAGE_FAMILY_NAME: WINDOWS_PACKAGE_FAMILY_NAME },
      paths: []
    })).toBe(true);
  });

  it('keeps dev and unpackaged Windows builds on the non-MSIX AUMID', () => {
    expect(resolveAppUserModelId({
      platform: 'win32',
      packaged: false,
      env: {},
      paths: ['C:\\Users\\dev\\WhatsLynx']
    })).toBe(APP_ID);

    expect(resolveAppUserModelId({
      platform: 'win32',
      packaged: true,
      env: {},
      paths: ['C:\\build\\win-unpacked\\WhatsLynx.exe']
    })).toBe(APP_ID);
  });

  it('does not apply Windows AUMIDs on Linux or macOS', () => {
    expect(resolveAppUserModelId({
      platform: 'linux',
      packaged: true,
      env: { APP_PACKAGE_FAMILY_NAME: WINDOWS_PACKAGE_FAMILY_NAME },
      paths: ['/opt/WhatsLynx/whatslynx']
    })).toBe(APP_ID);
  });
});

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { afterEach, describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const identity = require('../src/shared/app-identity.json');
const pkg = require('../package.json');
const {
  validateAppxManifest,
  validateAssets,
  publisherId,
  APPX_ASSETS_DIR,
  APP_LIST_TARGET_SIZES,
  APP_LIST_SUFFIXES,
  APPX_SCALES,
  COLORFUL_THEME_LIGHT_SUFFIX,
  LIGHT_THEME_SCALE_ASSETS
} = require('../scripts/validate-appx-manifest.cjs') as {
  validateAppxManifest: (manifestPath: string) => { aumid: string };
  validateAssets: (rootDir?: string) => void;
  publisherId: (publisher: string) => string;
  APPX_ASSETS_DIR: string;
  APP_LIST_TARGET_SIZES: number[];
  APP_LIST_SUFFIXES: string[];
  APPX_SCALES: number[];
  COLORFUL_THEME_LIGHT_SUFFIX: string;
  LIGHT_THEME_SCALE_ASSETS: Record<string, [number, number]>;
};

const tempDirs: string[] = [];

function writeManifest(xml: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'whatslynx-appx-'));
  tempDirs.push(dir);
  const file = path.join(dir, 'AppxManifest.xml');
  fs.writeFileSync(file, xml);
  return file;
}

function sampleManifest(): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<Package xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
  xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
  xmlns:desktop="http://schemas.microsoft.com/appx/manifest/desktop/windows10"
  xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities">
  <Identity Name="${identity.windows.identityName}"
    ProcessorArchitecture="x64"
    Publisher='${identity.windows.publisher}'
    Version="0.1.0.0" />
  <Properties>
    <DisplayName>${identity.name}</DisplayName>
    <PublisherDisplayName>${identity.windows.publisherDisplayName}</PublisherDisplayName>
    <Description>${identity.description}</Description>
    <Logo>assets\\StoreLogo.png</Logo>
  </Properties>
  <Resources>
    <Resource Language="en-US" />
  </Resources>
  <Dependencies>
    <TargetDeviceFamily Name="Windows.Desktop" MinVersion="${identity.windows.minVersion}" MaxVersionTested="${identity.windows.maxVersionTested}" />
  </Dependencies>
  <Capabilities>
    <rescap:Capability Name="runFullTrust"/>
  </Capabilities>
  <Applications>
    <Application Id="${identity.windows.applicationId}" Executable="app\\WhatsLynx.exe" EntryPoint="Windows.FullTrustApplication">
      <uap:VisualElements
       BackgroundColor="${pkg.build.appx.backgroundColor}"
       DisplayName="${identity.name}"
       Square150x150Logo="assets\\Square150x150Logo.png"
       Square44x44Logo="assets\\Square44x44Logo.png"
       Description="${identity.description}">
        <uap:LockScreen Notification="badgeAndTileText" BadgeLogo="assets\\BadgeLogo.png" />
        <uap:DefaultTile Wide310x150Logo="assets\\Wide310x150Logo.png" Square310x310Logo="assets\\LargeTile.png" Square71x71Logo="assets\\SmallTile.png" />
        <uap:SplashScreen Image="assets\\SplashScreen.png" />
      </uap:VisualElements>
    </Application>
  </Applications>
</Package>`;
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('AppxManifest validation hook', () => {
  it('derives the package family hash exactly as Windows does', () => {
    expect(publisherId('CN=Microsoft Corporation, O=Microsoft Corporation, L=Redmond, S=Washington, C=US')).toBe('8wekyb3d8bbwe');
    expect(publisherId(identity.windows.publisher)).toBe('zfgrnstb7352g');
  });

  it('keeps MSIX assets where Electron Builder actually reads them', () => {
    expect(APPX_ASSETS_DIR).toBe(path.join('build', 'appx'));
    expect(() => validateAssets()).not.toThrow();
  });

  it('requires targetsize and unplated app-list assets to avoid Windows taskbar icon plating', () => {
    expect(APP_LIST_TARGET_SIZES).toEqual([16, 20, 24, 30, 32, 36, 40, 48, 60, 64, 72, 80, 96, 256]);
    expect(APP_LIST_SUFFIXES).toEqual(['', '_altform-unplated', '_altform-lightunplated']);

    const missing = path.join(os.tmpdir(), 'whatslynx-missing-unplated-' + Date.now());
    tempDirs.push(missing);
    fs.mkdirSync(path.join(missing, 'build', 'appx'), { recursive: true });
    for (const name of fs.readdirSync(path.resolve('build/appx'))) {
      if (name.includes('_altform-unplated')) continue;
      fs.copyFileSync(path.resolve('build/appx', name), path.join(missing, 'build', 'appx', name));
    }
    expect(() => validateAssets(missing)).toThrow(/altform-unplated/);
  });

  it('requires Windows 10 light-theme scale assets to avoid Start/search plates', () => {
    expect(COLORFUL_THEME_LIGHT_SUFFIX).toBe('_altform-colorful_theme-light');
    expect(APPX_SCALES).toEqual([100, 125, 150, 200, 400]);
    expect(Object.keys(LIGHT_THEME_SCALE_ASSETS)).toEqual([
      'Square44x44Logo',
      'Square150x150Logo',
      'StoreLogo'
    ]);

    const missing = path.join(os.tmpdir(), 'whatslynx-missing-light-theme-' + Date.now());
    tempDirs.push(missing);
    fs.mkdirSync(path.join(missing, 'build', 'appx'), { recursive: true });
    for (const name of fs.readdirSync(path.resolve('build/appx'))) {
      if (name.endsWith(`${COLORFUL_THEME_LIGHT_SUFFIX}.png`)) continue;
      fs.copyFileSync(path.resolve('build/appx', name), path.join(missing, 'build', 'appx', name));
    }
    expect(() => validateAssets(missing)).toThrow(/altform-colorful_theme-light/);
  });

  it('accepts a correctly branded generated manifest with transparent tile background', () => {
    expect(pkg.build.appx.backgroundColor).toBe('transparent');
    const result = validateAppxManifest(writeManifest(sampleManifest()));
    expect(result.aumid).toBe('HemantaP.WhatsLynx_zfgrnstb7352g!WhatsLynx');
  });

  it('rejects a manifest without BadgeLogo, as produced when assets are in the wrong directory', () => {
    const xml = sampleManifest().replace(/<uap:LockScreen\b[^>]*\/>/, '');
    expect(() => validateAppxManifest(writeManifest(xml))).toThrow(/BadgeLogo asset path is wrong/);
  });

  it('rejects a wrong application ID', () => {
    const xml = sampleManifest().replace(
      `Application Id="${identity.windows.applicationId}"`,
      'Application Id="WrongApp"'
    );
    expect(() => validateAppxManifest(writeManifest(xml))).toThrow(/Application.Id is wrong/);
  });

  it('rejects missing MSIX asset paths', () => {
    const xml = sampleManifest().replace('assets\\Square44x44Logo.png', 'assets\\SampleAppx.44x44.png');
    expect(() => validateAppxManifest(writeManifest(xml))).toThrow(/Square44x44Logo asset path is wrong/);
  });
});

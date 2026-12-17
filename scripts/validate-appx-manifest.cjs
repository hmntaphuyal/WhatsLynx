#!/usr/bin/env node
/**
 * Enforces Windows package identity, description, and asset branding before
 * makeappx packs the MSIX. Used both as an electron-builder
 * `appxManifestCreated` hook and as a standalone local check.
 */
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const REPO_ROOT = path.resolve(__dirname, '..');
const IDENTITY = require('../src/shared/app-identity.json');

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

// Electron Builder hard-codes the AppX asset directory as <buildResources>/appx.
// With the default buildResources="build", this must be build/appx.
const APPX_ASSETS_DIR = path.join('build', 'appx');

// Required for Windows taskbar/start/search/app list. Missing unplated
// targetsize assets makes Windows render a small icon inside a plate.
const APP_LIST_TARGET_SIZES = [16, 20, 24, 30, 32, 36, 40, 48, 60, 64, 72, 80, 96, 256];
const APP_LIST_SUFFIXES = ['', '_altform-unplated', '_altform-lightunplated'];

// Windows 10 can add a contrast plate in Start/search when the light-theme
// scale variants are absent. The file names must share the manifest base name.
const COLORFUL_THEME_LIGHT_SUFFIX = '_altform-colorful_theme-light';
const LIGHT_THEME_SCALE_ASSETS = {
  Square44x44Logo: [44, 44],
  Square150x150Logo: [150, 150],
  StoreLogo: [50, 50]
};

const EXPECTED_ASSETS = {
  'StoreLogo.png': [50, 50],
  'Square44x44Logo.png': [44, 44],
  'Square150x150Logo.png': [150, 150],
  'Wide310x150Logo.png': [310, 150],
  'LargeTile.png': [310, 310],
  'SmallTile.png': [71, 71],
  'SplashScreen.png': [620, 300],
  'BadgeLogo.png': [24, 24]
};

const SCALE_ASSETS = {
  StoreLogo: [50, 50],
  Square44x44Logo: [44, 44],
  Square150x150Logo: [150, 150],
  Wide310x150Logo: [310, 150],
  LargeTile: [310, 310],
  SmallTile: [71, 71],
  SplashScreen: [620, 300],
  BadgeLogo: [24, 24]
};
const APPX_SCALES = [100, 125, 150, 200, 400];

function fail(message) {
  throw new Error(`[appx-manifest] ${message}`);
}

function assert(condition, message) {
  if (!condition) fail(message);
}

function assertEqual(actual, expected, label) {
  assert(actual === expected, `${label} is ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`);
}

function countOccurrences(text, needle) {
  let count = 0;
  let index = text.indexOf(needle);
  while (index !== -1) {
    count += 1;
    index = text.indexOf(needle, index + needle.length);
  }
  return count;
}

function expectedWindowsVersion(version) {
  const [major, minor, patch] = String(version).split('.').map(Number);
  assert([major, minor, patch].every(Number.isInteger), `Invalid package version: ${version}`);
  return `${major}.${minor}.${patch}.0`;
}

/**
 * Windows derives the publisher ID from the first 8 bytes of the UTF-16LE
 * SHA-256 of the publisher string, zero-padded to the next 5-bit boundary.
 */
function publisherId(publisher) {
  const alphabet = '0123456789abcdefghjkmnpqrstvwxyz';
  const digest = crypto.createHash('sha256').update(publisher, 'utf16le').digest();
  const bits = Array.from(digest.subarray(0, 8), (byte) => byte.toString(2).padStart(8, '0')).join('') + '0';
  let result = '';
  for (let index = 0; index < bits.length; index += 5) {
    result += alphabet[parseInt(bits.slice(index, index + 5), 2)];
  }
  return result;
}

function expectedPackageFamilyName() {
  return `${IDENTITY.windows.identityName}_${publisherId(IDENTITY.windows.publisher)}`;
}

function validatePackageJson(rootDir = REPO_ROOT) {
  const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
  const appx = pkg.build && pkg.build.appx;
  const win = pkg.build && pkg.build.win;

  assertEqual(IDENTITY.windows.packageFamilyName, expectedPackageFamilyName(), 'packageFamilyName derived from publisher');
  assertEqual(IDENTITY.windows.aumid, `${IDENTITY.windows.packageFamilyName}!${IDENTITY.windows.applicationId}`, 'AUMID');
  assert(appx, 'build.appx is missing from package.json');
  assertEqual(pkg.description, IDENTITY.description, 'description');
  assertEqual(appx.identityName, IDENTITY.windows.identityName, 'build.appx.identityName');
  assertEqual(appx.publisher, IDENTITY.windows.publisher, 'build.appx.publisher');
  assertEqual(appx.publisherDisplayName, IDENTITY.windows.publisherDisplayName, 'build.appx.publisherDisplayName');
  assertEqual(appx.applicationId, IDENTITY.windows.applicationId, 'build.appx.applicationId');
  assertEqual(appx.displayName, IDENTITY.name, 'build.appx.displayName');
  assertEqual(appx.minVersion, IDENTITY.windows.minVersion, 'build.appx.minVersion');
  assertEqual(appx.maxVersionTested, IDENTITY.windows.maxVersionTested, 'build.appx.maxVersionTested');
  assertEqual(appx.artifactName, 'WhatsLynx-${version}-${arch}.msix', 'build.appx.artifactName');
  assertEqual(win && win.icon, 'build/icons/icon.ico', 'build.win.icon');
  assert(Array.isArray(win.target) && win.target.length === 1, 'build.win.target must contain only the appx target');
  assertEqual(win.target[0] && win.target[0].target, 'appx', 'Windows target');
  assert(!JSON.stringify(pkg.build).includes('nsis'), 'NSIS must not be configured');
  assert(!JSON.stringify(pkg.build).includes('portable'), 'Portable EXE must not be configured');
  return pkg;
}

function readPngSize(file) {
  const data = fs.readFileSync(file);
  assert(data.subarray(0, 8).equals(PNG_SIGNATURE), `MSIX asset is not a PNG: ${path.basename(file)}`);
  return { width: data.readUInt32BE(16), height: data.readUInt32BE(20), data };
}

function assertPng(file, expectedWidth, expectedHeight) {
  assert(fs.existsSync(file), `Missing MSIX asset: ${path.relative(REPO_ROOT, file).replace(/\\/g, '/')}`);
  const { width, height } = readPngSize(file);
  assertEqual(width, expectedWidth, `${path.basename(file)} width`);
  assertEqual(height, expectedHeight, `${path.basename(file)} height`);
}

function validateAssets(rootDir = REPO_ROOT) {
  for (const [name, [expectedWidth, expectedHeight]] of Object.entries(EXPECTED_ASSETS)) {
    assertPng(path.join(rootDir, APPX_ASSETS_DIR, name), expectedWidth, expectedHeight);
  }

  // Target-size app list icons (taskbar/start/search). These must exist in
  // default, dark-unplated, and light-unplated forms or Windows shows a small
  // plated icon.
  for (const size of APP_LIST_TARGET_SIZES) {
    for (const suffix of APP_LIST_SUFFIXES) {
      const name = `Square44x44Logo.targetsize-${size}${suffix}.png`;
      assertPng(path.join(rootDir, APPX_ASSETS_DIR, name), size, size);
    }
  }

  // Scale assets for tile/store/badge/splash resources.
  for (const [baseName, [baseWidth, baseHeight]] of Object.entries(SCALE_ASSETS)) {
    for (const scale of APPX_SCALES) {
      const width = Math.ceil(baseWidth * scale / 100);
      const height = Math.ceil(baseHeight * scale / 100);
      const name = `${baseName}.scale-${scale}.png`;
      assertPng(path.join(rootDir, APPX_ASSETS_DIR, name), width, height);
    }
  }

  // Windows 10 light-theme variants for app icon, medium tile, and package logo.
  for (const [baseName, [baseWidth, baseHeight]] of Object.entries(LIGHT_THEME_SCALE_ASSETS)) {
    for (const scale of APPX_SCALES) {
      const width = Math.ceil(baseWidth * scale / 100);
      const height = Math.ceil(baseHeight * scale / 100);
      const name = `${baseName}.scale-${scale}${COLORFUL_THEME_LIGHT_SUFFIX}.png`;
      assertPng(path.join(rootDir, APPX_ASSETS_DIR, name), width, height);
    }
  }
}

function validateAppxManifest(manifestPath, rootDir = REPO_ROOT) {
  const pkg = validatePackageJson(rootDir);
  validateAssets(rootDir);

  assert(manifestPath && fs.existsSync(manifestPath), `Manifest not found: ${manifestPath}`);
  const xml = fs.readFileSync(manifestPath, 'utf8');

  const identityTag = xml.match(/<Identity\b[^>]*\/>/);
  assert(identityTag, 'Identity element is missing');
  assert(identityTag[0].includes(`Name="${IDENTITY.windows.identityName}"`), 'Identity.Name is wrong');
  assert(identityTag[0].includes('ProcessorArchitecture="x64"'), 'Identity.ProcessorArchitecture must be x64');
  assert(identityTag[0].includes(`Publisher='${IDENTITY.windows.publisher}'`), 'Identity.Publisher is wrong');
  assert(identityTag[0].includes(`Version="${expectedWindowsVersion(pkg.version)}"`), 'Identity.Version is wrong');

  const applicationTag = xml.match(/<Application\b[^>]*>/);
  assert(applicationTag, 'Application element is missing');
  assert(applicationTag[0].includes(`Id="${IDENTITY.windows.applicationId}"`), 'Application.Id is wrong');
  assert(applicationTag[0].includes('Executable="app\\WhatsLynx.exe"'), 'Application.Executable is wrong');
  assert(applicationTag[0].includes('EntryPoint="Windows.FullTrustApplication"'), 'Application.EntryPoint is wrong');

  assertEqual(countOccurrences(xml, `<DisplayName>${IDENTITY.name}</DisplayName>`), 1, 'DisplayName occurrences');
  assert(xml.includes(`DisplayName="${IDENTITY.name}"`), 'VisualElements.DisplayName is wrong');
  assertEqual(countOccurrences(xml, `<PublisherDisplayName>${IDENTITY.windows.publisherDisplayName}</PublisherDisplayName>`), 1, 'PublisherDisplayName occurrences');
  assertEqual(countOccurrences(xml, `<Description>${IDENTITY.description}</Description>`), 1, 'Description occurrences');
  assert(xml.includes(`Description="${IDENTITY.description}"`), 'VisualElements.Description is wrong');

  assert(xml.includes(`<Logo>assets\\StoreLogo.png</Logo>`), 'Properties.Logo asset path is wrong');
  assert(xml.includes(`BackgroundColor="${appxBackgroundColor(pkg)}"`), 'VisualElements.BackgroundColor is wrong');
  assert(xml.includes(`Square150x150Logo="assets\\Square150x150Logo.png"`), 'Square150x150Logo asset path is wrong');
  assert(xml.includes(`Square44x44Logo="assets\\Square44x44Logo.png"`), 'Square44x44Logo asset path is wrong');
  assert(xml.includes(`<uap:LockScreen Notification="badgeAndTileText" BadgeLogo="assets\\BadgeLogo.png" />`), 'BadgeLogo asset path is wrong');
  assert(xml.includes(`Wide310x150Logo="assets\\Wide310x150Logo.png"`), 'Wide310x150Logo asset path is wrong');
  assert(xml.includes(`Square310x310Logo="assets\\LargeTile.png"`), 'LargeTile asset path is wrong');
  assert(xml.includes(`Square71x71Logo="assets\\SmallTile.png"`), 'SmallTile asset path is wrong');
  assert(xml.includes(`<uap:SplashScreen Image="assets\\SplashScreen.png" />`), 'SplashScreen asset path is wrong');

  assert(xml.includes(`<Resource Language="en-US" />`), 'Resource language must be en-US');
  assert(xml.includes(`MinVersion="${IDENTITY.windows.minVersion}"`), 'MinVersion is wrong');
  assert(xml.includes(`MaxVersionTested="${IDENTITY.windows.maxVersionTested}"`), 'MaxVersionTested is wrong');
  assert(xml.includes('<rescap:Capability Name="runFullTrust"/>'), 'runFullTrust capability is missing');

  assert(!xml.includes('SampleAppx'), 'Default Electron Builder sample assets must not be used');
  assert(!xml.includes('EDIT-ME'), 'Placeholder publisher must not be used');
  assert(!xml.includes('CN=ms'), 'Fallback publisher CN=ms must not be used');
  assert(!xml.includes('for Linux.'), 'Manifest description must not be Linux-only');
  assert(!xml.includes('<uap:ShowNameOnTiles>'), 'ShowNameOnTiles must remain disabled');

  // The packaged assets directory must contain the unplated target-size icons.
  // This catches a common packaging mistake where build/appx was updated but the
  // packaged MSIX contains stale assets.
  const manifestDir = path.dirname(manifestPath);
  const assetsDir = path.join(manifestDir, 'assets');
  if (fs.existsSync(assetsDir)) {
    for (const size of APP_LIST_TARGET_SIZES) {
      for (const suffix of ['_altform-unplated', '_altform-lightunplated']) {
        const file = path.join(assetsDir, `Square44x44Logo.targetsize-${size}${suffix}.png`);
        assert(fs.existsSync(file), `Packaged asset missing: assets/${path.basename(file)}`);
      }
    }
    for (const baseName of Object.keys(LIGHT_THEME_SCALE_ASSETS)) {
      for (const scale of APPX_SCALES) {
        const file = path.join(assetsDir, `${baseName}.scale-${scale}${COLORFUL_THEME_LIGHT_SUFFIX}.png`);
        assert(fs.existsSync(file), `Packaged asset missing: assets/${path.basename(file)}`);
      }
    }
  }

  return {
    identityName: IDENTITY.windows.identityName,
    publisher: IDENTITY.windows.publisher,
    applicationId: IDENTITY.windows.applicationId,
    aumid: IDENTITY.windows.aumid,
    version: expectedWindowsVersion(pkg.version)
  };
}

function appxBackgroundColor(pkg) {
  return (pkg.build.appx && pkg.build.appx.backgroundColor) || '#464646';
}

async function appxManifestCreated(manifestPath) {
  // Keep a copy so Windows users can inspect the exact manifest if validation fails.
  const diagnosticPath = path.join(REPO_ROOT, 'release', 'AppxManifest.generated.xml');
  try {
    fs.mkdirSync(path.dirname(diagnosticPath), { recursive: true });
    fs.copyFileSync(manifestPath, diagnosticPath);
  } catch (error) {
    console.warn(`[appx-manifest] could not save diagnostic manifest: ${error instanceof Error ? error.message : error}`);
  }

  try {
    const result = validateAppxManifest(manifestPath);
    console.log(`[appx-manifest] validated ${result.identityName} / ${result.applicationId} (AUMID: ${result.aumid})`);
    return result;
  } catch (error) {
    console.error(`[appx-manifest] generated manifest saved to ${diagnosticPath}`);
    throw error;
  }
}

function main() {
  const arg = process.argv[2];
  if (arg === '--check-config') {
    validatePackageJson();
    validateAssets();
    console.log('[appx-manifest] package.json identity and MSIX assets are valid');
    return;
  }
  if (!arg || arg.startsWith('--')) {
    throw new Error('Usage: validate-appx-manifest.cjs <path-to-AppxManifest.xml> | --check-config');
  }

  const result = validateAppxManifest(path.resolve(arg));
  console.log(`[appx-manifest] validated ${result.identityName} / ${result.applicationId} (AUMID: ${result.aumid})`);
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

module.exports = {
  default: appxManifestCreated,
  appxManifestCreated,
  validateAppxManifest,
  validatePackageJson,
  validateAssets,
  publisherId,
  APPX_ASSETS_DIR,
  APP_LIST_TARGET_SIZES,
  APP_LIST_SUFFIXES,
  APPX_SCALES,
  COLORFUL_THEME_LIGHT_SUFFIX,
  LIGHT_THEME_SCALE_ASSETS,
  EXPECTED_ASSETS,
  SCALE_ASSETS
};

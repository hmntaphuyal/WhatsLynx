import identity from './app-identity.json';

/**
 * Single source of truth for runtime and package identity.
 *
 * `APP_ID` is used for development/unpackaged builds and for Electron's
 * non-MSIX app identity. The Windows values must stay identical to the
 * generated AppxManifest.xml; `scripts/validate-appx-manifest.cjs` enforces
 * that during Windows packaging.
 */
export const APP_ID = identity.appId;
export const APP_NAME = identity.name;
export const APP_DESCRIPTION = identity.description;
export const APP_REPO = identity.repository;

export const WINDOWS_IDENTITY_NAME = identity.windows.identityName;
export const WINDOWS_PUBLISHER = identity.windows.publisher;
export const WINDOWS_PUBLISHER_DISPLAY_NAME = identity.windows.publisherDisplayName;
export const WINDOWS_APPLICATION_ID = identity.windows.applicationId;
export const WINDOWS_PACKAGE_FAMILY_NAME = identity.windows.packageFamilyName;
export const WINDOWS_AUMID = identity.windows.aumid;
export const WINDOWS_MIN_VERSION = identity.windows.minVersion;
export const WINDOWS_MAX_VERSION_TESTED = identity.windows.maxVersionTested;

export interface AppUserModelIdContext {
  platform: string;
  packaged: boolean;
  env: Record<string, string | undefined>;
  paths: Array<string | undefined>;
}

function normalized(value: string): string {
  return value.toLowerCase().replace(/\//g, '\\');
}

function isWindowsAppsPath(value: string): boolean {
  return normalized(value).includes('\\windowsapps\\');
}

function hasPackageFamilyPath(value: string): boolean {
  return normalized(value).includes(normalized(WINDOWS_PACKAGE_FAMILY_NAME));
}

/**
 * Detect an installed MSIX context without trusting only `app.isPackaged`.
 * Packaged but unpackaged Windows builds (for example win-unpacked) keep the
 * development AUMID so they cannot masquerade as the Store/MSIX package.
 */
export function isWindowsMsixContext(context: AppUserModelIdContext): boolean {
  if (context.platform !== 'win32' || !context.packaged) return false;

  const envFamily = context.env.APP_PACKAGE_FAMILY_NAME || context.env.PACKAGE_FAMILY_NAME;
  const fullName = context.env.APP_PACKAGE_FULL_NAME || context.env.PACKAGE_FULL_NAME;
  if (envFamily && normalized(envFamily) === normalized(WINDOWS_PACKAGE_FAMILY_NAME)) return true;
  if (fullName && normalized(fullName).startsWith(`${normalized(WINDOWS_PACKAGE_FAMILY_NAME)}_`)) return true;

  return context.packaged && context.paths.some((value) => {
    if (!value) return false;
    return isWindowsAppsPath(value) || hasPackageFamilyPath(value);
  });
}

export function resolveAppUserModelId(context: AppUserModelIdContext): string {
  return isWindowsMsixContext(context) ? WINDOWS_AUMID : APP_ID;
}

import { app } from 'electron';
import { APP_NAME, resolveAppUserModelId } from '../shared/app-identity';

/**
 * Must run at module startup, before `app.whenReady()` and before any
 * BrowserWindow is created. Windows shell grouping (Taskbar, Alt+Tab, jump
 * lists, Settings) is keyed by this AppUserModelID.
 */
export function configureAppIdentity(): string {
  const appUserModelId = resolveAppUserModelId({
    platform: process.platform,
    packaged: app.isPackaged,
    env: process.env,
    paths: [process.execPath, app.getAppPath(), process.env.APP_PACKAGE_PATH]
  });

  app.setName(APP_NAME);
  app.setAppUserModelId(appUserModelId);
  console.info('[identity] appUserModelId:', appUserModelId);
  return appUserModelId;
}

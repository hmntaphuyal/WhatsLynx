import { app, Menu, Tray, nativeImage, type BrowserWindow } from 'electron';
import path from 'node:path';
import { APP_NAME } from '../shared/types';

export interface TrayHandlers {
  getMainWindow: () => BrowserWindow | null;
  showMainWindow: () => void;
  hideMainWindow: () => void;
  reload: () => void;
  openSettings: () => void;
  openAbout: () => void;
  quit: () => void;
  isCloseToTrayEnabled: () => boolean;
}

let tray: Tray | null = null;

function resolveIconPath(): string {
  const base = app.isPackaged ? app.getAppPath() : process.cwd();
  return path.join(base, 'build', 'icons', 'png', '32x32.png');
}

export function createTray(handlers: TrayHandlers): Tray {
  if (tray) return tray;

  const iconPath = resolveIconPath();
  let image = nativeImage.createFromPath(iconPath);
  if (image.isEmpty()) {
    // Fallback empty icon to avoid crash; Electron will show a blank placeholder.
    image = nativeImage.createEmpty();
  }

  tray = new Tray(image);
  tray.setToolTip(APP_NAME);

  const rebuildMenu = () => {
    const win = handlers.getMainWindow();
    const visible = win?.isVisible() ?? false;
    const contextMenu = Menu.buildFromTemplate([
      {
        label: visible ? 'Hide WhatsLynx' : 'Show WhatsLynx',
        click: () => {
          if (visible) handlers.hideMainWindow();
          else handlers.showMainWindow();
        }
      },
      { label: 'Reload WhatsApp', click: () => handlers.reload() },
      { type: 'separator' },
      { label: 'Settings', click: () => handlers.openSettings() },
      {
        label: 'About WhatsLynx',
        click: () => {
          handlers.openAbout();
        }
      },
      { type: 'separator' },
      {
        label: 'Quit',
        click: () => handlers.quit()
      }
    ]);
    tray?.setContextMenu(contextMenu);
  };

  rebuildMenu();

  tray.on('click', () => {
    const win = handlers.getMainWindow();
    if (!win) {
      handlers.showMainWindow();
      return;
    }
    if (win.isVisible()) handlers.hideMainWindow();
    else handlers.showMainWindow();
    rebuildMenu();
  });

  tray.on('double-click', () => {
    handlers.showMainWindow();
    rebuildMenu();
  });

  // Refresh menu occasionally when window state changes.
  const win = handlers.getMainWindow();
  if (win) {
    win.on('show', rebuildMenu);
    win.on('hide', rebuildMenu);
  }

  return tray;
}

export function destroyTray(): void {
  if (tray) {
    tray.destroy();
    tray = null;
  }
}

export function setTrayUnreadBadge(hasUnread: boolean): void {
  if (!tray) return;
  // Cross-desktop tray badge support is inconsistent; use tooltip as reliable fallback.
  tray.setToolTip(hasUnread ? `${APP_NAME} (unread messages)` : APP_NAME);
}

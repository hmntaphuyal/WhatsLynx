import { Notification, type BrowserWindow } from 'electron';
import { APP_NAME } from '../shared/types';

export function showNotification(options: {
  title: string;
  body: string;
  silent?: boolean;
  onClick?: () => void;
}): void {
  if (!Notification.isSupported()) return;
  const notification = new Notification({
    title: options.title || APP_NAME,
    body: options.body,
    silent: options.silent
  });
  if (options.onClick) {
    notification.on('click', options.onClick);
  }
  notification.show();
}

export function focusMainWindow(win: BrowserWindow | null): void {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

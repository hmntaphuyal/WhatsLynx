import { app, BrowserWindow, screen } from 'electron';
import fs from 'node:fs';
import path from 'node:path';

export interface WindowState {
  width: number;
  height: number;
  x?: number;
  y?: number;
  isMaximized: boolean;
  isFullScreen: boolean;
}

const DEFAULT_STATE: WindowState = {
  width: 1200,
  height: 800,
  isMaximized: false,
  isFullScreen: false
};

function stateFile(): string {
  return path.join(app.getPath('userData'), 'window-state.json');
}

export function loadWindowState(): WindowState {
  try {
    if (!fs.existsSync(stateFile())) return { ...DEFAULT_STATE };
    const raw = JSON.parse(fs.readFileSync(stateFile(), 'utf8')) as Partial<WindowState>;
    const state: WindowState = {
      width: typeof raw.width === 'number' ? raw.width : DEFAULT_STATE.width,
      height: typeof raw.height === 'number' ? raw.height : DEFAULT_STATE.height,
      x: typeof raw.x === 'number' ? raw.x : undefined,
      y: typeof raw.y === 'number' ? raw.y : undefined,
      isMaximized: Boolean(raw.isMaximized),
      isFullScreen: Boolean(raw.isFullScreen)
    };
    return ensureVisible(state);
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function saveWindowState(win: BrowserWindow): void {
  try {
    const bounds = win.isMaximized() || win.isFullScreen() ? win.getNormalBounds() : win.getBounds();
    const state: WindowState = {
      width: bounds.width,
      height: bounds.height,
      x: bounds.x,
      y: bounds.y,
      isMaximized: win.isMaximized(),
      isFullScreen: win.isFullScreen()
    };
    fs.mkdirSync(path.dirname(stateFile()), { recursive: true });
    fs.writeFileSync(stateFile(), JSON.stringify(state, null, 2), 'utf8');
  } catch (error) {
    console.error('[window-state] Failed to save window state:', error);
  }
}

function ensureVisible(state: WindowState): WindowState {
  if (state.x === undefined || state.y === undefined) return state;
  const displays = screen.getAllDisplays();
  const visible = displays.some((display) => {
    const area = display.workArea;
    return (
      state.x! >= area.x - 100 &&
      state.y! >= area.y - 100 &&
      state.x! < area.x + area.width &&
      state.y! < area.y + area.height
    );
  });
  if (!visible) {
    return { width: state.width, height: state.height, isMaximized: state.isMaximized, isFullScreen: state.isFullScreen };
  }
  return state;
}

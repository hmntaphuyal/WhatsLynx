# Testing Notes

## Automated checks (latest local run)

Run from the repository root:

- `npm run lint` ✅
- `npm run typecheck` ✅
- `npm run test` ✅ (Vitest: 3 files, 8 tests)
- `npm run build` ✅ (renderer + main process)
- `npm run dist:linux:deb` ✅ (built `release/whatslynx-0.1.0-amd64.deb`)
- `npm run dist:linux:appimage` ✅ (built `release/whatslynx-0.1.0-x86_64.AppImage`)
- `npm run dist:linux:rpm` ⚠️ not built in this environment (`rpmbuild` not installed)

## About window verification

### Development

- Started the Vite dev server and launched Electron with `VITE_DEV_SERVER_URL=http://127.0.0.1:5173`.
- Invoked `window.whatsLynx.openAbout()` through the secure preload bridge.
- Observed a separate Electron page target at `http://127.0.0.1:5173/src/renderer/about/index.html`.
- Verified the rendered About page contains the app name, version, developer, GitHub URL, MIT license, and independent-project disclaimer.
- Reopening About while it was already open kept exactly one About window.

### Packaged `.deb`

- Built with `npx electron-builder --linux deb` (artifact: `release/whatslynx-0.1.0-amd64.deb`).
- Verified with `npx asar list` that `app.asar` contains:
  - `dist-renderer/src/renderer/about/index.html`
  - `dist-renderer/assets/about-*.js`
  - `dist-renderer/assets/app-*.js`
  - `dist-renderer/assets/app-*.css`
  - `build/icons/png/256x256.png`
- Installed the `.deb` with `dpkg` into an isolated alternate root using `fakeroot` (system-wide `/` install was not possible without root privileges in this environment); package status was `ii`.
- Launched the installed binary at `/opt/WhatsLynx/whatslynx` with remote debugging.
- Invoked `window.whatsLynx.openAbout()` and observed a separate About window with URL:
  `file:///.../resources/app.asar/dist-renderer/src/renderer/about/index.html`.
- Confirmed the URL was a local `file://` path, not `localhost`/`127.0.0.1`.
- Confirmed rendered About content: name, version, developer, GitHub URL, MIT license, and disclaimer.
- Confirmed duplicate prevention: a second `openAbout()` call did not create a second About window.
- Clicked the GitHub link in the packaged About window, accepted the external-link confirmation, and verified the URL was handed to the system browser (`xdg-open`/`BROWSER`) while the About window remained on its local `file://` URL. No GitHub page opened in an Electron window.

## Manual/desktop checks still requiring a normal user session

The following were not fully verified in this environment:

- WhatsApp Web QR login and session persistence across restarts.
- Camera/microphone permission prompts during WhatsApp Web calls/voice features.
- Desktop notification click/focus behavior.
- Tray icon visibility/behavior on GNOME (AppIndicator extension may be required) and KDE.
- Wayland vs X11 rendering on target distributions.
- System-wide `sudo apt install ./whatslynx-0.1.0-amd64.deb` (requires administrator privileges).
- Removal/reinstall of the system-wide `.deb`.
- AppImage launch on other distributions.

## Environment note

Container/CI runs should set `WHATSLYNX_DISABLE_GPU=1` before app startup; this calls `app.disableHardwareAcceleration()` before `app` is ready. On normal desktops the flag is not needed.

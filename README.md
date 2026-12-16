# WhatsLynx

<p align="center">
  <img src="src/assets/whatslynx-logo.png" alt="WhatsLynx logo" width="128" />
</p>

**WhatsLynx** is an independent, open-source WhatsApp Web desktop application for Windows 10/11 and Linux. It wraps the official [WhatsApp Web](https://web.whatsapp.com/) service in a secure Electron desktop app with native desktop integration.

- Website: https://whatslynx.hemantaphuyal.com
- Repository: https://github.com/hmntaphuyal/WhatsLynx
- Releases: https://github.com/hmntaphuyal/WhatsLynx/releases

> **Disclaimer:** WhatsLynx is an independent desktop application and is not affiliated with, endorsed by, or sponsored by WhatsApp or Meta. WhatsApp is a trademark of its respective owner.

## Features

- Loads the official WhatsApp Web (`https://web.whatsapp.com/`) — no unofficial APIs or protocol reverse engineering.
- Persistent login session using an Electron persistent session partition.
- Native Windows/Linux desktop window with application menu and keyboard shortcuts.
- System tray integration (show/hide, reload, settings, about, quit) with unread-message tooltip indicator where supported.
- Desktop notifications handled by WhatsApp Web/Electron (click to focus the app).
- Settings for startup, tray/close behavior, start minimized, theme, zoom, and notification preferences.
- Privacy controls: log out / clear local WhatsApp Web session data.
- Native About window (local bundled UI) with version, developer, license, repository link, and disclaimer.
- Dark/light/system theme preference for app-owned UI.
- Secure Electron defaults (context isolation, sandbox, no Node integration in renderer).
- External links open in the default browser after confirmation.
- Linux packaging: DEB, RPM, and AppImage.
- Windows packaging: MSIX for Windows 10/11 and Microsoft Store submission.

## Screenshots

### Login Page

![WhatsLynx Login Page](docs/screenshots/login-page.png)

## Supported Linux distributions

Packaged targets:

- Debian / Ubuntu (`.deb`)
- Fedora / RPM-based distributions (`.rpm`)
- Most modern Linux distributions via AppImage (`.AppImage`)

Compatibility depends on system libraries required by Electron/Chromium and desktop environment tray support.

## Desktop compatibility

WhatsLynx uses a single codebase for GNOME, KDE Plasma, Cinnamon, XFCE, and other freedesktop-compatible Linux desktops.

- Linux desktop entry and hicolor icons are included for launcher/dock/taskbar integration.
- Tray integration uses Electron's tray API (StatusNotifier/AppIndicator behavior depends on the desktop environment).
- Native file dialogs and system browser handoff are used.

**Note:** Some GNOME configurations require an AppIndicator extension to display tray icons. The app remains usable from the application window and menu.

## Installation

Download packages from [GitHub Releases](https://github.com/hmntaphuyal/WhatsLynx/releases).

### Windows 10/11 (MSIX)

MSIX is the only supported Windows package format. Store-signed packages are distributed by Microsoft Store; locally built packages are unsigned and require developer-mode sideloading or internal distribution.

The package identity is fixed in `src/shared/app-identity.json` and validated during packaging:

- Identity name: `HemantaP.WhatsLynx`
- Publisher: `CN=E18305FD-6F77-4310-A9BB-082C61DA05B3`
- Application ID: `WhatsLynx`
- Package family name: `HemantaP.WhatsLynx_zfgrnstb7352g`
- Runtime AUMID: `HemantaP.WhatsLynx_zfgrnstb7352g!WhatsLynx`

See [docs/MSIX.md](docs/MSIX.md) for build, signing, installation, Windows shell verification, and Partner Center requirements.

### Debian / Ubuntu / Linux Mint (.deb)

```bash
sudo apt install ./whatslynx-0.1.0-amd64.deb
```

### Fedora / RPM-based (.rpm)

```bash
sudo dnf install ./whatslynx-0.1.0-x86_64.rpm
```

### AppImage (universal)

```bash
chmod +x whatslynx-0.1.0-x86_64.AppImage
./whatslynx-0.1.0-x86_64.AppImage
```

## Build from source

### Prerequisites

- Node.js 20+ (LTS recommended)
- npm
- Git
- For Linux DEB/RPM/AppImage packaging: Linux build host
- For Windows MSIX packaging: Windows 10/11 build host with the Windows SDK (or macOS with a Windows VM); self-signed signing is not used for Store packages

### Build

```bash
git clone https://github.com/hmntaphuyal/WhatsLynx.git
cd WhatsLynx
npm install
npm run build
```

### Run in development

```bash
npm install
npm run dev
```

This starts the Vite dev server for local UI windows (Settings/About) and launches Electron.

- Dev server URL: `http://127.0.0.1:5173/`
- Settings: `http://127.0.0.1:5173/src/renderer/settings/index.html`
- About: `http://127.0.0.1:5173/src/renderer/about/index.html`

The main desktop window loads the official WhatsApp Web service (`https://web.whatsapp.com/`).

### Run built app

```bash
npm run build
npm run start
```

### Packaging commands

```bash
npm run clean                 # Remove dist-electron, dist-renderer, release
npm run icons                 # Regenerate PNG icons and the Windows ICO from src/assets/whatslynx-logo.png
npm run icons:windows         # Rebuild only build/icons/icon.ico from existing PNGs
npm run validate:windows      # Validate the ICO, MSIX assets, and package identity
npm run dist:linux            # Build DEB + RPM + AppImage
npm run dist:linux:deb        # Build DEB only
npm run dist:linux:rpm        # Build RPM only (requires rpmbuild)
npm run dist:linux:appimage   # Build AppImage only
```

Windows MSIX build (run on Windows 10/11 with the Windows SDK, or macOS with a Windows build VM):

```bash
npm run build:windows         # Build WhatsLynx-<version>-x64.msix
```

The MSIX manifest is generated during packaging and checked against `src/shared/app-identity.json` before `makeappx` runs. Do not change identity casually: changing the publisher or identity name changes the package family name, upgrade path, and AUMID. Do not use a self-signed certificate as a replacement for Microsoft Store signing.

Artifacts are written to `release/`.

## Technology stack

- Electron (desktop runtime)
- Chromium (embedded web engine, via Electron)
- React + TypeScript (Settings/About UI)
- Vite (renderer build/dev server)
- electron-builder (Linux and Windows MSIX packaging)
- Vitest + ESLint + TypeScript (quality checks)

## Security

WhatsLynx is designed as a secure wrapper, not a WhatsApp client reimplementation.

- Main window loads only the official WhatsApp Web origin.
- No WhatsApp protocol reverse engineering and no unofficial APIs.
- No collection/transmission of WhatsApp credentials, messages, contacts, or personal data to developer-controlled servers.
- No script injection into WhatsApp Web.
- Electron hardening: `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity: true`.
- External navigation is restricted; external links open in the system browser after confirmation.
- Session data is stored locally in an Electron persistent session partition and can be cleared from Settings.

See [SECURITY.md](SECURITY.md) for vulnerability reporting.

## Troubleshooting

### Tray icon not visible on GNOME
Some GNOME setups do not show AppIndicator/StatusNotifier tray icons by default. Install/enable an AppIndicator extension if you need tray visibility.

### WhatsApp Web does not load
- Check your internet connection.
- Confirm `https://web.whatsapp.com/` is reachable in a regular browser.
- Use **Reload WhatsApp** from the menu/tray.
- Use **Clear session data** in Settings if the local session is corrupted.

### MSIX installation fails
- MSIX requires Windows 10 version 1809 (build 17763) or newer.
- Unsigned local MSIX packages require Developer Mode or internal distribution.
- Store submissions must use Microsoft Partner Center signing; do not substitute a self-signed certificate.
- Confirm `build.appx.identityName` and `build.appx.publisher` match the reservation in Partner Center (`HemantaP.WhatsLynx` and `CN=E18305FD-6F77-4310-A9BB-082C61DA05B3`).
- If shell icons group with the wrong app, confirm the installed AUMID is `HemantaP.WhatsLynx_zfgrnstb7352g!WhatsLynx` and that Taskbar/Start shortcuts were recreated after installing the corrected build.

### Linux icon does not appear after install
- Confirm the package installed the desktop entry and hicolor icons (`whatslynx.desktop`, `whatslynx.png`).
- Refresh the desktop/icon cache if your environment requires it.
- On Wayland/X11 desktops, window matching uses the `whatslynx` desktop name/WM class.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

MIT — see [LICENSE](LICENSE).

## Developer

- Hemanta P.
- Website: https://whatslynx.hemantaphuyal.com
- GitHub: https://github.com/hmntaphuyal/WhatsLynx

## WhatsApp/Meta disclaimer

WhatsLynx is an independent desktop application and is not affiliated with, endorsed by, or sponsored by WhatsApp or Meta. WhatsApp is a trademark of its respective owner. WhatsLynx does not provide WhatsApp messaging services itself; it loads the official WhatsApp Web service.

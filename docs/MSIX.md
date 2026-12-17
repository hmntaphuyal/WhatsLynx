# Windows MSIX packaging

This document covers the Windows 10/11 MSIX build used for Microsoft Store submission. MSIX is the only Windows package format in this repository; NSIS installers and portable EXE targets are not configured.

## Fixed package identity

Identity lives in `src/shared/app-identity.json` and is checked against `package.json` and the generated manifest before `makeappx` runs.

| Field | Value |
| --- | --- |
| Identity name | `HemantaP.WhatsLynx` |
| Publisher | `CN=E18305FD-6F77-4310-A9BB-082C61DA05B3` |
| Application ID | `WhatsLynx` |
| Package family name | `HemantaP.WhatsLynx_zfgrnstb7352g` |
| Runtime AUMID | `HemantaP.WhatsLynx_zfgrnstb7352g!WhatsLynx` |
| Architecture | `x64` |
| Minimum OS | Windows 10 version 1809 (build 17763) |
| Capability | `runFullTrust` (full-trust desktop app) |

Do not change these values casually. The publisher and identity name determine the package family name, upgrade path, Store reservation, and AUMID. The validation hook derives the publisher ID from the publisher string and verifies `HemantaP.WhatsLynx_zfgrnstb7352g` before packing. The app calls `app.setAppUserModelId()` at module startup, before `app.whenReady()` and before any `BrowserWindow` is created:

- Installed MSIX: `HemantaP.WhatsLynx_zfgrnstb7352g!WhatsLynx`
- Development, unpackaged, or Linux: `org.whatslynx.desktop`

The installed-MSIX check uses the package family environment variable when available and otherwise verifies that the executable/app path is under `WindowsApps` or contains the installed package family name. This avoids giving unpackaged Windows builds a package identity they do not have.

## What was wrong before

- The runtime AUMID was `org.whatslynx.desktop` for every build, so Windows shell features keyed by AUMID could not reliably associate the process with the installed MSIX application.
- `BrowserWindow` icons used a PNG inside the app path. Windows now loads the packaged `icon.ico` from `resources/icons/icon.ico`.
- `build/icons/icon.ico` had six entries and was missing the required `24x24` icon.
- The manifest description came from a Linux-only `description` string.
- No build-time check verified manifest identity, description, or asset paths.
- MSIX art was stored in `build/icons/appx`, but Electron Builder only reads `<buildResources>/appx` (`build/appx`), so custom tiles were ignored and `BadgeLogo` was omitted from the generated manifest.

## Build environment

Required:

- Windows 10/11 build host (recommended), or a Windows VM
- Node.js 20+ and npm
- Windows SDK with MSIX tools (`makeappx.exe`, `makepri.exe`, `signtool.exe`)

Electron Builder cannot produce the `appx` target from plain Linux; it fails with `AppX is supported only on Windows 10 or Windows Server 2012 R2 (version number 6.3+)`. Linux DEB/RPM/AppImage builds remain unchanged.

## Icons and assets

Regenerate all icons from the master logo:

```bash
npm run icons
```

Or rebuild only the Windows ICO from existing PNGs:

```bash
npm run icons:windows
```

`build/icons/icon.ico` must contain PNG-encoded entries for:

- `16x16`
- `24x24`
- `32x32`
- `48x48`
- `64x64`
- `128x128`
- `256x256`

MSIX tile/splash assets are in `build/appx/`. Electron Builder hard-codes this directory as `<buildResources>/appx`; with `directories.buildResources: "build"`, other locations are silently ignored.

Required for correct Windows 10 taskbar/start/search icon rendering (per Microsoft app icon construction guidance):

- `Square44x44Logo.targetsize-{16,20,24,30,32,36,40,48,60,64,72,80,96,256}.png`
- `Square44x44Logo.targetsize-{size}_altform-unplated.png` (dark-theme/unplated taskbar & start)
- `Square44x44Logo.targetsize-{size}_altform-lightunplated.png` (light-theme unplated)

If the unplated targetsize assets are missing, Windows can scale the icon down and show an unwanted backplate. These taskbar assets are intentionally full-bleed and are left unchanged by the shell-surface fixes below. Regenerate with:

```bash
npm run icons:appx
```

The remaining Windows shell surfaces use different assets:

| Surface | Asset family | Branding rule |
| --- | --- | --- |
| Taskbar, Windows search, Start all apps, Alt+Tab, snap assist | `Square44x44Logo.targetsize-*` | Full-bleed, with default/unplated/light-unplated variants. This is the already-correct taskbar fix. |
| Windows 10 Start/search in light theme | `Square44x44Logo.scale-*_altform-colorful_theme-light.png` | Full-bleed light-theme variants prevent a system contrast plate. |
| Start pinned medium tile / task switcher | `Square150x150Logo*` | Full-bleed so `BackgroundColor` does not appear as a dark plate around the wolf. |
| Settings → Apps → Installed apps | Package logo (`StoreLogo*`) | Full-bleed squircle with `BackgroundColor="transparent"` avoids dark plates. |
| App Installer / MSIX double-click install dialog | Package logo (`StoreLogo*`) | Full-bleed package logo with transparent tile background. |
| Microsoft Store listing and Partner Center | Package logo plus a separately uploaded 300x300 app tile icon | The package logo is required; the listing icon is uploaded in Partner Center and can override the package image. |
| Window/title bar and tray | `resources/icons/icon.ico` plus the runtime AUMID | The ICO is packaged as an extra resource; the AUMID ties windows to the MSIX app identity. |

The package logo, tiles, and app-icon scale assets are full-bleed with `BackgroundColor="transparent"` in `AppxManifest.xml` so Windows does not render a dark plate behind the squircle in Start Menu, All Apps, or the App Installer dialog. This is a targeted asset framing/theme fix; it does not change the logo artwork, identity, publisher, AUMID, or signing configuration. See Microsoft's [app icon design](https://learn.microsoft.com/en-us/windows/apps/design/style/iconography/app-icon-design) and [app icon construction](https://learn.microsoft.com/en-us/windows/apps/design/style/iconography/app-icon-construction) guidance.

| File | Required dimensions |
| --- | --- |
| `StoreLogo.png` | 50x50 |
| `Square44x44Logo.png` | 44x44 |
| `Square150x150Logo.png` | 150x150 |
| `Wide310x150Logo.png` | 310x150 |
| `LargeTile.png` | 310x310 |
| `SmallTile.png` | 71x71 |
| `SplashScreen.png` | 620x300 |
| `BadgeLogo.png` | 24x24 |

Every base file also has `.scale-{100,125,150,200,400}.png` variants. `Square44x44Logo`, `Square150x150Logo`, and `StoreLogo` additionally have `.scale-{scale}_altform-colorful_theme-light.png` variants for Windows 10 theme handling.

Electron Builder maps these into the manifest as:

- `<Logo>assets\StoreLogo.png</Logo>`
- `Square44x44Logo="assets\Square44x44Logo.png"`
- `Square150x150Logo="assets\Square150x150Logo.png"`
- `Wide310x150Logo="assets\Wide310x150Logo.png"`
- `Square310x310Logo="assets\LargeTile.png"`
- `Square71x71Logo="assets\SmallTile.png"`
- `BadgeLogo="assets\BadgeLogo.png"`
- `<uap:SplashScreen Image="assets\SplashScreen.png" />`

`scripts/validate-appx-manifest.cjs` is wired to Electron Builder's `appxManifestCreated` hook. It rejects a build if identity, publisher, version, description, asset paths, asset dimensions, or Windows-only packaging configuration drift. It also copies the exact generated manifest to `release/AppxManifest.generated.xml` so it can be inspected after a failed build.

Run local preflight checks on any platform:

```bash
npm run validate:windows
```

## Build and sign

On the Windows build host:

```bash
npm install
npm run validate:windows
npm run build:windows
```

Output:

```text
release/WhatsLynx-0.1.0-x64.msix
```

For local sideloading, the package must be signed. Use a certificate whose subject exactly matches `build.appx.publisher`; the self-signed certificate is for local testing only.

```powershell
$cert = Get-ChildItem Cert:\CurrentUser\My |
  Where-Object { $_.Subject -eq 'CN=E18305FD-6F77-4310-A9BB-082C61DA05B3' } |
  Select-Object -First 1
if (-not $cert) { throw 'Local test certificate with the expected publisher subject was not found.' }

$signtool = 'C:\Program Files (x86)\Windows Kits\10\bin\10.0.22621.0\x64\signtool.exe'
& $signtool sign /fd SHA256 /sha1 $cert.Thumbprint .\release\WhatsLynx-0.1.0-x64.msix
& $signtool verify /pa /all .\release\WhatsLynx-0.1.0-x64.msix
```

If Electron Builder should sign during packaging, set `CSC_LINK`/`CSC_KEY_PASSWORD` for the local PFX before running `npm run build:windows`. This is not Store signing.

## Install and verify on Windows

Install (Developer Mode or a trusted local certificate is required for unsigned/local-signed packages):

```powershell
Add-AppxPackage -Path .\release\WhatsLynx-0.1.0-x64.msix
Get-AppxPackage -Name HemantaP.WhatsLynx |
  Select-Object Name, PackageFamilyName, PackageFullName, Publisher
```

Expected package family name: `HemantaP.WhatsLynx_zfgrnstb7352g`.

Unpack and inspect the generated manifest and embedded assets:

```powershell
$makeappx = 'C:\Program Files (x86)\Windows Kits\10\bin\10.0.22621.0\x64\makeappx.exe'
& $makeappx validate /p .\release\WhatsLynx-0.1.0-x64.msix
& $makeappx unpack /p .\release\WhatsLynx-0.1.0-x64.msix /d .\unpacked-msix

$patterns = 'Identity','Application Id','Description','DisplayName','Logo','Square44x44Logo','Square150x150Logo','Wide310x150Logo','BadgeLogo','SplashScreen','MinVersion'
Select-String -Path .\unpacked-msix\AppxManifest.xml -Pattern $patterns
Get-ChildItem -Recurse .\unpacked-msix\assets | Select-Object Name, Length
```

The manifest must show the exact identity/publisher/application ID above and the cross-platform description. It must not show `SampleAppx`, `EDIT-ME`, `CN=ms`, or a Linux-only description.

Manual shell verification (not possible from the Linux development environment):

1. Uninstall any older WhatsLynx build, install the corrected MSIX, and reboot or restart Explorer if Windows cached the previous shell registration.
2. Confirm the correct WhatsLynx icon in: Start menu, Start pinned tiles, taskbar, Alt+Tab, window/title bar, Apps & features / Installed apps, desktop or Start shortcut, and Windows search results.
3. Pin the app after installing the corrected build; delete stale pre-existing shortcuts that still point to an older identity.
4. Launch from the Start menu, then confirm Task Manager shows one `WhatsLynx.exe` process group and notifications are registered under WhatsLynx.
5. Confirm the runtime log contains `[identity] appUserModelId: HemantaP.WhatsLynx_zfgrnstb7352g!WhatsLynx`.
6. Scan the WhatsApp Web QR code; close and relaunch; confirm the login persists.
7. Send/receive messages, test notifications, test voice/video camera and microphone permissions, and test audio output.
8. Uninstall and reinstall cleanly.

These are manual checks; repository validation alone does not prove Windows shell/Taskbar rendering.

## Microsoft Store submission checklist

1. Reserve `HemantaP.WhatsLynx` and verify the publisher ID in Partner Center.
2. Keep `src/shared/app-identity.json`, `package.json`, and the generated manifest identical; increment `version` for every submission.
3. Build on Windows with `npm run build:windows` and run `npm run validate:windows`.
4. Run `makeappx validate` and Windows App Certification Kit (WACK); resolve all failures.
5. Set the privacy policy, screenshots, descriptions, age rating, and `runFullTrust` capability justification in Partner Center.
6. Submit the package manually through Partner Center and let Microsoft sign/certify it.
7. Do not claim Store certification until Microsoft approves the submission. Do not upload packages automatically from this repository.

# Windows MSIX packaging

This document covers the Windows 10/11 MSIX build used for Microsoft Store submission. MSIX is the only Windows package format in this repository; NSIS installers and portable EXE targets are not configured.

## Status

The repository is configured to generate a Microsoft Store-compatible MSIX package:

- Product/identity name: `WhatsLynx`
- Architecture: `x64`
- Version: from `package.json` (`0.1.0` for the current release)
- Minimum OS: Windows 10 version 1809 (build 17763)
- App container capabilities: full trust desktop app (`runFullTrust`)
- Session: persistent Electron partition (`persist:whatslinux`) so WhatsApp Web login survives restarts and updates
- Permissions: notification, media/microphone/camera-related media keys, media key system, clipboard, and fullscreen are allowed only for `https://web.whatsapp.com`

The package is unsigned for local builds. It is not Store-certified until Microsoft approves the Partner Center submission.

## Identity and publisher

`package.json` contains placeholder Store identity fields:

```json
{
  "build": {
    "appx": {
      "identityName": "HemantaP.WhatsLynx",
      "publisher": "CN=EDIT-ME-PUBLISHER-ID",
      "publisherDisplayName": "Hemanta P."
    }
  }
}
```

Before submission, reserve the identity in Microsoft Partner Center and set:

- `identityName`: the reserved package identity name
- `publisher`: the exact publisher string from Partner Center (normally `CN=<Publisher ID>`)
- `publisherDisplayName`: the display name shown to users

Version must also be increased in Partner Center for every Store submission. Do not use a self-signed certificate as a replacement for Microsoft Store signing.

## Build environment

Required:

- Windows 10/11 (recommended) or macOS with a Windows build VM
- Node.js 20+ and npm
- Windows SDK with MSIX tools (`makeappx.exe`, `makepri.exe`, `signtool.exe`)
- Electron Builder 25.x (already a dev dependency)

The Windows SDK tools are downloaded/used by Electron Builder during packaging; the SDK must be available on the build host. Building the `appx` target from plain Linux is not supported by Electron Builder.

Linux DEB/RPM/AppImage builds remain unchanged and can be built on Linux with the existing scripts.

## Build

On a Windows build host:

```bash
npm install
npm run build:windows
```

Output:

```text
release/WhatsLynx-0.1.0-x64.msix
```

To verify the effective configuration before packaging:

```bash
npm run build
npx electron-builder --win appx --x64 --dir
```

## Manifest and assets

Electron Builder generates `AppxManifest.xml` from the `build.appx` configuration during packaging. The manifest includes:

- `Identity Name` from `build.appx.identityName`
- `Publisher` from `build.appx.publisher`
- `Version` from `package.json`
- `ProcessorArchitecture=x64`
- `runFullTrust` capability
- `Windows.Desktop` target family with minimum build 17763

Package assets are generated from the WhatsLynx master logo and stored under `build/icons/appx/`:

- `StoreLogo.png` (50x50)
- `Square44x44Logo.png`
- `Square150x150Logo.png`
- `Wide310x150Logo.png`
- `LargeTile.png`
- `SmallTile.png`
- `SplashScreen.png`
- `BadgeLogo.png`

The Windows executable icon is `build/icons/icon.ico`.

## Install and test

Local unsigned MSIX is for development validation only:

```powershell
Add-AppxPackage -Path .\release\WhatsLynx-0.1.0-x64.msix
Get-AppxPackage WhatsLynx
Remove-AppxPackage -Package <PackageFullName>
```

Alternatively, open the `.msix` in Windows and use the MSIX installer UX. Developer Mode is required for unsigned local installs.

Validate:

```powershell
# Manifest/architecture/version inspection (Windows SDK)
makeappx unpack /p WhatsLynx-0.1.0-x64.msix /d unpacked
type unpacked\AppxManifest.xml

# Packaging validation
makeappx validate /p WhatsLynx-0.1.0-x64.msix

# Windows App Certification Kit
# Run from Start menu: Windows App Certification Kit -> Validate Windows Store App
```

Functional checks on Windows 10 and Windows 11:

1. Install and launch the app; confirm the tile/taskbar icon and window title are WhatsLynx.
2. Scan the WhatsApp Web QR code; close and relaunch; confirm the login persists.
3. Send/receive messages; confirm notifications appear and clicking focuses the app.
4. Start a WhatsApp Web voice/video call; confirm microphone and camera permission prompts work.
5. Play/receive audio; confirm audio output works.
6. Confirm external links open in the default browser after confirmation.
7. Uninstall and confirm the app can be installed again cleanly.

## Microsoft Store submission checklist

1. Reserve the package identity and publisher in Partner Center.
2. Replace the placeholder identity/publisher values in `package.json` and rebuild.
3. Increase the version for each submission.
4. Build with the Windows SDK on Windows.
5. Run Windows App Certification Kit (WACK) and resolve failures.
6. Submit the MSIX to Partner Center and let Microsoft sign/certify it.
7. Do not claim Store certification until Microsoft approves the submission.
8. Do not upload packages automatically from this repository; publishing is a manual Partner Center step.

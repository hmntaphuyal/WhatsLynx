# Browser compatibility

## Observed problem

WhatsApp Web displayed: **“WhatsApp supports Chrome 100+”** on the previous build.

## Diagnosis

- Previous runtime:
  - Electron `33.4.11`
  - Chromium `130.0.6723.191`
  - Default User-Agent: `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.6723.191 Electron/33.4.11 Safari/537.36`
- WhatsApp Web's browser detection can reject Electron because the UA includes `Electron/<version>` and lacks a standard Chrome-only token sequence.
- The Chromium engine itself was modern enough (`130` > required `100`), so the incompatible identity came from the UA identifier, not the engine version.

## Fix implemented

- Upgraded Electron to `45.7.0` (Chromium `156.0.8078.129`).
- Applied a standards-compatible Chrome-style User-Agent derived from `process.versions.chrome`:
  - `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.8078.129 Safari/537.36`
- Applied the UA to the persistent WhatsApp session and the main window webContents.
- Startup logs print the Electron/Chromium/Node versions and default/applied UA.

## Verification

- `npx electron --version`: `v45.7.0`
- `process.versions.chrome`: `156.0.8078.129`
- Default UA before fix (observed with probe): `... Chrome/130... Electron/33.4.11 ...`
- Applied UA after fix (observed in app startup): `... Chrome/156.0.8078.129 Safari/537.36`

Interactive WhatsApp QR login and persistent-session behavior must be validated on a real desktop session; they were not fully verifiable in the headless container used for implementation.

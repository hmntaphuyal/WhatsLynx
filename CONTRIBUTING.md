# Contributing to WhatsLynx

Thanks for your interest in contributing to WhatsLynx.

## Project values

- Security first.
- Windows 10/11 and Linux desktop compatibility (GNOME and KDE Plasma).
- Minimal, maintainable code.
- No unofficial WhatsApp APIs or protocol reverse engineering.

## Development setup

### Prerequisites

- Linux (Ubuntu, Debian, Fedora, or compatible)
- Node.js 20+ (LTS recommended)
- npm
- Git

### Getting started

```bash
git clone https://github.com/hmntaphuyal/WhatsLynx.git
cd WhatsLynx
npm install
npm run dev
```

### Useful commands

```bash
npm run dev                 # Run renderer + Electron in development mode
npm run build               # Build renderer and main process
npm run typecheck           # TypeScript checks
npm run lint                # ESLint
npm run test                # Unit tests
npm run dist:linux          # Build DEB + RPM + AppImage
npm run dist:linux:deb      # Build DEB only
npm run dist:linux:rpm      # Build RPM only (requires rpmbuild)
npm run dist:linux:appimage # Build AppImage only
npm run icons:windows       # Rebuild the Windows ICO from existing PNGs
npm run validate:windows    # Validate ICO, MSIX assets, and identity
npm run build:windows       # Build MSIX (Windows build host with SDK)
```

## Pull request guidelines

1. Keep changes focused and explain the reason for the change.
2. Do not add unnecessary dependencies.
3. Preserve Electron security defaults (`contextIsolation`, `sandbox`, no Node in renderer).
4. Do not inject scripts into WhatsApp Web or add unofficial WhatsApp API integrations.
5. Test on GNOME and/or KDE when making desktop integration changes.
6. Update documentation when behavior or settings change.

## Reporting bugs

Please include:

- WhatsLynx version
- Distribution and version (Ubuntu/Fedora/Debian/etc.)
- Desktop environment (GNOME/KDE) and session type (Wayland/X11)
- Steps to reproduce
- Expected vs actual behavior
- Relevant logs (redact personal information)

## Code of conduct

By participating, you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

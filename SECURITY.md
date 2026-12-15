# Security Policy

## Supported versions

| Version | Supported |
| --- | --- |
| 0.1.x | Yes |

## Reporting a vulnerability

If you discover a security vulnerability in WhatsLynx, please report it privately.

- Use GitHub's private vulnerability reporting feature for this repository (Security tab -> "Report a vulnerability"), if enabled.
- Do **not** open a public GitHub issue for security-sensitive reports.
- Include enough detail to reproduce the issue: affected version, operating system, desktop environment (GNOME/KDE), steps to reproduce, and any relevant logs or screenshots.

If private vulnerability reporting is not available, open a minimal public issue asking for a private contact channel **without** disclosing exploit details.

## Security design

WhatsLynx is a desktop wrapper around the official WhatsApp Web service (`https://web.whatsapp.com/`). It does not implement WhatsApp's messaging protocol.

Key security measures:

- Electron security hardening: `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity: true`.
- The main application window is restricted to the official WhatsApp Web origin.
- External links are opened in the system browser after user confirmation.
- Permission requests are validated by origin and limited to required capabilities (e.g., notifications, microphone/camera for supported WhatsApp Web features).
- No remote debugging in production builds.
- No developer-controlled server receives user data.

## Scope notes

- WhatsApp message encryption and authentication are handled by WhatsApp/Meta's official service.
- Vulnerabilities in WhatsApp Web itself should be reported to WhatsApp/Meta through their official channels.

import React, { useEffect, useState } from 'react';
import { APP_REPO } from '../../shared/app-identity';
import type { AppSettings, ThemeMode } from '../../shared/types';
import logoUrl from '../../assets/whatslynx-logo.png';

function ToggleRow(props: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="setting-row">
      <div>
        <div className="setting-label">{props.label}</div>
        <span className="setting-hint">{props.hint}</span>
      </div>
      <label className="switch" aria-label={props.label}>
        <input
          type="checkbox"
          checked={props.checked}
          onChange={(e) => props.onChange(e.target.checked)}
        />
        <span className="slider" />
      </label>
    </div>
  );
}

export function SettingsApp() {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string>('');

  useEffect(() => {
    const api = window.whatsLynx;
    if (!api) return;
    void api.getSettings().then(setSettings);
    const unsub = api.onSettingsChanged((next) => setSettings(next));
    return unsub;
  }, []);

  useEffect(() => {
    if (settings) document.documentElement.dataset.theme = settings.theme;
  }, [settings]);

  async function patch(partial: Partial<AppSettings>) {
    const api = window.whatsLynx;
    if (!api || !settings) return;
    setSaving(true);
    try {
      const next = await api.updateSettings(partial);
      setSettings(next);
      setStatus('Saved');
      window.setTimeout(() => setStatus(''), 1200);
    } finally {
      setSaving(false);
    }
  }

  async function handleClearSession() {
    const api = window.whatsLynx;
    if (!api) return;
    const ok = window.confirm(
      'Clear the local WhatsApp Web session? You will need to scan the QR code again.'
    );
    if (!ok) return;
    await api.clearSession();
    setStatus('Session cleared. Reloading WhatsApp...');
  }

  async function handleLogout() {
    const api = window.whatsLynx;
    if (!api) return;
    const ok = window.confirm('Log out of WhatsApp Web in WhatsLynx?');
    if (!ok) return;
    await api.logout();
    setStatus('Logged out.');
  }

  async function handleReset() {
    const api = window.whatsLynx;
    if (!api) return;
    const ok = window.confirm('Reset all WhatsLynx settings to their defaults?');
    if (!ok) return;
    const next = await api.resetSettings();
    setSettings(next);
    setStatus('Settings reset to defaults.');
  }

  if (!settings) {
    return (
      <div className="app-shell">
        <div className="card">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="page-header">
        <div className="header-brand">
          <img className="header-logo" src={logoUrl} alt="WhatsLynx logo" />
          <div>
            <h1 className="page-title">Settings</h1>
            <p className="page-subtitle">
              Configure how WhatsLynx behaves on your desktop. Changes are saved automatically.
            </p>
          </div>
        </div>
        <div className="badge">{saving ? 'Saving…' : status || 'Ready'}</div>
      </header>

      <section className="card">
        <h2>General</h2>
        <p className="section-desc">Control startup and window behavior.</p>

        <ToggleRow
          label="Launch at startup"
          hint="Start WhatsLynx automatically when you log in to your desktop."
          checked={settings.launchAtStartup}
          onChange={(v) => void patch({ launchAtStartup: v })}
        />
        <ToggleRow
          label="Start minimized"
          hint="Launch in the background without showing the main window."
          checked={settings.startMinimized}
          onChange={(v) => void patch({ startMinimized: v })}
        />
        <ToggleRow
          label="Minimize to tray"
          hint="Keep WhatsLynx available from the system tray when minimized."
          checked={settings.minimizeToTray}
          onChange={(v) => void patch({ minimizeToTray: v })}
        />
        <ToggleRow
          label="Close to tray"
          hint="Hide the window instead of quitting when you close it."
          checked={settings.closeToTray}
          onChange={(v) => void patch({ closeToTray: v })}
        />
        <ToggleRow
          label="Restore window size"
          hint="Remember the last window size and position."
          checked={settings.restoreWindowSize}
          onChange={(v) => void patch({ restoreWindowSize: v })}
        />
        <ToggleRow
          label="Confirm before quitting"
          hint="Ask for confirmation before fully quitting WhatsLynx."
          checked={settings.confirmBeforeQuit}
          onChange={(v) => void patch({ confirmBeforeQuit: v })}
        />
      </section>

      <section className="card">
        <h2>Appearance</h2>
        <p className="section-desc">Choose how WhatsLynx looks.</p>

        <div className="setting-row">
          <div>
            <div className="setting-label">Theme</div>
            <span className="setting-hint">Follow your system or force a light/dark theme.</span>
          </div>
          <select
            aria-label="Theme"
            value={settings.theme}
            onChange={(e) => void patch({ theme: e.target.value as ThemeMode })}
          >
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Zoom level</div>
            <span className="setting-hint">Adjust the size of WhatsApp Web content.</span>
          </div>
          <div className="range-wrap">
            <input
              aria-label="Zoom level"
              type="range"
              min={70}
              max={150}
              step={5}
              value={Math.round(settings.zoomLevel * 100)}
              onChange={(e) => void patch({ zoomLevel: Number(e.target.value) / 100 })}
            />
            <span className="range-value">{Math.round(settings.zoomLevel * 100)}%</span>
          </div>
        </div>

        <div className="note">
          <strong>Tip:</strong> You can also use <strong>Ctrl +</strong>, <strong>Ctrl -</strong>, and{' '}
          <strong>Ctrl 0</strong> in the main window.
        </div>
      </section>

      <section className="card">
        <h2>Notifications</h2>
        <p className="section-desc">Manage how WhatsLynx handles desktop notifications.</p>

        <ToggleRow
          label="Enable notifications"
          hint="Allow WhatsApp Web notifications to appear on your desktop."
          checked={settings.notificationsEnabled}
          onChange={(v) => void patch({ notificationsEnabled: v })}
        />
        <ToggleRow
          label="Notification sound"
          hint="Play a sound when notifications arrive (when supported by the desktop)."
          checked={settings.notificationSound}
          onChange={(v) => void patch({ notificationSound: v })}
        />
        <div className="note">
          Notification content is handled by the official WhatsApp Web service. WhatsLynx does not read or store
          your messages.
        </div>
      </section>

      <section className="card">
        <h2>Privacy &amp; Security</h2>
        <p className="section-desc">Manage local session data and security information.</p>

        <div className="setting-row">
          <div>
            <div className="setting-label">WhatsApp Web session</div>
            <span className="setting-hint">
              Clears local session data stored by WhatsLynx (cookies, cache, site storage).
            </span>
          </div>
          <div className="actions" style={{ marginTop: 0 }}>
            <button className="btn" onClick={() => void handleLogout()}>Log out</button>
            <button className="btn btn-danger" onClick={() => void handleClearSession()}>
              Clear session data
            </button>
          </div>
        </div>

        <div className="actions">
          <button className="btn" onClick={() => void window.whatsLynx?.openExternal(`${APP_REPO}/blob/main/SECURITY.md`)}>
            Open security documentation
          </button>
          <button className="btn" onClick={() => void window.whatsLynx?.openAbout()}>
            About WhatsLynx
          </button>
          <button className="btn" onClick={() => void handleReset()}>Reset settings</button>
        </div>

        <div className="note">
          WhatsLynx loads only the official <strong>https://web.whatsapp.com/</strong> service in the main window.
          External links are opened in your default browser after confirmation.
        </div>
      </section>
    </div>
  );
}

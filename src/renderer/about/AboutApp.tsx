import React, { useEffect, useState } from 'react';
import type { AboutInfo } from '../../shared/types';
import logoUrl from '../../assets/whatslynx-logo.png';

export function AboutApp() {
  const [about, setAbout] = useState<AboutInfo | null>(null);

  useEffect(() => {
    const api = window.whatsLynx;
    if (!api) return;
    void api.getAbout().then(setAbout);
    void api.getSettings().then((s) => {
      document.documentElement.dataset.theme = s.theme;
    });
    const unsub = api.onSettingsChanged((s) => {
      document.documentElement.dataset.theme = s.theme;
    });
    return unsub;
  }, []);

  if (!about) {
    return <div className="app-shell about-shell"><div className="card">Loading…</div></div>;
  }

  return (
    <div className="app-shell about-shell">
      <div className="card">
        <div className="about-hero">
          <div className="about-icon">
            <img src={logoUrl} alt="WhatsLynx logo" />
          </div>
          <div>
            <p className="badge" style={{ marginBottom: 8 }}>Open source desktop app</p>
            <h1 className="about-name">WhatsLynx</h1>
            <p className="about-tagline">
              An independent open-source WhatsApp Web desktop application for Linux.
            </p>
          </div>
        </div>

        <div className="meta-grid">
          <div className="meta-label">Version</div>
          <div className="meta-value">{about.version}</div>

          <div className="meta-label">Developer</div>
          <div className="meta-value">{about.developer}</div>

          <div className="meta-label">License</div>
          <div className="meta-value">{about.license}</div>

          <div className="meta-label">GitHub</div>
          <div className="meta-value">
            <a href={about.repository} onClick={(e) => { e.preventDefault(); void window.whatsLynx?.openExternal(about.repository); }}>
              {about.repository}
            </a>
          </div>

          {about.homepage ? (
            <>
              <div className="meta-label">Website</div>
              <div className="meta-value">
                <a href={about.homepage} onClick={(e) => { e.preventDefault(); void window.whatsLynx?.openExternal(about.homepage!); }}>
                  {about.homepage}
                </a>
              </div>
            </>
          ) : null}

          <div className="meta-label">Platform</div>
          <div className="meta-value">{about.platform}</div>

          <div className="meta-label">Desktop</div>
          <div className="meta-value">{about.desktopEnv}</div>

          <div className="meta-label">Runtime</div>
          <div className="meta-value">Electron {about.electron} · Chromium {about.chrome} · Node {about.node}</div>
        </div>

        <div className="disclaimer">
          {about.disclaimer}
        </div>

        <div className="footer-links">
          <button className="btn" onClick={() => void window.whatsLynx?.openExternal(about.repository)}>
            View source
          </button>
          <button className="btn" onClick={() => void window.whatsLynx?.openExternal(`${about.repository}/blob/main/LICENSE`)}>
            View license
          </button>
          <button className="btn" onClick={() => void window.whatsLynx?.openExternal(`${about.repository}/issues`)}>
            Report issue
          </button>
        </div>

        <p className="small" style={{ marginTop: 18, marginBottom: 0 }}>
          WhatsLynx loads the official WhatsApp Web service and does not implement or modify WhatsApp messaging protocols.
        </p>
      </div>
    </div>
  );
}

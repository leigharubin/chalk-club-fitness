/// <reference types="vite/client" />
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles.css';

const UPDATE_CHECK_INTERVAL_MS = 5 * 60 * 1000;
const RELOAD_MARK_KEY = 'gym_club_reloaded_for';

/**
 * Keeps both phones on the same build: compares the hashed bundle this page is running
 * with the one referenced by the freshly fetched index.html, and reloads when a new
 * version has been deployed. App data lives in localStorage (and the sync room), so a
 * reload loses nothing.
 */
function setupAutoUpdate() {
  if (import.meta.env.DEV) return;
  const runningScript = new URL(import.meta.url);
  if (!runningScript.pathname.includes('/assets/')) return;
  const indexUrl = new URL('../index.html', runningScript);

  let updateReadyFor: string | null = null;
  let checking = false;

  const fetchLatestScript = async (): Promise<string | null> => {
    const res = await fetch(`${indexUrl.href}?v=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const html = await res.text();
    const m = html.match(/<script[^>]*type="module"[^>]*src="([^"]+)"/);
    return m ? new URL(m[1], indexUrl).pathname : null;
  };

  const reloadFor = (latest: string) => {
    try {
      // Avoid a reload loop if a stale CDN copy keeps serving the old bundle.
      if (sessionStorage.getItem(RELOAD_MARK_KEY) === latest) return;
      sessionStorage.setItem(RELOAD_MARK_KEY, latest);
    } catch {
      // ignore
    }
    window.location.reload();
  };

  const showBanner = (latest: string) => {
    if (document.getElementById('update-banner')) return;
    const bar = document.createElement('button');
    bar.id = 'update-banner';
    bar.type = 'button';
    bar.textContent = 'New version available — tap to update';
    Object.assign(bar.style, {
      position: 'fixed',
      left: '50%',
      transform: 'translateX(-50%)',
      bottom: 'calc(84px + env(safe-area-inset-bottom, 0px))',
      zIndex: '9999',
      padding: '10px 16px',
      borderRadius: '999px',
      border: 'none',
      background: 'var(--accent, #c6f432)',
      color: '#111114',
      fontWeight: '700',
      fontSize: '13px',
      boxShadow: '0 6px 20px rgba(0,0,0,0.35)',
    } as Partial<CSSStyleDeclaration>);
    bar.addEventListener('click', () => reloadFor(latest));
    document.body.appendChild(bar);
  };

  const check = async (mode: 'startup' | 'resume' | 'interval') => {
    if (checking || !navigator.onLine) return;
    checking = true;
    try {
      const latest = await fetchLatestScript();
      if (!latest || latest === runningScript.pathname) return;
      if (mode === 'interval') {
        // Don't yank the page mid-set: offer it now, apply when the app is next backgrounded.
        updateReadyFor = latest;
        showBanner(latest);
      } else {
        reloadFor(latest);
      }
    } catch {
      // offline / transient: try again later
    } finally {
      checking = false;
    }
  };

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      if (updateReadyFor) reloadFor(updateReadyFor);
    } else {
      void check('resume');
    }
  });
  window.addEventListener('online', () => void check('resume'));
  window.setInterval(() => {
    if (document.visibilityState === 'visible') void check('interval');
  }, UPDATE_CHECK_INTERVAL_MS);
  void check('startup');
}

if ('serviceWorker' in navigator && window.location.protocol === 'https:') {
  window.addEventListener('load', () => {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let reloadedForSw = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      // A new service worker took over (sw.js changed): reload once so it serves this page.
      if (!hadController || reloadedForSw) return;
      reloadedForSw = true;
      window.location.reload();
    });
    navigator.serviceWorker
      .register('./sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') reg.update().catch(() => undefined);
        });
      })
      .catch(() => {
        // Ignore registration failures in restricted environments
      });
  });
}

setupAutoUpdate();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

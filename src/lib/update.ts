/*
 * App updates.
 *
 * Each build has an id, also published as version.json. When the published id differs from the one
 * running, the new page and its files are downloaded and put in the cache first, and only then does the
 * app reload, so a reload always lands on the new version and never on a half-updated or cached one.
 */

declare const __BUILD__: string;
export const BUILD: string = typeof __BUILD__ === 'string' ? __BUILD__ : 'dev';

/** Must match public/sw.js. */
export const APP_CACHE = 'gym-club-app-v2';
const CHECK_EVERY = 3 * 60_000;
const TRIED_KEY = 'gym_club_update_try';

export interface UpdateHooks {
  /** True while someone is mid-workout, when a reload would be rude. */
  busy: () => boolean;
  /** A new version is ready and waiting for a good moment. */
  onReady: (apply: () => void) => void;
}

/** Builds are named by time, so later ones sort higher. */
export const isNewer = (a: string, b: string): boolean => a !== '' && a !== 'dev' && b !== 'dev' && a > b;

async function latestBuild(): Promise<string | null> {
  // The unique address skips every cache between here and GitHub Pages.
  const res = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) return null;
  const v = (await res.json()) as { build?: unknown };
  return typeof v.build === 'string' ? v.build : null;
}

/** Download the new version into the cache. Returns false if any piece is missing, leaving the old one in place. */
async function download(build: string): Promise<boolean> {
  const res = await fetch(`./index.html?v=${encodeURIComponent(build)}`, { cache: 'no-store' });
  if (!res.ok) return false;
  const html = await res.text();
  if (!html.includes(`content="${build}"`)) return false; // still the old page somewhere along the way
  if (!('caches' in window)) return true;
  const cache = await caches.open(APP_CACHE);
  const files = [...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map((m) => m[1]);
  await Promise.all(
    files.map(async (f) => {
      if (await cache.match(f)) return;
      const r = await fetch(f, { cache: 'reload' });
      if (!r.ok) throw new Error(`${f}: ${r.status}`);
      await cache.put(f, r);
    })
  );
  await cache.put(new URL('./', window.location.href).href.split(/[?#]/)[0], new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
  return true;
}

export function startUpdates(hooks: UpdateHooks): { check: () => void; stop: () => void } {
  if (BUILD === 'dev') return { check: () => undefined, stop: () => undefined };
  let checking = false;
  let ready: string | null = null;

  const apply = () => {
    if (!ready) return;
    try {
      // If this same version already failed to start twice, stop trying until the next one.
      const [build, n] = (sessionStorage.getItem(TRIED_KEY) ?? '').split('|');
      const tries = build === ready ? Number(n) || 0 : 0;
      if (tries >= 3) return;
      sessionStorage.setItem(TRIED_KEY, `${ready}|${tries + 1}`);
    } catch {
      // No session storage: reload anyway.
    }
    if (navigator.serviceWorker?.controller) window.location.reload();
    else window.location.replace(`./?v=${encodeURIComponent(ready)}`);
  };

  const check = async () => {
    if (checking || !navigator.onLine) return;
    checking = true;
    try {
      const build = await latestBuild();
      if (!build || !isNewer(build, BUILD)) return;
      if (ready !== build && !(await download(build))) return;
      ready = build;
      if (hooks.busy()) hooks.onReady(apply);
      else apply();
    } catch {
      // Offline or half-published: try again on the next check.
    } finally {
      checking = false;
    }
  };

  const onVisible = () => {
    if (document.visibilityState === 'visible') void check();
    else if (ready && !hooks.busy()) apply();
  };
  const onOnline = () => void check();
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('online', onOnline);
  const timer = window.setInterval(() => document.visibilityState === 'visible' && void check(), CHECK_EVERY);
  void check();
  return {
    check: () => void check(),
    stop: () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onOnline);
      window.clearInterval(timer);
    },
  };
}

export function registerServiceWorker(): void {
  if (BUILD === 'dev' || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') reg.update().catch(() => undefined);
        });
      })
      .catch(() => undefined);
  });
}

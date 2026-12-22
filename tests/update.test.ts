/**
 * New versions installing themselves. The browser pieces are small fakes. What matters is the order:
 * download everything first, then reload, and never in the middle of a workout.
 */
import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { startUpdates } from '../src/lib/update'; // built as version 20260101000000, see scripts/test.mjs

const NEW = '20260202000000';
const page = (build: string) => `<head><script type="module" src="./assets/index-${build}.js"></script><link href="./assets/index-${build}.css"><meta name="build" content="${build}" /></head>`;
const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));

let published = NEW; // version.json
let served = NEW; // the page the CDN hands out
let missing: string[] = [];
let cache = new Map<string, string>();
let reloads = 0;
let visible = 'visible';
const listeners = new Map<string, Set<() => void>>();
let running: { stop(): void } | null = null;

const target = {
  addEventListener: (t: string, fn: () => void) => void (listeners.get(t) ?? listeners.set(t, new Set()).get(t)!).add(fn),
  removeEventListener: (t: string, fn: () => void) => void listeners.get(t)?.delete(fn),
};
const fire = (t: string) => listeners.get(t)?.forEach((fn) => fn());

beforeEach(() => {
  published = served = NEW;
  missing = [];
  cache = new Map();
  reloads = 0;
  visible = 'visible';
  listeners.clear();
  const session = new Map<string, string>();
  const text = async (r: unknown) => (typeof r === 'string' ? r : (r as Response).text());
  const define = (name: string, value: unknown) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  define('fetch', async (url: string) => {
    if (url.startsWith('./version.json')) return new Response(JSON.stringify({ build: published }));
    if (url.startsWith('./index.html')) return new Response(page(served));
    return missing.some((m) => url.includes(m)) ? new Response('', { status: 404 }) : new Response(`code of ${url}`);
  });
  const store = { match: async (k: string) => cache.get(k), put: async (k: string, r: unknown) => void cache.set(k, await text(r)) };
  define('caches', { open: async () => store });
  define('window', { ...target, caches: globalThis.caches, location: { href: 'http://x/gym/', reload: () => reloads++, replace: () => reloads++ }, setInterval: () => 0, clearInterval: () => undefined });
  define('location', (globalThis as unknown as { window: { location: unknown } }).window.location);
  define('document', { ...target, get visibilityState() { return visible; }, baseURI: 'http://x/gym/' });
  define('navigator', { onLine: true, serviceWorker: { controller: {} } });
  define('sessionStorage', { getItem: (k: string) => session.get(k) ?? null, setItem: (k: string, v: string) => void session.set(k, v) });
});
afterEach(() => running?.stop());

const start = (busy: () => boolean, onReady: (apply: () => void) => void = () => assert.fail('nobody was training')) => (running = startUpdates({ busy, onReady }));

test('a new version is downloaded completely, then the app reloads once', async () => {
  start(() => false);
  await wait();
  assert.equal(reloads, 1);
  const saved = [...cache.values()].join(' ');
  assert.ok(saved.includes(`content="${NEW}"`), 'the page is saved');
  assert.ok(saved.includes(`index-${NEW}.js`) && saved.includes(`index-${NEW}.css`), 'and its files');
});

test('while the CDN still hands out the old page nothing happens, and the next check gets it', async () => {
  served = '20260101000000';
  start(() => false);
  await wait();
  assert.equal(reloads, 0);
  assert.equal(cache.size, 0);
  served = NEW;
  fire('visibilitychange');
  await wait();
  assert.equal(reloads, 1);
});

test('a half-published version is left alone until all of it is there', async () => {
  missing = ['.css'];
  start(() => false);
  await wait();
  assert.equal(reloads, 0);
  missing = [];
  fire('online');
  await wait();
  assert.equal(reloads, 1);
});

test('mid-workout it waits, then installs when the phone is put away afterwards', async () => {
  let training = true;
  let offered = 0;
  start(() => training, () => offered++);
  await wait();
  assert.deepEqual([reloads, offered], [0, 1]);
  visible = 'hidden';
  fire('visibilitychange');
  assert.equal(reloads, 0, 'still training');
  training = false;
  fire('visibilitychange');
  assert.equal(reloads, 1);
});

test('an older or identical build is never installed', async () => {
  for (const build of ['20260101000000', '20251231000000']) {
    published = served = build;
    start(() => false).stop();
    await wait();
  }
  assert.equal(reloads, 0);
});

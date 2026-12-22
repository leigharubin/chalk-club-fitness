/**
 * Two phones, one room. Each Phone mimics the app: commit a state, then hand it to the engine, and
 * apply remote changes through `rebuild`. The server is the mock in scripts/, or a real Firebase
 * database emulator when FIREBASE_EMULATOR=http://host:port/<namespace> is set.
 */
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import { after, afterEach, before, test } from 'node:test';
import { createMockFirebase } from '../scripts/mock-firebase.mjs';
import * as A from '../src/lib/actions';
import { flattenState } from '../src/lib/sync/docs';
import { SyncEngine, type EngineOptions, type SyncStatus } from '../src/lib/sync/engine';
import type { KeyValueStorage } from '../src/lib/sync/config';
import { getDefaultAppState, upkeep } from '../src/lib/storage';
import type { AppState, CompletedWorkout, ProfileId } from '../src/types';

const WEEK = '2026-12-21';
const NOW = new Date(2026, 11, 22, 9);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const EMULATOR = process.env.FIREBASE_EMULATOR;

class MemStorage implements KeyValueStorage {
  m = new Map<string, string>();
  getItem = (k: string) => this.m.get(k) ?? null;
  setItem = (k: string, v: string) => void this.m.set(k, v);
  removeItem = (k: string) => void this.m.delete(k);
}

let mock: ReturnType<typeof createMockFirebase> | null = null;
let direct = '';
const servers: { close(): void }[] = [];

/** The emulator picks its database from ?ns=, which the app does not send, so add it on the way. */
function emulatorProxy(target: string): Promise<string> {
  const u = new URL(target);
  const ns = u.pathname.slice(1);
  const server = http.createServer((req, res) => {
    const url = new URL(req.url!, 'http://x');
    url.searchParams.set('ns', ns);
    const up = http.request({ host: u.hostname, port: u.port, method: req.method, path: url.pathname + url.search, headers: { ...req.headers, host: u.host } }, (r) => {
      res.writeHead(r.statusCode!, r.headers);
      r.pipe(res);
    });
    up.on('error', () => res.destroy());
    res.on('close', () => up.destroy());
    req.pipe(up);
  });
  servers.push(server);
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r(`http://127.0.0.1:${(server.address() as net.AddressInfo).port}`)));
}

/** A network link that can be cut, or frozen: open on both ends but carrying nothing, like a phone that slept. */
class Link {
  url = '';
  private conns = new Set<{ c: net.Socket; s: net.Socket; frozen: boolean }>();
  private down = false;
  static async to(target: string): Promise<Link> {
    const l = new Link();
    const t = new URL(target);
    const server = net.createServer((c) => {
      if (l.down) return void c.destroy();
      const s = net.connect(Number(t.port), t.hostname);
      const conn = { c, s, frozen: false };
      l.conns.add(conn);
      c.on('data', (d) => !conn.frozen && s.write(d));
      s.on('data', (d) => !conn.frozen && c.write(d));
      c.on('close', () => (l.conns.delete(conn), s.destroy()));
      s.on('close', () => !conn.frozen && c.destroy());
      c.on('error', () => undefined);
      s.on('error', () => undefined);
    });
    servers.push(server);
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
    l.url = `http://127.0.0.1:${(server.address() as net.AddressInfo).port}`;
    return l;
  }
  freeze() {
    this.conns.forEach((x) => (x.frozen = true));
  }
  cut() {
    this.down = true;
    this.conns.forEach((x) => (x.c.destroy(), x.s.destroy()));
  }
  restore() {
    this.down = false;
  }
}

before(async () => {
  if (EMULATOR) direct = await emulatorProxy(EMULATOR);
  else {
    mock = createMockFirebase({ keepAliveMs: 300 });
    direct = `http://127.0.0.1:${await mock.listen(0)}`;
  }
});
afterEach(() => phones.splice(0).forEach((p) => p.stop()));
after(async () => {
  await mock?.close();
  servers.forEach((s) => s.close());
  setTimeout(() => process.exit(process.exitCode ?? 0), 50).unref();
});

const phones: Phone[] = [];
let roomNo = 0;
const newRoom = () => `room-${Date.now().toString(36)}-${roomNo++}`;

class Phone {
  state: AppState;
  engine!: SyncEngine;
  storage = new MemStorage();
  status: SyncStatus = { kind: 'off', pending: 0, peers: [] };
  constructor(public name: string, public who: ProfileId, public room: string, public dbUrl = direct, initial?: AppState, public timing = {}, public extra: Partial<EngineOptions> = {}) {
    this.state = initial ?? { ...getDefaultAppState(), activeProfile: who };
    phones.push(this);
  }
  start(): this {
    const engine = new SyncEngine({
      config: { enabled: true, dbUrl: this.dbUrl, room: this.room, auth: '' },
      getDefaults: getDefaultAppState,
      onRemoteChange: () => this.commit((s) => engine.rebuild(s)),
      onStatus: (s) => (this.status = s),
      storage: this.storage,
      deviceId: this.name,
      who: this.who,
      build: 'test',
      timing: { push: 10, tick: 60, firstMessage: 250, poll: 250, ...this.timing },
      ...this.extra,
    });
    this.engine = engine;
    engine.start(this.state);
    return this;
  }
  stop() {
    this.engine?.stop();
  }
  /** What React does: set state, then the effect hands it to the engine. */
  commit(fn: (s: AppState) => AppState) {
    const next = fn(this.state);
    if (next === this.state) return;
    this.state = next;
    this.engine?.ingestLocal(next);
  }
  open(week = WEEK) {
    this.commit((s) => A.ensureWeek(s, week));
    return this;
  }
  begin(day = 'push', who = this.who) {
    this.commit((s) => A.startLog(s, WEEK, day, who, NOW));
  }
  tick(day: string, item: string, set: string, who = this.who, done = true) {
    this.commit((s) => A.toggleSet(s, A.logKey(WEEK, day, who), item, set, done));
  }
  sets(day: string, who: ProfileId): number {
    const log = this.state.logs[A.logKey(WEEK, day, who)];
    return log ? Object.values(log.sets).flat().filter((r) => r.done).length : -1;
  }
}

const same = (a: Phone, b: Phone) => JSON.stringify([...flattenState(a.state)].sort()) === JSON.stringify([...flattenState(b.state)].sort());

async function until(what: string, ok: () => boolean, ms = 6000): Promise<number> {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (ok()) return Date.now() - t0;
    await sleep(8);
  }
  throw new Error(`timed out: ${what}`);
}
async function agree(...ps: Phone[]) {
  await until('phones agree', () => ps.every((p) => p.status.kind === 'live' && p.status.pending === 0 && same(p, ps[0])));
  await sleep(80);
  assert.ok(ps.every((p) => same(p, ps[0])), 'and stay that way');
}
async function pair(room = newRoom()): Promise<[Phone, Phone]> {
  const L = new Phone('dev-L', 'leighton', room).start().open();
  const K = new Phone('dev-K', 'kini', room).start().open();
  await agree(L, K);
  return [L, K];
}

const workout = (id: string, pid: ProfileId, daysAgo: number): CompletedWorkout => ({
  id, profileId: pid, templateId: 't', templateTitle: id, focusTag: 'Strength', date: new Date(Date.now() - daysAgo * 86_400_000).toISOString(),
  durationMinutes: 45, wasPartnerMode: false,
  exercises: [{ exerciseId: 'lat-pulldown', exerciseName: 'Lat Pulldown', category: 'strength', loggingType: 'weight_reps', sets: [{ id: '1', weight: 100, reps: 8, completed: true }] }],
});

// ---------------- What went wrong in the gym ----------------

test('both tap Start at the same moment: one shared workout, each sees the other', async () => {
  const [L, K] = await pair();
  L.begin();
  K.begin();
  L.tick('push', 'press', '1');
  L.tick('push', 'press', '2');
  K.tick('push', 'press', '1');
  await agree(L, K);
  for (const p of [L, K]) assert.deepEqual([p.sets('push', 'leighton'), p.sets('push', 'kini')], [2, 1]);
});

test('starting after the other person has logged sets never wipes them', async () => {
  const [L, K] = await pair();
  L.begin();
  for (const n of ['1', '2', '3']) L.tick('push', 'press', n);
  await agree(L, K);
  K.begin();
  await agree(L, K);
  assert.deepEqual([L.sets('push', 'leighton'), K.sets('push', 'leighton'), L.sets('push', 'kini')], [3, 3, 0]);
});

test('starting offline, late, for the same person: logged sets still win over suggestions', async () => {
  const room = newRoom();
  const L = new Phone('dev-L', 'leighton', room).start().open();
  const link = await Link.to(direct);
  const K = new Phone('dev-K', 'kini', room, link.url).start().open();
  await agree(L, K);
  link.cut();
  await sleep(60);
  L.begin();
  L.commit((s) => A.editSet(s, A.logKey(WEEK, 'push', 'leighton'), 'press', '1', { w: 185, r: 5 }));
  L.tick('push', 'press', '1');
  await sleep(50);
  // Kini's phone has no signal and opens Leighton's log itself, later than Leighton did
  K.begin('push', 'leighton');
  link.restore();
  K.engine.refresh();
  await agree(L, K);
  const row = K.state.logs[A.logKey(WEEK, 'push', 'leighton')].sets.press.find((r) => r.id === '1')!;
  assert.deepEqual([row.w, row.r, row.done], [185, 5, true]);
});

test('cancelling on one phone only clears that person', async () => {
  const [L, K] = await pair();
  L.begin();
  K.begin();
  L.tick('push', 'press', '1');
  K.tick('push', 'press', '1');
  await agree(L, K);
  K.commit((s) => A.discardLog(s, A.logKey(WEEK, 'push', 'kini')));
  await agree(L, K);
  assert.deepEqual([L.sets('push', 'leighton'), L.sets('push', 'kini')], [1, -1]);
});

test('both finish: one entry each, and finishing for both twice adds nothing', async () => {
  const [L, K] = await pair();
  L.begin();
  K.begin();
  L.tick('push', 'press', '1');
  K.tick('push', 'press', '1');
  await agree(L, K);
  const both = (['leighton', 'kini'] as const).map((p) => A.logKey(WEEK, 'push', p));
  // Same tap on both phones before either hears from the other
  L.commit((s) => A.finishLogs(s, both).state);
  K.commit((s) => A.finishLogs(s, both).state);
  await agree(L, K);
  assert.deepEqual(L.state.history.map((w) => w.profileId).sort(), ['kini', 'leighton']);
  assert.deepEqual(L.state.logs, {});
});

test('one person finishing leaves the other one going', async () => {
  const [L, K] = await pair();
  L.begin();
  K.begin();
  L.tick('push', 'press', '1');
  K.tick('push', 'press', '1');
  await agree(L, K);
  L.commit((s) => A.finishLogs(s, [A.logKey(WEEK, 'push', 'leighton')]).state);
  K.tick('push', 'press', '2');
  await agree(L, K);
  assert.equal(L.state.history.length, 1);
  assert.equal(L.sets('push', 'kini'), 2);
});

test('a phone whose connection died in its sleep catches up as soon as it wakes', async () => {
  const room = newRoom();
  const L = new Phone('dev-L', 'leighton', room).start().open();
  const link = await Link.to(direct);
  const K = new Phone('dev-K', 'kini', room, link.url).start().open();
  await agree(L, K);
  (K.engine as unknown as { sleep(): void }).sleep();
  await sleep(50);
  link.freeze(); // the stream still looks open to Kini's phone
  L.begin();
  for (const n of ['1', '2', '3']) L.tick('push', 'press', n);
  await sleep(1100);
  assert.equal(K.sets('push', 'leighton'), -1, 'nothing gets through while frozen');
  (K.engine as unknown as { wake(): void }).wake();
  const ms = await until('Kini sees the sets', () => K.sets('push', 'leighton') === 3);
  assert.ok(ms < 2500, `took ${ms} ms`);
});

test('requests that hang on dead connections after waking are asked again, both ways', async () => {
  const room = newRoom();
  const L = new Phone('dev-L', 'leighton', room).start().open();
  let dead = 0;
  let mute = false;
  const RealES = globalThis.EventSource;
  class SleepyES extends RealES {
    constructor(url: string) {
      super(url);
      if (mute) this.close(); // never says a word, like a stream opened on a dead connection
    }
  }
  const K = new Phone('dev-K', 'kini', room, direct, undefined, { firstMessage: 60, hedge: [80, 200], restart: 5000 }, {
    EventSourceImpl: SleepyES as unknown as EngineOptions['EventSourceImpl'],
    fetchImpl: (url, init) => (dead-- > 0 ? new Promise((_, no) => init?.signal?.addEventListener('abort', () => no(new Error('aborted')))) : fetch(url, init)),
  }).start().open();
  await agree(L, K);
  const engine = K.engine as unknown as { sleep(): void; wake(): void };
  engine.sleep();
  await sleep(50);
  mute = true;
  L.begin();
  for (const n of ['1', '2', '3']) L.tick('push', 'press', n);
  await sleep(1100);
  dead = 3;
  engine.wake();
  const ms = await until('Kini sees the sets', () => K.sets('push', 'leighton') === 3);
  assert.ok(ms < 2500, `took ${ms} ms`);
  dead = 1;
  K.begin();
  K.tick('push', 'press', '1');
  const back = await until('Leighton sees Kini', () => L.sets('push', 'kini') === 1);
  assert.ok(back < 2500, `took ${back} ms`);
});

test('a change counts as not sent until the server has it', async () => {
  let held = false;
  let release = () => {};
  const L = new Phone('dev-L', 'leighton', newRoom(), direct, undefined, { hedge: [] }, {
    fetchImpl: async (url, init) => {
      if (held && init?.method === 'POST') await new Promise<void>((r) => (release = r));
      return fetch(url, init);
    },
  }).start().open();
  await until('joined', () => L.status.kind === 'live' && L.status.pending === 0);
  L.begin();
  await until('sent', () => L.status.pending === 0);
  held = true;
  L.tick('push', 'press', '1');
  await sleep(100);
  assert.equal(L.status.pending, 1, 'still on its way');
  held = false;
  release();
  await until('confirmed', () => L.status.pending === 0);
});

test('a dead stream is noticed even if the phone never sleeps', async () => {
  const room = newRoom();
  const L = new Phone('dev-L', 'leighton', room).start().open();
  const link = await Link.to(direct);
  const K = new Phone('dev-K', 'kini', room, link.url, undefined, { silence: 700 }).start().open();
  await agree(L, K);
  link.freeze();
  L.begin();
  L.tick('push', 'press', '1');
  await until('noticed', () => K.sets('push', 'leighton') === 1, 4000);
});

test('no live stream at all (some gym Wi-Fi): still updates by asking', async () => {
  const room = newRoom();
  const L = new Phone('dev-L', 'leighton', room).start().open();
  const K = new Phone('dev-K', 'kini', room);
  const original = globalThis.EventSource;
  class Silent {
    readyState = 0;
    onerror = null;
    close() {}
    addEventListener() {}
  }
  (globalThis as any).EventSource = Silent;
  try {
    K.start().open();
    await until('joined', () => K.status.kind === 'live');
  } finally {
    globalThis.EventSource = original;
  }
  L.begin();
  L.tick('push', 'press', '1');
  await until('Kini gets it', () => K.sets('push', 'leighton') === 1, 3000);
});

test('the last tap before the phone locks still goes out', async () => {
  const [L, K] = await pair();
  L.begin();
  await agree(L, K);
  L.tick('push', 'press', '1');
  (L.engine as unknown as { sleep(): void }).sleep(); // before the normal send delay is up
  L.stop();
  await until('Kini gets it', () => K.sets('push', 'leighton') === 1);
  assert.equal(K.status.peers.find((p) => p.id === 'dev-L')?.away, true, "and Leighton's phone shows as away");
});

// ---------------- The plan ----------------

test('two phones that build the week apart end up with the same one', async () => {
  const room = newRoom();
  const L = new Phone('dev-L', 'leighton', room).open();
  // A phone with different local settings would generate different suggestions
  const K = new Phone('dev-K', 'kini', room, direct, { ...getDefaultAppState(), activeProfile: 'kini', disabledEquipmentIds: ['cable-tower'] }).open();
  assert.ok(!same(L, K));
  L.start();
  K.start();
  await agree(L, K);
  assert.deepEqual(Object.keys(L.state.weeks[WEEK].days).sort(), ['legs', 'pull', 'push']);
});

test('plan edits reach the other phone, even mid-workout', async () => {
  const [L, K] = await pair();
  K.begin('pull');
  await agree(L, K);
  L.commit((s) => A.swapExercise(s, WEEK, 'pull', 'biceps', 'both', 'machine-curl', 'leighton'));
  L.commit((s) => A.addPreset(s, WEEK, 'arms', 'both').state);
  await agree(L, K);
  assert.equal(K.state.weeks[WEEK].days.pull.items.biceps.ids.kini, 'machine-curl');
  assert.equal(Object.keys(K.state.weeks[WEEK].days).length, 4);
});

test('edits to different exercises at the same time are both kept', async () => {
  const [L, K] = await pair();
  L.commit((s) => A.swapExercise(s, WEEK, 'legs', 'calves', 'both', 'seated-calf-raise', 'leighton'));
  K.commit((s) => A.swapExercise(s, WEEK, 'legs', 'leg-iso', 'both', 'cable-pull-through', 'kini'));
  await agree(L, K);
  const { items } = L.state.weeks[WEEK].days.legs;
  assert.deepEqual([items.calves.ids.kini, items['leg-iso'].ids.leighton], ['seated-calf-raise', 'cable-pull-through']);
});

test('removing an extra day removes it everywhere and it stays gone', async () => {
  const [L, K] = await pair();
  let id = '';
  L.commit((s) => {
    const r = A.addPreset(s, WEEK, 'core', 'both');
    id = r.dayId;
    return r.state;
  });
  await agree(L, K);
  K.commit((s) => A.removeDay(s, WEEK, id, 'kini'));
  await agree(L, K);
  L.engine.refresh();
  await sleep(150);
  await agree(L, K);
  assert.equal(L.state.weeks[WEEK].days[id], undefined);
});

// ---------------- Offline, restarts, upgrades ----------------

test('offline for a whole workout: everything arrives later, nothing is lost', async () => {
  const room = newRoom();
  const L = new Phone('dev-L', 'leighton', room).start().open();
  const link = await Link.to(direct);
  const K = new Phone('dev-K', 'kini', room, link.url).start().open();
  await agree(L, K);
  link.cut();
  K.begin();
  K.tick('push', 'press', '1');
  K.tick('push', 'press', '2');
  L.begin();
  L.tick('push', 'press', '1');
  await until('Kini knows she is offline', () => K.status.kind === 'offline' && K.status.pending > 0);
  // Finished without signal, and the app is closed and reopened before it comes back
  K.commit((s) => A.finishLogs(s, [A.logKey(WEEK, 'push', 'kini')]).state);
  K.stop();
  const again = new Phone('dev-K', 'kini', room, link.url, K.state);
  again.storage = K.storage;
  again.start();
  link.restore();
  await agree(L, again);
  assert.deepEqual(L.state.history.map((w) => w.profileId), ['kini']);
  assert.equal(again.sets('push', 'leighton'), 1);
});

test('a new phone gets everything; history is not downloaded again on every wake', async () => {
  const room = newRoom();
  const L = new Phone('dev-L', 'leighton', room).open();
  L.commit((s) => ({ ...s, history: Array.from({ length: 80 }, (_, i) => workout(`old-${i}`, i % 2 ? 'kini' : 'leighton', i)) }));
  L.start();
  await until('uploaded', () => L.status.kind === 'live' && L.status.pending === 0);
  const K = new Phone('dev-K', 'kini', room).start();
  await agree(L, K);
  assert.equal(K.state.history.length, 80);
  if (mock) {
    const engine = K.engine as unknown as { wake(): void; sleep(): void; hiddenAt: number };
    const before = mock.stats.bytes;
    for (let i = 0; i < 5; i++) {
      engine.sleep();
      engine.hiddenAt -= 60_000;
      engine.wake();
      await sleep(80);
    }
    assert.ok(mock.stats.bytes - before < 5000, `waking fetched ${mock.stats.bytes - before} bytes`);
  }
});

test('upgrade: history and settings saved by the previous version are picked up, old phones see new workouts', async () => {
  const room = newRoom();
  const put = (body: unknown) => fetch(`${direct}/gymclub/${room}/docs.json`, { method: 'PATCH', body: JSON.stringify(body) });
  const doc = (v: unknown, t = 1000) => ({ v: JSON.stringify(v), t, d: 'dev-old' });
  await put({
    'h:old-1': doc(workout('old-1', 'kini', 3)),
    'h:gone': { t: 2000, d: 'dev-old', x: 1 },
    'h:sample': doc({ ...workout('sample', 'kini', 3), isSample: true }),
    'p:kini:f:tagline': doc('Lean Strength'),
    'p:kini:m:customStartWeights:lat-pulldown': doc(65),
    'p:kini:m:exercisePreferences:plank': doc('disliked'),
    'eq:treadmill': doc(true),
    's:session-1:f:id': doc('session-1'),
    'g:programStartDate': doc('2026-11-29'),
  });
  // This phone still has a workout the server never got, and one that was deleted on the other phone
  const L = new Phone('dev-L', 'leighton', room, direct, { ...getDefaultAppState(), history: [workout('mine', 'leighton', 1), workout('gone', 'leighton', 2)] }).start().open();
  await until('live', () => L.status.kind === 'live' && L.status.pending === 0);
  await until('merged', () => L.state.history.some((w) => w.id === 'old-1'));
  assert.deepEqual(L.state.history.map((w) => w.id), ['mine', 'old-1']);
  assert.equal(L.state.profiles.kini.customStartWeights['lat-pulldown'], 65);
  assert.equal(L.state.profiles.kini.exercisePreferences.plank, 'disliked');
  assert.deepEqual(L.state.disabledEquipmentIds, ['treadmill']);
  assert.equal('tagline' in L.state.profiles.kini, false);
  const K = new Phone('dev-K', 'kini', room).start().open();
  await agree(L, K);
  // The other phone is still on the old version: it reads and writes h: documents directly
  L.commit((s) => ({ ...s, history: [workout('new-1', 'leighton', 0), ...s.history] }));
  await until('sent', () => L.status.pending === 0);
  const raw = (await (await fetch(`${direct}/gymclub/${room}/docs.json`)).json()) as Record<string, { v?: string }>;
  assert.equal(JSON.parse(raw['h:new-1'].v!).id, 'new-1');
  assert.ok(raw['s:session-1:f:id'], 'old documents are left alone');
  await put({ 'h:from-old-phone': doc(workout('from-old-phone', 'kini', 0), Date.now()) });
  (L.engine as unknown as { historyAt: number }).historyAt = 0; // next routine check
  L.engine.refresh();
  await agree(L, K);
  assert.ok(K.state.history.some((w) => w.id === 'from-old-phone'));
});

test('after a password change the app says so instead of pretending to sync', async () => {
  const locked = createMockFirebase({ auth: 'secret' });
  const url = `http://127.0.0.1:${await locked.listen(0)}`;
  const L = new Phone('dev-L', 'leighton', newRoom(), url).start();
  await until('denied', () => L.status.kind === 'denied');
  L.stop();
  await locked.close();
});

test('nothing is sent while nothing changes', { skip: Boolean(EMULATOR) }, async () => {
  const [L, K] = await pair();
  L.begin();
  await agree(L, K);
  const before = mock!.stats.writes;
  await sleep(500);
  assert.equal(mock!.stats.writes - before, 0);
});

test('a finished week of random taps on two phones with a slow server ends identical', async () => {
  mock?.setLatency(40);
  const [L, K] = await pair();
  let seed = 7;
  const rnd = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
  for (const p of [L, K]) for (const d of ['push', 'pull', 'legs']) p.begin(d);
  for (let i = 0; i < 200; i++) {
    const p = [L, K][rnd(2)];
    const day = ['push', 'pull', 'legs'][rnd(3)];
    const who = (['leighton', 'kini'] as const)[rnd(2)];
    const key = A.logKey(WEEK, day, who);
    const items = Object.keys(p.state.logs[key]?.sets ?? {});
    if (!items.length) continue;
    const item = items[rnd(items.length)];
    const rows = p.state.logs[key].sets[item];
    const row = rows[rnd(rows.length)];
    const act = rnd(6);
    p.commit((s) =>
      act === 0 ? A.editSet(s, key, item, row.id, { w: 5 * rnd(40) })
      : act === 1 ? A.addSet(s, key, item)
      : act === 2 ? A.removeSet(s, key, item, row.id)
      : act === 3 ? A.shuffleDay(s, WEEK, day)
      : A.toggleSet(s, key, item, row.id, !row.done)
    );
    if (rnd(4) === 0) await sleep(rnd(15));
  }
  await agree(L, K);
  mock?.setLatency(0);
  const fin = upkeep(L.state, new Date(2026, 11, 24, 9));
  L.commit(() => fin.state);
  await agree(L, K);
  assert.deepEqual(K.state.logs, {});
});

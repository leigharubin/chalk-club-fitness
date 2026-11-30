/**
 * Two-phone live-sync simulation against the local mock Firebase server.
 *
 * Run:
 *   node_modules/.bin/esbuild scripts/test-sync.ts --bundle --platform=node --format=esm \
 *     --outfile=/tmp/test-sync.mjs --log-level=warning && node --experimental-eventsource /tmp/test-sync.mjs
 *
 * Each "phone" mimics App.tsx: setState -> effect -> engine.ingestLocal(state), and remote
 * changes -> setState(prev => engine.rebuild(prev)).
 */
import assert from 'node:assert/strict';
import { createMockFirebase } from './mock-firebase.mjs';
import { SyncEngine, flattenState, type KeyValueStorage, type SyncStatus } from '../src/utils/sync';
import { getDefaultAppState } from '../src/utils/storage';
import { createActiveSession } from '../src/utils/coach';
import { getTemplatesForProfile } from '../src/data/workouts';
import type { ActiveSession, AppState, CompletedWorkout, ProfileId } from '../src/types';

class MemStorage implements KeyValueStorage {
  private m = new Map<string, string>();
  getItem(k: string) {
    return this.m.has(k) ? (this.m.get(k) as string) : null;
  }
  setItem(k: string, v: string) {
    this.m.set(k, v);
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let dbUrl = '';
const ROOM = 'test-room-abc123';

class Phone {
  state: AppState;
  engine: SyncEngine | null = null;
  storage = new MemStorage();
  status: SyncStatus = { kind: 'off', pending: 0 };
  constructor(
    public name: string,
    initial: AppState,
    public token: string,
    public opts: { tombstoneTtlMs?: number } = {}
  ) {
    this.state = initial;
  }
  start() {
    const engine = new SyncEngine({
      config: { enabled: true, dbUrl, room: ROOM, auth: this.token },
      getDefaults: getDefaultAppState,
      onRemoteChange: () => this.setState(engine.rebuild(this.state)),
      onStatus: (s) => (this.status = s),
      storage: this.storage,
      EventSourceImpl: (globalThis as any).EventSource,
      deviceId: this.name,
      pushDebounceMs: 20,
      tombstoneTtlMs: this.opts.tombstoneTtlMs,
    });
    this.engine = engine;
    engine.start(this.state);
    this.setState(engine.rebuild(this.state));
  }
  stop() {
    this.engine?.stop();
    this.engine = null;
  }
  /** Like React: commit, then the effect ingests. */
  setState(next: AppState) {
    if (next === this.state) return;
    this.state = next;
    this.engine?.ingestLocal(next);
  }
  commit(fn: (s: AppState) => AppState) {
    this.setState(fn(this.state));
  }
  /** Commit without the ingest effect having run yet (render in progress). */
  commitNoIngest(fn: (s: AppState) => AppState) {
    this.state = fn(this.state);
  }
  updateSession(fn: (s: ActiveSession) => ActiveSession) {
    this.commit((st) => (st.activeSession ? { ...st, activeSession: fn(st.activeSession) } : st));
  }
  idle() {
    const e = this.engine as any;
    return !!e && this.status.kind === 'connected' && e.pending.size === 0 && !e.inFlight && !e.pushTimer;
  }
}

function docsJson(s: AppState): string {
  return JSON.stringify([...flattenState(s)].sort());
}

async function settle(phones: Phone[], label: string, timeoutMs = 15000) {
  const start = Date.now();
  let stableSince = 0;
  while (Date.now() - start < timeoutMs) {
    const ok = phones.every((p) => p.idle()) && phones.every((p) => docsJson(p.state) === docsJson(phones[0].state));
    if (ok) {
      if (!stableSince) stableSince = Date.now();
      if (Date.now() - stableSince > 300) return;
    } else stableSince = 0;
    await sleep(25);
  }
  for (const p of phones) console.error(p.name, p.status, (p.engine as any)?.pending?.size);
  const a = flattenState(phones[0].state);
  const b = flattenState(phones[1].state);
  for (const [k, v] of a) if (b.get(k) !== v) console.error('diff', k, v, '!=', b.get(k));
  for (const k of b.keys()) if (!a.has(k)) console.error('only in', phones[1].name, k);
  throw new Error(`did not converge: ${label}`);
}

function workout(id: string, profileId: ProfileId, daysAgo: number): CompletedWorkout {
  return {
    id,
    profileId,
    templateId: 't',
    templateTitle: `Workout ${id}`,
    focusTag: 'Strength',
    date: new Date(Date.now() - daysAgo * 86400000).toISOString(),
    durationMinutes: 45,
    wasPartnerMode: false,
    exercises: [],
  };
}

function setSet(
  s: ActiveSession,
  exIdx: number,
  pid: ProfileId,
  setIdx: number,
  patch: Record<string, unknown>
): ActiveSession {
  return {
    ...s,
    exercises: s.exercises.map((ex, i) =>
      i !== exIdx
        ? ex
        : {
            ...ex,
            setsByProfile: {
              ...ex.setsByProfile,
              [pid]: ex.setsByProfile[pid].map((set, j) => (j === setIdx ? { ...set, ...patch } : set)),
            },
          }
    ),
  };
}

function finish(st: AppState): AppState {
  const s = st.activeSession!;
  const entries = s.participants.map((pid) => ({
    ...workout(`workout-${pid}-${s.id}`, pid, 0),
    templateTitle: s.templateTitle,
    exercises: s.exercises.map((ex) => ({
      exerciseId: ex.exerciseIdByProfile[pid],
      exerciseName: ex.exerciseIdByProfile[pid],
      category: 'strength' as const,
      loggingType: 'weight_reps' as const,
      sets: ex.setsByProfile[pid] || [],
    })),
  }));
  return { ...st, history: [...entries, ...st.history.filter((w) => !entries.some((e) => e.id === w.id))], activeSession: null };
}

function startPartner(st: AppState, who: ProfileId): AppState {
  const tpl = getTemplatesForProfile(who)[0];
  const sess = createActiveSession(tpl, who, true, st.profiles, st.history, st.disabledEquipmentIds, st.customExercises, st.exerciseOverrides);
  return { ...st, activeSession: sess };
}

async function main() {
  const mock = createMockFirebase({ retryMs: 200, keepAliveMs: 2000 });
  const port = await mock.listen(0);
  dbUrl = `http://127.0.0.1:${port}`;
  const results: string[] = [];
  const pass = (m: string) => {
    results.push(m);
    console.log(`  ✓ ${m}`);
  };

  // ---------- 1. Joining merges history; room settings win; local fields stay local ----------
  const baseA = getDefaultAppState();
  const A = new Phone('phoneA', {
    ...baseA,
    theme: 'light',
    activeProfile: 'leighton',
    history: [workout('hA', 'leighton', 3)],
    profiles: { ...baseA.profiles, leighton: { ...baseA.profiles.leighton, goalSummary: 'A goal' } },
  }, 'tokA');
  const baseB = getDefaultAppState();
  const B = new Phone('phoneB', {
    ...baseB,
    theme: 'dark',
    activeProfile: 'kini',
    history: [workout('hB', 'kini', 2)],
    profiles: { ...baseB.profiles, leighton: { ...baseB.profiles.leighton, goalSummary: 'B stale goal' } },
  }, 'tokB');
  A.start();
  await settle([A, A], 'A alone');
  B.start();
  await settle([A, B], 'join');
  for (const p of [A, B]) {
    assert.deepEqual(p.state.history.map((w) => w.id).sort(), ['hA', 'hB']);
    assert.equal(p.state.profiles.leighton.goalSummary, 'A goal');
  }
  assert.equal(A.state.theme, 'light');
  assert.equal(B.state.theme, 'dark');
  assert.equal(A.state.activeProfile, 'leighton');
  assert.equal(B.state.activeProfile, 'kini');
  pass('join: histories merged, room profile wins, theme/activeProfile stay per-phone');

  // ---------- 2. Shared partner session, concurrent set logging ----------
  A.commit((st) => startPartner(st, 'leighton'));
  await settle([A, B], 'session start');
  assert.ok(B.state.activeSession, 'B auto-joined partner session');
  assert.equal(B.state.activeSession!.id, A.state.activeSession!.id);
  const w0 = A.state.activeSession!.exercises[0].setsByProfile.leighton[0].weight;
  // Both phones edit at the same time, no waiting in between
  A.updateSession((s) => setSet(s, 0, 'leighton', 0, { weight: w0 + 5, completed: true }));
  B.updateSession((s) => setSet(s, 0, 'kini', 0, { reps: 12, completed: true }));
  B.updateSession((s) => setSet(s, 0, 'kini', 1, { completed: true }));
  A.updateSession((s) => ({ ...s, warmupDone: s.warmupDone.map((_, i) => i === 0) }));
  B.updateSession((s) => ({ ...s, cooldownDone: s.cooldownDone.map((_, i) => i === 0) }));
  await settle([A, B], 'concurrent sets');
  for (const p of [A, B]) {
    const ex = p.state.activeSession!.exercises[0];
    assert.equal(ex.setsByProfile.leighton[0].weight, w0 + 5);
    assert.equal(ex.setsByProfile.leighton[0].completed, true);
    assert.equal(ex.setsByProfile.kini[0].reps, 12);
    assert.equal(ex.setsByProfile.kini[1].completed, true);
    assert.equal(p.state.activeSession!.warmupDone[0], true);
    assert.equal(p.state.activeSession!.cooldownDone[0], true);
  }
  pass('partner session: auto-joined on phone B; concurrent edits to different sets/fields all kept');

  // Same field edited on both phones at once -> converge to one value
  A.updateSession((s) => setSet(s, 0, 'leighton', 1, { reps: 7 }));
  B.updateSession((s) => setSet(s, 0, 'leighton', 1, { reps: 9 }));
  await settle([A, B], 'same-field conflict');
  const r = A.state.activeSession!.exercises[0].setsByProfile.leighton[1].reps;
  assert.ok(r === 7 || r === 9);
  pass(`same-field conflict converges on both phones (reps=${r})`);

  // Added + removed sets on both phones
  const addSet = (s: ActiveSession, pid: ProfileId, id: string): ActiveSession => ({
    ...s,
    exercises: s.exercises.map((ex, i) =>
      i === 1 ? { ...ex, setsByProfile: { ...ex.setsByProfile, [pid]: [...ex.setsByProfile[pid], { id, weight: 10, reps: 10, completed: false }] } } : ex
    ),
  });
  A.updateSession((s) => addSet(s, 'leighton', 'extra-A'));
  B.updateSession((s) => addSet(s, 'leighton', 'extra-B'));
  B.updateSession((s) => ({
    ...s,
    exercises: s.exercises.map((ex, i) => (i === 1 ? { ...ex, setsByProfile: { ...ex.setsByProfile, kini: ex.setsByProfile.kini.slice(1) } } : ex)),
  }));
  await settle([A, B], 'add/remove sets');
  {
    const ex = B.state.activeSession!.exercises[1];
    const ids = ex.setsByProfile.leighton.map((s) => s.id);
    assert.ok(ids.includes('extra-A') && ids.includes('extra-B'), 'both added sets kept');
    assert.equal(ex.setsByProfile.kini.length, A.state.activeSession!.exercises[1].setsByProfile.kini.length);
  }
  pass('sets added on both phones at once are both kept; removals sync');

  // Local edit not yet ingested when a remote change arrives -> preserved
  B.commitNoIngest((st) => ({
    ...st,
    activeSession: {
      ...st.activeSession!,
      exercises: st.activeSession!.exercises.map((ex, i) => (i === 0 ? { ...ex, notesByProfile: { ...ex.notesByProfile, kini: 'felt strong' } } : ex)),
    },
  }));
  A.updateSession((s) => ({ ...s, sessionNote: 'great session' }));
  await sleep(300);
  B.setState(B.state.activeSession ? { ...B.state } : B.state); // effect finally runs
  await settle([A, B], 'un-ingested local edit');
  assert.equal(A.state.activeSession!.exercises[0].notesByProfile.kini, 'felt strong');
  assert.equal(B.state.activeSession!.sessionNote, 'great session');
  pass('remote update arriving mid-render does not clobber the pending local edit');

  // ---------- 3. Offline phone, edits on both sides, resync ----------
  mock.block('tokB');
  await sleep(300);
  assert.notEqual(B.status.kind, 'connected');
  B.updateSession((s) => setSet(s, 2, 'kini', 0, { completed: true, weight: 22.5 }));
  B.commit((st) => ({ ...st, profiles: { ...st.profiles, kini: { ...st.profiles.kini, soreSpotsNote: 'left knee' } } }));
  B.commit((st) => ({ ...st, exerciseOverrides: { ...st.exerciseOverrides, 'tpl::3': 'db-rdl' } }));
  A.updateSession((s) => setSet(s, 2, 'leighton', 0, { completed: true, reps: 6 }));
  A.commit((st) => ({ ...st, history: st.history.filter((w) => w.id !== 'hA') }));
  A.commit((st) => ({
    ...st,
    profiles: { ...st.profiles, leighton: { ...st.profiles.leighton, exercisePreferences: { 'db-rdl': 'liked' } } },
  }));
  await sleep(600);
  assert.ok(B.status.pending > 0, 'B has queued offline changes');
  assert.equal(A.state.profiles.kini.soreSpotsNote === 'left knee', false);
  mock.unblock('tokB');
  await settle([A, B], 'offline resync', 20000);
  for (const p of [A, B]) {
    const ex = p.state.activeSession!.exercises[2];
    assert.equal(ex.setsByProfile.kini[0].weight, 22.5);
    assert.equal(ex.setsByProfile.leighton[0].reps, 6);
    assert.equal(p.state.profiles.kini.soreSpotsNote, 'left knee');
    assert.equal(p.state.exerciseOverrides['tpl::3'], 'db-rdl');
    assert.equal(p.state.profiles.leighton.exercisePreferences?.['db-rdl'], 'liked');
    assert.deepEqual(p.state.history.map((w) => w.id), ['hB']);
  }
  pass('offline phone: queued edits sent on reconnect, remote edits + deletion received, nothing lost');

  // ---------- 4. Finish session ----------
  const sid1 = A.state.activeSession!.id;
  A.commit(finish);
  await settle([A, B], 'finish');
  for (const p of [A, B]) {
    assert.equal(p.state.activeSession, null);
    assert.deepEqual(p.state.history.filter((w) => w.id.endsWith(sid1)).map((w) => w.profileId).sort(), ['kini', 'leighton']);
  }
  pass('finishing on one phone ends the session on both and syncs the history entries');

  await sleep(5); // distinct session ids (session-<ms>)
  B.commit((st) => startPartner(st, 'kini'));
  await settle([A, B], 'session 2');
  assert.equal(A.state.activeSession?.id, B.state.activeSession?.id);
  const sid2 = B.state.activeSession!.id;
  A.commit(finish);
  B.commit(finish);
  await settle([A, B], 'double finish');
  for (const p of [A, B]) {
    assert.equal(p.state.history.filter((w) => w.id.endsWith(sid2)).length, 2);
    assert.equal(p.state.activeSession, null);
  }
  pass('both phones tapping Finish at once: no duplicate history');

  // Solo sessions on both phones at once don't interfere
  A.commit((st) => {
    const tpl = getTemplatesForProfile('leighton')[1];
    return { ...st, activeSession: createActiveSession(tpl, 'leighton', false, st.profiles, st.history, st.disabledEquipmentIds) };
  });
  await sleep(5);
  B.commit((st) => {
    const tpl = getTemplatesForProfile('kini')[1];
    return { ...st, activeSession: createActiveSession(tpl, 'kini', false, st.profiles, st.history, st.disabledEquipmentIds) };
  });
  await sleep(800);
  assert.ok(A.state.activeSession && B.state.activeSession);
  assert.notEqual(A.state.activeSession!.id, B.state.activeSession!.id);
  assert.deepEqual(A.state.activeSession!.participants, ['leighton']);
  assert.deepEqual(B.state.activeSession!.participants, ['kini']);
  A.commit(finish);
  B.commit(finish);
  await sleep(800);
  assert.equal(A.state.history.length, B.state.history.length);
  assert.equal(docsJson(A.state), docsJson(B.state));
  pass('simultaneous solo workouts on each phone stay separate; both histories sync');

  // ---------- 5. Restart with edits made while sync was off ----------
  B.stop();
  B.commit((st) => ({ ...st, profiles: { ...st.profiles, kini: { ...st.profiles.kini, goalSummary: 'edited while off' } } }));
  A.commit((st) => ({ ...st, profiles: { ...st.profiles, leighton: { ...st.profiles.leighton, goalSummary: 'A edited meanwhile' } } }));
  await sleep(200);
  B.start();
  await settle([A, B], 'restart');
  for (const p of [A, B]) {
    assert.equal(p.state.profiles.kini.goalSummary, 'edited while off');
    assert.equal(p.state.profiles.leighton.goalSummary, 'A edited meanwhile');
  }
  pass('edits made while sync was off are pushed when it is turned back on');

  // ---------- 6. No echo loops ----------
  const writesBefore = mock.stats.writes;
  await sleep(1500);
  assert.equal(mock.stats.writes, writesBefore, 'no writes while idle');
  pass('idle: zero writes (no echo loop)');

  // ---------- 7. Stress with random server latency (writes land out of order) ----------
  mock.setLatency(120);
  A.commit((st) => startPartner(st, 'leighton'));
  await settle([A, B], 'stress session');
  for (let i = 0; i < 25; i++) {
    const pid: ProfileId = i % 2 ? 'kini' : 'leighton';
    A.updateSession((s) => setSet(s, i % 3, pid, 0, { reps: 100 + i }));
    B.updateSession((s) => setSet(s, i % 3, pid, 0, { reps: 200 + i }));
    A.updateSession((s) => setSet(s, 3, 'leighton', i % 2, { weight: i }));
    B.updateSession((s) => setSet(s, 3, 'kini', i % 2, { weight: i * 2 }));
    A.commit((st) => ({ ...st, profiles: { ...st.profiles, leighton: { ...st.profiles.leighton, soreSpotsNote: `A${i}` } } }));
    B.commit((st) => ({ ...st, profiles: { ...st.profiles, leighton: { ...st.profiles.leighton, soreSpotsNote: `B${i}` } } }));
    await sleep(Math.random() * 40);
  }
  await settle([A, B], 'stress', 30000);
  mock.setLatency(0);
  pass('stress: 150 interleaved edits with out-of-order server writes converge');

  // ---------- 8. Third phone joins later + tombstone GC ----------
  const C = new Phone('phoneC', getDefaultAppState(), 'tokC', { tombstoneTtlMs: 1 });
  C.start();
  await settle([A, B, C], 'phone C join');
  assert.equal(C.state.activeSession?.id, A.state.activeSession?.id);
  const serverDocs = (mock.getAt(['gymclub', ROOM, 'docs']) || {}) as Record<string, { x?: number }>;
  assert.equal(Object.values(serverDocs).filter((d) => d.x).length, 0, 'old tombstones garbage-collected');
  pass('a fresh phone joins and receives everything; old tombstones are garbage-collected');

  // ---------- 9. Auth rejection surfaces error status ----------
  const authMock = createMockFirebase({ auth: 'top-secret', retryMs: 200, keepAliveMs: 2000 });
  const authPort = await authMock.listen(0);
  const authStatuses: SyncStatus[] = [];
  const badAuthEngine = new SyncEngine({
    config: { enabled: true, dbUrl: `http://127.0.0.1:${authPort}`, room: ROOM, auth: 'wrong-token' },
    getDefaults: getDefaultAppState,
    onRemoteChange: () => undefined,
    onStatus: (s) => authStatuses.push(s),
    storage: new MemStorage(),
    EventSourceImpl: (globalThis as any).EventSource,
    deviceId: 'phoneBadAuth',
    pushDebounceMs: 20,
  });
  badAuthEngine.start(getDefaultAppState());
  const deadline = Date.now() + 3000;
  while (Date.now() < deadline && !authStatuses.some((s) => s.kind === 'error')) await sleep(30);
  badAuthEngine.stop();
  await authMock.close();
  assert.ok(authStatuses.some((s) => s.kind === 'error'), '401 surfaces error status');
  pass('auth rejection (401) transitions sync status to error');

  for (const p of [A, B, C]) p.stop();
  await mock.close();
  console.log(`\nAll ${results.length} sync scenarios passed.`);
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

import type { AppState, ProfileId } from '../../types';
import { defaultStorage, normalizeDbUrl, ROOT, type KeyValueStorage, type SyncConfig } from './config';
import { flattenState, isSeed, isStateKey, unflattenState, type DocValues } from './docs';

/*
 * Live sync between phones over Firebase's REST and streaming API.
 *
 * Every change is a small document stamped with a time and a phone id, and the newest stamp wins, per
 * document. Suggested values (see `isSeed`) are stamped 1, so opening a workout on one phone can never
 * wipe what the other has already logged in it.
 *
 * Where things live, under /gymclub/<room>/docs:
 *   live/<key>   everything that changes during a week, plus a pointer for each finished workout
 *   h:<id>       the finished workouts themselves, fetched once and kept
 *
 * Phones stream only `live`, which stays small, so catching up after a phone wakes is one quick
 * download however long the history gets.
 */

export type SyncKind = 'off' | 'connecting' | 'live' | 'offline' | 'denied' | 'error';

export interface Peer {
  id: string;
  who: ProfileId;
  /** Last time that phone checked in, ms. */
  seen: number;
  away: boolean;
  build: string;
}

export interface SyncStatus {
  kind: SyncKind;
  /** Changes made here that the server does not have yet. */
  pending: number;
  /** Last time this phone and the server agreed, ms. */
  syncedAt?: number;
  peers: Peer[];
  message?: string;
}

export const SYNC_OFF: SyncStatus = { kind: 'off', pending: 0, peers: [] };

interface Doc {
  v?: string;
  t: number;
  d: string;
  /** Deleted. */
  x?: 1;
  /** Pointer to a finished workout stored at h:<id>. */
  r?: 1;
}

interface Persisted {
  version: 2;
  roomId: string;
  clock: number;
  seeded: boolean;
  historyAt: number;
  known: Record<string, Doc>;
  lastHash: Record<string, string>;
}

interface Answer {
  ok: boolean;
  status: number;
  data: unknown;
}

interface StreamLike {
  readyState: number;
  close(): void;
  addEventListener(type: string, fn: (e: MessageEvent) => void): void;
  onerror: ((e: Event) => void) | null;
}

export interface EngineOptions {
  config: SyncConfig;
  getDefaults: () => AppState;
  /** Something changed on another phone. Call `setState((s) => engine.rebuild(s))`. */
  onRemoteChange: () => void;
  onStatus?: (s: SyncStatus) => void;
  storage?: KeyValueStorage | null;
  fetchImpl?: typeof fetch;
  EventSourceImpl?: new (url: string) => StreamLike;
  now?: () => number;
  deviceId?: string;
  who?: ProfileId;
  build?: string;
  /** Test hooks. */
  timing?: Partial<typeof TIMING>;
}

const TIMING = {
  /** Wait this long to batch quick taps. */
  push: 60,
  /** Firebase sends a keep-alive every 30 s. Silence longer than this means the stream is dead. */
  silence: 42_000,
  /** No first message by now: read directly while the stream keeps trying. */
  firstMessage: 1_000,
  /** Still no first message by now: start the stream over. Doubles each time, for slow networks. */
  restart: 8_000,
  /** Ask again after this long without an answer. See `request`. */
  hedge: [1_500, 4_000],
  poll: 6_000,
  tick: 4_000,
  beat: 45_000,
  request: 10_000,
  tombstone: 14 * 86_400_000,
  historyCheck: 6 * 3_600_000,
};

const ENGINE_KEY = 'gym_club_sync_engine_v2';
const DEVICE_KEY = 'gym_club_sync_device_v1';
const OPEN = 1;
const MAX_KEYS = 300;
/** Browsers cap keep-alive requests at 64 KB in flight. */
const KEEPALIVE_BYTES = 50_000;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isDoc = (v: unknown): v is Doc =>
  isObj(v) && typeof v.t === 'number' && typeof v.d === 'string' && (v.x === 1 || v.r === 1 || typeof v.v === 'string');
const isHistory = (k: string) => k.startsWith('h:');
/** Documents earlier versions stored directly under `docs` that are still useful. */
const OLD_LAYOUT = /^(eq:|cx:|p:[^:]+:(f:name$|m:(customStartWeights|exercisePreferences):))/;

/** Above zero when a wins. */
function compare(a: Doc, b: Doc | undefined): number {
  if (!b) return 1;
  if (a.t !== b.t) return a.t - b.t;
  return a.d === b.d ? 0 : a.d > b.d ? 1 : -1;
}

const valueOf = (d: Doc | undefined): string | undefined => (d && !d.x ? d.v : undefined);

function hashStr(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36) + s.length.toString(36);
}

/** Forget what this phone knew about the room, so it rejoins fresh and the room wins. */
export function forgetRoom(storage: KeyValueStorage | null = defaultStorage()): void {
  try {
    storage?.removeItem(ENGINE_KEY);
  } catch {
    // Nothing to forget.
  }
}

export class SyncEngine {
  readonly deviceId: string;
  private readonly o: EngineOptions;
  private readonly time: typeof TIMING;
  private readonly storage: KeyValueStorage | null;
  private readonly base: string;
  private readonly auth: string;
  private readonly roomId: string;
  private readonly now: () => number;

  private known = new Map<string, Doc>();
  private last: DocValues = new Map();
  private pending = new Set<string>();
  /** On their way, not confirmed by the server yet. */
  private sending = new Set<string>();
  private drop = new Set<string>();
  private wanted = new Set<string>();
  /** Finished workouts the server already lists under `live`. */
  private listed = new Set<string>();
  private clock = 0;
  private seeded = false;
  private historyAt = 0;
  private who: ProfileId;

  private stream: StreamLike | null = null;
  private streamOk = false;
  private connectedAt = 0;
  private lastHeard = 0;
  private lastPoll = 0;
  private lastBeat = 0;
  private hiddenAt = 0;
  private polling = false;
  private patience = 0;
  private importing = false;
  private fetchingHistory = false;
  private inFlight = 0;
  private failures = 0;
  private stopped = true;
  private dirty = false;
  private notifyTimer: ReturnType<typeof setTimeout> | null = null;
  private pushTimer: ReturnType<typeof setTimeout> | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private persistTimer: ReturnType<typeof setTimeout> | null = null;
  private firstTimer: ReturnType<typeof setTimeout> | null = null;
  private ticker: ReturnType<typeof setInterval> | null = null;
  private detach: (() => void) | null = null;
  private status: SyncStatus = { kind: 'connecting', pending: 0, peers: [] };

  constructor(o: EngineOptions) {
    this.o = o;
    this.time = { ...TIMING, ...o.timing };
    this.patience = this.time.restart;
    this.storage = o.storage === undefined ? defaultStorage() : o.storage;
    this.now = o.now ?? (() => Date.now());
    const url = normalizeDbUrl(o.config.dbUrl);
    const room = o.config.room.trim();
    this.base = `${url}/${ROOT}/${encodeURIComponent(room)}/docs`;
    this.auth = o.config.auth.trim();
    this.roomId = hashStr(`${url}|${room}`);
    this.deviceId = o.deviceId ?? this.loadDeviceId();
    this.who = o.who ?? 'leighton';
  }

  // ===================== Public =====================

  start(state: AppState): void {
    this.stopped = false;
    const cur = flattenState(state);
    const saved = this.load();
    if (saved) {
      this.clock = saved.clock;
      this.seeded = saved.seeded;
      this.historyAt = saved.historyAt;
      for (const [k, d] of Object.entries(saved.known)) {
        if (!isObj(d)) continue;
        // Workout bodies are not stored twice; take them from the app state.
        const doc = isHistory(k) && !d.x && d.v === undefined && cur.has(k) ? { ...d, v: cur.get(k) } : d;
        if (isHistory(k) && !doc.x && doc.v === undefined) continue;
        this.known.set(k, doc);
      }
      // Changes made since the last save (sync was off, or the app was killed) are stamped now.
      for (const k of new Set([...cur.keys(), ...Object.keys(saved.lastHash)])) {
        const v = cur.get(k);
        const changed = v === undefined ? k in saved.lastHash : hashStr(v) !== saved.lastHash[k];
        if (changed && v !== valueOf(this.known.get(k))) this.stamp(k, v);
      }
    } else {
      // First time in this room: what is already here is weak (t = 0). The room wins any conflict and
      // receives whatever it does not have.
      this.known.clear();
      this.seeded = false;
      for (const [k, v] of cur) this.known.set(k, { v, t: 0, d: this.deviceId });
    }
    this.last = cur;
    this.persist();
    this.attach();
    this.ticker = setInterval(() => this.tick(), this.time.tick);
    this.connect();
  }

  stop(): void {
    if (this.stopped) return;
    this.stopped = true;
    this.closeStream();
    for (const t of [this.notifyTimer, this.pushTimer, this.retryTimer, this.persistTimer]) if (t) clearTimeout(t);
    if (this.ticker) clearInterval(this.ticker);
    this.notifyTimer = this.pushTimer = this.retryTimer = this.persistTimer = null;
    this.ticker = null;
    this.detach?.();
    this.detach = null;
    this.persist();
  }

  getStatus(): SyncStatus {
    return this.status;
  }

  /** Whose phone this is, for the other phone to show. */
  setWho(who: ProfileId): void {
    if (this.who === who) return;
    this.who = who;
    this.beat();
  }

  /** Drop the connection and catch up from scratch. */
  refresh(): void {
    if (this.stopped) return;
    this.failures = 0;
    this.connect();
    void this.flush();
  }

  /** Feed every committed state here. Changes that came from the other phone are recognised and skipped. */
  ingestLocal(state: AppState): void {
    if (this.stopped) return;
    const cur = flattenState(state);
    let changed = false;
    for (const [k, v] of cur) {
      if (v !== this.last.get(k) && v !== valueOf(this.known.get(k))) {
        this.stamp(k, v);
        changed = true;
      }
    }
    for (const k of this.last.keys()) {
      if (!cur.has(k) && valueOf(this.known.get(k)) !== undefined) {
        this.stamp(k, undefined);
        changed = true;
      }
    }
    this.last = cur;
    if (changed) {
      this.schedulePush();
      this.report();
    }
    this.schedulePersist();
  }

  /** `prev` merged with everything known from the server. Returns `prev` itself when nothing differs. */
  rebuild(prev: AppState): AppState {
    const cur = flattenState(prev);
    const merged: DocValues = new Map();
    const pick = (k: string) => {
      const mine = cur.get(k);
      return mine !== this.last.get(k) ? mine : valueOf(this.known.get(k)); // an edit not ingested yet wins
    };
    const add = (k: string) => {
      if (merged.has(k)) return;
      const v = pick(k);
      if (v !== undefined) merged.set(k, v);
    };
    for (const k of cur.keys()) add(k);
    for (const k of this.last.keys()) add(k);
    for (const k of this.known.keys()) if (isStateKey(k)) add(k);
    if (merged.size === cur.size) {
      let same = true;
      for (const [k, v] of merged) {
        if (cur.get(k) !== v) {
          same = false;
          break;
        }
      }
      if (same) return prev;
    }
    return unflattenState(merged, prev, this.o.getDefaults(), cur);
  }

  // ===================== Stamping =====================

  private nextTime(): number {
    this.clock = Math.max(this.now(), this.clock + 1);
    return this.clock;
  }

  private stamp(k: string, v: string | undefined): void {
    const prev = this.known.get(k);
    if (v === undefined && !prev) return;
    // A suggestion only stays weak if nobody has written this document for real.
    const weak = v !== undefined && isSeed(v) && (!prev || prev.t <= 1);
    const t = weak ? 1 : this.nextTime();
    this.known.set(k, v === undefined ? { t, d: this.deviceId, x: 1 } : { v, t, d: this.deviceId });
    this.pending.add(k);
  }

  // ===================== Connection =====================

  private url(path: string, params: Record<string, string> = {}): string {
    const q = new URLSearchParams(params);
    if (this.auth) q.set('auth', this.auth);
    const s = q.toString();
    return `${this.base}${path}.json${s ? `?${s}` : ''}`;
  }

  /**
   * Fetch and read a response. After a phone wakes, a request can land on a connection that died while it
   * slept and hang there, so an unanswered one is asked again and the first answer wins. That is safe for
   * writes too: a document carries its own time stamp, so sending it twice changes nothing.
   */
  private request(url: string, init: RequestInit = {}): Promise<Answer> {
    const f = this.o.fetchImpl ?? fetch;
    return new Promise((resolve, reject) => {
      const tries: AbortController[] = [];
      const timers: ReturnType<typeof setTimeout>[] = [];
      let waiting = 0;
      let settled = false;
      const settle = (finish: () => void) => {
        if (settled) return;
        settled = true;
        timers.forEach(clearTimeout);
        tries.forEach((t) => t.abort());
        finish();
      };
      const attempt = async () => {
        const ctl = new AbortController();
        tries.push(ctl);
        waiting++;
        timers.push(setTimeout(() => ctl.abort(), this.time.request));
        try {
          const res = await f(url, { cache: 'no-store', ...init, signal: ctl.signal });
          const text = await res.text();
          const answer: Answer = { ok: res.ok, status: res.status, data: res.ok && text ? (JSON.parse(text) as unknown) : null };
          settle(() => resolve(answer));
        } catch (err) {
          if (--waiting === 0) settle(() => reject(err));
        }
      };
      void attempt();
      for (const ms of this.time.hedge) timers.push(setTimeout(() => void attempt(), ms));
    });
  }

  private connect(): void {
    if (this.stopped) return;
    this.closeStream();
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.retryTimer = null;
    if (!this.online()) {
      this.set({ kind: 'offline' });
      return;
    }
    // While retrying after a failure it stays "offline" until something answers.
    if (this.status.kind !== 'live' && !(this.status.kind === 'offline' && this.failures)) this.set({ kind: 'connecting' });
    if (!this.seeded) {
      void this.join();
      return;
    }
    this.connectedAt = this.now();
    this.lastHeard = this.now();
    this.firstTimer = setTimeout(() => {
      if (!this.streamOk) void this.poll();
    }, this.time.firstMessage);
    const ES = this.o.EventSourceImpl ?? ((globalThis as { EventSource?: unknown }).EventSource as EngineOptions['EventSourceImpl']);
    if (!ES) return; // the ticker polls instead
    let es: StreamLike;
    try {
      es = new ES(this.url('/live'));
    } catch {
      this.retry();
      return;
    }
    this.stream = es;
    const on = (type: string, fn: (e: MessageEvent) => void) =>
      es.addEventListener(type, (e) => {
        if (this.stream !== es || this.stopped) return;
        this.lastHeard = this.now();
        fn(e);
      });
    on('put', (e) => this.onEvent('put', e.data));
    on('patch', (e) => this.onEvent('patch', e.data));
    on('keep-alive', () => this.synced());
    on('cancel', () => {
      this.closeStream();
      this.set({ kind: 'denied' });
    });
    on('auth_revoked', () => {
      this.closeStream();
      this.set({ kind: 'denied' });
    });
    es.onerror = () => {
      if (this.stream !== es || this.stopped) return;
      // Reconnect ourselves: a browser can leave a broken stream "connecting" forever.
      this.closeStream();
      this.failures++;
      void this.poll(); // tells us whether we are offline or locked out, and catches up if we can
      this.retry();
    };
  }

  private closeStream(): void {
    if (this.firstTimer) clearTimeout(this.firstTimer);
    this.firstTimer = null;
    const es = this.stream;
    this.stream = null;
    this.streamOk = false;
    try {
      es?.close();
    } catch {
      // Already closed.
    }
  }

  private retry(): void {
    if (this.stopped || this.retryTimer) return;
    const ms = Math.min(15_000, 500 * 2 ** Math.min(this.failures, 5));
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      this.connect();
    }, ms);
  }

  /** First visit to a room, or first run after an upgrade: read everything once, including the old layout. */
  private async join(): Promise<void> {
    if (this.importing) return;
    this.importing = true;
    let ok = false;
    try {
      const res = await this.request(this.url(''));
      if (this.stopped) return;
      if (res.status === 401 || res.status === 403) {
        this.set({ kind: 'denied' });
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const all = isObj(res.data) ? res.data : {};
      const live = isObj(all.live) ? all.live : {};
      // Finished workouts, plus what earlier versions kept at the top level. The snapshot below then
      // queues whatever `live` does not have yet.
      for (const [k, d] of Object.entries(all)) if (isHistory(k) || OLD_LAYOUT.test(k)) this.applyRemote(k, d);
      this.historyAt = this.now();
      this.applySnapshot(live);
      ok = true;
    } catch {
      this.failures++;
      this.set({ kind: 'offline' });
      this.retry();
    } finally {
      this.importing = false;
    }
    if (ok) this.connect();
  }

  /** Read `live` directly. Used while the stream is not delivering. */
  private async poll(): Promise<void> {
    if (this.polling || this.stopped || !this.seeded) return;
    this.polling = true;
    this.lastPoll = this.now();
    try {
      const res = await this.request(this.url('/live'));
      if (this.stopped || this.streamOk) return;
      if (res.status === 401 || res.status === 403) {
        this.set({ kind: 'denied' });
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      this.applySnapshot(isObj(res.data) ? res.data : {});
      this.failures = 0;
    } catch {
      if (!this.stopped && !this.streamOk) this.set({ kind: 'offline' });
    } finally {
      this.polling = false;
    }
  }

  private tick(): void {
    if (this.stopped || this.hidden()) return;
    const now = this.now();
    if (this.status.kind === 'denied') return;
    if (this.streamOk && now - this.lastHeard > this.time.silence) {
      this.connect();
      return;
    }
    if (!this.stream && !this.retryTimer && !this.importing && this.online() && now - this.connectedAt > this.time.firstMessage) {
      this.connect();
      return;
    }
    if (!this.streamOk && this.stream && now - this.connectedAt > this.patience) {
      // Stuck, most likely on a dead connection. Closing it frees the slot for a new one.
      this.patience = Math.min(60_000, this.patience * 2);
      this.connect();
    }
    if (!this.streamOk && this.seeded && this.online() && now - this.connectedAt > this.time.firstMessage && now - this.lastPoll > this.time.poll) {
      void this.poll();
    }
    if (now - this.lastBeat > this.time.beat) this.beat();
    if (this.wanted.size) void this.fetchHistory();
  }

  // ===================== Incoming =====================

  private onEvent(type: 'put' | 'patch', raw: string): void {
    let msg: { path?: unknown; data?: unknown };
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    const path = typeof msg.path === 'string' ? msg.path : '/';
    if (path === '/') {
      if (type === 'put') {
        this.streamOk = true;
        this.failures = 0;
        this.patience = this.time.restart;
        this.applySnapshot(isObj(msg.data) ? msg.data : {});
        return;
      }
      if (isObj(msg.data)) for (const [k, d] of Object.entries(msg.data)) this.applyRemote(k, d);
    } else {
      const k = path.slice(1);
      if (k.includes('/') || type !== 'put') {
        this.connect(); // someone wrote inside a document; read everything again
        return;
      }
      this.applyRemote(k, msg.data);
    }
    this.synced();
    this.settle();
  }

  private applySnapshot(server: Record<string, unknown>): void {
    for (const [k, d] of Object.entries(server)) this.applyRemote(k, d, true);
    const now = this.now();
    this.listed = new Set(Object.keys(server).filter(isHistory));
    const stale = `lg:${new Date(now - 21 * 86_400_000).toISOString().slice(0, 10)}`;
    for (const [k, mine] of [...this.known]) {
      const theirs = server[k];
      if (k.startsWith('dv:') && k !== `dv:${this.deviceId}`) {
        if (!isDoc(theirs)) this.known.delete(k);
        continue;
      }
      if (k.startsWith('lg:') && k < stale && !this.last.has(k)) {
        // Leftovers of a workout that was closed weeks ago.
        this.known.delete(k);
        this.pending.delete(k);
        if (theirs !== undefined) this.drop.add(k);
        continue;
      }
      if (!this.seeded && mine.t === 0) {
        if (!isDoc(theirs)) {
          this.known.set(k, { ...mine, t: isSeed(mine.v ?? '') ? 1 : this.nextTime() });
          this.pending.add(k);
        }
        continue;
      }
      if (mine.x && now - mine.t > this.time.tombstone) {
        this.known.delete(k);
        this.pending.delete(k);
        if (theirs !== undefined) this.drop.add(k);
        continue;
      }
      if (!isDoc(theirs) && mine.t > 0) this.pending.add(k); // the server is missing ours
    }
    this.seeded = true;
    if (now - this.historyAt > this.time.historyCheck) this.wanted.add('*');
    this.synced(true);
    this.beat();
    this.settle();
    if (this.pending.size || this.drop.size) this.schedulePush(0);
  }

  private applyRemote(k: string, incoming: unknown, snapshot = false): void {
    const mine = this.known.get(k);
    if (!isDoc(incoming)) {
      if (incoming !== null && incoming !== undefined) return; // not ours to read
      if (!mine) return;
      if (mine.x || k.startsWith('dv:')) {
        this.known.delete(k);
        this.pending.delete(k);
      } else if (mine.t > 0) this.pending.add(k); // someone wiped it; put it back
      return;
    }
    if (isHistory(k) && incoming.r) this.listed.add(k);
    if (incoming.t > this.clock) this.clock = incoming.t;
    const cmp = compare(incoming, mine);
    if (cmp > 0) {
      if (incoming.r) {
        this.wanted.add(k); // the workout itself is fetched separately
        return;
      }
      const before = valueOf(mine);
      this.known.set(k, incoming.x ? { t: incoming.t, d: incoming.d, x: 1 } : { v: incoming.v, t: incoming.t, d: incoming.d });
      this.pending.delete(k);
      this.wanted.delete(k);
      if (isStateKey(k) && before !== valueOf(incoming)) this.dirty = true;
    } else if (cmp < 0 && (snapshot || incoming.d !== this.deviceId)) {
      this.pending.add(k); // the server has an older version than we do
    }
  }

  /** Get finished workouts we only have pointers to. '*' means check the whole list. */
  private async fetchHistory(): Promise<void> {
    if (this.fetchingHistory || !this.wanted.size || this.stopped) return;
    this.fetchingHistory = true;
    const want = [...this.wanted];
    try {
      if (want.includes('*') || want.length > 4) {
        const res = await this.request(this.url('', { orderBy: '"$key"', startAt: '"h:"', endAt: '"h:~"' }));
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        if (this.stopped) return;
        if (isObj(res.data)) {
          for (const [k, d] of Object.entries(res.data)) {
            this.applyRemote(k, d);
            if (!this.listed.has(k) && this.known.has(k)) this.pending.add(k); // written by an older version: list it
          }
        }
        want.forEach((k) => this.wanted.delete(k));
        this.historyAt = this.now();
      } else {
        for (const k of want) {
          const res = await this.request(this.url(`/${encodeURIComponent(k)}`));
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          if (this.stopped) return;
          this.wanted.delete(k);
          this.applyRemote(k, res.data);
        }
      }
    } catch {
      // The ticker tries again.
    } finally {
      this.fetchingHistory = false;
    }
    this.settle();
  }

  /** After a batch of incoming documents: tell the app, save, send anything the batch asked for. */
  private settle(): void {
    if (this.wanted.size) void this.fetchHistory();
    if (this.pending.size || this.drop.size) this.schedulePush();
    this.schedulePersist();
    this.report();
    if (!this.dirty || this.notifyTimer || this.stopped) return;
    this.notifyTimer = setTimeout(() => {
      this.notifyTimer = null;
      if (!this.dirty || this.stopped) return;
      this.dirty = false;
      this.o.onRemoteChange();
    }, 16);
  }

  // ===================== Outgoing =====================

  private schedulePush(delay = this.time.push): void {
    if (this.stopped) return;
    if (this.pushTimer) {
      if (delay > 0) return;
      clearTimeout(this.pushTimer);
    }
    this.pushTimer = setTimeout(() => {
      this.pushTimer = null;
      void this.flush();
    }, delay);
  }

  /** `last` is set when the phone is about to sleep: send now, even if another request is under way. */
  private async flush(last = false): Promise<void> {
    if (this.stopped || (this.inFlight && !last) || !this.seeded) return;
    if (!this.pending.size && !this.drop.size) return;
    if (!this.online()) {
      this.set({ kind: 'offline' });
      return;
    }
    const live: Record<string, Doc | null> = {};
    const root: Record<string, Doc | null> = {};
    const sent: string[] = [];
    let history = 0;
    for (const k of this.pending) {
      if (sent.length >= MAX_KEYS || history >= 25) break;
      const doc = this.known.get(k);
      this.pending.delete(k);
      if (!doc) continue;
      sent.push(k);
      this.sending.add(k);
      if (isHistory(k)) {
        history++;
        this.listed.add(k);
        root[k] = doc;
        root[`live/${k}`] = doc.x ? doc : { t: doc.t, d: doc.d, r: 1 };
      } else live[k] = doc;
    }
    const dropped = [...this.drop].slice(0, MAX_KEYS);
    for (const k of dropped) {
      this.drop.delete(k);
      if (isHistory(k)) {
        root[k] = null;
        root[`live/${k}`] = null;
      } else live[k] = null;
    }
    this.inFlight++;
    let ok = false;
    try {
      const jobs: Promise<void>[] = [];
      if (Object.keys(live).length) jobs.push(this.send('/live', live));
      if (Object.keys(root).length) jobs.push(this.send('', root));
      await Promise.all(jobs);
      ok = true;
      this.failures = 0;
    } catch (e) {
      for (const k of sent) if (this.known.has(k)) this.pending.add(k);
      for (const k of dropped) if (!this.known.has(k)) this.drop.add(k);
      this.failures++;
      if (!this.stopped) {
        if (e instanceof Denied) this.set({ kind: 'denied' });
        else if (!this.streamOk) this.set({ kind: 'offline' });
      }
    } finally {
      this.inFlight--;
    }
    sent.forEach((k) => this.sending.delete(k));
    if (this.stopped) return;
    if (ok) this.synced();
    this.report();
    this.schedulePersist();
    if (this.pending.size || this.drop.size) {
      this.schedulePush(ok ? 0 : Math.min(15_000, 500 * 2 ** Math.min(this.failures, 5)));
    }
  }

  private async send(path: string, body: Record<string, Doc | null>): Promise<void> {
    const text = JSON.stringify(body);
    // A plain POST needs no CORS preflight, and keep-alive lets it finish after the phone locks.
    const res = await this.request(this.url(path, { print: 'silent', 'x-http-method-override': 'PATCH' }), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: text,
      keepalive: text.length < KEEPALIVE_BYTES,
    });
    if (res.status === 401 || res.status === 403) throw new Denied();
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  }

  // ===================== Presence =====================

  /** Tell the other phone we are here. */
  private beat(away = false): void {
    if (this.stopped || !this.seeded) return;
    const now = this.now();
    this.lastBeat = now;
    const v = JSON.stringify({ who: this.who, seen: now, away, build: this.o.build ?? '' });
    const k = `dv:${this.deviceId}`;
    this.known.set(k, { v, t: this.nextTime(), d: this.deviceId });
    this.pending.add(k);
    if (!away) this.schedulePush();
    for (const [key, d] of this.known) {
      if (key.startsWith('dv:') && now - d.t > 60 * 86_400_000) {
        this.known.delete(key);
        this.drop.add(key);
      }
    }
  }

  private peers(): Peer[] {
    const out: Peer[] = [];
    for (const [k, d] of this.known) {
      if (!k.startsWith('dv:') || k === `dv:${this.deviceId}` || !d.v) continue;
      try {
        const p = JSON.parse(d.v) as { who: ProfileId; seen: number; away?: boolean; build?: string };
        out.push({ id: k.slice(3), who: p.who, seen: p.seen, away: Boolean(p.away), build: p.build ?? '' });
      } catch {
        // Skip a record we cannot read.
      }
    }
    return out.sort((a, b) => b.seen - a.seen);
  }

  // ===================== Status =====================

  private synced(snapshot = false): void {
    const at = this.now();
    if (this.status.kind !== 'live' || snapshot) this.set({ kind: 'live', syncedAt: at });
    else this.status = { ...this.status, syncedAt: at };
  }

  private set(s: Partial<SyncStatus>): void {
    this.status = { ...this.status, message: undefined, ...s, pending: this.count(), peers: this.peers() };
    this.o.onStatus?.(this.status);
  }

  /** Presence and suggestions are not changes a person is waiting on. */
  private count(): number {
    let n = 0;
    for (const k of new Set([...this.pending, ...this.sending])) if (isStateKey(k) && (this.known.get(k)?.t ?? 0) > 1) n++;
    return n;
  }

  private report(): void {
    const peers = this.peers();
    const pending = this.count();
    const same =
      pending === this.status.pending &&
      peers.length === this.status.peers.length &&
      peers.every((p, i) => {
        const q = this.status.peers[i];
        return p.id === q.id && p.seen === q.seen && p.away === q.away && p.who === q.who && p.build === q.build;
      });
    if (same) return;
    this.status = { ...this.status, pending, peers };
    this.o.onStatus?.(this.status);
  }

  // ===================== Browser events =====================

  private online(): boolean {
    return typeof navigator === 'undefined' || navigator.onLine !== false;
  }

  private hidden(): boolean {
    return typeof document !== 'undefined' && document.visibilityState === 'hidden';
  }

  /** The phone is awake again. A stream that slept with it usually looks open but is dead, so always start fresh. */
  private wake(): void {
    if (this.stopped) return;
    const slept = this.hiddenAt ? this.now() - this.hiddenAt : 0;
    this.hiddenAt = 0;
    if (this.stream?.readyState === OPEN && this.streamOk && slept < 1_000 && this.now() - this.lastHeard < 5_000) {
      this.beat();
      return;
    }
    this.failures = 0;
    this.patience = this.time.restart;
    if (slept > 5_000) this.set({ kind: 'connecting' });
    this.connect();
    if (this.seeded) this.beat();
  }

  /** The phone is about to sleep: get everything out now. */
  private sleep(): void {
    if (this.stopped || this.hiddenAt) return;
    this.hiddenAt = this.now();
    this.beat(true);
    void this.flush(true);
    this.persist();
  }

  private attach(): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const onVisible = () => (document.visibilityState === 'visible' ? this.wake() : this.sleep());
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) this.wake();
    };
    const onHide = () => this.sleep();
    const onOnline = () => this.refresh();
    const onOffline = () => this.set({ kind: 'offline' });
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('pageshow', onShow);
    window.addEventListener('pagehide', onHide);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    this.detach = () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('pageshow', onShow);
      window.removeEventListener('pagehide', onHide);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }

  // ===================== Saving =====================

  private loadDeviceId(): string {
    const make = () => {
      const bytes = new Uint8Array(9);
      globalThis.crypto.getRandomValues(bytes);
      return `dev-${Array.from(bytes, (b) => (b % 36).toString(36)).join('')}`;
    };
    try {
      const existing = this.storage?.getItem(DEVICE_KEY);
      if (existing) return existing;
      const id = make();
      this.storage?.setItem(DEVICE_KEY, id);
      return id;
    } catch {
      return make();
    }
  }

  private load(): Persisted | null {
    try {
      const raw = this.storage?.getItem(ENGINE_KEY);
      if (!raw) return null;
      const p = JSON.parse(raw) as Persisted;
      return p.version === 2 && p.roomId === this.roomId && isObj(p.known) ? p : null;
    } catch {
      return null;
    }
  }

  private schedulePersist(): void {
    if (this.persistTimer || this.stopped) return;
    this.persistTimer = setTimeout(() => {
      this.persistTimer = null;
      this.persist();
    }, 400);
  }

  private persist(): void {
    if (!this.storage) return;
    const lastHash: Record<string, string> = {};
    for (const [k, v] of this.last) lastHash[k] = hashStr(v);
    const known: Record<string, Doc> = {};
    for (const [k, d] of this.known) {
      if (k.startsWith('dv:')) continue;
      known[k] = isHistory(k) && !d.x && this.last.get(k) === d.v ? { t: d.t, d: d.d } : d;
    }
    const data: Persisted = { version: 2, roomId: this.roomId, clock: this.clock, seeded: this.seeded, historyAt: this.historyAt, known, lastHash };
    try {
      this.storage.setItem(ENGINE_KEY, JSON.stringify(data));
    } catch {
      // Storage is full. Sync keeps working from memory, and a restart rejoins the room.
    }
  }
}

class Denied extends Error {}

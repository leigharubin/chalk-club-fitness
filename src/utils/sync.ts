/**
 * Live sync between phones via Firebase Realtime Database (REST + Server-Sent Events).
 * No SDK: writes are `PATCH <db>/gymclub/<room>/docs.json`, reads are an EventSource
 * stream on the same URL.
 *
 * Data model
 * ----------
 * The synced part of AppState is flattened into many small "docs", each keyed by a
 * path-like key (e.g. `p:kini:f:goalSummary`, `h:<workoutId>`,
 * `s:<sessionId>:x:<instanceId>:set:leighton:<setId>`). Each doc on the server is
 *   { v: <stable JSON string>, t: <hybrid clock ms>, d: <deviceId> }   (live)
 *   { t, d, x: 1 }                                                       (tombstone)
 * and is merged per key with last-writer-wins on (t, d). Because keys are granular
 * (per profile field, per history entry, per logged set...), two phones editing at
 * the same time only conflict when they touch the very same field.
 *
 * Device-local fields (activeProfile, theme, schemaVersion) are never flattened, so
 * they never sync. hasSampleData is derived from history.
 *
 * This file must only use `import type` so the node test harness can load it directly.
 */
import type { ActiveSession, AppState } from '../types';

// ===================== Config & status =====================

export interface SyncConfig {
  enabled: boolean;
  dbUrl: string; // e.g. https://my-project-default-rtdb.firebaseio.com
  room: string; // shared room code, same on both phones
  auth: string; // optional ?auth= token (database secret / ID token)
}

export type SyncStatusKind = 'off' | 'connecting' | 'connected' | 'offline' | 'error';

export interface SyncStatus {
  kind: SyncStatusKind;
  message?: string;
  pending: number; // local changes not yet confirmed by the server
  lastSyncedAt?: number;
}

export const SYNC_OFF_STATUS: SyncStatus = { kind: 'off', pending: 0 };

const CONFIG_KEY = 'gym_club_sync_config_v1';
const DEVICE_KEY = 'gym_club_sync_device_v1';
const ENGINE_KEY = 'gym_club_sync_engine_v1';
const ROOT = 'gymclub';

export const DEFAULT_SYNC_CONFIG: SyncConfig = { enabled: false, dbUrl: '', room: '', auth: '' };

export const ROOM_CODE_PATTERN = /^[A-Za-z0-9_-]{6,64}$/;

export function normalizeDbUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, '').replace(/\.json$/, '');
}

export function validateSyncConfig(cfg: SyncConfig): string | null {
  const url = normalizeDbUrl(cfg.dbUrl);
  if (!url) return 'Enter your Firebase Realtime Database URL.';
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return 'Database URL is not a valid URL.';
  }
  const isLocal = parsed.hostname === 'localhost' || /^(127\.|10\.|192\.168\.)/.test(parsed.hostname);
  if (parsed.protocol !== 'https:' && !(isLocal && parsed.protocol === 'http:')) {
    return 'Database URL must start with https://';
  }
  if (!ROOM_CODE_PATTERN.test(cfg.room.trim())) {
    return 'Room code must be 6-64 letters, numbers, - or _.';
  }
  return null;
}

export function isSyncConfigUsable(cfg: SyncConfig): boolean {
  return cfg.enabled && validateSyncConfig(cfg) === null;
}

export function generateRoomCode(length = 20): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
}

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function defaultStorage(): KeyValueStorage | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function loadSyncConfig(storage: KeyValueStorage | null = defaultStorage()): SyncConfig {
  try {
    const raw = storage?.getItem(CONFIG_KEY);
    if (!raw) return { ...DEFAULT_SYNC_CONFIG };
    const parsed = JSON.parse(raw) as Partial<SyncConfig>;
    return {
      enabled: Boolean(parsed.enabled),
      dbUrl: typeof parsed.dbUrl === 'string' ? parsed.dbUrl : '',
      room: typeof parsed.room === 'string' ? parsed.room : '',
      auth: typeof parsed.auth === 'string' ? parsed.auth : '',
    };
  } catch {
    return { ...DEFAULT_SYNC_CONFIG };
  }
}

export function saveSyncConfig(cfg: SyncConfig, storage: KeyValueStorage | null = defaultStorage()): void {
  try {
    storage?.setItem(CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

/**
 * Forget this phone's sync bookkeeping, so the next time sync is turned on it joins the
 * room fresh (room data wins, local-only history is merged in) instead of pushing local
 * edits made while sync was off. Used after a reset/restore performed with sync off.
 */
export function forgetSyncRoomState(storage: KeyValueStorage | null = defaultStorage()): void {
  try {
    storage?.removeItem(ENGINE_KEY);
  } catch {
    // ignore
  }
}

// ===================== Helpers =====================

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** JSON.stringify with sorted object keys, so equal values always give equal strings. */
export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    const s = JSON.stringify(value);
    return s === undefined ? 'null' : s;
  }
  if (Array.isArray(value)) {
    return (
      '[' +
      value
        .map((v) => (v === undefined || typeof v === 'function' ? 'null' : stableStringify(v)))
        .join(',') +
      ']'
    );
  }
  const obj = value as Record<string, unknown>;
  const parts: string[] = [];
  for (const k of Object.keys(obj).sort()) {
    const v = obj[k];
    if (v === undefined || typeof v === 'function') continue;
    parts.push(JSON.stringify(k) + ':' + stableStringify(v));
  }
  return '{' + parts.join(',') + '}';
}

// History entries are large and immutable by convention; cache their serialization.
const historyStrCache = new WeakMap<object, string>();
function cachedStr(obj: object): string {
  let s = historyStrCache.get(obj);
  if (s === undefined) {
    s = stableStringify(obj);
    historyStrCache.set(obj, s);
  }
  return s;
}

/** Encode one key segment so it is Firebase-key safe (no . $ # [ ] /) and never contains ':'. */
function seg(s: string | number): string {
  return encodeURIComponent(String(s)).replace(/\./g, '%2E');
}
function docKey(...parts: (string | number)[]): string {
  return parts.map(seg).join(':');
}
function parseKey(k: string): string[] {
  return k.split(':').map((p) => {
    try {
      return decodeURIComponent(p);
    } catch {
      return p;
    }
  });
}

function hashStr(s: string): string {
  // FNV-1a 32-bit
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36) + s.length.toString(36);
}

function parseJson(s: string | undefined): unknown {
  if (s === undefined) return undefined;
  try {
    return JSON.parse(s);
  } catch {
    return undefined;
  }
}

// ===================== Flatten / unflatten =====================

/** Never synced: per-device preferences. */
export const LOCAL_ONLY_KEYS: ReadonlySet<string> = new Set(['schemaVersion', 'activeProfile', 'theme']);
/** Not synced because they are recomputed from synced data. */
const DERIVED_KEYS: ReadonlySet<string> = new Set(['hasSampleData']);
const SESSION_BOOL_ARRAYS: ReadonlySet<string> = new Set(['warmupDone', 'cooldownDone']);

function isPerProfileField(field: string, value: unknown): boolean {
  return isPlainObject(value) && (field.endsWith('ByProfile') || field === 'coachNote');
}

export type DocValues = Map<string, string>;

function flattenSession(s: ActiveSession, out: DocValues): void {
  const sid = s.id;
  for (const [field, value] of Object.entries(s)) {
    if (value === undefined) continue;
    if (field === 'exercises' && Array.isArray(value)) {
      const exercises = value as ActiveSession['exercises'];
      out.set(docKey('s', sid, 'order'), stableStringify(exercises.map((e) => e.instanceId)));
      for (const ex of exercises) {
        const iid = ex.instanceId;
        for (const [ef, ev] of Object.entries(ex)) {
          if (ev === undefined) continue;
          if (ef === 'setsByProfile' && isPlainObject(ev)) {
            for (const [pid, sets] of Object.entries(ev)) {
              if (!Array.isArray(sets)) continue;
              const seen = new Set<string>();
              sets.forEach((set, i) => {
                let id = String(set?.id ?? `idx${i}`);
                if (seen.has(id)) id = `${id}~${i}`;
                seen.add(id);
                out.set(docKey('s', sid, 'x', iid, 'set', pid, id), stableStringify({ ...set, _i: i }));
              });
            }
          } else if (isPerProfileField(ef, ev)) {
            for (const [pid, pv] of Object.entries(ev as Record<string, unknown>)) {
              if (pv === undefined) continue;
              out.set(docKey('s', sid, 'x', iid, 'pf', ef, pid), stableStringify(pv));
            }
          } else {
            out.set(docKey('s', sid, 'x', iid, 'f', ef), stableStringify(ev));
          }
        }
      }
    } else if (SESSION_BOOL_ARRAYS.has(field) && Array.isArray(value)) {
      value.forEach((b, i) => out.set(docKey('s', sid, 'a', field, i), stableStringify(b)));
    } else {
      out.set(docKey('s', sid, 'f', field), stableStringify(value));
    }
  }
}

/** Flatten the synced part of the app state into granular docs (key -> stable JSON). */
export function flattenState(state: AppState): DocValues {
  const out: DocValues = new Map();
  for (const [topKey, value] of Object.entries(state)) {
    if (LOCAL_ONLY_KEYS.has(topKey) || DERIVED_KEYS.has(topKey) || value === undefined) continue;
    switch (topKey) {
      case 'profiles':
        for (const [pid, prof] of Object.entries((value as AppState['profiles']) || {})) {
          for (const [field, fv] of Object.entries(prof || {})) {
            if (fv === undefined) continue;
            if (isPlainObject(fv)) {
              for (const [sub, sv] of Object.entries(fv)) {
                if (sv === undefined) continue;
                out.set(docKey('p', pid, 'm', field, sub), stableStringify(sv));
              }
            } else {
              out.set(docKey('p', pid, 'f', field), stableStringify(fv));
            }
          }
        }
        break;
      case 'disabledEquipmentIds':
        for (const id of (value as string[]) || []) out.set(docKey('eq', id), 'true');
        break;
      case 'customExercises':
        for (const [id, ex] of Object.entries((value as AppState['customExercises']) || {})) {
          if (ex) out.set(docKey('cx', id), stableStringify(ex));
        }
        break;
      case 'exerciseOverrides':
        for (const [k, v] of Object.entries((value as AppState['exerciseOverrides']) || {})) {
          if (v !== undefined) out.set(docKey('ov', k), stableStringify(v));
        }
        break;
      case 'history':
        for (const w of (value as AppState['history']) || []) {
          if (w && w.id) out.set(docKey('h', w.id), cachedStr(w));
        }
        break;
      case 'activeSession':
        if (value) flattenSession(value as ActiveSession, out);
        break;
      default:
        out.set(docKey('g', topKey), stableStringify(value));
    }
  }
  return out;
}

function sessionPrefix(sid: string): string {
  return docKey('s', sid) + ':';
}

function unflattenSession(merged: DocValues, sid: string, profileIds: string[]): ActiveSession | null {
  const prefix = sessionPrefix(sid);
  const sess: Record<string, unknown> = { warmupDone: [], cooldownDone: [] };
  let order: string[] = [];
  const exs = new Map<string, Record<string, unknown>>();
  const setLists = new Map<string, Map<string, Array<Record<string, unknown>>>>();
  const getEx = (iid: string) => {
    let ex = exs.get(iid);
    if (!ex) {
      const sets: Record<string, unknown[]> = {};
      for (const pid of profileIds) sets[pid] = [];
      ex = { setsByProfile: sets, ratingByProfile: {}, notesByProfile: {} };
      exs.set(iid, ex);
    }
    return ex;
  };

  for (const [k, raw] of merged) {
    if (!k.startsWith(prefix)) continue;
    const parts = parseKey(k);
    const val = parseJson(raw);
    const kind = parts[2];
    if (kind === 'f') {
      sess[parts[3]] = val;
    } else if (kind === 'a') {
      const arr = (sess[parts[3]] as unknown[]) || [];
      arr[Number(parts[4])] = val;
      sess[parts[3]] = arr;
    } else if (kind === 'order') {
      if (Array.isArray(val)) order = val.map(String);
    } else if (kind === 'x') {
      const iid = parts[3];
      const ex = getEx(iid);
      const sub = parts[4];
      if (sub === 'f') {
        ex[parts[5]] = val;
      } else if (sub === 'pf') {
        const obj = (isPlainObject(ex[parts[5]]) ? ex[parts[5]] : {}) as Record<string, unknown>;
        obj[parts[6]] = val;
        ex[parts[5]] = obj;
      } else if (sub === 'set' && isPlainObject(val)) {
        let byPid = setLists.get(iid);
        if (!byPid) {
          byPid = new Map();
          setLists.set(iid, byPid);
        }
        const list = byPid.get(parts[5]) || [];
        list.push({ ...val, __key: parts[6] });
        byPid.set(parts[5], list);
      }
    }
  }
  if (typeof sess.id !== 'string') return null;

  for (const [iid, byPid] of setLists) {
    const ex = getEx(iid);
    const setsByProfile = ex.setsByProfile as Record<string, unknown[]>;
    for (const [pid, list] of byPid) {
      list.sort((a, b) => {
        const ia = Number(a._i) || 0;
        const ib = Number(b._i) || 0;
        if (ia !== ib) return ia - ib;
        return String(a.__key) < String(b.__key) ? -1 : 1;
      });
      setsByProfile[pid] = list.map((s) => {
        const { _i, __key, ...rest } = s;
        return rest;
      });
    }
  }

  for (const f of SESSION_BOOL_ARRAYS) {
    const arr = sess[f];
    if (Array.isArray(arr)) sess[f] = Array.from(arr, (b) => Boolean(b));
  }

  const live = (iid: string) => typeof exs.get(iid)?.instanceId === 'string';
  const used = new Set<string>();
  const exercises: unknown[] = [];
  for (const iid of order) {
    if (live(iid) && !used.has(iid)) {
      used.add(iid);
      exercises.push(exs.get(iid));
    }
  }
  // Exercises added concurrently on another phone may be missing from the LWW order list.
  for (const iid of [...exs.keys()].sort()) {
    if (live(iid) && !used.has(iid)) exercises.push(exs.get(iid));
  }
  sess.exercises = exercises;
  return sess as unknown as ActiveSession;
}

/** Rebuild the app state from merged docs, keeping device-local fields from `prev`. */
export function unflattenState(
  merged: DocValues,
  prev: AppState,
  defaults: AppState,
  sid: string | null,
  prevDocs?: DocValues
): AppState {
  const next: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(defaults)) {
    if (k === 'activeSession') continue;
    next[k] = v;
  }
  for (const k of LOCAL_ONLY_KEYS) next[k] = (prev as unknown as Record<string, unknown>)[k];

  const profileIds = new Set(Object.keys(defaults.profiles));
  const profileFields = new Map<string, Record<string, unknown>>();
  const getProfile = (pid: string) => {
    let p = profileFields.get(pid);
    if (!p) {
      p = {};
      const base = (defaults.profiles as Record<string, unknown>)[pid];
      if (isPlainObject(base)) {
        for (const [f, dv] of Object.entries(base)) p[f] = isPlainObject(dv) ? {} : dv;
      }
      profileFields.set(pid, p);
    }
    return p;
  };
  for (const pid of profileIds) getProfile(pid);

  const prevHistoryById = new Map(prev.history.map((w) => [w.id, w]));
  const prevCustom = prev.customExercises || {};
  const history: AppState['history'] = [];
  const customExercises: AppState['customExercises'] = {};
  const exerciseOverrides: AppState['exerciseOverrides'] = {};
  const equipment = new Set<string>();

  for (const [k, raw] of merged) {
    const kind = k.slice(0, k.indexOf(':'));
    if (kind === 's') continue;
    const parts = parseKey(k);
    switch (kind) {
      case 'p': {
        const prof = getProfile(parts[1]);
        if (parts[2] === 'f') {
          prof[parts[3]] = parseJson(raw);
        } else if (parts[2] === 'm') {
          const obj = (isPlainObject(prof[parts[3]]) ? prof[parts[3]] : {}) as Record<string, unknown>;
          obj[parts[4]] = parseJson(raw);
          prof[parts[3]] = obj;
        }
        break;
      }
      case 'eq':
        equipment.add(parts[1]);
        break;
      case 'cx': {
        const id = parts[1];
        const prevEx = prevCustom[id];
        if (prevEx && prevDocs?.get(k) === raw) customExercises[id] = prevEx;
        else {
          const ex = parseJson(raw);
          if (isPlainObject(ex)) customExercises[id] = ex as unknown as AppState['customExercises'][string];
        }
        break;
      }
      case 'ov': {
        const v = parseJson(raw);
        if (typeof v === 'string') exerciseOverrides[parts[1]] = v;
        break;
      }
      case 'h': {
        const prevW = prevHistoryById.get(parts[1]);
        if (prevW && prevDocs?.get(k) === raw) history.push(prevW);
        else {
          const w = parseJson(raw);
          if (isPlainObject(w)) {
            historyStrCache.set(w, raw);
            history.push(w as unknown as AppState['history'][number]);
          }
        }
        break;
      }
      case 'g':
        next[parts[1]] = parseJson(raw);
        break;
      default:
        break;
    }
  }

  const profiles: Record<string, unknown> = {};
  for (const [pid, p] of profileFields) profiles[pid] = p;
  next.profiles = profiles;

  const prevEq = prev.disabledEquipmentIds || [];
  next.disabledEquipmentIds = [
    ...prevEq.filter((id) => equipment.has(id)),
    ...[...equipment].filter((id) => !prevEq.includes(id)).sort(),
  ];
  next.customExercises = customExercises;
  next.exerciseOverrides = exerciseOverrides;
  history.sort((a, b) => {
    const ta = new Date(a.date).getTime() || 0;
    const tb = new Date(b.date).getTime() || 0;
    if (ta !== tb) return tb - ta;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
  next.history = history;
  next.hasSampleData = history.some((w) => w.isSample);
  next.activeSession = sid ? unflattenSession(merged, sid, [...profileIds]) : null;
  return next as unknown as AppState;
}

// ===================== Engine =====================

interface Doc {
  v?: string;
  t: number;
  d: string;
  x?: 1;
}

function isDoc(v: unknown): v is Doc {
  if (!isPlainObject(v)) return false;
  if (typeof v.t !== 'number' || typeof v.d !== 'string') return false;
  return v.x === 1 || typeof v.v === 'string';
}

/** >0 if a wins over b. */
function compareDocs(a: Doc, b: Doc | undefined): number {
  if (!b) return 1;
  if (a.t !== b.t) return a.t - b.t;
  if (a.d !== b.d) return a.d > b.d ? 1 : -1;
  return 0;
}

const docVal = (d: Doc | undefined): string | undefined => (d && !d.x ? d.v : undefined);

interface PersistedEngine {
  version: 1;
  roomId: string;
  clock: number;
  seeded: boolean;
  lastSid: string | null;
  known: Record<string, Doc>;
  lastHash: Record<string, string>;
}

type EventSourceLike = {
  readyState: number;
  close(): void;
  addEventListener(type: string, listener: (e: MessageEvent) => void): void;
  onerror: ((e: Event) => void) | null;
};

export interface SyncEngineOptions {
  config: SyncConfig;
  getDefaults: () => AppState;
  /** Called (batched) when remote docs changed; caller should `setState(prev => engine.rebuild(prev))`. */
  onRemoteChange: () => void;
  onStatus?: (s: SyncStatus) => void;
  storage?: KeyValueStorage | null;
  fetchImpl?: typeof fetch;
  EventSourceImpl?: new (url: string) => EventSourceLike;
  now?: () => number;
  deviceId?: string;
  /** Remote sessions older than this are not auto-joined. */
  sessionJoinWindowMs?: number;
  tombstoneTtlMs?: number;
  pushDebounceMs?: number;
}

const ES_OPEN = 1;
const ES_CLOSED = 2;
const MAX_KEYS_PER_PATCH = 400;
const WATCHDOG_MS = 75_000;

export class SyncEngine {
  readonly deviceId: string;
  private readonly opts: SyncEngineOptions;
  private readonly storage: KeyValueStorage | null;
  private readonly baseUrl: string;
  private readonly authQuery: string;
  private readonly roomId: string;
  private readonly now: () => number;

  private known = new Map<string, Doc>();
  private lastDocs: DocValues = new Map();
  private lastSid: string | null = null;
  private pending = new Set<string>();
  private gcKeys = new Set<string>();
  private clock = 0;
  private seeded = false;

  private es: EventSourceLike | null = null;
  private haveSnapshot = false;
  private stopped = true;
  private inFlight = false;
  private failures = 0;
  private status: SyncStatus = { kind: 'connecting', pending: 0 };
  private lastEventAt = 0;
  private remoteDirty = false;
  private notifyQueued = false;
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private pushTimer: ReturnType<typeof setTimeout> | null = null;
  private persistTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private watchdog: ReturnType<typeof setInterval> | null = null;
  private detachWindow: (() => void) | null = null;

  constructor(opts: SyncEngineOptions) {
    this.opts = opts;
    this.storage = opts.storage === undefined ? defaultStorage() : opts.storage;
    this.now = opts.now || (() => Date.now());
    const url = normalizeDbUrl(opts.config.dbUrl);
    const room = opts.config.room.trim();
    this.baseUrl = `${url}/${ROOT}/${encodeURIComponent(room)}/docs.json`;
    this.authQuery = opts.config.auth.trim() ? `auth=${encodeURIComponent(opts.config.auth.trim())}` : '';
    this.roomId = hashStr(`${url}|${room}`);
    this.deviceId = opts.deviceId || this.loadDeviceId();
  }

  // ---------- public API ----------

  /** Begin syncing; `state` is the current local app state. */
  start(state: AppState): void {
    this.stopped = false;
    const cur = flattenState(state);
    const persisted = this.loadPersisted();
    if (persisted) {
      this.clock = persisted.clock;
      this.seeded = persisted.seeded;
      for (const [k, d] of Object.entries(persisted.known)) if (isDoc(d)) this.known.set(k, d);
      // Changes made locally while sync was off (or before the last save) -> stamp them now.
      const lastHash = persisted.lastHash || {};
      const keys = new Set([...cur.keys(), ...Object.keys(lastHash)]);
      for (const k of keys) {
        const c = cur.get(k);
        const changed = c === undefined ? k in lastHash : hashStr(c) !== lastHash[k];
        if (changed && c !== docVal(this.known.get(k))) this.stamp(k, c);
      }
    } else {
      // First time in this room: local docs are "weak" (t=0) so the room's data wins on
      // conflicts, while anything the room doesn't have yet (e.g. history) gets merged in.
      this.known.clear();
      this.seeded = false;
      for (const [k, v] of cur) this.known.set(k, { v, t: 0, d: this.deviceId });
    }
    this.lastDocs = cur;
    this.lastSid = state.activeSession?.id ?? null;
    this.persistNow();
    this.attachWindow();
    this.watchdog = setInterval(() => this.checkWatchdog(), 20_000);
    this.connect();
  }

  stop(): void {
    if (this.stopped) return;
    this.stopped = true;
    this.closeEs();
    for (const t of this.timers) clearTimeout(t);
    this.timers.clear();
    if (this.pushTimer) clearTimeout(this.pushTimer);
    if (this.persistTimer) clearTimeout(this.persistTimer);
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.watchdog) clearInterval(this.watchdog);
    this.pushTimer = this.persistTimer = this.reconnectTimer = null;
    this.watchdog = null;
    this.detachWindow?.();
    this.detachWindow = null;
    this.persistNow();
  }

  /** Force a fresh connection + full resync (e.g. "Sync now" button). */
  reconnect(): void {
    if (this.stopped) return;
    this.failures = 0;
    this.connect();
    this.flush();
  }

  getStatus(): SyncStatus {
    return this.status;
  }

  /** Feed every committed local state here (React effect on [state]). */
  ingestLocal(state: AppState): void {
    if (this.stopped) return;
    const cur = flattenState(state);
    const last = this.lastDocs;
    let changed = false;
    for (const [k, c] of cur) {
      if (c !== last.get(k) && c !== docVal(this.known.get(k))) {
        this.stamp(k, c);
        changed = true;
      }
    }
    for (const k of last.keys()) {
      if (!cur.has(k) && docVal(this.known.get(k)) !== undefined) {
        this.stamp(k, undefined);
        changed = true;
      }
    }
    this.lastDocs = cur;
    this.lastSid = state.activeSession?.id ?? null;
    if (changed) {
      this.schedulePush();
      this.emitStatus();
    }
    this.schedulePersist();
  }

  /**
   * Pure: returns `prev` merged with everything known from the server. Local edits that
   * haven't gone through ingestLocal yet are preserved. Returns `prev` itself if nothing changed.
   */
  rebuild(prev: AppState): AppState {
    if (this.stopped && this.known.size === 0) return prev;
    const cur = flattenState(prev);
    const last = this.lastDocs;
    const known = this.known;
    const pick = (k: string): string | undefined => {
      const c = cur.get(k);
      if (c !== last.get(k)) return c; // un-ingested local edit wins
      return docVal(known.get(k));
    };

    const prevSid = prev.activeSession?.id ?? null;
    let sid: string | null = null;
    if (prevSid && pick(docKey('s', prevSid, 'f', 'id')) !== undefined) sid = prevSid;
    if (!sid) {
      const exclude = new Set<string>();
      if (prevSid) exclude.add(prevSid);
      if (this.lastSid) exclude.add(this.lastSid);
      sid = this.findJoinableSession(prev.activeProfile, exclude);
    }
    const sPrefix = sid ? sessionPrefix(sid) : null;
    const inScope = (k: string) => !k.startsWith('s:') || (sPrefix !== null && k.startsWith(sPrefix));

    const merged: DocValues = new Map();
    const consider = (k: string) => {
      if (merged.has(k) || !inScope(k)) return;
      const v = pick(k);
      if (v !== undefined) merged.set(k, v);
    };
    for (const k of cur.keys()) consider(k);
    for (const k of last.keys()) consider(k);
    for (const k of known.keys()) consider(k);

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
    return unflattenState(merged, prev, this.opts.getDefaults(), sid, cur);
  }

  // ---------- local stamping ----------

  private tick(): number {
    this.clock = Math.max(this.now(), this.clock + 1);
    return this.clock;
  }

  private stamp(k: string, v: string | undefined): void {
    if (v === undefined && !this.known.has(k)) return;
    const t = this.tick();
    this.known.set(k, v === undefined ? { t, d: this.deviceId, x: 1 } : { v, t, d: this.deviceId });
    this.pending.add(k);
  }

  private findJoinableSession(activeProfile: string, exclude: Set<string>): string | null {
    const windowMs = this.opts.sessionJoinWindowMs ?? 12 * 3600_000;
    let best: { sid: string; started: number } | null = null;
    for (const [k, d] of this.known) {
      if (!k.startsWith('s:') || !k.endsWith(':f:id') || d.x) continue;
      const parts = parseKey(k);
      if (parts.length !== 4) continue;
      const sid = parts[1];
      if (exclude.has(sid)) continue;
      const participants = parseJson(docVal(this.known.get(docKey('s', sid, 'f', 'participants'))));
      if (!Array.isArray(participants) || !participants.includes(activeProfile)) continue;
      const started = new Date(String(parseJson(docVal(this.known.get(docKey('s', sid, 'f', 'startedAt')))))).getTime();
      if (!Number.isFinite(started) || this.now() - started > windowMs) continue;
      if (!best || started > best.started) best = { sid, started };
    }
    return best ? best.sid : null;
  }

  // ---------- remote ----------

  private url(extra = ''): string {
    const q = [this.authQuery, extra].filter(Boolean).join('&');
    return q ? `${this.baseUrl}?${q}` : this.baseUrl;
  }

  private connect(): void {
    if (this.stopped) return;
    this.closeEs();
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    const ES =
      this.opts.EventSourceImpl ||
      ((globalThis as unknown as { EventSource?: new (url: string) => EventSourceLike }).EventSource ?? null);
    if (!ES) {
      this.setStatus({ kind: 'error', message: 'This browser does not support live updates (EventSource).' });
      return;
    }
    this.haveSnapshot = false;
    this.setStatus({ kind: this.isOnline() ? 'connecting' : 'offline' });
    let es: EventSourceLike;
    try {
      es = new ES(this.url());
    } catch (e) {
      this.setStatus({ kind: 'error', message: `Could not connect: ${String(e)}` });
      this.scheduleReconnect();
      return;
    }
    this.es = es;
    this.lastEventAt = this.now();
    const guard = (fn: (e: MessageEvent) => void) => (e: MessageEvent) => {
      if (this.es !== es || this.stopped) return;
      this.lastEventAt = this.now();
      fn(e);
    };
    es.addEventListener('put', guard((e) => this.onStreamEvent('put', e.data)));
    es.addEventListener('patch', guard((e) => this.onStreamEvent('patch', e.data)));
    es.addEventListener('keep-alive', guard(() => undefined));
    es.addEventListener(
      'cancel',
      guard(() => {
        this.closeEs();
        this.setStatus({ kind: 'error', message: 'Access denied by database rules (check room code / rules / auth).' });
        this.scheduleReconnect(60_000);
      })
    );
    es.addEventListener(
      'auth_revoked',
      guard(() => {
        this.closeEs();
        this.setStatus({ kind: 'error', message: 'Auth token expired or revoked.' });
        this.scheduleReconnect(60_000);
      })
    );
    es.onerror = () => {
      if (this.es !== es || this.stopped) return;
      const closed = es.readyState === ES_CLOSED;
      // Manage reconnection ourselves with backoff instead of leaving EventSource stuck in
      // CONNECTING (a common iOS Safari / Node Undici failure mode after network drops).
      this.closeEs();
      this.failures++;
      if (closed && this.isOnline()) {
        this.setStatus({ kind: 'error', message: 'Could not reach the database (check URL, rules, auth).' });
      } else {
        this.setStatus({ kind: 'offline', message: 'Reconnecting…' });
      }
      this.scheduleReconnect();
    };
  }

  private closeEs(): void {
    if (this.es) {
      try {
        this.es.close();
      } catch {
        // ignore
      }
      this.es = null;
    }
    this.haveSnapshot = false;
  }

  private scheduleReconnect(delay?: number): void {
    if (this.stopped || this.reconnectTimer) return;
    const ms = delay ?? Math.min(30_000, 1000 * 2 ** Math.min(Math.max(0, this.failures - 1), 5));
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, ms);
  }

  private checkWatchdog(): void {
    if (this.stopped) return;
    if (this.es && this.now() - this.lastEventAt > WATCHDOG_MS) this.connect();
  }

  private onStreamEvent(type: 'put' | 'patch', raw: string): void {
    let msg: { path?: unknown; data?: unknown };
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    const path = typeof msg.path === 'string' ? msg.path : '/';
    if (path === '/' || path === '') {
      if (type === 'put') this.applySnapshot(msg.data);
      else if (isPlainObject(msg.data)) for (const [k, d] of Object.entries(msg.data)) this.applyRemote(k, d);
    } else {
      const rest = path.replace(/^\//, '');
      if (!rest.includes('/') && type === 'put') this.applyRemote(rest, msg.data);
      else {
        // Partial write inside a doc (not produced by this app): resync everything.
        this.connect();
        return;
      }
    }
    this.afterRemote();
  }

  private applySnapshot(data: unknown): void {
    const server = isPlainObject(data) ? data : {};
    for (const [k, d] of Object.entries(server)) this.applyRemote(k, d, true);
    const ttl = this.opts.tombstoneTtlMs ?? 14 * 24 * 3600_000;
    for (const [k, mine] of [...this.known]) {
      const theirs = server[k];
      if (!this.seeded && mine.t === 0 && mine.d === this.deviceId && !isDoc(theirs)) {
        // First join: room doesn't have this yet -> contribute it with a real timestamp.
        this.known.set(k, { ...mine, t: this.tick() });
        this.pending.add(k);
        continue;
      }
      if (mine.x && mine.t > 0 && this.now() - mine.t > ttl) {
        // Garbage-collect old tombstones locally and on the server.
        this.known.delete(k);
        this.pending.delete(k);
        if (theirs !== undefined) this.gcKeys.add(k);
        continue;
      }
      if (!isDoc(theirs)) {
        if (mine.t > 0) this.pending.add(k); // server is missing our data
      }
    }
    this.seeded = true;
    this.haveSnapshot = true;
    this.failures = 0;
    this.setStatus({ kind: 'connected' });
    // Back online: send queued offline edits right away (skip any retry backoff).
    if (this.pending.size || this.gcKeys.size) this.schedulePush(0, true);
  }

  private applyRemote(k: string, incoming: unknown, fromSnapshot = false): void {
    const mine = this.known.get(k);
    if (!isDoc(incoming)) {
      if (incoming !== null && incoming !== undefined) return; // malformed, ignore
      if (!mine) return;
      if (mine.x) {
        this.known.delete(k); // tombstone was garbage-collected
        this.pending.delete(k);
      } else if (mine.t > 0) {
        this.pending.add(k); // someone wiped it; restore
      }
      return;
    }
    if (incoming.t > this.clock) this.clock = incoming.t;
    const cmp = compareDocs(incoming, mine);
    if (cmp > 0) {
      const before = docVal(mine);
      this.known.set(k, { ...(incoming.x ? { x: 1 as const } : { v: incoming.v }), t: incoming.t, d: incoming.d });
      this.pending.delete(k);
      if (before !== docVal(incoming)) this.remoteDirty = true;
    } else if (cmp < 0) {
      // Server holds an older version than ours (e.g. concurrent writes landed out of order).
      // Our own stale echoes are ignored outside snapshots: our newer write is already queued.
      if (fromSnapshot || incoming.d !== this.deviceId) this.pending.add(k);
    }
  }

  private afterRemote(): void {
    if (this.pending.size || this.gcKeys.size) this.schedulePush();
    this.schedulePersist();
    this.emitStatus();
    if (this.remoteDirty && !this.notifyQueued) {
      this.notifyQueued = true;
      const t = setTimeout(() => {
        this.timers.delete(t);
        this.notifyQueued = false;
        if (!this.remoteDirty || this.stopped) return;
        this.remoteDirty = false;
        this.opts.onRemoteChange();
      }, 16);
      this.timers.add(t);
    }
  }

  // ---------- pushing ----------

  private schedulePush(delay = this.opts.pushDebounceMs ?? 150, force = false): void {
    if (this.stopped) return;
    if (this.pushTimer) {
      if (!force) return;
      clearTimeout(this.pushTimer);
    }
    this.pushTimer = setTimeout(() => {
      this.pushTimer = null;
      void this.flush();
    }, delay);
  }

  private async flush(): Promise<void> {
    if (this.stopped || this.inFlight) return;
    if (!this.pending.size && !this.gcKeys.size) return;
    if (!this.isOnline()) {
      this.setStatus({ kind: 'offline' });
      return;
    }
    const keys = [...this.pending].slice(0, MAX_KEYS_PER_PATCH);
    const gc = [...this.gcKeys].slice(0, Math.max(0, MAX_KEYS_PER_PATCH - keys.length));
    const body: Record<string, Doc | null> = {};
    for (const k of keys) {
      const d = this.known.get(k);
      if (d) body[k] = d;
      this.pending.delete(k);
    }
    for (const k of gc) {
      body[k] = null;
      this.gcKeys.delete(k);
    }
    if (!Object.keys(body).length) return;
    this.inFlight = true;
    let ok = false;
    try {
      const f = this.opts.fetchImpl || fetch;
      const res = await f(this.url('print=silent'), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`HTTP ${res.status}${text ? `: ${text.slice(0, 120)}` : ''}`);
      }
      ok = true;
      this.failures = 0;
      this.status = { ...this.status, lastSyncedAt: this.now() };
    } catch (e) {
      for (const k of keys) if (this.known.has(k)) this.pending.add(k);
      for (const k of gc) if (!this.known.has(k)) this.gcKeys.add(k);
      this.failures++;
      const msg = e instanceof Error ? e.message : String(e);
      if (/HTTP (401|403)/.test(msg)) this.setStatus({ kind: 'error', message: `Write denied (${msg}).` });
      else if (/HTTP/.test(msg)) this.setStatus({ kind: 'error', message: `Write failed (${msg}).` });
      else if (this.status.kind === 'connected') this.setStatus({ kind: 'offline', message: 'Saving offline…' });
    } finally {
      this.inFlight = false;
    }
    if (this.stopped) return;
    if (ok && !this.haveSnapshot && !this.es) {
      // Network is back (PATCH succeeded); reconnect the SSE stream right away.
      this.connect();
    } else if (ok && this.status.kind !== 'connected' && this.haveSnapshot) {
      this.setStatus({ kind: 'connected' });
    } else {
      this.emitStatus(true);
    }
    this.schedulePersist();
    if (ok) {
      if (this.pending.size || this.gcKeys.size) this.schedulePush(0);
    } else {
      this.schedulePush(Math.min(30_000, 1000 * 2 ** Math.min(this.failures, 5)));
    }
  }

  // ---------- status / env ----------

  private isOnline(): boolean {
    return typeof navigator === 'undefined' || navigator.onLine !== false;
  }

  private setStatus(s: Omit<SyncStatus, 'pending' | 'lastSyncedAt'>): void {
    this.status = { ...s, pending: this.pending.size, lastSyncedAt: this.status.lastSyncedAt };
    this.opts.onStatus?.(this.status);
  }

  private emitStatus(force = false): void {
    if (!force && this.status.pending === this.pending.size) return;
    this.status = { ...this.status, pending: this.pending.size };
    this.opts.onStatus?.(this.status);
  }

  private attachWindow(): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const onOnline = () => this.reconnect();
    const onOffline = () => this.setStatus({ kind: 'offline' });
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        if (!this.es || this.es.readyState !== ES_OPEN) this.reconnect();
        else void this.flush();
      } else {
        this.persistNow();
      }
    };
    const onHide = () => this.persistNow();
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('pagehide', onHide);
    document.addEventListener('visibilitychange', onVisible);
    this.detachWindow = () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('pagehide', onHide);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }

  // ---------- persistence ----------

  private loadDeviceId(): string {
    try {
      const existing = this.storage?.getItem(DEVICE_KEY);
      if (existing) return existing;
      const id = `dev-${generateRoomCode(12)}`;
      this.storage?.setItem(DEVICE_KEY, id);
      return id;
    } catch {
      return `dev-${generateRoomCode(12)}`;
    }
  }

  private loadPersisted(): PersistedEngine | null {
    try {
      const raw = this.storage?.getItem(ENGINE_KEY);
      if (!raw) return null;
      const p = JSON.parse(raw) as PersistedEngine;
      if (p.version !== 1 || p.roomId !== this.roomId || !isPlainObject(p.known)) return null;
      return p;
    } catch {
      return null;
    }
  }

  private schedulePersist(): void {
    if (this.persistTimer || this.stopped) return;
    this.persistTimer = setTimeout(() => {
      this.persistTimer = null;
      this.persistNow();
    }, 400);
  }

  private persistNow(): void {
    if (!this.storage) return;
    const lastHash: Record<string, string> = {};
    for (const [k, v] of this.lastDocs) lastHash[k] = hashStr(v);
    const data: PersistedEngine = {
      version: 1,
      roomId: this.roomId,
      clock: this.clock,
      seeded: this.seeded,
      lastSid: this.lastSid,
      known: Object.fromEntries(this.known),
      lastHash,
    };
    try {
      this.storage.setItem(ENGINE_KEY, JSON.stringify(data));
    } catch {
      // quota: sync still works in-memory
    }
  }
}

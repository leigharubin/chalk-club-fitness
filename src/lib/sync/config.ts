/**
 * Password lock and sync settings.
 *
 * The password never leaves the phone. Its SHA-256 is the name of a private room in the Firebase
 * Realtime Database, and the database rules only open that one room, so Firebase itself checks the
 * password. Nothing secret is stored in this repository.
 */

export interface SyncConfig {
  enabled: boolean;
  dbUrl: string;
  room: string;
  auth: string;
}

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const CONFIG_KEY = 'gym_club_sync_config_v1';
export const ROOT = 'gymclub';
export const DEFAULT_SYNC_DB_URL = 'https://gym-club-sync-default-rtdb.firebaseio.com';
export const DEFAULT_SYNC_CONFIG: SyncConfig = { enabled: false, dbUrl: DEFAULT_SYNC_DB_URL, room: '', auth: '' };
export const ROOM_CODE_PATTERN = /^[A-Za-z0-9_-]{6,64}$/;

const PASSWORD_HASH_PREFIX = 'gym-club-v1:';

const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

function sha256HexFallback(bytes: Uint8Array): string {
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const msg = new Uint8Array(paddedLen);
  msg.set(bytes);
  msg[bytes.length] = 0x80;
  const view = new DataView(msg.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
      const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7].map((n) => n.toString(16).padStart(8, '0')).join('');
}

/** Derive a deterministic 64-char hex Firebase room key from the shared app password. */
export async function deriveRoomFromPassword(password: string): Promise<string> {
  const bytes = new TextEncoder().encode(PASSWORD_HASH_PREFIX + password.trim());
  const subtle = globalThis.crypto?.subtle;
  if (subtle) {
    try {
      const digest = await subtle.digest('SHA-256', bytes);
      return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    } catch {
      // Fall through to pure-JS SHA-256 (e.g. non-secure HTTP context on LAN)
    }
  }
  return sha256HexFallback(bytes);
}

export function buildFirebaseRulesForRoom(room: string): string {
  return JSON.stringify(
    {
      rules: {
        '.read': false,
        '.write': false,
        gymclub: {
          [room]: {
            docs: {
              '.read': true,
              '.write': true,
            },
          },
        },
      },
    },
    null,
    2
  );
}

export type VerifyPasswordResult =
  | { ok: true; room: string }
  | { ok: false; reason: 'empty' | 'unauthorized' | 'network'; message: string };

/** Ask Firebase whether the room for this password is open. */
export async function verifyAppPassword(
  password: string,
  dbUrl: string = DEFAULT_SYNC_DB_URL,
  fetchImpl: typeof fetch = globalThis.fetch
): Promise<VerifyPasswordResult> {
  if (!password.trim()) return { ok: false, reason: 'empty', message: 'Enter the password.' };
  const room = await deriveRoomFromPassword(password);
  const url = `${normalizeDbUrl(dbUrl || DEFAULT_SYNC_DB_URL)}/${ROOT}/${encodeURIComponent(room)}/docs.json?shallow=true`;
  try {
    const res = await fetchImpl(url, { method: 'GET', cache: 'no-store' });
    if (res.ok) return { ok: true, room };
    if (res.status === 401 || res.status === 403) return { ok: false, reason: 'unauthorized', message: 'That password is not right.' };
    return { ok: false, reason: 'network', message: `The sync server answered with an error (${res.status}). Try again in a minute.` };
  } catch {
    return { ok: false, reason: 'network', message: 'No connection to the sync server. Check your internet and try again.' };
  }
}

export function normalizeDbUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, '').replace(/\.json$/, '');
}

export function validateSyncConfig(cfg: SyncConfig): string | null {
  const url = normalizeDbUrl(cfg.dbUrl);
  if (!url) return 'Enter the Firebase database URL.';
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return 'That is not a valid URL.';
  }
  // A test server next to the page itself is fine too.
  const here = typeof location !== 'undefined' && location.protocol === 'http:' ? location.hostname : '';
  const isLocal = parsed.hostname === 'localhost' || parsed.hostname === here || /^(127\.|10\.|192\.168\.)/.test(parsed.hostname);
  if (parsed.protocol !== 'https:' && !(isLocal && parsed.protocol === 'http:')) return 'The database URL must start with https://';
  if (!ROOM_CODE_PATTERN.test(cfg.room.trim())) return 'Unlock with the password first.';
  return null;
}

export const isSyncConfigUsable = (cfg: SyncConfig): boolean => cfg.enabled && validateSyncConfig(cfg) === null;

export function defaultStorage(): KeyValueStorage | null {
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
    const p = JSON.parse(raw) as Partial<SyncConfig>;
    return {
      enabled: Boolean(p.enabled),
      dbUrl: typeof p.dbUrl === 'string' && p.dbUrl.trim() ? p.dbUrl : DEFAULT_SYNC_DB_URL,
      room: typeof p.room === 'string' ? p.room : '',
      auth: typeof p.auth === 'string' ? p.auth : '',
    };
  } catch {
    return { ...DEFAULT_SYNC_CONFIG };
  }
}

export function saveSyncConfig(cfg: SyncConfig, storage: KeyValueStorage | null = defaultStorage()): void {
  try {
    storage?.setItem(CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // Private mode or full storage: the phone will ask for the password again next time.
  }
}

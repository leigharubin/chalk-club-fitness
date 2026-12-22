#!/usr/bin/env node
/**
 * Tiny in-memory mock of the Firebase Realtime Database REST API subset used by
 * src/utils/sync.ts:
 *   GET    /<path>.json                       -> JSON value
 *   GET    /<path>.json  (Accept: text/event-stream) -> SSE stream: `put` / `patch` / `keep-alive`
 *   PUT    /<path>.json                       -> set value
 *   PATCH  /<path>.json                       -> multi-path update (keys may contain '/')
 *   DELETE /<path>.json                       -> remove
 *   POST with ?x-http-method-override=PATCH   -> same as PATCH, without a CORS preflight
 *   GET with orderBy="$key"&startAt=&endAt=   -> key range
 * Supports ?auth=<token> (required when started with --auth) and ?print=silent.
 *
 * CLI:  node scripts/mock-firebase.mjs [--port 9000] [--auth secret] [--latency 0]
 * Then use http://localhost:9000 (or http://<LAN-IP>:9000) as the database URL in Settings.
 */
import http from 'node:http';

function normalize(v) {
  if (v === null || v === undefined) return null;
  if (typeof v !== 'object') return v;
  const out = {};
  for (const [k, val] of Object.entries(v)) {
    const n = normalize(val);
    if (n !== null) out[k] = n;
  }
  return Object.keys(out).length ? out : null;
}

function parsePath(pathname) {
  const p = pathname.replace(/\.json$/, '');
  return p
    .split('/')
    .filter(Boolean)
    .map((s) => decodeURIComponent(s));
}

const isPrefix = (a, b) => a.length <= b.length && a.every((s, i) => s === b[i]);

export function createMockFirebase({ auth = '', keepAliveMs = 15000, retryMs = 0, latencyMs = 0, log = false } = {}) {
  let root = null;
  const listeners = new Set();
  const blocked = new Set();
  const stats = { requests: 0, writes: 0, streams: 0, bytes: 0 };

  const getAt = (segs) => {
    let node = root;
    for (const s of segs) {
      if (!node || typeof node !== 'object') return null;
      node = node[s];
      if (node === undefined) return null;
    }
    return node ?? null;
  };

  const setAt = (segs, value) => {
    const v = normalize(value);
    if (!segs.length) {
      root = v;
      return;
    }
    if (root === null || typeof root !== 'object') root = {};
    const stack = [root];
    let node = root;
    for (let i = 0; i < segs.length - 1; i++) {
      if (!node[segs[i]] || typeof node[segs[i]] !== 'object') node[segs[i]] = {};
      node = node[segs[i]];
      stack.push(node);
    }
    if (v === null) delete node[segs[segs.length - 1]];
    else node[segs[segs.length - 1]] = v;
    // prune empty parents
    for (let i = segs.length - 1; i >= 1; i--) {
      if (Object.keys(stack[i]).length === 0) delete stack[i - 1][segs[i - 1]];
      else break;
    }
    root = normalize(root);
  };

  const send = (l, event, data) => {
    l.res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  const notify = (writePath, type, patchBody) => {
    for (const l of listeners) {
      if (isPrefix(l.path, writePath)) {
        const rel = '/' + writePath.slice(l.path.length).join('/');
        if (type === 'patch') send(l, 'patch', { path: rel, data: patchBody });
        else send(l, 'put', { path: rel, data: getAt(writePath) });
      } else if (isPrefix(writePath, l.path)) {
        send(l, 'put', { path: '/', data: getAt(l.path) });
      }
    }
  };

  /** Real Firebase sends one patch per listener, with only the part that listener can see. */
  const notifyPatch = (at, body) => {
    for (const l of listeners) {
      if (isPrefix(l.path, at)) {
        send(l, 'patch', { path: '/' + at.slice(l.path.length).join('/'), data: body });
      } else if (isPrefix(at, l.path)) {
        const rel = l.path.slice(at.length).join('/');
        if (Object.keys(body).some((k) => k === rel || rel.startsWith(`${k}/`))) {
          send(l, 'put', { path: '/', data: getAt(l.path) });
          continue;
        }
        const mine = Object.entries(body)
          .filter(([k]) => k.startsWith(`${rel}/`))
          .map(([k, v]) => [k.slice(rel.length + 1), v]);
        if (mine.length) send(l, 'patch', { path: '/', data: Object.fromEntries(mine) });
      }
    }
  };

  const cors = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,PUT,PATCH,POST,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };

  const readBody = (req) =>
    new Promise((resolve, reject) => {
      let s = '';
      req.on('data', (c) => (s += c));
      req.on('end', () => resolve(s));
      req.on('error', reject);
    });

  const server = http.createServer(async (req, res) => {
    stats.requests++;
    const url = new URL(req.url, 'http://localhost');
    const token = url.searchParams.get('auth') || '';
    if (blocked.has(token)) {
      req.socket.destroy(); // simulate the phone being offline
      return;
    }
    if (req.method === 'OPTIONS') {
      res.writeHead(204, cors);
      res.end();
      return;
    }
    if (auth && token !== auth) {
      res.writeHead(401, { ...cors, 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Permission denied' }));
      return;
    }
    if (!url.pathname.endsWith('.json')) {
      res.writeHead(404, cors);
      res.end('Not found (paths must end in .json)');
      return;
    }
    const segs = parsePath(url.pathname);
    const method = req.method === 'POST' ? url.searchParams.get('x-http-method-override') || 'POST' : req.method;
    const silent = url.searchParams.get('print') === 'silent';

    try {
      if (req.method === 'GET' && (req.headers.accept || '').includes('text/event-stream')) {
        stats.streams++;
        res.writeHead(200, {
          ...cors,
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive',
        });
        if (retryMs) res.write(`retry: ${retryMs}\n\n`);
        const l = { path: segs, res, token };
        listeners.add(l);
        send(l, 'put', { path: '/', data: getAt(segs) });
        const ka = setInterval(() => res.write('event: keep-alive\ndata: null\n\n'), keepAliveMs);
        const cleanup = () => {
          clearInterval(ka);
          listeners.delete(l);
        };
        req.on('close', cleanup);
        res.on('close', cleanup);
        l.destroy = () => {
          cleanup();
          req.socket.destroy();
        };
        return;
      }
      if (req.method === 'GET') {
        let value = getAt(segs);
        const quoted = (name) => JSON.parse(url.searchParams.get(name) || 'null');
        if (quoted('orderBy') === '$key' && value && typeof value === 'object') {
          const from = quoted('startAt');
          const to = quoted('endAt');
          value = Object.fromEntries(Object.entries(value).filter(([k]) => (from === null || k >= from) && (to === null || k <= to)));
        }
        if (url.searchParams.get('shallow') === 'true' && value && typeof value === 'object') {
          value = Object.fromEntries(Object.keys(value).map((k) => [k, true]));
        }
        stats.bytes += JSON.stringify(value).length;
        res.writeHead(200, { ...cors, 'Content-Type': 'application/json' });
        res.end(JSON.stringify(value));
        return;
      }
      if (method === 'PUT' || method === 'PATCH' || method === 'DELETE') {
        const raw = method === 'DELETE' ? 'null' : await readBody(req);
        let body;
        try {
          body = JSON.parse(raw);
        } catch {
          res.writeHead(400, { ...cors, 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Invalid data; couldn\'t parse JSON object.' }));
          return;
        }
        if (latencyMs) await new Promise((r) => setTimeout(r, Math.random() * latencyMs));
        stats.writes++;
        if (method === 'PATCH') {
          if (!body || typeof body !== 'object' || Array.isArray(body)) {
            res.writeHead(400, cors);
            res.end();
            return;
          }
          for (const [k, v] of Object.entries(body)) {
            if (/[.$#[\]]/.test(k)) {
              res.writeHead(400, { ...cors, 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: `Invalid key: ${k}` }));
              return;
            }
            setAt([...segs, ...k.split('/').filter(Boolean)], v);
          }
          notifyPatch(segs, body);
        } else {
          setAt(segs, body);
          notify(segs, 'put');
        }
        if (log) console.log(`${req.method} /${segs.join('/')} (${raw.length}b)`);
        if (silent) {
          res.writeHead(204, cors);
          res.end();
        } else {
          res.writeHead(200, { ...cors, 'Content-Type': 'application/json' });
          res.end(JSON.stringify(body));
        }
        return;
      }
      res.writeHead(405, cors);
      res.end();
    } catch (e) {
      res.writeHead(500, cors);
      res.end(String(e));
    }
  });

  return {
    server,
    stats,
    listen(port = 0) {
      return new Promise((resolve) => server.listen(port, () => resolve(server.address().port)));
    },
    close() {
      for (const l of listeners) l.destroy?.();
      return new Promise((resolve) => server.close(() => resolve()));
    },
    /** Simulate a client (identified by its ?auth= token) going offline / online. */
    block(token) {
      blocked.add(token);
      for (const l of [...listeners]) if (l.token === token) l.destroy();
    },
    unblock(token) {
      blocked.delete(token);
    },
    setLatency(ms) {
      latencyMs = ms;
    },
    dump: () => root,
    getAt,
  };
}

const isMain = process.argv[1]?.endsWith('mock-firebase.mjs');
if (isMain) {
  const arg = (name, def) => {
    const i = process.argv.indexOf(`--${name}`);
    return i >= 0 ? process.argv[i + 1] : def;
  };
  const port = Number(arg('port', 9000));
  const mock = createMockFirebase({
    auth: arg('auth', ''),
    latencyMs: Number(arg('latency', 0)),
    log: true,
  });
  mock.listen(port).then((p) => {
    console.log(`Mock Firebase RTDB listening on http://localhost:${p}`);
    console.log('Use that URL (or http://<your-LAN-IP>:' + p + ') as the database URL in Settings > Live Sync.');
  });
}

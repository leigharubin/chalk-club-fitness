#!/usr/bin/env node
/** Bundles tests/*.test.ts with esbuild (already installed with Vite) and runs them on Node's test runner. */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const only = process.argv[2];
const out = path.join(root, 'node_modules/.tmp-tests');
fs.rmSync(out, { recursive: true, force: true });
const entries = fs
  .readdirSync(path.join(root, 'tests'))
  .filter((f) => f.endsWith('.test.ts') && (!only || f.includes(only)))
  .map((f) => path.join(root, 'tests', f));
await build({ entryPoints: entries, outdir: out, bundle: true, platform: 'node', format: 'esm', outExtension: { '.js': '.mjs' }, define: { __BUILD__: '"20260101000000"' }, logLevel: 'warning' });
const files = fs.readdirSync(out).map((f) => path.join(out, f));
const res = spawnSync(process.execPath, ['--experimental-eventsource', '--no-warnings', '--test', '--test-reporter=spec', ...files], { stdio: 'inherit' });
process.exit(res.status ?? 1);

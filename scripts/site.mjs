#!/usr/bin/env node
/**
 * Copies dist/ into the website repo as /gym. Usage: npm run site -- <path to wiener-dash>
 *
 * The files of the last three versions stay: for some minutes after a push, phones can still get an older
 * page from GitHub's cache, and it needs them.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const site = process.argv[2] && path.resolve(process.argv[2]);
if (!site || !fs.existsSync(path.join(site, '.git'))) {
  console.error('Usage: npm run site -- <path to the wiener-dash repo>');
  process.exit(1);
}
const gym = path.join(site, 'gym');
const git = (...args) => execFileSync('git', ['-C', site, ...args], { encoding: 'utf8' });
const published = git('log', '-3', '--format=%H', '--', 'gym/index.html').split('\n').filter(Boolean);
const pages = [fs.readFileSync(path.join(dist, 'index.html'), 'utf8'), ...published.map((c) => git('show', `${c}:gym/index.html`))];
const keep = new Set(pages.flatMap((html) => [...html.matchAll(/assets\/([\w.-]+)/g)].map((m) => m[1])));

fs.cpSync(dist, gym, { recursive: true });
for (const dir of ['assets', 'gifs', 'thumbs']) {
  const here = path.join(gym, dir);
  for (const f of fs.existsSync(here) ? fs.readdirSync(here) : []) {
    const wanted = dir === 'assets' ? keep.has(f) : fs.existsSync(path.join(dist, dir, f));
    if (!wanted) fs.rmSync(path.join(here, f));
  }
}
const { build } = JSON.parse(fs.readFileSync(path.join(gym, 'version.json'), 'utf8'));
console.log(`Copied version ${build} to ${gym}. Commit and push there to publish.`);

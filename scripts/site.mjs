#!/usr/bin/env node
/**
 * Copies dist/ into the website repo as /gym. Usage: npm run site -- <path to wiener-dash>
 *
 * The files of the version that is live now are kept for one more round: for a few minutes after a push
 * some phones still get the old page from GitHub's cache, and it needs them.
 */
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
const assetsOf = (dir) => {
  const page = path.join(dir, 'index.html');
  return fs.existsSync(page) ? [...fs.readFileSync(page, 'utf8').matchAll(/assets\/([\w.-]+)/g)].map((m) => m[1]) : [];
};
const keep = new Set([...assetsOf(gym), ...assetsOf(dist)]);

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

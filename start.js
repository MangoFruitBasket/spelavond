// Starts the server and keeps it up to date with the "stable" branch on GitHub.
// New versions are tried out first, and never swapped in during a game.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HOME = path.dirname(fileURLToPath(import.meta.url)), DATA = process.env.DATA_DIR || path.join(HOME, 'data'), VERSIONS = path.join(DATA, 'versions');
const REPO = (process.env.UPDATE_FROM ?? 'https://github.com/MangoFruitBasket/spelavond').replace(/\/$/, ''), BRANCH = process.env.UPDATE_BRANCH || 'stable', TOKEN = process.env.GITHUB_TOKEN || '';
const EVERY = Number(process.env.UPDATE_SECONDS || 60) * 1000, PORT = Number(process.env.PORT || 2027), CUR = path.join(DATA, 'current');
const log = (...a) => console.log(new Date().toISOString().slice(0, 19), ...a), nap = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(VERSIONS, { recursive: true });

const bad = new Set(); let child = null, quitting = false, running = '', ready = '', lastErr = '';
const read = (f) => { try { return fs.readFileSync(f, 'utf8').trim(); } catch { return ''; } };
const dirOf = (v) => (v ? path.join(VERSIONS, v) : HOME);
const launch = (v, env = {}) => spawn(process.execPath, ['server.js'], { cwd: dirOf(v), stdio: 'inherit', env: { ...process.env, GITHUB_TOKEN: '', DATA_DIR: DATA, MEDIA_DIR: process.env.MEDIA_DIR || path.join(HOME, 'media'), APP_VERSION: v ? v.slice(0, 7) : 'basis', ...env } });

function run(v) {
  running = v; const c = (child = launch(v)), t = Date.now();
  c.on('exit', (code) => {
    if (quitting || c !== child) return;
    log(`Server stopped (${code}), starting again`);
    if (v && Date.now() - t < 15000) { bad.add(v); fs.rmSync(CUR, { force: true }); v = ''; } // broken version: back to the installed one
    setTimeout(() => { if (!quitting && c === child) run(v); }, 1000);
  });
}
async function stopChild() { const c = child; child = null; if (!c || c.exitCode !== null) return; const gone = new Promise((r) => c.on('exit', r)); c.kill(); await Promise.race([gone, nap(4000).then(() => c.kill('SIGKILL'))]); await gone; }
async function newest() {
  const r = await fetch(`${REPO}/info/refs?service=git-upload-pack`, { headers: TOKEN ? { Authorization: 'Basic ' + Buffer.from('x-access-token:' + TOKEN).toString('base64') } : {}, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw Error(`no access to ${REPO} (${r.status})`);
  return new RegExp(`([0-9a-f]{40}) refs/heads/${BRANCH}\\b`).exec(await r.text())?.[1] || '';
}
async function download(v) {
  const url = TOKEN ? REPO.replace('https://github.com/', 'https://api.github.com/repos/') + `/tarball/${v}` : `${REPO}/archive/${v}.tar.gz`;
  const r = await fetch(url, { headers: TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}, signal: AbortSignal.timeout(90000) });
  if (!r.ok) throw Error(`download failed (${r.status})`);
  const tmp = path.join(VERSIONS, 'new'), tgz = path.join(DATA, 'new.tar.gz'); fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp);
  fs.writeFileSync(tgz, Buffer.from(await r.arrayBuffer()));
  const code = await new Promise((ok) => spawn('tar', ['-xzf', tgz, '-C', tmp], { stdio: 'inherit' }).on('exit', ok)); fs.rmSync(tgz, { force: true });
  if (code) throw Error('unpacking failed');
  fs.rmSync(dirOf(v), { recursive: true, force: true }); fs.renameSync(path.join(tmp, fs.readdirSync(tmp)[0]), dirOf(v)); fs.rmSync(tmp, { recursive: true, force: true });
}
async function tryOut(v) { // does it start and answer?
  const port = PORT + 1, c = launch(v, { PORT: String(port), DATA_DIR: '', TRIAL: '1' });
  try { for (let i = 0; i < 40; i++) { await nap(250); if (c.exitCode !== null) return false; try { const s = await (await fetch(`http://127.0.0.1:${port}/api/status`)).json(); return s.games > 0 && (await fetch(`http://127.0.0.1:${port}/`)).ok; } catch {} } return false; } finally { c.kill(); }
}
async function check() {
  const v = await newest(); if (!v || bad.has(v) || v === running) return;
  if (ready !== v) { log('New version', v.slice(0, 7)); await download(v); if (!(await tryOut(v))) { bad.add(v); return log('That version does not start, skipping it'); } ready = v; }
  try { if ((await (await fetch(`http://127.0.0.1:${PORT}/api/status`)).json()).busy) return; } catch {} // game going on: wait
  await stopChild(); fs.writeFileSync(CUR, v); run(v); log('Updated to', v.slice(0, 7));
  for (const d of fs.readdirSync(VERSIONS)) if (d !== v) fs.rmSync(path.join(VERSIONS, d), { recursive: true, force: true });
}
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, async () => { quitting = true; await stopChild(); process.exit(0); });
const cur = read(CUR); run(cur && fs.existsSync(path.join(dirOf(cur), 'server.js')) ? cur : '');
if (REPO) for (;;) { try { await check(); lastErr = ''; } catch (e) { if (e.message !== lastErr) log('Update check:', (lastErr = e.message)); } await nap(EVERY); }

// Spelavond: small party game server. No dependencies, just Node 20+.
import { pipeline } from 'node:stream/promises';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 2027);
const MAX_PLAYERS = 15;
const MEDIA = [process.env.MEDIA_DIR, path.join(ROOT, 'media')].filter(Boolean); // your own files win
const STATE = process.env.DATA_DIR ? path.join(process.env.DATA_DIR, 'party.json') : null;
const VERSION = process.env.APP_VERSION || '';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };

// ---------- games: every folder in /games with a server.js is a game ----------
const games = new Map();
for (const dir of fs.readdirSync(path.join(ROOT, 'games')).sort()) {
  const file = path.join(ROOT, 'games', dir, 'server.js');
  if (!fs.existsSync(file)) continue;
  try {
    const game = (await import(pathToFileURL(file))).default;
    games.set(dir, { ...game, id: dir });
    console.log(`Game loaded: ${game.name}`);
  } catch (e) { console.error(`Game "${dir}" could not be loaded:`, e); }
}

// ---------- party code: needed from outside (through a proxy such as Nginx), not on your own network ----------
const CODE_FILE = process.env.DATA_DIR ? path.join(process.env.DATA_DIR, 'code.txt') : null;
let CODE = (process.env.PARTY_CODE || '').toUpperCase();
if (!CODE && CODE_FILE) { try { CODE = fs.readFileSync(CODE_FILE, 'utf8').trim().toUpperCase(); } catch {} }
if (!/^[A-Z0-9]{4,12}$/.test(CODE)) { CODE = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPRSTVWXZ'[crypto.randomInt(21)]).join(''); if (CODE_FILE) { try { fs.writeFileSync(CODE_FILE, CODE); } catch (e) { console.error('Could not save the party code:', e.message); } } }
// The host's own fixed code: whoever types it is the host, from anywhere. Set in the lobby, kept in data/host.txt (delete that file if you forgot it).
const HOST_FILE = process.env.DATA_DIR ? path.join(process.env.DATA_DIR, 'host.txt') : null;
let hostCode = '';
if (HOST_FILE) { try { hostCode = fs.readFileSync(HOST_FILE, 'utf8').trim().toUpperCase(); } catch {} }
if (!/^[A-Z0-9]{4,12}$/.test(hostCode)) hostCode = '';
const clean = (c) => String(c ?? '').trim().toUpperCase(), isHostCode = (c) => !!hostCode && clean(c) === hostCode;
const ipOf = (req) => String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').slice(0, 60);
const tooMany = (ip) => (wrong.get(ip) || 0) >= 20 || [...wrong.values()].reduce((q, x) => q + x, 0) >= 300;
const TOO_MANY = 'Te vaak een verkeerde code. Probeer het over tien minuten weer', guessed = (ip) => wrong.set(ip, (wrong.get(ip) || 0) + 1);
const outside = (req) => !!(req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || req.headers['x-forwarded-proto'] || req.headers.forwarded);
const wrong = new Map(); // address -> wrong codes, forgotten every ten minutes
setInterval(() => wrong.clear(), 600e3).unref();

// ---------- party state ----------
const players = new Map(); // token -> player
let nextId = 1, hostId = null, stage = 'lobby', picked = null, current = null, gameNo = 0;
const settings = {}; // gameId -> { settingId: value }
for (const g of games.values()) settings[g.id] = Object.fromEntries((g.settings || []).map((s) => [s.id, s.def]));

// Remember who is in, so an update or restart goes unnoticed.
try {
  const s = STATE && JSON.parse(fs.readFileSync(STATE, 'utf8'));
  if (s && Date.now() - s.at < 6 * 3600e3) {
    for (const p of s.players) { players.set(p.token, { ...p, streams: new Set() }); nextId = Math.max(nextId, p.id + 1); }
    hostId = s.hostId; if (games.has(s.picked)) picked = s.picked;
    for (const g of games.values()) for (const x of g.settings || []) { const v = s.settings?.[g.id]?.[x.id]; if (x.type === 'number' ? v >= x.min && v <= x.max : x.type === 'text' ? typeof v === 'string' : x.options.some((o) => o.v === v)) settings[g.id][x.id] = v; }
  }
} catch {}
let saved = '';
function remember() {
  if (!STATE) return;
  const s = { players: list().map(({ token, id, name }) => ({ token, id, name })), hostId, picked, settings }, j = JSON.stringify(s);
  if (j === saved) return; saved = j;
  try { fs.writeFileSync(STATE + '.new', JSON.stringify({ at: Date.now(), ...s })); fs.renameSync(STATE + '.new', STATE); } catch (e) { console.error('Could not save the party:', e.message); }
}
const online = (p) => p.streams.size > 0;
const list = () => [...players.values()];
const send = (res, data) => { try { res.write(`data: ${JSON.stringify(data)}\n\n`); } catch {} };

function viewFor(p) {
  return {
    me: { id: p.id, name: p.name, host: p.id === hostId },
    hostOnline: list().some((x) => x.id === hostId && online(x)),
    players: list().map((x) => ({ id: x.id, name: x.name, on: online(x), host: x.id === hostId })),
    stage, picked, max: MAX_PLAYERS, version: VERSION, code: CODE, hasHostCode: !!hostCode, gameNo,
    games: [...games.values()].map((g) => ({ id: g.id, name: g.name, desc: g.desc, min: g.min, max: g.max, color: g.color, settings: g.settings || [], ...(p.id === hostId && stage === 'lobby' && g.media && { media: g.media.map((x) => ({ ...x, file: mediaFor(x.id) })) }) })),
    settings: picked && p.id === hostId && stage === 'lobby' ? settings[picked] : null, // only the host: it can hold secret words
    game: stage === 'game' ? current.view(p) : null,
  };
}
let queued = false;
function changed() {
  if (queued) return;
  queued = true;
  setImmediate(() => {
    queued = false;
    remember();
    for (const p of players.values()) { if (!online(p)) continue; const v = viewFor(p); for (const s of p.streams) send(s, v); }
  });
}
function mediaFor(prefix) {
  for (const dir of MEDIA) try {
    const f = fs.readdirSync(dir).find((n) => n.toLowerCase().startsWith(prefix + '.') && /\.(mp4|webm|mov|gif|png|jpe?g|webp)$/i.test(n));
    if (!f) continue;
    const m = fs.statSync(path.join(dir, f)).mtimeMs.toFixed(0);
    return { url: `/media/${encodeURIComponent(f)}?v=${m}`, video: /\.(mp4|webm|mov)$/i.test(f) };
  } catch {}
  return null;
}
// The host's own photos and videos, sent from a phone to your own media folder. The random part keeps the address unguessable.
const KINDS = { 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp', 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm' }, MAX_MEDIA = 300e6;
const slotOf = (id) => [...games.values()].flatMap((g) => g.media || []).find((x) => x.id === id);
const clearSlot = (id, keep) => { for (const f of fs.readdirSync(MEDIA[0])) if (f.toLowerCase().startsWith(id + '.') && f !== keep) fs.rmSync(path.join(MEDIA[0], f), { force: true }); };
async function upload(req, res, url) {
  const pl = players.get(url.searchParams.get('token')), slot = slotOf(url.searchParams.get('slot')), ext = KINDS[String(req.headers['content-type']).split(';')[0]];
  const no = (code, error) => { req.resume(); json(res, code, { error }); };
  if (!pl || pl.id !== hostId) return no(403, 'Alleen de spelleider kan dit');
  if (!slot || !ext) return no(400, 'Dit bestand kan niet, kies een foto of video');
  if (Number(req.headers['content-length']) > MAX_MEDIA) return no(413, 'Dit bestand is te groot');
  fs.mkdirSync(MEDIA[0], { recursive: true });
  const name = `${slot.id}.${crypto.randomBytes(8).toString('hex')}.${ext}`, tmp = path.join(MEDIA[0], `upload-${crypto.randomUUID()}.part`);
  let size = 0;
  try {
    await pipeline(req, async function* (src) { for await (const c of src) { size += c.length; if (size > MAX_MEDIA) throw Error('too big'); yield c; } }, fs.createWriteStream(tmp));
    if (!size) throw Error('empty');
    fs.renameSync(tmp, path.join(MEDIA[0], name)); clearSlot(slot.id, name);
  } catch (e) { fs.rmSync(tmp, { force: true }); console.error('Upload failed:', e.message); if (!res.destroyed) json(res, 500, { error: 'Opslaan is niet gelukt' }); return; }
  changed(); json(res, 200, { ok: true });
}
function endGame() { current?.stop?.(); current = null; stage = 'lobby'; }
function dropPlayer(p) {
  for (const s of p.streams) { send(s, { gone: true, kicked: true }); s.end(); }
  p.streams.clear();
  players.delete(p.token);
  current?.left?.(p.id);
  if (p.id === hostId) hostId = (list().find(online) || list()[0])?.id ?? null;
  if (!players.size) { endGame(); picked = null; }
}

const removed = new Map(); // name -> when; a forgotten tab with an old version rejoins at once, so hold the name for a moment
const actions = {
  pick(p, m) { if (p.id === hostId && stage === 'lobby') picked = games.has(m.game) ? m.game : null; },
  set(p, m) {
    if (p.id !== hostId || !picked) return;
    const s = games.get(picked).settings?.find((x) => x.id === m.id);
    if (!s) return;
    if (s.type === 'number') { const v = Math.round(Number(m.value)); if (v >= s.min && v <= s.max) settings[picked][s.id] = v; }
    else if (s.type === 'text') settings[picked][s.id] = String(m.value ?? '').slice(0, s.max);
    else if (s.options.some((o) => o.v === m.value)) settings[picked][s.id] = m.value;
  },
  start(p) {
    if (p.id !== hostId || stage !== 'lobby' || !picked) return;
    const g = games.get(picked), n = list().filter(online).length;
    if (n < g.min) return { error: `Je hebt minstens ${g.min} spelers nodig` };
    const no = g.check?.(settings[picked]); if (no) return { error: no };
    current = g.create({
      everyone: () => list().map((x) => ({ id: x.id, name: x.name })), // also phones that are locked or offline
      players: () => list().filter(online).map((x) => ({ id: x.id, name: x.name })),
      isOnline: (id) => list().some((x) => x.id === id && online(x)),
      nameOf: (id) => list().find((x) => x.id === id)?.name ?? '?',
      settings: { ...settings[picked] }, changed, media: mediaFor,
    });
    stage = 'game'; gameNo++;
  },
  restart(p) {
    if (p.id !== hostId || stage !== 'game') return;
    const g = games.get(picked); if (list().filter(online).length < g.min) return { error: `Je hebt minstens ${g.min} spelers nodig` };
    endGame(); return actions.start(p);
  },
  stop(p) { if (p.id === hostId && stage === 'game') endGame(); },
  kick(p, m) { if (p.id !== hostId) return; const x = list().find((y) => y.id === m.id); if (x && x !== p) { removed.set(x.name.toLowerCase(), Date.now()); dropPlayer(x); } },
  leave(p) { dropPlayer(p); },
  takeover(p, m, ip) {
    if (hostCode && list().some((x) => x.id === hostId && online(x)) && p.id !== hostId) {
      if (tooMany(ip)) return { error: TOO_MANY };
      if (!isHostCode(m.code)) { guessed(ip); return { error: 'Die code klopt niet' }; }
    }
    hostId = p.id;
  },
  unmedia(p, m) { if (p.id === hostId && slotOf(m.slot)) clearSlot(m.slot); },
  hostcode(p, m, ip) {
    if (p.id !== hostId) return { error: 'Alleen de spelleider kan dit' };
    if (hostCode) { if (tooMany(ip)) return { error: TOO_MANY }; if (!isHostCode(m.old)) { guessed(ip); return { error: 'Je oude code klopt niet' }; } }
    const c = clean(m.code);
    if (!/^[A-Z0-9]{4,12}$/.test(c)) return { error: 'Gebruik 4 tot 12 letters of cijfers' };
    if (c === CODE) return { error: 'Dat is de code voor de spelers, kies een andere' };
    if (HOST_FILE) { try { fs.writeFileSync(HOST_FILE, c); } catch (e) { console.error('Could not save the host code:', e.message); return { error: 'Opslaan is niet gelukt' }; } }
    hostCode = c;
  },
  rename(p, m) { const n = cleanName(m.name); if (n) p.name = n; },
  game(p, m) { if (stage === 'game') return current.action(p, m.data || {}, p.id === hostId); },
};
const cleanName = (n) => String(n ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16);

// ---------- http ----------
const json = (res, code, data) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(data)); };
function body(req) {
  return new Promise((ok, no) => {
    let s = '';
    req.on('data', (c) => { s += c; if (s.length > 20000) { no(new Error('too big')); req.destroy(); } });
    req.on('end', () => { try { ok(JSON.parse(s || '{}')); } catch (e) { no(e); } });
    req.on('error', no);
  });
}
function file(req, res, base, rel) {
  let full;
  try { full = path.normalize(path.join(base, decodeURIComponent(rel))); } catch { res.writeHead(400).end(); return; }
  if (!full.startsWith(base + path.sep) || !fs.existsSync(full) || !fs.statSync(full).isFile()) { res.writeHead(404).end('Niet gevonden'); return; }
  const size = fs.statSync(full).size, head = { 'Content-Type': MIME[path.extname(full).toLowerCase()] || 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': /\.(woff2|mp4|webm|mov)$/i.test(full) ? 'public, max-age=86400' : 'no-cache' };
  const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || ''); // iPhones need this for video
  if (r && (r[1] || r[2])) {
    const a = r[1] ? Number(r[1]) : Math.max(0, size - Number(r[2])), b = r[1] && r[2] ? Math.min(Number(r[2]), size - 1) : size - 1;
    if (a > b || a >= size) { res.writeHead(416, { 'Content-Range': `bytes */${size}` }).end(); return; }
    res.writeHead(206, { ...head, 'Content-Range': `bytes ${a}-${b}/${size}`, 'Content-Length': b - a + 1 });
    fs.createReadStream(full, { start: a, end: b }).pipe(res);
  } else { res.writeHead(200, { ...head, 'Content-Length': size }); fs.createReadStream(full).pipe(res); }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x'), p = url.pathname;
  try {
    if (req.method === 'POST' && p === '/api/join') {
      const m = await body(req), name = cleanName(m.name), old = players.get(m.token);
      if (!name) return json(res, 400, { error: 'Vul een naam in' });
      if (!old && outside(req)) {
        const ip = ipOf(req);
        if (tooMany(ip)) return json(res, 429, { error: TOO_MANY });
        if (clean(m.code) !== CODE && !isHostCode(m.code)) { if (m.code) guessed(ip); return json(res, 403, { needCode: true, error: m.code ? 'Die code klopt niet' : 'Vul de code in' }); }
      }
      // The host's code: you are the host, also when your name is still in use in a tab somewhere else
      const same = list().find((x) => x.name.toLowerCase() === name.toLowerCase()), boss = !tooMany(ipOf(req)) && isHostCode(m.code);
      if (boss && !old && same) { hostId = same.id; changed(); return json(res, 200, { token: same.token }); }
      if (old) { if (boss) hostId = old.id; old.name = name; changed(); return json(res, 200, { token: old.token }); }
      if (players.size >= MAX_PLAYERS) return json(res, 409, { error: `Het zit vol: maximaal ${MAX_PLAYERS} spelers` });
      if (!boss && Date.now() - (removed.get(name.toLowerCase()) || 0) < (process.env.FAST ? 300 : 10000)) return json(res, 409, { error: 'Je bent net verwijderd. Wacht even en probeer het opnieuw' });
      if (same) return json(res, 409, { error: 'Die naam is al bezet' });
      const token = crypto.randomUUID();
      players.set(token, { token, id: nextId++, name, streams: new Set() });
      if (hostId === null || boss) hostId = players.get(token).id;
      changed();
      return json(res, 200, { token });
    }
    if (req.method === 'POST' && p === '/api/act') {
      const m = await body(req), pl = players.get(m.token);
      if (!pl) return json(res, 401, { gone: true });
      const out = Object.hasOwn(actions, m.type) ? actions[m.type](pl, m, ipOf(req)) : { error: 'Onbekende actie' };
      changed();
      return json(res, 200, out || { ok: true });
    }
    if (req.method === 'POST' && p === '/api/media') return await upload(req, res, url);
    if (p === '/api/events') {
      const pl = players.get(url.searchParams.get('token'));
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no', Connection: 'keep-alive' });
      if (!pl) { send(res, { gone: true }); return res.end(); }
      pl.streams.add(res);
      req.on('close', () => { pl.streams.delete(res); if (!online(pl)) { current?.offline?.(pl.id); changed(); } });
      send(res, viewFor(pl));
      return changed();
    }
    if (p === '/api/status') return json(res, 200, { busy: stage === 'game' && list().some(online), games: games.size, version: VERSION });
    if (p === '/api/puzzles') return json(res, 200, games.get(url.searchParams.get('game') || 'bom')?.puzzles?.() || []);
    if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end();
    if (p === '/') return file(req, res, path.join(ROOT, 'public'), 'index.html');
    if (p === '/oefenen') return file(req, res, path.join(ROOT, 'public'), 'oefenen.html');
    if (p.startsWith('/games/')) return file(req, res, path.join(ROOT, 'games'), p.slice(7));
    if (p.startsWith('/media/')) { const dir = MEDIA.find((d) => { try { return fs.existsSync(path.join(d, path.basename(decodeURIComponent(p)))); } catch { return false; } }) || MEDIA[0]; return file(req, res, path.resolve(dir), p.slice(7)); }
    return file(req, res, path.join(ROOT, 'public'), p.slice(1));
  } catch (e) { console.error(e); if (!res.headersSent) json(res, 400, { error: 'Er ging iets mis' }); }
});
setInterval(() => { for (const p of players.values()) for (const s of p.streams) { try { s.write('event: hi\ndata: 1\n\n'); } catch {} } }, 5000);
server.listen(PORT, () => console.log(`Spelavond is running on port ${PORT}. Party code for players from outside: ${CODE}`));

// Plays complete games with robots over the real network API.   node test/run.js
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { run, answer } from './puzzles.js';
if (!run()) process.exit(1);
const PORT = 20270, B = `http://127.0.0.1:${PORT}`, srv = spawn(process.execPath, ['server.js'], { cwd: new URL('..', import.meta.url).pathname, env: { ...process.env, PORT, DATA_DIR: '', MEDIA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'spel-')), FAST: '1' }, stdio: ['ignore', 'ignore', 'inherit'] });
const nap = (ms) => new Promise((r) => setTimeout(r, ms)), post = (p, d) => fetch(B + p, { method: 'POST', body: JSON.stringify(d) }).then((r) => r.json());
for (let i = 0; i < 50; i++) { try { await fetch(B); break; } catch { await nap(100); } }
class Bot {
  constructor(n) { this.name = n; }
  async join() { this.token = (await post('/api/join', { name: this.name })).token; this.ac = new AbortController(); const r = await fetch(`${B}/api/events?token=${this.token}`, { signal: this.ac.signal }); (async () => { let b = ''; const d = new TextDecoder(); try { for await (const c of r.body) { b += d.decode(c, { stream: true }); let i; while ((i = b.indexOf('\n\n')) >= 0) { const m = b.slice(0, i); b = b.slice(i + 2); if (m.startsWith('data: ')) this.v = JSON.parse(m.slice(6)); } } } catch {} })(); await nap(20); return this; }
  act(type, d = {}) { return post('/api/act', { token: this.token, type, ...d }); }
  g(data) { return this.act('game', { data }); }
  quit() { this.ac.abort(); }
}
const until = async (f, t = 9000, w = '') => { const s = Date.now(); while (!f()) { if (Date.now() - s > t) throw Error('timeout ' + w); await nap(15); } };
const ok = (c, m) => { if (!c) throw Error('FAILED: ' + m); };
// The defuser and a solver talk: shape there, number back, then the wire
async function cutAll(bots) {
  const c = bots.find((b) => b.v.game?.bomb); if (!c) return;
  for (const x of c.v.game.bomb.parts.filter((y) => y.solved && !y.cut)) {
    const b = bots.find((y) => y.v.game.lead?.some((l) => l.code.light + l.code.sign === x.code.light + x.code.sign)); ok(b && b !== c, 'solver has the numbers');
    const num = b.v.game.lead.find((l) => l.code.light + l.code.sign === x.code.light + x.code.sign).keys.find((k) => k[0] === x.shape)[1], wire = c.v.game.bomb.table.find((q) => q[1].includes(num))[0];
    const o = await c.g({ do: 'cut', key: x.key, wire }); ok(o.good, 'wire refused ' + JSON.stringify(o)); await nap(5);
  }
}
async function solveAll(bots, limit = 99) {
  for (let k = 0; k < limit; k++) {
    const live = bots.filter((b) => b.v.game?.piece); await cutAll(bots); if (!live.length || live[0].v.game.phase !== 'play') return;
    for (const b of live) { const p = b.v.game.piece, h = bots.find((x) => x.v.game?.clue?.key === p.key); if (!h) continue; ok(h !== b, 'player holds own rule'); const r = await b.g({ do: 'answer', key: p.key, value: answer(p.id, p.data, h.v.game.clue.data) }); ok(r.good, `answer refused: ${p.id} ${JSON.stringify(r)}`); await nap(5); }
    await nap(20);
  }
}
let code = 0;
try {
  for (const [n, defuser] of [[2, 'aan'], [3, 'aan'], [4, 'uit'], [3, 'uit'], [5, 'aan'], [5, 'uit'], [7, 'aan'], [8, 'aan'], [11, 'aan'], [15, 'uit'], [15, 'aan']]) {
    const D = defuser === 'aan' ? n % 2 : 0;
    const bots = []; for (let i = 0; i < n; i++) bots.push(await new Bot('Robot ' + (i + 1)).join());
    const H = bots[0]; ok(H.v.me.host, 'first is host'); if (n === 15) ok((await post('/api/join', { name: 'Te veel' })).error, 'max 15');
    ok((await bots[1].act('pick', { game: 'bom' })) && H.v.picked === null, 'only host picks');
    await H.act('pick', { game: 'bom' }); await H.act('set', { id: 'rounds', value: 3 }); await H.act('set', { id: 'defuser', value: defuser }); await H.act('start');
    await until(() => bots.every((b) => b.v.game?.phase === 'read'), 3000, 'instructions'); for (const b of bots.slice(1)) await b.g({ do: 'ready' }); await nap(150); ok(H.v.game.phase === 'read' && H.v.game.ready.filter((x) => x.ok).length === n - 1, 'waits for everyone'); await H.g({ do: 'ready' });
    let seen = new Set();
    for (let round = 1; round <= 3; round++) {
      await until(() => bots.every((b) => b.v.game?.phase === 'play' && b.v.game.round === round && (b.v.game.piece || b.v.game.bomb)), 9000, `play ${n}/${round}`);
      let crew = bots.filter((b) => b.v.game.piece); const cut = bots.filter((b) => b.v.game.bomb), w = crew.length;
      ok(cut.length === D && w === n - D, 'a defuser only with an odd number'); if (cut[0]) { ok(n < 5 || !seen.has(cut[0]), 'someone else defuses each time'); seen.add(cut[0]); ok(!JSON.stringify(cut[0].v.game).includes('right'), 'wire leaked'); ok((await cut[0].g({ do: 'cut', key: cut[0].v.game.bomb.parts[0].key, wire: 'rood' })).late, 'wires locked until solved'); }
      ok(!bots.some((b) => /"(answer|right)"/.test(JSON.stringify(b.v.game))), 'answer leaked'); ok(new Set(crew.map((b) => b.v.game.piece.code.light + b.v.game.piece.code.sign)).size === w, 'code names unique'); ok(new Set(crew.map((b) => b.v.game.piece.id)).size === w, 'puzzles unique');
      { const S = crew[0], next = (b) => crew.find((x) => x.v.game.clue.key === b.v.game.piece.key); let b = S, k = 0; do { b = next(b); k++; } while (b && b !== S && k < 99); ok(k === w, `helping goes round everyone (${k} of ${w})`); }
      if (round === 2) { const m = H.v.game.maxM; for (let i = 0; i < m; i++) { const b = crew[i % w]; if (i >= w) await nap(330); const r = await b.g({ do: 'answer', key: b.v.game.piece.key, value: 'fout' }); ok(r.good === false, 'wrong counted'); if (i === 0) ok((await b.g({ do: 'answer', key: b.v.game.piece.key, value: 'fout' })).wait, 'locked'); await nap(5); } await until(() => H.v.game.phase === 'fail', 3000, 'fail'); await H.g({ do: 'retry' }); await until(() => H.v.game.phase === 'play' && H.v.game.mistakes === 0, 9000, 'retry'); await nap(50); }
      if (round === 3 && n >= 5) { const x = bots.pop(); x.wasCutter = !!x.v.game.bomb; x.quit(); await nap(80); const g = H.v.players.find((p) => p.name === x.name); ok(!g.on, 'seen as offline'); await H.act('kick', { id: g.id }); await nap(50); n >= 5 && ok(H.v.game.done >= 1 || !H.v.players.length || x.wasCutter, 'pieces of missing player are released'); }
      await solveAll(bots); await until(() => bots.every((b) => b.v.game.phase === 'unlock'), 3000, `unlock ${n}/${round}`);
      for (const b of bots.slice(1)) await b.g({ do: 'hold', on: true }); await nap(350); ok(H.v.game.phase === 'unlock', 'opens only when everyone holds'); await H.g({ do: 'hold', on: true }); await until(() => bots.every((b) => b.v.game.phase === 'open'), 3000, 'open'); await H.g({ do: 'next' });
    }
    await bots[1].act('takeover'); await nap(30); ok(bots[1].v.me.host && !H.v.me.host, 'anyone can take over'); ok(!(await H.act('stop')).gone && H.v.stage === 'game', 'old host can no longer stop'); await H.act('takeover'); await nap(30);
    await until(() => H.v.game.phase === 'end', 2000, 'end'); ok(H.v.game.wins === 3 && H.v.game.awards.length, 'result'); await H.act('stop'); await nap(30); ok(H.v.stage === 'lobby', 'lobby');
    for (const b of bots) { await b.act('leave'); b.quit(); } console.log(`Full game ok with ${n} players, defuser ${defuser}`); await nap(50);
  }
  { // from outside: only with the party code
    const out = (d, ip = '1.2.3.4') => fetch(B + '/api/join', { method: 'POST', headers: { 'X-Forwarded-For': ip }, body: JSON.stringify(d) }).then((r) => r.json());
    ok((await out({ name: 'Vreemde' })).needCode, 'code asked'); ok((await out({ name: 'Vreemde', code: 'FOUT' })).needCode, 'wrong code refused');
    const h = await new Bot('Thuis').join(), g = await out({ name: 'Gast', code: h.v.code.toLowerCase() }); ok(g.token, 'right code works');
    for (let i = 0; i < 25; i++) await out({ name: 'Vreemde', code: 'X' + i + 'ABC' }, '6.6.6.6'); ok(!(await out({ name: 'Vreemde', code: h.v.code }, '6.6.6.6')).token, 'guessing is blocked'); 
    ok((await h.act('hostcode', { code: 'ab' })).error && (await h.act('hostcode', { code: h.v.code })).error, 'bad host codes refused'); ok((await h.act('hostcode', { code: 'baas99' })).ok, 'host code set'); ok((await h.act('hostcode', { old: 'x', code: 'ANDERS' })).error, 'old code needed');
    ok((await post('/api/act', { token: g.token, type: 'takeover' })).error && h.v.me.host, 'no takeover without the code');
    const t2 = (await out({ name: 'Siebe', code: 'BAAS99' })).token; await nap(40); ok(t2 && !h.v.me.host && h.v.players.find((x) => x.name === 'Siebe').host, 'host code from outside makes you host');
    await h.act('takeover', { code: 'baas99' }); await nap(40); ok(h.v.me.host, 'takeover with the code'); ok((await out({ name: 'siebe', code: 'baas99' })).token === t2, 'same seat as the lost tab'); await nap(40); ok(!h.v.me.host, 'and host again'); ok(!JSON.stringify(h.v).includes('BAAS99'), 'host code never sent');
    const up = (token, slot, type = 'image/jpeg') => fetch(`${B}/api/media?slot=${slot}&token=${token}`, { method: 'POST', headers: { 'Content-Type': type }, body: 'x'.repeat(5000) }).then((r) => r.status), pic = () => h.v.games.find((x) => x.id === 'bom').media?.find((x) => x.id === 'bom-alles').file;
    ok(await up(h.token, 'bom-alles') === 403, 'only the host can upload'); await h.act('takeover', { code: 'BAAS99' }); ok(await up(h.token, '../x') === 400 && await up(h.token, 'bom-alles', 'text/html') === 400, 'odd uploads refused');
    ok(await up(h.token, 'bom-alles') === 200 && await up(h.token, 'bom-alles') === 200, 'upload works'); await nap(40); ok((await (await fetch(B + pic().url)).text()).length === 5000, 'upload is served'); await h.act('unmedia', { slot: 'bom-alles' }); await nap(40); ok(!pic(), 'upload removed');
    await h.act('kick', { id: h.v.players.find((x) => x.name === 'Siebe').id }); ok(!(await post('/api/join', { name: 'Siebe' })).token, 'a removed tab does not slip back in'); await nap(350); const t3 = (await post('/api/join', { name: 'Siebe' })).token; ok(t3, 'but can join again later');
    await post('/api/act', { token: t3, type: 'leave' }); await h.act('leave'); h.quit(); await post('/api/act', { token: g.token, type: 'leave' });
  }
  for (const p of ['/../server.js', '/media/../server.js', '/games/..%2f..%2fpackage.json', '/%2e%2e/server.js']) ok((await fetch(B + p)).status === 404, 'path ' + p);
  console.log('All good');
} catch (e) { console.error(e); code = 1; }
srv.kill(); process.exit(code);

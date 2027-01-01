// Plays complete games with robots over the real network API.   node test/run.js
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { run, answer } from './puzzles.js';
if (!run()) process.exit(1);
const MED = fs.mkdtempSync(path.join(os.tmpdir(), 'spel-')); for (const n of [1, 2]) fs.writeFileSync(path.join(MED, `bom-${n}.jpg`), 'x');
const PORT = 20270, B = `http://127.0.0.1:${PORT}`, srv = spawn(process.execPath, ['server.js'], { cwd: new URL('..', import.meta.url).pathname, env: { ...process.env, PORT, DATA_DIR: '', MEDIA_DIR: MED, FAST: '1' }, stdio: ['ignore', 'ignore', 'inherit'] });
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
      for (const b of bots.slice(1)) await b.g({ do: 'hold', on: true }); await nap(350); ok(H.v.game.phase === 'unlock', 'opens only when everyone holds'); await H.g({ do: 'hold', on: true }); await until(() => bots.every((b) => b.v.game.phase === (round === 3 ? 'end' : 'open')), 3000, 'open'); if (round < 3) ok(H.v.game.media.open?.url.includes(`bom-${round}.`), 'each win has its own picture'); await H.g({ do: 'next' });
    }
    await bots[1].act('takeover'); await nap(30); ok(bots[1].v.me.host && !H.v.me.host, 'anyone can take over'); ok(!(await H.act('stop')).gone && H.v.stage === 'game', 'old host can no longer stop'); await H.act('takeover'); await nap(30);
    await until(() => H.v.game.phase === 'end', 2000, 'end'); ok(H.v.game.wins === 3 && H.v.game.awards.length, 'result'); await H.act('stop'); await nap(30); ok(H.v.stage === 'lobby', 'lobby');
    for (const b of bots) { await b.act('leave'); b.quit(); } console.log(`Full game ok with ${n} players, defuser ${defuser}`); await nap(50);
  }
  // Wie van ons?
  for (const n of [3, 6, 15]) {
    const bots = Array.from({ length: n }, (_, i) => new Bot('W' + i)); for (const b of bots) await b.join(); const H = bots[0], game = () => H.v.game; await until(() => H.v?.me.host, 3000, 'host');
    await H.act('pick', { game: 'wievanons' }); await H.act('set', { id: 'imp', value: 'uit' }); await H.act('set', { id: 'rounds', value: 3 }); await H.act('set', { id: 'open', value: n === 6 ? 'nee' : 'ja' });
    if (n === 3) { await H.act('set', { id: 'theme', value: 'eigen' }); await H.act('set', { id: 'qs', value: 'een' }); ok((await H.act('start')).error, 'needs own questions'); await H.act('set', { id: 'qs', value: 'Wie van ons is een?\nis twee\nis drie\nis vier' }); } else await H.act('set', { id: 'theme', value: 'mix' });
    await H.act('start'); const seen = new Set();
    for (let k = 1; k <= 3; k++) {
      await until(() => bots.every((b) => b.v.game?.phase === 'vote' && b.v.game.round === k), 5000, 'vote'); ok(!/^wie van ons|\?$/i.test(game().q), 'clean question');
      if (k === 2) { const q = game().q; await H.g({ do: 'skip' }); await until(() => bots.every((b) => b.v.game.q !== q), 2000, 'skip'); }
      const q = game().q, id = (i) => bots[i].v.me.id; ok(!seen.has(q), 'new question'); seen.add(q);
      for (const [i, b] of bots.entries()) { if (i === 1) { await nap(20); ok(!('result' in game()) && !JSON.stringify(bots[2].v.game).includes('"voted":"'), 'votes stay secret'); } await b.g({ do: 'vote', round: k, q, id: i === n - 1 ? id(0) : id(1) }); }
      await until(() => bots.every((b) => b.v.game.phase === 'result'), 3000, 'result'); const x = game().result;
      ok(x.won.join() === 'W1' && x.top === n - 1 && x.total === n, 'right winner'); ok(bots[0].v.game.result.point && !bots[n - 1].v.game.result.point && bots[1].v.game.result.me, 'points'); ok(!!x.votes === (n !== 6), 'who voted for whom'); await H.g({ do: 'next', round: k });
    }
    await until(() => bots.every((b) => b.v.game.phase === 'end'), 2000, 'end'); ok(game().titles.length === 3 && game().ranks[0].n === 3 && game().ranks.at(-1).n === 0, 'final score');
    // Someone leaves while the last vote is open, and a tie
    if (n === 6) {
      await H.act('restart'); await until(() => bots.every((b) => b.v.game?.phase === 'vote'), 3000, 'again'); const q = game().q; for (let i = 0; i < 5; i++) await bots[i].g({ do: 'vote', round: 1, q, id: bots[i < 2 ? 0 : i < 4 ? 1 : 5].v.me.id });
      await bots[5].act('leave'); await until(() => game().phase === 'vote' && game().voters.length === 5, 2000, 'left'); await bots[4].g({ do: 'vote', round: 1, q, id: bots[4].v.me.id }); await until(() => game().phase === 'result', 3000, 'tie'); ok(game().result.won.length === 2, 'tie shows both');
    }
    await H.act('stop'); for (const b of bots) { await b.act('leave'); b.quit(); } console.log(`Wie van ons? ok with ${n} players`); await nap(350);
  }
  // Wie van ons? with the imposter
  for (const n of [3, 5, 15]) {
    const bots = Array.from({ length: n }, (_, i) => new Bot('I' + i)); for (const b of bots) await b.join(); const H = bots[0], G = (b) => b.v.game, all = (f, w) => until(() => bots.every((b) => G(b) && f(G(b))), 5000, w); await until(() => H.v?.me.host, 3000, 'host');
    await H.act('pick', { game: 'wievanons' }); for (const [id, value] of [['imp', 'aan'], ['rounds', 3], ['theme', n === 3 ? 'eigen' : 'mix'], ['qs', 'is een\nis twee\nis drie\nis vier']]) await H.act('set', { id, value });
    await H.act('start');
    for (let k = 1; k <= 3; k++) {
      await all((g) => g.phase === 'vote' && g.round === k, 'imposter vote'); const by = new Map(); for (const b of bots) by.set(G(b).q, [...(by.get(G(b).q) || []), b]);
      const odd = [...by.values()].sort((a, b) => a.length - b.length)[0]; ok(by.size === 2 && odd.length === 1, 'one other question'); const imp = odd[0], own = G(imp).q, rest = bots.filter((b) => b !== imp), q = G(rest[0]).q;
      ok(!JSON.stringify(G(imp)).includes(q) && !JSON.stringify(G(rest[0])).includes(own), 'nobody can see the other question');
      for (const b of bots) await b.g({ do: 'vote', round: k, q: G(b).q, id: bots[b === imp ? 0 : 1].v.me.id });
      await all((g) => g.phase === 'accuse', 'accuse'); ok(bots.every((b) => G(b).q === q && !JSON.stringify(G(b)).includes(own)), 'group question for all, imposter not given away'); ok(G(imp).cands.find((x) => x.me).answer === 'I0', 'answers shown');
      ok((await imp.g({ do: 'accuse', round: k, id: imp.v.me.id })).error, 'not yourself');
      const caught = k !== 2; for (const b of bots) await b.g({ do: 'accuse', round: k, id: (b === imp ? rest[0] : caught ? imp : b === rest[0] ? rest[1] : rest[0]).v.me.id });
      await all((g) => g.phase === 'result', 'unmask'); const x = G(rest[0]).result; ok(x.caught === caught && x.imp === imp.name && x.other === own && x.points === (caught ? 1 : 0) && G(imp).result.points === (caught ? 0 : 2), 'imposter result'); await H.g({ do: 'next', round: k });
    }
    await all((g) => g.phase === 'end', 'end'); ok(G(H).titles.length === 3, 'imposter list');
    if (n === 5) { // the imposter leaves: a new question
      let t = 0, imp; do { await H.act('restart'); await nap(60); await all((g) => g.phase === 'vote', 'again'); const c = {}; for (const b of bots) c[G(b).q] = (c[G(b).q] || 0) + 1; imp = bots.find((b) => c[G(b).q] === 1); } while (imp === H && t++ < 20);
      const old = G(H).q; await imp.act('leave'); await until(() => G(H).phase === 'vote' && G(H).q !== old && G(H).voters.length === 4, 2000, 'new question');
    }
    await H.act('stop'); for (const b of bots) { await b.act('leave'); b.quit(); } console.log(`Imposter ok with ${n} players`); await nap(350);
  }
  // De Bedrieger
  for (const n of [3, 4, 6, 9, 15]) {
    const bots = []; for (let i = 0; i < n; i++) bots.push(await new Bot('Robot ' + (i + 1)).join());
    const H = bots[0], G = (b) => b.v.game, imps = () => bots.filter((b) => G(b).card?.imp), at = (p, w = p) => until(() => bots.every((b) => G(b)?.phase === p), 3000, `${w} with ${n}`);
    const all = async (f) => { for (const b of [...bots]) { await b.g(f(b)); } }, talk = async () => { await all(() => ({ do: 'ready' })); await at('talk'); for (let k = 0; k < 60 && G(H).phase === 'talk'; k++) { const t = G(H).turn, b = bots.find((x) => G(x).mine); ok(b, 'someone has the turn'); await b.g({ do: 'said', turn: t }); await until(() => bots.every((x) => G(x).phase === 'vote' || G(x).turn === t + 1), 2000, 'next turn'); } await at('vote'); };
    await H.act('pick', { game: 'bedrieger' }); await H.act('set', { id: 'rounds', value: 5 }); await H.act('set', { id: 'show', value: 'ja' });
    if (n === 4) { await H.act('set', { id: 'theme', value: 'eigen' }); ok((await H.act('start')).error, 'own words needed'); await H.act('set', { id: 'words', value: 'geheimpje, tante Truus\nfietsenrek' }); await nap(30); ok(!JSON.stringify(bots[1].v).includes('geheimpje'), 'own words stay with the host'); } else await H.act('set', { id: 'theme', value: n === 6 ? 'random' : 'mix' });
    await H.act('start'); await at('role'); const words = new Set();
    for (let round = 1; round <= 5; round++) {
      await until(() => bots.every((b) => G(b).phase === 'role' && G(b).round === round), 3000, 'round');
      const I = imps(), word = G(bots.find((b) => !I.includes(b))).card.word; ok(I.length === (n >= 9 ? 2 : 1), 'number of impostors'); ok(I.every((b) => !JSON.stringify(G(b)).includes(`"${word}"`)), 'word leaked'); ok(bots.every((b) => I.includes(b) || G(b).card.word === word), 'same word'); ok(new Set(bots.map((b) => G(b).card.theme)).size === 1 && G(H).card.theme && G(H).card.theme !== 'Willekeurige woorden', 'same exact theme for all'); if (n !== 4) { ok(!words.has(word), 'no repeats'); words.add(word); }
      await talk(); const good = bots.filter((b) => !I.includes(b)), other = (b, l) => l.find((x) => x !== b).v.me.id;
      ok((await H.g({ do: 'vote', id: H.v.me.id })).error, 'not for yourself');
      if (round === 1 || round === 2 || round === 5) { await all((b) => ({ do: 'vote', id: b === I[0] ? other(b, good) : I[0].v.me.id })); await at('guess'); ok(!JSON.stringify(G(I[0])).includes(`"${word}"`), 'word leaked before the guess'); await I[0].g({ do: 'guess', text: round === 1 ? 'De ' + word.toUpperCase() : 'xqz' }); await at('result'); ok(G(H).result.group === (round !== 1), 'guess decides'); if (round === 5) { await H.g({ do: 'allow' }); await nap(30); ok(!G(H).result.group && G(I[0]).result.mine === 3 && G(good[0]).result.mine === 1, 'guess allowed after all'); } }
      if (round === 3) { await all((b) => ({ do: 'vote', id: other(b, b === good[0] ? good.slice(1).concat(I) : [good[0]]) })); await at('result'); ok(!G(H).result.group && G(I[0]).result.mine === 3, 'innocent accused'); }
      if (round === 4) { const a = bots[0], b = bots[1]; await a.g({ do: 'vote', id: b.v.me.id }); await b.g({ do: 'vote', id: a.v.me.id }); await H.g({ do: 'count' }); await until(() => G(H).again, 2000, 'second vote'); await a.g({ do: 'vote', id: b.v.me.id }); await b.g({ do: 'vote', id: a.v.me.id }); await H.g({ do: 'count' }); await at('result'); ok(G(H).result.why === 'gelijk', 'tie twice'); }
      await H.g({ do: 'next' });
    }
    await at('end'); ok(G(H).ranks[0].n > 0, 'scores'); await H.act('restart'); await at('role', 'restart');
    if (n >= 6) { // leaving halfway: turns still add up, a missing impostor gives a new word
      await all(() => ({ do: 'ready' })); await at('talk'); const sp = () => bots.find((b) => G(b).mine); await sp().g({ do: 'said', turn: 0 }); await nap(40);
      const s = sp(), x = bots.find((b) => b !== H && b !== s && !G(b).card.imp); await x.act('leave'); x.quit(); bots.splice(bots.indexOf(x), 1); await nap(40); ok(G(H).phase === 'talk' && sp() === s && G(H).order.length === n - 1, 'same speaker goes on');
      const said = []; for (let k = 0; k < 60 && G(H).phase === 'talk'; k++) { said.push(sp()); await sp().g({ do: 'said', turn: G(H).turn }); await nap(25); } ok(new Set(said).size >= n - 2, 'everyone still gets a turn'); await at('vote');
      const y = imps().find((b) => b !== H); if (y) { await y.act('leave'); y.quit(); bots.splice(bots.indexOf(y), 1); await at('role', 'new word'); ok(imps().length >= 1, 'new impostor'); } else { await H.act('restart'); await nap(40); await at('role', 'restart'); }
      const z = bots.at(-1); z.quit(); await nap(50); for (const b of bots) if (b !== z) await b.g({ do: 'ready' }); ok(G(H).phase === 'role', 'waits for a locked phone'); await H.g({ do: 'go' }); bots.pop(); await nap(40); ok(['talk', 'role'].includes(G(H).phase), 'goes on without it'); await H.act('kick', { id: H.v.players.find((p) => p.name === z.name).id });
    }
    await H.act('stop'); for (const b of bots) { await b.act('leave'); b.quit(); } console.log(`De Bedrieger ok with ${n} players`); await nap(350);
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

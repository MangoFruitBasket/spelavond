// Every puzzle, every level, many times: does the rule really lead to the answer? Uses only what the two players can see.
import { rng } from '../games/vault/logic.js';
import fs from 'node:fs';
const dir = new URL('../games/vault/puzzles/', import.meta.url), P = {};
for (const f of fs.readdirSync(dir)) P[f.slice(0, -3)] = (await import(new URL(f, dir))).default;
const h = (n) => ((((n - 1) % 12) + 12) % 12) + 1, num = (s) => +s.match(/\d+/)[0];
const NAMES = { mango: 'mango’s', citroen: 'citroenen', kers: 'kersen', peer: 'peren' }, WC = { rood: 'rode', geel: 'gele', blauw: 'blauwe', wit: 'witte', groen: 'groene' };
const solve = {
  fruit(p, c) { const t = c.rules.find((x) => x[0] === p.tag)[1], hit = p.items.filter((i) => t.includes(NAMES[i])).length; return t.includes('behalve') ? p.items.length - hit : t.includes('keer 2') ? hit * 2 : hit; },
  wires(p, c) { const k = p.wires.filter((w) => WC[w] === c.ask).length, t = c.rules[k - 1][1], n = p.wires.length; const col = Object.keys(WC).find((x) => new RegExp(`\\b${WC[x]}\\b`).test(t)); let m; if (/draad (onder|boven) de/.test(t)) return p.wires.indexOf(col) + (t.includes('onder') ? 1 : -1); if (col) return t.includes('bovenste') ? p.wires.indexOf(col) : p.wires.lastIndexOf(col); if (t.includes('onderste')) return n - 1; return ['bovenste', 'tweede', 'derde', 'vierde', 'vijfde', 'zesde'].findIndex((w) => t.includes(w)); },
  beeps(p, c) { const n = c.long ? p.beeps.filter(Boolean).length : p.beeps.length, t = c.rules[n <= num(c.rules[0][0]) ? 0 : 1][1]; return t.includes('seconden') ? 'hold' : t.includes('2 keer') ? n * 2 : t.includes('vaker') ? n + 1 : t.includes('minder') ? n - 1 : n; },
  animals(p, c) { const s = c.rules[0][0].split(' ').at(-1), i = p.show.indexOf(s); if (i >= 0) return i + (c.rules[0][1].includes('onder') ? 1 : -1); const t = c.rules[1][1]; return t.includes('bovenste') ? 0 : t.includes('onderste') ? p.show.length - 1 : t.includes('derde') ? 2 : 1; },
  suspects(p, c) { const N = ['bril', 'snor', 'hoed', 'strik'], ok = p.people.map((x, i) => [x, i]).filter(([x]) => c.yes.every((y) => x.f[N.indexOf(y)]) && c.no.every((y) => !x.f[N.indexOf(y)])); if (ok.length !== 1) throw Error(`thief not unique: ${ok.length}`); return ok[0][1]; },
  maze(p, c) { const seen = new Set([`${p.s}`]), q = [p.s]; for (const [x, y] of q) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = a ? `${Math.min(x, x + a)}${y}v` : `${x}${Math.min(y, y + b)}h`, n = [x + a, y + b]; if (n.some((v) => v < 0 || v >= c.n) || c.walls.includes(k) || seen.has(`${n}`)) continue; seen.add(`${n}`); q.push(n); } if (!seen.has(`${c.f}`)) throw Error('unreachable'); return 'vlag'; },
  drawings: (p, c) => c.order.filter((x) => p.show.includes(x)),
  key(p, c) { const r = c.rules.find((x) => x.k === p.k); return [r.dir, r.d]; },
  clock(p, c) { const L = { rood: 'Rood', zwart: 'Zwart', blauw: 'Blauw', groen: 'Groen' }, t = c.rules.find((x) => x[0] === L[p.c])[1]; if (t.includes('kop') !== p.flip) throw Error('flip'); return t.includes('voor') ? h(p.hour - num(t)) : t.includes('achter') ? h(p.hour + num(t)) : p.hour; },
  fireworks: (p, c) => p.seq.map((x) => c.map[x]),
  hum: (p, c) => c.nums[c.tunes.findIndex((t) => t.join() === p.t.join())],
  clicks(p, c) { const low = c.rules[0][0].includes('tot'), t = c.rules[(low ? p.odd <= 6 : p.odd % 2 === 0) ? 0 : 1][1]; return h(p.odd + (t.includes('verder') ? 1 : -1) * num(t)); },
  gauge(p, c) { const t = c.rules.find((x) => x[0].toLowerCase() === p.lamp)[1]; return t.split(' ').at(-1); },
  scale(p, c) { for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) for (let d = 0; d < 10; d++) if (a * c.w[0] + b * c.w[1] + d * c.w[2] === p.target && a + b + d) return [a, b, d]; },
  pose: (p, c) => c.list.find((o) => o.x.join() === p.x.join()).n,
  words: (p, c) => c.list.find((x) => x[0] === p.w)[1],
};
export const answer = (id, p, c) => solve[id](p, c);
export const right = (id, a, v) => (P[id].check ? P[id].check(a, v) : JSON.stringify(a) === JSON.stringify(v));
export function run() {
  const r = rng(); let bad = 0;
  for (const id of Object.keys(P)) for (const level of [1, 2, 3]) for (let i = 0; i < 1500; i++) {
    const m = P[id].make(r, level), copy = JSON.parse(JSON.stringify(m)); // as sent over the network
    let v, err; try { v = answer(id, copy.piece, copy.clue); } catch (e) { err = e.message; }
    if (err || !right(id, m.answer, v)) { if (bad++ < 6) console.log('BAD', id, level, err || '', JSON.stringify(m), 'solver:', JSON.stringify(v)); }
  }
  console.log(bad ? `${bad} wrong puzzles` : `Puzzles ok: ${Object.keys(P).length} kinds, 3 levels, 1500 times each`); return !bad;
}
if (import.meta.url === `file://${process.argv[1]}`) process.exit(run() ? 0 : 1);

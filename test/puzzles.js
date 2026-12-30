// Every puzzle, every level, many times: does the rule really lead to the answer? Uses only what the two players can see.
import { rng } from '../games/bom/logic.js';
import fs from 'node:fs';
const dir = new URL('../games/bom/puzzles/', import.meta.url), P = {};
for (const f of fs.readdirSync(dir)) P[f.slice(0, -3)] = (await import(new URL(f, dir))).default;
const h = (n) => ((((n - 1) % 12) + 12) % 12) + 1, num = (s) => +s.match(/\d+/)[0];
const NAMES = { mango: 'mango’s', citroen: 'citroenen', kers: 'kersen', peer: 'peren' }, WC = { rood: 'rode', geel: 'gele', blauw: 'blauwe', wit: 'witte', groen: 'groene' };
const D4 = [[0, -1], [1, 0], [0, 1], [-1, 0]], FN = { hart: 'hart', ster: 'ster', maan: 'maan', bel: 'bel', kroon: 'kroon', anker: 'anker', druppel: 'druppel', bliksem: 'bliksem' };
const solve = {
  pipes(p, c) {
    const L = { blauw: 'Blauw', groen: 'Groen', roze: 'Roze', geel: 'Geel' }, goal = 'ABCD'.indexOf(c.rules.find((x) => x[0] === L[p.l])[1].at(-1));
    const go = (x, y, from, used, rot) => { if (x > 3) return y === goal ? rot : null; if (x < 0 || y < 0 || y > 3) return null; const i = y * 4 + x; if (used.has(i)) return null; for (let q = 0; q < 4; q++) { const e = p.t[i] === 'I' ? [q % 2, (q % 2) + 2] : [q, (q + 1) % 4]; if (!e.includes(from)) continue; const o = e[0] === from ? e[1] : e[0], r = [...rot]; r[i] = q; const z = go(x + D4[o][0], y + D4[o][1], (o + 2) % 4, new Set([...used, i]), r); if (z) return z; } return null; };
    return go(0, p.s, 3, new Set(), p.rot);
  },
  panel(p, c) { const d = +p.serial.at(-1), t = c.rules.find(([a]) => (a === 'Even' ? d % 2 === 0 : a === 'Oneven' ? d % 2 === 1 : d >= +a[0] && d <= +a.at(-1)))[1], [on, s] = t.split(', schuif op '), l = on.match(/\d/g).map(Number); return [...Array.from({ length: p.n }, (_, i) => +l.includes(i + 1)), +s]; },
  spot: (p, c) => p.v.map((x, i) => (x !== c.v[i] ? i : -1)).filter((i) => i >= 0),
  fuses(p, c) { const K = { rood: 'rode', blauw: 'blauwe', geel: 'gele', groen: 'groene' }, n = p.f.filter((x) => K[x.c] === c.ask).length, t = c.rules[n - 1][1]; if (t.includes('die met')) { const s = p.f.filter((x) => t.split(' ').at(-2) === FN[x.s]); if (s.length !== 1) throw Error('sign not unique'); return p.f.indexOf(s[0]); } const k = Object.keys(K).find((x) => t.includes(K[x])), l = p.f.filter((x) => !k || x.c === k).sort((a, b) => a.n - b.n); return p.f.indexOf(t.includes('hoogste') ? l.at(-1) : l[0]); },
  radar(p, c) { const N = { driehoek: 'driehoeken', vierkant: 'vierkanten', rondje: 'rondjes', kruis: 'kruisjes' }, t = c.rules[p.b.length <= num(c.rules[0][0]) ? 0 : 1][1], l = p.b.map((x, i) => (t.endsWith(N[x[0]]) ? i : -1)).filter((i) => i >= 0); if (l.length !== p.m) throw Error('count'); return l; },
  cipher(p, c) { const w = p.g.map((i) => 'ABCDEFGHIJKLMNOPQR'[i]).join(''); if ([...w].some((x) => !c.ls.includes(x) || !p.ls.includes(x)) || p.g.includes(-1)) throw Error('letter missing'); return w; },
  codebreaker: (p, c) => c.code,
  batteries(p, c) { for (let m = 1; m < 64; m++) { const on = p.b.map((_, i) => (m >> i) & 1); if (on.reduce((q, x, i) => q + x * c.v[p.b[i]], 0) === p.t) return on; } },
  sudoku(p, c) { const v = p.v.map((x, i) => x || c.v[i]), i = p.star, no = new Set(v.filter((x, j) => x && j !== i && (j % 4 === i % 4 || j >> 2 === i >> 2 || ((j % 4) >> 1 === (i % 4) >> 1 && j >> 3 === i >> 3)))), ok = [1, 2, 3, 4].filter((x) => !no.has(x)); if (ok.length !== 1) throw Error('not unique'); return ok[0]; },
  nightvision(p, c) { const L = { groen: 'Groen', rood: 'Rood', blauw: 'Blauw', paars: 'Paars' }, N = { sleutel1: '1 tand', sleutel2: '2 tanden', sleutel3: '3 tanden', schroef: 'schroevendraaier', hamer: 'hamer', tandwiel: 'tandwiel', schaar: 'schaar', batterij: 'batterij', lamp: 'lampje' }; if (new Set(p.ls).size !== p.ls.length) throw Error('same lamp twice'); return p.ls.map((q) => { const l = p.o.filter((x) => c.rules.find((y) => y[0] === L[q])[1].endsWith(N[x[0]])); if (l.length !== 1) throw Error('object'); return l[0][0]; }); },
  fruit(p, c) { const t = c.rules.find((x) => x[0] === p.tag)[1], hit = p.items.filter((i) => t.includes(NAMES[i])).length; return t.includes('behalve') ? p.items.length - hit : t.includes('keer 2') ? hit * 2 : hit; },
  wires(p, c) { const k = p.wires.filter((w) => WC[w] === c.ask).length, t = c.rules[k - 1][1], n = p.wires.length; const col = Object.keys(WC).find((x) => new RegExp(`\\b${WC[x]}\\b`).test(t)); let m; if (/draad (onder|boven) de/.test(t)) return p.wires.indexOf(col) + (t.includes('onder') ? 1 : -1); if (col) return t.includes('bovenste') ? p.wires.indexOf(col) : p.wires.lastIndexOf(col); if (t.includes('onderste')) return n - 1; return ['bovenste', 'tweede', 'derde', 'vierde', 'vijfde', 'zesde'].findIndex((w) => t.includes(w)); },
  beeps(p, c) { const n = c.long ? p.beeps.filter(Boolean).length : p.beeps.length, t = c.rules[n <= num(c.rules[0][0]) ? 0 : 1][1]; return t.includes('seconden') ? 'hold' : t.includes('2 keer') ? n * 2 : t.includes('vaker') ? n + 1 : t.includes('minder') ? n - 1 : n; },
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

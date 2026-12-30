import { el, main, note, tiles } from '../kit.js';
const LIQ = { blauw: ['Blauw', '#5AA9FF'], groen: ['Groen', '#4CCB84'], roze: ['Roze', '#FF8CC0'], geel: ['Geel', '#FFD84A'] };
const D = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // up, right, down, left
const ends = (t, rot) => (t === 'I' ? [rot % 2, (rot % 2) + 2] : [rot % 4, (rot + 1) % 4]);
// Follow the water: 4 by 4 pipes, in on the left at row s. exit = row on the right, or -1
export function flow(t, rot, s) {
  let x = 0, y = s, from = 3; const path = [];
  for (;;) {
    const i = y * 4 + x, e = ends(t[i], rot[i]);
    if (!e.includes(from) || path.includes(i)) return { path, exit: -1 };
    path.push(i); const out = e[0] === from ? e[1] : e[0]; x += D[out][0]; y += D[out][1];
    if (x > 3) return { path, exit: y };
    if (x < 0 || y < 0 || y > 3) return { path, exit: -1 };
    from = (out + 2) % 4;
  }
}
export default {
  title: 'Leidingen',
  make(r, level) {
    const ls = r.some(Object.keys(LIQ), level === 1 ? 2 : 3), ex = r.some([0, 1, 2, 3], ls.length), k = r.int(0, ls.length - 1), goal = ex[k], s = r.int(0, 3), min = [5, 6, 8][level - 1];
    let path; const walk = (p) => { const [x, y] = p.at(-1); if (x === 3 && y === goal && p.length >= min && r.chance(0.7)) return p; for (const [a, b] of r.shuffle([...D])) { const q = [x + a, y + b]; if (q[0] < 0 || q[1] < 0 || q[0] > 3 || q[1] > 3 || p.some((c) => c[0] === q[0] && c[1] === q[1])) continue; const o = walk([...p, q]); if (o) return o; } return null; };
    do { path = walk([[0, s]]); } while (!path);
    const t = Array.from({ length: 16 }, () => (r.chance(0.6) ? 'L' : 'I')), full = [[-1, s], ...path, [4, goal]];
    path.forEach(([x, y], i) => { const [a, b] = full[i], [c, d] = full[i + 2]; t[y * 4 + x] = a === c || b === d ? 'I' : 'L'; });
    let rot; do { rot = t.map(() => r.int(0, 3)); } while (flow(t, rot, s).exit >= 0);
    return { piece: { t, rot, s, l: ls[k] }, clue: { rules: ls.map((l, i) => [LIQ[l][0], `Naar uitgang ${'ABCD'[ex[i]]}`]) }, answer: { t, s, goal } };
  },
  check: (a, v) => Array.isArray(v) && v.length === 16 && v.every(Number.isInteger) && flow(a.t, v, a.s).exit === a.goal,
  piece(p, ui) {
    const rot = [...p.rot], c = LIQ[p.l][1], svg = el(`<svg class="art" viewBox="0 0 334 248" role="group" aria-label="Buizen, de vloeistof is ${p.l}"><path d="M0 ${31 + p.s * 62}H46" stroke="#8D97B8" stroke-width="24"/><path d="M0 ${31 + p.s * 62}H46" stroke="${c}" stroke-width="13"/>${p.t.map((t, i) => `<g class="tap" data-i="${i}" transform="translate(${44 + (i % 4) * 62} ${(i >> 2) * 62})"><rect x="1.5" y="1.5" width="59" height="59" rx="10" fill="var(--dim)"/><g class="pr" fill="none" stroke-linejoin="round"><path d="${t === 'I' ? 'M31 0V62' : 'M31 0V31H62'}" stroke="#8D97B8" stroke-width="24"/><path class="w" d="${t === 'I' ? 'M31 0V62' : 'M31 0V31H62'}" stroke-width="13"/></g></g>`).join('')}${[0, 1, 2, 3].map((y) => `<text x="317" y="${42 + y * 62}" text-anchor="middle" font-family="Big Shoulders Display" font-weight="900" font-size="31" fill="#F3F1E7">${'ABCD'[y]}</text>`).join('')}</svg>`);
    const gs = svg.querySelectorAll('.tap'), draw = () => { const f = flow(p.t, rot, p.s); gs.forEach((g, i) => { g.querySelector('.pr').style.transform = `rotate(${rot[i] * 90}deg)`; g.querySelector('.w').setAttribute('stroke', f.path.includes(i) ? c : '#10131F'); }); return f; };
    gs.forEach((g, i) => { g.onclick = () => { rot[i]++; draw(); }; });
    const go = main('Open de kraan'); go.onclick = () => { if (draw().exit < 0) ui.hint('Het koelwater komt nog nergens uit'); else ui.submit(rot); };
    draw(); ui.root.append(svg, el(note('Tik op de buizen om ze te draaien. <b>Welke uitgang heb je nodig?</b>')), go);
  },
  clue: (c) => ({ ask: 'Vraag: welke kleur heeft je koelwater?', html: tiles(c.rules, c.rules.length > 2 ? 1 : 2) }),
};

import { el, icon, ICON, tone } from '../kit.js';
const L = 'ABCDEF';
function carve(r, n) {
  const open = new Set(), seen = new Set(['0,0']), st = [[0, 0]], key = (a, b) => (a[0] + a[1] * n < b[0] + b[1] * n ? `${a}|${b}` : `${b}|${a}`);
  while (st.length) {
    const [x, y] = st.at(-1), nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [x + a, y + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n && !seen.has(`${a},${b}`));
    if (!nb.length) { st.pop(); continue; }
    const q = r.pick(nb); open.add(key([x, y], q)); seen.add(`${q}`); st.push(q);
  }
  const walls = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (x < n - 1 && !open.has(key([x, y], [x + 1, y]))) walls.push(`${x}${y}v`); if (y < n - 1 && !open.has(key([x, y], [x, y + 1]))) walls.push(`${x}${y}h`); }
  return walls;
}
export const wallBetween = (x, y, dx, dy) => (dx ? `${Math.min(x, x + dx)}${y}v` : `${x}${Math.min(y, y + dy)}h`);
function far(walls, n, s) {
  const d = { [s]: 0 }, q = [s];
  for (const [x, y] of q) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = [x + a, y + b]; if (p.some((v) => v < 0 || v >= n) || walls.includes(wallBetween(x, y, a, b)) || p in d) continue; d[p] = d[[x, y]] + 1; q.push(p); }
  return d;
}
export default {
  title: 'Doolhof',
  make(r, level) {
    const n = level === 3 ? 6 : 5, lo = [6, 8, 10][level - 1], hi = [10, 13, 17][level - 1];
    for (;;) {
      const walls = carve(r, n), s = [r.int(0, n - 1), r.int(0, n - 1)], ok = Object.entries(far(walls, n, s)).filter(([, d]) => d >= lo && d <= hi);
      if (ok.length) { const f = r.pick(ok)[0].split(',').map(Number); return { piece: { n, walls, s, f, back: level > 1 }, clue: { n, walls, f }, answer: 'vlag' }; }
    }
  },
  piece(p, ui) {
    const n = p.n, c = 270 / n, X = 34, Y = 28, mid = (v) => c * v + c / 2; let [x, y] = p.s, busy = false;
    const svg = el(`<svg class="art" viewBox="0 0 310 302" role="img" aria-label="Doolhof zonder zichtbare muren"><g font-family="Barlow" font-weight="700" font-size="20" fill="var(--soft)" text-anchor="middle">${[...Array(n).keys()].map((i) => `<text x="${X + mid(i)}" y="19">${L[i]}</text><text x="16" y="${Y + mid(i) + 7}">${i + 1}</text>`).join('')}</g>${[...Array(n * n).keys()].map((i) => `<rect x="${X + c * (i % n) + 3}" y="${Y + c * Math.floor(i / n) + 3}" width="${c - 6}" height="${c - 6}" rx="10" fill="var(--dim)"/>`).join('')}<g transform="translate(${X + mid(p.f[0])} ${Y + mid(p.f[1])})"><path d="M-8 15V-15L14 -7L-8 1" fill="#F4C95D" stroke="#F4C95D" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g><circle r="${c * 0.29}" fill="#fff"/></svg>`);
    const dot = svg.lastChild, draw = () => { dot.setAttribute('cx', X + mid(x)); dot.setAttribute('cy', Y + mid(y)); };
    let t; const move = (a, b) => {
      if (busy) return; const nx = x + a, ny = y + b;
      if (nx < 0 || ny < 0 || nx >= n || ny >= n || p.walls.includes(wallBetween(x, y, a, b))) {
        dot.setAttribute('fill', '#FF5A47'); tone(140, 90, 0, 0.2, 'square', 0.25); ui.buzz(80); busy = true;
        t = setTimeout(() => { dot.setAttribute('fill', '#fff'); if (p.back) [x, y] = p.s; busy = false; draw(); }, 450); return;
      }
      x = nx; y = ny; draw(); tone(600, 700, 0, 0.06, 'sine', 0.15);
      if (x === p.f[0] && y === p.f[1]) ui.submit('vlag');
    };
    const row = el('<div class="row" style="grid-template-columns:repeat(4,minmax(0,1fr))"></div>');
    for (const [k, a, b, l] of [['left', -1, 0, 'Links'], ['up', 0, -1, 'Omhoog'], ['down', 0, 1, 'Omlaag'], ['right', 1, 0, 'Rechts']]) { const e = el(`<button class="b1" aria-label="${l}">${icon(ICON[k], 32)}</button>`); e.onclick = () => move(a, b); row.append(e); }
    draw(); ui.root.append(svg, el(`<div class="note">${p.back ? 'Botsen? Dan begin je opnieuw!' : 'Ga naar de vlag. De muren zie je niet!'}</div>`), row);
    return () => clearTimeout(t);
  },
  clue(c) {
    const s = 110 / c.n, O = 16, w = c.walls.map((k) => (k[2] === 'v' ? `M${O + s * (+k[0] + 1)} ${O + s * +k[1]}v${s}` : `M${O + s * +k[0]} ${O + s * (+k[1] + 1)}h${s}`)).join('');
    return { ask: 'Vraag: waar is je stip? Loods hem naar de vlag.', side: `<svg width="156" height="156" viewBox="0 0 130 130" role="img" aria-label="Kaart met muren" style="flex:none"><g font-family="Barlow" font-weight="700" font-size="12" fill="#111A33" text-anchor="middle">${[...Array(c.n).keys()].map((i) => `<text x="${O + s * i + s / 2}" y="11">${L[i]}</text><text x="6" y="${O + s * i + s / 2 + 4}">${i + 1}</text>`).join('')}</g><rect x="${O}" y="${O}" width="110" height="110" fill="#FFE3A1"/><g transform="translate(${O + s * c.f[0] + s / 2} ${O + s * c.f[1] + s / 2}) scale(.4)"><path d="M-8 15V-15L14 -7L-8 1" fill="#C0392B" stroke="#C0392B" stroke-width="4"/></g><path d="M${O} ${O}H126V126H${O}Z${w}" fill="none" stroke="#111A33" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>` };
  },
};

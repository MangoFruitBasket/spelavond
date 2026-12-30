import { choices, el, note } from '../kit.js';
const ARM = { omhoog: [125, 175], heup: [62, -48], opzij: [90, 90], omlaag: [18, 6], spier: [90, 178] }, LEG = { recht: [7, 3], knie: [75, -15], wijd: [32, 26] };
function fig([la, ra, ll, rl], c) {
  const P = (x, y, a, l) => [x + l * Math.sin((a * Math.PI) / 180), y + l * Math.cos((a * Math.PI) / 180)]; let d = '';
  for (const [[a, b], y, l, s] of [[ARM[la], 32, 18, -1], [ARM[ra], 32, 18, 1], [LEG[ll], 60, 20, -1], [LEG[rl], 60, 20, 1]]) { const p = P(50, y, a * s, l), q = P(p[0], p[1], b * s, l); d += `M50 ${y}L${p.map((v) => v.toFixed(1)).join(' ')}L${q.map((v) => v.toFixed(1)).join(' ')}`; }
  return `<g fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M50 30V60${d}"/></g><circle cx="50" cy="14" r="11" fill="${c}"/>`;
}
export default {
  title: 'Standbeeld',
  make(r, level) {
    const arms = Object.keys(ARM), any = () => { const l = r.pick(['recht', 'wijd', 'knie']); return [r.pick(arms), r.pick(arms), ...(l === 'knie' ? r.shuffle(['recht', 'knie']) : [l, l])]; };
    const real = any(), k = level === 1 ? 3 : 4, all = [real], mirror = (x) => [x[1], x[0], x[3], x[2]].join(), seen = new Set([real.join(), mirror(real)]); // copying a pose mirrors it, so mirror images never appear together
    while (all.length < k) { const x = any(); if (level > 1) for (const i of r.some([0, 1, 2], 2)) { if (i < 2) x[i] = real[i]; else { x[2] = real[2]; x[3] = real[3]; } } if (seen.has(x.join())) continue; seen.add(x.join()); seen.add(mirror(x)); all.push(x); }
    const nums = r.some([1, 2, 3, 4, 5], k), list = r.shuffle(all.map((x, i) => ({ x, n: nums[i] })));
    return { piece: { x: real }, clue: { list }, answer: nums[0] };
  },
  piece(p, ui) {
    ui.root.append(el(`<div class="pan"><svg class="art" style="max-width:235px" viewBox="0 -4 100 108" role="img" aria-label="Een houding om na te doen">${fig(p.x, 'var(--col)')}</svg></div>`), el(note('Sta precies zo. Niet praten! Spiegelbeeld telt ook.')));
    choices(ui.root, ui, [1, 2, 3, 4, 5]);
  },
  clue: (c) => ({ ask: 'Zeg: doe je standbeeld eens! Dit is het nummer:', html: `<div class="tiles" style="grid-template-columns:repeat(${c.list.length},minmax(0,1fr))">${c.list.map((o) => `<div class="tile mid"><svg width="62" height="74" viewBox="4 -4 92 108">${fig(o.x, '#111A33')}</svg><b>${o.n}</b></div>`).join('')}</div>` }),
};

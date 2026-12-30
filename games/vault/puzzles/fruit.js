import { el, stepper, tiles } from '../kit.js';
const KIND = {
  mango: ['mango’s', '<path d="M-22 6C-26 -11 -8 -22 9 -18C26 -13 28 5 17 15C4 25 -18 21 -22 6Z" fill="#FFA23A"/><path d="M9 -18C26 -13 28 5 17 15C10 20 2 21 -5 20C8 13 14 -2 9 -18Z" fill="#EF5B45"/><path d="M4 -18C6 -28 16 -32 25 -29C22 -21 14 -17 4 -18Z" fill="#5FD69A"/>'],
  citroen: ['citroenen', '<path d="M-28 0C-22 -3 -19 -17 0 -17C19 -17 22 -3 28 0C22 3 19 17 0 17C-19 17 -22 3 -28 0Z" fill="#FFE94F"/>'],
  kers: ['kersen', '<path d="M-11 6C-8 -8 0 -18 8 -24C10 -12 12 -4 12 8" fill="none" stroke="#5FD69A" stroke-width="3.5" stroke-linecap="round"/><circle cx="-12" cy="11" r="11" fill="#E0245E"/><circle cx="13" cy="13" r="11" fill="#E0245E"/>'],
  peer: ['peren', '<path d="M0 -20C9 -20 9 -8 13 -1C22 14 12 24 0 24S-22 14 -13 -1C-9 -8 -9 -20 0 -20Z" fill="#A9D63F"/><path d="M0 -19C0 -25 3 -29 8 -30" fill="none" stroke="#C9792B" stroke-width="4" stroke-linecap="round"/>'],
};
const rays = (n, d) => Array.from({ length: n }, (_, i) => `<path d="${d}" transform="rotate(${(360 / n) * i})"/>`).join('');
const TAG = {
  zon: ['Een zon', `<circle r="11" fill="#C24A12"/><g stroke="#C24A12" stroke-width="4" stroke-linecap="round">${rays(8, 'M0 -17V-22')}</g>`],
  sneeuw: ['Een sneeuwvlok', `<g stroke="#2563C9" stroke-width="4" stroke-linecap="round" fill="none">${rays(6, 'M0 0V-21M-6 -18L0 -12L6 -18')}</g>`],
  wolk: ['Een wolk', '<path d="M-14 12A9 9 0 0 1 -14 -6A12 12 0 0 1 8 -11A11 11 0 0 1 15 12Z" fill="#5B6072"/>'],
  oog: ['Een oog', '<path d="M-22 0C-10 -16 10 -16 22 0C10 16 -10 16 -22 0Z" fill="none" stroke="#6B2FB3" stroke-width="4.5"/><circle r="7" fill="#6B2FB3"/>'],
};
export default {
  title: 'Fruit',
  make(r, level) {
    const kinds = r.some(Object.keys(KIND), level === 1 ? 3 : 4), n = level === 3 ? 19 : 14, items = [];
    kinds.forEach((k) => { items.push(k, k); });
    while (items.length < n) items.push(r.pick(kinds));
    r.shuffle(items);
    const count = (k) => items.filter((x) => x === k).length, N = (k) => KIND[k][0];
    const tags = r.some(Object.keys(TAG), level + 1), pairs = r.shuffle(kinds.flatMap((a) => kinds.filter((b) => b > a).map((b) => [a, b]))), ks = r.shuffle([...kinds]);
    const forms = r.shuffle([
      (i) => [`Tel alleen de ${N(ks[i % ks.length])}`, count(ks[i % ks.length])],
      (i) => [`Tel de ${N(ks[i % ks.length])}, keer 2`, count(ks[i % ks.length]) * 2],
      (i) => [`Tel de ${N(pairs[i % pairs.length][0])} en de ${N(pairs[i % pairs.length][1])}`, count(pairs[i % pairs.length][0]) + count(pairs[i % pairs.length][1])],
      (i) => [`Tel alles behalve de ${N(ks[i % ks.length])}`, n - count(ks[i % ks.length])],
    ]);
    const rules = tags.map((t, i) => ({ t, f: forms[i](i) })), real = r.pick(rules);
    return { piece: { items, tag: real.t, cols: level === 3 ? 5 : 5 }, clue: { rules: rules.map((x) => [x.t, x.f[0]]) }, answer: real.f[1] };
  },
  piece(p, ui) {
    const rows = Math.ceil((p.items.length + 1) / p.cols), H = rows * 74 + 16, at = (i) => [38 + 66 * (i % p.cols), 46 + 74 * Math.floor(i / p.cols)];
    const wob = (i, k) => ((i * 7919 + k * 104729) % 11) - 5, [tx, ty] = at(p.items.length);
    ui.root.append(el(`<svg class="art" viewBox="0 0 342 ${H}" role="img" aria-label="Een stapel fruit met een kaartje"><rect width="342" height="${H}" rx="24" fill="#000" fill-opacity=".45"/>${p.items.map((k, i) => { const [x, y] = at(i); return `<g transform="translate(${x + wob(i, 1)} ${y + wob(i, 2)}) rotate(${wob(i, 3) * 6}) scale(.92)">${KIND[k][1]}</g>`; }).join('')}<g transform="translate(${tx} ${ty}) rotate(6)"><rect x="-30" y="-34" width="60" height="66" rx="9" fill="#F3F1E7"/><circle cy="-27" r="3.5" fill="#111"/><g transform="translate(0 4)">${TAG[p.tag][1]}</g></g></svg>`));
    stepper(ui.root, ui, { min: 0, max: 40, start: 3 });
  },
  clue: (c) => ({ ask: 'Vraag: wat staat er op het kaartje?', html: tiles(c.rules.map(([t, f]) => [TAG[t][0], f]), c.rules.length > 2 ? 1 : 2) }),
};

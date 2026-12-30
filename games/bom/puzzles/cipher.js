import { el, main, note } from '../kit.js';
export const WORDS = [['MAAN', 'LAMP', 'HOND', 'KERK', 'DORP', 'BOOM', 'BLIK', 'RING', 'DEEG', 'KAAP', 'BANK', 'MELK'], ['KABEL', 'APPEL', 'MOLEN', 'LEPEL', 'KAMER', 'DEKEN', 'HAMER', 'PANDA', 'RADIO', 'PIANO', 'ANKER', 'KOGEL', 'EMMER', 'BLOEM', 'PAARD'], ['KOFFIE', 'KONIJN', 'KELDER', 'KOEKJE', 'BANAAN', 'AGENDA', 'MODDER', 'HANGER', 'KIKKER', 'BAKKER']];
// Curly signs in families: [line, dot, little stroke]. Each comes in four versions that look alike.
const FAM = [
  ['M8 31C6 8 33 6 33 21C33 33 17 33 17 23C17 17 25 17 25 22', '20 6', 'M4 14L11 19'],
  ['M10 7C31 7 7 21 22 21C36 21 31 37 13 32', '31 9', 'M8 20L14 26'],
  ['M5 28C14 3 25 3 20 18C15 33 34 35 34 13', '9 9', 'M22 37L30 38'],
  ['M19 35V18C19 7 7 7 7 17M19 23C30 23 35 15 30 6', '30 32', 'M12 30H26'],
  ['M8 10C20 1 35 12 22 20C9 28 22 39 33 30', '9 31', 'M27 6L35 5'],
  ['M6 12C13 26 27 26 34 12M20 23C12 30 18 38 28 34', '20 8', 'M6 28L12 34'],
  ['M12 35C3 18 15 3 26 9C35 15 24 27 16 20M26 27L34 35', '8 6', 'M27 34L34 27'],
  ['M6 24C11 5 20 5 20 20C20 35 29 35 34 16M20 20C27 20 28 10 23 7', '9 34', 'M30 36L37 32'],
];
// 0 plain, 1 mirrored, 2 with a dot, 3 mirrored with a stroke
const glyph = (id, col, w = 4) => { const [d, dot, dash] = FAM[id >> 2], v = id % 4, [x, y] = dot.split(' '); return `<svg viewBox="0 0 40 40" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g ${v % 2 ? 'transform="matrix(-1 0 0 1 40 0)"' : ''}><path d="${d}${v === 3 ? dash : ''}"/>${v === 2 ? `<circle cx="${x}" cy="${y}" r="2.6" fill="${col}" stroke="none"/>` : ''}</g></svg>`; };
export default {
  title: 'Geheimschrift',
  make(r, level) {
    const w = r.pick(WORDS[level - 1]), own = [...new Set(w)], ls = [...own, ...r.some([...'ABCDEFGHIJKLMNOPQR'].filter((c) => !own.includes(c)), 12 - own.length)].sort();
    // Few families means many look-alikes; which sign means which letter is new every time
    const fam = r.some([0, 1, 2, 3, 4, 5, 6, 7], [6, 4, 3][level - 1]), ids = r.some(fam.flatMap((f) => [0, 1, 2, 3].map((v) => f * 4 + v)), 12), of = Object.fromEntries(ls.map((l, i) => [l, ids[i]]));
    return { piece: { g: [...w].map((c) => of[c]), ls, first: level === 1 ? w[0] : '' }, clue: { ls: ls.map((l) => [l, of[l]]) }, answer: w };
  },
  piece(p, ui) {
    const n = p.g.length, w = Array(n).fill(''); if (p.first) w[0] = p.first;
    const box = el(`<div class="slots" style="grid-template-columns:repeat(${n},minmax(0,1fr))">${p.g.map((g) => `<button>${glyph(g, 'var(--col)', 3.6)}<b></b></button>`).join('')}</div>`), keys = el(`<div class="keys">${p.ls.map((c) => `<button class="b2">${c}</button>`).join('')}</div>`), go = main('Dit is het woord');
    const draw = () => [...box.children].forEach((b, i) => { b.lastChild.textContent = w[i]; b.classList.toggle('on', !!w[i]); b.setAttribute('aria-label', w[i] ? `Letter ${i + 1}: ${w[i]}, tik om te wissen` : `Letter ${i + 1}: leeg`); });
    [...box.children].forEach((b, i) => { b.onclick = () => { w[i] = ''; draw(); }; }); [...keys.children].forEach((b, i) => { b.onclick = () => { const k = w.indexOf(''); if (k >= 0) w[k] = p.ls[i]; draw(); }; });
    go.onclick = () => (w.includes('') ? ui.hint('Vul eerst alle letters in') : ui.submit(w.join('')));
    draw(); ui.root.append(box, keys, go, el(note('Beschrijf de tekens heel precies: krul, richting, stip of streepje?')));
  },
  clue: (c) => ({ ask: 'Zeg: beschrijf je tekens! Pas op, ze lijken op elkaar.', html: `<div class="alfa">${c.ls.map(([l, id]) => `<div class="tile">${glyph(id, '#111A33', 3.4)}<b>${l}</b></div>`).join('')}</div>` }),
};

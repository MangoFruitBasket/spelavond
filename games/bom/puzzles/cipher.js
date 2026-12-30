import { el, main, note } from '../kit.js';
// Words may only use the letters A to R
export const WORDS = [['MAAN', 'LAMP', 'HOND', 'KERK', 'DORP', 'BOOM', 'BLIK', 'RING', 'DEEG', 'KAAP', 'BANK', 'MELK'], ['KABEL', 'APPEL', 'MOLEN', 'LEPEL', 'KAMER', 'DEKEN', 'HAMER', 'PANDA', 'RADIO', 'PIANO', 'ANKER', 'KOGEL', 'EMMER', 'BLOEM', 'PAARD'], ['KOFFIE', 'KONIJN', 'KELDER', 'KOEKJE', 'BANAAN', 'AGENDA', 'MODDER', 'HANGER', 'KIKKER', 'BAKKER']];
const AR = 'ABCDEFGHIJKLMNOPQR';
const glyph = (c, col, w = 5) => { const i = AR.indexOf(c), q = i % 9, x = q % 3, y = Math.floor(q / 3); return `<svg viewBox="0 0 40 40" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="square" aria-hidden="true"><path d="${x > 0 ? 'M6 6V34' : ''}${x < 2 ? 'M34 6V34' : ''}${y > 0 ? 'M6 6H34' : ''}${y < 2 ? 'M6 34H34' : ''}"/>${i > 8 ? `<circle cx="20" cy="20" r="4" fill="${col}" stroke="none"/>` : ''}</svg>`; };
export default {
  title: 'Geheimschrift',
  make(r, level) {
    const w = r.pick(WORDS[level - 1]), own = [...new Set(w)], ls = [...own, ...r.some([...AR].filter((c) => !own.includes(c)), 12 - own.length)].sort();
    return { piece: { g: [...w].map((c) => AR.indexOf(c)), ls, first: level === 1 }, clue: { ls }, answer: w };
  },
  piece(p, ui) {
    const n = p.g.length, w = Array(n).fill(''); if (p.first) w[0] = AR[p.g[0]];
    const box = el(`<div class="slots" style="grid-template-columns:repeat(${n},minmax(0,1fr))">${p.g.map((g) => `<button>${glyph(AR[g], 'var(--col)', 5.5)}<b></b></button>`).join('')}</div>`), keys = el(`<div class="keys">${p.ls.map((c) => `<button class="b2">${c}</button>`).join('')}</div>`), go = main('Dit is het woord');
    const draw = () => [...box.children].forEach((b, i) => { b.lastChild.textContent = w[i]; b.classList.toggle('on', !!w[i]); b.setAttribute('aria-label', w[i] ? `Letter ${i + 1}: ${w[i]}, tik om te wissen` : `Letter ${i + 1}: leeg`); });
    [...box.children].forEach((b, i) => { b.onclick = () => { w[i] = ''; draw(); }; }); [...keys.children].forEach((b, i) => { b.onclick = () => { const k = w.indexOf(''); if (k >= 0) w[k] = p.ls[i]; draw(); }; });
    go.onclick = () => (w.includes('') ? ui.hint('Vul eerst alle letters in') : ui.submit(w.join('')));
    draw(); ui.root.append(box, keys, go, el(note('Beschrijf de tekens. Tik op een letter om hem te wissen.')));
  },
  clue: (c) => ({ ask: 'Zeg: beschrijf je tekens! Dit betekenen ze:', html: `<div class="alfa">${c.ls.map((l) => `<div class="tile">${glyph(l, '#111A33', 4.5)}<b>${l}</b></div>`).join('')}</div>` }),
};

import { choices, el, note } from '../kit.js';
const near = (i, j) => { const [a, b, c, d] = [i % 4, i >> 2, j % 4, j >> 2]; return i !== j && (a === c || b === d || (a >> 1 === c >> 1 && b >> 1 === d >> 1)); };
const board = (v, star) => `<div class="sud" role="img" aria-label="Vierkant van 4 bij 4">${v.map((x, i) => `<i class="${i === star ? 'ster' : ''}">${i === star ? '★' : x || ''}</i>`).join('')}</div>`;
export default {
  title: 'Halve sudoku',
  make(r, level) {
    const p = r.shuffle([1, 2, 3, 4]), sw = () => { const a = r.chance(0.5) ? [0, 1] : [1, 0], b = r.chance(0.5) ? [2, 3] : [3, 2]; return r.chance(0.5) ? [...a, ...b] : [...b, ...a]; }, base = [1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1], R = sw(), K = sw(), full = Array.from({ length: 16 }, (_, i) => p[base[R[i >> 2] * 4 + K[i % 4]] - 1]);
    for (;;) {
      const star = r.int(0, 15), who = full.map((_, i) => (i === star ? 2 : r.int(0, 1))), half = (w) => full.map((x, i) => (who[i] === w ? x : 0)), sees = (h) => new Set(h.filter((x, i) => x && near(i, star))).size, a = half(0), b = half(1);
      if (sees(a) > (level === 1 ? 2 : 1) + (level === 2 ? 1 : 0) || sees(b) > 2 || a.filter(Boolean).length < 6 || b.filter(Boolean).length < 6) continue;
      return { piece: { v: a, star }, clue: { v: b, star }, answer: full[star] };
    }
  },
  piece(p, ui) { ui.root.append(el(board(p.v, p.star)), el(note('<b>Dit is de helft. Iemand anders heeft de andere helft!</b> Elke rij, kolom en elk blok heeft 1, 2, 3 en 4. Wat hoort op de ster?'))); choices(ui.root, ui, [1, 2, 3, 4]); },
  clue: (c) => ({ ask: 'Jij hebt de ene helft, de ander de andere. Wat hoort op de ster?', side: board(c.v, c.star) }),
};

import { contour, el, melody, note, speaker, stepper } from '../kit.js';
const shape = (t) => t.slice(1).map((n, i) => Math.sign(n - t[i])).join();
export default {
  title: 'Neuriën',
  make(r, level) {
    const tunes = [], seen = new Set(), L = [5, 5, 6][level - 1], k = level === 1 ? 3 : 4;
    while (tunes.length < k) { const t = [r.pick([0, 2, 4, 7, 9])]; while (t.length < L) { const n = r.pick([0, 2, 4, 7, 9]); if (n !== t.at(-1)) t.push(n); } if (!seen.has(shape(t))) { seen.add(shape(t)); tunes.push(t); } }
    const nums = r.some([1, 2, 3, 4, 5, 6, 7, 8, 9], k), i = r.int(0, k - 1);
    return { piece: { t: tunes[i] }, clue: { tunes, nums }, answer: nums[i] };
  },
  piece(p, ui) {
    const pan = el(`<div class="pan">${contour(p.t, 300, 150, 15, 'var(--col)')}<button class="pill">${speaker}Speel het wijsje</button></div>`), d = pan.querySelectorAll('circle'); let ts = [];
    pan.querySelector('.pill').onclick = () => { ts.forEach(clearTimeout); melody(p.t); ts = p.t.map((_, i) => i).concat(p.t.length).map((i) => setTimeout(() => d.forEach((c, j) => c.setAttribute('fill', i === j ? '#F4C95D' : 'var(--col)')), i * 420)); };
    ui.root.append(pan, el(note('Neurie het hardop. Niets zeggen!'))); stepper(ui.root, ui, { min: 1, max: 9 });
    return () => ts.forEach(clearTimeout);
  },
  clue: (c) => ({ ask: 'Zeg: neurie je wijsje eens! Tik om te luisteren.', html: `<div class="tiles" style="grid-template-columns:repeat(${c.tunes.length},minmax(0,1fr))">${c.tunes.map((t, i) => `<button class="tile mid" data-i="${i}" aria-label="Speel wijsje ${i + 1}">${contour(t, 76, 38, 4.5, '#111A33')}<b>${c.nums[i]}</b></button>`).join('')}</div>`, bind: (root) => root.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => melody(c.tunes[b.dataset.i]); }) }),
};

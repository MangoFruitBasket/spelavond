import { el, INK, main, note } from '../kit.js';
const C = { rood: '#F0503C', blauw: '#5AA9FF', groen: '#4CCB84', geel: '#FFD84A' };
// Switch on batteries until together they are exactly the voltage you need
export default {
  title: 'Accu’s',
  make(r, level) {
    const cs = Object.keys(C), v = Object.fromEntries(r.some([[1, 2, 3, 5], [2, 3, 4, 5, 7], [3, 4, 6, 7, 9]][level - 1], 4).map((x, i) => [cs[i], x]));
    for (;;) { const b = Array.from({ length: 6 }, () => r.pick(cs)), on = r.some([0, 1, 2, 3, 4, 5], level === 1 ? 2 : 3), t = on.reduce((q, i) => q + v[b[i]], 0); if (new Set(b).size < 3 || new Set(on.map((i) => b[i])).size < 2) continue; return { piece: { b, t }, clue: { v }, answer: { b, t, v } }; }
  },
  check: (a, on) => Array.isArray(on) && on.length === a.b.length && on.every((x) => x === 0 || x === 1) && on.reduce((q, x, i) => q + x * a.v[a.b[i]], 0) === a.t,
  piece(p, ui) {
    const on = p.b.map(() => 0), box = el('<div class="row" style="grid-template-columns:repeat(6,minmax(0,1fr))"></div>'), go = main('');
    const draw = () => { const n = on.filter(Boolean).length; go.textContent = n ? `Test ${n} ${n === 1 ? 'accu' : 'accu’s'}` : 'Kies accu’s'; };
    p.b.forEach((c, i) => { const b = el(`<button class="accu" aria-pressed="false" aria-label="Accu ${i + 1}, ${c}"><svg viewBox="0 0 56 120" aria-hidden="true"><rect x="19" y="4" width="18" height="12" rx="3" fill="#C3C7D4"/><rect x="6" y="14" width="44" height="98" rx="9" fill="${C[c]}"/><path d="M6 40V23A9 9 0 0 1 15 14H41A9 9 0 0 1 50 23V40Z" fill="#C3C7D4"/><path d="M31 52L18 78H27L24 98L39 70H30Z" fill="${INK}"/></svg><span></span></button>`); const t = b.querySelector('span'), d = () => { b.setAttribute('aria-pressed', !!on[i]); t.textContent = on[i] ? 'aan' : 'uit'; draw(); }; b.onclick = () => { on[i] = 1 - on[i]; d(); }; d(); box.append(b); });
    go.onclick = () => (on.some(Boolean) ? ui.submit([...on]) : ui.hint('Zet eerst accu’s aan'));
    ui.root.append(el(`<div class="volt"><span>Samen precies</span><b>${p.t} VOLT</b></div>`), box, el(note('Zet accu’s aan die samen precies <b>' + p.t + ' volt</b> zijn. Iemand anders weet hoeveel volt elke kleur heeft.')), go);
  },
  clue: (c) => ({ ask: 'Vraag: welke kleuren zie je, en hoeveel volt moet het samen zijn?', html: `<div class="tiles" style="grid-template-columns:repeat(2,1fr)">${Object.entries(c.v).map(([k, n]) => `<div class="tile volt1"><i class="bol" style="background:${C[k]}"></i><span>${k}</span><b>${n} volt</b></div>`).join('')}</div><p class="extra">Tel de volts op tot het precies klopt.</p>` }),
};

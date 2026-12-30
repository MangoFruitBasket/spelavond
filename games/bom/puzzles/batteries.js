import { el, INK, main, note } from '../kit.js';
const C = { rood: '#F0503C', blauw: '#5AA9FF', groen: '#4CCB84', geel: '#FFD84A' };
export default {
  title: 'Accu’s',
  make(r, level) {
    const n = level === 1 ? 4 : 5, cs = Object.keys(C), v = Object.fromEntries(r.some([[1, 2, 3, 5], [1, 2, 4, 6, 7], [2, 3, 5, 7, 9]][level - 1], 4).map((x, i) => [cs[i], x]));
    for (;;) { const b = Array.from({ length: n }, () => r.pick(cs)), s = b.map(() => (r.chance(0.4) ? -1 : 1)), t = b.reduce((q, c, i) => q + v[c] * s[i], 0); if (new Set(b).size < 3 || t < 1 || s.every((x) => x > 0)) continue; return { piece: { b, t }, clue: { v }, answer: { b, t, v } }; }
  },
  check: (a, s) => Array.isArray(s) && s.length === a.b.length && s.every((x) => x === 1 || x === -1) && a.b.reduce((q, c, i) => q + a.v[c] * s[i], 0) === a.t,
  piece(p, ui) {
    const s = p.b.map(() => 1), box = el(`<div class="row" style="grid-template-columns:repeat(${p.b.length},minmax(0,1fr))"></div>`), go = main('Zet de stroom erop');
    p.b.forEach((c, i) => { const b = el(`<button class="accu"><svg viewBox="0 0 56 120" aria-hidden="true"><g class="om"><rect x="19" y="4" width="18" height="12" rx="3" fill="#C3C7D4"/><rect x="6" y="14" width="44" height="98" rx="9" fill="${C[c]}"/><path d="M6 40V23A9 9 0 0 1 15 14H41A9 9 0 0 1 50 23V40Z" fill="#C3C7D4"/></g><text x="28" text-anchor="middle" font-family="Big Shoulders Display" font-weight="900" font-size="40" fill="${INK}"></text></svg></button>`), t = b.querySelector('text'), draw = () => { b.querySelector('.om').style.transform = s[i] > 0 ? '' : 'rotate(180deg)'; t.textContent = s[i] > 0 ? '+' : '−'; t.setAttribute('y', s[i] > 0 ? 88 : 60); b.setAttribute('aria-label', `Accu ${i + 1}, ${c}, ${s[i] > 0 ? 'plus' : 'min'}`); }; b.onclick = () => { s[i] = -s[i]; draw(); }; draw(); box.append(b); });
    go.onclick = () => ui.submit([...s]);
    ui.root.append(el(`<div class="volt"><span>Maak precies</span><b>${p.t} VOLT</b></div>`), box, el(note('Tik op een accu om hem om te draaien.')), go);
  },
  clue: (c) => ({ ask: 'Vraag: welke kleuren heb je, en hoeveel volt moet het zijn?', html: `<div class="tiles" style="grid-template-columns:repeat(4,1fr)">${Object.entries(c.v).map(([k, n]) => `<div class="tile pic"><i class="bol" role="img" aria-label="${k}" style="background:${C[k]}"></i><b>${n}</b></div>`).join('')}</div><p class="extra">Omgekeerd? Dan gaat het eraf.</p>` }),
};

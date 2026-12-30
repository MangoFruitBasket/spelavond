import { el, main } from '../kit.js';
const IT = [
  ['oliebol', '<circle cx="30" cy="33" r="20" fill="#C9792B"/><path d="M14 24C20 12 40 12 46 24C40 30 36 24 30 29C24 24 20 31 14 24Z" fill="#fff"/><circle cx="24" cy="38" r="2.6" fill="#5A2E1A"/><circle cx="37" cy="40" r="2.6" fill="#5A2E1A"/>'],
  ['appelflap', '<path d="M6 48L30 10L54 48Z" fill="#E6A544" stroke="#E6A544" stroke-width="7" stroke-linejoin="round"/><path d="M20 38L28 26M31 40L38 29" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'],
  ['champagne', '<path d="M25 4H35V20C35 25 43 27 43 35V56H17V35C17 27 25 25 25 20Z" fill="#2F8F5B"/><path d="M25 4H35V15H25Z" fill="#F4C95D"/><rect x="17" y="36" width="26" height="12" fill="#F3F1E7"/>'],
];
export default {
  title: 'Oliebollenweegschaal',
  make(r, level) {
    const pools = [[2, 3, 5], [3, 4, 7, 5], [4, 6, 7, 9, 11]][level - 1], w = r.some(pools, 3), c = [r.int(1, 2), r.int(1, level > 1 ? 3 : 2), r.int(level > 1 ? 1 : 0, 2)];
    const target = w.reduce((s, x, i) => s + x * c[i], 0);
    return { piece: { target }, clue: { w }, answer: { w, target } };
  },
  check: (a, v) => Array.isArray(v) && v.length === 3 && v.every((x) => Number.isInteger(x) && x >= 0) && v.reduce((s, x, i) => s + x * a.w[i], 0) === a.target,
  piece(p, ui) {
    let c = [0, 0, 0];
    const pan = el(`<div class="pan"><div class="head">Maak precies ${p.target}</div><div class="row items" style="grid-template-columns:repeat(3,minmax(0,1fr))">${IT.map(([n, g]) => `<button class="b2" aria-label="Leg een ${n} erbij"><svg width="70" height="70" viewBox="0 0 60 60">${g}</svg><b>0</b></button>`).join('')}</div><div class="note">Tik om iets op de weegschaal te leggen.</div></div>`), bs = pan.querySelectorAll('.b2'), draw = () => bs.forEach((b, i) => { b.lastChild.textContent = c[i]; });
    bs.forEach((b, i) => { b.onclick = () => { c[i] = Math.min(9, c[i] + 1); draw(); }; });
    const row = el('<div class="step" style="grid-template-columns:108px minmax(0,1fr)"><button class="b2 txt">Leeg</button></div>'), go = main('Weeg het'); row.append(go);
    row.firstChild.onclick = () => { c = [0, 0, 0]; draw(); }; go.onclick = () => (c.some(Boolean) ? ui.submit(c) : ui.hint('Leg eerst iets op de weegschaal'));
    ui.root.append(pan, row);
  },
  clue: (c) => ({ ask: 'Vraag: welk gewicht heb je nodig? Dit weegt alles:', html: `<div class="tiles" style="grid-template-columns:repeat(3,1fr)">${IT.map(([n, g], i) => `<div class="tile pic"><svg width="42" height="42" viewBox="0 0 60 60" role="img" aria-label="${n}">${g}</svg><b>${c.w[i]}</b></div>`).join('')}</div>` }),
};

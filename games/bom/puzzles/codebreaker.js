import { el, note } from '../kit.js';
const C = [['Rood', '#F0503C'], ['Geel', '#FFD84A'], ['Blauw', '#5AA9FF'], ['Groen', '#4CCB84'], ['Wit', '#FFFFFF']];
const dot = (i) => `<i style="background:${i === undefined ? 'transparent' : C[i][1]}" ${i === undefined ? 'class="leeg"' : ''}></i>`;
export default {
  title: 'Kraak de code',
  make(r, level) { const n = level === 1 ? 3 : 4, k = level === 3 ? 5 : 4, code = Array.from({ length: n }, () => r.int(0, k - 1)); return { piece: { n, k }, clue: { code }, answer: code }; },
  piece(p, ui) {
    const tries = []; let now = [], busy = false; const rows = el('<div class="tries"></div>'), keys = el(`<div class="row" style="grid-template-columns:repeat(${p.k + 1},minmax(0,1fr))">${C.slice(0, p.k).map(([n, c]) => `<button class="b1 kl" aria-label="${n}" style="background:${c}"></button>`).join('')}<button class="b2 kl" aria-label="Wis de laatste">←</button></div>`);
    const draw = () => { rows.innerHTML = [...tries.slice(-3).map((t, i, l) => [tries.length - l.length + i + 1, t, 0]), [tries.length + 1, now, 1]].map(([n, t, a]) => `<div class="${a ? 'nu' : ''}"><b>${n}</b><span>${Array.from({ length: p.n }, (_, i) => dot(t[i])).join('')}</span></div>`).join(''); };
    [...keys.children].forEach((b, i) => { b.onclick = async () => { if (busy) return; if (i === p.k) now.pop(); else now.push(i); draw(); if (now.length < p.n) return; busy = true; const o = await ui.submit(now, { soft: true }); busy = false; if (o?.good) return; if (o?.good === false) { tries.push(now); ui.hint(`Poging ${tries.length}: hoeveel staan er goed?`); } now = []; draw(); }; });
    draw(); ui.root.append(rows, keys, el(note('Lees elke poging voor en vraag: hoeveel staan er goed? Proberen kost geen fout.')));
  },
  clue: (c) => ({ ask: 'Verklap de code niet! Zeg alleen hoeveel er op de goede plek staan.', html: `<div class="tile geheim"><span>Geheime code</span><span>${c.code.map((i) => dot(i)).join('')}</span></div><div class="woorden">${c.code.map((i) => C[i][0].toLowerCase()).join(', ')}</div>` }),
};

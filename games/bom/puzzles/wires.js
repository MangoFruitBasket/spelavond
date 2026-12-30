import { el, note, tiles } from '../kit.js';
const COL = { rood: ['rode', '#F0503C'], geel: ['gele', '#FFD84A'], blauw: ['blauwe', '#5AA9FF'], wit: ['witte', '#FFFFFF'], groen: ['groene', '#4CCB84'] };
const NTH = ['bovenste', 'tweede', 'derde', 'vierde', 'vijfde', 'zesde'];
export default {
  title: 'Draden',
  make(r, level) {
    const n = level + 3, ask = r.pick(Object.keys(COL)), others = Object.keys(COL).filter((c) => c !== ask), c = r.int(1, 3);
    const wires = r.shuffle([...Array(c).fill(ask), ...Array.from({ length: n - c }, () => r.pick(others))]);
    // All instructions that point at exactly one wire
    const valid = [['Knip de onderste draad', n - 1], ...NTH.slice(0, n - 1).map((w, i) => [`Knip de ${w} draad`, i]), [`Knip de bovenste ${COL[ask][0]} draad`, wires.indexOf(ask)], [`Knip de onderste ${COL[ask][0]} draad`, wires.lastIndexOf(ask)]];
    for (const o of others) { const i = wires.indexOf(o); if (i >= 0 && i === wires.lastIndexOf(o)) { if (i < n - 1) valid.push([`Knip de draad onder de ${COL[o][0]}`, i + 1]); if (i > 0) valid.push([`Knip de draad boven de ${COL[o][0]}`, i - 1]); } }
    const real = r.pick(level === 1 ? valid : valid.slice(2)), decoys = r.shuffle(valid.filter((v) => v[1] !== real[1]));
    const word = ['', 'Eén', 'Twee', 'Drie'], rules = [1, 2, 3].map((k) => [word[k], k === c ? real[0] : decoys.pop()[0]]);
    return { piece: { wires }, clue: { ask: COL[ask][0], rules }, answer: real[1] };
  },
  piece(p, ui) {
    const box = el('<div class="pan wires"></div>');
    p.wires.forEach((w, i) => {
      const c = COL[w][1], end = '<rect x="14" y="13" width="26" height="28" rx="6" fill="var(--soft)"/><rect x="302" y="13" width="26" height="28" rx="6" fill="var(--soft)"/>';
      const b = el(`<button aria-label="${COL[w][0]} draad, nummer ${i + 1}"><svg viewBox="0 0 342 54" preserveAspectRatio="none" fill="none"><path d="M30 27C110 2 220 52 312 27" stroke="${c}" stroke-width="13"/>${end}</svg></button>`);
      b.onclick = async () => {
        if (b.disabled) return;
        const out = await ui.submit(i); if (!out || out.wait && out.good === undefined) return;
        b.disabled = true;
        b.firstChild.innerHTML = `<path d="M30 27C70 14 105 14 138 34M204 14C240 38 280 36 312 27" stroke="${c}" stroke-width="13"/><path d="M138 34L150 43M204 14L193 6" stroke="#E8A65C" stroke-width="5" stroke-linecap="round"/>${end}`;
      };
      box.append(b);
    });
    ui.root.append(box, el(note('Tik op een draad om hem door te knippen. Vraag eerst rond!')));
  },
  clue: (c) => ({ ask: `Vraag: hoeveel ${c.ask} draden heb je?`, html: tiles(c.rules, 1) }),
};

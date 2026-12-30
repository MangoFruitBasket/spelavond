import { el, INK, note, SIGN, tiles } from '../kit.js';
import { SIGNS } from '../logic.js';
const COL = { rood: ['rode', '#F0503C'], blauw: ['blauwe', '#5AA9FF'], geel: ['gele', '#FFD84A'], groen: ['groene', '#4CCB84'] };
export default {
  title: 'Zekeringkast',
  make(r, level) {
    const n = level === 3 ? 9 : 6, ask = r.pick(Object.keys(COL)), rest = Object.keys(COL).filter((c) => c !== ask), c = r.int(1, 3), nums = r.some([5, 10, 15, 20, 25, 30, 35, 40, 45, 50], n), signs = r.shuffle([...Object.keys(SIGN), ...Object.keys(SIGN)].slice(0, Math.max(n, 8))).slice(0, n);
    const cs = r.shuffle([...Array(c).fill(ask), ...Array.from({ length: n - c }, () => r.pick(rest))]), f = cs.map((k, i) => ({ c: k, n: nums[i], s: signs[i] }));
    const by = (l, up) => f.indexOf([...l].sort((a, b) => (up ? b.n - a.n : a.n - b.n))[0]), valid = [['Trek de hoogste eruit', by(f, 1)], ['Trek de laagste eruit', by(f, 0)]];
    for (const k of Object.keys(COL)) { const l = f.filter((x) => x.c === k); if (l.length > 1) valid.push([`Trek de hoogste ${COL[k][0]} eruit`, by(l, 1)], [`Trek de laagste ${COL[k][0]} eruit`, by(l, 0)]); }
    f.forEach((x, i) => { if (f.filter((y) => y.s === x.s).length === 1) valid.push([`Trek die met ${SIGNS[x.s].join(' ')} eruit`, i]); });
    const real = r.pick(valid), other = r.shuffle(valid.filter((v) => v[1] !== real[1])), w = ['', 'Eén', 'Twee', 'Drie'];
    return { piece: { f }, clue: { ask: COL[ask][0], rules: [1, 2, 3].map((k) => [w[k], k === c ? real[0] : other.pop()[0]]) }, answer: f.indexOf(f[real[1]]) };
  },
  piece(p, ui) {
    const box = el(`<div class="pan fuses n${p.f.length}"></div>`);
    p.f.forEach((x, i) => { const b = el(`<button aria-label="${COL[x.c][0]} zekering ${x.n}, ${SIGNS[x.s][1]}"><svg viewBox="0 0 90 106"><rect x="38" y="2" width="14" height="102" fill="#8D97B8"/><g class="fz"><rect x="14" y="14" width="62" height="78" rx="12" fill="${COL[x.c][1]}"/><g transform="translate(19 13)" fill="${INK}">${SIGN[x.s]}</g><text x="45" y="84" text-anchor="middle" font-family="Big Shoulders Display" font-weight="900" font-size="30" fill="${INK}">${x.n}</text></g></svg></button>`); b.onclick = async () => { const o = await ui.submit(i); if (o?.good === false) { b.classList.add('uit'); b.disabled = true; } }; box.append(b); });
    ui.root.append(box, el(note('Trek één zekering eruit. Maar welke?')));
  },
  clue: (c) => ({ ask: `Vraag: hoeveel ${c.ask} zekeringen heb je?`, html: tiles(c.rules, 1) }),
};

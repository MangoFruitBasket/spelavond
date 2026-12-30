import { el, note, stepper, tiles } from '../kit.js';
const C = { rood: ['Rood', '#D8341F'], zwart: ['Zwart', '#111A33'], blauw: ['Blauw', '#2563C9'], groen: ['Groen', '#1E8F56'] };
const h = (n) => ((((n - 1) % 12) + 12) % 12) + 1;
export default {
  title: 'Kapotte klok',
  make(r, level) {
    const cs = r.some(Object.keys(C), level + 1), [k, k2] = r.some([1, 2, 3, 4, 5], 2), m = r.int(1, 5), ops = r.some([['De klok hangt op zijn kop', (n) => n, 1], [`De klok loopt ${k} uur voor`, (n) => h(n - k)], [`De klok loopt ${m} uur achter`, (n) => h(n + m)], [`De klok loopt ${k2} uur voor`, (n) => h(n - k2)]], cs.length);
    const i = r.int(0, cs.length - 1), n = r.int(1, 12), flip = !!ops[i][2]; // upside down: what you see is turned half a circle
    return { piece: { hour: n, flip, c: cs[i] }, clue: { rules: cs.map((c, j) => [C[c][0], ops[j][0]]) }, answer: ops[i][1](n) };
  },
  piece(p, ui) {
    const c = C[p.c][1], t = p.flip ? 180 : 0, ticks = Array.from({ length: 12 }, (_, i) => `<path d="M150 22V${i % 3 ? 34 : 42}" transform="rotate(${i * 30} 150 150)"/>`).join('');
    ui.root.append(el(`<svg class="art" style="max-width:270px" viewBox="0 0 300 300" role="img" aria-label="Klok zonder cijfers"><circle cx="150" cy="150" r="147" fill="var(--dim)"/><circle cx="150" cy="150" r="133" fill="#F3F1E7"/><g stroke="#111A33" stroke-width="7" stroke-linecap="round">${ticks}</g><g stroke="${c}" stroke-linecap="round"><path d="M150 150V54" stroke-width="9" transform="rotate(${t} 150 150)"/><path d="M150 150V90" stroke-width="16" transform="rotate(${p.hour * 30 + t} 150 150)"/></g><circle cx="150" cy="150" r="13" fill="${c}"/></svg>`), el(note('<b>Deze klok is kapot!</b> Vraag wat er mis is en zet hem op de echte tijd.')));
    stepper(ui.root, ui, { min: 1, max: 12, start: 12, wrap: true, label: (n) => `Echt: ${n} uur` });
  },
  clue: (c) => ({ ask: 'De klok is kapot. Vraag: welke kleur zijn de wijzers?', html: tiles(c.rules, c.rules.length > 2 ? 1 : 2) }),
};

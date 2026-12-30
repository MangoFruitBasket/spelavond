import { el, note, stepper, tiles, tone } from '../kit.js';
const h = (n) => ((((n - 1) % 12) + 12) % 12) + 1;
export default {
  title: 'Kluiskraker',
  make(r, level) {
    const odd = r.int(1, 11), a = r.int(2, 5), b = r.int(2, 5), up = r.chance(0.5), low = level > 1 && r.chance(0.5), first = low ? odd <= 6 : odd % 2 === 0;
    const go = (k, u) => `${k} ${u ? 'verder' : 'terug'} draaien en openen`;
    return { piece: { odd }, clue: { rules: [[low ? '1 tot en met 6' : 'Even getal', go(a, up)], [low ? '7 tot en met 12' : 'Oneven getal', go(b, !up)]] }, answer: h(odd + (first ? (up ? a : -a) : up ? -b : b)) };
  },
  piece(p, ui) {
    const svg = el(`<svg class="art" style="max-width:270px" viewBox="0 0 300 300" role="img" aria-label="Draaischijf"><circle class="ring" cx="150" cy="150" r="148" fill="var(--dim)"/><g class="turn" font-family="Big Shoulders Display" font-weight="800" font-size="30" fill="#F3F1E7" text-anchor="middle"><circle cx="150" cy="150" r="130" fill="#0B0B14"/>${Array.from({ length: 12 }, (_, i) => `<text x="150" y="60" transform="rotate(${i * 30} 150 150)">${i || 12}</text>`).join('')}<circle cx="150" cy="150" r="66" fill="var(--col)"/><circle cx="150" cy="150" r="44" fill="var(--bg)"/><path d="M150 92V108" stroke="var(--bg)" stroke-width="9" stroke-linecap="round"/></g><path d="M136 0H164L150 26Z" fill="#F4C95D"/></svg>`), ring = svg.querySelector('.ring'), g = svg.querySelector('.turn'); let a = 0;
    ui.root.append(svg, el(note('Draai en luister. Eén klik klinkt anders.')));
    stepper(ui.root, ui, { min: 1, max: 12, start: 12, wrap: true, icons: ['left', 'right'], names: ['Draai terug', 'Draai verder'], label: (n) => `Open op ${n}`, onChange: (n, d) => { a -= 30 * d; g.style.transform = `rotate(${a}deg)`; const o = n === p.odd; ring.setAttribute('fill', o ? '#F4C95D' : 'var(--dim)'); if (o) { tone(170, 60, 0, 0.3, 'square', 0.35); ui.buzz(60); } else tone(1500, 900, 0, 0.06, 'square', 0.15); } });
  },
  clue: (c) => ({ ask: 'Vraag: bij welk getal klinkt de klik anders?', html: tiles(c.rules) }),
};

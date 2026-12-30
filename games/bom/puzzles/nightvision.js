import { el, main, note, tiles } from '../kit.js';
const key = (n) => `<g transform="translate(-26 0)" fill="none" stroke="#F3F1E7" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><circle r="12"/><path d="M12 0H54M51 0V12${n > 1 ? 'M39 0V12' : ''}${n > 2 ? 'M27 0V12' : ''}"/></g>`;
const O = {
  sleutel1: ['de sleutel met 1 tand', key(1)], sleutel2: ['de sleutel met 2 tanden', key(2)], sleutel3: ['de sleutel met 3 tanden', key(3)],
  schroef: ['de schroevendraaier', '<g transform="rotate(40)"><rect x="-8" y="-32" width="16" height="32" rx="6" fill="#FF9A5C"/><path d="M0 0V32" stroke="#F3F1E7" stroke-width="7" stroke-linecap="round"/></g>'],
  hamer: ['de hamer', '<g transform="rotate(-30)"><path d="M0 -12V34" stroke="#D09A5C" stroke-width="9" stroke-linecap="round"/><rect x="-24" y="-28" width="46" height="18" rx="4" fill="#F3F1E7"/></g>'],
  tandwiel: ['het tandwiel', `<circle r="15" fill="none" stroke="#F3F1E7" stroke-width="10"/><g stroke="#F3F1E7" stroke-width="9">${Array.from({ length: 8 }, (_, i) => `<path d="M0 -19V-28" transform="rotate(${i * 45})"/>`).join('')}</g>`],
  schaar: ['de schaar', '<g fill="none" stroke="#F3F1E7" stroke-width="6" stroke-linecap="round"><path d="M-14 -28L10 12M14 -28L-10 12"/><circle cx="-15" cy="20" r="8"/><circle cx="15" cy="20" r="8"/></g>'],
  batterij: ['de batterij', '<rect x="-12" y="-24" width="24" height="50" rx="5" fill="#FF9A5C"/><rect x="-6" y="-31" width="12" height="8" fill="#F3F1E7"/><path d="M0 -10V8M-7 -1H7" stroke="#111" stroke-width="4"/>'],
  lamp: ['het lampje', '<circle cy="-8" r="19" fill="#FFE27A"/><path d="M-9 12H9V22H-9Z" fill="#F3F1E7"/>'],
};
const L = { groen: ['Groen', '#2B6B49', '#5FD69A'], rood: ['Rood', '#7A2A20', '#FF7A59'], blauw: ['Blauw', '#1F4A86', '#6FB4FF'] };
export default {
  title: 'Nachtkijker',
  make(r, level) {
    const n = [6, 8, 9][level - 1], ls = r.some(Object.keys(L), level === 1 ? 2 : 3), ids = r.some(Object.keys(O), n), goal = r.some(level === 3 ? [...ids].sort((a, b) => b.startsWith('sleutel') - a.startsWith('sleutel')).slice(0, 5) : ids, ls.length), k = r.int(0, ls.length - 1), cells = r.some([0, 1, 2, 3, 4, 5, 6, 7, 8], n);
    return { piece: { l: ls[k], o: ids.map((id, i) => [id, 62 + (cells[i] % 3) * 109 + r.int(-14, 14), 46 + Math.floor(cells[i] / 3) * 82 + r.int(-7, 7)]) }, clue: { rules: ls.map((l, i) => [L[l][0], `Zoek ${O[goal[i]][0]}`]) }, answer: goal[k] };
  },
  piece(p, ui) {
    const [, bg, ring] = L[p.l], id = `licht${Math.random().toString(36).slice(2)}`, all = p.o.map(([k, x, y]) => `<g transform="translate(${x} ${y})">${O[k][1]}</g>`).join('');
    const svg = el(`<svg class="art night" viewBox="0 0 342 256" role="img" aria-label="Donker beeld met een lichtplek"><defs><clipPath id="${id}"><circle r="46"/></clipPath></defs><rect width="342" height="256" rx="22" fill="#020604"/><g opacity=".035">${all}</g><g clip-path="url(#${id})"><rect width="342" height="256" fill="${bg}"/>${all}</g><circle class="rg" r="46" fill="none" stroke="${ring}" stroke-width="5"/></svg>`), cl = svg.querySelector('clipPath circle'), rg = svg.querySelector('.rg'), go = main('Pak dit'); let x = 171, y = 128;
    const draw = () => { for (const c of [cl, rg]) { c.setAttribute('cx', x); c.setAttribute('cy', y); } }, to = (e) => { const b = svg.getBoundingClientRect(); x = Math.max(10, Math.min(332, ((e.clientX - b.left) / b.width) * 342)); y = Math.max(10, Math.min(246, ((e.clientY - b.top) / b.height) * 256)); draw(); };
    svg.onpointerdown = (e) => { e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch {} to(e); }; svg.onpointermove = (e) => { if (e.buttons || e.pressure > 0) to(e); };
    go.onclick = () => { const d = p.o.map((o) => Math.hypot(o[1] - x, o[2] - y)), i = d.indexOf(Math.min(...d)); if (d[i] > 42) ui.hint('Hier ligt niets. Schijn ergens anders'); else ui.submit(p.o[i][0]); };
    draw(); ui.root.append(svg, el(note('Sleep het licht rond en leg het op wat je zoekt.')), go);
  },
  clue: (c) => ({ ask: 'Vraag: welke kleur heeft je lamp?', html: tiles(c.rules, 1) }),
};

import { el, main, note, tiles, tone } from '../kit.js';
const eye = (x, y, r = 4.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#111A33"/>`;
const line = (d, w = 3) => `<path d="${d}" fill="none" stroke="#111A33" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const A = {
  kat: ['de kat', `<path d="M18 48L16 14L40 27H60L84 14L82 48C84 72 68 84 50 84S16 72 18 48Z" fill="#FFA95A"/>${eye(37, 49)}${eye(63, 49)}<path d="M45 59H55L50 65Z" fill="#E0245E"/>${line('M50 65C49 72 40 73 38 68M50 65C51 72 60 73 62 68')}`, 'M8 34C40 34 60 6 95 6S150 50 182 50', () => { tone(520, 900, 0, 0.3, 'triangle', 0.35); tone(900, 420, 0.28, 0.5, 'triangle', 0.35); }],
  koe: ['de koe', `<path d="M24 24C14 22 10 14 12 8C20 10 30 14 32 22M76 24C86 22 90 14 88 8C80 10 70 14 68 22" fill="#E8D3A0"/><path d="M22 34L4 32C6 44 16 48 24 46M78 34L96 32C94 44 84 48 76 46" fill="#D9DCE6"/><rect x="22" y="18" width="56" height="62" rx="24" fill="#fff"/><path d="M52 18H58C70 18 78 28 78 40C78 50 60 52 55 42C52 34 50 26 52 18Z" fill="#3B3550"/>${eye(38, 42)}<circle cx="63" cy="42" r="4.5" fill="#fff"/><rect x="20" y="58" width="60" height="30" rx="15" fill="#FFA5B8"/>${eye(40, 72, 3.5)}${eye(60, 72, 3.5)}`, 'M8 14C30 14 36 44 70 44S150 40 182 40', () => tone(190, 115, 0, 1.2, 'sawtooth', 0.28)],
  eend: ['de eend', `<circle cx="50" cy="46" r="34" fill="#FFE04D"/>${eye(37, 40)}${eye(63, 40)}<path d="M26 60C36 50 64 50 74 60C78 66 62 78 50 78S22 66 26 60Z" fill="#FF8A2A"/>${line('M30 63C40 67 60 67 70 63')}`, 'M8 40L22 14L36 40M70 40L84 14L98 40M132 40L146 14L160 40', () => [0, 0.28, 0.56].forEach((s) => tone(420, 250, s, 0.18, 'sawtooth', 0.25))],
  hond: ['de hond', `<rect x="24" y="16" width="52" height="66" rx="25" fill="#C98A5E"/><path d="M28 18C12 16 8 34 12 54C18 60 28 52 28 38ZM72 18C88 16 92 34 88 54C82 60 72 52 72 38Z" fill="#7A4A2C"/>${eye(39, 42)}${eye(61, 42)}<ellipse cx="50" cy="57" rx="9" ry="6.5" fill="#111A33"/><path d="M44 68H56V76A6 6 0 0 1 44 76Z" fill="#FF7A9A"/>${line('M50 62V68M36 66C42 70 46 69 50 67C54 69 58 70 64 66')}`, 'M20 44V12L44 44M110 44V12L134 44', () => [0, 0.35].forEach((s) => tone(330, 130, s, 0.2, 'square', 0.25))],
  schaap: ['het schaap', `<path d="M31 46C16 42 8 50 10 58C20 62 30 58 34 52ZM69 46C84 42 92 50 90 58C80 62 70 58 66 52Z" fill="#6A6485"/><g fill="#F3F1E7"><circle cx="30" cy="26" r="15"/><circle cx="50" cy="20" r="16"/><circle cx="70" cy="26" r="15"/><circle cx="22" cy="44" r="13"/><circle cx="78" cy="44" r="13"/></g><path d="M30 32H70C72 60 64 84 50 84S28 60 30 32Z" fill="#4A4560"/><circle cx="41" cy="50" r="4.5" fill="#fff"/><circle cx="59" cy="50" r="4.5" fill="#fff"/><path d="M44 70C48 74 52 74 56 70" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`, 'M8 20L20 38L32 20L44 38L56 20L68 38L80 20L92 38L104 20L116 38L128 20L140 38L152 20', () => { for (let i = 0; i < 7; i++) tone(i % 2 ? 330 : 390, i % 2 ? 320 : 370, i * 0.11, 0.13, 'sawtooth', 0.22); }],
  varken: ['het varken', `<path d="M22 32L18 10L40 20ZM78 32L82 10L60 20Z" fill="#F07A9A"/><circle cx="50" cy="48" r="35" fill="#FFB0C4"/>${eye(36, 40)}${eye(64, 40)}<ellipse cx="50" cy="58" rx="16" ry="11" fill="#F07A9A"/>${eye(44, 58, 3.5)}${eye(56, 58, 3.5)}${line('M42 74C47 77 53 77 58 74')}`, 'M8 40C16 10 24 10 32 40M52 40C60 10 68 10 76 40M96 40C110 0 140 0 160 14', () => { [0, 0.22].forEach((s) => tone(110, 160, s, 0.16, 'sawtooth', 0.3)); tone(300, 900, 0.46, 0.35, 'sawtooth', 0.2); }],
};
export default {
  title: 'Dierenkoor',
  make(r, level) {
    const n = level === 3 ? 4 : 3, show = r.some(Object.keys(A), n), other = r.pick(Object.keys(A).filter((a) => !show.includes(a))), here = r.chance(0.65), s = here ? r.pick(show) : other, i = show.indexOf(s);
    const down = here ? i < n - 1 && (i === 0 || r.chance(0.5)) : r.chance(0.5), nth = r.int(0, n - 1), word = ['bovenste', ...(n === 4 ? ['tweede', 'derde'] : ['middelste']), 'onderste'];
    return { piece: { show }, clue: { rules: [[`Met ${A[s][0]}`, `Kies het dier ${down ? 'onder' : 'boven'} ${A[s][0]}`], [`Zonder ${A[s][0]}`, `Kies het ${word[nth]} dier`]] }, answer: here ? i + (down ? 1 : -1) : nth };
  },
  piece(p, ui) {
    const box = el('<div class="stack"></div>'), go = main('Kies dit dier'); let on = -1;
    p.show.forEach((a, i) => {
      const b = el(`<button class="animal" aria-label="Dier ${i + 1}"><svg width="64" height="62" viewBox="0 0 100 92">${A[a][1]}</svg><svg width="180" height="52" viewBox="0 0 190 56"><path d="${A[a][2]}" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`);
      b.onclick = () => { on = i; A[a][3](); [...box.children].forEach((x, j) => x.classList.toggle('on', j === i)); };
      box.append(b);
    });
    go.onclick = () => { if (on < 0) ui.hint('Tik eerst op een dier'); else ui.submit(on); };
    ui.root.append(box, el(note('Doe deze geluiden na. Zeg niet welk dier het is!')), go);
  },
  clue: (c) => ({ ask: 'Zeg: laat je dieren eens horen!', html: tiles(c.rules) }),
};

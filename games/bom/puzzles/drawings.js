import { el, note } from '../kit.js';
const S = [
  '<circle cx="30" cy="30" r="17"/><path d="M30 13V47M47 30H56M30 4V13"/>',
  '<path d="M12 46V22C12 10 30 10 30 22V38C30 50 48 50 48 38V14"/><circle cx="48" cy="9" r="3"/>',
  '<path d="M30 8L52 48H8ZM20 38H40"/><circle cx="30" cy="55" r="2"/>',
  '<path d="M32 30C32 26 26 26 26 31C26 39 40 39 40 29C40 17 18 17 18 32C18 48 48 50 50 28"/>',
  '<path d="M10 12L50 12L10 48L50 48M30 20V40"/>',
  '<path d="M14 10V50M14 20C40 8 48 26 30 30C48 34 44 54 14 42M50 14L56 8"/>',
  '<circle cx="19" cy="20" r="9"/><circle cx="41" cy="20" r="9"/><path d="M19 29C19 52 41 52 41 29M30 46V56"/>',
  '<path d="M30 6V54M12 18H48M18 32H42M24 46H36"/>',
  '<path d="M10 40C10 12 50 12 50 40M10 40H50M20 40V52M40 40V52"/>',
  '<rect x="12" y="12" width="36" height="36" rx="4"/><path d="M12 48L48 12M22 22V22.1M38 38V38.1"/>',
];
const draw = (i, c = 'currentColor') => `<svg viewBox="0 0 60 60" fill="none" stroke="${c}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">${S[i]}</svg>`;
export default {
  title: 'Tekeningen',
  make(r, level) {
    const order = r.some(S.map((_, i) => i), 4 + level), k = level === 1 ? 3 : 4, show = r.some(order, k);
    return { piece: { show }, clue: { order }, answer: order.filter((x) => show.includes(x)) };
  },
  piece(p, ui) {
    const box = el(`<div class="draws n${p.show.length}"></div>`); let seq = [];
    const paint = () => [...box.children].forEach((b, i) => { const at = seq.indexOf(p.show[i]); b.classList.toggle('on', at >= 0); b.lastChild.textContent = at < 0 ? '' : at + 1; });
    p.show.forEach((s, i) => { const b = el(`<button aria-label="Tekening ${i + 1}">${draw(s)}<i></i></button>`); b.onclick = async () => { if (seq.includes(s)) seq = seq.slice(0, seq.indexOf(s)); else seq.push(s); paint(); if (seq.length === p.show.length) { await ui.submit(seq); seq = []; paint(); } }; box.append(b); });
    ui.root.append(box, el(note('Beschrijf ze en druk in de goede volgorde. Nog eens tikken is terug.')));
  },
  clue: (c) => ({ ask: 'Vraag: hoe zien je tekeningen eruit? Druk ze in deze volgorde:', html: `<div class="tile line">${c.order.map((i) => draw(i, '#111A33')).join('')}</div>` }),
};

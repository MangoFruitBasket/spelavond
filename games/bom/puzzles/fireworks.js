import { el, speaker, tone } from '../kit.js';
const C = [['Rood', '#FF5A47'], ['Geel', '#FFD84A'], ['Blauw', '#5AA9FF'], ['Wit', '#FFFFFF']];
export default {
  title: 'Vuurwerk',
  make(r, level) {
    const seq = Array.from({ length: level + 2 }, () => r.int(0, 3)); let map; do { map = r.shuffle([0, 1, 2, 3]); } while (map.some((x, i) => x === i));
    return { piece: { seq }, clue: { map }, answer: seq.map((x) => map[x]) };
  },
  piece(p, ui) {
    const rays = Array.from({ length: 12 }, (_, i) => `<path d="M150 ${i % 2 ? 74 : 62}V${i % 2 ? 44 : 28}" transform="rotate(${i * 30} 150 100)"/>`).join('');
    const pan = el(`<div class="pan"><svg class="art" style="max-width:290px" viewBox="0 0 300 190" role="img" aria-label="Vuurpijl"><g class="burst" stroke="var(--dim)" fill="var(--dim)" stroke-width="9" stroke-linecap="round">${rays}<circle cx="150" cy="100" r="13"/></g></svg><button class="pill">${speaker}Steek ze aan</button></div>`), g = pan.querySelector('.burst'); let ts = [], seq = [];
    const col = (c) => { g.setAttribute('stroke', c); g.setAttribute('fill', c); };
    pan.querySelector('.pill').onclick = () => { ts.forEach(clearTimeout); ts = []; col('var(--dim)'); p.seq.forEach((c, i) => { const at = 300 + i * 1200; ts.push(setTimeout(() => tone(300, 1300, 0, 0.4, 'sine', 0.18), at), setTimeout(() => { tone(160, 45, 0, 0.35, 'square', 0.25); col(C[c][1]); }, at + 420), setTimeout(() => col('var(--dim)'), at + 1080)); }); };
    const dots = el('<div class="dots"></div>'), paint = () => { dots.innerHTML = p.seq.map((_, i) => `<i style="background:${seq[i] === undefined ? 'transparent' : C[seq[i]][1]}"></i>`).join(''); };
    const row = el('<div class="row" style="grid-template-columns:repeat(4,minmax(0,1fr))"></div>');
    C.forEach(([n, c], i) => { const b = el(`<button class="b1 sm" style="background:${c}">${n}</button>`); b.onclick = async () => { if (seq.length >= p.seq.length) return; seq.push(i); paint(); tone(500 + i * 90, 500 + i * 90, 0, 0.12, 'sine', 0.2); if (seq.length === p.seq.length) { await ui.submit(seq); setTimeout(() => { seq = []; paint(); }, 300); } }; row.append(b); });
    paint(); ui.root.append(pan, dots, row);
    return () => ts.forEach(clearTimeout);
  },
  clue: (c) => ({ ask: 'Vraag: welke kleuren zie je? Dit moet de ander indrukken:', html: `<div class="tiles" style="grid-template-columns:1fr 1fr">${c.map.map((to, i) => `<div class="tile swap"><i style="background:${C[i][1]}"></i>${C[i][0]} → ${C[to][0]}<i style="background:${C[to][1]}"></i></div>`).join('')}</div>` }),
};

import { el, main, note, tiles } from '../kit.js';
const Z = [['wit', '#FFFFFF', 0, 45], ['blauw', '#5AA9FF', 45, 90], ['geel', '#FFD84A', 90, 135], ['rood', '#FF5A47', 135, 181]];
const LAMP = { aan: ['Aan', '#FFE58A'], uit: ['Uit', '#2A2A33'], groen: ['Groen', '#4CCB84'], roze: ['Roze', '#FF8CC0'] };
export default {
  title: 'Drukmeter',
  make(r, level) {
    const ls = level === 1 ? ['aan', 'uit'] : r.some(['uit', 'groen', 'roze', 'aan'], 3), zs = level === 1 ? r.some([1, 2], 2) : r.shuffle([0, 1, 2]), i = r.int(0, ls.length - 1);
    return { piece: { lamp: ls[i], fast: [9, 13, 18][level - 1] }, clue: { rules: ls.map((l, j) => [LAMP[l][0], `Houd de naald in ${Z[zs[j]][0]}`]) }, answer: Z[zs[i]][0] };
  },
  piece(p, ui) {
    const pt = (a, r) => { const q = ((180 - a) * Math.PI) / 180; return `${(150 + r * Math.cos(q)).toFixed(1)} ${(160 - r * Math.sin(q)).toFixed(1)}`; };
    const pan = el(`<div class="pan"><svg class="art" viewBox="0 0 300 226" role="img" aria-label="Drukmeter met lamp"><g fill="none" stroke-width="34">${Z.map(([, c, a, b]) => `<path d="M${pt(a + (a ? 1 : 0), 118)}A118 118 0 0 1 ${pt(Math.min(180, b - 1), 118)}" stroke="${c}"/>`).join('')}</g><g class="needle"><path d="M142 160L150 66L158 160Z" fill="#F3F1E7"/></g><circle cx="150" cy="160" r="15" fill="#F3F1E7"/><circle cx="36" cy="202" r="17" fill="${LAMP[p.lamp][1]}" stroke="#8B8FA3" stroke-width="4"/><text x="64" y="209" font-family="Barlow" font-weight="700" font-size="19" fill="#F3F1E7">Lamp</text><text class="cnt" x="284" y="209" text-anchor="end" font-family="Barlow" font-weight="700" font-size="19" fill="#F3F1E7"></text></svg></div>`), nd = pan.querySelector('.needle'), cnt = pan.querySelector('.cnt'), go = main('Laat stoom af');
    let a = 160, zone = '', since = 0, sent = false, last = performance.now();
    const draw = () => nd.setAttribute('transform', `rotate(${(a - 90).toFixed(1)} 150 160)`);
    const t = setInterval(() => {
      const now = performance.now(); a = Math.min(176, a + (p.fast * Math.min(200, now - last)) / 1000); last = now; draw();
      const z = Z.find((q) => a >= q[2] && a < q[3])[0]; if (z !== zone) { zone = z; since = now; sent = false; }
      const s = (now - since) / 1000; cnt.textContent = z === 'rood' ? 'Te heet!' : `${Math.min(5, Math.floor(s))} van 5 sec`;
      if (s >= 5 && !sent && z !== 'rood') { sent = true; ui.submit(z, { soft: true }); }
    }, 60);
    go.onclick = () => { a = Math.max(4, a - 15); draw(); };
    draw(); ui.root.append(pan, go, el(note('De druk blijft stijgen. Houd de naald 5 tellen in de goede kleur.')));
    return () => clearInterval(t);
  },
  clue: (c) => ({ ask: `Vraag: ${c.rules.length > 2 ? 'welke kleur is je lamp, of is hij uit?' : 'is je lamp aan of uit?'}`, html: tiles(c.rules, c.rules.length > 2 ? 1 : 2) }),
};

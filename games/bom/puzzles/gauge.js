import { el, main, tiles } from '../kit.js';
const Z = [['wit', '#FFFFFF', 0, 36], ['blauw', '#5AA9FF', 36, 72], ['paars', '#B07CFF', 72, 108], ['geel', '#FFD84A', 108, 144], ['rood', '#FF5A47', 144, 181]];
const LAMP = { groen: ['Groen', '#4CCB84'], roze: ['Roze', '#FF8CC0'], oranje: ['Oranje', '#FF9A3C'], uit: ['Uit', '#2A2A33'] };
const HOLD = 4;
// No guessing: the lamp changes after every step, and you only hear at the end whether all of them were right
export default {
  title: 'Drukmeter',
  make(r, level) {
    const ls = r.some(Object.keys(LAMP), level === 1 ? 3 : 4), zs = r.shuffle([0, 1, 2, 3]), seq = r.some(ls, level === 1 ? 2 : 3);
    return { piece: { ls: seq, fast: [10, 13, 17][level - 1] }, clue: { rules: ls.map((l, j) => [LAMP[l][0], `Houd de naald in ${Z[zs[j]][0]}`]) }, answer: seq.map((l) => Z[zs[ls.indexOf(l)]][0]) };
  },
  piece(p, ui) {
    const pt = (a, r) => { const q = ((180 - a) * Math.PI) / 180; return `${(150 + r * Math.cos(q)).toFixed(1)} ${(160 - r * Math.sin(q)).toFixed(1)}`; };
    const pan = el(`<div class="pan"><svg class="art" viewBox="0 0 300 226" role="img" aria-label="Drukmeter met lamp"><g fill="none" stroke-width="34">${Z.map(([, c, a, b]) => `<path d="M${pt(a + (a ? 1 : 0), 118)}A118 118 0 0 1 ${pt(Math.min(180, b - 1), 118)}" stroke="${c}"/>`).join('')}</g><g class="needle"><path d="M142 160L150 66L158 160Z" fill="#F3F1E7"/></g><circle cx="150" cy="160" r="15" fill="#F3F1E7"/><circle class="lm" cx="36" cy="202" r="17" stroke="#8B8FA3" stroke-width="4"/><text class="ln" x="64" y="209" font-family="Barlow" font-weight="700" font-size="19" fill="#F3F1E7"></text><text class="cnt" x="284" y="209" text-anchor="end" font-family="Barlow" font-weight="700" font-size="19" fill="#F3F1E7"></text></svg></div>`), nd = pan.querySelector('.needle'), cnt = pan.querySelector('.cnt'), go = main('Laat stoom af'), info = el('<div class="note"></div>');
    let a = 160, zone = '', since = 0, got = [], used = false, last = performance.now();
    const draw = () => nd.setAttribute('transform', `rotate(${(a - 90).toFixed(1)} 150 160)`);
    const lamp = () => { const l = p.ls[Math.min(got.length, p.ls.length - 1)]; pan.querySelector('.lm').setAttribute('fill', LAMP[l][1]); pan.querySelector('.ln').textContent = `Lamp: ${LAMP[l][0].toLowerCase()}`; info.innerHTML = got.length ? `<b>Stap ${got.length} staat vast, je lamp is nu ${LAMP[l][0].toLowerCase()}!</b> Vraag opnieuw. Eén verkeerde kleur en je begint overnieuw.` : `Houd de naald ${HOLD} tellen in de goede kleur, ${p.ls.length} keer achter elkaar. De druk blijft stijgen!`; };
    const t = setInterval(() => {
      const now = performance.now(); a = Math.min(176, a + (p.fast * Math.min(200, now - last)) / 1000); last = now; draw();
      const z = Z.find((q) => a >= q[2] && a < q[3])[0]; if (z !== zone) { zone = z; since = now; used = false; }
      const s = (now - since) / 1000; cnt.textContent = z === 'rood' ? 'Te heet!' : used ? 'Vast!' : `${Math.min(HOLD, Math.floor(s))} van ${HOLD}`;
      if (s >= HOLD && !used && z !== 'rood') { used = true; got.push(z); ui.buzz(40); if (got.length === p.ls.length) { const v = got; got = []; ui.submit(v); } lamp(); }
    }, 60);
    go.onclick = () => { a = Math.max(4, a - 14); draw(); };
    draw(); lamp(); ui.root.append(pan, go, info);
    return () => clearInterval(t);
  },
  clue: (c) => ({ ask: 'Vraag: welke kleur is je lamp, of is hij uit? Hij verandert steeds!', html: tiles(c.rules, 1) }),
};

import { el, tiles } from '../kit.js';
const K = { goud: ['Goud', '#F4C95D', '#D9A93A'], zilver: ['Zilver', '#E4E8F2', '#A9B1C4'], rood: ['Rood', '#FF6B55', '#C23A28'] };
export default {
  title: 'Sleutel',
  make(r, level) {
    const ks = r.some(Object.keys(K), level === 1 ? 2 : 3), ds = r.some([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 3), rules = ks.map((k, i) => ({ k, dir: r.pick(['links', 'rechts']), d: ds[i] })), real = r.pick(rules);
    return { piece: { k: real.k }, clue: { rules }, answer: [real.dir, real.d] };
  },
  piece(p, ui) {
    const [, a, b] = K[p.k];
    const svg = el(`<svg class="art" style="max-width:270px" viewBox="0 0 300 300" role="img" aria-label="Sleutel in het slot"><circle cx="150" cy="150" r="146" fill="var(--dim)"/><circle cx="150" cy="150" r="126" fill="#000" fill-opacity=".6"/><g class="turn"><path d="M138 130H162V244H138ZM162 196H190V214H162ZM162 224H182V242H162Z" fill="${b}"/><circle cx="150" cy="98" r="48" fill="${a}"/><circle cx="150" cy="92" r="19" fill="#111"/></g></svg>`), key = svg.querySelector('.turn');
    const row = el('<div class="row" style="grid-template-columns:1fr 1fr"><button class="b1">Naar links</button><button class="b1">Naar rechts</button></div>'); let t;
    ['links', 'rechts'].forEach((d, i) => { row.children[i].onclick = async () => { const dg = ui.clock() % 10; key.style.transform = `rotate(${i ? 90 : -90}deg)`; const o = await ui.submit([d, dg]); if (!o?.good) t = setTimeout(() => { key.style.transform = ''; }, 500); }; });
    ui.root.append(svg, row, el('<div class="note">Let op de klok bovenin. Draai op het juiste moment!</div>'));
    return () => clearTimeout(t);
  },
  clue: (c) => ({ ask: 'Vraag: welke kleur is je sleutel?', html: tiles(c.rules.map((x) => [K[x.k][0], `Naar ${x.dir}, klok eindigt op ${x.d}`]), c.rules.length > 2 ? 1 : 2) }),
};

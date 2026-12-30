import { el, note, tiles, tone } from '../kit.js';
const KIND = { driehoek: ['driehoeken', '<path d="M0 -14L14 11H-14Z"/>'], vierkant: ['vierkanten', '<rect x="-12" y="-12" width="24" height="24" rx="2"/>'], rondje: ['rondjes', '<circle r="12.500"/>'], kruis: ['kruisjes', '<path d="M-10 -10L10 10M10 -10L-10 10" stroke="#F4C95D" stroke-width="8" stroke-linecap="round"/>'] };
export default {
  title: 'Radar',
  make(r, level) {
    const [a, b, x, y] = r.shuffle(Object.keys(KIND)), m = level === 3 ? 3 : 2, extra = r.int(1, 4), cut = 2 * m + 2, kinds = r.shuffle([...Array(m).fill(a), ...Array(m).fill(b), ...Array.from({ length: extra }, () => (level > 1 ? r.pick([x, y]) : x))]), at = [];
    while (at.length < kinds.length) { const w = r.int(0, 359), d = r.int(38, 108), q = [Math.round(130 + d * Math.sin((w * Math.PI) / 180)), Math.round(130 - d * Math.cos((w * Math.PI) / 180))]; if (at.every((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) > 36)) at.push(q); else if (r.chance(0.02)) at.length = 0; }
    const want = kinds.length <= cut ? a : b;
    return { piece: { b: kinds.map((k, i) => [k, ...at[i]]), m, sec: [5, 4, 3.4][level - 1] }, clue: { rules: [[`${cut} of minder`, `Tik de ${KIND[a][0]}`], [`${cut + 1} of meer`, `Tik de ${KIND[b][0]}`]] }, answer: kinds.map((k, i) => (k === want ? i : -1)).filter((i) => i >= 0) };
  },
  piece(p, ui) {
    const svg = el(`<svg class="art radar" viewBox="0 0 260 260" role="group" aria-label="Radarscherm"><circle cx="130" cy="130" r="128" fill="#020B0D" stroke="var(--dim)" stroke-width="4"/><g class="arm"><path d="M130 130L130 4A126 126 0 0 0 67 20.900Z" fill="var(--col)" fill-opacity=".3"/><path d="M130 130V5" stroke="var(--col)" stroke-width="5" stroke-linecap="round"/></g><g fill="none" stroke="var(--dim)" stroke-width="3" pointer-events="none"><circle cx="130" cy="130" r="86"/><circle cx="130" cy="130" r="44"/><path d="M130 4V256M4 130H256"/></g>${p.b.map(([k, x, y]) => `<g class="blip" fill="#F4C95D" transform="translate(${x} ${y})"><circle r="24" fill="transparent"/><g>${KIND[k][1]}</g></g>`).join('')}</svg>`), arm = svg.querySelector('.arm'), bs = [...svg.querySelectorAll('.blip')], ang = p.b.map(([, x, y]) => ((Math.atan2(x - 130, 130 - y) * 180) / Math.PI + 360) % 360), info = el('<div class="note"></div>');
    let hit = [], w = 0; const t0 = performance.now(), behind = (i) => (w - ang[i] + 360) % 360;
    const draw = () => { info.innerHTML = `<b>${hit.length} van ${p.m} geraakt.</b> Tik een vorm aan zodra de straal eroverheen gaat.`; };
    const t = setInterval(() => { w = (((performance.now() - t0) / 1000 / p.sec) * 360) % 360; arm.setAttribute('transform', `rotate(${w.toFixed(1)} 130 130)`); bs.forEach((b, i) => { b.lastChild.setAttribute('opacity', hit.includes(i) ? 1 : Math.max(0.4, 1 - behind(i) / 200).toFixed(2)); }); }, 33);
    bs.forEach((b, i) => { b.onpointerdown = async (e) => { e.preventDefault(); if (hit.includes(i)) return; const d = behind(i); if (d > 75 && d < 345) { tone(180, 140, 0, 0.12, 'square', 0.15); return ui.hint(d > 180 ? 'Te vroeg!' : 'Te laat!'); } hit.push(i); b.setAttribute('fill', '#5FD69A'); tone(1100, 900, 0, 0.12, 'sine', 0.25); ui.buzz(30); draw(); if (hit.length === p.m) { await ui.submit([...hit].sort((x, y) => x - y)); hit = []; bs.forEach((q) => q.setAttribute('fill', '#F4C95D')); draw(); } }; });
    draw(); ui.root.append(svg, info); return () => clearInterval(t);
  },
  clue: (c) => ({ ask: 'Vraag: hoeveel vormen zie je op je radar?', html: tiles(c.rules) }),
};

import { el, main, speaker, tiles, tone } from '../kit.js';
const OPS = { hold: ['Houd de knop 3 seconden vast', () => 'hold'], two: ['Tik 2 keer per piep', (n) => n * 2], more: ['Tik 1 keer vaker dan de piepjes', (n) => n + 1], same: ['Tik net zo vaak als de piepjes', (n) => n], less: ['Tik 1 keer minder dan de piepjes', (n) => n - 1] };
export default {
  title: 'Piepjes',
  make(r, level) {
    const long = level === 3, n = r.int(2, long ? 5 : level + 5), beeps = Array(n).fill(long ? 1 : 0);
    if (long) for (let i = r.int(2, 4); i > 0; i--) beeps.push(0);
    r.shuffle(beeps);
    const cut = r.int(3, 4), [a, b] = r.some(Object.keys(OPS), 2);
    return { piece: { beeps }, clue: { long, rules: [[`${cut} of minder`, OPS[a][0]], [`${cut + 1} of meer`, OPS[b][0]]] }, answer: OPS[n <= cut ? a : b][1](n) };
  },
  piece(p, ui) {
    const pan = el(`<div class="pan"><svg class="art" style="max-width:200px" viewBox="0 0 210 210" role="img" aria-label="Lamp die meeknippert"><circle cx="105" cy="105" r="101" fill="none" stroke="var(--dim)" stroke-width="5"/><circle cx="105" cy="105" r="83" fill="none" stroke="var(--dim)" stroke-width="7"/><circle class="lamp" cx="105" cy="105" r="62" fill="var(--dim)"/></svg><button class="pill">${speaker}Speel de piepjes</button></div>`);
    const lamp = pan.querySelector('.lamp'), rings = pan.querySelectorAll('circle'), lit = (on) => { lamp.setAttribute('fill', on ? 'var(--col)' : 'var(--dim)'); rings[1].setAttribute('stroke', on ? 'var(--col)' : 'var(--dim)'); };
    let timers = [], taps = 0, press = 0, done = false;
    pan.querySelector('.pill').onclick = () => {
      timers.forEach(clearTimeout); timers = []; lit(false);
      let t = 500;
      for (const b of p.beeps) { const len = b ? 750 : 250; timers.push(setTimeout(() => { tone(880, 880, 0, len / 1000, 'square', 0.12); lit(true); }, t), setTimeout(() => lit(false), t + len)); t += len + 400; }
    };
    const row = el('<div class="step" style="grid-template-columns:minmax(0,1fr) 108px"></div>'), tap = main(''), ok = el('<button class="b2 txt">Klaar</button>');
    const draw = () => { tap.innerHTML = `Tik of houd vast (${taps})`; };
    let holdT; const up = () => { clearTimeout(holdT); tap.classList.remove('charge'); if (press && !done) { taps++; draw(); } press = 0; };
    tap.classList.add('hold');
    tap.onpointerdown = (e) => { e.preventDefault(); done = false; press = 1; tap.classList.add('charge'); holdT = setTimeout(() => { done = true; tap.classList.remove('charge'); taps = 0; draw(); ui.submit('hold'); }, 3000); };
    tap.onpointerup = up; tap.onpointercancel = () => { clearTimeout(holdT); tap.classList.remove('charge'); press = 0; }; tap.onpointerleave = tap.onpointercancel;
    tap.onkeydown = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); taps++; draw(); } };
    ok.onclick = () => { ui.submit(taps); taps = 0; draw(); };
    draw(); row.append(tap, ok); ui.root.append(pan, row);
    return () => { timers.forEach(clearTimeout); clearTimeout(holdT); };
  },
  clue: (c) => ({ ask: c.long ? 'Vraag: hoeveel LANGE piepjes hoor je? Korte tellen niet.' : 'Vraag: hoeveel piepjes hoor je?', html: tiles(c.rules) }),
};

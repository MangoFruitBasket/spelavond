import { el, main, tiles } from '../kit.js';
const names = (on) => { const l = on.map((x, i) => (x ? i + 1 : 0)).filter(Boolean); return l.length === 1 ? `Alleen ${l[0]} aan` : `${l.slice(0, -1).join(', ')} en ${l.at(-1)} aan`; };
export default {
  title: 'Bedieningspaneel',
  make(r, level) {
    const n = level === 3 ? 4 : 3, cuts = level === 1 ? [['Even', (d) => d % 2 === 0], ['Oneven', (d) => d % 2 === 1]] : [['0 tot 3', (d) => d <= 3], ['4 tot 6', (d) => d >= 4 && d <= 6], ['7 tot 9', (d) => d >= 7]];
    const L = 'BDFGHKLMNPRTVXZ', d = r.int(0, 9), serial = `${r.pick([...L])}${r.pick([...L])}-${r.int(1, 9)}${d}`, seen = new Set(), sets = cuts.map(() => { let on, s; do { on = Array.from({ length: n }, () => r.int(0, 1)); s = r.int(1, 10); } while (!on.some(Boolean) || seen.has(on.join())); seen.add(on.join()); return [...on, s]; });
    return { piece: { serial, n }, clue: { even: level === 1, rules: cuts.map(([t], i) => [t, `${names(sets[i].slice(0, n))}, schuif op ${sets[i][n]}`]) }, answer: sets[cuts.findIndex((c) => c[1](d))] };
  },
  piece(p, ui) {
    const on = Array(p.n).fill(0), pan = el(`<div class="pan"><div class="serial"><span>Serienummer</span><b>${p.serial}</b></div><div class="sws">${on.map((_, i) => `<button class="sw" aria-pressed="false" aria-label="Schakelaar ${i + 1}"><i></i><b>${i + 1}</b></button>`).join('')}</div><label class="slide"><span>Schuif</span><input type="range" min="0" max="10" value="0" aria-label="Schuif"><b>0</b></label></div>`), sl = pan.querySelector('input'), go = main('Bevestig');
    pan.querySelectorAll('.sw').forEach((b, i) => { b.onclick = () => { on[i] = 1 - on[i]; b.setAttribute('aria-pressed', !!on[i]); }; });
    sl.oninput = () => { pan.querySelector('.slide b').textContent = sl.value; }; go.onclick = () => ui.submit([...on, +sl.value]);
    ui.root.append(pan, go);
  },
  clue: (c) => ({ ask: c.even ? 'Vraag: is het serienummer even of oneven?' : 'Vraag: op welk cijfer eindigt het serienummer?', html: tiles(c.rules, 1) }),
};

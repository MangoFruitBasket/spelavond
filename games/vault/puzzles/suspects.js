import { el, main, tiles } from '../kit.js';
const SKIN = ['#F2C39B', '#C98A5E', '#F7D3B3', '#8F5B3C'], HAIR = ['#5A2E1A', '#1E1A24', '#E58A2C', '#E9C64A', '#B9BCC9'], CLOTH = ['#3C7DE0', '#C0392B', '#2F9E6B', '#7B4FC9', '#E0245E'];
const NAME = ['bril', 'snor', 'hoed', 'strik'];
const face = ({ f: [g, m, h, b], s, k, c }) => {
  const hair = HAIR[k], cl = CLOTH[c], e = (x) => `<circle cx="${x}" cy="48" r="3.5" fill="#111A33"/>`;
  return `<path d="M22 42C20 18 34 12 50 12S80 18 78 42L76 54H24Z" fill="${hair}"/><rect x="25" y="24" width="50" height="58" rx="24" fill="${SKIN[s]}"/>${h ? `<path d="M28 28C28 6 72 6 72 28Z" fill="${cl}"/><rect x="16" y="24" width="68" height="8" rx="4" fill="${cl}"/>` : `<path d="M26 40C26 26 38 22 50 22S74 26 74 40C62 38 56 32 50 30C44 34 36 38 26 40Z" fill="${hair}"/>`}${e(40)}${e(60)}${g ? '<g fill="none" stroke="#111A33" stroke-width="3.5"><circle cx="39" cy="48" r="9"/><circle cx="61" cy="48" r="9"/><path d="M48 48H52"/></g>' : ''}${m ? '<path d="M50 60C44 55 34 58 31 66C39 69 46 68 50 64C54 68 61 69 69 66C66 58 56 55 50 60Z" fill="#111A33"/>' : ''}<path d="M43 72C47 76 53 76 57 72" fill="none" stroke="#7A2E22" stroke-width="3" stroke-linecap="round"/>${b ? '<path d="M50 87L34 79V95ZM50 87L66 79V95Z" fill="#FF4D6D" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>' : ''}`;
};
export default {
  title: 'Verdachten',
  make(r, level) {
    const F = level === 1 ? 3 : 4, all = Array.from({ length: 2 ** F }, (_, i) => [i & 1, (i >> 1) & 1, (i >> 2) & 1, (i >> 3) & 1]).map((x) => x.map(Number));
    let thief; do { thief = r.pick(all); } while (thief.every((x) => !x)); // at least one feature
    const rest = all.filter((x) => x.join() !== thief.join()), near = rest.filter((x) => x.filter((v, i) => v !== thief[i]).length === 1), fs = r.shuffle([...near, ...Array.from({ length: 8 }, () => r.pick(rest))].slice(0, 8));
    const people = r.shuffle([thief, ...fs].map((f) => ({ f, t: f === thief, s: r.int(0, 3), k: r.int(0, 4), c: r.int(0, 4) }))), names = NAME.slice(0, F);
    return { piece: { people: people.map(({ t, ...x }) => x) }, clue: { yes: names.filter((_, i) => thief[i]), no: names.filter((_, i) => !thief[i]) }, answer: people.findIndex((x) => x.t) };
  },
  piece(p, ui) {
    const box = el('<div class="faces"></div>'), go = main('Arresteer deze'); let on = -1;
    p.people.forEach((x, i) => { const b = el(`<button aria-label="Verdachte ${i + 1}"><svg viewBox="8 2 84 96">${face(x)}</svg></button>`); b.onclick = () => { on = i; [...box.children].forEach((y, j) => y.classList.toggle('on', i === j)); }; box.append(b); });
    go.onclick = () => { if (on < 0) ui.hint('Kies eerst een verdachte'); else ui.submit(on); };
    ui.root.append(box, go);
  },
  clue: (c) => ({ ask: 'Jij kent de dief. Zeg alleen ja of nee!', html: tiles([['Heeft wel', c.yes.join(', ') || 'niets'], ['Heeft geen', c.no.join(', ') || 'alles aanwezig']]) }),
};

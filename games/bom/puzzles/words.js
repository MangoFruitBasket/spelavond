import { choices, el, tiles } from '../kit.js';
// Add words freely: [word, [forbidden words]]. Words in one group look alike, that makes it hard.
export const GROUPS = [
  [['Sterretje', ['vuur', 'stokje', 'hand']], ['Vuurpijl', ['lucht', 'knal', 'stok']], ['Kaars', ['lont', 'licht', 'taart']], ['Kampvuur', ['hout', 'buiten', 'warm']], ['Lantaarn', ['licht', 'straat', 'paal']], ['Rotje', ['knal', 'klein', 'gooien']]],
  [['Oliebol', ['rond', 'frituur', 'krenten']], ['Appelflap', ['fruit', 'driehoek', 'bladerdeeg']], ['Donut', ['gat', 'rond', 'glazuur']], ['Pannenkoek', ['stroop', 'plat', 'bakken']], ['Wafel', ['ruitjes', 'ijzer', 'België']], ['Croissant', ['Frans', 'ontbijt', 'maan']]],
  [['Sneeuwpop', ['wortel', 'wit', 'bouwen']], ['Schaats', ['ijs', 'glijden', 'voet']], ['Slee', ['heuvel', 'glijden', 'kerstman']], ['IJspegel', ['hangen', 'punt', 'bevroren']], ['Muts', ['hoofd', 'wol', 'warm']], ['Handschoen', ['vinger', 'warm', 'winter']]],
  [['Champagne', ['drinken', 'bubbels', 'kurk']], ['Ballon', ['lucht', 'opblazen', 'knal']], ['Confetti', ['papier', 'gooien', 'klein']], ['Slinger', ['hangen', 'papier', 'versiering']], ['Toeter', ['blazen', 'geluid', 'mond']], ['Cadeau', ['jarig', 'papier', 'uitpakken']]],
  [['Fiets', ['wiel', 'trappen', 'bel']], ['Step', ['been', 'stuur', 'wiel']], ['Trein', ['rails', 'station', 'conducteur']], ['Bus', ['chauffeur', 'halte', 'groot']], ['Boot', ['water', 'varen', 'zeil']], ['Skateboard', ['plank', 'wiel', 'staan']]],
  [['Bank', ['zitten', 'woonkamer', 'geld']], ['Bed', ['slapen', 'liggen', 'kussen']], ['Stoel', ['zitten', 'poten', 'tafel']], ['Kast', ['deur', 'kleren', 'planken']], ['Tafel', ['eten', 'poten', 'stoel']], ['Hangmat', ['liggen', 'boom', 'slapen']]],
];
export default {
  title: 'Verboden woorden',
  make(r, level) {
    const ws = r.some(r.pick(GROUPS), [4, 5, 6][level - 1]), ls = r.shuffle('ABCDEF'.split('')).slice(0, ws.length), i = r.int(0, ws.length - 1);
    return { piece: { w: ws[i][0], no: ws[i][1] }, clue: { list: ws.map((w, j) => [w[0], ls[j]]) }, answer: ls[i] };
  },
  piece(p, ui) {
    ui.root.append(el(`<div class="pan word"><div class="bigword">${p.w}</div><div class="note">Omschrijf het, maar zeg dit niet:</div>${p.no.map((x) => `<div class="no">${x}</div>`).join('')}</div>`));
    choices(ui.root, ui, [...'ABCDEF']);
  },
  clue: (c) => ({ ask: 'Zeg: omschrijf je woord! Jij geeft de letter.', html: `<div class="tiles" style="grid-template-columns:1fr 1fr">${c.list.map(([w, l]) => `<div class="tile pair"><span>${w}</span><b>${l}</b></div>`).join('')}</div>` }),
};

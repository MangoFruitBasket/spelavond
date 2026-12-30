// Shared by server and phones: random helpers and the code names.
export function rng(next = Math.random) {
  const r = {
    int: (a, b) => a + Math.floor(next() * (b - a + 1)),
    pick: (l) => l[Math.floor(next() * l.length)],
    chance: (p) => next() < p,
    shuffle: (l) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; },
    some: (l, n) => r.shuffle([...l]).slice(0, n),
  };
  return r;
}
export const LIGHTS = {
  blauw: { adj: 'blauwe', col: '#6FB4FF', bg: '#111A33', dim: '#3A4878', soft: '#B4BEDD', ring: '#24407F' },
  rood: { adj: 'rode', col: '#FF7A59', bg: '#38131C', dim: '#743646', soft: '#E3BAC3', ring: '#8A3324' },
  groen: { adj: 'groene', col: '#5FD69A', bg: '#0B2A20', dim: '#24513F', soft: '#A9D6C1', ring: '#17543B' },
  paars: { adj: 'paarse', col: '#C79BFF', bg: '#22143D', dim: '#45306F', soft: '#CDBBEA', ring: '#4D3480' },
  oranje: { adj: 'oranje', col: '#FFB04A', bg: '#352008', dim: '#674519', soft: '#E5C79D', ring: '#7A4A12' },
  turquoise: { adj: 'turquoise', col: '#4FD8E0', bg: '#062B33', dim: '#1C545E', soft: '#A3D3D8', ring: '#14606A' },
  roze: { adj: 'roze', col: '#FF8CC0', bg: '#38102B', dim: '#6B2B53', soft: '#E9B5CF', ring: '#7D2F58' },
  wit: { adj: 'witte', col: '#FFFFFF', bg: '#20232D', dim: '#4B5060', soft: '#C3C7D4', ring: '#5B6072' },
};
export const SIGNS = { hart: ['het', 'hart'], ster: ['de', 'ster'], maan: ['de', 'maan'], bel: ['de', 'bel'], kroon: ['de', 'kroon'], anker: ['het', 'anker'], druppel: ['de', 'druppel'], bliksem: ['de', 'bliksem'] };
export const codeName = (c) => `${SIGNS[c.sign][0]} ${LIGHTS[c.light].adj} ${SIGNS[c.sign][1]}`;
// Level 1 and 2: spread out. Level 3: few colors, so "blue" alone is no longer enough.
export function makeCodes(r, n, level) {
  const ls = r.shuffle(Object.keys(LIGHTS)), ss = r.shuffle(Object.keys(SIGNS)), out = [];
  const k = level >= 3 ? Math.max(2, Math.ceil(n / 5)) : 8;
  for (let i = 0; out.length < n; i++) out.push({ light: ls[i % k], sign: ss[(i + Math.floor(i / k) * (k === 8 ? 3 : 0) + (k === 8 ? 0 : Math.floor(i / k) * k)) % 8] });
  const seen = new Set();
  for (const c of out) { let t = 0; while (seen.has(c.light + c.sign) && t++ < 8) c.sign = ss[(ss.indexOf(c.sign) + 1) % 8]; seen.add(c.light + c.sign); }
  return r.shuffle(out);
}
// For the defuser (only with an odd number of players)
export const WIRES = { rood: '#F0503C', geel: '#FFD84A', blauw: '#5AA9FF', wit: '#FFFFFF', groen: '#4CCB84' };
export const SHAPES = { rondje: '<circle cx="20" cy="20" r="14"/>', driehoek: '<path d="M20 4L37 34H3Z"/>', vierkant: '<rect x="6" y="6" width="28" height="28" rx="2"/>', kruis: '<path d="M14 4H26V14H36V26H26V36H14V26H4V14H14Z"/>' };

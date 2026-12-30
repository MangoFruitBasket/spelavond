// Building blocks for puzzles. Safe to import on the server: nothing touches the page until it is called.
export const INK = '#111A33';
export const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const icon = (d, w = 30) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
export const ICON = { left: 'M15 5L8 12L15 19', right: 'M9 5L16 12L9 19', up: 'M5 15L12 8L19 15', down: 'M5 9L12 16L19 9', min: 'M5 12H19', plus: 'M5 12H19M12 5V19' };
export const speaker = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5V14.5H8L13 19V5L8 9.5Z" fill="currentColor"/><path d="M16.5 9A4.5 4.5 0 0 1 16.5 15M19 6A8.5 8.5 0 0 1 19 18"/></svg>';

// ---------- code name badges ----------
export const SIGN = {
  maan: '<path d="M30 14A12.5 12.5 0 1 0 38 31A11 11 0 0 1 30 14Z"/>',
  ster: '<path d="M26 12L30 21.5L40 22.3L32.3 29L34.7 39L26 33.6L17.3 39L19.7 29L12 22.3L22 21.5Z"/>',
  bel: '<path d="M16 33H36L33 29V23A7 7 0 0 0 19 23V29Z"/><circle cx="26" cy="36" r="2.5"/>',
  kroon: '<path d="M14 18L20 24L26 15L32 24L38 18L35 35H17Z"/>',
  anker: '<path d="M26 20V37M20 24H32M15 28C15 40 37 40 37 28" fill="none" stroke="#111A33" stroke-width="3.6" stroke-linecap="round"/><circle cx="26" cy="17" r="4"/>',
  druppel: '<path d="M26 12C32 21 36 25 36 30A10 10 0 0 1 16 30C16 25 20 21 26 12Z"/>',
  hart: '<path d="M26 38L15 27A7 7 0 0 1 26 18A7 7 0 0 1 37 27Z"/>',
  bliksem: '<path d="M29 12L16 29H25L22 40L36 23H27Z"/>',
};
export const badge = (light, sign, w = 52) => `<svg width="${w}" height="${w}" viewBox="0 0 52 52" aria-hidden="true" style="flex:none"><circle cx="26" cy="26" r="25" fill="${light.ring}"/><circle cx="26" cy="26" r="20" fill="${light.col}"/><g fill="${INK}">${SIGN[sign]}</g></svg>`;

// ---------- sound ----------
let ac = null;
export function wakeAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} // iPhone: also with the silent switch on
  ac = ac || new AC();
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
export function tone(from, to, start, len, type = 'sine', vol = 0.2) {
  wakeAudio();
  if (!ac) return;
  const t = ac.currentTime + start, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, len / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + len + 0.05);
}
export function boom() {
  wakeAudio(); if (!ac) return;
  const n = ac.sampleRate * 1.8, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = 0.9; s.connect(f); f.connect(g); g.connect(ac.destination); s.start();
  tone(120, 30, 0, 1.1, 'sine', 0.6);
}
export const melody = (notes) => notes.forEach((n, i) => { const f = 330 * 2 ** (n / 12); tone(f, f, i * 0.42, 0.4, 'triangle', 0.35); });

// ---------- controls ----------
// "- [send] +"   get() is what will be sent
export function stepper(root, ui, { min = 0, max = 20, start = min, wrap = false, label = (n) => `Zet op ${n}`, icons = ['min', 'plus'], names = ['Eentje minder', 'Eentje meer'], onChange }) {
  let n = start;
  const box = el(`<div class="step"><button class="b2" aria-label="${names[0]}">${icon(ICON[icons[0]])}</button><button class="b1"></button><button class="b2" aria-label="${names[1]}">${icon(ICON[icons[1]])}</button></div>`);
  const [a, main, b] = box.children, draw = () => { main.textContent = label(n); };
  const go = (d) => { n += d; if (n > max) n = wrap ? min : max; if (n < min) n = wrap ? max : min; draw(); onChange?.(n, d); };
  a.onclick = () => go(-1); b.onclick = () => go(1); main.onclick = () => ui.submit(n);
  draw(); root.append(box);
}
export function choices(root, ui, labels, values = labels) {
  const box = el(`<div class="row" style="grid-template-columns:repeat(${labels.length},minmax(0,1fr))"></div>`);
  labels.forEach((l, i) => { const b = el(`<button class="b2 big">${l}</button>`); b.onclick = () => ui.submit(values[i]); box.append(b); });
  root.append(box);
}
export const main = (text) => el(`<button class="b1">${text}</button>`);
export const note = (text) => `<div class="note">${text}</div>`;
// Clue tiles: [[title, text], ...]. cols = 1 gives compact lines, best for long texts
export const tiles = (list, cols = 2) => `<div class="tiles${cols === 1 ? ' lines' : ''}" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${list.map(([a, b]) => `<div class="tile"><b>${a}</b>${b ? `<span>${b}</span>` : ''}</div>`).join('')}</div>`;
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Contour of a tune: five dots going up and down
export function contour(t, w, h, r, c) {
  const xs = t.map((_, i) => r + 3 + ((w - 2 * r - 6) * i) / (t.length - 1)), ys = t.map((v) => h - r - 3 - ((h - 2 * r - 6) * v) / 9);
  return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true" style="display:block;width:100%;max-width:${w}px;margin:0 auto"><path d="M${xs.map((x, i) => `${x.toFixed(1)} ${ys[i].toFixed(1)}`).join('L')}" fill="none" stroke="${c}" stroke-opacity=".45" stroke-width="${r / 2}"/>${xs.map((x, i) => `<circle cx="${x.toFixed(1)}" cy="${ys[i].toFixed(1)}" r="${r}" fill="${c}"/>`).join('')}</svg>`;
}

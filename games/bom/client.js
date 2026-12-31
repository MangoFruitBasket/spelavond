import { badge, boom, el, esc, icon, tone, wakeAudio } from './kit.js';
import { codeName, LIGHTS, SHAPES, WIRES } from './logic.js';
const Cap = (s) => s[0].toUpperCase() + s.slice(1);
const fmt = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const load = (id) => import(`./puzzles/${id}.js`).then((m) => m.default);
export function theme(code) { const l = LIGHTS[code?.light], r = document.documentElement.style; if (!l) return document.documentElement.removeAttribute('style'); for (const k of ['bg', 'col', 'dim', 'soft']) r.setProperty(`--${k}`, l[k]); }
// ---------- the bomb ----------
const FUSE_PATH = 'M152 66C166 34 196 52 192 14';
const star = (r, c, n, k = 0.5, rot = 0) => `<path d="M${Array.from({ length: 2 * n }, (_, i) => { const a = (Math.PI * i) / n + rot, q = i % 2 ? r * k : r; return `${(q * Math.sin(a)).toFixed(1)} ${(-q * Math.cos(a)).toFixed(1)}`; }).join('L')}Z" fill="${c}"/>`;
const SMILE = '<circle cx="92" cy="128" r="34" fill="#5FD69A"/><g fill="none" stroke="#111A33" stroke-width="5" stroke-linecap="round"><path d="M80 122V121M104 122V121M78 136C84 146 100 146 106 136"/></g>';
export function bomb(colors, { lit = true, smile = false } = {}) {
  const n = colors.length;
  return `<svg class="bomb" viewBox="0 0 212 212" role="img" aria-label="De bom"><path class="fuse" d="${FUSE_PATH}" fill="none" stroke="#C9A06A" stroke-width="9" stroke-linecap="round" pathLength="1" stroke-dasharray="1 3"/><rect x="-20" y="-13" width="40" height="26" rx="6" transform="translate(147 72) rotate(43)" fill="#8D97B8"/><circle cx="92" cy="128" r="82" fill="#4A5377"/><circle cx="92" cy="128" r="75" fill="#262C44"/><g transform="rotate(-90 92 128)" fill="none" stroke-width="25">${colors.map((c, i) => `<circle cx="92" cy="128" r="56" stroke="${c}" pathLength="${n}" stroke-dasharray="${n > 1 ? 0.88 : 1} ${2 * n}" stroke-dashoffset="${-i}"/>`).join('')}</g>${smile ? SMILE : '<circle cx="92" cy="128" r="30" fill="#10131F"/><circle class="led" cx="92" cy="128" r="9" fill="#FF5A47"/>'}${lit ? `<g class="spark"><g>${star(21, '#FF7A3C', 10)}${star(12, '#FFE27A', 8)}</g></g>` : ''}</svg>`;
}
// Burn the fuse down to a part (1 = whole, 0 = gone)
export function burn(svg, part) {
  const f = svg?.querySelector('.fuse'); if (!f) return; const p = Math.min(1, Math.max(0.06, part)), at = f.getPointAtLength(f.getTotalLength() * p);
  f.setAttribute('stroke-dasharray', `${p} 3`); svg.querySelector('.spark')?.setAttribute('transform', `translate(${at.x} ${at.y})`);
}
const CONF = ['#F4C95D', '#FF8CC0', '#6FB4FF', '#5FD69A', '#FF7A59', '#C79BFF'];
// Your own video or picture from the media folder, otherwise the placeholder
export function stage(good, m) {
  if (m) {
    const s = el('<div class="stage media"></div>');
    if (!m.video) { s.append(el(`<img src="${esc(m.url)}" alt="">`)); return s; }
    const v = el(`<video src="${esc(m.url)}" playsinline loop preload="auto"></video>`); s.append(v);
    v.onerror = () => s.replaceWith(stage(good, null));
    setTimeout(() => v.play().catch(() => { v.muted = true; v.play().catch(() => { v.controls = true; }); }), 0);
    return s;
  }
  if (!good) return el(`<div class="stage boem"><svg viewBox="-171 -171 342 342" role="img" aria-label="Boem">${[star(168, '#FF5A2C', 13, 0.68), star(132, '#FFB02E', 12, 0.7, 0.2), star(97, '#FFF0B8', 11, 0.76)].map((x) => `<g class="ex">${x}</g>`).join('')}<text class="ex" y="25" text-anchor="middle" font-family="Big Shoulders Display" font-weight="900" font-size="72" fill="#3A0F0C">BOEM!</text></svg></div>`);
  const s = el(`<div class="stage uit">${bomb(Array(8).fill('#5FD69A'), { lit: false, smile: true })}${Array.from({ length: 26 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${CONF[i % 6]};animation-delay:${((i * 0.31) % 1.6).toFixed(2)}s;top:${(i * 53) % 86}%;rotate:${i * 47}deg"></i>`).join('')}</div>`);
  setTimeout(() => burn(s.querySelector('.bomb'), 0.28), 0); return s;
}
// Clue box, also used by the practice page
export function clueBox(code, c) {
  const box = el(`<section class="clue ${c.side ? 'side' : ''}"><div class="ch">${badge(LIGHTS[code.light], code.sign, 48)}<div><b class="t">Help ${codeName(code)}</b><p>${c.ask}</p></div></div>${c.side || ''}${c.html || ''}</section>`);
  c.bind?.(box); return box;
}
export const who = (code, again) => `<div class="who">${badge(LIGHTS[code.light], code.sign, 42)}<div><span>Jouw onderdeel${again ? `, daarna nog ${again}` : ''}</span><b>${Cap(codeName(code))}</b></div></div>`;
// Short screen? Shrink the puzzle a little so the clue stays in sight.
export function fit(root) {
  const p = root.querySelector('.piece'); if (!p) return;
  for (let z = 1; z > 0.77; z -= 0.03) { p.style.zoom = z; if (document.documentElement.scrollHeight <= innerHeight + 1) break; }
}
export const buzz = (ms) => { try { navigator.vibrate?.(ms); } catch {} };
const FINGER = '<svg viewBox="0 0 60 60" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M14 40V29A16 16 0 0 1 46 29V34M22 47V29A8 8 0 0 1 38 29V40M30 29V52M46 42C46 46 45 49 44 51M38 47V50"/></svg>';

const LAST = `<svg class="last" viewBox="0 0 342 96" fill="none" aria-hidden="true"><path d="M20 48C110 8 232 88 322 48" stroke="#F0503C" stroke-width="20"/><rect y="22" width="40" height="52" rx="10" fill="#8D97B8"/><rect x="302" y="22" width="40" height="52" rx="10" fill="#8D97B8"/><g stroke="#F3F1E7" stroke-width="9" stroke-linecap="round"><path d="M154 6L186 66M188 6L156 66"/><circle cx="150" cy="78" r="11"/><circle cx="192" cy="78" r="11"/></g></svg>`;

// Fireworks over the whole screen: a big show first, then one now and then. Stops by itself when the screen is gone.
function fireworks(root) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = el('<canvas class="vuurwerk" aria-hidden="true"></canvas>'), g = c.getContext('2d'), k = Math.min(2, devicePixelRatio || 1), t0 = performance.now(); root.append(c);
  let rockets = [], sparks = [], next = t0 + 700, last = t0;
  const frame = (t) => {
    if (!c.isConnected) return; requestAnimationFrame(frame);
    const W = innerWidth, H = innerHeight, d = Math.min(0.05, (t - last) / 1000), show = t - t0 < 12000; last = t;
    if (c.width !== Math.round(W * k) || c.height !== Math.round(H * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k); }
    if (t >= next) { next = t + (show ? 260 + Math.random() * 420 : 1800 + Math.random() * 1500); rockets.push({ x: W * (0.1 + Math.random() * 0.8), y: H, to: H * (0.06 + Math.random() * 0.5), col: CONF[Math.floor(Math.random() * CONF.length)] }); }
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = 'round';
    rockets = rockets.filter((r) => {
      r.y -= H * 1.1 * d; g.strokeStyle = '#FFE9B0'; g.lineWidth = 3; g.beginPath(); g.moveTo(r.x, r.y); g.lineTo(r.x, r.y + 18); g.stroke();
      if (r.y > r.to) return true;
      const n = 34, big = 120 + Math.random() * 130; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, s = big * (i % 2 ? 1 : 0.6); sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, col: i % 2 ? r.col : '#FFF3D0' }); }
      if (show && !v0(root)) tone(150 + Math.random() * 60, 45, 0, 0.3, 'sawtooth', 0.08); return false;
    });
    sparks = sparks.filter((p) => {
      p.life -= d * 0.85; if (p.life <= 0) return false; p.vx *= 1 - 1.3 * d; p.vy = p.vy * (1 - 1.3 * d) + 90 * d; p.x += p.vx * d; p.y += p.vy * d;
      g.globalAlpha = Math.min(1, p.life * 1.6); g.strokeStyle = p.col; g.lineWidth = 3.5; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.07, p.y - p.vy * 0.07); g.stroke(); return true;
    });
    g.globalAlpha = 1;
  };
  requestAnimationFrame(frame);
}
const v0 = (root) => root.querySelector('video'); // your own video has its own sound
// What the host sees when trying out a photo or video: the real end screens with made-up results
export function preview(slot, media) {
  const names = ['Oma', 'Tim', 'Lisa'], v = { round: 1, rounds: 4, wins: 1, left: 83000, mistakes: 1, done: 5, total: 6, why: 'tijd', inTeam: true, media, awards: [] };
  const n = +slot.slice(4); if (n || slot === 'bom-uit') return { ...v, round: n || 5, rounds: 9, phase: 'open', media: { open: media } };
  if (slot === 'bom-boem') return { ...v, phase: 'fail', media: { dicht: media } };
  return { ...v, phase: 'end', round: 4, wins: 4, media: { alles: media }, awards: [['Snelste ontmantelaar', names[0], '12 seconden'], ['Meeste onderdelen', names[1], '9 uitgezet'], ['Brokkenpiloot', names[2], '4 fouten']] };
}
export function start(app, api) {
  let v = null, all = null, at = 0, phase = '', pieceKey = null, clueKey = null, stopPiece = null, evN = null, lockT, holdOn = false, redraw = null;
  const leftNow = () => Math.max(0, v.left - (v.phase === 'play' ? performance.now() - at : 0));
  const clean = () => { try { stopPiece?.(); } catch {} stopPiece = null; };
  const $ = (s) => app.querySelector(s), host = () => all.me.host;
  const menuBtn = () => `<button class="menu" aria-label="${host() ? 'Menu voor de spelleider' : 'Spelleider overnemen'}">${icon('M12 5V5.1M12 12V12.1M12 19V19.1', 28)}</button>`;
  const bindMenu = () => { const m = $('.menu'); if (m) m.onclick = () => api.hostMenu(v.phase === 'play' ? [['Ronde opgeven', () => api.send({ do: 'giveup' })]] : []); };

  const colors = () => v.segs.map((x) => (x.s === 1 ? '#5FD69A' : x.s ? '#F4C95D' : x.m ? '#F3F1E7' : '#4A5377'));
  // Neutral screens have their own background
  const plain = (bg = '#171B2B') => { theme(null); document.documentElement.style.setProperty('--bg', bg); document.documentElement.style.setProperty('--dim', '#3A425F'); };
  function head() {
    $('.bombbox').innerHTML = bomb(colors()); burnNow();
    $('.st b').textContent = `${v.done} van ${v.total} uit`;
    $('.st span').textContent = v.maxM ? `${v.mistakes} van ${v.maxM} fouten` : `${v.mistakes} ${v.mistakes === 1 ? 'fout' : 'fouten'}`;
  }
  const burnNow = () => burn($('.bombbox .bomb'), v.phase === 'play' || v.phase === 'unlock' ? leftNow() / v.dur : 1);
  const tick = setInterval(() => {
    if (!v) return; const t = $('.time'); if (t) { const l = leftNow(); t.textContent = fmt(l); t.classList.toggle('low', v.phase === 'play' && l < 30000); if (v.phase === 'play') burnNow(); }
    const c = $('.count'); if (c) c.textContent = Math.max(1, Math.ceil((v.startIn - (performance.now() - at)) / 1000));
  }, 100);

  function lock(ms) {
    clearTimeout(lockT); $('.lock')?.remove(); const p = $('.piece'); if (!p || ms < 50) return;
    const l = el('<div class="lock" role="alert"><div><b>Fout!</b><div>Even wachten…</div></div></div>'); p.append(l); lockT = setTimeout(() => l.remove(), ms);
  }
  async function piece() {
    const key = v.piece?.key || (v.code ? 'soon' : 'done'); if (key === pieceKey) return; pieceKey = key; clean();
    const root = $('.piece'); root.innerHTML = '';
    const w = $('.whobox');
    if (!v.piece) { plain(); w.innerHTML = ''; root.append(el(`<div class="center set" style="padding:20px 0"><h2>Jouw onderdeel is uit!</h2><p class="softt">${v.cutter ? `Help ${esc(v.cutter.name)} met de draden, en daarna de anderen.` : 'Loop rond en help de anderen.'}</p></div>`)); return; }
    const p = v.piece; theme(p.code); w.innerHTML = who(p.code, v.again);
    const z = await load(p.id); if (pieceKey !== key) return;
    stopPiece = z.piece(p.data, {
      root, buzz, hint: (t) => api.toast(t), clock: () => Math.ceil(leftNow() / 1000),
      submit: async (value, o = {}) => { const r = await api.send({ do: 'answer', key, value, soft: o.soft }); if (r?.wait && pieceKey === key) lock(r.wait); if (r?.good) { tone(660, 660, 0, 0.12, 'triangle', 0.3); tone(990, 990, 0.12, 0.25, 'triangle', 0.3); buzz(40); } return r; },
    });
    if (v.wait) lock(v.wait);
    fit(app);
  }
  async function clue() {
    const key = v.clue?.key || 'none'; if (key === clueKey) return; clueKey = key; const box = $('.cluebox');
    if (!v.clue) { box.innerHTML = '<section class="clue ok"><div class="ch"><div><b class="t">Jouw hulp is gelukt!</b><p>Je hebt geen aanwijzing meer over.</p></div></div></section>'; return; }
    const c = v.clue, z = await load(c.id); if (clueKey !== key) return; box.innerHTML = ''; box.append(clueBox(c.code, z.clue(c.data))); fit(app);
  }
  const shape = (s, w = 22) => `<svg width="${w}" height="${w}" viewBox="0 0 40 40" fill="currentColor" role="img" aria-label="${s}" style="flex:none">${SHAPES[s]}</svg>`;
  // Solved a part: what to tell the defuser
  let leadKey = null;
  function lead() {
    const box = $('.leadbox'), l = v.lead || [], k = JSON.stringify(l) + v.cutter?.name; if (!box || k === leadKey) return; leadKey = k;
    box.innerHTML = l.map((x) => `<section class="lead"><div class="ch">${badge(LIGHTS[x.code.light], x.code.sign, 40)}<div><b class="t">Ga naar ${esc(v.cutter.name)} met ${codeName(x.code)}</b><p>Vraag het teken, zeg het nummer.</p></div></div><div class="keysn">${x.keys.map(([s, n]) => `<div class="tile">${shape(s, 24)}<b>${n}</b></div>`).join('')}</div></section>`).join('');
    fit(app);
  }
  // The defuser: open the covers, ask around, cut the wires
  const loose = new Map(); let sel = null, bombKey = null;
  function defuse() {
    const root = $('.piece'), ps = v.bomb.parts, isOpen = (x) => (loose.get(x.key) || 0) >= 4, k = v.round + ps.map((x) => `${x.key}${x.solved}${x.cut}${loose.get(x.key) || 0}`).join() + sel; if (k === bombKey) return; bombKey = k;
    if (pieceKey !== 'bomb') { pieceKey = 'bomb'; clean(); plain(); root.innerHTML = '<div class="defuse"></div>'; root.style.justifyContent = 'flex-start'; $('.whobox').innerHTML = ''; }
    const pickNext = () => (ps.find((x) => !x.cut && x.solved) || ps.find((x) => !x.cut && !isOpen(x)) || ps.find((x) => !x.cut))?.key;
    let x = ps.find((y) => y.key === sel); if (!x || x.cut) { sel = pickNext(); x = ps.find((y) => y.key === sel); }
    if (!x) return;
    const n = loose.get(x.key) || 0, box = root.querySelector('.defuse'), order = [...x.screws].sort((a, b) => a - b), name = codeName(x.code);
    const wire = (w) => `<button class="cutw" data-w="${w}" ${x.solved ? '' : 'disabled'} aria-label="Knip ${w}"><svg viewBox="0 0 60 84" fill="none" aria-hidden="true"><path d="M30 8C44 30 16 54 30 76" stroke="${WIRES[w]}" stroke-width="13"/><rect x="17" y="0" width="26" height="15" rx="4" fill="#8D97B8"/><rect x="17" y="69" width="26" height="15" rx="4" fill="#8D97B8"/></svg><span>${w}</span></button>`;
    box.innerHTML = `<div class="mod"><div class="ch">${badge(LIGHTS[x.code.light], x.code.sign, 42)}<div><b class="t">${Cap(name)}</b><p>${n < 4 ? 'Draai de schroeven los, van laag naar hoog.' : x.solved ? 'Zeg het teken, vraag het nummer, en knip!' : 'Dit teken hoort erbij. De draden zitten nog op slot.'}</p></div>${n < 4 ? '' : `<div class="teken">${shape(x.shape, 38)}</div>`}</div>
${n < 4 ? `<div class="screws">${x.screws.map((s) => `<button data-n="${s}" class="${order.indexOf(s) < n ? 'los' : ''}" aria-label="Schroef ${s}"><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="28" fill="#8D97B8"/><circle cx="30" cy="30" r="23" fill="#C3CAE0"/><path d="M10 30H50" stroke="#8D97B8" stroke-width="5"/></svg><b>${s}</b></button>`).join('')}</div>` : `<div class="cutws ${x.solved ? '' : 'dicht'}">${x.wires.map(wire).join('')}</div>`}</div>
<div class="tabel"><p>Dit nummer betekent deze draad:</p><div style="grid-template-columns:repeat(${v.bomb.table.length},1fr)">${v.bomb.table.map(([c, ns]) => `<div class="tile"><i style="background:${WIRES[c]}"></i><span>${c}</span><b>${ns.join(' ')}</b></div>`).join('')}</div></div>
<div class="parts">${ps.map((y) => `<button data-k="${y.key}" class="${y.cut ? 'klaar' : y.solved ? 'nu' : ''} ${y.key === sel ? 'sel' : ''}" ${y.cut ? 'disabled' : ''}>${badge(LIGHTS[y.code.light], y.code.sign, 32)}<span>${codeName(y.code).replace(/^(de|het) /, '')}<small>${y.cut ? 'draad is door' : y.solved ? 'klaar om te knippen' : isOpen(y) ? 'schroeven los' : 'zit nog dicht'}</small></span>${!y.cut && isOpen(y) ? shape(y.shape, 18) : ''}</button>`).join('')}</div>`;
    box.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => { sel = b.dataset.k; defuse(); scrollTo({ top: 0, behavior: 'smooth' }); }; });
    box.querySelectorAll('[data-n]').forEach((b) => { b.onclick = () => { const s = +b.dataset.n; if (order.indexOf(s) < n) return; if (s === order[n]) { loose.set(x.key, n + 1); tone(500 + n * 120, 700 + n * 120, 0, 0.1, 'triangle', 0.25); buzz(20); } else { loose.set(x.key, 0); tone(160, 110, 0, 0.2, 'square', 0.2); api.toast('Verkeerde volgorde, begin opnieuw'); } defuse(); }; });
    box.querySelectorAll('[data-w]').forEach((b) => { b.onclick = async () => { const o = await api.send({ do: 'cut', key: x.key, wire: b.dataset.w }); if (o?.wait) lock(o.wait); if (o?.good) { tone(1200, 300, 0, 0.12, 'square', 0.25); tone(880, 880, 0.15, 0.25, 'triangle', 0.3); buzz(60); } }; });
  }
  const wait = (t) => `<p class="softt">${t}</p>`;
  function hostButtons(list) { return host() ? list.map(([l, d, k]) => `<button class="${k || 'b1'}" data-do="${d}">${l}</button>`).join('') : wait('De spelleider gaat zo verder.'); }
  const bindDo = () => app.querySelectorAll('[data-do]').forEach((b) => { b.onclick = () => (b.dataset.do === 'stop' ? api.act('stop') : api.send({ do: b.dataset.do })); });

  const screens = {
    read() {
      plain(); let again = false;
      const wire = (c) => `<svg viewBox="0 0 306 40" fill="none" aria-hidden="true"><path d="M24 20C100 1 200 39 282 20" stroke="${c}" stroke-width="11"/><rect x="10" y="8" width="24" height="24" rx="6" fill="#8D97B8"/><rect x="272" y="8" width="24" height="24" rx="6" fill="#8D97B8"/></svg>`;
      const uitleg = () => {
        app.innerHTML = `<main class="screen uitleg"><div class="ut"><h1>Zo werkt het</h1>${bomb(Array(8).fill('#4A5377'))}</div>
${v.cutter ? `<section><h2><i style="background:#5FD69A">!</i>${v.cutter.me ? 'Jij bent de ontmantelaar!' : `${esc(v.cutter.name)} is de ontmantelaar`}</h2><div class="vb3"><p>${v.cutter.me ? 'Jij krijgt de bom zelf. Draai alvast de schroeven los. Is een onderdeel opgelost? Zeg jouw teken, krijg een nummer terug en knip de goede draad.' : `Onderdeel opgelost? Ga naar ${esc(v.cutter.name)}, vraag het teken en zeg welk nummer erbij hoort. Dan kan de draad door.`}</p></div></section>` : ''}
<section><h2><i style="background:#6FB4FF">1</i>Bovenaan: hier heb jij hulp bij nodig</h2><div class="vb1"><div class="who">${badge(LIGHTS.blauw, 'druppel', 38)}<b>De blauwe druppel</b></div><div class="vw">${wire('#F0503C')}${wire('#FFD84A')}${wire('#F0503C')}</div><p>Welke draad knip je? Een ander weet het!</p></div></section>
<section><h2><i style="background:#F4C95D">2</i>Onderaan: hiermee help jij een ander</h2><div class="clue"><div class="who">${badge(LIGHTS.rood, 'ster', 38)}<b>Help de rode ster</b></div><p>Vraag: hoeveel piepjes hoor je?</p><div class="tiles lines" style="grid-template-columns:1fr"><div class="tile"><b>1 of 2</b><span>Tik net zo vaak</span></div><div class="tile"><b>3 of 4</b><span>Houd de knop vast</span></div></div></div></section>
<p class="note">Roep dus: “Wie heeft de rode ster?” Maar laat je scherm niet zien.</p><div class="onder"><button class="b1 ok">${v.iRead ? 'Terug' : 'Klaar, gelezen. Start!'}</button></div></main>`;
        burn($('.bomb'), 0.9); $('.ok').onclick = () => { wakeAudio(); if (v.iRead) { again = false; wachten(); } else api.send({ do: 'ready' }); }; scrollTo(0, 0);
      };
      const wachten = () => {
        const on = v.ready.filter((x) => x.on), n = on.filter((x) => x.ok).length;
        app.innerHTML = `<main class="screen center"><div class="bigbomb">${bomb(Array(v.total).fill('#4A5377'), { lit: false })}</div><h1>${n} van ${on.length} klaar</h1><p class="softt">De lont gaat aan zodra iedereen op start heeft gedrukt.</p><div class="klaar">${v.ready.map((x) => `<div class="${x.ok ? 'ok' : ''} ${x.on ? '' : 'off'}"><span>${esc(x.name)}</span>${x.ok ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-label="klaar"><path d="M4 13L10 19L20 6"/></svg>' : `<small>${x.on ? 'leest nog' : 'weg'}</small>`}</div>`).join('')}</div>${host() ? '<button class="b2 txt" data-do="go">Start zonder te wachten</button>' : ''}<button class="link re">Uitleg nog eens lezen</button></main>`;
        $('.re').onclick = () => { again = true; uitleg(); }; bindDo();
      };
      redraw = () => { if (v.iRead ? again : shownRead) return; if (v.iRead) wachten(); else { shownRead = true; uitleg(); } };
      let shownRead = false; redraw();
    },
    brief() {
      plain();
      app.innerHTML = `<main class="screen center">${v.rounds > 1 ? `<p class="softt">Bom ${v.round} van ${v.rounds}</p>` : ''}<h1>${['', 'De lont is aan!', 'Deze is lastiger', 'De gevaarlijkste bom'][v.level]}</h1><div class="bigbomb">${bomb(Array(v.total).fill('#4A5377'))}</div><div class="count"></div>${v.cutter ? `<p class="rol">${v.cutter.me ? 'Jij bent de ontmantelaar!' : `${esc(v.cutter.name)} is de ontmantelaar`}</p>` : ''}${v.level === 3 ? '<p class="softt">Let op: kleuren komen nu vaker voor. Noem ook het teken!</p>' : '<p class="softt">Vraag rond, en laat je scherm niet zien.</p>'}</main>`; burn($('.bomb'), 1);
    },
    play() {
      app.innerHTML = `<main class="screen"><header class="top"><div class="bombbox"></div><div class="st"><b></b><span></span></div><div class="time" role="timer"></div>${menuBtn()}</header><div class="leadbox"></div><div class="whobox"></div><section class="piece"></section><div class="cluebox"></div></main>`;
      pieceKey = clueKey = leadKey = bombKey = sel = null; bindMenu();
      if (!v.inTeam) { $('.piece').append(el('<div class="center set"><h2>Deze ronde is al bezig</h2><p class="softt">Je doet mee vanaf de volgende.</p></div>')); }
    },
    unlock() {
      plain(); holdOn = false;
      app.innerHTML = `<main class="screen center"><header class="top" style="width:100%"><div class="bombbox"></div><div class="st"></div><div class="time"></div></header><h1>Nu de laatste draad!</h1><p>Houd allemaal tegelijk je duim op het scherm.</p>${LAST}${v.inTeam ? `<button class="finger" aria-label="Houd hier je duim">${FINGER}</button>` : ''}<h2 class="hn"></h2><p class="softt hw" style="min-height:3em"></p><div class="hs" style="width:100%"></div></main>`;
      $('.bombbox').innerHTML = bomb(colors()); burnNow(); const f = $('.finger'); if (!f) return;
      const set = (on) => { if (holdOn === on) return; holdOn = on; f.classList.toggle('on', on); if (on) buzz(30); api.send({ do: 'hold', on }); };
      f.onpointerdown = (e) => { e.preventDefault(); try { f.setPointerCapture(e.pointerId); } catch {} set(true); }; f.onpointerup = f.onpointercancel = () => set(false); f.oncontextmenu = (e) => e.preventDefault();
      f.onkeydown = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); set(true); } }; f.onkeyup = () => set(false);
    },
    open() {
      plain('#0B2A20'); const lastR = v.round >= v.rounds;
      app.innerHTML = `<main class="screen center"><h1>Onschadelijk!</h1><div class="slot" style="width:100%;display:flex;justify-content:center"></div><p>Nog <b>${fmt(v.left)}</b> op de klok, ${v.mistakes} ${v.mistakes === 1 ? 'fout' : 'fouten'}.</p>${hostButtons([[lastR ? 'Bekijk de uitslag' : `Naar bom ${v.round + 1}`, 'next']])}</main>`;
      $('.slot').append(stage(true, v.media.open)); bindDo(); buzz([60, 60, 200]);
      if (!v.media.open?.video) { [0, 4, 7, 12, 16].forEach((n, i) => tone(330 * 2 ** (n / 12), 330 * 2 ** (n / 12), 0.2 + i * 0.14, 0.5, 'triangle', 0.3)); }
    },
    fail() {
      plain('#3A0F0C'); const lastR = v.round >= v.rounds, t = { tijd: 'De tijd is op.', fouten: 'Te veel fouten!', gestopt: 'De ronde is opgegeven.' }[v.why];
      app.innerHTML = `<main class="screen center"><h1>De bom is afgegaan</h1><div class="slot" style="width:100%;display:flex;justify-content:center"></div><p>${t} ${v.done} van de ${v.total} onderdelen waren uit.</p>${hostButtons([['Probeer opnieuw', 'retry'], [lastR ? 'Bekijk de uitslag' : 'Sla deze bom over', 'next', 'b2']])}</main>`;
      $('.slot').append(stage(false, v.media.dicht)); bindDo(); buzz([200, 80, 200]);
      if (!v.media.dicht?.video) boom();
    },
    end() {
      plain();
      app.innerHTML = `<main class="screen center"><h1>${v.wins >= v.rounds ? 'Alle bommen onschadelijk!' : v.wins ? `${v.wins} van de ${v.rounds} bommen onschadelijk` : 'De bom heeft gewonnen'}</h1><div class="slot" style="width:100%"></div><div class="awards">${v.awards.map(([a, n, s]) => `<div class="award"><div><span>${a}</span><b>${esc(n)}</b></div><span>${esc(s)}</span></div>`).join('')}</div>${host() ? '<button class="b1" data-do="stop">Terug naar de spellen</button>' : wait('De spelleider kiest zo het volgende spel.')}</main>`; bindDo();
      if (v.wins >= v.rounds) {
        const s = stage(true, v.media.alles); s.classList.add('feest'); $('.slot').append(s); fireworks($('main')); buzz([60, 60, 60, 60, 300]);
        if (!v.media.alles?.video) [0, 4, 7, 12, 7, 12, 16, 19].forEach((n, i) => tone(330 * 2 ** (n / 12), 330 * 2 ** (n / 12), i * 0.16, i === 7 ? 1.1 : 0.35, 'triangle', 0.3));
      }
    },
  };
  const refit = () => fit(app);
  addEventListener('pointerdown', wakeAudio); addEventListener('resize', refit);
  return {
    update(nv, av) {
      v = nv; all = av; at = performance.now();
      const id = `${v.phase}${v.round}${host()}${v.inTeam}${v.phase === 'read' ? v.cutter?.name : ''}`; if (id !== phase) { phase = id; clean(); document.querySelector('dialog')?.remove(); screens[v.phase](); scrollTo(0, 0); }
      if (v.phase === 'read') redraw();
      if (v.phase === 'play') { head(); if (v.cutter?.me && v.bomb) defuse(); else if (v.inTeam) { if (pieceKey === 'bomb') pieceKey = null; lead(); piece(); clue(); } }
      if (v.phase === 'unlock') { $('.hn').textContent = `${v.hold.n} van ${v.hold.of} duimen`; $('.hw').textContent = v.hold.waiting.length ? `Wachten op ${v.hold.waiting.join(', ')}` : 'Vasthouden…'; const s = $('.hs'); if (host() && v.hold.skip && !s.firstChild) { s.innerHTML = '<button class="b2 txt" data-do="skip">Knip hem door zonder te wachten</button>'; bindDo(); } }
      if (evN === null) evN = v.event?.n ?? 0;
      else if (v.event && v.event.n > evN) { evN = v.event.n; api.toast(v.event.text, v.event.kind); if (v.event.kind === 'bad') { tone(200, 90, 0, 0.4, 'sawtooth', 0.22); buzz(v.event.by === all.me.id ? 250 : 60); } }
    },
    leave() { clean(); clearInterval(tick); clearTimeout(lockT); removeEventListener('pointerdown', wakeAudio); removeEventListener('resize', refit); theme(null); },
  };
}

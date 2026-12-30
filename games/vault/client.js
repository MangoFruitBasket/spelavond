import { badge, calm, el, esc, icon, tone, wakeAudio } from './kit.js';
import { codeName, LIGHTS } from './logic.js';
const Cap = (s) => s[0].toUpperCase() + s.slice(1);
const fmt = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const load = (id) => import(`./puzzles/${id}.js`).then((m) => m.default);
export function theme(code) { const l = LIGHTS[code?.light], r = document.documentElement.style; if (!l) return document.documentElement.removeAttribute('style'); for (const k of ['bg', 'col', 'dim', 'soft']) r.setProperty(`--${k}`, l[k]); }
const DOOR = `<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="99" fill="#8B98C4"/><circle cx="100" cy="100" r="88" fill="#5C6A99"/><g fill="#C9D0E8">${Array.from({ length: 12 }, (_, i) => `<circle cx="100" cy="19" r="4.5" transform="rotate(${i * 30} 100 100)"/>`).join('')}</g><g class="wheel"><g stroke="#F4C95D" stroke-width="11" stroke-linecap="round"><path d="M100 46V154M53 73L147 127M53 127L147 73"/></g><circle cx="100" cy="100" r="42" fill="none" stroke="#F4C95D" stroke-width="11"/><circle cx="100" cy="100" r="17" fill="#111A33"/></g></svg>`;
// Your own video or picture from the media folder, otherwise the placeholder
export function vault(open, m) {
  if (m) {
    const s = el('<div class="stage media"></div>');
    if (!m.video) { s.append(el(`<img src="${esc(m.url)}" alt="">`)); return s; }
    const v = el(`<video src="${esc(m.url)}" playsinline preload="auto"></video>`); s.append(v);
    v.onerror = () => s.replaceWith(vault(open, null));
    setTimeout(() => v.play().catch(() => { v.muted = true; v.play().catch(() => { v.controls = true; }); }), 0);
    return s;
  }
  return el(`<div class="stage ${open ? 'open' : 'shut'}"><div class="safe"></div><div class="inside">2027</div><div class="door">${DOOR}</div><i class="lampje"></i></div>`);
}
// Clue box, also used by the practice page
export function clueBox(code, c) {
  const box = el(`<section class="clue ${c.side ? 'side' : ''}"><div class="ch">${badge(LIGHTS[code.light], code.sign, 48)}<div><b class="t">Help ${codeName(code)}</b><p>${c.ask}</p></div></div>${c.side || ''}${c.html || ''}</section>`);
  c.bind?.(box); return box;
}
const who = (code, again) => `<div class="who">${badge(LIGHTS[code.light], code.sign, 42)}<div><span>Jouw stuk${again ? `, daarna nog ${again}` : ''}</span><b>${Cap(codeName(code))}</b></div></div>`;
// Short screen? Shrink the puzzle a little so the clue stays in sight.
export function fit(root) {
  const p = root.querySelector('.piece'); if (!p) return;
  for (let z = 1; z > 0.77; z -= 0.03) { p.style.zoom = z; if (document.documentElement.scrollHeight <= innerHeight + 1) break; }
}
export const buzz = (ms) => { try { navigator.vibrate?.(ms); } catch {} };
const FINGER = '<svg viewBox="0 0 60 60" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M14 40V29A16 16 0 0 1 46 29V34M22 47V29A8 8 0 0 1 38 29V40M30 29V52M46 42C46 46 45 49 44 51M38 47V50"/></svg>';

export function start(app, api) {
  let v = null, all = null, at = 0, phase = '', pieceKey = null, clueKey = null, stopPiece = null, evN = null, lockT, holdOn = false;
  const leftNow = () => Math.max(0, v.left - (v.phase === 'play' ? performance.now() - at : 0));
  const clean = () => { try { stopPiece?.(); } catch {} stopPiece = null; };
  const $ = (s) => app.querySelector(s), host = () => all.me.host;
  const menuBtn = () => (host() ? `<button class="menu" aria-label="Menu voor de spelleider">${icon('M12 5V5.1M12 12V12.1M12 19V19.1', 28)}</button>` : '');
  const bindMenu = () => { const m = $('.menu'); if (m) m.onclick = () => api.hostMenu(v.phase === 'play' ? [['Ronde opgeven', () => api.send({ do: 'giveup' })]] : []); };

  function mini() {
    const n = v.segs.length, seg = (i, c) => `<circle cx="50" cy="50" r="36" stroke="${c}" pathLength="${n}" stroke-dasharray="${n > 1 ? 0.9 : 1} ${n - 0.9}" stroke-dashoffset="${-i}"/>`;
    return `<svg class="mini" viewBox="0 0 100 100" role="img" aria-label="De kluis"><g transform="rotate(-90 50 50)" fill="none" stroke-width="24">${v.segs.map((s, i) => seg(i, s.s ? '#F4C95D' : s.m ? 'var(--col)' : 'var(--dim)')).join('')}</g><circle cx="50" cy="50" r="15" fill="#F3F1E7"/></svg>`;
  }
  function head() {
    $('.mini').outerHTML = mini();
    $('.st b').textContent = `${v.done} van ${v.total} vast`;
    $('.st span').textContent = v.maxM ? `${v.mistakes} van ${v.maxM} fouten` : `${v.mistakes} ${v.mistakes === 1 ? 'fout' : 'fouten'}`;
  }
  const tick = setInterval(() => {
    if (!v) return; const t = $('.time'); if (t) { const l = leftNow(); t.textContent = fmt(l); t.classList.toggle('low', v.phase === 'play' && l < 30000); }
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
    if (!v.piece) { theme(null); w.innerHTML = ''; root.append(el('<div class="center set" style="padding:20px 0"><h2>Jouw stuk zit vast!</h2><p class="softt">Loop rond en help de anderen.</p></div>')); return; }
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
  const wait = (t) => `<p class="softt">${t}</p>`;
  function hostButtons(list) { return host() ? list.map(([l, d, k]) => `<button class="${k || 'b1'}" data-do="${d}">${l}</button>`).join('') : wait('De spelleider gaat zo verder.'); }
  const bindDo = () => app.querySelectorAll('[data-do]').forEach((b) => { b.onclick = () => (b.dataset.do === 'stop' ? api.act('stop') : api.send({ do: b.dataset.do })); });

  const screens = {
    brief() {
      theme(null);
      app.innerHTML = `<main class="screen center">${v.rounds > 1 ? `<p class="softt">Ronde ${v.round} van ${v.rounds}</p>` : ''}<h1>${['', 'De kluis zit dicht', 'Nu wordt het lastiger', 'Alles of niets'][v.level]}</h1><div class="count"></div><p>Jij hebt een stuk van de kluis. De regel ervan staat op een andere telefoon.</p><p><b>Vraag rond, en laat je scherm niet zien.</b></p>${v.level === 3 ? '<p class="softt">Let op: kleuren komen nu vaker voor. Noem ook het teken!</p>' : ''}</main>`;
    },
    play() {
      app.innerHTML = `<main class="screen"><header class="top"><svg class="mini"></svg><div class="st"><b></b><span></span></div><div class="time" role="timer"></div>${menuBtn()}</header><div class="whobox"></div><section class="piece"></section><div class="cluebox"></div></main>`;
      pieceKey = clueKey = null; bindMenu();
      if (!v.inTeam) { $('.piece').append(el('<div class="center set"><h2>Deze ronde is al bezig</h2><p class="softt">Je doet mee vanaf de volgende.</p></div>')); }
    },
    unlock() {
      theme(null); holdOn = false;
      app.innerHTML = `<main class="screen center"><h1>Alle stukken zitten vast!</h1><p>Houd nu allemaal tegelijk je duim op het scherm.</p>${v.inTeam ? `<button class="finger" aria-label="Houd hier je duim">${FINGER}</button>` : ''}<h2 class="hn"></h2><p class="softt hw" style="min-height:3em"></p><div class="hs" style="width:100%"></div></main>`;
      const f = $('.finger'); if (!f) return;
      const set = (on) => { if (holdOn === on) return; holdOn = on; f.classList.toggle('on', on); if (on) buzz(30); api.send({ do: 'hold', on }); };
      f.onpointerdown = (e) => { e.preventDefault(); try { f.setPointerCapture(e.pointerId); } catch {} set(true); }; f.onpointerup = f.onpointercancel = () => set(false); f.oncontextmenu = (e) => e.preventDefault();
      f.onkeydown = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); set(true); } }; f.onkeyup = () => set(false);
    },
    open() {
      theme(null); const lastR = v.round >= v.rounds;
      app.innerHTML = `<main class="screen center"><h1>De kluis is open!</h1><div class="slot" style="width:100%;display:flex;justify-content:center"></div><p>Nog <b>${fmt(v.left)}</b> op de klok, ${v.mistakes} ${v.mistakes === 1 ? 'fout' : 'fouten'}.</p>${hostButtons([[lastR ? 'Bekijk de uitslag' : `Naar ronde ${v.round + 1}`, 'next']])}</main>`;
      $('.slot').append(vault(true, v.media.open)); bindDo(); buzz([60, 60, 200]);
      if (!v.media.open?.video) { [0, 4, 7, 12, 16].forEach((n, i) => tone(330 * 2 ** (n / 12), 330 * 2 ** (n / 12), 1.4 + i * 0.14, 0.5, 'triangle', 0.3)); }
    },
    fail() {
      theme(null); const lastR = v.round >= v.rounds, t = { tijd: 'De tijd is op.', fouten: 'Te veel fouten, het alarm gaat af!', gestopt: 'De ronde is opgegeven.' }[v.why];
      app.innerHTML = `<main class="screen center"><h1>De kluis blijft dicht</h1><div class="slot" style="width:100%;display:flex;justify-content:center"></div><p>${t} ${v.done} van de ${v.total} stukken zaten vast.</p>${hostButtons([['Probeer opnieuw', 'retry'], [lastR ? 'Bekijk de uitslag' : 'Sla deze ronde over', 'next', 'b2']])}</main>`;
      $('.slot').append(vault(false, v.media.dicht)); bindDo(); buzz([200, 80, 200]);
      if (!v.media.dicht?.video) [0, 0.45, 0.9].forEach((s) => tone(420, 210, s, 0.4, 'sawtooth', 0.22));
    },
    end() {
      theme(null);
      app.innerHTML = `<main class="screen center"><h1>${v.wins >= v.rounds ? 'Alle kluizen gekraakt!' : v.wins ? `${v.wins} van de ${v.rounds} kluizen gekraakt` : 'De kluis heeft gewonnen'}</h1><div class="awards">${v.awards.map(([a, n, s]) => `<div class="award"><div><span>${a}</span><b>${esc(n)}</b></div><span>${esc(s)}</span></div>`).join('')}</div>${host() ? '<button class="b1" data-do="stop">Terug naar de spellen</button>' : wait('De spelleider kiest zo het volgende spel.')}</main>`; bindDo();
    },
  };
  const refit = () => fit(app);
  addEventListener('pointerdown', wakeAudio); addEventListener('resize', refit);
  return {
    update(nv, av) {
      v = nv; all = av; at = performance.now();
      const id = `${v.phase}${v.round}${host()}${v.inTeam}`; if (id !== phase) { phase = id; clean(); document.querySelector('dialog')?.remove(); screens[v.phase](); scrollTo(0, 0); }
      if (v.phase === 'play') { head(); if (v.inTeam) { piece(); clue(); } }
      if (v.phase === 'unlock') { $('.hn').textContent = `${v.hold.n} van ${v.hold.of} duimen`; $('.hw').textContent = v.hold.waiting.length ? `Wachten op ${v.hold.waiting.join(', ')}` : 'Vasthouden…'; const s = $('.hs'); if (host() && v.hold.skip && !s.firstChild) { s.innerHTML = '<button class="b2 txt" data-do="skip">Open de kluis zonder iedereen</button>'; bindDo(); } }
      if (evN === null) evN = v.event?.n ?? 0;
      else if (v.event && v.event.n > evN) { evN = v.event.n; api.toast(v.event.text, v.event.kind); if (v.event.kind === 'bad') { tone(200, 90, 0, 0.4, 'sawtooth', 0.22); buzz(v.event.by === all.me.id ? 250 : 60); } }
    },
    leave() { clean(); clearInterval(tick); clearTimeout(lockT); removeEventListener('pointerdown', wakeAudio); removeEventListener('resize', refit); theme(null); },
  };
}

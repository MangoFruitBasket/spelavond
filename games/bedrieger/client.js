import { el, esc, tone, wakeAudio } from '../bom/kit.js';
const COL = { bg: '#22143D', col: '#C79BFF', dim: '#45306F', soft: '#CDBBEA' };
const MASK = '<svg class="masker" viewBox="0 0 120 64" aria-hidden="true"><path d="M4 12C24 2 46 6 60 14C74 6 96 2 116 12C118 40 104 60 84 60C72 60 66 48 60 42C54 48 48 60 36 60C16 60 2 40 4 12Z" fill="#C79BFF"/><path d="M20 28C28 18 42 20 48 32C40 40 26 40 20 28ZM100 28C92 18 78 20 72 32C80 40 94 40 100 28Z" fill="#22143D"/></svg>';
const TICK = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-label="klaar"><path d="M4 13L10 19L20 6"/></svg>';
const and = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} en ${l.at(-1)}`);

export function start(app, api) {
  let v = null, all = null, shown = '', evN = null, lastTurn = null, choice = null, wl = null, off = false;
  const $ = (s) => app.querySelector(s), host = () => all.me.host, buzz = (x) => { try { navigator.vibrate?.(x); } catch {} };
  const bg = (c = COL.bg) => { for (const [k, x] of Object.entries({ ...COL, bg: c })) document.documentElement.style.setProperty(`--${k}`, x); };
  // Keep the screen on while everybody talks (only possible over https)
  const awake = async () => { try { if (!off && document.visibilityState === 'visible' && (!wl || wl.released)) { wl = await navigator.wakeLock?.request('screen'); if (off) wl?.release(); } } catch {} };
  const bind = () => app.querySelectorAll('[data-do]').forEach((b) => { b.onclick = () => (b.dataset.do === 'stop' ? api.act('stop') : api.send({ do: b.dataset.do })); });
  const hostBtn = (label, d, cls = 'b1') => (host() ? `<button class="${cls}" data-do="${d}">${label}</button>` : '');
  const list = (l, busy) => `<div class="klaar">${l.map((x) => `<div class="${x.ok ? 'ok' : ''} ${x.on || x.ok ? '' : 'off'}"><span>${esc(x.name)}</span>${x.ok ? TICK : `<small>${x.on ? busy : 'weg'}</small>`}</div>`).join('')}</div>`;
  const ranks = () => `<ol class="stand">${v.ranks.map((x) => `<li class="${x.me ? 'ik' : ''}"><i>${v.ranks.filter((y) => y.n > x.n).length + 1}</i><span>${esc(x.name)}</span><b>${x.n}</b></li>`).join('')}</ol>`;

  // The secret is only on the screen while you hold the card. Both roles look the same from a distance.
  function card(seen) {
    const c = v.card, b = el(`<button class="kaart ${seen ? '' : 'klein'}"><span class="dicht0"><b>Houd vast</b>${seen ? 'om jouw kaart te zien' : 'om je kaart nog eens te zien'}</span><span class="open0" hidden></span></button>`), o = b.querySelector('.open0'), d = b.querySelector('.dicht0');
    const set = (on) => {
      if (o.hidden === !on) return; o.hidden = !on; d.hidden = on;
      o.innerHTML = on ? (c.imp ? `<small>Jij bent</small><b>de bedrieger</b><small>${c.theme ? `Thema: ${esc(c.theme)}` : 'Het thema blijft geheim'}</small>` : `<small>Het geheime woord</small><b>${esc(c.word)}</b><small>Thema: ${esc(c.theme)}</small>`) : '';
      if (on) seen?.();
    };
    b.onpointerdown = (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} set(true); }; b.onpointerup = b.onpointercancel = b.onblur = () => set(false); b.oncontextmenu = (e) => e.preventDefault();
    b.onkeydown = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); set(true); } }; b.onkeyup = () => set(false);
    return b;
  }

  const screens = {
    uitleg() {
      app.innerHTML = `<main class="screen uitleg"><div class="ut"><h1>Zo werkt het</h1>${MASK}</div>
<section><h2><i style="background:#6FB4FF">1</i>Bekijk stiekem je kaart</h2><p>Iedereen krijgt hetzelfde geheime woord. Alleen ${v.nImps > 1 ? `${v.nImps} bedriegers krijgen` : 'de bedrieger krijgt'} geen woord.</p></section>
<section><h2><i style="background:#F4C95D">2</i>Geef om de beurt één hint</h2><p>Zeg één woord dat erbij past. Te duidelijk? Dan raadt de bedrieger het. Te vaag? Dan lijk jij verdacht!</p></section>
<section><h2><i style="background:#FF8CC0">3</i>Overleg en stem</h2><p>Wie heeft de meeste stemmen? Is dat ${v.nImps > 1 ? 'een' : 'de'} bedrieger, dan is die gepakt.${v.nImps > 1 ? ' Eén vinden is genoeg.' : ''}</p></section>
<section><h2><i style="background:#5FD69A">4</i>De laatste kans</h2><p>Een gepakte bedrieger mag het woord één keer raden. Goed? Dan wint de bedrieger toch!</p></section>
<div class="vbp"><p><b>Punten:</b> groep wint: iedereen 1. Zelf goed gestemd: 1 extra. Bedrieger wint: 3.</p></div>
<div class="onder"><button class="b1 ok">Klaar, gelezen</button></div></main>`;
      $('.ok').onclick = () => { wakeAudio(); api.send({ do: 'read' }); };
    },
    role() {
      app.innerHTML = `<main class="screen center"><p class="softt">Ronde ${v.round} van ${v.rounds}</p><h1>Jouw geheime kaart</h1><p class="softt">Zorg dat niemand meekijkt.${v.nImps > 1 ? ` Er zijn <b>${v.nImps} bedriegers</b>.` : ''}</p><div class="kbox" style="width:100%"></div><button class="b1 ok" disabled>Ik weet het</button></main>`;
      $('.kbox').append(card(() => { $('.ok').disabled = false; })); $('.ok').onclick = () => api.send({ do: 'ready' });
    },
    wait() {
      app.innerHTML = `<main class="screen center">${MASK}<h1 class="wn"></h1><p class="softt">Het begint zodra iedereen zijn kaart heeft gezien.</p><div class="wl" style="width:100%"></div><div class="kbox" style="width:100%"></div>${hostBtn('Begin zonder te wachten', 'go', 'b2 txt')}</main>`; $('.kbox').append(card()); bind();
    },
    talk() {
      lastTurn = null;
      app.innerHTML = `<main class="screen"><p class="softt lap"></p><div class="beurt"></div><div class="volg"></div><div class="grow"></div><div class="kbox"></div>${hostBtn('Nu al stemmen', 'tovote', 'link')}</main>`; $('.kbox').append(card()); bind();
    },
    vote() {
      choice = null;
      app.innerHTML = `<main class="screen"><h1>${v.again ? 'Gelijke stand!' : `Wie is ${v.nImps > 1 ? 'een' : 'de'} bedrieger?`}</h1><p class="softt">${v.again ? 'Stem nog één keer. Weer gelijk? Dan ontsnapt de bedrieger.' : 'Overleg met elkaar en stem dan geheim.'}</p><div class="kies">${v.cands.map((x) => `<button data-v="${x.id}" aria-pressed="false">${esc(x.name)}</button>`).join('')}</div><div class="grow"></div><div class="kbox"></div><button class="b1 ok" disabled>Kies iemand</button></main>`;
      $('.kbox').append(card());
      app.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => { choice = +b.dataset.v; app.querySelectorAll('[data-v]').forEach((x) => x.setAttribute('aria-pressed', x === b)); $('.ok').disabled = false; $('.ok').textContent = `Stem op ${b.textContent}`; }; });
      $('.ok').onclick = () => api.send({ do: 'vote', id: choice });
    },
    voted() {
      app.innerHTML = `<main class="screen center">${MASK}<h1 class="wn"></h1><p class="softt">${v.voted ? `Jij stemde op <b>${esc(v.voted)}</b>.` : 'Er wordt gestemd.'}</p><div class="wl" style="width:100%"></div>${hostBtn('Tel de stemmen zonder te wachten', 'count', 'b2 txt')}</main>`; bind();
    },
    suspense() {
      app.innerHTML = `<main class="screen center">${MASK}${v.accused ? `<p class="softt">De meeste stemmen zijn voor</p><h1 class="groot">${esc(v.accused)}</h1><h2 class="puls">Is dat ${v.nImps > 1 ? 'een' : 'de'} bedrieger?</h2>` : '<h1>Weer gelijke stand!</h1><h2 class="puls">Wie was het dan?</h2>'}</main>`;
      for (let i = 0; i < 7; i++) tone(110, 80, i * 0.45, 0.2, 'sine', 0.35); buzz([40, 400, 40, 400, 40, 400, 40]);
    },
    guess() {
      bg('#38102B'); buzz(200);
      app.innerHTML = v.mine ? `<main class="screen center"><h1>Je bent gepakt!</h1><p>Eén laatste kans: wat is het geheime woord?</p><form class="set" style="width:100%"><input class="field" maxlength="40" autocomplete="off" autocapitalize="off" enterkeyhint="send" aria-label="Het geheime woord" placeholder="Het woord is…"><button class="b1">Dit is mijn gok</button></form></main>`
        : `<main class="screen center">${MASK}<h1>${esc(v.accused)} is ${v.nImps > 1 ? 'een' : 'de'} bedrieger!</h1><p>Nog één kans: ${esc(v.accused)} mag het woord raden. Verklap niets!</p>${hostBtn('Geen idee, sla over', 'noguess', 'b2 txt')}</main>`;
      bind(); const f = $('form'); if (f) f.onsubmit = (e) => { e.preventDefault(); const text = f.querySelector('input').value.trim(); if (text) api.send({ do: 'guess', text }); else api.toast('Vul een woord in', 'bad'); };
    },
    result() {
      const x = v.result, many = x.imps.length > 1; bg(x.group ? '#0B2A20' : '#3A0F0C');
      const why = { fout: `${esc(x.accused || '')} was onschuldig.`, gelijk: 'De stemmen bleven gelijk.', geraden: `Gepakt, maar het woord goed geraden: “${esc(x.guess)}”!`, misgeraden: `Gepakt! De gok was “${esc(x.guess)}”.`, geen: 'Gepakt, en het woord niet geraden.', weg: 'De bedrieger is ervandoor.' }[x.why];
      app.innerHTML = `<main class="screen"><h1>${x.group ? 'De groep wint!' : many ? 'De bedriegers winnen!' : 'De bedrieger wint!'}</h1><p>${why}</p><div class="onth"><div><span>${many ? 'Bedriegers' : 'De bedrieger'}</span><b>${esc(and(x.imps))}</b></div><div><span>Het geheime woord</span><b>${esc(x.word)}</b></div></div>${host() && x.why === 'misgeraden' ? '<button class="b2 txt" data-do="allow">De gok was toch goed</button>' : ''}<h2>Wie stemde op wie</h2><ul class="stem">${x.votes.map(([a, b, ok]) => `<li class="${ok ? 'ok' : ''}">${esc(a)} → <b>${esc(b)}</b></li>`).join('')}</ul><h2>Stand</h2>${ranks()}<div class="grow"></div>${host() ? hostBtn(v.round >= v.rounds ? 'Bekijk de einduitslag' : 'Volgende ronde', 'next') : '<p class="softt">De spelleider gaat zo verder.</p>'}</main>`; bind();
      (x.group ? [0, 4, 7, 12] : [7, 6, 3, 0]).forEach((n, i) => tone(330 * 2 ** (n / 12), 330 * 2 ** (n / 12), i * 0.15, 0.4, 'triangle', 0.3));
    },
    end() {
      const w = v.ranks.filter((x) => x.n && x.n === v.ranks[0].n).map((x) => x.name);
      app.innerHTML = `<main class="screen center">${MASK}<h1>${w.length ? `${esc(and(w))} ${w.length > 1 ? 'winnen' : 'wint'}!` : 'Afgelopen!'}</h1>${ranks()}${host() ? '<button class="b1" data-do="stop">Terug naar de spellen</button>' : '<p class="softt">De spelleider kiest zo het volgende spel.</p>'}</main>`; bind();
    },
    late() { app.innerHTML = `<main class="screen center">${MASK}<h1>Deze ronde is al bezig</h1><p class="softt">Je doet mee vanaf de volgende.</p></main>`; },
  };
  function which() {
    if (!v.inTeam && ['role', 'talk', 'guess', 'suspense'].includes(v.phase)) return 'late';
    if (v.phase === 'role') return !v.read ? 'uitleg' : v.iReady ? 'wait' : 'role';
    if (v.phase === 'vote') return v.voted || !v.inTeam ? 'voted' : 'vote';
    return v.phase;
  }
  function fill(id) {
    if (id === 'wait' || id === 'voted') { const l = id === 'wait' ? v.ready : v.voters; $('.wn').textContent = `${l.filter((x) => x.ok).length} van ${l.length} ${id === 'wait' ? 'klaar' : 'gestemd'}`; $('.wl').innerHTML = list(l, id === 'wait' ? 'kijkt nog' : 'denkt nog'); }
    if (id === 'talk') {
      $('.lap').textContent = `Ronde ${v.round} van ${v.rounds}${v.laps > 1 ? `, hint ${v.lap} van ${v.laps}` : ''}`;
      const k = `${v.turn}${v.speaker.id}${v.speaker.on}`; if (k !== lastTurn) {
        lastTurn = k;
        $('.beurt').className = `beurt ${v.mine ? 'ik' : ''}`; $('.beurt').innerHTML = v.mine ? '<h1>Jij bent aan de beurt!</h1><p>Zeg één hint hardop. Niet te duidelijk, niet te vaag.</p>' : `<p>Nu aan de beurt</p><h1>${esc(v.speaker.name)}</h1>`;
        if (v.mine || host()) { const t = v.turn, b = el(`<button class="${v.mine ? 'b1' : 'b2 txt'}">${v.mine ? 'Gezegd, volgende!' : 'Volgende'}</button>`); b.onclick = () => { b.disabled = true; api.send({ do: 'said', turn: t }); }; $('.beurt').append(b); }
        if (v.mine) { buzz([80, 60, 80]); tone(660, 660, 0, 0.12, 'triangle', 0.25); tone(880, 880, 0.12, 0.2, 'triangle', 0.25); }
      }
      $('.volg').innerHTML = v.order.map((x) => `<span class="${x.done ? 'ok' : x.id === v.speaker.id ? 'nu' : ''}">${esc(x.name)}</span>`).join('');
    }
  }
  addEventListener('pointerdown', wakeAudio); document.addEventListener('visibilitychange', awake); awake();
  return {
    update(nv, av) {
      v = nv; all = av; const id = which(), key = [id, v.round, host(), v.again, v.nImps, v.card?.word, v.card?.imp, v.cands?.map((x) => x.id), v.result?.why, id === 'end' && v.ranks.length].join();
      if (key !== shown) { shown = key; document.querySelector('dialog')?.remove(); bg(); screens[id](); scrollTo(0, 0); }
      fill(id);
      if (evN === null) evN = v.event?.n ?? 0; else if (v.event && v.event.n > evN) { evN = v.event.n; api.toast(v.event.text, v.event.kind); }
    },
    leave() { off = true; wl?.release?.().catch?.(() => {}); removeEventListener('pointerdown', wakeAudio); document.removeEventListener('visibilitychange', awake); document.documentElement.removeAttribute('style'); },
  };
}

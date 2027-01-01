import { esc, tone, wakeAudio } from '../bom/kit.js';
const COL = { bg: '#38102B', col: '#FF8CC0', dim: '#6B2B53', soft: '#E9B5CF', ink: '#38102B' };
const TICK = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-label="klaar"><path d="M4 13L10 19L20 6"/></svg>';
const CROWN = '<svg class="kroon" viewBox="0 0 96 64" aria-hidden="true"><path d="M8 14L28 32L48 6L68 32L88 14L80 58H16Z" fill="#F4C95D" stroke="#F4C95D" stroke-width="6" stroke-linejoin="round"/></svg>';
const and = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} en ${l.at(-1)}`);

export function start(app, api) {
  let v = null, all = null, shown = '', choice = null, wl = null, off = false;
  const $ = (s) => app.querySelector(s), host = () => all.me.host, buzz = (x) => { try { navigator.vibrate?.(x); } catch {} };
  const awake = async () => { try { if (!off && document.visibilityState === 'visible' && (!wl || wl.released)) { wl = await navigator.wakeLock?.request('screen'); if (off) wl?.release(); } } catch {} };
  const bind = () => app.querySelectorAll('[data-do]').forEach((b) => { b.onclick = () => (b.dataset.do === 'stop' ? api.act('stop') : api.send({ do: b.dataset.do, round: v.round })); });
  const hostBtn = (label, d, cls = 'b1') => (host() ? `<button class="${cls}" data-do="${d}">${label}</button>` : '');
  const ask = (big) => `<div class="wvo ${big ? '' : 'klein'}"><span>Wie van ons</span><h1>${esc(v.q)}?</h1></div>`;

  const screens = {
    vote() {
      choice = null;
      app.innerHTML = `<main class="screen"><p class="softt">Vraag ${v.round} van ${v.rounds}</p>${ask(true)}<div class="kies">${v.cands.map((x) => `<button data-v="${x.id}" aria-pressed="false">${esc(x.name)}${x.me ? ' (ik)' : ''}</button>`).join('')}</div>${v.round === 1 ? `<p class="softt">${v.imp ? 'Stem geheim en lees je vraag niet voor. Eén van jullie kreeg een andere vraag!' : 'Stem geheim, ook op jezelf mag. Kies je dezelfde als de meesten? Dan krijg je 1 punt.'}</p>` : ''}<div class="grow"></div><div class="onder"><button class="b1 ok" disabled>Kies iemand</button></div>${hostBtn('Andere vraag', 'skip', 'link')}</main>`; bind();
      const q = v.q, round = v.round;
      app.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => { choice = +b.dataset.v; app.querySelectorAll('[data-v]').forEach((x) => x.setAttribute('aria-pressed', x === b)); $('.ok').disabled = false; $('.ok').textContent = `Stem op ${v.cands.find((x) => x.id === choice).me ? 'mezelf' : v.cands.find((x) => x.id === choice).name}`; }; });
      $('.ok').onclick = () => { wakeAudio(); api.send({ do: 'vote', id: choice, q, round }); };
    },
    voted() {
      app.innerHTML = `<main class="screen">${ask()}<h2 class="wn"></h2><p class="softt">${v.voted ? `Jij stemde op <b>${esc(v.voted)}</b>.` : 'Je doet mee vanaf de volgende vraag.'}</p><div class="wl"></div><div class="grow"></div>${hostBtn('Tel de stemmen zonder te wachten', 'count', 'b2 txt')}${hostBtn('Andere vraag', 'skip', 'link')}</main>`; bind();
    },
    accuse() {
      choice = null; const round = v.round; buzz(80);
      app.innerHTML = `<main class="screen">${ask()}<h2>Wie is de imposter?</h2><p class="softt">Eén speler kreeg een andere vraag. Welk antwoord klopt niet? Overleg en tik op je verdachte. Was jouw vraag anders? Laat niets merken!</p><div class="antw">${v.cands.map((x) => `<button data-v="${x.id}" aria-pressed="false" ${x.me ? 'disabled' : ''}><b>${esc(x.name)}${x.me ? ' (ik)' : ''}</b><span>${x.answer ? `koos ${x.answer === x.name ? 'zichzelf' : esc(x.answer)}` : 'stemde niet'}</span></button>`).join('')}</div><div class="grow"></div><div class="onder"><button class="b1 ok" disabled>Kies een verdachte</button></div></main>`;
      app.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => { choice = +b.dataset.v; app.querySelectorAll('[data-v]').forEach((x) => x.setAttribute('aria-pressed', x === b)); $('.ok').disabled = false; $('.ok').textContent = `Het is ${v.cands.find((x) => x.id === choice).name}`; }; });
      $('.ok').onclick = () => { wakeAudio(); api.send({ do: 'accuse', id: choice, round }); };
    },
    accused() {
      app.innerHTML = `<main class="screen">${ask()}<h2 class="wn"></h2><p class="softt">${v.voted ? `Jij verdenkt <b>${esc(v.voted)}</b>.` : 'Je doet mee vanaf de volgende vraag.'}</p><div class="wl"></div><h2>De antwoorden</h2><ul class="stem">${v.cands.map((x) => `<li>${esc(x.name)} → <b>${esc(x.answer || 'niemand')}</b></li>`).join('')}</ul><div class="grow"></div>${hostBtn('Tel de stemmen zonder te wachten', 'count', 'b2 txt')}</main>`; bind();
    },
    unmask() {
      const x = v.result;
      app.innerHTML = `<main class="screen"><div class="wvw ${x.me ? 'ik' : ''}"><p>De imposter was</p><h1 class="groot">${esc(x.imp)}</h1><p>${x.caught ? 'Gepakt!' : x.tie ? 'Ontsnapt! De stemmen waren gelijk.' : `Ontsnapt! De meesten dachten ${esc(and(x.accused))}.`}</p></div>
<div class="onth"><div><span>De vraag van de groep: wie van ons</span><b>${esc(v.q)}?</b></div><div><span>De vraag van ${esc(x.imp)}: wie van ons</span><b>${esc(x.other)}?</b><span>Antwoord: ${esc(x.answer || 'niemand')}</span></div></div><h2>Wie verdacht wie</h2><ul class="stem">${x.votes.map(([a, b, ok]) => `<li class="${ok ? 'ok' : ''}">${esc(a)} → <b>${esc(b)}</b></li>`).join('')}</ul>${x.points ? `<p><b>+${x.points} ${x.points > 1 ? 'punten' : 'punt'}:</b> ${x.me ? 'je bent ontsnapt.' : 'jij had het goed.'}</p>` : ''}<div class="grow"></div>${host() ? `<div class="onder">${hostBtn(v.round >= v.rounds ? 'Bekijk de einduitslag' : 'Volgende vraag', 'next')}</div>` : '<p class="softt">De spelleider gaat zo verder.</p>'}</main>`; bind();
      (x.caught ? [0, 4, 7, 12] : [7, 6, 3, 0]).forEach((n, i) => tone(392 * 2 ** (n / 12), 392 * 2 ** (n / 12), i * 0.13, 0.35, 'triangle', 0.3)); if (x.me) buzz([80, 60, 200]);
    },
    suspense() {
      app.innerHTML = `<main class="screen center">${ask()}<h2 class="puls">${v.imp ? 'De imposter is…' : 'En dat is…'}</h2></main>`;
      for (let i = 0; i < 12; i++) tone(180 + i * 12, 180 + i * 12, i * 0.23, 0.12, 'triangle', 0.25); buzz([40, 420, 40, 420, 40, 420, 40]);
    },
    result() {
      const x = v.result;
      app.innerHTML = `<main class="screen">${ask()}<div class="wvw ${x.me ? 'ik' : ''}">${CROWN}<h1 class="${x.won.length > 1 ? '' : 'groot'}">${esc(and(x.won))}</h1><p>${x.me ? (x.won.length > 1 ? 'Jij bent erbij! ' : 'Dat ben jij! ') : ''}${x.won.length > 1 ? 'Allemaal ' : ''}${x.top} van de ${x.total} stemmen</p></div>
<ul class="balk">${x.tally.map((t) => `<li><span>${esc(t.name)}</span><i style="--w:${t.n / x.top * 100}%"></i><b>${t.n}</b></li>`).join('')}</ul>${x.votes ? `<h2>Wie stemde op wie</h2><ul class="stem">${x.votes.map(([a, b, ok]) => `<li class="${ok ? 'ok' : ''}">${esc(a)} → <b>${esc(b)}</b></li>`).join('')}</ul>` : ''}${x.point ? '<p><b>+1 punt:</b> jij dacht als de meesten.</p>' : ''}<div class="grow"></div>${host() ? `<div class="onder">${hostBtn(v.round >= v.rounds ? 'Bekijk de einduitslag' : 'Volgende vraag', 'next')}</div>` : '<p class="softt">De spelleider gaat zo verder.</p>'}</main>`; bind();
      [0, 4, 7, 12].forEach((n, i) => tone(392 * 2 ** (n / 12), 392 * 2 ** (n / 12), i * 0.11, 0.35, 'triangle', 0.3)); if (x.me) buzz([80, 60, 200]);
    },
    end() {
      const w = v.ranks.filter((x) => x.n && x.n === v.ranks[0].n).map((x) => x.name);
      app.innerHTML = `<main class="screen"><h1>${v.titles.length ? (v.imp ? 'De imposters' : 'Zo zijn wij') : 'Afgelopen!'}</h1>${v.titles.length ? `<ul class="titels">${v.titles.map((t) => `<li><b>${esc(and(t.who))}</b><span>${esc(t.q)}</span></li>`).join('')}</ul>` : ''}${w.length ? `<h2>${esc(and(w))} ${v.imp ? (w.length > 1 ? 'winnen!' : 'wint!') : `${w.length > 1 ? 'kennen' : 'kent'} de groep het best`}</h2>` : ''}<ol class="stand">${v.ranks.map((x) => `<li class="${x.me ? 'ik' : ''}"><i>${v.ranks.filter((y) => y.n > x.n).length + 1}</i><span>${esc(x.name)}</span><b>${x.n}</b></li>`).join('')}</ol><div class="grow"></div>${host() ? '<button class="b1" data-do="stop">Terug naar de spellen</button>' : '<p class="softt">De spelleider kiest zo het volgende spel.</p>'}</main>`; bind();
    },
  };
  addEventListener('pointerdown', wakeAudio); document.addEventListener('visibilitychange', awake); awake();
  return {
    update(nv, av) {
      v = nv; all = av; const id = v.phase === 'vote' && (v.voted || !v.inTeam) ? 'voted' : v.phase === 'accuse' && (v.voted || !v.inTeam) ? 'accused' : v.phase === 'result' && v.imp ? 'unmask' : v.phase, key = [id, v.round, v.q, host(), v.cands?.map((x) => x.id + x.name)].join('|');
      if (key !== shown) { shown = key; document.querySelector('dialog')?.remove(); for (const [k, x] of Object.entries(COL)) document.documentElement.style.setProperty(`--${k}`, x); screens[id](); scrollTo(0, 0); }
      if (id === 'voted' || id === 'accused') { $('.wn').textContent = `${v.voters.filter((x) => x.ok).length} van ${v.voters.length} gestemd`; $('.wl').innerHTML = `<div class="klaar">${v.voters.map((x) => `<div class="${x.ok ? 'ok' : ''} ${x.on || x.ok ? '' : 'off'}"><span>${esc(x.name)}</span>${x.ok ? TICK : `<small>${x.on ? 'denkt nog' : 'weg'}</small>`}</div>`).join('')}</div>`; }
    },
    leave() { off = true; wl?.release?.().catch?.(() => {}); removeEventListener('pointerdown', wakeAudio); document.removeEventListener('visibilitychange', awake); document.documentElement.removeAttribute('style'); },
  };
}

import qrcode from '/lib/qrcode.mjs';
const app = document.getElementById('app'), $ = (s, r = app) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// ?speler=2 gives an extra player in the same browser, handy for testing
const slot = new URLSearchParams(location.search).get('speler') || '', KEY = 'spelavond' + slot;
let mem = {}; try { mem = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
const save = (o) => { mem = { ...mem, ...o }; try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch {} };
// The QR code carries the party code behind the #
const fromLink = decodeURIComponent(location.hash.slice(1)).trim().toUpperCase(); if (/^[A-Z0-9]{4,12}$/.test(fromLink)) save({ code: fromLink });
let view = null, es = null, last = 0, shown = '', client = null, clientId = '', rejoined = false, version = null;

export function toast(text, kind = '') { const t = document.getElementById('toast'); t.textContent = text; t.className = `on ${kind}`; clearTimeout(toast.t); toast.t = setTimeout(() => { t.className = kind; }, 2200); }
async function post(url, data) {
  try { const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); return await r.json(); }
  catch { toast('Geen verbinding, probeer het nog eens', 'bad'); return { error: true }; }
}
async function act(type, data = {}) { const o = await post('/api/act', { token: mem.token, type, ...data }); if (o.gone) gone(); else if (typeof o.error === 'string') toast(o.error, 'bad'); return o; }

function connect() {
  es?.close(); last = Date.now();
  es = new EventSource('/api/events?token=' + encodeURIComponent(mem.token));
  es.addEventListener('hi', () => { last = Date.now(); });
  es.onmessage = (e) => { last = Date.now(); document.getElementById('offline').hidden = true; const v = JSON.parse(e.data); if (v.gone) return gone(v.kicked); rejoined = false; version ??= v.version; if (v.version !== version && v.stage === 'lobby') return location.reload(); view = v; view.at = performance.now(); render(); };
  es.onerror = () => { document.getElementById('offline').hidden = false; };
}
// Phones freeze pages in the background: check the line when they come back.
const check = () => { if (es && document.visibilityState === 'visible' && Date.now() - last > 12000) connect(); };
setInterval(check, 3000); document.addEventListener('visibilitychange', () => { if (es && document.visibilityState === 'visible') connect(); });
async function gone(kicked) {
  es?.close(); es = null; view = null; client?.leave?.(); clientId = ''; client = null;
  const was = mem.token; save({ token: null });
  // Server restarted: slip back in under the same name. Removed by the host twice in a row: ask.
  if (was && mem.name && !rejoined && !kicked) { rejoined = true; const o = await post('/api/join', { name: mem.name, code: mem.code }); if (o.token) { save({ token: o.token }); return connect(); } }
  shown = ''; joinScreen();
}

function screen(id, html) { if (shown === id) return false; shown = id; document.documentElement.removeAttribute('style'); app.innerHTML = html; scrollTo(0, 0); return true; }
function joinScreen() {
  screen('join', `<main class="screen"><div class="grow"></div><h1>Spelavond</h1><p class="softt">Vul je naam in en doe mee.</p><form class="set"><label for="nm">Jouw naam</label><input id="nm" class="field" maxlength="16" autocomplete="off" autocapitalize="words" enterkeyhint="go" value="${esc(mem.name || '')}"><div class="set cd" hidden><label for="cd">Code</label><input id="cd" class="field" maxlength="12" autocomplete="off" autocapitalize="characters" enterkeyhint="go" value="${esc(mem.code || '')}"></div><button class="b1">Meedoen</button><button type="button" class="link ik">Ik ben de spelleider</button></form><div class="grow"></div><div class="grow"></div></main>`);
  $('.ik').onclick = () => { $('.cd').hidden = false; $('.ik').hidden = true; $('.cd label').textContent = 'Jouw spelleiderscode'; $('#cd').value = ''; $('#cd').focus(); };
  $('form').onsubmit = async (e) => { e.preventDefault(); const name = $('#nm').value.trim(); if (!name) return toast('Vul eerst je naam in', 'bad'); const code = $('#cd').value.trim().toUpperCase(), o = await post('/api/join', { name, code }); if (o.token) { save({ token: o.token, name, code }); connect(); } else if (o.needCode) { const c = $('.cd'), first = c.hidden && !code; c.hidden = false; $('#cd').focus(); if (!first) toast(o.error, 'bad'); } else if (typeof o.error === 'string') toast(o.error, 'bad'); };
}
const qr = () => { const q = qrcode(0, 'M'); q.addData(location.origin + '/#' + view.code); q.make(); return q.createSvgTag({ scalable: true, margin: 0 }); };
const people = () => view.players.map((p) => `<li class="${p.on ? '' : 'off'}">${esc(p.name)}${p.host ? ' <small>spelleider</small>' : ''}${view.me.host && p.id !== view.me.id ? `<button data-kick="${p.id}" aria-label="${esc(p.name)} verwijderen"><svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M5 5L19 19M19 5L5 19"/></svg></button>` : ''}</li>`).join('');
const bindPeople = (root) => root.querySelectorAll('[data-kick]').forEach((b) => { b.onclick = () => { const p = view.players.find((x) => x.id === +b.dataset.kick); if (p && confirm(`${p.name} verwijderen?`)) act('kick', { id: p.id }); }; });

function lobby() {
  const me = view.me, g = view.games.find((x) => x.id === view.picked), host = view.players.find((p) => p.host);
  if (me.host && g) return setup(g);
  if (screen('lobby' + me.host, `<main class="screen"><h1>${me.host ? 'Kies een spel' : `Hoi ${esc(me.name)}!`}</h1><div class="games"></div><h2 class="cnt"></h2><ul class="people"></ul><p class="softt">Meedoen? Scan de code of ga naar <b class="url"></b> met code <b>${esc(view.code)}</b></p><div class="qr">${qr()}</div><div class="grow"></div><button class="link nm">Mijn naam wijzigen</button><button class="link ${me.host ? 'hc' : 'tk'}">${me.host ? 'Mijn spelleiderscode instellen' : 'Spelleider worden'}</button><p class="softt" style="text-align:center;font-size:14px">${view.version ? `Versie ${esc(view.version)}` : ''}</p></main>`)) {
    $('.url').textContent = location.host;
    $('.tk')?.addEventListener('click', takeOver);
    $('.hc')?.addEventListener('click', setCode);
    $('.nm').onclick = async () => { const n = prompt('Jouw naam', view.me.name)?.trim(); if (n) { await act('rename', { name: n }); save({ name: n }); } };
  }
  $('.games').innerHTML = me.host
    ? `<div class="set">${view.games.map((x) => `<button class="card" data-g="${x.id}" style="background:${x.color}"><h2>${esc(x.name)}</h2><p>${esc(x.desc)}</p></button>`).join('')}<div class="card ghost"><h2>Binnenkort meer</h2><p>Hier komen nieuwe spellen.</p></div></div>`
    : `<p>${view.hostOnline ? `${esc(host?.name || '')} kiest ${g ? 'de instellingen van' : 'een spel'}${g ? ` <b>${esc(g.name)}</b>` : ''}. Even wachten…` : 'De spelleider is weg.'}</p>${view.hostOnline ? '' : '<button class="b1 take" style="margin-top:12px">Word spelleider</button>'}`;
  $('.games').querySelectorAll('[data-g]').forEach((b) => { b.onclick = () => act('pick', { game: b.dataset.g }); });
  $('.take')?.addEventListener('click', () => act('takeover'));
  $('.cnt').textContent = `${view.players.length} ${view.players.length === 1 ? 'speler' : 'spelers'}`;
  $('.people').innerHTML = people(); bindPeople(app);
}
function setup(g) {
  if (screen('setup' + g.id, `<main class="screen"><h1>${esc(g.name)}</h1><div class="sets set" style="gap:18px"></div>${g.settings.filter((s) => s.type === 'text').map((s) => `<div class="set" data-t="${s.id}" hidden><label for="t-${s.id}">${esc(s.label)}</label><textarea id="t-${s.id}" class="field" maxlength="${s.max}">${esc(view.settings[s.id])}</textarea></div>`).join('')}<h2 class="cnt"></h2><ul class="people"></ul>${g.media ? '<h2>Eigen foto of video</h2><div class="meds set"></div>' : ''}<div class="grow"></div><button class="b1 go">Start</button><button class="link back">Ander spel kiezen</button></main>`)) { const texts = async () => { for (const t of app.querySelectorAll('[data-t]:not([hidden])')) await act('set', { id: t.dataset.t, value: t.querySelector('textarea').value }); };
    app.querySelectorAll('[data-t] textarea').forEach((t) => { t.onchange = texts; }); $('.go').onclick = async () => { await texts(); act('start'); }; $('.back').onclick = () => act('pick', { game: null }); }
  for (const s of g.settings) if (s.type === 'text') { const t = $(`[data-t="${s.id}"]`), was = t.hidden; t.hidden = view.settings[s.only[0]] !== s.only[1]; if (was && !t.hidden) setTimeout(() => t.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50); }
  $('.sets').innerHTML = g.settings.filter((s) => s.type !== 'text').map((s) => `<div class="set"><span>${esc(s.label)}</span>${s.type === 'number' ? `<div class="numb"><button class="b2" data-s="${s.id}" data-n="${view.settings[s.id] - 1}" aria-label="Minder">−</button><b>${view.settings[s.id]}</b><button class="b2" data-s="${s.id}" data-n="${view.settings[s.id] + 1}" aria-label="Meer">+</button></div>` : `<div class="seg ${s.options.length > 4 ? 'many' : ''}">${s.options.map((o) => `<button data-s="${s.id}" data-v="${o.v}" class="${view.settings[s.id] === o.v ? 'on' : ''}" aria-pressed="${view.settings[s.id] === o.v}">${esc(o.label)}</button>`).join('')}</div>`}</div>`).join('');
  $('.sets').querySelectorAll('[data-s]').forEach((b) => { b.onclick = () => act('set', { id: b.dataset.s, value: b.dataset.v ?? +b.dataset.n }); });
  if (g.media) {
    $('.meds').innerHTML = g.media.filter((x) => x.file || !x.from || view.settings.rounds >= x.from).map((x) => `<div class="med">${x.file ? (x.file.video ? `<video src="${x.file.url}#t=0.1" muted playsinline preload="metadata"></video>` : `<img src="${x.file.url}" alt="">`) : '<i></i>'}<div><span>${esc(x.label)}</span><p><button class="link" data-pre="${x.id}">Bekijk</button><button class="b2" data-up="${x.id}">${x.file ? 'Wijzig' : 'Kies'}</button>${x.file ? `<button class="link" data-un="${x.id}">Weg</button>` : ''}</p></div></div>`).join('');
    $('.meds').querySelectorAll('[data-up]').forEach((b) => { b.onclick = () => sendMedia(b.dataset.up); });
    $('.meds').querySelectorAll('[data-pre]').forEach((b) => { b.onclick = () => preview(b.dataset.pre); });
    $('.meds').querySelectorAll('[data-un]').forEach((b) => { b.onclick = () => { if (confirm('Deze foto of video weghalen?')) act('unmedia', { slot: b.dataset.un }); }; });
  }
  const n = view.players.filter((p) => p.on).length;
  $('.cnt').textContent = `${n} ${n === 1 ? 'speler' : 'spelers'}`; $('.people').innerHTML = people(); bindPeople(app);
  $('.go').disabled = n < g.min; $('.go').textContent = n < g.min ? `Nog ${g.min - n} speler${g.min - n > 1 ? 's' : ''} nodig` : 'Start';
}
// Try out an end screen, only on this phone
let closePreview = null;
async function preview(slot) {
  closePreview?.(); const id = view.picked, file = view.games.find((x) => x.id === id)?.media?.find((x) => x.id === slot)?.file, m = await import(`/games/${id}/client.js`), y = scrollY;
  if (!view || view.stage !== 'lobby') return;
  const box = document.createElement('div'), inner = document.createElement('div'), x = document.createElement('button'), nop = () => {}; box.className = 'prev'; x.className = 'b2'; x.textContent = 'Sluiten'; box.append(inner, x); document.body.append(box); document.body.style.overflow = 'hidden';
  const c = m.start(inner, { ...api, send: () => closePreview?.(), act: () => closePreview?.(), hostMenu: nop });
  closePreview = () => { closePreview = null; c.leave?.(); box.remove(); document.body.style.overflow = ''; document.documentElement.removeAttribute('style'); scrollTo(0, y); }; x.onclick = () => closePreview?.();
  const v = m.preview(slot, file); if (v.media) c.update(v, { me: { id: view.me.id, host: true }, players: [] });
}
// Some GIFs play only once: set them to repeat for ever
async function loopGif(f) {
  const b = new Uint8Array(await f.arrayBuffer()), tag = [0x21, 0xFF, 0x0B, ...new TextEncoder().encode('NETSCAPE2.0')], at = 13 + (b[10] & 128 ? 3 << ((b[10] & 7) + 1) : 0);
  for (let i = at; i < Math.min(b.length - 19, at + 5000); i++) if (tag.every((x, k) => b[i + k] === x)) { b[i + 16] = b[i + 17] = 0; return new Blob([b], { type: f.type }); }
  return new Blob([b.slice(0, at), new Uint8Array([...tag, 3, 1, 0, 0, 0]), b.slice(at)], { type: f.type });
}
// Photos are made smaller first (that also drops the location stored in them); videos go as they are
function sendMedia(slot) {
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*,video/*'; i.hidden = true; document.body.append(i);
  i.oncancel = () => i.remove();
  i.onchange = async () => {
    let f = i.files[0]; i.remove(); if (!f) return;
    try {
      if (f.type === 'image/gif') f = await loopGif(f);
      else if (f.type.startsWith('image/') && f.type !== 'image/webp') { const b = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); f = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.88)); }
    } catch { return toast('Deze foto kan niet, probeer een andere', 'bad'); }
    const x = new XMLHttpRequest(); x.open('POST', `/api/media?slot=${slot}&token=${encodeURIComponent(mem.token)}`); x.setRequestHeader('Content-Type', f.type);
    x.upload.onprogress = (e) => toast(`Versturen… ${Math.round(e.loaded / e.total * 100)}%`);
    x.onerror = () => toast('Versturen is niet gelukt', 'bad');
    x.onload = () => { let o = {}; try { o = JSON.parse(x.responseText); } catch {} if (o.ok) setTimeout(() => preview(slot), 400); o.ok ? toast('Opgeslagen') : toast(o.error || 'Versturen is niet gelukt', 'bad'); };
    x.send(f);
  };
  i.click();
}
async function render() {
  if (view.stage === 'game') closePreview?.();
  if (view.stage !== 'game') { if (clientId) { client?.leave?.(); client = null; clientId = ''; shown = ''; } document.querySelector('dialog')?.remove(); return lobby(); }
  const now = view.picked + '#' + view.gameNo;
  if (clientId !== now) { client?.leave?.(); document.querySelector('dialog')?.remove(); clientId = now; client = null; shown = 'game'; app.innerHTML = ''; const id = clientId, m = await import(`/games/${view.picked}/client.js`); if (clientId !== id || !view) return; client = m.start(app, api); }
  client?.update(view.game, view);
  // Screens without the three dots get the host's menu at the bottom
  if (client && !$('.menu') && !$('.hm')) { const b = document.createElement('button'); b.className = 'link hm'; b.textContent = 'Menu van de spelleider'; b.onclick = () => hostMenu(); $('main')?.append(b); }
}
const api = { send: (data) => act('game', { data }), toast, act, esc, hostMenu, people: () => view.players };
// The host can remove people whose phone died, or stop the game
const takeOver = () => { const h = view.players.find((p) => p.host); const ask = view.hasHostCode && view.hostOnline, t = h ? `${h.name} is nu spelleider. ` : '';
  if (!ask) { if (confirm(`${t}Wil jij het overnemen?`)) act('takeover'); return; }
  const code = prompt(`${t}Vul de spelleiderscode in`)?.trim().toUpperCase(); if (code) act('takeover', { code }).then((o) => { if (o.ok) { save({ code }); toast('Jij bent nu spelleider'); } }); };
async function setCode() {
  const old = view.hasHostCode ? prompt('Vul eerst je oude spelleiderscode in') : ''; if (old === null) return;
  const code = prompt('Kies je spelleiderscode: 4 tot 12 letters of cijfers')?.trim().toUpperCase(); if (!code) return;
  const o = await act('hostcode', { old, code }); if (o.ok) { save({ code }); toast('Opgeslagen. Met deze code ben jij overal spelleider'); }
}
function hostMenu(extra = []) {
  if (!view.me.host) return takeOver();
  document.querySelector('dialog')?.remove();
  const d = document.createElement('dialog'), off = view.players.filter((p) => !p.on);
  d.innerHTML = `<div class="in"><h2>Spelleider</h2>${off.length ? `<p>Geen verbinding met:</p><ul class="people">${off.map((p) => `<li>${esc(p.name)}</li>`).join('')}</ul>${off.map((p) => `<button class="b2 txt" data-k="${p.id}">Speel verder zonder ${esc(p.name)}</button>`).join('')}` : '<p class="softt">Iedereen is verbonden.</p>'}${extra.map((x, i) => `<button class="b2 txt" data-x="${i}">${esc(x[0])}</button>`).join('')}<button class="b2 txt again">Opnieuw beginnen</button><button class="b2 txt stop">Spel stoppen</button><button class="b1 close">Verder spelen</button></div>`;
  document.body.append(d); d.showModal(); const close = () => { d.close(); d.remove(); };
  d.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => { act('kick', { id: +b.dataset.k }); close(); }; });
  d.querySelectorAll('[data-x]').forEach((b) => { b.onclick = () => { extra[+b.dataset.x][1](); close(); }; });
  d.querySelector('.again').onclick = () => { if (confirm('Opnieuw beginnen voor iedereen?')) { act('restart'); close(); } };
  d.querySelector('.stop').onclick = () => { if (confirm('Spel stoppen voor iedereen?')) { act('stop'); close(); } }; d.querySelector('.close').onclick = close;
}
if (mem.token) connect(); else joinScreen();

// De Bom: one bomb, one part per player, every rule in someone else's hands.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { codeName, makeCodes, rng, SHAPES, WIRES } from './logic.js';

// Every file in /puzzles is a puzzle. Add a file, restart, done.
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'puzzles');
const puzzles = new Map();
for (const f of fs.readdirSync(DIR).filter((n) => n.endsWith('.js')).sort()) {
  try { const z = (await import(pathToFileURL(path.join(DIR, f)))).default; puzzles.set(f.slice(0, -3), z); }
  catch (e) { console.error(`Puzzle "${f}" could not be loaded:`, e); }
}
console.log(`  ${puzzles.size} puzzles`);

// FAST shortens the waits, for the automatic test
const FAST = process.env.FAST ? 10 : 1, FUSE = 4000 / FAST, BRIEF = 6000 / FAST, HOLD = 1500 / FAST, LOCK = 3000 / FAST;

export default {
  name: 'De Bom', desc: 'Maak samen de bom onschadelijk. Iedereen heeft een onderdeel, niemand weet alles.', color: '#FF8A5C', min: 2, max: 15,
  // `from`: only offered with at least that many rounds. A win without its own picture falls back to bom-uit.
  media: [...[1, 2, 3, 4].map((n) => ({ id: `bom-${n}`, label: `${n}e gewonnen ronde`, from: n + 1 })), { id: 'bom-alles', label: 'Laatste bom onschadelijk' }, { id: 'bom-uit', label: 'Andere gewonnen rondes', from: 6 }, { id: 'bom-boem', label: 'De bom gaat af' }],
  settings: [
    { id: 'rounds', label: 'Aantal rondes', type: 'number', min: 1, max: 12, def: 4 },
    { id: 'level', label: 'Moeilijkheid', def: 'up', options: [{ v: 'up', label: 'Loopt op' }, { v: '1', label: 'Makkelijk' }, { v: '2', label: 'Normaal' }, { v: '3', label: 'Moeilijk' }] },
    { id: 'time', label: 'Tijd per ronde', def: 'auto', options: [{ v: 'auto', label: 'Auto' }, { v: '3', label: '3 min' }, { v: '5', label: '5 min' }, { v: '8', label: '8 min' }] },
    { id: 'mistakes', label: 'Fouten toegestaan', def: 'auto', options: [{ v: 'auto', label: 'Auto' }, { v: '3', label: '3' }, { v: '6', label: '6' }, { v: '99', label: 'Onbeperkt' }] },
    { id: 'defuser', label: 'Ontmantelaar bij een oneven aantal', def: 'aan', options: [{ v: 'aan', label: 'Aan' }, { v: 'uit', label: 'Uit' }] },
  ],
  puzzles: () => [...puzzles].map(([id, z]) => ({ id, title: z.title })),

  create(ctx) {
    const r = rng(), S = ctx.settings, stats = new Map();
    let bag = [], round = 0, phase = '', pieces = [], team = [], until = 0, startAt = 0, mistakes = 0, maxM = 3, level = 1, holding = new Set(), holdSince = 0, event = null, evN = 0, why = '', leftAtEnd = 0, wins = 0, media = {}, skipAt = 0, dur = 1;
    let cutter = null, table = []; const turns = new Map(); // with an odd number, one player gets the bomb itself
    let briefed = false; const ready = new Set(); // the instructions, only before the first bomb
    const stat = (id) => { if (!stats.has(id)) stats.set(id, { solved: 0, wrong: 0, best: null }); return stats.get(id); };
    const locks = new Map();
    const draw = () => { if (!bag.length) bag = r.shuffle([...puzzles.keys()]); return bag.pop(); };
    const say = (kind, text, by) => { event = { n: ++evN, kind, text, by }; };

    // Solved a part? Then the defuser tells you the shape, you tell them the number, and they know the wire.
    function lead() {
      const ns = r.some([1, 2, 3, 4, 5, 6, 7, 8, 9], 4), keys = r.shuffle(Object.keys(SHAPES)).map((s, i) => [s, ns[i]]), [shape, num] = r.pick(keys);
      return { keys, shape, screws: r.some([...Array(20).keys()].map((x) => x + 1), 4), wires: r.shuffle(table.map((t) => t[0])), right: table.find((t) => t[1].includes(num))[0] };
    }
    function begin(n) {
      const now = ctx.players().slice(0, 15);
      if (now.length < 2) { say('info', 'Er zijn minstens 2 spelers nodig'); return ctx.changed(); }
      round = n; team = now.map((p) => p.id); pieces = []; mistakes = 0; why = ''; holding.clear(); holdSince = 0; locks.clear();
      level = S.level === 'up' ? (S.rounds < 2 ? 2 : 1 + Math.round(2 * (round - 1) / (S.rounds - 1))) : Number(S.level);
      const N = team.length; cutter = null; table = [];
      if (N % 2 && S.defuser !== 'uit') { const least = Math.min(...team.map((id) => turns.get(id) || 0)); cutter = r.pick(team.filter((id) => (turns.get(id) || 0) === least)); }
      const crew = team.filter((id) => id !== cutter), W = crew.length, layers = W === 2 ? 3 : W <= 4 ? 2 : 1, codes = makeCodes(r, W * layers, level);
      // The defuser's table: which number means which wire
      const cols = r.some(Object.keys(WIRES), level === 3 ? 4 : 3), nums = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      if (cutter) table = cols.map((c, i) => [c, nums.filter((_, k) => k % cols.length === i).sort()]);
      const used = new Set();
      for (let l = 0; l < layers; l++) {
        // One random circle: A is helped by B, B by C, and so on. So never your own rule, and never a pair helping only each other.
        const circle = r.shuffle([...crew]), help = crew.map((id) => circle[(circle.indexOf(id) + 1) % W]);
        crew.forEach((owner, i) => {
          let id = draw(), tries = 0; const skipped = [];
          while (used.has(id) && used.size < puzzles.size && tries++ < 40) { skipped.push(id); id = draw(); }
          bag.unshift(...skipped); used.add(id);
          const made = puzzles.get(id).make(r, level);
          pieces.push({ key: `${round}-${evN}-${pieces.length}-${r.int(100, 999)}`, id, ...made, owner, helper: help[i], code: codes[pieces.length], layer: l, solved: false, cut: false, since: 0, ...(cutter && lead()) });
        });
      }
      maxM = S.mistakes === 'auto' ? (N <= 4 ? 3 : N <= 9 ? 4 : 5) : Number(S.mistakes);
      const secs = S.time === 'auto' ? Math.round((105 + 45 * layers + 8 * N + (cutter ? 5 * pieces.length : 0)) * (level === 3 ? 0.9 : level === 1 ? 1.1 : 1)) : Number(S.time) * 60;
      media = { open: ctx.media('bom-uit'), dicht: ctx.media('bom-boem'), alles: ctx.media('bom-alles') };
      dur = secs * 1000;
      if (briefed) light(BRIEF); else phase = 'read';
      ctx.changed();
    }
    function light(wait) { phase = 'brief'; if (cutter) turns.set(cutter, (turns.get(cutter) || 0) + 1); startAt = Date.now() + wait; until = startAt + dur; ctx.changed(); }
    // Everyone has read the instructions (or the host does not want to wait): light the fuse
    function go() {
      if (phase !== 'read') return;
      if (!team.every(ctx.isOnline) && ctx.players().length >= 2) begin(round); // leave out dead phones
      briefed = true; light(FUSE);
    }
    const checkReady = () => { const h = holders(); if (phase === 'read' && h.length >= 2 && h.every((id) => ready.has(id))) go(); };
    const mine = (id) => pieces.find((x) => x.owner === id && !x.solved);
    const rule = (id) => pieces.find((x) => x.helper === id && !x.solved);
    function fail(reason) { phase = 'fail'; why = reason; leftAtEnd = Math.max(0, until - Date.now()); ctx.changed(); }
    function solve(x, by) {
      x.solved = true; if (!cutter) x.cut = true;
      if (by) { const s = stat(by), t = Date.now() - Math.max(x.since || 0, startAt); s.solved++; if (s.best === null || t < s.best) s.best = t; }
      const nxt = mine(x.owner); if (nxt) nxt.since = Date.now();
      finish();
    }
    function finish() {
      if (phase === 'play' && pieces.every((y) => y.cut)) { phase = 'unlock'; leftAtEnd = Math.max(0, until - Date.now()); holding.clear(); holdSince = 0; skipAt = Date.now() + 15000; }
    }
    const holders = () => team.filter(ctx.isOnline);
    const checkHold = () => { const h = holders(), all = h.length > 0 && h.every((id) => holding.has(id)); if (all && !holdSince) holdSince = Date.now(); if (!all) holdSince = 0; };
    // Winning the last bomb with none lost goes straight to the big finish, which has its own picture
    const opened = () => {
      wins++; const last = round >= S.rounds; phase = last && wins >= S.rounds ? 'end' : 'open';
      media = { ...media, open: ctx.media(last ? 'bom-alles' : `bom-${wins}`) || ctx.media('bom-uit'), alles: ctx.media('bom-alles') }; ctx.changed();
    };

    const timer = setInterval(() => {
      const t = Date.now();
      if (phase === 'brief' && t >= startAt) { phase = 'play'; ctx.changed(); }
      else if (phase === 'play' && t >= until) fail('tijd');
      else if (phase === 'unlock' && holdSince && t - holdSince >= HOLD) opened();
      else if (phase === 'unlock' && skipAt && t >= skipAt) { skipAt = 0; ctx.changed(); }
    }, 100);
    begin(1);

    return {
      stop() { clearInterval(timer); },
      offline(id) { holding.delete(id); checkHold(); checkReady(); },
      // Player really gone: their part and the rule they held are switched off for free, so nobody gets stuck.
      left(id) {
        ready.delete(id);
        if (phase === 'read' && ctx.players().length >= 2) { begin(round); return checkReady(); }
        team = team.filter((x) => x !== id); holding.delete(id);
        if (phase === 'play' || phase === 'brief') for (const x of pieces) { if (id === cutter) x.cut = x.solved; if (x.owner === id || (!x.solved && x.helper === id)) { x.cut = true; if (!x.solved) solve(x); } }
        if (id === cutter) cutter = null;
        if (phase === 'brief' && pieces.every((y) => y.cut)) phase = 'play';
        finish();
        checkHold(); ctx.changed();
      },
      action(p, m, host) {
        const now = Date.now();
        if (m.do === 'answer' && phase === 'play') {
          const x = mine(p.id);
          if (!x || x.key !== m.key) return { late: true };
          const wait = (locks.get(p.id) || 0) - now;
          if (wait > 0) return { wait };
          let good = false;
          try { const z = puzzles.get(x.id); good = z.check ? !!z.check(x.answer, m.value) : JSON.stringify(x.answer) === JSON.stringify(m.value); } catch {}
          if (good) { solve(x, p.id); say('good', `${p.name} heeft een onderdeel uitgezet`, p.id); return { good: true }; }
          if (m.soft) return { good: false };
          mistakes++; stat(p.id).wrong++; locks.set(p.id, now + LOCK);
          say('bad', `Fout bij ${p.name}!`, p.id);
          if (mistakes >= maxM) fail('fouten');
          return { good: false, wait: LOCK };
        }
        if (m.do === 'cut' && phase === 'play' && p.id === cutter) {
          const x = pieces.find((y) => y.key === m.key), wait = (locks.get(p.id) || 0) - now;
          if (!x || !x.solved || x.cut) return { late: true };
          if (wait > 0) return { wait };
          if (m.wire === x.right) { x.cut = true; stat(p.id).cuts = (stat(p.id).cuts || 0) + 1; say('good', `De draad van ${codeName(x.code)} is door`, p.id); finish(); return { good: true }; }
          mistakes++; stat(p.id).wrong++; locks.set(p.id, now + LOCK); say('bad', `Verkeerde draad bij ${codeName(x.code)}!`, p.id);
          if (mistakes >= maxM) fail('fouten');
          return { good: false, wait: LOCK };
        }
        if (m.do === 'ready' && phase === 'read') { ready.add(p.id); checkReady(); return; }
        if (m.do === 'hold' && phase === 'unlock') { if (m.on) holding.add(p.id); else holding.delete(p.id); checkHold(); return; }
        if (!host) return;
        if (m.do === 'go') return go();
        if (m.do === 'skip' && phase === 'unlock') return opened();
        if (m.do === 'giveup' && phase === 'play') return fail('gestopt');
        if (m.do === 'retry' && phase === 'fail') return begin(round);
        if (m.do === 'next' && (phase === 'open' || phase === 'fail')) { if (round >= S.rounds) { phase = 'end'; return; } return begin(round + 1); }
      },
      view(p) {
        const now = Date.now(), inTeam = team.includes(p.id), a = mine(p.id), b = rule(p.id), playing = phase === 'play' || phase === 'brief';
        const v = {
          phase, round, rounds: S.rounds, level, wins, event, why, media, inTeam, dur, mistakes, maxM: maxM > 50 ? 0 : maxM,
          startIn: Math.max(0, startAt - now), left: phase === 'play' ? Math.max(0, until - now) : phase === 'brief' ? until - startAt : leftAtEnd,
          done: pieces.filter((x) => x.cut).length, total: pieces.length,
          segs: pieces.map((x) => ({ s: x.cut ? 1 : x.solved ? 2 : 0, m: x === a ? 1 : 0 })),
          wait: Math.max(0, (locks.get(p.id) || 0) - now), again: a ? pieces.filter((x) => x.owner === p.id && !x.solved).length - 1 : 0,
        };
        if (cutter && (playing || phase === 'read')) v.cutter = { name: ctx.nameOf(cutter), me: p.id === cutter };
        if (phase === 'play' && cutter) {
          if (p.id === cutter) v.bomb = { table, parts: pieces.map((x) => ({ key: x.key, code: x.code, shape: x.shape, screws: x.screws, wires: x.wires, solved: x.solved, cut: x.cut })) };
          else v.lead = pieces.filter((x) => x.owner === p.id && x.solved && !x.cut).map((x) => ({ code: x.code, keys: x.keys }));
        }
        if (playing && inTeam) {
          v.piece = a && phase === 'play' ? { key: a.key, id: a.id, code: a.code, data: a.piece } : null;
          v.clue = b && phase === 'play' ? { key: b.key, id: b.id, code: b.code, data: b.clue } : null;
          v.code = a?.code;
        }
        if (phase === 'read') { v.ready = team.map((id) => ({ name: ctx.nameOf(id), ok: ready.has(id), on: ctx.isOnline(id) })); v.iRead = ready.has(p.id); }
        if (phase === 'unlock') { v.hold = { n: holders().filter((id) => holding.has(id)).length, of: holders().length, waiting: holders().filter((id) => !holding.has(id)).map(ctx.nameOf).slice(0, 4), skip: !skipAt }; }
        if (phase === 'end') {
          const all = [...stats].filter(([id]) => ctx.nameOf(id) !== '?'), max = (f) => all.filter((x) => f(x[1]) > 0).sort((x, y) => f(y[1]) - f(x[1]))[0];
          const fast = all.filter((x) => x[1].best !== null).sort((x, y) => x[1].best - y[1].best)[0], wrong = max((s) => s.wrong), most = max((s) => s.solved);
          v.awards = [fast && ['Snelste ontmantelaar', ctx.nameOf(fast[0]), `${(fast[1].best / 1000).toFixed(0)} seconden`], most && ['Meeste onderdelen', ctx.nameOf(most[0]), `${most[1].solved} uitgezet`], max((s) => s.cuts || 0) && ['Vaste hand', ctx.nameOf(max((s) => s.cuts || 0)[0]), `${max((s) => s.cuts || 0)[1].cuts} draden geknipt`], wrong && ['Brokkenpiloot', ctx.nameOf(wrong[0]), `${wrong[1].wrong} ${wrong[1].wrong === 1 ? 'fout' : 'fouten'}`]].filter(Boolean);
        }
        return v;
      },
    };
  },
};

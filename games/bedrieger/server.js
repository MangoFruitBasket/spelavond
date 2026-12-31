// De Bedrieger: everyone knows the secret word, except the impostor. One clue each, then vote.
import { THEMES } from './words.js';
import { rng } from '../bom/logic.js';
const FAST = process.env.FAST ? 20 : 1, SUSPENSE = 3500 / FAST;
export const own = (s) => [...new Map(String(s || '').split(/[\n,;]+/).map((x) => x.replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 40)).filter(Boolean).map((x) => [x.toLowerCase(), x])).values()].slice(0, 200);

// A typed guess: capitals, accents, an article, a plural or one typo do not matter
const plain = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^\s*((de|het|een|t)\s+)+/, '').replace(/[^\p{L}\p{N}]/gu, '');
function oneOff(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i); return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1);
}
export function same(guess, word, others = []) {
  const g = plain(guess), w = plain(word); if (!g) return false;
  if (g === w) return true;
  // A surname is enough: "Verstappen", "van Duin"
  const parts = String(word).split(' '); if (g.length > 3 && /^\p{Lu}/u.test(parts.at(-1)) && parts.some((_, i) => plain(parts.slice(i).join(' ')) === g)) return true;
  if (others.some((o) => plain(o) === g)) return false; // clearly another word
  return [`${w}en`, `${w}s`].includes(g) || [`${g}en`, `${g}s`].includes(w) || (w.length >= 5 && oneOff(g, w));
}
const used = new Map(); // theme -> words already played, also over several games

export default {
  name: 'De Bedrieger', desc: 'Iedereen kent het geheime woord, behalve de bedrieger. Wie bluft er?', color: '#C79BFF', min: 3, max: 15,
  settings: [
    { id: 'rounds', label: 'Aantal rondes', type: 'number', min: 1, max: 20, def: 5 },
    { id: 'theme', label: 'Thema', def: 'mix', options: [{ v: 'mix', label: 'Alles door elkaar' }, ...Object.entries(THEMES).map(([v, t]) => ({ v, label: t.name })), { v: 'eigen', label: 'Eigen woorden' }] },
    { id: 'words', label: 'Jouw woorden, met een komma ertussen', type: 'text', max: 6000, def: '', only: ['theme', 'eigen'] },
    { id: 'imps', label: 'Aantal bedriegers', def: 'auto', options: [{ v: 'auto', label: 'Auto' }, { v: '1', label: '1' }, { v: '2', label: '2' }, { v: '3', label: '3' }] },
    { id: 'show', label: 'Bedrieger ziet het thema', def: 'ja', options: [{ v: 'ja', label: 'Ja' }, { v: 'nee', label: 'Nee, moeilijker' }] },
    { id: 'hints', label: 'Hints per speler', def: 'auto', options: [{ v: 'auto', label: 'Auto' }, { v: '1', label: '1' }, { v: '2', label: '2' }] },
  ],
  check: (s) => (s.theme === 'eigen' && own(s.words).length < 3 ? 'Vul minstens 3 eigen woorden in' : null),

  create(ctx) {
    const r = rng(), S = ctx.settings, score = new Map(), read = new Set();
    let round = 0, phase = '', team = [], imps = new Set(), word = '', theme = '', pool = [], ready = new Set(), first = 0, turn = 0, turns = 0, votes = new Map(), cands = null, accused = null, result = null, event = null, evN = 0, timer = null;
    const say = (text, kind = 'info') => { event = { n: ++evN, text, kind }; };
    const name = ctx.nameOf, everyone = () => ctx.everyone().map((p) => p.id);

    function draw() {
      const id = S.theme === 'mix' ? r.pick(Object.keys(THEMES)) : S.theme, t = id === 'eigen' ? { name: 'Eigen woorden', words: own(S.words) } : THEMES[id];
      const done = used.get(id) || new Set(); used.set(id, done);
      let left = t.words.filter((x) => !done.has(x)); if (!left.length) { t.words.forEach((x) => done.delete(x)); left = t.words.filter((x) => t.words.length < 2 || x !== word); }
      word = r.pick(left); done.add(word); theme = t.sub?.[word] || t.name; pool = t.words;
    }
    function begin(n, without = []) {
      // Phones that are only locked still take part: people put them down while talking
      const online = ctx.players().map((p) => p.id), next = everyone().filter((id) => !without.includes(id) && (online.includes(id) || team.includes(id)));
      if (next.length < 3) { phase = 'end'; return ctx.changed(); }
      clearTimeout(timer); round = n; team = next; phase = 'role'; ready = new Set(); votes = new Map(); cands = accused = result = null; turn = 0;
      const N = team.length, want = S.imps === 'auto' ? (N >= 9 ? 2 : 1) : Number(S.imps);
      imps = new Set(r.some(team, Math.min(want, Math.floor((N - 1) / 2))));
      first = r.int(0, N - 1); turns = N * (S.hints === 'auto' ? (N <= 6 ? 2 : 1) : Number(S.hints));
      draw(); ctx.changed();
    }
    const speaker = () => team[(first + turn) % team.length];
    const checkReady = () => { if (phase === 'role' && team.every((id) => ready.has(id))) phase = 'talk'; };
    function go() {
      const gone = team.filter((id) => !ready.has(id) && !ctx.isOnline(id));
      if (team.length - gone.length < 3 || gone.some((id) => imps.has(id))) { say('Er is iemand weg: nieuw woord!'); return begin(round, gone); }
      const N = team.length; team = team.filter((id) => !gone.includes(id)); turns = turns / N * team.length; first %= team.length; phase = 'talk';
    }
    const vote = (c = null) => { phase = 'vote'; votes = new Map(); cands = c; };
    function count() {
      if (phase !== 'vote' || !votes.size) return;
      const n = new Map(); for (const t of votes.values()) n.set(t, (n.get(t) || 0) + 1);
      const top = Math.max(...n.values()), most = [...n].filter((x) => x[1] === top).map((x) => x[0]);
      if (most.length > 1 && !cands) { say('Gelijke stand! Stem nog één keer'); return vote(most); }
      accused = most.length > 1 ? null : most[0]; phase = 'suspense';
      timer = setTimeout(() => { if (accused && imps.has(accused)) phase = 'guess'; else finish(false, accused ? 'fout' : 'gelijk'); ctx.changed(); }, SUSPENSE);
    }
    const checkVotes = () => { if (phase === 'vote' && team.every((id) => votes.has(id))) count(); };
    const add = (gain, k) => { for (const [id, n] of gain) score.set(id, (score.get(id) || 0) + k * n); };
    // Points: the group wins 1 each, a right vote is 1 extra, an impostor who gets away with it 3
    function finish(group, why, guess = '') {
      if (result) add(result.gain, -1);
      const gain = new Map();
      for (const id of team) { const g = imps.has(id) ? (group ? 0 : 3) : (group ? 1 : 0) + (imps.has(votes.get(id)) ? 1 : 0); if (g) gain.set(id, g); }
      add(gain, 1); phase = 'result';
      result = { group, why, guess, gain, word, theme, imps: [...imps].map(name), accused: accused && name(accused), votes: [...votes].map(([a, b]) => [name(a), name(b), imps.has(b)]) };
    }
    begin(1);

    return {
      stop() { clearTimeout(timer); },
      offline() {},
      left(id) {
        const at = team.indexOf(id); ready.delete(id); score.delete(id); if (at < 0) return;
        const busy = ['role', 'talk', 'vote', 'suspense', 'guess'].includes(phase), who = speaker(), N = team.length, wasImp = imps.has(id);
        if (phase === 'guess' && id === accused) { finish(true, 'weg'); team = team.filter((x) => x !== id); return ctx.changed(); }
        team = team.filter((x) => x !== id);
        if (!busy) return ctx.changed();
        if (team.length < 3 || (wasImp && phase !== 'guess') || (phase === 'suspense' && id === accused)) { say('Er is iemand weg: nieuw woord!'); return begin(round); }
        if (phase === 'talk') { // same speaker goes on; their remaining turns disappear
          const lap = Math.floor(turn / N), laps = turns / N, order = [...Array(N).keys()].map((i) => (first + i) % N), pos = turn % N, mine = order.indexOf(at);
          turns = laps * team.length; turn = lap * team.length + pos - (mine < pos ? 1 : 0);
          const f = (first + (mine === 0 ? 1 : 0)) % N; first = (f - (at < f ? 1 : 0)) % team.length;
          if (turn >= turns) vote();
        }
        imps.delete(id); votes.delete(id); for (const [a, b] of votes) if (b === id) votes.delete(a);
        if (cands) { cands = cands.filter((x) => x !== id); if (cands.length < 2) cands = null; }
        checkReady(); checkVotes(); ctx.changed();
      },
      action(p, m, host) {
        const inTeam = team.includes(p.id);
        if (m.do === 'read') { read.add(p.id); return; }
        if (m.do === 'ready' && phase === 'role' && inTeam) { ready.add(p.id); return checkReady(); }
        if (m.do === 'said' && phase === 'talk' && m.turn === turn && (p.id === speaker() || host)) { if (++turn >= turns) vote(); return; }
        if (m.do === 'vote' && phase === 'vote' && inTeam && !votes.has(p.id)) {
          if (m.id === p.id || !(cands || team).includes(m.id)) return { error: 'Kies iemand anders' };
          votes.set(p.id, m.id); return checkVotes();
        }
        if (m.do === 'guess' && phase === 'guess' && p.id === accused) {
          const g = String(m.text ?? '').trim().slice(0, 40); if (!g) return { error: 'Vul een woord in' };
          const good = same(g, word, pool); return finish(!good, good ? 'geraden' : 'misgeraden', g);
        }
        if (!host) return;
        if (m.do === 'go' && phase === 'role') return go();
        if (m.do === 'tovote' && phase === 'talk') return vote();
        if (m.do === 'count' && phase === 'vote') return votes.size ? count() : { error: 'Er heeft nog niemand gestemd' };
        if (m.do === 'noguess' && phase === 'guess') return finish(true, 'geen');
        if (m.do === 'allow' && phase === 'result' && result.why === 'misgeraden') return finish(false, 'geraden', result.guess);
        if (m.do === 'next' && phase === 'result') { if (round >= S.rounds) { phase = 'end'; return; } return begin(round + 1); }
      },
      view(p) {
        const inTeam = team.includes(p.id), imp = imps.has(p.id), nm = (id) => ({ id, name: name(id), on: ctx.isOnline(id) });
        const v = { phase, round, rounds: S.rounds, inTeam, event, read: read.has(p.id), nImps: imps.size, shown: S.show === 'ja' };
        if (inTeam && ['role', 'talk', 'vote'].includes(phase)) v.card = { imp, word: imp ? null : word, theme: imp && S.show !== 'ja' ? null : theme };
        if (phase === 'role') { v.ready = team.map((id) => ({ ...nm(id), ok: ready.has(id) })); v.iReady = ready.has(p.id); }
        if (phase === 'talk') Object.assign(v, { turn, lap: Math.floor(turn / team.length) + 1, laps: turns / team.length, speaker: nm(speaker()), mine: speaker() === p.id, order: team.map((_, i) => ({ ...nm(team[(first + i) % team.length]), done: i < turn % team.length })) });
        if (phase === 'vote') Object.assign(v, { again: !!cands, cands: (cands || team).filter((id) => id !== p.id).map(nm), voted: votes.has(p.id) ? name(votes.get(p.id)) : null, voters: team.map((id) => ({ ...nm(id), ok: votes.has(id) })) });
        if (phase === 'suspense') v.accused = accused && name(accused);
        if (phase === 'guess') { v.accused = name(accused); v.mine = p.id === accused; }
        if (phase === 'result') { const { gain, ...x } = result; v.result = { ...x, mine: gain.get(p.id) || 0 }; }
        if (phase === 'result' || phase === 'end') v.ranks = everyone().filter((id) => team.includes(id) || score.has(id)).map((id) => ({ name: name(id), me: id === p.id, n: score.get(id) || 0 })).sort((a, b) => b.n - a.n);
        return v;
      },
    };
  },
};

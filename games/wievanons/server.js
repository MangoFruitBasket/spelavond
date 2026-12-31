// Wie van ons?: "who's most likely to". Everyone votes in secret, then the phones show who it is.
import { THEMES } from './questions.js';
import { rng } from '../bom/logic.js';
const SUSPENSE = 3000 / (process.env.FAST ? 20 : 1), MIX = Object.keys(THEMES).filter((x) => x !== 'pittig'); // the spicy ones only when chosen
export const own = (s) => [...new Set(String(s || '').split('\n').map((x) => x.replace(/[<>\u0000-\u001f]/g, '').trim().replace(/^wie van ons\s+/i, '').replace(/[\s?]+$/, '').slice(0, 120)).filter(Boolean))].slice(0, 200);
const used = new Set(); // questions already played, also over several games

export default {
  name: 'Wie van ons?', desc: 'Wie valt als eerste in slaap? Stem geheim en zie wat de rest van je vindt.', color: '#FF8CC0', min: 3, max: 15,
  settings: [
    { id: 'rounds', label: 'Aantal vragen', type: 'number', min: 3, max: 40, def: 10 },
    { id: 'theme', label: 'Thema', def: 'mix', options: [{ v: 'mix', label: 'Alles, behalve pittig' }, ...Object.entries(THEMES).map(([v, t]) => ({ v, label: t.name })), { v: 'eigen', label: 'Eigen vragen' }] },
    { id: 'qs', label: 'Jouw vragen, elk op een nieuwe regel. "Wie van ons" staat er al voor.', type: 'text', max: 6000, def: '', only: ['theme', 'eigen'] },
    { id: 'open', label: 'Laat zien wie op wie stemde', def: 'ja', options: [{ v: 'ja', label: 'Ja' }, { v: 'nee', label: 'Nee, geheim' }] },
  ],
  check: (s) => (s.theme === 'eigen' && own(s.qs).length < 3 ? 'Vul minstens 3 eigen vragen in' : null),

  create(ctx) {
    const r = rng(), S = ctx.settings, score = new Map(), titles = [], name = ctx.nameOf;
    const pool = S.theme === 'eigen' ? own(S.qs) : (S.theme === 'mix' ? MIX : [S.theme]).flatMap((t) => THEMES[t].list);
    let round = 0, phase = '', team = [], question = '', votes = new Map(), result = null, timer = null;

    function draw() {
      let left = pool.filter((x) => !used.has(x)); if (!left.length) { pool.forEach((x) => used.delete(x)); left = pool.filter((x) => x !== question); }
      question = r.pick(left); used.add(question);
    }
    function begin(n) {
      const online = ctx.players().map((p) => p.id), next = ctx.everyone().map((p) => p.id).filter((id) => online.includes(id) || team.includes(id));
      if (next.length < 3) { phase = 'end'; return; }
      round = n; team = next; votes = new Map(); result = null; phase = 'vote'; draw();
    }
    function count() {
      if (phase !== 'vote' || !votes.size) return;
      phase = 'suspense'; timer = setTimeout(() => { finish(); ctx.changed(); }, SUSPENSE);
    }
    // One point for everyone who chose the same person as most of the group
    function finish() {
      const n = new Map(); for (const t of votes.values()) n.set(t, (n.get(t) || 0) + 1);
      const tally = [...n].sort((a, b) => b[1] - a[1]), top = tally[0]?.[1] || 0, won = tally.filter((x) => x[1] === top).map((x) => x[0]);
      const right = new Set([...votes].filter(([, t]) => won.includes(t)).map(([id]) => id)); for (const id of right) score.set(id, (score.get(id) || 0) + 1);
      result = { won: won.map(name), wonIds: won, right, top, total: votes.size, tally: tally.map(([id, k]) => ({ name: name(id), n: k })), votes: S.open === 'ja' ? [...votes].map(([a, b]) => [name(a), name(b), won.includes(b)]) : null };
      if (won.length) titles.push({ q: question, who: result.won });
      phase = 'result';
    }
    const check = () => { if (phase === 'vote' && team.length && team.every((id) => votes.has(id))) count(); };
    begin(1);

    return {
      stop() { clearTimeout(timer); },
      offline() {},
      left(id) {
        score.delete(id); team = team.filter((x) => x !== id);
        if (phase === 'vote' || phase === 'suspense') {
          votes.delete(id); for (const [a, b] of votes) if (b === id) votes.delete(a);
          if (team.length < 3) { clearTimeout(timer); phase = 'end'; }
          else if (phase === 'suspense' && !votes.size) { clearTimeout(timer); phase = 'vote'; }
          else check();
        }
        ctx.changed();
      },
      action(p, m, host) {
        if (m.do === 'vote' && phase === 'vote' && m.round === round && m.q === question && team.includes(p.id) && !votes.has(p.id)) {
          if (!team.includes(m.id)) return { error: 'Kies iemand anders' };
          votes.set(p.id, m.id); return check();
        }
        if (!host) return;
        if (m.do === 'count' && phase === 'vote') return votes.size ? count() : { error: 'Er heeft nog niemand gestemd' };
        if (m.do === 'skip' && phase === 'vote') { votes = new Map(); return draw(); }
        if (m.do === 'next' && phase === 'result' && m.round === round) { if (round >= S.rounds) { phase = 'end'; return; } return begin(round + 1); }
      },
      view(p) {
        const v = { phase, round, rounds: S.rounds, q: question, inTeam: team.includes(p.id) };
        if (phase === 'vote') Object.assign(v, { cands: team.map((id) => ({ id, name: name(id), me: id === p.id })), voted: votes.has(p.id) ? name(votes.get(p.id)) : null, voters: team.map((id) => ({ name: name(id), on: ctx.isOnline(id), ok: votes.has(id) })) });
        if (phase === 'result') { const { right, wonIds, ...x } = result; v.result = { ...x, point: right.has(p.id), me: wonIds.includes(p.id) }; }
        if (phase === 'end') { v.titles = titles; v.ranks = ctx.everyone().filter((x) => team.includes(x.id) || score.has(x.id)).map((x) => ({ name: x.name, me: x.id === p.id, n: score.get(x.id) || 0 })).sort((a, b) => b.n - a.n); }
        return v;
      },
    };
  },
};

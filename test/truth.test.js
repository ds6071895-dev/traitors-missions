/* ------------------------------------------------------------------
   truth.test.js — "what really happened", as a film.

   What it looks like has to be looked at. Checked here: that the edit
   tells the truth, in order, by name; that it does not run on; that the
   last fire promises nobody a turn they will not get; and that where a
   thing happened is kept secret until it is over.
------------------------------------------------------------------ */
const H = require('./harness');
const { test, atest, eq, ok, section } = H;
const fs = require('fs'), path = require('path');

const ctx = H.load(['js/core/util.js', 'js/core/chores.js', 'js/scenes/claudia-lines.js', 'js/scenes/truth.js'], {});
const T = ctx.Truth;
const NAMES = ['Morag', 'Ana', 'Isla', 'Bo', 'Fergus', 'Hamish', 'Senga', 'Callum'];
const ballot = (day, kind, round, votes) => ({ day, kind, round, votes: votes.map(([voter, target]) => ({ voter, target })) });
const GAME = {
  traitors: ['Morag', 'Ana', 'Hamish'], wise: { name: 'Bo', by: 'Morag' },
  poisonings: [{ day: 0, by: 'Morag', target: 'Isla', shield: false, spot: { room: 'library', by: [-14, -5], to: [-15, -5] } },
               { day: 1, by: 'Ana', target: 'Bo', shield: true, spot: null }, { day: 2, by: 'Ana', target: null, shield: false }],
  slates: [ballot(0, 'table', 0, [['Bo', 'Senga'], ['Ana', 'Hamish'], ['Isla', 'Senga']]), ballot(0, 'table', 1, [['Bo', 'Senga'], ['Ana', 'Senga']]),
           ballot(1, 'table', 0, [['Bo', 'Fergus']]), ballot(2, 'fire', 0, [['Bo', 'Morag'], ['Morag', 'Bo'], ['Callum', 'Hamish']])],
  nights: [{ day: 0, by: ['Morag', 'Ana'], carrier: 'Ana', offer: { name: 'Hamish', accepted: true }, split: true }, { day: 1, by: ['Ana'], alone: true, carrier: 'Ana', offer: null }],
  thoughts: [{ day: 0, name: 'Fergus', text: 'Bo is lying.' }], closest: [{ traitor: 'Morag', by: 'Bo', day: 2 }],
};
const O = { you: 'Ana', roles: NAMES.map(name => ({ name, role: GAME.traitors.includes(name) ? 'traitor' : 'faithful' })),
            banished: [{ name: 'Senga', day: 0 }, { name: 'Fergus', day: 1 }, { name: 'Morag', day: 2 }] };

section('truth — the edit');

test('it opens on the title, ends on whoever got closest, and tells the days in order', () => {
  const f = T.plan(GAME, O), kinds = f.map(s => s.kind);
  eq(kinds.slice(0, 4), ['flight', 'traitor', 'traitor', 'traitor']);
  eq(f[0].card.title, 'WHAT REALLY HAPPENED');
  eq(kinds[kinds.length - 1], 'closest');
  const days = f.filter(s => s.set === 'in' && s.day !== undefined).map(s => s.day);
  eq(days, days.slice().sort((a, b) => a - b), 'a day at a time');
  // in, and then out: each place is built once
  eq(f.map(s => s.set).filter((x, i, a) => x !== a[i - 1]), ['in', 'out']);
  ok(kinds.indexOf('stalk') < kinds.indexOf('poison') && kinds.indexOf('poison') < kinds.indexOf('slates'), 'the poison, then the table');
});

test('the poison is told as it was: who, whom, where, and whether the shield held', () => {
  const f = T.plan(GAME, O), p = f.filter(s => s.kind === 'poison');
  eq(p.map(s => [s.by, s.to, s.shield]), [['Morag', 'Isla', false], ['Ana', 'Bo', true]]);
  eq(p[0].spot.room, 'library');
  ok(/the Library/.test(p[0].card.kicker), 'the room it was in');
  eq(p[1].card.title, 'YOU → BO', 'you are You');
  ok(/shield held/i.test(p[1].card.lines[0]));
  eq(f.filter(s => s.kind === 'unused').map(s => s.name), ['Ana']);
});

test('a slate is gold only if that person was a Traitor when it was written', () => {
  const G = Object.assign({}, GAME, { slates: [ballot(0, 'table', 0, [['Bo', 'Senga'], ['Ana', 'Hamish'], ['Isla', 'Senga']]), GAME.slates[3]] });
  const s = T.plan(G, O).filter(x => x.kind === 'slates');
  eq(s[0].votes.map(v => v.hit), [false, false, false], 'Hamish had not been asked yet');
  eq(s[s.length - 1].votes.map(v => v.hit), [true, false, true], 'by the fire, Hamish had');
});

test('each banishment comes off the ballot that decided it, and a tie is not one', () => {
  const f = T.plan(GAME, O), b = f.filter(s => s.kind === 'banished');
  eq(b.map(s => [s.name, s.guilty, s.set]), [['Senga', false, 'in'], ['Fergus', false, 'in'], ['Morag', true, 'out']]);
  eq(b.map(s => s.card.title), ['WORST MISTAKE', 'WRONG!', 'GOT ONE!']);
  const first = f.findIndex(s => s.kind === 'slates');
  eq(f[first].votes.length, 2, 'the revote, not the tie before it');
  eq(f[first].card.title, '2 VOTES FOR SENGA');
  eq(f[first + 1].kind, 'banished');
});

test('nobody at all is a film too; a table of twelve is no longer a film than a table of five', () => {
  const none = T.plan({ traitors: [], nights: [], poisonings: [], slates: [], thoughts: [], closest: [] }, {});
  eq(none.map(s => s.kind), ['flight', 'nobody', 'closest']);
  eq(T.plan(null), []);
  const cast = NAMES.concat(['Rab', 'Struan', 'Mhairi', 'Dougal']);
  const big = { traitors: ['Morag', 'Ana', 'Hamish', 'Rab'], poisonings: [], slates: [], nights: [], thoughts: [], closest: [] };
  const o = { you: 'Callum', roles: cast.map(name => ({ name, role: big.traitors.includes(name) ? 'traitor' : 'faithful' })), banished: [] };
  for (let d = 0; d < 9; d++) {
    big.poisonings.push({ day: d, by: 'Ana', target: cast[(d + 4) % 12], shield: d === 3 });
    big.slates.push(ballot(d, 'table', 0, cast.map((n, i) => [n, i % 2 ? cast[(d * 5) % 12] : cast[(i + 1) % 12]])));
    big.nights.push({ day: d, by: ['Ana', 'Morag'], carrier: 'Ana', offer: d === 5 ? { name: 'Rab', accepted: true } : d === 2 ? { name: 'Struan', accepted: false } : null });
    o.banished.push({ name: cast[(d * 5) % 12], day: d });
  }
  const f = T.plan(big, o), titles = f.map(s => s.card.title);
  ok(T.length(f) <= T.CAP && T.CAP <= 40, 'under forty seconds: ' + T.length(f).toFixed(1));
  ok(Math.max(...f.slice(1, -1).map(s => s.secs)) < 3, 'no shot in the middle outstays three seconds');
  eq(f.filter(s => s.kind === 'traitor').length, 4, 'every Traitor');
  eq(f.filter(s => s.kind === 'stalk').length, 1, 'the first poisoning is crept up on, and only the first');
  for (const t of ['CHANGED SIDES', 'WORST MISTAKE', 'GOT ONE!']) ok(titles.includes(t), 'never cut: ' + t);
  ok(f.some(s => s.kind === 'poison' && s.to === 'Callum'), 'and what happened to you is in yours');
});

test('everything Claudia says over it is in her book, with nothing left unfilled', () => {
  for (const s of T.plan(GAME, O).concat(T.plan({ traitors: [] }, {}))) {
    if (!s.say) continue;
    for (let seed = 1; seed < 9; seed++) {
      const line = ctx.ClaudiaLines.line(s.say[0], s.say[1], seed);
      ok(line && !/[{}]|undefined/.test(line), s.say[0] + ': ' + line);
    }
  }
});

section('the last fire — said once, and only what is true');

test('ending the game is announced once, and not knowing is mentioned once', () => {
  const all = (set) => Array.from({ length: 24 }, (_, i) => ctx.ClaudiaLines.line(set, {}, i));
  ok(all('endPouches').every(l => !/game is over/i.test(l)), 'she has just said it is over');
  const src = fs.readFileSync(path.join(__dirname, '../js/scenes/claudia-lines.js'), 'utf8');
  eq((src.match(/not leave not knowing/g) || []).length, 1);
});

test('the turns by the fire are promised only on the round that has them', () => {
  const src = fs.readFileSync(path.join(__dirname, '../js/scenes/fireplace.js'), 'utf8');
  const decide = src.slice(src.indexOf('async _decide() {'), src.indexOf("this._cue('ballot'"));
  ok(/if \(f\.round === 0\) \{[\s\S]*floorOpen[\s\S]*_floorRound/.test(decide), 'round one only');
  eq((decide.match(/floorOpen'/g) || []).length, 1);
});

(async () => {
  section('playing it');
  const page = (Truth) => {
    const el = () => { const kids = {}; const e = { className: '', textContent: '', innerHTML: '', style: {}, offsetWidth: 1, addEventListener() {}, appendChild() {},
      querySelector(q) { return kids[q] || (kids[q] = el()); } }; return e; };
    const waits = [];
    let clock = 1.7e12;                              // moves on by whatever was waited for
    class Clock extends Date { static now() { return clock; } }
    const c = H.load(['js/core/history-replay.js'], { document: { createElement: el, body: el() }, Truth,
      Date: Clock,
      setTimeout: (fn, ms) => { waits.push(fn); clock += ms || 0; setImmediate(fn); return 1; }, addEventListener() {}, removeEventListener() {} });
    c.waits = waits; c.took = () => (clock - 1.7e12) / 1000; return c;
  };
  await atest('the film is shown instead of the cards, and the cards if there cannot be one', async () => {
    let seen = null;
    const a = page({ plan: T.plan, wanted: () => true, play: async (h, o) => { seen = o; ok(a.HistoryReplay.playing, 'the panel waits for it'); return true; } });
    await a.HistoryReplay.play(GAME, { you: 'Ana', players: [] });
    ok(seen && seen.ui && seen.you === 'Ana');
    eq(a.waits.length, 0, 'no cards after it');
    ok(!a.HistoryReplay.playing);
    for (const t of [{ plan: T.plan, wanted: () => false }, { plan: T.plan, wanted: () => true, play: async () => false }]) {
      const b = page(t);
      await b.HistoryReplay.play(GAME, { you: 'Ana', players: [] });
      ok(b.waits.length > 20, 'the cards');
      ok(b.took() < 45, 'and not for long: ' + b.took().toFixed(0) + ' s');
    }
  });
  H.report();
})();

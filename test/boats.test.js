/* ------------------------------------------------------------------
   boats.test.js — the Last Boat, driven through `dispatch`.

   Not enough seats, and the people in the game settle who gets one.
   These hold the rules (who can take whose place, what the money costs
   the pot), the clock, and what each kind of departure does to the
   night after it.
------------------------------------------------------------------ */
const H = require('./harness');
const { test, eq, ok } = H;

const FILES = ['js/core/util.js', 'js/core/state.js', 'js/core/chores.js', 'js/core/twists.js', 'js/core/boats.js', 'js/core/session.js'];

let clock = 1.7e12;
class FakeDate extends Date {
  constructor(...a) { if (a.length) super(...a); else super(clock); }
  static now() { return clock; }
}
function fresh() {
  const ctx = H.load(FILES, { Date: FakeDate });
  ctx.GameState.load();
  return ctx;
}
const people = (n) => 'abcdefghijkl'.slice(0, n).split('').map((id, i) => ({ id, name: id.toUpperCase() + 'nn', local: i === 0 }));

// straight to the shore, with the Traitor in seat 1
function start(n = 9, opts = {}) {
  const ctx = fresh();
  ctx.Session.startParty(Object.assign({ seed: 77, players: people(n), mode: 'host', rehearsal: true, twists: false,
                                         parts: ['boats', 'table', 'finale'], traitorSeat: 1 }, opts));
  const Se = ctx.Session, seen = [];
  Se.on('boat', e => seen.push(e));
  const D = (type, o) => Se.dispatch(Object.assign({ type, authority: true }, o));
  const ask = (a, b) => Se.dispatch({ type: 'boatAsk', playerId: a, targetId: b });
  const both = (a, b) => { ask(a, b); ask(b, a); };
  const later = (ms) => { clock += ms; };
  return { ctx, S: Se, D, ask, both, later, seen, B: () => Se.state.boats, Boats: ctx.Boats,
    withWhom: (id) => ctx.Boats.partnerOf(Se.state.boats, id) };
}
const finish = (g) => { clock = g.B().callAt; g.D('boatsTick'); clock = g.B().endsAt; g.D('boatsTick'); };

test('how many are left behind, and the seats that leaves', () => {
  const { Boats: B } = fresh();
  eq([5, 6, 7, 8, 9, 10, 11].map(B.leftFor), [1, 1, 2, 1, 2, 1, 2]);
  for (let n = 5; n <= 12; n++) {
    const b = B.create({ day: 1, ids: people(n).map(p => p.id), dayTotal: 8000, pot: 20000 });
    eq(B.seatsFree(b), n - b.left, n + ' people: one seat short for each');
    ok(b.boats.filter(x => x.cap === 1).length <= 1, 'one coracle at most');
  }
});

test('it is played once, on the second evening of a big game, unless the host says not', () => {
  const run = (n, opts) => {
    const ctx = fresh(), S = ctx.Session;
    S.startParty(Object.assign({ seed: 5, players: people(n), mode: 'host', twists: false }, opts));
    const D = (type) => S.dispatch({ type, authority: true });
    const phases = [];
    S.on('phase', p => phases.push(p + S.state.day));
    D('advance');
    for (let g = 0; g < 400 && S.state.phase !== 'finale' && S.state.phase !== 'verdict' && S.state.day < 3; g++) {
      const st = S.state;
      if (st.phase === 'tasks') { clock = st.chores.endsAt + 5; D('tasksTick'); }
      else if (st.phase === 'night') { clock = st.night.endsAt + 5; D('nightTick'); if (S.state.phase === 'night') { clock += 9e4; D('nightTick'); } }
      else if (st.phase === 'breakfast') { if (!st.breakfast.revealed) D('breakfastNext'); else D('advance'); }
      else if (st.phase === 'boats') {
        if (st.boats.stage === 'waiting') D('boatsOpen');
        else if (st.boats.stage === 'gone') { D('boatsReveal'); D('boatsCross'); }
        else if (st.boats.stage === 'done') D('advance');
        else { clock = ctx.Boats.next(st.boats); D('boatsTick'); }
      } else if (st.phase === 'table') { D('expose'); D('exposeDone'); st.finale.stage = 'done'; D('advance'); }
    }
    return phases;
  };
  const big = run(9);
  eq(big.filter(p => /boats/.test(p)), ['boats1'], big.join(' '));
  eq(big[big.indexOf('boats1') - 1], 'breakfast1');
  eq(big[big.indexOf('boats1') + 1], 'table1', 'and there is still a round table');
  ok(!run(7).some(p => /boats/.test(p)), 'seven is too few to spare anybody');
  ok(!run(9, { lastBoat: false }).some(p => /boats/.test(p)), 'the host\'s switch');
});

test('two people who both say so have a boat; one hand out is only a question', () => {
  const g = start();
  g.ask('a', 'b');
  eq(g.B().asks, {}, 'nothing before the clock starts');
  g.D('boatsOpen');
  g.ask('a', 'b');
  eq([g.withWhom('a'), g.B().asks], [null, { a: 'b' }]);
  g.ask('b', 'a');
  eq([g.withWhom('a'), g.withWhom('b'), g.B().asks], ['b', 'a', {}]);
  eq(g.seen.map(e => e.kind), ['open', 'ask', 'pair']);
});

test('somebody better comes along: the one they were with is back on the shore', () => {
  const g = start();
  g.D('boatsOpen');
  g.both('a', 'b');
  g.both('c', 'a');
  eq(g.withWhom('a'), 'b', 'not in the same breath');
  eq(g.seen.at(-1).kind, 'wait');
  g.later(4001);
  g.ask('a', 'c');
  eq([g.withWhom('a'), g.withWhom('c'), g.withWhom('b')], ['c', 'a', null]);
  const e = g.seen.at(-1);
  eq([e.kind, e.out], ['pair', [{ id: 'b', by: 'a' }]]);
  ok(g.B().log.some(l => l.kind === 'swap' && l.a === 'a' && l.b === 'c' && l.c === 'b'), 'and it is remembered who did it');
  // two people out of two boats leave one of them empty, and two people ashore
  g.both('d', 'e');
  g.later(4001);
  g.both('d', 'a');
  eq([g.withWhom('d'), g.withWhom('c'), g.withWhom('e')], ['a', null, null]);
  eq(g.seen.at(-1).out.map(o => o.id).sort(), ['c', 'e']);
});

test('climbing out puts both ashore, and the full boats turn a new pair away', () => {
  const g = start(8);                                       // eight: one left, three boats and the coracle
  g.D('boatsOpen');
  eq(g.B().boats.map(x => x.cap), [2, 2, 2, 1]);
  g.both('a', 'b'); g.both('c', 'd'); g.both('e', 'f');
  g.both('g', 'h');
  eq([g.withWhom('g'), g.seen.at(-1).kind], [null, 'full']);
  g.later(4001);
  g.S.dispatch({ type: 'boatOut', playerId: 'c' });
  eq([g.withWhom('c'), g.withWhom('d')], [null, null]);
  g.ask('g', 'h');
  eq(g.withWhom('h'), 'g', 'the hand was still out, and now there is a boat');
});

test('the coracle is nobody\'s until the bell, and then it is the first person\'s', () => {
  const g = start(8);
  g.D('boatsOpen');
  g.S.dispatch({ type: 'boatGrab', playerId: 'a' });
  eq(g.Boats.boatOf(g.B(), 'a'), null);
  clock = g.B().callAt;
  g.D('boatsTick');
  eq([g.B().stage, g.B().endsAt - clock], ['call', 20000]);
  g.S.dispatch({ type: 'boatGrab', playerId: 'a' });
  g.S.dispatch({ type: 'boatGrab', playerId: 'b' });
  eq([g.Boats.boatOf(g.B(), 'a').id, g.Boats.boatOf(g.B(), 'b')], ['coracle', null]);
});

test('the ropes come off: every seat goes, to whoever was trying first', () => {
  for (let n = 5; n <= 12; n++) {
    const g = start(Math.max(8, n));
    for (const p of g.S.state.players.slice(n)) { p.alive = false; }
    g.S.state.boats = g.Boats.create({ day: 0, ids: g.S.alive().map(p => p.id), dayTotal: 0, pot: 4000 });
    g.D('boatsOpen');
    g.both('a', 'b');
    g.ask('c', 'a');
    finish(g);
    const b = g.B();
    eq([b.stage, b.ashore.length], ['gone', b.left], n + ' of them');
    ok(!b.ashore.includes('a') && !b.ashore.includes('b') && !b.ashore.includes('c'), 'nobody who was trying, while somebody was not');
    eq(new Set(b.boats.flatMap(x => x.seats).concat(b.ashore)).size, n, 'everybody is somewhere, once');
  }
});

test('left on the shore is out of the game: said one at a time, then the crossing, then the table', () => {
  const g = start(9);
  g.D('boatsOpen');
  finish(g);
  const gone = g.B().ashore.slice();
  eq(gone.length, 2);
  g.D('boatsCross');
  eq(g.B().stage, 'gone', 'nobody rows off before they have been heard');
  g.D('boatsReveal'); g.D('boatsReveal'); g.D('boatsReveal');
  const said = g.seen.filter(e => e.kind === 'ashore');
  eq([said.map(e => e.playerId), said.map(e => e.last)], [gone, [false, true]]);
  eq(g.S.state.players.filter(p => p.out === 'ashore').map(p => p.id).sort(), gone.slice().sort());
  eq(g.S.state.banished.map(b => [b.id, b.ashore, b.took]), gone.map(id => [id, true, undefined]));
  if (g.S.state.phase === 'verdict') return;
  g.D('boatsCross');
  const rooms = g.S.voiceRoutes().rooms;
  eq(rooms, g.B().boats.map(x => x.seats), 'on the water you hear only whoever is in your boat');
  ok(rooms.every(r => !gone.some(id => r.includes(id))));
  g.D('advance');
  eq(g.S.state.phase, 'boats', 'not half way over');
  clock = g.B().endsAt;
  g.D('boatsTick'); g.D('advance');
  eq([g.S.state.phase, g.S.voiceRoutes().rooms], ['table', undefined]);
});

test('the last Traitor on the shore ends it, and is never veiled', () => {
  const g = start(9, { hideRoles: true });
  g.D('boatsOpen');
  g.S.dispatch({ type: 'boatStay', playerId: 'b' });          // the Traitor takes the money
  finish(g);
  g.D('boatsReveal'); g.D('boatsReveal');
  const said = g.seen.filter(e => e.kind === 'ashore');
  eq(said.map(e => [e.playerId === 'b', e.role]), [[true, 'traitor'], [false, 'faithful']].map((x, i) => (i ? [false, said[1].role] : x)));
  g.D('boatsCross');
  eq([g.S.state.phase, g.S.state.outcome.reason], ['verdict', 'all-found']);
});

test('hidden roles stay hidden on the shore', () => {
  const g = start(9, { hideRoles: true });
  g.D('boatsOpen');
  g.S.dispatch({ type: 'boatStay', playerId: 'c' });
  finish(g);
  g.D('boatsReveal');
  eq(g.seen.at(-1).role, 'veiled');
  eq(g.S.state.banished[0].role, 'veiled');
});

test('the money comes out of the pot when they go, and they keep it whoever wins', () => {
  const g = start(9);
  g.S.state.pot = 20000;
  g.B().money = 3000;
  g.D('boatsOpen');
  g.both('a', 'c');
  g.S.dispatch({ type: 'boatStay', playerId: 'a' });
  eq([g.B().stayed, g.withWhom('c'), g.S.state.pot], [['a'], null, 20000]);
  g.later(5000);
  g.both('a', 'c');
  eq(g.withWhom('a'), null, 'there is no going back');
  const before = g.B().endsAt;
  g.S.dispatch({ type: 'boatStay', playerId: 'd' });
  ok(g.B().endsAt < before && g.B().endsAt - clock === g.Boats.EARLY_MS, 'both places are taken, so the rest need not wait');
  g.S.dispatch({ type: 'boatStay', playerId: 'e' });
  eq(g.B().stayed, ['a', 'd'], 'and there are no more places on the shore');
  finish(g);
  eq(g.B().ashore, ['a', 'd'], 'nobody else goes home');
  g.D('boatsReveal');
  eq([g.S.state.pot, g.seen.at(-1).took], [17000, 3000]);
  g.D('boatsReveal');
  eq(g.S.state.pot, 14000);
  // the Traitor (seat 1) goes next, so the Faithfuls win and share what is left
  g.D('boatsCross');
  g.D('leave', { playerId: 'b' });
  const o = g.S.state.outcome;
  eq([o.won, o.fate, o.banked], [false, 'ashore', 3000]);
  const roles = Object.fromEntries(o.roles.map(r => [r.id, [r.took, r.payout, r.winner]]));
  eq([roles.a, roles.d], [[3000, 3000, false], [3000, 3000, false]]);
  eq(o.roles.filter(r => r.winner).reduce((n, r) => n + r.payout, 0), 14000);
});

test('somebody whose browser goes was one of the ones to go', () => {
  const g = start(9);
  g.D('boatsOpen');
  g.both('a', 'c');
  g.D('leave', { playerId: 'c' });
  eq([g.B().left, g.withWhom('a'), g.Boats.boatOf(g.B(), 'a')], [1, null, null]);
  finish(g);
  eq([g.B().ashore.length, g.B().boats.reduce((n, x) => n + x.seats.length, 0)], [1, 7]);
  g.D('leave', { playerId: g.B().ashore[0] });
  g.D('boatsCross');
  ok(g.B().stage === 'crossing' || g.S.state.phase === 'verdict', 'nobody is waited for who is not there');
});

test('the record on the wire says nothing nobody should know', () => {
  const g = start(9);
  g.D('boatsOpen');
  g.both('a', 'b');
  const s = JSON.stringify(g.S.snapshot().boats);
  ok(!/traitor|faithful|role/i.test(s), s);
});

test('a guest\'s copy of the clock is on the guest\'s own time, and a guest acts only for itself', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '../js/core/transports.js'), 'utf8');
  for (const a of ['boatAsk', 'boatOut', 'boatGrab', 'boatStay']) eq((src.match(new RegExp("'" + a + "'", 'g')) || []).length, 2, a);
  ok(!/'boats(Open|Reveal|Cross|Tick)'/.test(src), 'a guest may not run the ceremony');
  ok(/msg\.state\.boats/.test(src));
});

/* ---------------- the AIs ---------------- */

// one quiet evening, rules and AIs only
function evening(n, seed, o = {}) {
  const c = H.load(['js/core/util.js', 'js/core/boats.js', 'js/core/boats-bots.js'], { Date: FakeDate, setInterval: () => 1, clearInterval() {} });
  const P = Array.from({ length: n }, (_, i) => ({ id: i ? 'b' + i : 'you', bot: !!i, alive: true }));
  const b = c.Boats.create({ day: 1, ids: P.map(p => p.id), dayTotal: 8000, pot: 20000 });
  c.Session = { state: { seed, day: 1, phase: 'boats', boats: b, players: P }, isHost: true, alive: () => P,
                privateView: (id) => (o.traitors || []).indexOf(id) >= 0 ? { role: 'traitor', partners: o.traitors.filter(x => x !== id) } : {} };
  const sent = [];
  c.Net = { send(a) {
    sent.push(a);
    const B = c.Boats, id = a.playerId;
    const r = a.type === 'boatAsk' ? B.ask(b, id, a.targetId, clock) : a.type === 'boatOut' ? B.out(b, id, clock)
      : a.type === 'boatGrab' ? B.grab(b, id, clock) : B.stay(b, id, clock);
    if (r) for (const e of r.out || []) (evening.left = evening.left || []).push([e.by, e.id]);
  } };
  evening.left = [];
  c.Boats.open(b, clock);
  c.BoatsBots.start();
  while (clock < b.endsAt) {
    clock += 350;
    if (b.stage === 'scramble' && clock >= b.callAt) c.Boats.call(b, clock);
    c.BoatsBots.tick();
  }
  c.BoatsBots.stop();
  return { b, sent, left: evening.left, Boats: c.Boats, ids: P.map(p => p.id) };
}

test('left to themselves the AIs fill every seat, and now and then somebody is dropped', () => {
  let drops = 0;
  for (let seed = 1; seed <= 24; seed++) {
    const n = 7 + seed % 5, e = evening(n, seed);
    ok(e.sent.every(a => a.playerId !== 'you'), 'and never on your behalf');
    const seats = e.b.boats.reduce((k, x) => k + x.seats.length, 0);
    ok(seats >= n - e.b.left - 1, n + ' people, seed ' + seed + ': ' + seats + ' seated');
    drops += e.left.length;
  }
  ok(drops > 10 && drops < 90, drops + ' people climbed out on somebody in 24 evenings');
});

test('an AI Traitor never climbs out on a fellow Traitor', () => {
  for (let seed = 1; seed <= 24; seed++) {
    const T = ['b1', 'b2', 'b3'], e = evening(9, seed * 13, { traitors: T });
    ok(!e.left.some(([a, c]) => T.includes(a) && T.includes(c)), 'seed ' + seed);
  }
});

H.report();

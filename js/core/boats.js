/* ------------------------------------------------------------------
   boats.js — the rules of the Last Boat.

   Once a game, half way through a big one, there is a night where the
   house does not choose who goes: the people do, by not asking them.
   The boats on the loch take two each and there are not enough of them.
   Two people hold hands on it and they have a boat; until the clock runs
   out either may climb out again and go with somebody else, and whoever
   they left is back on the shore. Whoever is on the shore at the end is
   out of the game. Anybody may choose the shore, and is paid for it.

   This file holds no state and knows no secrets. It is given the public
   record (`state.boats`) and moves it; `session.js` decides when it is
   played, takes people out of the game and keeps the clock.

   A record:
     day, left        how many go home
     boats            [{ id, name, cap, seats: [ids], until }] — a boat of
                      one is the coracle, tied up until the last call
     asks             { from: to } — one hand out at a time
     stage            waiting | scramble | call | gone | crossing | done
     stayed           who chose the shore, and the money
     ashore, told     who is out, and who has said what they were
     log              what happened, in order, for the AIs and the notebook
------------------------------------------------------------------ */
const Boats = (() => {

  const MIN_START = 8;             // the fewest a game starts with to have it
  const MIN_LEFT = 5;              // ...and the fewest still in it that night
  const CALL_SECONDS = 20;         // the bell, and this long to get into something
  const CROSS_SECONDS = 20;        // alone on the water with whoever you chose
  const SETTLE_MS = 4000;          // a pair just made cannot be broken at once
  const EARLY_MS = 6000;           // the shore is full: this long, and they go
  const MONEY_MIN = 500, MONEY_STEP = 100;
  const NAMES = ['Selkie', 'Kelpie', 'Heron', 'Thistle', 'Curlew', 'Osprey'];
  const CORACLE = 'Coracle';

  /* How many nights a game has left to run with `n` people in it: each
     one costs two, and it stops at four. */
  const nights = (n) => Math.ceil(Math.max(0, n - 4) / 2);
  /* How many are left on the shore. It has to be worth a night: one if
     that brings the fire a day nearer, two if it takes two. */
  function leftFor(n) {
    for (const l of [1, 2]) if (nights(n - l - 1) < nights(n - 1)) return l;
    return 1;
  }
  const seconds = (n) => Math.min(80, 45 + 4 * n);

  /* What staying behind pays: the day's work, between however many
     places there are on the shore, and never more than there is. */
  function moneyFor(dayTotal, left, pot) {
    const each = Math.round(dayTotal / Math.max(1, left) / MONEY_STEP) * MONEY_STEP;
    return Math.max(0, Math.min(Math.floor(pot / Math.max(1, left)), Math.max(MONEY_MIN, each)));
  }

  function create(o) {
    const n = o.ids.length, left = leftFor(n), seats = n - left;
    const boats = [];
    for (let i = 0; i < Math.floor(seats / 2); i++) boats.push({ id: 'b' + i, name: NAMES[i % NAMES.length], cap: 2, seats: [], until: 0 });
    if (seats % 2) boats.push({ id: 'coracle', name: CORACLE, cap: 1, seats: [], until: 0 });
    return { day: o.day, left, money: moneyFor(o.dayTotal || 0, left, o.pot || 0), seconds: seconds(n),
             boats, asks: {}, stayed: [], ashore: [], told: [], keen: [], log: [],
             stage: 'waiting', callAt: 0, endsAt: 0 };
  }

  const live = (b) => !!b && (b.stage === 'scramble' || b.stage === 'call');
  const boatOf = (b, id) => (b ? b.boats.find(x => x.seats.indexOf(id) >= 0) || null : null);
  const partnerOf = (b, id) => { const x = boatOf(b, id); return (x && x.seats.find(s => s !== id)) || null; };
  const seatsFree = (b) => b.boats.reduce((n, x) => n + x.cap - x.seats.length, 0);
  // everybody who still has to find a way across
  const shore = (b, ids) => ids.filter(id => !boatOf(b, id) && b.stayed.indexOf(id) < 0);

  function note(b, e) { b.log.push(e); if (b.log.length > 40) b.log.shift(); }
  const keen = (b, id) => { if (b.keen.indexOf(id) < 0) b.keen.push(id); };
  function dropAsks(b, id) {
    delete b.asks[id];
    for (const k of Object.keys(b.asks)) if (b.asks[k] === id) delete b.asks[k];
  }

  function open(b, now) {
    if (!b || b.stage !== 'waiting') return null;
    b.stage = 'scramble';
    b.endsAt = now + b.seconds * 1000;
    b.callAt = b.endsAt - CALL_SECONDS * 1000;
    return { kind: 'open' };
  }

  /* Hold out a hand; if theirs is already out to you, that is a pair.
     Every move returns what the room saw, or null if nothing happened. */
  function ask(b, id, to, now) {
    if (!live(b) || !to || id === to || b.stayed.indexOf(id) >= 0 || b.stayed.indexOf(to) >= 0) return null;
    if (partnerOf(b, id) === to) return null;
    keen(b, id);
    if (b.asks[to] === id) return pair(b, id, to, now);
    if (b.asks[id] === to) return null;
    b.asks[id] = to;
    return { kind: 'ask', a: id, b: to };
  }

  /* `a` has just said yes to `c`. If it cannot be done yet, both hands
     stay out, and either of them has only to try again. Whoever either of them was with is put
     out, and one boat is left empty if they were both in one. */
  function pair(b, a, c, now) {
    const from = boatOf(b, a), other = boatOf(b, c);
    for (const x of [from, other]) if (x && x.cap === 2 && x.until > now) { b.asks[a] = c; return { kind: 'wait', a, b: c, until: x.until }; }
    const into = [other, from].find(x => x && x.cap === 2) || b.boats.find(x => x.cap === 2 && !x.seats.length);
    if (!into) { b.asks[a] = c; return { kind: 'full', a, b: c }; }
    const out = [];
    for (const [who, x] of [[a, from], [c, other]]) {
      if (!x) continue;
      const left = x.seats.find(s => s !== who);
      if (left) { out.push({ id: left, by: who }); note(b, { kind: 'swap', a: who, b: who === a ? c : a, c: left }); }
    }
    for (const x of [from, other]) if (x) { x.seats = []; x.until = 0; }
    into.seats = [c, a];           // the one who asked first takes the oars
    into.until = now + SETTLE_MS;
    dropAsks(b, a);
    dropAsks(b, c);
    note(b, { kind: 'pair', a, b: c });
    return { kind: 'pair', a, b: c, boat: into.id, out };
  }

  /* Climb out. A boat takes two or it takes nobody, so the other one is
     on the shore again as well. */
  function out(b, id, now) {
    const x = live(b) ? boatOf(b, id) : null;
    if (!x || (x.cap === 2 && x.until > now)) return null;
    const left = x.seats.find(s => s !== id) || null;
    x.seats = [];
    keen(b, id);
    note(b, { kind: 'out', a: id, c: left });
    return { kind: 'out', a: id, c: left, boat: x.id };
  }

  function grab(b, id) {
    if (!b || b.stage !== 'call' || boatOf(b, id) || b.stayed.indexOf(id) >= 0) return null;
    const x = b.boats.find(y => y.cap === 1 && !y.seats.length);
    if (!x) return null;
    x.seats = [id];
    keen(b, id);
    note(b, { kind: 'grab', a: id });
    return { kind: 'grab', a: id, boat: x.id };
  }

  /* Take the money and the shore. There is no taking it back. */
  function stay(b, id, now) {
    if (!live(b) || !b.money || b.stayed.indexOf(id) >= 0 || b.stayed.length >= b.left) return null;
    const x = boatOf(b, id), left = x ? x.seats.find(s => s !== id) || null : null;
    if (x) { x.seats = []; x.until = 0; }
    b.stayed.push(id);
    dropAsks(b, id);
    note(b, { kind: 'took', a: id, c: left });
    if (b.stayed.length >= b.left) {
      // nobody else has to go: the seats are everybody's now
      b.endsAt = Math.min(b.endsAt, now + EARLY_MS);
      b.callAt = Math.min(b.callAt, now);
    }
    return { kind: 'took', a: id, c: left, last: b.stayed.length >= b.left };
  }

  function call(b, now) {
    if (!b || b.stage !== 'scramble' || now < b.callAt) return null;
    b.stage = 'call';
    return { kind: 'call' };
  }

  /* The ropes come off. A seat nobody took goes to somebody who was
     trying before it goes to somebody who was not, and then to luck. */
  function settle(b, ids, now, rng, force) {
    if (!live(b) || (!force && now < b.endsAt)) return null;
    const waiting = shore(b, ids).map(id => ({ id, k: (b.keen.indexOf(id) >= 0 ? 0 : 1) + rng() * 0.9 }))
      .sort((x, y) => x.k - y.k).map(x => x.id);
    for (const x of b.boats) while (waiting.length && x.seats.length < x.cap) x.seats.push(waiting.shift());
    b.ashore = b.stayed.filter(id => ids.indexOf(id) >= 0).concat(waiting);
    b.asks = {};
    b.stage = 'gone';
    b.endsAt = now;
    return { kind: 'gone', ashore: b.ashore.slice() };
  }

  function cross(b, now) {
    if (!b || b.stage !== 'gone') return null;
    b.stage = 'crossing';
    b.endsAt = now + CROSS_SECONDS * 1000;
    return { kind: 'crossing' };
  }

  function landed(b, now, force) {
    if (!b || b.stage !== 'crossing' || (!force && now < b.endsAt)) return null;
    b.stage = 'done';
    return { kind: 'landed' };
  }

  /* Somebody's browser went. That is one fewer to leave behind; whoever
     they were sitting with needs somebody else. */
  function gone(b, id) {
    if (!b) return;
    const x = boatOf(b, id), sailing = b.stage === 'gone' || b.stage === 'crossing' || b.stage === 'done';
    if (x) x.seats = sailing ? x.seats.filter(s => s !== id) : [];
    if (x) x.until = 0;
    dropAsks(b, id);
    b.stayed = b.stayed.filter(s => s !== id);
    b.ashore = b.ashore.filter(s => s !== id);
    if (!sailing) b.left = Math.max(b.stayed.length, b.left - 1);
  }

  // when something next happens by itself: the bell, the ropes, the far side
  const next = (b) => (!b ? 0 : b.stage === 'scramble' ? b.callAt : b.stage === 'call' || b.stage === 'crossing' ? b.endsAt : 0);

  return { MIN_START, MIN_LEFT, CALL_SECONDS, CROSS_SECONDS, SETTLE_MS, EARLY_MS,
           leftFor, seconds, moneyFor, create, live, boatOf, partnerOf, seatsFree, shore,
           open, ask, out, grab, stay, call, settle, cross, landed, gone, next };
})();

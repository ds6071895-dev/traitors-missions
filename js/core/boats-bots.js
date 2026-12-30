/* ------------------------------------------------------------------
   boats-bots.js — how the AIs get themselves across the loch.

   Host only. Every AI in the Last Boat is somebody who wants a seat,
   has people it would rather sit with, and will drop one person for a
   better one if it is the sort who would. This decides that, by rule and
   at a person's speed; what they say about it is AIDirector's (with a
   live voice, the voice may also decide for itself: see its `boat`
   tool, which comes through here as well so the two never argue).

   Nothing in here knows more than the AI it is deciding for: who it
   likes comes from its own read of the table, and a Traitor knows its
   partners because it does.
------------------------------------------------------------------ */
const BoatsBots = (() => {

  const TICK = 350;
  const ANSWER = [1.3, 2.8];        // seconds it takes to say yes
  const FIRST = [2.5, 24];            // …and to go and ask anybody at all
  const WAIT_ASK = 8.5;             // how long a hand stays out before they try somebody else
  const SWAP = 0.30;                // how much better somebody has to be
  const MAX_SWAPS = 2;              // …and how often one AI will do that
  const MONEY = 0.15;               // of those with nobody, how many take the money

  let timer = null, mind = new Map(), rng = Math.random, said = new Map();

  const rec = () => (Session.state && Session.state.phase === 'boats' ? Session.state.boats : null);
  // an AI player, or a rehearsal's bot (bots.js), which wears no badge
  const isAI = (p) => !!p && (!!p.bot || (!!Session.rehearsal && /^bot\d+$/.test(p.id)));
  const between = (r) => r[0] + rng() * (r[1] - r[0]);
  const now = () => Date.now();

  function start() {
    if (timer) return;
    const s = Session.state;
    if (!s || !Session.isHost || !s.boats) return;
    rng = U.makeRng(((s.seed | 0) ^ 0x10c4) + (s.day | 0) * 97);
    mind = new Map();
    said = new Map();
    Session.alive().filter(isAI).forEach((p) => {
      const like = {};
      s.players.forEach((q) => { like[q.id] = rng() * 0.8; });
      mind.set(p.id, { like, loyal: rng(), greedy: rng(), nextAt: now() + between(FIRST) * 1000, askedAt: 0, tried: {}, swaps: 0,
                       heard: 0, answer: null, coracle: now() + 1e9, begged: 0 });
    });
    timer = setInterval(tick, TICK);
  }
  function stop() { if (timer) { clearInterval(timer); timer = null; } }

  /* How much this one wants to sit with that one, about 0 to 2. */
  function regard(id, other) {
    const m = mind.get(id);
    if (!m) return 0;
    const read = typeof AIDirector !== 'undefined' && AIDirector.regard ? AIDirector.regard(id, other) : 0;
    return (m.like[other] || 0) + U.clamp(read || 0, -1, 1.2);
  }
  const partners = (id) => ((Session.privateView && Session.privateView(id)) || {}).partners || [];

  function act(id, a) { Net.send(Object.assign({ playerId: id }, a)); }
  function say(kind, id, to, extra) {
    // one line each now and then: four AIs narrating is a crowd
    const k = id + ':' + kind;
    if (now() - (said.get(k) || 0) < 14000) return;
    said.set(k, now());
    if (typeof AIDirector !== 'undefined' && AIDirector.boatSays) AIDirector.boatSays(kind, id, to, extra);
  }

  function tick() {
    const b = rec();
    if (!b || !Boats.live(b)) { if (!b || b.stage !== 'waiting') stop(); return; }
    const t = now(), left = (b.endsAt - t) / 1000;
    for (const p of Session.alive()) {
      const m = mind.get(p.id);
      if (!m || b.stayed.indexOf(p.id) >= 0) continue;
      one(b, p, m, t, left);
    }
  }

  function one(b, p, m, t, left) {
    const id = p.id, boat = Boats.boatOf(b, id), mate = Boats.partnerOf(b, id);
    // left on the shore by somebody: they are not first on the list now
    for (; m.heard < b.log.length; m.heard++) {
      const e = b.log[m.heard];
      if (e.c === id && (e.kind === 'swap' || e.kind === 'out')) m.like[e.a] = (m.like[e.a] || 0) - 0.7;
    }

    // an empty boat for two people who have none; without one, only somebody already sitting is any use
    const spare = b.boats.some(x => x.cap === 2 && !x.seats.length);
    const asking = Object.keys(b.asks).filter(k => b.asks[k] === id && k !== mate && (spare || !!mate || !!Boats.boatOf(b, k)));

    // the round boat, once the bell has gone: whoever has nobody runs for it
    if (b.stage === 'call' && !boat) {
      if (m.coracle > t + 1e8) m.coracle = t + between([3.5, 9]) * 1000;
      const c = b.boats.find(x => x.cap === 1);
      if (c && !c.seats.length && t > m.coracle) { m.coracle = t + 4000; act(id, { type: 'boatGrab' }); return; }
    }

    // somebody has a hand out: think about it, once, for as long as a person would
    if (asking.length) {
      const best = asking.sort((x, y) => regard(id, y) - regard(id, x))[0];
      if (!m.answer || m.answer.to !== best) m.answer = { to: best, at: t + between(ANSWER) * 1000, yes: wants(b, id, m, best, mate, left) };
      if (t < m.answer.at) return;
      if (m.answer.yes) {
        const r = boat && boat.cap === 2 && boat.until > t;
        if (r) return;
        if (mate) { m.swaps++; say('leaving', id, mate, best); }
        act(id, { type: 'boatAsk', targetId: best });
        m.answer = null; m.nextAt = t + 2500;
        return;
      }
      if (!m.answer.told) { m.answer.told = true; say('no', id, best, mate); }
      // nobody better turned up, and the bell has gone: then yes after all
      if (!boat && left < 14) { m.answer.yes = true; m.answer.at = t + 700; return; }
    } else m.answer = null;

    if (boat) {
      // comfortable; but the restless ones look round once
      if (mate && m.loyal < 0.35 && m.swaps < 1 && left > 8 && left < b.seconds * 0.6 && t > m.nextAt) {
        m.nextAt = t + 9000;
        const better = pick(b, id, m, (o) => o !== mate && regard(id, o) > regard(id, mate) + SWAP + 0.15);
        if (better && partners(id).indexOf(mate) < 0) ask(b, id, m, better, t);
      }
      return;
    }

    if (b.stage === 'call') {
      const alone = Boats.shore(b, Session.alive().map(q => q.id)).length <= b.left - b.stayed.length + 1;
      if (alone && !m.begged && left < 15) {
        m.begged = t;
        if (m.greedy < MONEY && b.money > 0 && !partners(id).length) { act(id, { type: 'boatStay' }); return; }
        say('beg', id, null);
      }
    }
    if (t < m.nextAt) return;
    if (b.asks[id] && t - m.askedAt < WAIT_ASK * 1000 * (b.stage === 'call' ? 0.45 : 1)) return;
    if (b.asks[id]) m.tried[b.asks[id]] = (m.tried[b.asks[id]] || 0) + 1;
    const free = spare && pick(b, id, m, (o) => !Boats.boatOf(b, o));
    const to = free || pick(b, id, m, (o) => !!Boats.partnerOf(b, o));
    if (to) ask(b, id, m, to, t);
    m.nextAt = t + 1200 + rng() * 1500;
  }

  function wants(b, id, m, to, mate, left) {
    const like = regard(id, to);
    if (mate) {
      if (partners(id).indexOf(mate) >= 0 || m.swaps >= MAX_SWAPS) return false;
      // a good word at the right moment counts: some of it is only how they are asked
      return like + rng() * 0.55 > regard(id, mate) + SWAP + m.loyal * 0.35;
    }
    // on the shore, a seat is a seat; only somebody it truly distrusts waits
    return like > (left > 30 ? 0.12 : -0.6);
  }

  function pick(b, id, m, ok) {
    let best = null, bv = -9;
    for (const q of Session.alive()) {
      if (q.id === id || b.stayed.indexOf(q.id) >= 0 || !ok(q.id)) continue;
      // people first, by a whisker: an evening of AIs asking each other is no fun
      const v = regard(id, q.id) - (m.tried[q.id] || 0) * 0.7 + (isAI(q) ? 0 : 0.18) + rng() * 0.12;
      if (v > bv) { bv = v; best = q.id; }
    }
    return best;
  }

  function ask(b, id, m, to, t) {
    if (b.asks[id] === to) { m.askedAt = t; return; }
    m.askedAt = t;
    act(id, { type: 'boatAsk', targetId: to });
    say('ask', id, to, Boats.partnerOf(b, to));
  }

  /* A live voice has made up its own mind, out loud: do as it said, and
     let the rules leave it alone for a while. */
  function decide(id, what, to) {
    const b = rec(), m = mind.get(id);
    if (!b || !Boats.live(b)) return false;
    if (m) { m.nextAt = now() + 9000; m.askedAt = now(); if (what === 'ask' && to) m.like[to] = Math.max(m.like[to] || 0, 1.1); m.answer = null; }
    if (what === 'ask') { act(id, { type: 'boatAsk', targetId: to }); return true; }
    if (what === 'out') { act(id, { type: 'boatOut' }); return true; }
    if (what === 'stay') { act(id, { type: 'boatStay' }); return true; }
    return false;
  }

  return { start, stop, regard, decide, tick, isAI, get running() { return !!timer; } };
})();

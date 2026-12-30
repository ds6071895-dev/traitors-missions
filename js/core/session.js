/* ------------------------------------------------------------------
   session.js — the authority for a PLAY run.

   This is written as if a server already owned it, because one shortly
   will. Three rules make that true, and all three are load-bearing:

   1. Every change goes through `dispatch(action)`, and an action is a
      plain serialisable object. Nothing else may touch `state`.
   2. `state` is plain JSON. It is what a server would send you, so it
      is also what survives a refresh.
   3. The role table lives in this closure and is *never* in `state`.
      A client is told its own role and nothing else; the fire is an
      event the authority emits, not a lookup the UI does.

   Randomness is never held as a live generator, because a live
   generator cannot survive a reload. Everything random is a pure
   function of (seed, purpose) via `rngFor()`, so resuming a saved run
   deals exactly the hand it dealt before.

   The run is the shape of the programme, with one change that makes it
   a game rather than a menu: the murder happens in daylight.

     hill
       -> [ tasks -> night -> breakfast -> round table ] x days
       -> the Fire of Truth -> verdict

   TASKS is a few minutes loose in the castle. Everybody has a list of
   little jobs that pay into the pot, scattered round the house. One
   Traitor carries the poison, and has until the bell to slip it to a
   Faithful — standing right next to them, holding still for a couple of
   seconds, where anybody looking can see one person hand another
   something. Faithfuls hand each other letters the same way, so what a
   witness saw is a lead and not a verdict. A carrier who never uses it
   is exposed at the round table and goes out on the spot.

   Whoever does the most jobs by the bell wins the shield: the poison
   cannot take them that night, and that night only. The count is on
   the wall all day, so the carrier can see who is leading — and the
   lead can change right up to the bell.

   The poison is the only murder there is. It takes in the night, and
   breakfast finds out who — so every round table sits down with the
   body fresh and the hand-overs that led to it still in everybody's
   notebook. Days repeat until the table is small enough for the fire.

   There are two kinds of client now and only one of them is in charge.
   A host owns this reducer outright: it draws the roles, it holds the
   clock, and it is the only place `dispatch` does anything. A guest
   runs the same file in `guest` mode, where `dispatch` is inert and
   `state` is a mirror installed by `adopt()` from whatever the host
   last sent. Scenes cannot tell the difference, which is the point —
   they read `state`, they call `Net.send`, and that is all they ever
   did.

   The roles, drawn once from the seed: one Traitor at five or six, two
   from seven to nine, three from ten. You are told your own role and
   nobody else's. A Traitor is also told who the other Traitors are. Everything private —
   the role, the partner, the poison, your list of jobs, what you have
   seen with your own eyes, a recruit's offer — leaves this file as a
   per-player `privateView()` that the transport addresses to that one
   person, never as part of `state`.

   Geometry is not this file's business. Who is standing next to whom,
   and who can see it, is answered by `eyes` — a hook the host's castle
   scene installs (`setEyes`) — so the rules stay plain JSON and a test
   can hand them a table of positions.
------------------------------------------------------------------ */
const Session = (() => {

  const V = 5;
  const SEATS = 12;                // the most the castle seats
  const MIN_PLAYERS = 5;           // the fewest the show is written for
  const FINALE_AT = 4;             // four or fewer alive after breakfast: the fire
  const MAX_DAYS = 12;             // a guard, never a plan: the table count decides
  const FLOOR_SECONDS = 30;        // one turn, when the floor goes round
  const LAST_WORDS_SECONDS = 12;   // the banished, before their pouch
  const TASK_SECONDS = 180;        // the day loose in the castle, unless the host shortened it
  const TASK_MIN = 30;             // the shortest day the host may set
  const BELL_AT = 30;              // seconds left when the bell goes (a third of a short day)
  const clampTask = (v) => {
    const n = Math.round(Number(v));
    return Number.isFinite(n) ? Math.max(TASK_MIN, Math.min(TASK_SECONDS, n)) : TASK_SECONDS;
  };
  /* Later days are shorter. The first day is the host's length; then a
     tenth off a day, to seven tenths, in quarter-minutes — never under
     the shortest day the host may set. A table of four does not need
     the house for as long as a full one did. */
  const PACE = [1, 0.9, 0.8, 0.7];
  const pacedSeconds = (asked, day) => {
    const k = PACE[Math.min(PACE.length - 1, Math.max(0, day | 0))];
    return clampTask(Math.round(clampTask(asked) * k / 15) * 15);
  };
  const NOTE_EVERY = 4;            // seconds between looks round the room
  const NIGHT_SECONDS = 20;        // every night lasts exactly this, whatever was decided
  const PICK_SECONDS = 15;         // the Traitors have this long (from lights out) to talk and agree
  const RECRUIT_PICK_EXTRA = 5;    // more time to talk it over when a seat is on the table
  const RECRUIT_SECONDS = 12;      // an offer is answered or refused (Claudia knocks first)
  // Even a last-second nomination leaves the full answer window and
  // time for Claudia to return. Everybody sleeps for the same duration.
  const RECRUIT_NIGHT_EXTRA = PICK_SECONDS + RECRUIT_PICK_EXTRA + RECRUIT_SECONDS + 5 - NIGHT_SECONDS;
  const WISE_SECONDS = 10;         // the Traitors' window to choose the Wise One
  /* How long the round table talks: the host's own number if they set
     one (lobby "Table talk"), else it grows with the people at it. */
  const TABLE_MIN = 30, TABLE_MAX = 300;
  const clampTable = (v) => {
    const n = Math.round(Number(v));
    return Number.isFinite(n) && n > 0 ? Math.max(TABLE_MIN, Math.min(TABLE_MAX, n)) : null;
  };
  const tableSeconds = (n) => (state && state.tableTalk) || Math.min(TABLE_MAX, 50 + 22 * n);

  let state = null;
  let mode = 'host';               // 'host' owns the reducer, 'guest' mirrors it
  let rehearsal = false;           // a bot night, and the only thing that may
                                   // choose the roles or skip parts of the show
  let told = null;                 // what a guest was privately told: its view
  let floorTimer = null;
  let nightTimer = null;
  let taskTimer = null;
  let wiseTimer = null;
  let eyes = null;                 // { reach(a, b), witnesses(a, b), presence() }

  /* The one thing that must never be serialised. */
  let secret = blankSecret();

  function blankSecret() {
    return {
      traitors: new Set(),         // seats
      carrier: null,               // playerId holding today's poison
      poison: null,                // { by, target, at } once it is used
      owed: null,                  // a carrier who never used it: exposed at the table
      exposedShown: null,
      lists: new Map(),            // playerId -> today's jobs
      notes: new Map(),            // playerId -> what they have seen, today and before
      lastLook: new Map(),         // playerId -> the last presence note's key
      picks: {},                   // traitorId -> { kind: 'carrier'|'recruit'|'none', targetId }
      offer: null,                 // { targetId, endsAt, answer }
      tea: false,                  // tonight's poison went into Claudia's cup
      victim: null,                // dies tonight, found at breakfast
      shieldHeld: null,            // playerId the shield saved from tonight's poison
      recruited: null,             // playerId turned tonight
      resolvedAt: 0,
      pickBy: 0,                   // when the clock decides for the Traitors
      queue: [],                   // breakfast arrival groups, still to come
      fate: {},                    // playerId -> 'murdered' (told before breakfast)
      wise: null,                  // playerId of the Wise One, once chosen
      wisePick: null,              // { by, targetId } — the Traitors' choice, while the window is open
      overrule: null,              // { by, targetId } — the Wise One's slate, until it is turned
      doorAt: new Map(),           // doorId -> when it last moved, so it cannot be hammered
      dayPlan: null,               // today's open wings and featured wing (public, but kept with the lists)
      lastTypes: new Map(),        // playerId -> the kinds of puzzle they were dealt yesterday
      clue: null,                  // { day, to, safeId } — a twist's word in one Faithful's ear
      clueKnown: {},               // playerId -> { day, safeId }: what they were told, for good
      sealed: {},                  // playerId -> targetId, on a day the slates stay sealed
      veiled: {},                  // playerId -> role, for a banishment the room was not told
    };
  }

  const listeners = {
    change: new Set(),   // (state) — anything at all moved
    phase:  new Set(),   // (phase, prev)
    beat:   new Set(),   // (n)
    vote:   new Set(),   // ({ playerId, stage, choice|targetId })
    decision:new Set(),  // ({ playerId, choice }) — a decision pouch has burned
    nameReveal:new Set(),// ({ playerId, targetId }) — a name has been said aloud
    tally:  new Set(),   // ({ stage, result, counts })
    reveal: new Set(),   // ({ playerId, role }) — the only role that escapes
    floor:  new Set(),   // ({ playerId, endsAt, seconds, done }) — who may speak
    scene:  new Set(),   // ({ phase }) — every client has built the new room
    sync:   new Set(),   // ({ key }) — every client reached a public scene barrier
    expose: new Set(),   // ({ playerId, role }) — the poison was never used
    chore:  new Set(),   // ({ playerId, pot }) — a job is done and paid
    bell:   new Set(),   // ({ left }) — the day is nearly over
    door:   new Set(),   // ({ doorId, shut }) — a door in the castle opened or shut
    night:  new Set(),   // ({ done }) — the night has been decided
    arrive: new Set(),   // ({ ids }) — a group has come down to breakfast
    murder: new Set(),   // ({ playerId|null, name }) — who never came down
    private:new Set(),   // () — something only one person may know has moved
    boat:   new Set(),   // ({ kind, ... }) — the Last Boat: a hand out, a pair, a swap, the bell
    cue:    new Set(),   // ({ set, vars, text }) — Claudia says this, everywhere, now
    outcome:new Set(),   // (outcome)
  };

  function on(evt, fn) {
    if (!listeners[evt]) return () => {};
    listeners[evt].add(fn);
    return () => listeners[evt].delete(fn);
  }
  function emit(evt, a, b) { listeners[evt].forEach(fn => { try { fn(a, b); } catch (e) { console.warn(e); } }); }

  /* ---------------- deterministic draws ----------------
     One generator per purpose, derived from the seed alone, so nothing
     here depends on how many times anything has been called. */

  function rngFor(salt, seed) {
    const s = seed === undefined ? (state ? state.seed : 0) : seed;
    return U.makeRng((((s ^ salt) >>> 0) || 1));
  }

  const SALT = {
    roles:    0x5f3759df,
    cast:     0x2545f491,
    chores:   0x9e3779b9,
    tie:      0x85ebca6b,
    carrier:  0xc2b2ae35,
    night:    0x27d4eb2f,
    breakfast:0x165667b1,
    wise:     0x3c6ef372,
    twist:    0x1b873593,
    count:    0x7f4a7c15,
    boats:    0x6a09e667,
  };

  const BIG_TABLE = 10;            // from here up there is a third Traitor
  const traitorCount = (n) => (n >= BIG_TABLE ? 3 : n >= 7 ? 2 : 1);
  // the most `random` may deal, and what the host asked for as this table can hold it
  const randomMost = (n) => (n >= BIG_TABLE ? 3 : 2);
  const THREE_AT = 7;              // …and the fewest a host may ask for three at
  const askedCount = (count, n) => (+count === 3 && n < THREE_AT ? 2 : +count);
  const isTwist = (id) => !!(state && state.twist && state.twist.day === state.day && state.twist.id === id);

  /* ---------------- the cast ----------------
     The host chooses how many: `auto` (one, two from seven up, three from
     ten up), `1`, `2`, `3`, or `random` — one or two, or up to three at a
     big table, the seed's choice. On top of that a
     chance, up to a half, that nobody is dealt at all. Whenever the
     count is not fixed the room is not told it (`dealt` is null) and
     Claudia says only that there may be Traitors.

     Each player also says how much they want the cloak, from -2 (please
     not) to 2 (desperately). That leans the draw and never decides it:
     nobody's chance goes under WANT_MIN or over WANT_MAX, however the
     rest of the table answered. The wants reach the host and nobody
     else, and are never written into `state`. */
  const CAST_MODES = ['auto', '1', '2', '3', 'random'];
  const NONE_MAX = 0.5;
  const WANT_WEIGHT = { '-2': 0.1, '-1': 0.4, 0: 1, 1: 2.5, 2: 10 };
  const WANT_MIN = 0.03, WANT_MAX = 0.9;

  function cleanCast(c) {
    const mode = c && CAST_MODES.indexOf(String(c.count)) >= 0 ? String(c.count) : 'auto';
    const none = Number(c && c.none);
    return { count: mode, none: Number.isFinite(none) ? U.clamp(Math.round(none * 100) / 100, 0, NONE_MAX) : 0 };
  }
  const castHidden = (cast) => cast.count === 'random' || cast.none > 0;
  const cleanWant = (w) => U.clamp(Math.round(Number(w) || 0), -2, 2);

  function castSize(seed, n, cast) {
    const r = rngFor(SALT.count, seed);
    if (cast.none > 0 && r() < cast.none) return 0;
    const k = +cast.count ? askedCount(cast.count, n)
      : cast.count === 'random' ? r.int(1, randomMost(n)) : traitorCount(n);
    return Math.min(k, Math.max(1, n - 1));
  }

  /* Each seat's chance of being dealt, given the weights: proportional
     to its weight, held inside [WANT_MIN, WANT_MAX], and adding up to k.
     The scale is found by bisection — the sum only grows with it. */
  function castChances(weights, k) {
    const n = weights.length;
    if (!k || !n) return weights.map(() => 0);
    const lo = Math.min(WANT_MIN, k / n), hi = Math.max(WANT_MAX, k / n);
    const at = (c) => weights.map(w => U.clamp(c * w, lo, hi));
    const sum = (c) => at(c).reduce((a, b) => a + b, 0);
    let a = 0, b = 1;
    while (sum(b) < k && b < 1e9) b *= 2;
    for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (sum(m) < k) a = m; else b = m; }
    return at(b);
  }

  /* `force` is the rehearsal door and nothing else uses it: a seat
     number (or a list of them) puts the Traitors in those chairs, and
     -1 deals a night with no Traitor in it at all. Left undefined —
     which is every real run — the hand is dealt from the seed.

     With everybody indifferent it is the plain draw it always was, so a
     seed still deals the hand it dealt before; otherwise it is a
     systematic draw over the chances in a shuffled order, which picks
     exactly k and gives every seat exactly its chance. */
  function drawRoles(seed, n, force, cast, wants) {
    if (force !== undefined && force !== null) {
      const want = (Array.isArray(force) ? force : [force]).map(Math.floor);
      return new Set(want.filter(s => s >= 0 && s < n));
    }
    const k = castSize(seed, n, cast || cleanCast(null));
    const r = rngFor(SALT.roles, seed);
    const seats = [];
    for (let i = 0; i < n; i++) seats.push(i);
    const out = new Set();
    const weights = seats.map(i => WANT_WEIGHT[cleanWant(wants && wants[i])]);
    if (weights.every(w => w === 1)) {
      while (out.size < k) out.add(seats.splice(r.int(0, seats.length - 1), 1)[0]);
      return out;
    }
    const chance = castChances(weights, k);
    for (let i = n - 1; i > 0; i--) { const j = r.int(0, i); [seats[i], seats[j]] = [seats[j], seats[i]]; }
    let u = r(), acc = 0;
    for (const s of seats) {
      if (acc <= u && u < acc + chance[s] && out.size < k) { out.add(s); u += 1; }
      acc += chance[s];
    }
    // a hair of rounding on the last step: the likeliest left out fill in
    seats.slice().sort((x, y) => chance[y] - chance[x]).forEach(s => { if (out.size < k) out.add(s); });
    return out;
  }

  const roleOfSeat = (seat) => (secret.traitors.has(seat) ? 'traitor' : 'faithful');
  const isTraitor = (p) => !!p && secret.traitors.has(p.seat);

  /* ---------------- the running order ----------------
     Six parts, and a night is a selection of them. Real nights play
     all of them; a rehearsal may switch any off. Switched-off tasks
     still pay something into the pot, because the fire divides one; a
     switched-off night murders nobody and a switched-off table banishes
     nobody. */
  const PARTS = ['intro', 'tasks', 'night', 'boats', 'table', 'finale'];
  const partOn = (id) => !state || !state.parts || state.parts.indexOf(id) >= 0;
  const bigNight = () => !!state && state.players.length >= MIN_PLAYERS;

  /* ---------------- the jobs, and the poison ---------------- */

  /* Everybody's list for the day. The house opens a wing at a time
     (`Chores.dayPlan`, public: which wing is today's is said aloud), and
     nobody is dealt yesterday's kinds of puzzle if there are others. */
  function dealChores(day) {
    secret.lists = new Map();
    if (typeof Chores === 'undefined') return;
    const r = rngFor(SALT.chores ^ (day * 0x9e37), state.seed);
    const plan = Chores.dayPlan ? Chores.dayPlan(day, state.seed) : { wings: null, wing: null };
    secret.dayPlan = plan;
    const stale = secret.lastTypes || (secret.lastTypes = new Map());
    for (const p of alive()) {
      const others = alive().filter(q => q.id !== p.id);
      const list = Chores.deal(r, p, others, { wings: plan.wings, wing: plan.wing, avoidTypes: stale.get(p.id) });
      secret.lists.set(p.id, list);
      stale.set(p.id, new Set(list.filter(j => j.type).map(j => j.type)));
    }
    /* Ghosts keep busy: a dead human still gets a list to play, but
       nobody can see them, it pays nothing into the pot, it wins no
       shield, and there is nobody to hand a letter to. */
    for (const p of state.players) {
      if (p.alive || p.bot) continue;
      const list = Chores.deal(r, p, [], { wings: plan.wings, wing: plan.wing, letterChance: 0, avoidTypes: stale.get(p.id) })
        .filter(j => j.kind !== 'letter');
      list.forEach(j => { j.ghost = true; });
      secret.lists.set(p.id, list);
      stale.set(p.id, new Set(list.filter(j => j.type).map(j => j.type)));
    }
  }

  /* Who carries it. On the first day the seed decides; after that the
     turret does (`picks`), and a carrier who is no longer there hands it
     to whichever Traitor is. */
  function chooseCarrier(day) {
    const living = traitorsAlive().sort((a, b) => a.seat - b.seat);
    if (!living.length) { secret.carrier = null; return; }
    if (secret.carrier && living.some(p => p.id === secret.carrier)) return;
    const r = rngFor(SALT.carrier ^ (day * 0x3d), state.seed);
    secret.carrier = living[r.int(0, living.length - 1)].id;
  }

  /* ---------------- lifecycle ---------------- */

  function fresh(seed, roster, parts, opts) {
    const players = (roster || []).slice(0, SEATS).map((p, i) => {
      const out = {
        id: p.id,
        seat: i,
        name: String(p.name || ('Player ' + (i + 1))).slice(0, 16),
        look: p.look || null,     // how they dressed, so everyone draws them the same
        local: !!p.local,
        alive: true,
        out: null,                // how they left: murdered | banished | exposed | ashore | left
      };
      if (p.bot) { out.bot = true; if (p.voice) out.voice = String(p.voice).slice(0, 40); }
      return out;
    });
    return {
      v: V,
      seed,
      startedAt: Date.now(),
      phase: 'hill',            // hill | tasks | night | breakfast | boats | table | finale | verdict
      parts: parts && parts.length ? parts.slice() : PARTS.slice(),
      ai: opts && opts.ai ? { claudia: !!opts.ai.claudia } : null,
      taskSeconds: clampTask(opts && opts.taskSeconds === undefined ? TASK_SECONDS : opts && opts.taskSeconds),
      tableTalk: clampTable(opts && opts.tableTalk),  // null: Auto, by how many are at the table
      cast: cleanCast(opts && opts.cast),  // what the host chose, which everybody may know
      twists: !(opts && opts.twists === false),  // the host's switch: may a day change the rules
      twistsEarly: !!(opts && opts.twistsEarly),  // ...and may the very first day have one
      twistChance: opts && Number.isFinite(Number(opts.twistChance)) && opts.twistChance !== null
        ? Math.max(0, Math.min(1, Number(opts.twistChance))) : null,  // how often; null is the default
      hideRoles: !!(opts && opts.hideRoles),     // the host's switch: the banished never say what they were
      lastBoat: !(opts && opts.lastBoat === false),  // the host's switch: one night on the loch in a big game
      mischief: !!(opts && opts.mischief),  // a switch nobody is shown: Claudia can be voted for, burned and poisoned (claudia-gag.js)
      gags: {},                 // { fire, table, poison } — each of them happens to her once
      boats: null,              // the Last Boat, once it is played (boats.js); all of it is public
      twist: null,              // { day, id } — today's twist, said aloud (twists.js)
      twistsUsed: [],           // [{ day, id }] — in draw order
      forceTwist: opts && opts.rehearsal && opts.forceTwist ? String(opts.forceTwist).slice(0, 16) : null,
      dealt: players.length ? Math.min(traitorCount(players.length), players.length - 1) : 0,  // how many were dealt, which the room is told — null when the host hid it
      beat: 0,                  // shared scene beat, for when scenes sync
      day: 0,
      players,
      pot: 0,
      chores: null,             // { day, startedAt, endsAt, seconds, bell, done: { id: n }, reached: { id: ms }, closed }
      shield: null,             // { day, id, name, n } — the day's hardest worker, safe that night
      doors: {},                // the castle's shut doors by day: { doorId: 1 }
      floor: null,              // { all, queue, playerId, ready, endsAt, seconds, done }
      scene: { phase: 'hill', ready: [], started: false },
      syncReady: {},            // barrier key -> player ids that have arrived
      syncPassed: [],           // public scene barriers already released
      exposure: null,           // the public answer once Claudia has asked
      wise: null,               // { endsAt, seconds, done, used } — never who, until it is used
      night: null,              // { day, done, startedAt }
      breakfast: null,          // { day, arrived, revealed, victim }
      murdered: [],             // [{ id, name, day }]
      banished: [],             // [{ id, name, day, role }] — public once burned
      finale: newBallot('fire'),
      outcome: null,
    };
  }

  /* The ballot in progress, at the round table or at the fire. It is
     still called `finale` on the wire because that is what every client
     has always read; `kind` says which room it belongs to.

     `stage` runs, at the fire: decide -> decisions -> name -> names ->
     reveal, round after round; at the table it starts at `name`. The
     plural stages perform a completed ballot one person at a time. Once
     the game stops, `pouches` walks the surviving role pouches in turn;
     `reason` holds the verdict until the last one has burned. */
  const newBallot = (kind) => ({ kind, round: 0, stage: kind === 'fire' ? 'decide' : 'name',
                                 votes: {}, decisionQueue: [], decisionsShown: [],
                                 names: {}, nameQueue: [], namesShown: [], nameRound: 0,
                                 tied: null, lot: false, prevNames: null,
                                 pending: null, burned: [], lastTally: null,
                                 overrule: null, gag: null, again: 0,
                                 queue: [], opened: [], reason: null });

  /* A night starts from a party, not from nothing. The host draws the
     roles; a guest draws nothing and is told its own by the only client
     entitled to say. Nothing here is written to disk: a run is people
     being in the same place at the same time, and there is nothing on
     this machine that can bring that back. */

  function startParty(opts = {}) {
    const seed = Number.isFinite(opts.seed)
      ? (Math.floor(opts.seed) >>> 0) || U.randomSeed() : U.randomSeed();
    mode = opts.mode === 'guest' ? 'guest' : 'host';
    told = null;
    claimedOutcome = null;
    clearFloorTimer();
    clearNightTimer();
    clearTaskTimer();
    clearBoatTimer();
    clearWiseTimer();
    /* Both of the rehearsal levers are gated on the same flag, and the
       flag is only ever set by `Bots`. A night with real people in it
       deals its own hand and plays its whole running order. */
    rehearsal = !!opts.rehearsal;
    const forced = rehearsal ? opts.traitorSeat : undefined;
    const parts = rehearsal ? normaliseParts(opts.parts) : null;
    state = fresh(seed, opts.players || [], parts, opts);
    secret = blankSecret();
    if (mode === 'host') {
      /* Wants arrive by player id; the draw reads them by seat. */
      const wants = opts.wants ? state.players.map(p => (p.bot ? 0 : opts.wants[p.id])) : null;
      secret.traitors = drawRoles(seed, state.players.length, forced, state.cast, wants);
      state.dealt = forced === undefined && castHidden(state.cast) ? null : secret.traitors.size;
      chooseCarrier(0);
    }
    /* A night that is not playing its welcome starts wherever it does
       start. This runs before anybody is listening — `Show` reads the
       phase off the state rather than waiting to be told about it — so
       the emits it makes on the way go nowhere, which is correct. */
    if (mode === 'host' && !partOn('intro')) beginDay(0);
    syncGameState();
    emit('phase', state.phase, null);
    emit('change', state);
    return state;
  }

  /* Older rehearsal links named the day's part `mission`. */
  function normaliseParts(parts) {
    if (!Array.isArray(parts) || !parts.length) return null;
    const out = [];
    for (const p of parts) {
      const id = p === 'm1' || p === 'mission' ? 'tasks' : p;
      if (PARTS.indexOf(id) >= 0 && out.indexOf(id) < 0) out.push(id);
    }
    return out.length ? PARTS.filter(p => out.indexOf(p) >= 0) : null;
  }

  /* ---------------- the guest's mirror ----------------
     Installed, not reduced. It emits nothing: on a guest the events
     that drive the scenes arrive from the host over `Net`, and firing
     a second set from here would run every transition twice. */

  function adopt(next, playerId) {
    if (!next) return null;
    /* `local` is a point of view, not shared state. The authority's
       snapshot naturally marks the authority as local; installing that
       marker unchanged made every guest vote, camera and "you" line act
       as though it belonged to the host. Keep the id we were launched
       with, or take the transport's explicit peer id on a reconnect. */
    const mine = playerId || (state && state.players
      && (state.players.find(p => p.local) || {}).id) || null;
    if (Array.isArray(next.players) && mine) {
      next.players.forEach(p => { p.local = p.id === mine; });
    }
    if (next.outcome && mine) next.outcome = personalizeOutcome(next.outcome, mine, next);
    state = next;
    claimGuestOutcome(mine);
    syncGameState();
    return state;
  }

  let claimedOutcome = null;

  function claimGuestOutcome(playerId) {
    if (mode !== 'guest' || !state || !state.outcome || !playerId) return;
    const key = String(state.startedAt) + ':' + playerId;
    if (claimedOutcome === key || GameState.data.lastOutcomeClaim === key) return;
    claimedOutcome = key;
    const amount = Math.max(0, Math.round(state.outcome.banked || 0));
    if (amount > 0) GameState.addToPot(amount);
    GameState.data.lastOutcomeClaim = key;
    GameState.save();
  }

  /* What the host told this guest about itself. The old wire said only
     a role; it is kept so an older host still seats us. */
  function setMyRole(role) {
    told = Object.assign({}, told || {}, { role: role === 'traitor' ? 'traitor' : 'faithful' });
  }

  function setPrivate(view) {
    if (!view || typeof view !== 'object') return;
    told = view;
  }

  function abandon() {
    clearFloorTimer();
    clearNightTimer();
    clearTaskTimer();
    clearBoatTimer();
    clearWiseTimer();
    rehearsal = false;
    state = null;
    secret = blankSecret();
    told = null;
    claimedOutcome = null;
    eyes = null;
    mode = 'host';
    GameState.data.phase = 'lobby';
    GameState.save();
    emit('change', null);
  }

  // keep the long-standing save model in step, so the recap log reads right
  function syncGameState() {
    if (!state) return;
    const map = { hill: 'lobby', tasks: 'tasks', night: 'night',
                  breakfast: 'night', boats: 'roundtable', table: 'roundtable',
                  finale: 'endgame', verdict: 'endgame' };
    GameState.data.phase = map[state.phase] || 'lobby';
    GameState.data.round = state.day + 1;
    GameState.save();
  }

  /* ---------------- what a client is allowed to know ---------------- */

  const localPlayer = () => (state ? state.players.find(p => p.local) : null);

  /* Everything one person may know that the others may not, as one
     object. The transport addresses it to that person and to nobody
     else, and a guest installs it with `setPrivate`. It is recomputed,
     never patched, so a reconnect is told the whole of it again. */
  function privateView(playerId) {
    if (mode !== 'host' || !state) return null;
    const p = playerById(playerId);
    if (!p) return null;
    const traitor = isTraitor(p);
    const view = {
      role: traitor ? 'traitor' : 'faithful',
      partners: traitor ? state.players.filter(q => q.id !== p.id && q.alive && isTraitor(q)).map(q => q.id) : [],
      fate: secret.fate[p.id] || null,
      recruited: secret.recruited === p.id,
      jobs: (secret.lists.get(p.id) || []).map(t => Object.assign({}, t)),
      notes: (secret.notes.get(p.id) || []).slice(-80),
      wiseOne: !!secret.wise && secret.wise === p.id,
      wise: null,
      poison: null,
      night: null,
      offer: null,
      // a twist's word in the ear: kept for the rest of the game
      clue: secret.clueKnown && secret.clueKnown[p.id] ? Object.assign({}, secret.clueKnown[p.id]) : null,
    };
    /* Both Traitors know who carries it and whether it has been used —
       and on whom, because the other one has to be ready to lie about it. */
    /* The Traitors chose the Wise One, so the Traitors know who it is —
       and, while the window is open, what is currently pointed at. */
    if (traitor) {
      view.wise = { id: secret.wise,
                    pick: secret.wisePick ? secret.wisePick.targetId : null,
                    by: secret.wisePick ? secret.wisePick.by : null };
    }
    if (traitor && p.alive) {
      view.poison = {
        carrier: secret.carrier,
        mine: secret.carrier === p.id,
        used: !!secret.poison,
        target: secret.poison ? secret.poison.target : null,
      };
    }
    if (state.phase === 'night' && state.night && traitor && p.alive) {
      view.night = {
        canRecruit: !!state.night.canRecruit,
        candidates: state.night.canRecruit ? alive().filter(eligibleRecruit).map(q => q.id) : [],
        choose: !!state.night.choose,
        picks: Object.assign({}, secret.picks),
        endsAt: secret.pickBy,
        locked: !!(secret.offer || secret.resolvedAt),
        offer: secret.offer ? Object.assign({}, secret.offer) : null,
      };
    }
    if (state.phase === 'night' && secret.offer && secret.offer.targetId === p.id) {
      if (secret.offer.answer === null) view.offer = { endsAt: secret.offer.endsAt };
      else view.recruitResult = secret.offer.answer ? 'joined' : secret.offer.expired ? 'expired' : 'refused';
    }
    return view;
  }

  function myPrivate() {
    if (mode === 'guest') return told;
    const me = localPlayer();
    return me ? privateView(me.id) : null;
  }

  function myRole() {
    if (mode === 'guest') return told ? told.role : null;
    const me = localPlayer();
    return me ? roleOfSeat(me.seat) : null;
  }

  const alive = () => (state ? state.players.filter(p => p.alive) : []);
  const playerById = (id) => (state ? state.players.find(p => p.id === id) : null);
  /* Who a barrier waits for. AI contestants build no scenes and press
     no buttons — the host acts for them — so a room never waits on one. */
  const present = () => alive().filter(p => !p.bot);
  const traitorsAlive = () => alive().filter(isTraitor);
  /* Every Traitor dealt has been found. A night dealt none has nobody
     to find, so it plays on to the fire: the Faithfuls end it there, or
     banish each other down to two. */
  /* Every Traitor found ends the game — unless the room was never told
     how many there were ("1 or 2", or a chance of none). Then stopping
     the moment the last one burned would tell everybody it was the
     last, so the castle plays on to the fire, as a game with none does. */
  const countHidden = () => !!state && state.dealt === null;
  const allFound = () => secret.traitors.size > 0 && traitorsAlive().length === 0 && !countHidden();

  /* ---------------- the reducer ----------------
     The only mutator. Everything a scene wants to do arrives here as an
     action, which is exactly what will go down the wire. */

  function dispatch(action) {
    /* A guest asks; it does not decide. Its actions have already gone
       down the wire by the time they get here, and running them locally
       as well would give it a private, divergent copy of the night. */
    if (mode !== 'host') return null;
    if (!state || !action) return null;
    let moved = false;
    switch (action.type) {
      case 'beat':    moved = doBeat(action); break;
      case 'advance': moved = doAdvance(action); break;
      case 'chore':   moved = doChore(action); break;
      case 'handover': moved = doHandover(action); break;
      case 'poison':  moved = doPoison(action); break;
      case 'door':    moved = doDoor(action); break;
      case 'tasksTick': moved = action.authority ? tasksTick() : false; break;
      case 'decide':  moved = doDecide(action); break;
      case 'decisionPouch': moved = doDecisionPouch(action); break;
      case 'claudiaBack': moved = action.authority ? doClaudiaBack() : false; break;
      case 'name':    moved = doName(action); break;
      case 'speakName': moved = doSpeakName(action); break;
      case 'reveal':  moved = doReveal(); break;
      case 'pouch':   moved = doPouch(); break;
      case 'tableStance': moved = action.authority && doTableStance(action); break;
      case 'openFloor':  moved = doOpenFloor(action); break;
      case 'yieldFloor': moved = doYieldFloor(action); break;
      case 'sceneReady': moved = doSceneReady(action); break;
      case 'syncReady':  moved = doSyncReady(action); break;
      case 'expose':     moved = doExpose(); break;
      case 'exposeDone': moved = doExposeDone(); break;
      case 'turretPick': moved = doTurretPick(action); break;
      case 'recruitAnswer': moved = doRecruitAnswer(action); break;
      case 'nightTick':  moved = action.authority ? nightTick() : false; break;
      case 'breakfastNext': moved = action.authority ? doBreakfastNext() : false; break;
      case 'leave':      moved = action.authority ? doLeave(action) : false; break;
      case 'cue':        if (action.authority) doCue(action); break;
      case 'boatAsk': case 'boatOut': case 'boatGrab': case 'boatStay': moved = doBoat(action); break;
      case 'boatsOpen':  moved = action.authority ? doBoatsOpen() : false; break;
      case 'boatsReveal': moved = action.authority ? doBoatsReveal() : false; break;
      case 'boatsCross': moved = action.authority ? doBoatsCross() : false; break;
      case 'boatsTick':  moved = action.authority ? boatsTick() : false; break;
      case 'wiseOpen':   moved = action.authority ? doWiseOpen() : false; break;
      case 'wisePick':   moved = doWisePick(action); break;
      case 'wiseTick':   moved = action.authority ? wiseTick() : false; break;
      default: return null;
    }
    if (moved) emit('change', state);
    return state;
  }

  /* ---------------- the Wise One ----------------
     Straight after the roles, the Traitors choose one Faithful to be the
     Wise One, and they have ten seconds to do it. The Wise One is told,
     and so are the Traitors; nobody else is, until it is used. Once in
     the game, at a round table, the Wise One may overrule the vote:
     their slate is turned last, and whoever it names is banished
     whatever the others wrote.

     It is a gift from the people they are hunting, and that is the
     point: the Traitors know exactly whose vote to fear, and whose chair
     to empty first. The window always runs its whole ten seconds, so
     the clock says nothing about how quickly they agreed, and a pick
     moves nothing public. */

  const wiseCandidates = () => alive().filter(p => !isTraitor(p));

  function doWiseOpen() {
    if (state.phase !== 'hill' || state.wise || secret.wise) return false;
    /* With the count hidden, a night dealt nobody still holds its ten
       seconds — skipping them would tell the room — and chooses nobody. */
    if (!(traitorsAlive().length || (state.dealt === null && !secret.traitors.size))
        || !wiseCandidates().length) return false;
    const now = Date.now();
    state.wise = { endsAt: now + WISE_SECONDS * 1000, seconds: WISE_SECONDS, done: false, used: null };
    secret.wisePick = null;
    clearWiseTimer();
    wiseTimer = setTimeout(() => {
      wiseTimer = null;
      // the timer is the clock: it closes the window whatever Date says
      if (state && closeWise()) emit('change', state);
    }, WISE_SECONDS * 1000 + 20);
    if (wiseTimer && typeof wiseTimer.unref === 'function') wiseTimer.unref();
    emit('private');
    return true;
  }

  /* Any Traitor may point; the last one pointed at when the clock runs
     out is the Wise One. Each of them sees the others' picks. */
  function doWisePick(a) {
    const w = state.wise;
    if (state.phase !== 'hill' || !w || w.done) return false;
    const p = playerById(a.playerId);
    const t = playerById(a.targetId);
    if (!p || !p.alive || !isTraitor(p)) return false;
    if (!t || !t.alive || isTraitor(t)) return false;
    if (secret.wisePick && secret.wisePick.targetId === t.id) return false;
    secret.wisePick = { by: p.id, targetId: t.id };
    emit('private');
    return false;
  }

  /* The clock decides. A Traitor who never pointed gets the seed's
     choice, so there is always a Wise One when there is a Traitor. */
  function closeWise() {
    clearWiseTimer();
    if (!state || !state.wise || state.wise.done) return false;
    const pool = traitorsAlive().length ? wiseCandidates() : [];
    const pick = secret.wisePick && pool.find(p => p.id === secret.wisePick.targetId);
    const chosen = pick || (pool.length ? pool[rngFor(SALT.wise, state.seed).int(0, pool.length - 1)] : null);
    secret.wise = chosen ? chosen.id : null;
    secret.wisePick = null;
    state.wise.done = true;
    if (chosen) GameState.logEvent('wise', 'The Traitors chose a Wise One', {});
    emit('private');
    return true;
  }

  function wiseTick() {
    const w = state && state.wise;
    if (!w || w.done || Date.now() < w.endsAt) return false;
    return closeWise();
  }

  // a night that skipped the welcome, or lost it, still has a Wise One
  function ensureWise() {
    if (secret.wise || !traitorsAlive().length || !wiseCandidates().length) return;
    if (!state.wise) state.wise = { endsAt: Date.now(), seconds: 0, done: false, used: null };
    closeWise();
  }

  function clearWiseTimer() {
    if (wiseTimer) { clearTimeout(wiseTimer); wiseTimer = null; }
  }

  /* Whether this slate may overrule the table: the Wise One, alive, at a
     round table (never the fire), and only the once. */
  function canOverrule(p, f) {
    return !!p && p.alive && !!secret.wise && p.id === secret.wise
      && state.phase === 'table' && f.kind === 'table'
      && !(state.wise && state.wise.used);
  }

  /* ---------------- the days ----------------
     A day is the tasks, a night, a breakfast and the round table. What
     comes after the table is either another day or the fire, and that is
     decided by how many are left, never by a count fixed at the start —
     a poison that went unused means a night with no body in it, and the
     show simply goes round again. */

  function beginDay(d) {
    state.day = d;
    if (d === 0) ensureWise();
    chooseTwist(d);
    // the shield was for last night only
    state.shield = null;
    secret.shieldHeld = null;
    chooseCarrier(d);
    if (!partOn('tasks')) {
      // a rehearsal without the castle: the day still paid something
      state.pot += 4000 + rngFor(0x5eed ^ d, state.seed).int(0, 6) * 500;
      return afterTasks();
    }
    return beginTasks();
  }

  /* Today's twist, from the seed and the public record only. Unless set to
     Every day, skip the potential last table: a murder and a
     banishment from here and it is the fire. */
  function chooseTwist(d) {
    state.twist = null;
    secret.clue = null;
    secret.sealed = {};
    if (!state.twists || typeof Twists === 'undefined') return;
    const used = (state.twistsUsed || []).map(t => t.id);
    const yesterday = (state.twistsUsed || []).some(t => t.day === d - 1);
    const last = alive().length - 2 <= FINALE_AT;
    // with every role kept back already, a veiled day would change nothing
    const exclude = state.hideRoles ? ['veiled'] : [];
    const early = state.twistsEarly || state.twistChance === 1;
    const chance = state.twistChance === null || state.twistChance === undefined ? undefined : state.twistChance;
    let id = Twists.pick(state.seed, d, { used, yesterday, last, exclude, early, chance });
    if (state.forceTwist && d >= (early ? 0 : 1) && Twists.DECK.indexOf(state.forceTwist) >= 0
        && used.indexOf(state.forceTwist) < 0 && exclude.indexOf(state.forceTwist) < 0) id = state.forceTwist;
    if (!id) return;
    state.twist = { day: d, id };
    (state.twistsUsed || (state.twistsUsed = [])).push({ day: d, id });
    if (id === 'clue') {
      // one Faithful, told one other Faithful's name: drawn host-side, kept secret
      const r = rngFor(SALT.twist ^ (d * 0x6b), state.seed);
      const faithful = alive().filter(p => !isTraitor(p)).sort((a, b) => a.seat - b.seat);
      if (faithful.length >= 2) {
        const to = faithful[r.int(0, faithful.length - 1)];
        const others = faithful.filter(p => p.id !== to.id);
        secret.clue = { day: d, to: to.id, safeId: others[r.int(0, others.length - 1)].id };
        secret.clueKnown[to.id] = { day: d, safeId: secret.clue.safeId };
        emit('private');
      }
    }
    GameState.logEvent('twist', 'Today: ' + id, { id });
  }

  function beginTasks() {
    secret.poison = null;
    secret.owed = null;
    secret.lastLook = new Map();
    secret.doorAt = new Map();
    state.doors = {};
    dealChores(state.day);
    const now = Date.now();
    const done = {};
    for (const p of alive()) done[p.id] = 0;
    const seconds = pacedSeconds(state.taskSeconds, state.day);
    state.chores = { day: state.day, wing: (secret.dayPlan && secret.dayPlan.wing) || null,
                     startedAt: now, endsAt: now + seconds * 1000,
                     seconds, bellAt: Math.min(BELL_AT, Math.floor(seconds / 3)),
                     bell: false, done, reached: {}, closed: false };
    setPhase('tasks', true);
    armTasks();
    emit('private');
    return true;
  }

  /* The clock, and a look round the house every few seconds. Who was in
     which room with whom is the most ordinary evidence there is, and it
     is written into each person's own notebook: what *they* saw. */
  function tasksTick() {
    const c = state && state.chores;
    if (!state || state.phase !== 'tasks' || !c || c.closed) return false;
    const now = Date.now();
    let moved = false;
    lookRound();
    if (!c.bell && now >= c.endsAt - (c.bellAt || BELL_AT) * 1000) {
      c.bell = true;
      emit('bell', { left: Math.max(0, Math.round((c.endsAt - now) / 1000)) });
      moved = true;
    }
    if (now >= c.endsAt) { endTasks(); return true; }
    return moved;
  }

  function armTasks() {
    clearTaskTimer();
    taskTimer = setInterval(() => {
      if (!state || state.phase !== 'tasks') { clearTaskTimer(); return; }
      if (tasksTick()) emit('change', state);
    }, NOTE_EVERY * 1000);
    if (taskTimer && typeof taskTimer.unref === 'function') taskTimer.unref();
    // the end of the day lands on its second, not on the next look round
    const end = setTimeout(() => {
      if (state && state.phase === 'tasks' && tasksTick()) emit('change', state);
    }, Math.max(50, state.chores.endsAt - Date.now() + 30));
    if (end && typeof end.unref === 'function') end.unref();
    taskTimerEnd = end;
  }
  let taskTimerEnd = null;
  function clearTaskTimer() {
    if (taskTimer) { clearInterval(taskTimer); taskTimer = null; }
    if (taskTimerEnd) { clearTimeout(taskTimerEnd); taskTimerEnd = null; }
  }

  const clock = () => {
    const c = state && state.chores;
    return c ? Math.max(0, Math.round((Date.now() - c.startedAt) / 1000)) : 0;
  };

  function note(playerId, n) {
    const list = secret.notes.get(playerId) || [];
    list.push(Object.assign({ day: state.day, t: clock() }, n));
    if (list.length > 80) list.splice(0, list.length - 80);
    secret.notes.set(playerId, list);
  }

  function lookRound() {
    if (!eyes || !eyes.presence) return;
    let seen;
    try { seen = eyes.presence(); } catch (e) { return; }
    if (!seen) return;
    let changed = false;
    for (const p of alive()) {
      const here = seen[p.id];
      if (!here || !here.room) continue;
      const company = (here.with || []).filter(id => (playerById(id) || {}).alive).sort();
      const shut = sealedRoom(here.room);
      const key = here.room + ':' + company.join(',') + (shut ? ':shut' : '');
      if (secret.lastLook.get(p.id) === key) continue;
      secret.lastLook.set(p.id, key);
      note(p.id, shut ? { kind: 'with', room: here.room, ids: company, shut: true }
                      : { kind: 'with', room: here.room, ids: company });
      changed = true;
    }
    if (changed) emit('private');
  }

  /* Somebody handed somebody something. Everybody who could see it
     writes down what they saw — and it reads the same whether it was a
     letter or the poison, because from across a room it looks the same. */
  function witnessed(actorId, targetId) {
    if (!eyes || !eyes.witnesses) return;
    let w;
    try { w = eyes.witnesses(actorId, targetId); } catch (e) { return; }
    if (!w) return;
    for (const id of w.ids || []) {
      if (id === actorId || id === targetId || !(playerById(id) || {}).alive) continue;
      note(id, { kind: 'handover', room: w.room || null, a: actorId, b: targetId });
    }
  }

  /* A room with every door in it shut: nobody outside sees or hears in. */
  const sealedRoom = (room) => typeof CastleLayout !== 'undefined' && !!state.doors
    && CastleLayout.sealed(room, state.doors);

  /* A door, opened or shut, by somebody standing at it. The house's
     doors are the session's to keep, because who can hear whom rests on
     them. Not while somebody is standing in the doorway, and not twice
     in half a second — and the people who saw it done write it down. */
  const DOOR_GAP = 500;
  function doDoor(a) {
    if (state.phase !== 'tasks' || !state.chores || state.chores.closed) return false;
    if (typeof CastleLayout === 'undefined') return false;
    const d = CastleLayout.doorById(a.doorId);
    const p = playerById(a.playerId);
    if (!d || !p || !p.alive) return false;
    const shut = !!a.shut;
    const doors = state.doors || (state.doors = {});
    if (!!doors[d.id] === shut) return false;
    if (eyes && eyes.nearDoor && !eyes.nearDoor(p.id, d.id)) return false;
    if (shut && eyes && eyes.inDoorway && eyes.inDoorway(d.id)) return false;
    const now = Date.now();
    if (now - (secret.doorAt.get(d.id) || 0) < DOOR_GAP) return false;
    secret.doorAt.set(d.id, now);
    // who saw it, before the door takes them out of sight
    let w = null;
    if (eyes && eyes.witnesses) { try { w = eyes.witnesses(p.id, p.id); } catch (e) { w = null; } }
    if (shut) doors[d.id] = 1; else delete doors[d.id];
    for (const id of (w && w.ids) || []) {
      if (id === p.id || !(playerById(id) || {}).alive) continue;
      note(id, { kind: 'door', room: d.rooms[0], who: p.id, shut });
    }
    if (w && w.ids && w.ids.length) emit('private');
    // which door, not who: that is only for the people who saw it
    emit('door', { doorId: d.id, shut });
    return true;
  }

  const within = (a, b, metres) => {
    if (!eyes || !eyes.reach) return true;
    const d = eyes.reach(a, b);
    return d === null || d === undefined || d <= metres;
  };

  // the table in the great hall where she leaves her tea
  function nearTea(id) {
    const at = eyes && eyes.at ? eyes.at(id) : null;
    const tea = typeof Chores !== 'undefined' && Chores.TEA;
    return !at || !tea || Math.hypot(at.x - tea.x, at.z - tea.z) <= Chores.REACH + 1.2;
  }

  function myJob(p, jobId) {
    const list = secret.lists.get(p.id) || [];
    return list.find(t => t.id === jobId) || null;
  }

  function pay(p) {
    const c = state.chores;
    if (!p.alive) {
      // a ghost's job: counted for them alone, never the pot or the shield
      (c.ghost || (c.ghost = {}))[p.id] = (c.ghost[p.id] || 0) + 1;
      const list = secret.lists.get(p.id) || [];
      if (typeof Chores !== 'undefined' && list.length && list.every(j => j.done)) {
        const r = rngFor(SALT.chores ^ (state.day * 0x9e37) ^ (p.seat * 0x2f1) ^ (list.length * 0x71), state.seed);
        list.push(...Chores.more(r, p, list, { wings: secret.dayPlan ? secret.dayPlan.wings : null })
          .filter(j => j.kind !== 'letter').map(j => Object.assign(j, { ghost: true })));
      }
      emit('private');
      return;
    }
    c.done[p.id] = (c.done[p.id] || 0) + 1;
    // when they got to this count: the first there keeps a tied shield
    (c.reached || (c.reached = {}))[p.id] = Date.now() - c.startedAt;
    state.pot += typeof Chores !== 'undefined' ? Chores.VALUE : 500;
    // a finished list is dealt more, so there is always somewhere to be
    const list = secret.lists.get(p.id) || [];
    if (typeof Chores !== 'undefined' && list.length && list.every(j => j.done)) {
      const r = rngFor(SALT.chores ^ (state.day * 0x9e37) ^ (p.seat * 0x2f1) ^ (list.length * 0x71), state.seed);
      list.push(...Chores.more(r, p, list, { wings: secret.dayPlan ? secret.dayPlan.wings : null }));
    }
    emit('chore', { playerId: p.id, pot: state.pot });
    emit('private');
  }

  /* A station job, reported by the person who did it. Nothing here can
     watch a puzzle being solved, and nothing needs to: it is a few
     hundred pounds and it was always on their own list. */
  function doChore(a) {
    if (state.phase !== 'tasks' || !state.chores || state.chores.closed) return false;
    const p = playerById(a.playerId);
    if (!p || (!p.alive && p.bot)) return false;
    const t = myJob(p, a.jobId);
    if (!t || t.done) return false;
    // an errand: picked up first, then put down somewhere else
    if (t.kind === 'carry') {
      if (!t.step) { t.step = 1; emit('private'); return false; }
      t.done = true;
      pay(p);
      return !!p.alive;
    }
    if (t.kind !== 'station') return false;
    t.done = true;
    pay(p);
    // a ghost's job moves nothing anybody else can see
    return !!p.alive;
  }

  /* A letter, handed over. It has to be the right person and they have
     to be standing next to you. */
  function doHandover(a) {
    if (state.phase !== 'tasks' || !state.chores || state.chores.closed) return false;
    const p = playerById(a.playerId);
    const t = playerById(a.targetId);
    if (!p || !p.alive || !t || !t.alive || t.id === p.id) return false;
    const job = (secret.lists.get(p.id) || []).find(j => j.kind === 'letter' && !j.done && j.target === t.id);
    if (!job || !within(p.id, t.id, (typeof Chores !== 'undefined' ? Chores.REACH : 2) + 1)) return false;
    job.done = true;
    witnessed(p.id, t.id);
    pay(p);
    return true;
  }

  /* ---------------- Claudia, as a target ----------------
     Only in a game where the host has found the switch. She can be
     written on a slate, put in the fire, and given the poison, each once
     a game, and she always comes back: nothing here can change who wins,
     only make a round start again. */
  const CLAUDIA = 'claudia';
  const canGag = (kind) => !!state && state.mischief && !state.gags[kind];
  // an AI goes along with the room: it is the people whose slates have to agree
  const isPerson = (p) => !p.bot && !(rehearsal && /^bot\d+$/.test(p.id));

  function beginGag(kind, info) {
    const f = state.finale;
    state.gags[kind] = true;
    f.stage = 'claudia';
    f.gag = Object.assign({ kind, seed: rngFor(SALT.tie ^ 0xc1a, state.seed).int(0, 9999) }, info);
    GameState.logEvent('gag', kind === 'fire' ? 'Claudia went in the fire' : 'The table banished Claudia', {});
  }

  // she is back, and it never happened: the same question, asked again
  function doClaudiaBack() {
    const f = state.finale;
    if ((state.phase !== 'finale' && state.phase !== 'table') || !f || f.stage !== 'claudia') return false;
    f.votes = {}; f.decisionQueue = []; f.decisionsShown = [];
    f.names = {}; f.nameQueue = []; f.namesShown = [];
    f.wasted = null;
    f.again = (f.again | 0) + 1;
    secret.sealed = {};
    secret.overrule = null;
    f.stage = f.kind === 'fire' ? 'decide' : 'name';
    return true;
  }

  /* The murder. Only the carrier, only once, only on a Faithful, only
     standing next to them. It answers "nothing moved": a snapshot going
     out the instant it lands is a tell on the wire, so the only thing
     that leaves is private. */
  function doPoison(a) {
    if (state.phase !== 'tasks' || !state.chores || state.chores.closed || secret.poison) return false;
    const p = playerById(a.playerId);
    const t = playerById(a.targetId);
    if (!p || !p.alive || !isTraitor(p) || p.id !== secret.carrier) return false;
    // into her tea: nobody dies of it, and the day's poison is gone
    if (a.targetId === CLAUDIA) {
      if (!canGag('poison') || !nearTea(p.id)) return false;
      secret.poison = { by: p.id, target: CLAUDIA, at: clock() };
      GameState.logEvent('poison', 'The poison found somebody', {});
      emit('private');
      return false;
    }
    if (!t || !t.alive || isTraitor(t)) return false;
    if (!within(p.id, t.id, (typeof Chores !== 'undefined' ? Chores.REACH : 2) + 1)) return false;
    secret.poison = { by: p.id, target: t.id, at: clock() };
    witnessed(p.id, t.id);
    GameState.logEvent('poison', 'The poison found somebody', {});
    emit('private');
    return false;
  }

  /* Who holds the shield if the bell went now: the most jobs done, and
     of those, whoever got there first. Nobody, if nobody has done one. */
  function shieldLeader() {
    const c = state && state.chores;
    if (!c || !c.done) return null;
    const reached = c.reached || {};
    let best = null;
    for (const p of alive()) {
      const n = c.done[p.id] || 0;
      if (n < 1) continue;
      const at = reached[p.id] === undefined ? Infinity : reached[p.id];
      if (!best || n > best.n || (n === best.n && (at < best.at || (at === best.at && p.seat < best.p.seat)))) {
        best = { p, n, at };
      }
    }
    return best ? { id: best.p.id, name: best.p.name, n: best.n } : null;
  }

  function endTasks() {
    clearTaskTimer();
    const c = state.chores;
    c.closed = true;
    c.endsAt = Date.now();
    state.doors = {};
    // a no-shield day has nobody to save, however hard they worked
    const sh = isTwist('noShield') ? null : shieldLeader();
    state.shield = sh ? Object.assign({ day: state.day }, sh) : null;
    secret.victim = secret.poison ? secret.poison.target : null;
    // it was in Claudia's tea: tomorrow it is her chair that is empty, for a while
    if (secret.victim === CLAUDIA) { secret.victim = null; secret.tea = true; }
    // the shield holds for tonight: the poison is in them, and it does not take
    if (sh && secret.victim === sh.id) {
      secret.victim = null;
      secret.shieldHeld = sh.id;
      GameState.logEvent('shield', `The shield saved ${sh.name}`, { id: sh.id });
    }
    if (!secret.poison && secret.carrier && (playerById(secret.carrier) || {}).alive) {
      secret.owed = secret.carrier;
    }
    GameState.logEvent('tasks', `The day paid the pot ${U.money(state.pot)}`, {});
    return afterTasks();
  }

  function afterTasks() {
    if (partOn('night')) return beginNight();
    return afterBreakfast();
  }

  function afterBreakfast() {
    if (allFound()) { endGame('all-found'); return true; }
    if (boatsTonight()) return beginBoats();
    return toTable();
  }

  function toTable() {
    if (partOn('table')) return beginTable();
    return afterTable();
  }

  /* ---------------- the Last Boat ----------------
     Once, on the second evening of a game that started with eight or
     more, the people still in it settle one departure among themselves
     (boats.js has the rules). It comes between breakfast and the round
     table, so the table that night argues about who left whom. */
  function boatsTonight() {
    if (typeof Boats === 'undefined' || !state.lastBoat || !partOn('boats') || state.boats) return false;
    // a rehearsal without the castle in it is there to look at this
    const now = state.day === 1 || (rehearsal && !partOn('tasks'));
    return now && state.players.length >= Boats.MIN_START && alive().length >= Boats.MIN_LEFT;
  }

  function beginBoats() {
    const done = (state.chores && state.chores.done) || {};
    const jobs = Object.keys(done).reduce((n, id) => n + done[id], 0);
    state.boats = Boats.create({ day: state.day, ids: alive().map(p => p.id), pot: state.pot,
      dayTotal: jobs * (typeof Chores !== 'undefined' ? Chores.VALUE : 500) });
    setPhase('boats', true);
    return true;
  }

  // one thing happened on the shore: everybody sees it
  function boatMoved(e) {
    if (!e) return false;
    emit('boat', e);
    return true;
  }

  function doBoat(a) {
    const b = state.boats, p = playerById(a.playerId), now = Date.now();
    if (state.phase !== 'boats' || !b || !p || !p.alive) return false;
    if (Boats.live(b) && now >= b.endsAt) return boatsTick();
    if (a.type === 'boatAsk') {
      const t = playerById(a.targetId);
      return !!t && t.alive && boatMoved(Boats.ask(b, p.id, t.id, now));
    }
    if (a.type === 'boatOut') return boatMoved(Boats.out(b, p.id, now));
    if (a.type === 'boatGrab') return boatMoved(Boats.grab(b, p.id));
    if (a.type === 'boatStay') {
      const e = Boats.stay(b, p.id, now);
      if (e) armBoats();
      return boatMoved(e);
    }
    return false;
  }

  /* The host's scene says when: the clock starts once Claudia has said
     the rules and everybody is on the shore, the crossing once everybody
     left behind has been heard. */
  function doBoatsOpen() {
    if (state.phase !== 'boats' || !boatMoved(Boats.open(state.boats, Date.now()))) return false;
    armBoats();
    return true;
  }

  function boatsTick() {
    const b = state && state.boats;
    if (!b || state.phase !== 'boats') return false;
    const now = Date.now();
    let moved = boatMoved(Boats.call(b, now));
    const r = rngFor(SALT.boats, state.seed);
    if (boatMoved(Boats.settle(b, alive().map(p => p.id), now, r))) moved = true;
    if (boatMoved(Boats.landed(b, now))) moved = true;
    if (moved) armBoats();
    return moved;
  }

  let boatTimer = null;
  function armBoats() {
    clearBoatTimer();
    const at = state && state.boats && state.phase === 'boats' ? Boats.next(state.boats) : 0;
    if (!at) return;
    boatTimer = setTimeout(() => {
      boatTimer = null;
      if (!state || state.phase !== 'boats') return;
      if (boatsTick()) emit('change', state);
      else armBoats();             // a timer may come back a millisecond early
    }, Math.max(5, at - Date.now() + 10));
    if (boatTimer && typeof boatTimer.unref === 'function') boatTimer.unref();
  }
  function clearBoatTimer() { if (boatTimer) { clearTimeout(boatTimer); boatTimer = null; } }

  /* One of the people left on the shore says what they were, and they
     are out. Somebody who chose it goes with the money, which was the
     pot's until now. */
  function doBoatsReveal() {
    const b = state.boats;
    if (state.phase !== 'boats' || !b || b.stage !== 'gone') return false;
    const p = b.ashore.map(playerById).find(q => q && q.alive);
    if (!p) return false;
    const real = roleOfSeat(p.seat);
    const veiled = (state.hideRoles || isTwist('veiled')) && !allFoundWithout(p);
    if (veiled) secret.veiled[p.id] = real;
    const role = veiled ? 'veiled' : real;
    const took = b.stayed.indexOf(p.id) >= 0 ? Math.min(b.money, state.pot) : 0;
    state.pot -= took;
    if (took) p.took = took;
    p.alive = false;
    p.out = 'ashore';
    b.told.push(p.id);
    if (secret.carrier === p.id) secret.carrier = null;
    if (secret.owed === p.id) secret.owed = null;
    state.banished.push(Object.assign({ id: p.id, name: p.name, day: state.day, role, ashore: true }, took ? { took } : {}));
    GameState.logEvent('ashore', took ? `${p.name} took ${U.money(took)} and stayed` : `${p.name} was left on the shore`, { id: p.id, role });
    emit('boat', { kind: 'ashore', playerId: p.id, name: p.name, role, took, last: b.ashore.every(id => !(playerById(id) || {}).alive) });
    emit('private');
    return true;
  }

  function doBoatsCross() {
    const b = state.boats;
    if (state.phase !== 'boats' || !b || b.stage !== 'gone') return false;
    if (b.ashore.some(id => (playerById(id) || {}).alive)) return false;
    if (allFound()) { endGame('all-found'); return true; }
    if (alive().length < 2) { endGame('final-two'); return true; }
    if (!boatMoved(Boats.cross(b, Date.now()))) return false;
    armBoats();
    return true;
  }

  function afterTable() {
    if (allFound()) { endGame('all-found'); return true; }
    const next = state.day + 1;
    if (!bigNight() || alive().length <= FINALE_AT || next >= MAX_DAYS) return beginFinale();
    return beginDay(next);
  }

  /* How close the fire is, 0..1, from how many are left: the house is lit
     lower and the band leans harder as it rises. Public, like the count. */
  function stakes() {
    if (!state) return 0;
    const left = alive().length - FINALE_AT - 1;
    return Math.max(0, Math.min(1, 1 - left / 4));
  }

  /* Whether this round table is the last: the next thing is the fire, not
     another day's work. The same test `afterTable` makes. */
  function finaleNext() {
    if (!state) return false;
    return allFound() || !bigNight() || alive().length <= FINALE_AT
      || state.day + 1 >= MAX_DAYS;
  }

  function beginFinale() {
    if (!partOn('finale')) { endGame('ended-by-vote'); return true; }
    state.finale = newBallot('fire');
    setPhase('finale', true);
    return true;
  }

  /* ---------------- the night ----------------
     Everybody goes to their room and the door is locked. The poison is
     already in somebody; the night is when it takes. The Traitors meet
     in the turret, and there are only two things left to decide there:
     which of them carries it tomorrow, if there are two, and — only when
     one of them has been banished, another survives, and there are
     Faithfuls enough to spare one — whether to offer somebody a seat.

     A seat offered is a seat that may be refused, and refusing it costs
     nothing: the poison is the only way anybody dies in this house.

     Nothing of the choice is in `state`. The night's public face is
     that it is happening and, later, that it is over. */

  const eligibleRecruit = p => p && p.alive && !isTraitor(p) && p.id !== secret.victim;

  function canRecruit() {
    const t = traitorsAlive().length;
    const f = alive().length - t - (secret.victim ? 1 : 0);
    const lost = state.banished.some(b => b.role === 'traitor');
    /* Too few Faithfuls and nobody gets a seat at the turret: after the
       seat, and not counting tonight's victim, the Faithfuls must still
       outnumber the Traitors. (The loss was at a table that sat after a
       breakfast, so a murder more is already gone from these numbers.) */
    return lost && t >= 1 && t < secret.traitors.size + 1 && (f - 1) >= (t + 1) + 1;
  }

  const nightSeconds = (recruit) => NIGHT_SECONDS + (recruit ? RECRUIT_NIGHT_EXTRA : 0);

  function beginNight() {
    // a carrier who left the castle today hands it on before the turret meets
    if (secret.carrier && !(playerById(secret.carrier) || {}).alive) secret.carrier = null;
    chooseCarrier(state.day + 1);
    secret.picks = {};
    secret.offer = null;
    secret.recruited = null;
    secret.resolvedAt = 0;
    const tr = traitorsAlive();
    const choose = tr.length > 1;
    const recruit = canRecruit();
    /* The night is the same length every time, so how long the house
       sleeps says nothing about whether anybody had anything to decide.
       A night when a seat may be offered runs longer — but whether one
       may is already public (`state.night.canRecruit`, from who has been
       banished and how many are left), so the extra time tells nobody
       whether a seat was offered, or to whom. */
    const t0 = Date.now();
    nightHeld = false;
    state.night = { day: state.day, done: false, startedAt: t0,
                    endsAt: t0 + nightSeconds(recruit) * 1000,
                    canRecruit: recruit, choose };
    secret.pickBy = t0 + (PICK_SECONDS + (recruit ? RECRUIT_PICK_EXTRA : 0)) * 1000;
    if (secret.victim && (playerById(secret.victim) || {}).alive) secret.fate[secret.victim] = 'murdered';
    else secret.victim = null;
    setPhase('night', true);
    if (!choose && !recruit) secret.resolvedAt = Date.now();
    armNight();
    emit('private');
    return true;
  }

  /* One Traitor's say in the turret: who carries tomorrow (`carrier`),
     a seat to offer (`recruit`), or nothing more to do (`none`). The
     night is decided when they all agree; the clock decides when they
     do not. */
  function doTurretPick(a) {
    if (state.phase !== 'night' || !state.night || state.night.done) return false;
    if (secret.offer || secret.resolvedAt || Date.now() >= secret.pickBy) return false;
    const p = playerById(a.playerId);
    if (!p || !p.alive || !isTraitor(p)) return false;
    const kind = a.kind === 'recruit' ? 'recruit' : a.kind === 'carrier' ? 'carrier' : 'none';
    const t = a.targetId ? playerById(a.targetId) : null;
    if (kind === 'recruit' && (!state.night.canRecruit || !eligibleRecruit(t))) return false;
    if (kind === 'carrier' && (!t || !t.alive || !isTraitor(t))) return false;
    const pick = { kind, targetId: t ? t.id : null };
    const before = secret.picks[p.id];
    if (before && before.kind === pick.kind && before.targetId === pick.targetId) return false;
    secret.picks[p.id] = pick;
    emit('private');
    const picks = traitorsAlive().map(q => secret.picks[q.id]);
    if (picks.every(x => x && x.kind === pick.kind && x.targetId === pick.targetId)) lockNight(pick);
    return nightIsPublic();
  }

  /* A pick moves nothing anybody else may see, so it sends no snapshot:
     a packet leaving the host the instant a Traitor chooses is a tell.
     Only the night's end is public, and that is the one thing that is
     allowed to go out from here. */
  const nightIsPublic = () => state.phase !== 'night' || !!(state.night && state.night.done);

  function lockNight(pick) {
    if (pick.kind === 'carrier') secret.carrier = pick.targetId;
    if (pick.kind === 'recruit') {
      // an offer is never allowed to run past the end of the night
      const by = Math.max(state.night.startedAt, Date.now()) + RECRUIT_SECONDS * 1000;
      secret.offer = { targetId: pick.targetId, endsAt: by, answer: null };
      armNight();
      emit('private');
      return;
    }
    resolveNight();
  }

  function doRecruitAnswer(a) {
    if (state.phase !== 'night' || !secret.offer || secret.offer.answer !== null) return false;
    if (a.playerId !== secret.offer.targetId) return false;
    settleOffer(a.accept === true);
    return nightIsPublic();
  }

  /* A seat, offered. Taking it makes you a Traitor from this moment;
     refusing it leaves you exactly as you were. */
  function settleOffer(accept) {
    const t = playerById(secret.offer.targetId);
    // A delayed timer must never let a packet arriving after zero turn someone.
    secret.offer.expired = Date.now() >= secret.offer.endsAt;
    if (secret.offer.expired) accept = false;
    secret.offer.answer = accept;
    if (accept && t && t.alive) {
      secret.traitors.add(t.seat);
      secret.recruited = t.id;
    }
    resolveNight();
  }

  function resolveNight() {
    secret.resolvedAt = Date.now();
    emit('private');
    armNight();
    nightTick();
  }

  /* The clock decides. With three or more of them, what most of them
     pointed at is what happens: one Traitor who dithers does not cost
     the others their choice. Otherwise the carrier with the most votes
     has it, the seed settles a tie, and an offer that was not agreed on
     is never made. */
  function forceNight() {
    const r = rngFor(SALT.night ^ (state.day * 0x51), state.seed);
    const up = traitorsAlive();
    const said = up.map(q => secret.picks[q.id]).filter(Boolean);
    const votes = (x) => said.filter(y => y.kind === x.kind && y.targetId === x.targetId).length;
    const agreed = said.find(x => x.kind === 'recruit' && votes(x) * 2 > up.length && eligibleRecruit(playerById(x.targetId)));
    if (agreed && state.night.canRecruit) { lockNight(agreed); return; }
    const named = said.filter(x => x.kind === 'carrier' && (playerById(x.targetId) || {}).alive);
    const most = Math.max(0, ...named.map(votes));
    const picks = named.filter(x => votes(x) === most);
    if (picks.length) secret.carrier = picks[r.int(0, picks.length - 1)].targetId;
    resolveNight();
  }

  function nightTick() {
    if (!state || state.phase !== 'night' || !state.night) return false;
    const now = Date.now();
    if (!secret.resolvedAt) {
      if (secret.offer && secret.offer.answer === null) {
        if (now >= secret.offer.endsAt) settleOffer(false);
        return false;
      }
      if (now >= secret.pickBy) forceNight();
      return false;
    }
    /* Decided is not the same as over. The night always runs its full
       length, so the moment the Traitors agreed is never on the wire. */
    if (now >= state.night.endsAt) {
      clearNightTimer();
      state.night.done = true;
      emit('night', { done: true });
      toBreakfast();
      return true;
    }
    return false;
  }

  function armNight() {
    clearNightTimer();
    if (!state || state.phase !== 'night' || !state.night) return;
    const now = Date.now();
    let at = secret.pickBy;
    if (secret.offer && secret.offer.answer === null) at = secret.offer.endsAt;
    if (secret.resolvedAt) at = Math.max(now, state.night.endsAt);
    nightTimer = setTimeout(() => {
      nightTimer = null;
      if (state && state.phase === 'night' && nightTick()) emit('change', state);
      else if (state && state.phase === 'night') armNight();
    }, Math.max(50, at - now + 20));
    // node test runs should not be held open by a night nobody finishes
    if (nightTimer && typeof nightTimer.unref === 'function') nightTimer.unref();
  }

  function clearNightTimer() {
    if (nightTimer) { clearTimeout(nightTimer); nightTimer = null; }
  }

  /* ---------------- breakfast ----------------
     The survivors are driven back to the castle in small groups — the
     cars — and come in one at a time: a knock, the door, the walk to
     their chair. Nobody is told who is missing until the last of them
     is through the door. The cars are dealt from the seed on the host
     and each person released on their own, so the victim's absence is
     not in anybody's state until it is announced. */

  function toBreakfast() {
    const r = rngFor(SALT.breakfast ^ (state.day * 0x3b), state.seed);
    const coming = alive().filter(p => p.id !== secret.victim).map(p => p.id);
    for (let i = coming.length - 1; i > 0; i--) {
      const k = r.int(0, i);
      [coming[i], coming[k]] = [coming[k], coming[i]];
    }
    const groups = [];
    // later mornings come down in bigger groups: the walk-in is known by now
    const most = state.day >= 2 ? 3 : 2;
    // a big house comes down in pairs, or breakfast would be a procession
    const pairs = coming.length > 7;
    while (coming.length) groups.push(coming.splice(0, Math.min(coming.length, pairs ? r.int(2, 3) : r.int(1, most))));
    secret.queue = groups;
    /* How the morning is staged: the walk-in, or Claudia calling them
       down by name. Never the roll call two mornings running, and never
       the first: the walk-in is how the show teaches it. Public. */
    const prev = state.lastBreakfastStyle || 'walk';
    const style = state.day === 0 || prev === 'rollcall' ? 'walk' : (r() < 0.55 ? 'rollcall' : 'walk');
    state.lastBreakfastStyle = style;
    state.breakfast = { day: state.day, arrived: [], groups: 0, cars: 0, revealed: false, style, pairs,
                        victim: null, name: null, shielded: null, shieldName: null };
    if (secret.tea) { secret.tea = false; state.gags.poison = true; state.breakfast.claudia = true;
      state.breakfast.style = state.lastBreakfastStyle = 'walk'; }
    setPhase('breakfast', true);
    return true;
  }

  function doBreakfastNext() {
    const b = state.breakfast;
    if (state.phase !== 'breakfast' || !b || b.revealed) return false;
    while (secret.queue.length && !secret.queue[0].length) secret.queue.shift();
    if (secret.queue.length) {
      const car = secret.queue[0];
      const carFirst = !b.inCar;
      if (carFirst) { b.cars = (b.cars | 0) + 1; b.inCar = true; }
      // two together at a big table — but the very last one always walks in alone
      const two = b.pairs && car.length > 1 && !(secret.queue.length === 1 && car.length === 2);
      const ids = car.splice(0, two ? 2 : 1);
      const carDone = !car.length;
      if (carDone) { secret.queue.shift(); b.inCar = false; }
      b.arrived.push(...ids);
      b.groups++;
      emit('arrive', { ids, car: b.cars, carFirst, carDone, last: !secret.queue.length });
      return true;
    }
    b.revealed = true;
    const saved = secret.shieldHeld ? playerById(secret.shieldHeld) : null;
    if (saved && saved.alive) { b.shielded = saved.id; b.shieldName = saved.name; }
    secret.shieldHeld = null;
    const v = secret.victim ? playerById(secret.victim) : null;
    if (v && v.alive) {
      v.alive = false;
      v.out = 'murdered';
      b.victim = v.id;
      b.name = v.name;
      state.murdered.push({ id: v.id, name: v.name, day: state.day });
      GameState.logEvent('murder', `${v.name} was murdered`, { id: v.id });
    }
    secret.victim = null;
    secret.fate = {};
    if (secret.carrier && !(playerById(secret.carrier) || {}).alive) secret.carrier = null;
    emit('murder', { playerId: b.victim, name: b.name, day: state.day,
                     shielded: b.shielded || null, shieldName: b.shieldName || null });
    emit('private');
    return true;
  }

  function beginTable() {
    secret.overrule = null;
    state.finale = newBallot('table');
    setPhase('table', true);
    return true;
  }

  /* A seat that empties mid-night, because a browser left. They are out
     of the game as surely as if they had been banished, and the night
     goes on round them — unless it was the last Traitor, in which case
     there is nothing left to find. */
  function doLeave(a) {
    const p = playerById(a.playerId);
    if (!p || !p.alive) return false;
    p.alive = false;
    p.out = 'left';
    const f = state.finale;
    if (f) {
      delete f.names[p.id];
      delete f.votes[p.id];
      f.nameQueue = f.nameQueue.filter(id => id !== p.id);
      f.decisionQueue = f.decisionQueue.filter(id => id !== p.id);
      if (f.pending === p.id && f.stage === 'reveal') f.pending = null;
    }
    if (secret.victim === p.id) secret.victim = null;
    if (secret.poison && secret.poison.target === p.id) secret.poison = null;
    if (secret.carrier === p.id) { secret.carrier = null; chooseCarrier(state.day); }
    if (secret.owed === p.id) secret.owed = null;
    if (secret.overrule && (secret.overrule.by === p.id || secret.overrule.targetId === p.id)) {
      secret.overrule = null;
      if (f && f.overrule && !f.overrule.by) f.overrule = null;
    }
    if (secret.wise === p.id && !(state.wise && state.wise.used)) secret.wise = null;
    delete secret.picks[p.id];
    if (state.phase === 'boats' && state.boats) Boats.gone(state.boats, p.id);
    if (state.phase === 'verdict') return true;
    if (allFound() || alive().length < 2) {
      endGame(allFound() ? 'all-found' : 'final-two');
      return true;
    }
    if (f && f.stage === 'name' && alive().every(q => f.names[q.id])) beginNameReveal();
    if (f && f.stage === 'decide' && alive().every(q => f.votes[q.id])) beginDecisionReveal();
    if (f && f.stage === 'reveal' && !f.pending) afterBanishment();
    return true;
  }

  /* ---------------- the floor ----------------
     Two shapes, and the difference is the whole character of the room.

     A *turn* floor goes round the seats: one microphone, thirty
     seconds, nobody interrupts. That is the fire, where names are
     about to be said and the loudest voice must not be the one that
     decides. A turn floor with a single name in it is the last words of
     somebody about to burn.

     An *open* floor is the round table: every microphone live at once
     for the length of the discussion, anybody may cut in at any moment,
     and it ends when the clock runs out, when Claudia calls it, or when
     everybody still in it has said they are finished.

     Either way the clock belongs to the authority. A discussion timed
     in a player's own browser ends when their tab is throttled or their
     machine sleeps, which is precisely the moment they would rather it
     did not. */

  function openTablePair(a) {
    const f = state.finale, floor = state.floor;
    if (state.phase !== 'table' || f.kind !== 'table' || f.stage !== 'name' || f.nameRound
        || !floor || !floor.all || floor.done || Date.now() >= floor.endsAt) return false;
    const p = playerById(a.playerId), t = playerById(a.targetId);
    return p && p.alive && t && t.alive && p !== t;
  }

  // Only a relation heard by the whole table. Never store the transcript.
  function doTableStance(a) {
    if (!openTablePair(a) || !['accuse', 'defend'].includes(a.kind)) return false;
    const list = state.finale.stances;
    const existing = list.find(x => x.playerId === a.playerId && x.targetId === a.targetId);
    if (existing && existing.kind === a.kind) return false;
    if (existing) existing.kind = a.kind;
    else list.push({ playerId: a.playerId, targetId: a.targetId, kind: a.kind });
    return true;
  }

  function doOpenFloor(a) {
    if (state.floor && !state.floor.done && (state.floor.all || state.floor.playerId)) {
      return false;
    }
    const fallback = a.all ? tableSeconds(alive().length) : FLOOR_SECONDS;
    const seconds = Math.max(5, Math.min(600, a.seconds || fallback));

    if (a.all) {
      if (state.phase === 'table') Object.assign(state.finale, { stances: [] });
      const f = { all: true, queue: [], playerId: null, ready: [],
                  endsAt: Date.now() + seconds * 1000, seconds, done: false };
      state.floor = f;
      clearFloorTimer();
      emit('floor', { all: true, playerId: null, endsAt: f.endsAt,
                      seconds, ready: [], done: false });
      emit('change', state);
      floorTimer = setTimeout(() => {
        if (state && state.floor === f) closeFloor();
      }, seconds * 1000);
      return false;                     // the emits above have already gone
    }

    let order = alive().slice().sort((x, y) => x.seat - y.seat).map(p => p.id);
    if (Array.isArray(a.only)) order = order.filter(id => a.only.indexOf(id) >= 0);
    else if (a.only) order = order.filter(id => id === a.only);
    if (!order.length) return false;
    state.floor = { all: false, queue: order, playerId: null, ready: [],
                    endsAt: 0, seconds, done: false };
    advanceFloor();
    return false;                       // advanceFloor has already emitted
  }

  function advanceFloor() {
    clearFloorTimer();
    const f = state.floor;
    if (!f) return;
    let next = f.queue.shift();
    while (next && !(playerById(next) || {}).alive) next = f.queue.shift();
    if (!next) { closeFloor(); return; }
    f.playerId = next;
    f.endsAt = Date.now() + f.seconds * 1000;
    emit('floor', { playerId: next, endsAt: f.endsAt, seconds: f.seconds, done: false });
    emit('change', state);
    floorTimer = setTimeout(() => {
      if (state && state.floor && state.floor.playerId === next) advanceFloor();
    }, f.seconds * 1000);
  }

  /* The one way a floor of either shape ends. */
  function closeFloor() {
    clearFloorTimer();
    const f = state ? state.floor : null;
    if (!f || f.done) return;
    f.done = true; f.playerId = null; f.endsAt = 0;
    emit('floor', { playerId: null, all: !!f.all, done: true });
    emit('change', state);
  }

  function clearFloorTimer() {
    if (floorTimer) { clearTimeout(floorTimer); floorTimer = null; }
  }

  /* "I have said enough." On a turn floor that is sitting down early,
     and only the person standing up may do it — or the authority, which
     is how Claudia moves a turn on. On an open floor nobody is holding
     anything, so it is a vote to move on, and the table only moves when
     everybody still sitting at it has cast one. The authority may close
     an open floor outright: that is Claudia calling time. */
  function doYieldFloor(a) {
    const f = state.floor;
    if (!f || f.done) return false;

    if (f.all) {
      if (a.authority && a.close) { closeFloor(); return false; }
      const p = a.playerId ? playerById(a.playerId) : localPlayer();
      if (!p || !p.alive) return false;
      if (f.ready.indexOf(p.id) < 0) {
        f.ready.push(p.id);
        emit('floor', { all: true, playerId: null, endsAt: f.endsAt,
                        seconds: f.seconds, ready: f.ready.slice(), done: false });
        emit('change', state);
      }
      if (present().every(x => f.ready.indexOf(x.id) >= 0)) closeFloor();
      return false;
    }

    if (!f.playerId) return false;
    if (a.playerId && a.playerId !== f.playerId && !(a.authority && a.close)) return false;
    advanceFloor();
    return false;
  }

  /* `force` exists for the phases that follow themselves — one day's
     tasks to the next — where a change of phase still has to clear
     the floor, the barriers and the scene handshake. */
  function setPhase(next, force) {
    const prev = state.phase;
    if (prev === next && !force) return;
    state.phase = next;
    state.beat = 0;
    clearFloorTimer();
    if (next !== 'night') clearNightTimer();
    if (next !== 'tasks') clearTaskTimer();
    if (next !== 'boats') clearBoatTimer();
    state.floor = null;
    state.scene = { phase: next, ready: [], started: false };
    state.syncReady = {};
    state.syncPassed = [];
    state.exposure = null;
    syncGameState();
    emit('phase', next, prev);
  }

  /* There is a film on the way into the night (vista.js), and it is
     longer than a night. The clock is put back out of its reach until
     the room begins and `startClocks` sets it right. If the room never
     does begin the night still ends, that much later. */
  let nightHeld = false;
  function holdNight(ms) {
    if (mode !== 'host' || !state || state.phase !== 'night' || !state.night || state.night.done || nightHeld
        || (state.scene && state.scene.started)) return false;
    nightHeld = true;
    state.night.startedAt += ms;
    state.night.endsAt += ms;
    secret.pickBy += ms;
    if (secret.offer && secret.offer.answer === null) secret.offer.endsAt += ms;
    armNight();
    emit('change', state);
    return true;
  }

  /* The clocks of a room start when the room has begun everywhere —
     the day's and the night's alike. */
  function startClocks() {
    /* The day's clock starts when the last browser has the castle
       built, not when the host asked for it: loading is not time
       anybody got to spend. */
    if (state.phase === 'tasks' && state.chores && !state.chores.closed) {
      const now = Date.now();
      state.chores.startedAt = now;
      state.chores.endsAt = now + state.chores.seconds * 1000;
      armTasks();
    }
    /* The night's clock too, and for the same reason: the walk up to
       bed or the turret is staged, and it must not eat the Traitors' window.
       Everything moves by the same amount, so the night is still
       exactly as long as every other night. */
    if (state.phase === 'night' && state.night && !state.night.done) {
      // a night held for the film (see `holdNight`) may have to come back a little
      const late = Date.now() - state.night.startedAt, shift = nightHeld ? late : Math.max(0, late);
      nightHeld = false;
      state.night.startedAt += shift;
      state.night.endsAt += shift;
      secret.pickBy += shift;
      if (secret.offer && secret.offer.answer === null) secret.offer.endsAt += shift;
      armNight();
    }
  }

  /* A game with nobody else's browser in it (a rehearsal, a bot night)
     has no ready gate: the room says it has begun, and its clocks start
     then, so a staged walk into it is never time taken off anybody. */
  function beganAlone(phase) {
    if (mode !== 'host' || !state || state.phase !== phase) return false;
    const sc = state.scene || (state.scene = { phase, ready: [], started: false });
    if (sc.started || sc.phase !== phase) return false;
    sc.started = true;
    startClocks();
    emit('change', state);
    return true;
  }

  /* A scene begins only after every browser in the room has built it.
     Without this, the fastest GPU can be a line of dialogue ahead before
     the slowest one has even installed its event listeners. The dead
     still watch, but nobody waits for them. */
  function doSceneReady(a) {
    const sc = state.scene || (state.scene = { phase: state.phase, ready: [], started: false });
    if (sc.phase !== state.phase || (a.phase && a.phase !== state.phase)) return false;
    if (sc.started) { emit('scene', { phase: state.phase }); return false; }
    const p = a.playerId ? playerById(a.playerId) : localPlayer();
    if (!p || sc.ready.indexOf(p.id) >= 0) return false;
    sc.ready.push(p.id);
    if (!sc.started && present().every(q => sc.ready.indexOf(q.id) >= 0)) {
      sc.started = true;
      startClocks();
      emit('scene', { phase: state.phase });
    }
    return true;
  }

  /* Explicit barriers cover the places where private material gives
     clients different-length beat lists (the role/task cards) before
     they return to shared dialogue. */
  function doSyncReady(a) {
    const key = String(a.key || '').slice(0, 80);
    if (!key) return false;
    if (state.syncPassed.indexOf(key) >= 0) { emit('sync', { key }); return false; }
    const p = a.playerId ? playerById(a.playerId) : localPlayer();
    if (!p) return false;
    const ready = state.syncReady[key] || (state.syncReady[key] = []);
    if (ready.indexOf(p.id) >= 0) return false;
    ready.push(p.id);
    if (present().every(q => ready.indexOf(q.id) >= 0)) {
      state.syncPassed.push(key);
      delete state.syncReady[key];
      emit('sync', { key });
    }
    return true;
  }

  /* Claudia interjecting: the host decided she says something now —
     to draw out the quiet one, or because an AI Claudia spoke — and
     every client has to put the same words on the screen. It moves
     nothing in the state; it is an event and only an event. */
  function doCue(a) {
    const set = a.set ? String(a.set).slice(0, 40) : null;
    const text = a.text ? String(a.text).slice(0, 600) : null;
    if (!set && !text) return;
    const vars = {};
    for (const k of Object.keys(a.vars || {}).slice(0, 8)) vars[k] = String(a.vars[k]).slice(0, 80);
    const near = Array.isArray(a.near) ? a.near.slice(0, SEATS).map(x => String(x).slice(0, 40)) : undefined;
    emit('cue', { set, text, vars, voice: !!a.voice, quiet: !!a.quiet, id: String(a.id || '').slice(0, 40), near });
  }

  function doBeat(a) {
    const n = Math.max(0, a.n | 0);
    if (n === state.beat) return false;
    state.beat = n;
    emit('beat', n);
    return true;
  }

  /* The scenes that are pure theatre end by asking for the next phase.
     Only the authority's ask counts; a guest's is never forwarded. */
  function doAdvance() {
    if (state.phase === 'hill') return beginDay(0);
    if (state.phase === 'breakfast') {
      if (!state.breakfast || !state.breakfast.revealed) return false;
      return afterBreakfast();
    }
    if (state.phase === 'boats') {
      if (!state.boats || state.boats.stage !== 'done') return false;
      return toTable();
    }
    if (state.phase === 'table') {
      if (state.finale.stage !== 'done') return false;
      return afterTable();
    }
    return false;
  }

  /* ---------------- exposure ----------------
     The carrier who never used the poison. Claudia stops the room
     before anybody sits down at the round table, says it, and they are
     gone: no vote, no last words, a Traitor's flare. Every Traitor knew
     the rule; it was on the card they were handed on the first day.

     The reveal is an event, like every other role that ever escapes
     this file. It always answers, even when the answer is "nobody": a
     guest that asked and heard nothing back cannot tell a clean day
     from a message in flight. */

  function doExpose() {
    if (mode !== 'host') return false;
    if (state.phase !== 'table') return false;
    if (state.exposure && state.exposure.checked) { emit('expose', state.exposure); return false; }
    const p = secret.owed ? playerById(secret.owed) : null;
    secret.owed = null;
    if (!p || !p.alive) {
      state.exposure = { checked: true, playerId: null };
      emit('expose', { playerId: null });
      return true;
    }
    secret.exposedShown = p.id;
    p.alive = false;
    p.out = 'exposed';
    state.banished.push({ id: p.id, name: p.name, day: state.day, role: 'traitor', exposed: true });
    if (secret.carrier === p.id) secret.carrier = null;
    clearFloorTimer();
    state.floor = null;
    GameState.logEvent('expose', `${p.name} never used the poison`, { id: p.id });
    state.exposure = { checked: true, playerId: p.id, name: p.name };
    emit('expose', Object.assign({ role: 'traitor' }, state.exposure));
    emit('private');
    return true;
  }

  /* After the ceremony. If that was the last Traitor, the game is over;
     if not, there is no vote today — the table has had its banishment —
     and the castle goes back to work, or to the fire. */
  function doExposeDone() {
    if (mode !== 'host' || !secret.exposedShown) return false;
    secret.exposedShown = null;
    if (traitorsAlive().length === 0 && !countHidden()) { endGame('exposed'); return true; }
    if (alive().length < 2) { endGame('final-two'); return true; }
    if (state.phase === 'table' && state.finale) state.finale.stage = 'done';
    return true;
  }

  /* ---------------- the Fire of Truth ----------------
     At the fire the first question is whether to stop at all. Everybody
     answers End or Banish Again; the answers are collected whole, then
     burned one at a time. Ending needs every living voice — one Banish
     is enough to send the circle round again. */

  function doDecide(a) {
    const f = state.finale;
    if (state.phase !== 'finale' || f.stage !== 'decide') return false;
    const p = playerById(a.playerId);
    if (!p || !p.alive) return false;
    if (a.choice !== 'end' && a.choice !== 'banish' && !(a.choice === CLAUDIA && canGag('fire'))) return false;
    if (f.votes[p.id] === a.choice) return false;
    f.votes[p.id] = a.choice;
    emit('vote', { playerId: p.id, stage: 'decide', choice: a.choice });
    if (alive().every(q => f.votes[q.id])) beginDecisionReveal();
    return true;
  }

  function beginDecisionReveal() {
    const f = state.finale;
    // one pouch is enough to put her in it, and then nobody opens the others
    const threw = alive().filter(p => f.votes[p.id] === CLAUDIA);
    if (threw.length) return beginGag('fire', { by: threw[0].id, count: threw.length });
    const living = alive().slice().sort((a, b) => {
      const ac = f.votes[a.id] === 'end' ? 0 : 1;
      const bc = f.votes[b.id] === 'end' ? 0 : 1;
      return ac - bc || a.seat - b.seat;
    });
    f.stage = 'decisions';
    f.decisionQueue = living.map(p => p.id);
    f.decisionsShown = [];
  }

  function doDecisionPouch(a) {
    const f = state.finale;
    if (state.phase !== 'finale' || f.stage !== 'decisions' || !f.decisionQueue.length) return false;
    const playerId = f.decisionQueue[0];
    if (a.playerId && a.playerId !== playerId) return false;
    const p = playerById(playerId);
    if (!p || !p.alive) return false;
    const choice = f.votes[playerId];
    if (choice !== 'end' && choice !== 'banish') return false;
    f.decisionQueue.shift();
    f.decisionsShown.push({ playerId, choice });
    emit('decision', { playerId, choice, last: f.decisionQueue.length === 0 });
    if (!f.decisionQueue.length) resolveDecide();
    return true;
  }

  function resolveDecide() {
    const f = state.finale;
    const living = alive();
    let end = 0, banish = 0;
    for (const p of living) (f.votes[p.id] === 'end' ? end++ : banish++);
    const result = end === living.length ? 'end' : 'banish';
    f.lastTally = { stage: 'decide', result, counts: { end, banish }, tied: false };
    emit('tally', f.lastTally);
    if (result === 'end') openPouches('ended-by-vote');
    else {
      f.stage = 'name'; f.names = {}; f.nameQueue = []; f.namesShown = [];
      f.nameRound = 0; f.tied = null; f.lot = false; f.prevNames = null;
    }
  }

  /* ---------------- the banishment ballot ----------------
     The same at the table and at the fire. Everybody writes a name; the
     authority collects the whole ballot before any of it is revealed;
     the names are then said one at a time, in seat order, before the
     tally. A tie is voted again with only the tied names on the slate.
     Tied again, and Claudia draws a lot between them — a table of eight
     can deadlock forever, and the programme does exactly this. */

  function doName(a) {
    const f = state.finale;
    if ((state.phase !== 'finale' && state.phase !== 'table') || f.stage !== 'name') return false;
    const p = playerById(a.playerId);
    // her name goes on a slate at the round table, on the first ballot of the night
    const her = a.targetId === CLAUDIA && f.kind === 'table' && canGag('table') && !f.tied && !f.nameRound;
    const t = her ? { id: CLAUDIA, alive: true } : playerById(a.targetId);
    if (!p || !p.alive || !t || !t.alive) return false;
    if (t.id === p.id) return false;                  // nobody names themselves
    if (f.tied && f.tied.indexOf(t.id) < 0) return false;
    /* The Wise One's overrule rides on their slate and stays in here
       until it is turned: the public ballot only ever shows a name. */
    const over = !!a.overrule && !her && canOverrule(p, f);
    const was = !!secret.overrule && secret.overrule.by === p.id;
    /* A sealed day keeps the name itself in here: the public ballot
       says only that a slate is written. */
    const sealed = f.kind === 'table' && isTwist('sealed');
    const had = sealed ? secret.sealed[p.id] : f.names[p.id];
    if (had === t.id && over === was) return false;
    if (sealed) { secret.sealed[p.id] = t.id; f.names[p.id] = 'sealed'; }
    else f.names[p.id] = t.id;
    if (over) secret.overrule = { by: p.id, targetId: t.id };
    else if (was) secret.overrule = null;
    emit('vote', { playerId: p.id, stage: 'name', targetId: sealed ? 'sealed' : t.id });
    if (alive().every(q => f.names[q.id] || !canName(q, f))) beginNameReveal();
    return true;
  }

  /* True when, on a revote, this slate names somebody other than the
     one it named the first time round. */
  function changedVote(f, id) {
    if (!f || !f.tied || !f.prevNames || !f.nameRound) return false;
    const was = f.prevNames[id], now = f.names[id];
    return !!was && !!now && now !== 'sealed' && was !== now;
  }

  /* On a revote between two, each of them can only name the other —
     and if somebody's only choice would be themselves, they abstain. */
  function canName(p, f) {
    if (!f.tied) return true;
    return f.tied.some(id => id !== p.id);
  }

  function beginNameReveal() {
    const f = state.finale;
    if (claudiaNamed(f)) return;
    const o = secret.overrule;
    if (o && ((secret.sealed[o.by] || f.names[o.by]) !== o.targetId || !canOverrule(playerById(o.by), f)
              || !(playerById(o.targetId) || {}).alive)) secret.overrule = null;
    const wise = secret.overrule ? secret.overrule.by : null;
    f.stage = 'names';
    /* An overruling slate is turned last. The room is told that there is
       one — that is the drama — but not whose until it turns. */
    /* On a revote, whoever has changed their mind is turned after
       everybody who held firm: the room watches the count stay level,
       slate after slate, until the swing votes come — and they are the
       ones that decide it. */
    const swung = (p) => changedVote(f, p.id) ? 1 : 0;
    f.nameQueue = alive().filter(p => f.names[p.id])
      .sort((a, b) => (a.id === wise) - (b.id === wise) || swung(a) - swung(b) || a.seat - b.seat).map(p => p.id);
    f.namesShown = [];
    f.overrule = wise ? { armed: true, by: null, targetId: null } : null;
    /* Sealed: no slate is turned — except an overruling one, which is
       the Wise One's to show, and is turned alone. */
    if (f.kind === 'table' && isTwist('sealed')) {
      f.sealed = true;
      f.nameQueue = wise ? [wise] : [];
      if (wise) f.names[wise] = secret.sealed[wise];
      if (!f.nameQueue.length) resolveName();
    }
  }

  /* Every person at the table wrote Claudia: the AIs go along with it,
     and she reads her own name off every slate in the room. Anything
     less, and the slates with her name on are thrown away unread — which
     the room is told, though not whose they were. */
  function claudiaNamed(f) {
    if (f.kind !== 'table') return false;
    const wrote = (p) => secret.sealed[p.id] || f.names[p.id];
    const hers = alive().filter(p => wrote(p) === CLAUDIA);
    f.wasted = 0;
    if (!hers.length) return false;
    const people = alive().filter(isPerson);
    if (canGag('table') && people.every(p => wrote(p) === CLAUDIA)) {
      const order = alive().slice().sort((a, b) => a.seat - b.seat);
      f.names = {};
      secret.overrule = null;
      beginGag('table', { names: order.map(p => p.id) });
      return true;
    }
    for (const p of hers) { delete f.names[p.id]; delete secret.sealed[p.id]; }
    f.wasted = hers.length;
    return false;
  }

  function doSpeakName(a) {
    const f = state.finale;
    if ((state.phase !== 'finale' && state.phase !== 'table') || f.stage !== 'names' || !f.nameQueue.length) return false;
    const playerId = f.nameQueue[0];
    if (a.playerId && a.playerId !== playerId) return false;
    const targetId = f.names[playerId];
    const p = playerById(playerId);
    const t = playerById(targetId);
    if (!p || !p.alive || !t || !t.alive) {
      f.nameQueue.shift();
      if (!f.nameQueue.length) resolveName();
      return true;
    }
    f.nameQueue.shift();
    f.namesShown.push({ playerId, targetId });
    const over = !!(f.overrule && secret.overrule && secret.overrule.by === playerId
                    && secret.overrule.targetId === targetId);
    if (over) {
      f.overrule = { armed: true, by: playerId, targetId };
      if (state.wise) state.wise.used = { id: playerId, name: p.name, day: state.day, targetId };
      secret.overrule = null;
      GameState.logEvent('overrule', `${p.name}, the Wise One, overruled the table`, { id: playerId });
    }
    emit('nameReveal', { playerId, targetId, last: f.nameQueue.length === 0, overrule: over });
    if (!f.nameQueue.length) resolveName();
    return true;
  }

  function resolveName() {
    const f = state.finale;
    const counts = {};
    // a heavy-slate day: the shield holder's name counts twice
    const heavy = f.kind === 'table' && isTwist('heavy') && state.shield && state.shield.day === state.day
      ? state.shield.id : null;
    const wrote = {};
    for (const p of alive()) {
      const t = f.sealed && secret.sealed[p.id] ? secret.sealed[p.id] : f.names[p.id];
      if (!t || !(playerById(t) || {}).alive) continue;
      counts[t] = (counts[t] || 0) + (p.id === heavy ? 2 : 1);
      wrote[p.id] = t;
    }
    if (f.sealed) secret.sealed = {};
    if (heavy) f.heavy = heavy;
    /* The Wise One has spoken, and the count is only for the record. */
    const o = f.overrule;
    if (o && o.by && (playerById(o.targetId) || {}).alive) {
      f.lastTally = { stage: 'name', result: o.targetId, counts, tied: false, lot: false,
                      between: null, overrule: o.by };
      emit('tally', f.lastTally);
      f.pending = o.targetId;
      f.lot = false;
      f.stage = 'reveal';
      return;
    }
    if (o) f.overrule = null;
    let top = -1;
    for (const id in counts) top = Math.max(top, counts[id]);
    const tied = Object.keys(counts).filter(id => counts[id] === top).sort();
    let pick = tied.length === 1 ? tied[0] : null;
    let lot = false;
    if (!pick && tied.length && f.nameRound >= 1) {
      const r = rngFor(SALT.tie ^ (state.day * 131) ^ (f.round * 17), state.seed);
      pick = tied[r.int(0, tied.length - 1)];
      lot = true;
    }
    f.lastTally = { stage: 'name', result: pick, counts, tied: tied.length > 1, lot,
                    between: tied.length > 1 ? tied : null };
    emit('tally', f.lastTally);
    if (!pick) {
      f.stage = 'name';
      // Only names actually turned in public can be compared on a revote.
      f.prevNames = f.sealed ? null : wrote;
      f.sealed = false;
      f.names = {};
      f.nameQueue = [];
      f.namesShown = [];
      f.tied = tied.length > 1 ? tied : null;
      f.nameRound = (f.nameRound || 0) + 1;
      return;
    }
    f.pending = pick;
    f.lot = lot;
    f.stage = 'reveal';
  }

  /* ---------------- the last pouches ----------------
     Ending the game does not end it. Everybody still sitting there has
     a pouch, and they go in the fire one at a time before anybody is
     told who won. Nobody is banished by this. A surviving Traitor is
     held for last, so the night always finishes on the pouch that
     settles it. */

  function openPouches(reason) {
    const f = state.finale;
    const living = alive();
    const order = living.slice().sort((a, b) => {
      const ar = isTraitor(a) ? 1 : 0;
      const br = isTraitor(b) ? 1 : 0;
      /* Shared ordering must never depend on which browser calls someone
         local. Hold a surviving Traitor for last, then use fixed seats. */
      return ar - br || a.seat - b.seat;
    });
    f.stage = 'pouches';
    f.reason = reason;
    f.queue = order.map(p => p.id);
    f.opened = [];
    f.pending = f.queue[0] || null;
    if (!f.pending) { endGame(reason); return; }
    emit('tally', { stage: 'pouches', result: reason, counts: {}, tied: false });
  }

  function doPouch() {
    const f = state.finale;
    if (state.phase !== 'finale' || f.stage !== 'pouches' || !f.pending) return false;
    const p = playerById(f.pending);
    if (!p) return false;
    const role = roleOfSeat(p.seat);
    const rest = f.queue.filter(id => id !== p.id);
    const last = rest.length === 0;

    f.opened.push({ id: p.id, name: p.name, role });
    f.queue = rest;
    f.pending = rest[0] || null;
    GameState.logEvent('pouch', `${p.name} was a ${role}`, { id: p.id, role });
    emit('reveal', { playerId: p.id, name: p.name, role, final: true, last,
                     index: f.opened.length, of: f.opened.length + rest.length });

    if (last) endGame(f.reason || 'ended-by-vote');
    return true;
  }

  /* The banished say who they were. This is the only place a role other
     than your own is ever disclosed mid-game, and it leaves as an event
     and as the public record of the banished. */
  function doReveal() {
    const f = state.finale;
    if ((state.phase !== 'finale' && state.phase !== 'table') || f.stage !== 'reveal' || !f.pending) return false;
    const p = playerById(f.pending);
    if (!p) return false;
    const real = roleOfSeat(p.seat);
    /* Veiled: they leave without saying. The room is told 'veiled', and
       the role stays in here until the game is over. A veiled day does
       it at one table; the host's hidden-roles switch does it at every
       table and at the fire. */
    const veiled = (state.hideRoles || (f.kind === 'table' && isTwist('veiled'))) && !allFoundWithout(p);
    if (veiled) secret.veiled[p.id] = real;
    const role = veiled ? 'veiled' : real;

    p.alive = false;
    p.out = 'banished';
    f.burned.push({ id: p.id, name: p.name, role });
    state.banished.push({ id: p.id, name: p.name, day: state.day, role });
    f.pending = null;
    GameState.logEvent('banish', veiled ? `${p.name} left without a word` : `${p.name} was a ${role}`, { id: p.id, role });
    emit('reveal', { playerId: p.id, name: p.name, role, table: f.kind === 'table' });
    afterBanishment();
    return true;
  }

  /* Whether banishing `p` would end it: the last Traitor out. That one is
     never veiled — the game is over, and the room is owed the answer. */
  function allFoundWithout(p) {
    return isTraitor(p) && traitorsAlive().filter(q => q.id !== p.id).length === 0;
  }

  function afterBanishment() {
    const f = state.finale;
    if (f.kind === 'table') {
      /* The last Traitor burned at a table: there is nobody left to
         find. The verdict waits for the ceremony to finish saying so. */
      if (allFound()) { endGame('all-found'); return; }
      f.stage = 'done';
      return;
    }
    /* At the fire: two left is the end, whatever is in the pouches. */
    if (alive().length <= 2 || allFound()) {
      openPouches(alive().length <= 2 ? 'final-two' : 'all-found');
      return;
    }
    f.round++;
    f.stage = 'decide';
    f.votes = {};
    f.decisionQueue = [];
    f.decisionsShown = [];
    f.names = {};
    f.nameQueue = [];
    f.namesShown = [];
    f.nameRound = 0;
    f.tied = null;
    f.lot = false;
    f.prevNames = null;
  }

  /* ---------------- the verdict ---------------- */

  function personalizeOutcome(outcome, playerId, sourceState) {
    if (!outcome) return outcome;
    const card = (outcome.roles || []).find(p => p.id === playerId);
    if (!card) return outcome;
    const st = sourceState || state;
    const burned = st && st.finale && st.finale.burned;
    const lastBurned = burned && burned.length ? burned[burned.length - 1].id : null;
    const personalReason = outcome.baseReason === 'final-two' && lastBurned === playerId
      ? 'you-burned' : (outcome.baseReason || outcome.reason);
    return Object.assign({}, outcome, {
      reason: personalReason,
      role: card.role,
      won: !!card.winner,
      banked: Math.max(0, Math.round(card.payout || 0)),
      fate: card.out || null,
    });
  }

  function endGame(reason) {
    clearNightTimer();
    clearTaskTimer();
    clearBoatTimer();
    // the cards go face up: a veiled banishment says what it was at last
    for (const b of state.banished) if (b.role === 'veiled' && secret.veiled[b.id]) b.role = secret.veiled[b.id];
    const living = alive();
    const survivingTraitors = living.filter(isTraitor);
    const traitorAlive = survivingTraitors.length > 0;
    const me = localPlayer();
    const role = me ? roleOfSeat(me.seat) : 'faithful';

    // Surviving Traitors take the pot. With none left, only the Faithfuls
    // still standing share it; every banished or murdered contestant
    // receives nothing.
    const winners = traitorAlive ? survivingTraitors : living;
    const winnerIds = new Set(winners.map(p => p.id));
    const payoutById = new Map();
    if (winners.length) {
      const share = Math.floor(state.pot / winners.length);
      let remainder = state.pot - share * winners.length;
      winners.slice().sort((a, b) => a.seat - b.seat).forEach(p => {
        payoutById.set(p.id, share + (remainder-- > 0 ? 1 : 0));
      });
    }
    const won = !!(me && winnerIds.has(me.id));
    // whoever took the money on the shore keeps it, however this ends
    for (const p of state.players) if (p.took) payoutById.set(p.id, p.took);
    const banked = me ? (payoutById.get(me.id) || 0) : 0;
    if (banked > 0) GameState.addToPot(banked);
    if (me) {
      GameState.data.lastOutcomeClaim = String(state.startedAt) + ':' + me.id;
      GameState.save();
    }

    const publicOutcome = {
      won, reason, baseReason: reason, role, traitorAlive,
      hadTraitor: secret.traitors.size > 0,
      pot: state.pot,
      banked,
      // the game is over: everyone's cards go face up
      roles: state.players.map(p => ({ id: p.id, name: p.name, seat: p.seat,
                                       role: roleOfSeat(p.seat), alive: p.alive,
                                       out: p.out || null,
                                       winner: winnerIds.has(p.id),
                                       took: p.took || 0,
                                       payout: payoutById.get(p.id) || 0 })),
    };
    state.outcome = personalizeOutcome(publicOutcome, me && me.id, state);
    state.finale.stage = 'over';
    GameState.logEvent('verdict', won ? 'Won the pot' : 'Lost the pot',
                       { reason, role, banked });
    setPhase('verdict');
    emit('outcome', state.outcome);
  }

  return {
    startParty, adopt, setMyRole, setPrivate, abandon, dispatch, on,
    myRole, myPrivate, alive, playerById, shieldLeader,
    get isHost() { return mode === 'host'; },
    get mode() { return mode; },
    get state() { return state; },
    get active() { return !!state && state.phase !== 'verdict'; },
    get running() { return !!state; },
    // a serialised copy, which is exactly what a server would have sent
    snapshot() {
      if (!state) return null;
      return JSON.parse(JSON.stringify(state));
    },
    finaleNext, beganAlone, holdNight, pacedSeconds, stakes, changedVote,
    SEATS, MIN_PLAYERS, FINALE_AT, NIGHT_SECONDS, RECRUIT_NIGHT_EXTRA, nightSeconds, PICK_SECONDS, TASK_SECONDS, TASK_MIN, BELL_AT,
    RECRUIT_SECONDS, LAST_WORDS_SECONDS, FLOOR_SECONDS, WISE_SECONDS,
    tableSeconds, TABLE_MIN, TABLE_MAX, traitorCount, randomMost, askedCount, THREE_AT, castChances, cleanCast,
    CAST_MODES, NONE_MAX, WANT_MIN, WANT_MAX,

    /* Host-only: who is standing next to whom, and who can see it. The
       castle scene answers; the rules only ask. */
    setEyes(e) { eyes = e || null; },

    /* What the host has to tell each client about itself, and the one
       reason anything in here may read the role table on someone
       else's behalf. It is host-only and consumed by `HostTransport`,
       which addresses each view to the one person it belongs to.
       Nothing it returns ever goes in `state`. */
    privateView,
    privateRoles() {
      if (mode !== 'host' || !state) return [];
      return state.players.map(p => {
        const v = privateView(p.id);
        return { playerId: p.id, role: v.role, view: v };
      });
    },
    /* Host-only: who may hear whom right now. The server enforces it, so
       a Faithful's browser is never even sent a Traitor's voice in the
       turret, and nobody alive hears the dead. `null` is open. */
    voiceRoutes() {
      if (mode !== 'host' || !state) return null;
      const living = alive().map(p => p.id);
      const routes = { open: living, deaf: [], traitors: traitorsAlive().map(p => p.id) };
      if (state.phase === 'night') {
        routes.night = traitorsAlive().map(p => p.id);
      }
      /* By day, a room with its doors shut is a world of its own: the
         people in it hear each other and nobody else, and nobody else
         hears them. */
      if (state.phase === 'tasks' && eyes && eyes.presence && Object.keys(state.doors || {}).length) {
        let seen = null;
        try { seen = eyes.presence(); } catch (e) { seen = null; }
        const groups = {};
        for (const id of living) {
          const here = seen && seen[id];
          if (here && here.room && sealedRoom(here.room)) (groups[here.room] || (groups[here.room] = [])).push(id);
        }
        const rooms = Object.keys(groups).sort().map(r => groups[r]);
        if (rooms.length) routes.rooms = rooms;
      }
      // on the water, only whoever is in the boat with you
      if (state.phase === 'boats' && state.boats && state.boats.stage === 'crossing') {
        const pairs = state.boats.boats.map(x => x.seats.filter(id => living.indexOf(id) >= 0)).filter(g => g.length);
        if (pairs.length) routes.rooms = pairs;
      }
      return routes;
    },

    // the running order, so a caller can validate a list of parts
    get PARTS() { return PARTS.slice(); },
    // whether Claudia herself may be picked: 'fire', 'table' or 'poison' (claudia-gag.js)
    canGag,
    // whether this night was dealt by the rehearsal door rather than the seed
    get rehearsal() { return rehearsal; },

    /* Whether a ceremony is owed at the next round table. Host-only, and
       deliberately a boolean: the name is not something a scene needs
       before the reveal it is about to play. */
    hasExposure() {
      return mode === 'host' && !!secret.owed && !!(playerById(secret.owed) || {}).alive;
    },
    /* Test seam. Fast-forwards a fresh run to the fire with a day's pot
       in it. It goes through `setPhase` like everything else. */
    jumpTo(phase) {
      if (!state) return null;
      if (phase === 'finale') {
        if (!state.pot) state.pot = 12000;
        beginFinale();
        emit('change', state);
      }
      return state;
    },

    // test seams only: never call these from the game
    _peek() {
      const seats = [...secret.traitors].sort((a, b) => a - b);
      return { has: seats.length > 0, seat: seats.length ? seats[0] : -1, seats,
               carrier: secret.carrier, poison: secret.poison ? Object.assign({}, secret.poison) : null,
               victim: secret.victim, owed: secret.owed, shieldHeld: secret.shieldHeld, picks: Object.assign({}, secret.picks),
               wise: secret.wise, overrule: secret.overrule ? Object.assign({}, secret.overrule) : null,
               lists: Object.fromEntries([...secret.lists].map(([k, v]) => [k, v.map(t => Object.assign({}, t))])) };
    },
  };
})();

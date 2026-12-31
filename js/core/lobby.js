/* ------------------------------------------------------------------
   lobby.js — a name, four letters, and three people.

   There is no account here and there is not going to be one. You type
   a name, you get a code or you are given one, and when the third
   person arrives the host can start. That is the entire front door.

   The code goes in a text field, because somebody reads four letters
   down a phone at you and typing four letters is what a person does
   next. It used to be four spinners — dialable with the arrow keys, which was
   the argument for them, and a small ordeal on every other input
   method there is. The field forgives what people actually type:
   lower case, spaces, and the I and O that are not in the alphabet but
   are the first thing anyone hears when you say J and Q out loud.
------------------------------------------------------------------ */
const Lobby = (() => {

  const el = (id) => document.getElementById(id);
  let msgTimer = null;
  let started = false;
  let seated = false;              // a guest has heard its first roster
  let sharedAI = [];               // public seats received from the host
  let publishedAI = null;          // last room/roster/AI snapshot sent
  let wants = {};                  // host only: each guest's want, by player id
  let sentWant = null;             // guest only: the last want told to the host
  let sharedRules = null;          // guest only: the host's house rules, as words
  let tab = 'cast';                // host only: which settings pane is open

  /* ---------------- the code control ----------------
     `Party.normaliseCode` is the whole of it: it upper-cases, drops
     anything that is not a letter, and forgives I and O by folding
     them onto the J and Q they were excluded in favour of. Running it
     on every keystroke means the field can only ever contain a code,
     so there is nothing to validate later. */

  const readCode = () => Party.normaliseCode(el('code-input').value);

  function tidyCode() {
    const f = el('code-input');
    if (!f) return '';
    const clean = Party.normaliseCode(f.value);
    if (f.value !== clean) f.value = clean;
    return clean;
  }

  /* ---------------- messages ---------------- */

  function say(text, tone) {
    const m = el('lobby-msg');
    if (!m) return;
    m.textContent = text || '';
    m.className = 'lobby-msg' + (text ? ' on' : '') + (tone ? ' ' + tone : '');
    clearTimeout(msgTimer);
    if (text) msgTimer = setTimeout(() => say(''), 6000);
  }

  /* ---------------- painting the room ---------------- */

  function paint() {
    const inRoom = Party.connected;
    if (!inRoom) { sharedAI = []; publishedAI = null; wants = {}; sentWant = null; sharedRules = null; }
    for (const id of ['lobby-host', 'lobby-join']) {
      const button = el(id);
      if (button) button.disabled = !!Party.connecting;
    }
    const cols = el('lobby-cols');
    const room = el('lobby-room');
    if (cols) cols.hidden = inRoom;
    if (room) room.hidden = !inRoom;

    if (inRoom) {
      el('lobby-code').textContent = Party.code || '····';
      const list = Party.roster();
      const mine = Party.selfId();
      if (Party.isHost && typeof AIPlayers !== 'undefined') AIPlayers.paintPanel(el('lobby-ai'), list.length);
      /* AI contestants sit in the empty chairs the host has given them,
         after the people. They are the host's to add and nobody else's. */
      const ai = aiSeats(list.length);
      if (Party.isHost) publishAI(list, ai);
      el('lobby-roster').innerHTML = list.map(p => {
        const you = p.id === mine;
        // your own chair is a way into the dressing room
        const tag = you ? 'button type="button" title="Change your character" data-nav data-you' : 'div';
        return '<' + tag + ' class="lr-seat' + (you ? ' you' : '') + '">'
             + face(p.look, p.seat + 1)
             + '<span class="lr-name">' + escape(p.name || 'Player') + '</span>'
             + '<span class="lr-tag">' + (p.host && you ? 'you · host' : p.host ? 'host' : (you ? 'you' : '')) + '</span>'
             + (you ? '</button>' : '</div>');
      }).join('') + ai.map((b, i) => '<div class="lr-seat ai">'
             + face(b.look, list.length + i + 1)
             + '<span class="lr-name">' + escape(b.name) + '</span>'
             + '<span class="lr-tag">' + (b.ready ? 'AI' : 'AI · ' + escape(b.status || 'waking')) + '</span>'
             + '</div>').join('') + emptySeats(list.length + ai.length);
      const looks = list.map(p => p.look).concat(ai.map(b => b.look));
      el('lobby-roster').querySelectorAll('.lr-face').forEach((c, i) => { if (looks[i]) Portrait.into(c, looks[i], 'head'); });
      const own = el('lobby-roster').querySelector('[data-you]');
      if (own) own.onclick = change;

      const n = list.length + ai.length;
      const full = n >= Party.MAX;
      const enough = n >= Party.MIN;
      const aiWaiting = ai.some(b => !b.ready)
        || (typeof AIPlayers !== 'undefined' && Party.isHost && AIPlayers.wantsClaudia && !AIPlayers.claudia);
      /* A guest with no roster yet has not been let in — it has only
         opened a door. Saying "0/12" there reads as an empty room the
         host is sitting in, which is the one thing it is not. */
      el('lobby-status').textContent = Party.reconnecting ? 'Reconnecting…' : (!Party.isHost && !list.length)
        ? 'Looking for the room…'
        : (full
            ? (Party.isHost ? 'Every chair is filled.' : 'Every chair is filled. Waiting for the host.')
            : enough
              ? (Party.isHost ? n + ' at the table. Start whenever you like, or wait for more.'
                              : n + ' at the table. Waiting for the host.')
              : 'Waiting for players… ' + n + '/' + Party.MAX + ' · ' + Party.MIN + ' needed to start');

      const start = el('lobby-start');
      start.hidden = !Party.isHost;
      start.disabled = !enough || n > Party.MAX || aiWaiting || Party.reconnecting;
      const opts = el('lobby-opts');
      if (opts) opts.hidden = !Party.isHost;
      if (typeof Cameo !== 'undefined') Cameo.mount(el('lobby-cameo'));
      paintTask();
      paintCast();
      paintWant();
      paintTabs(ai.length);
      paintRules();
      tellWant();
    }

    RoomUI.paintMic();
    const mic = el('lobby-mic-btn');
    if (mic) {
      mic.textContent = !VoiceChat.available
        ? 'Mic: off'
        : (VoiceChat.muted ? 'Mic: muted' : 'Mic: live');
      mic.classList.toggle('on', VoiceChat.available && !VoiceChat.muted);
    }
    UINav.scan();
  }

  /* Everybody sees the same chairs; only the host opens AI agents. */
  function aiSeats(humans) {
    if (!Party.isHost) return sharedAI.slice(0, Math.max(0, Party.MAX - humans));
    if (typeof AIPlayers === 'undefined') return [];
    return AIPlayers.seats(humans);
  }

  // a face, or the number of the chair for somebody whose look has not arrived
  const face = (look, n) => (look && typeof look === 'object' ? '<canvas class="lr-face" width="184" height="184" aria-hidden="true"></canvas>'
    : '<span class="lr-seat-n">' + n + '</span>');

  function publishAI(humans, ai) {
    // Share display data only, never the host's key or agent configuration.
    const seats = ai.map(b => ({ id: b.id, name: b.name, ready: !!b.ready, status: b.status, look: b.look }));
    const rules = rulesList();
    const snapshot = JSON.stringify([Party.code, humans.map(p => p.id), seats, rules]);
    if (snapshot === publishedAI) return;
    publishedAI = snapshot;
    Party.post('lobby', { seats, rules });
  }

  function emptySeats(n) {
    let out = '';
    for (let i = n; i < Party.MAX; i++) {
      out += '<div class="lr-seat empty"><span class="lr-seat-n">' + (i + 1)
           + '</span><span class="lr-name">—</span><span class="lr-tag"></span></div>';
    }
    return out;
  }

  const escape = (s) => String(s).replace(/[&<>"]/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------------- joining ---------------- */

  function profile() {
    const name = Look.setName(el('lobby-name').value || Look.getName() || 'Player');
    el('lobby-name').value = name;
    return { name: name || 'Player', look: Look.get() };
  }

  /* Your name as you type it, and your face as you change it: before you
     have a room and while you are sitting in one. Everybody in it is
     told, a moment after you stop typing. */
  let nameT = null;
  function paintYou() { Portrait.into(el('lobby-portrait'), Look.get(), 'head'); }
  function rename(now) {
    clearTimeout(nameT);
    const go = () => {
      const typed = el('lobby-name').value.replace(/\s+/g, ' ').trim();
      if (!typed) { if (now) el('lobby-name').value = Look.getName(); return; }
      if (typed === Look.getName() && !now) return;
      const p = now ? profile() : { name: Look.setName(typed), look: Look.get() };
      const mine = Party.connected && Party.self();
      if (mine && mine.name !== p.name) { Party.setProfile(p); paint(); }
    };
    if (now) go(); else nameT = setTimeout(go, 500);
  }
  function change() {
    rename(true);
    AudioBus.play('ui-click');
    Dressing.open('lobby');
  }

  async function host() {
    if (Party.connected || Party.connecting) return;
    say('Opening a room…');
    try {
      const code = await Party.host(profile());
      VoiceChat.init();
      VoiceChat.listen();
      say('Room ' + code + ' is open. Read those four letters out.', 'good');
      paint();
    } catch (e) {
      if (e.name === 'AbortError') return;
      say(e.message || 'Could not open a room.', 'bad');
    }
  }

  async function join() {
    if (Party.connected || Party.connecting) return;
    const code = readCode();
    if (!Party.validCode(code)) { say('That is not a four-letter code.', 'bad'); return; }
    say('Looking for ' + code + '…');
    try {
      await Party.join(code, profile());
      VoiceChat.init();
      VoiceChat.listen();
      /* Not "in" — knocking. Opening a room in the swarm always works,
         including on four letters nobody is using, so the only honest
         thing to say here is that the door has been knocked on. The
         host's first roster is what turns this into "in", and the
         watchdog in `party.js` is what turns it into an apology. */
      say(Party.self() ? 'In. Waiting for the others.' : 'Knocking on ' + code + '…', Party.self() ? 'good' : '');
      paint();
    } catch (e) {
      if (e.name === 'AbortError') return;
      say(e.message || 'Could not reach that room.', 'bad');
    }
  }

  function leave() {
    if (typeof AIPlayers !== 'undefined' && Party.isHost) { AIPlayers.reset(); if (typeof AI !== 'undefined') AI.end(); }
    Party.leave();
    VoiceChat.stop();
    started = false;
    seated = false;
    say('');
    paint();
  }

  /* ---------------- starting ----------------
     The host draws the seed and the seating, tells the other two, and
     then starts its own night from exactly the same message. Nobody
     gets a run the others do not have. */

  function start() {
    if (!Party.isHost || started || Party.reconnecting) return;
    rename(true);                    // a name still being typed counts
    const list = Party.roster();
    const ai = aiSeats(list.length);
    const total = list.length + ai.length;
    if (total < Party.MIN || total > Party.MAX || ai.some(b => !b.ready)) return;
    started = true;
    const seed = U.randomSeed();
    const players = list.map(p => ({ id: p.id, name: p.name, look: p.look }))
      .concat(ai.map(b => ({ id: b.id, name: b.name, look: b.look, bot: true, voice: b.voice })));
    const aiOn = { claudia: !!(typeof AIPlayers !== 'undefined' && AIPlayers.claudia) };
    const taskSeconds = taskTime();
    const tableTalk = tableTime();
    const twistsEarly = twistsOn() && earlyOn();
    const twistChance = oftenStop().v;
    const cast = castChoice();
    const twists = twistsOn();
    const hideRoles = hiddenOn();
    const lastBoat = boatsOn();
    const mischief = GameState.settings.mischief === true;
    // the wants stay on this machine: the deal is drawn here and nowhere else
    const said = Object.assign({}, wants, { [Party.selfId()]: myWant() });
    const dealWants = {};
    for (const p of list) if (Object.hasOwn(said, p.id)) dealWants[p.id] = said[p.id];
    Party.post('go', { seed, players, ai: aiOn, taskSeconds, tableTalk, twistsEarly, twistChance, cast, twists, hideRoles, lastBoat, mischief });
    launch(seed, players, aiOn, taskSeconds, cast, dealWants, twists, hideRoles, { tableTalk, twistsEarly, twistChance, lastBoat, mischief });
  }

  /* The portrait of the host. It is only a picture. A person running the
     room who will not leave it alone is asking for `mischief`
     (claudia-gag.js), and the same again puts it back. Said nowhere else. */
  const POKES = 7;
  let pokes = 0, pokeRest = null;
  function poke() {
    const c = el('lobby-cameo'), out = el('lobby-cameo-says');
    if (!c || !out) return;
    pokes++;
    clearTimeout(pokeRest);
    c.classList.remove('poke'); void c.offsetWidth; c.classList.add('poke');
    const on = GameState.settings.mischief === true;
    let line = '';
    if (!Party.isHost) line = pokes < 3 ? '' : ['Paws off.', 'I am working.', 'You are not even the host.'][(pokes - 3) % 3];
    else if (pokes < POKES) line = ['', '', 'Yes?', 'Stop that.', 'I have people for this.', 'Once more. I dare you.'][pokes - 1];
    else {
      pokes = 0;
      GameState.settings.mischief = !on;
      GameState.save();
      line = on ? 'Good. My dignity is restored.' : 'Fine. Let us see you try it on me.';
      if (typeof AudioBus !== 'undefined') AudioBus.play(on ? 'gag-slide' : 'gag-kazoo', on ? { secs: 0.6 } : {});
    }
    if (typeof Cameo !== 'undefined') { if (pokes) Cameo.cross(pokes); else Cameo.pleased(); }
    if (pokes && typeof AudioBus !== 'undefined') AudioBus.play(pokes > 2 ? 'gag-boing' : 'ui-click');
    c.classList.toggle('cross', pokes > 2);
    c.classList.toggle('game', !pokes && !on && Party.isHost);
    if (line) out.textContent = line;
    c.classList.toggle('says', !!line);
    pokeRest = setTimeout(() => { pokes = 0; c.classList.remove('says', 'cross', 'game', 'poke'); if (typeof Cameo !== 'undefined') Cameo.calm(); }, 3200);
  }

  /* How long the day in the castle lasts: the host's to set, never under
     thirty seconds, and remembered on this machine. */
  function taskTime() {
    const n = Math.round(Number(GameState.settings.taskSeconds));
    return Number.isFinite(n) ? Math.max(Session.TASK_MIN, Math.min(Session.TASK_SECONDS, n)) : Session.TASK_SECONDS;
  }
  /* How long the round table talks: 0 is Auto (it grows with the
     table), anything else is the host's own clock, 0:30 to 5:00. */
  function tableTime() {
    const n = Math.round(Number(GameState.settings.tableTalk));
    return Number.isFinite(n) && n > 0 ? Math.max(Session.TABLE_MIN || 30, Math.min(Session.TABLE_MAX || 300, n)) : 0;
  }
  const clock = (t) => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  // whether a day may change the rules: on unless the host turned it off
  const twistsOn = () => GameState.settings.twists !== false;
  // Every day includes day one. Keep the host's preference for the other stops.
  const earlyOn = () => oftenStop().v === 1 || GameState.settings.twistsEarly === true;
  // how often a day brings one: a stop on Twists.OFTEN, "Some days" unless the host moved it
  const OFTEN = (typeof Twists !== 'undefined' && Twists.OFTEN) || [{ v: 0.5, label: 'Some days' }];
  const oftenIndex = () => {
    const v = Number(GameState.settings.twistChance);
    const i = OFTEN.findIndex(o => o.v === v);
    return i >= 0 ? i : Math.max(0, OFTEN.findIndex(o => o.v === 0.5));
  };
  const oftenStop = () => OFTEN[oftenIndex()];
  // whether the banished keep their role to themselves: off unless the host turned it on
  const hiddenOn = () => GameState.settings.hideRoles === true;
  /* The Last Boat (core/boats.js): on unless the host turned it off, and
     only ever played by a table big enough for it. */
  const boatsOn = () => GameState.settings.lastBoat !== false;
  const BOATS_FROM = (typeof Boats !== 'undefined' && Boats.MIN_START) || 8;
  function paintTwists() {
    const box = el('lobby-twists'), out = el('lobby-twists-out');
    if (box) box.checked = twistsOn();
    if (out) out.textContent = twistsOn() ? 'On' : 'Off';
    const early = el('lobby-early'), eout = el('lobby-early-out');
    if (early) { early.checked = earlyOn(); early.disabled = !twistsOn() || oftenStop().v === 1; }
    if (eout) eout.textContent = twistsOn() && earlyOn() ? 'On' : 'Off';
    const often = el('lobby-often'), oout = el('lobby-often-out');
    if (often) { often.max = String(OFTEN.length - 1); often.value = String(oftenIndex()); often.disabled = !twistsOn(); }
    if (oout) oout.textContent = twistsOn() ? oftenStop().label : 'Off';
    const hid = el('lobby-hidden'), hout = el('lobby-hidden-out');
    if (hid) hid.checked = hiddenOn();
    if (hout) hout.textContent = hiddenOn() ? 'On' : 'Off';
    const bt = el('lobby-boats'), btOut = el('lobby-boats-out');
    const big = tableSize() >= BOATS_FROM;
    if (bt) bt.checked = boatsOn();
    if (btOut) btOut.textContent = !boatsOn() ? 'Off' : big ? 'On' : 'Needs ' + BOATS_FROM;
    /* Hidden roles already does what the veiled twist does, every day:
       the deck leaves that one out, and the line under Twists says so. */
    const note = el('lobby-twists-note');
    if (note) note.textContent = !twistsOn() ? 'Every day plays by the same rules'
      : (oftenStop().v === 1 ? 'Claudia changes one rule every day, starting on day 1' : 'Some days, Claudia changes one rule')
        + (hiddenOn() ? ' (Veiled is excluded)' : '');
  }

  /* The settings, in three panes: who is dealt, how the night plays,
     and the AI seats. Only one is open at a time, so the room stays a
     room and not a form. */
  function paintTabs(aiCount) {
    document.querySelectorAll('#lobby-tabs [data-tab]').forEach(b => {
      const on = b.dataset.tab === tab;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      if (b.dataset.tab === 'ai') b.dataset.count = aiCount ? String(aiCount) : '';
    });
    document.querySelectorAll('#lobby-opts [data-pane]').forEach(p => { p.hidden = p.dataset.pane !== tab; });
  }

  /* The night's rules in a few words each, for the line everybody can
     read: the host builds it from its settings and sends it with the
     seats; a guest shows what it was sent. */
  const tableSize = () => { const n = Party.roster().length; return Math.max(Party.MIN, n + aiSeats(n).length); };
  const rangeWords = () => (Session.randomMost(tableSize()) > 2 ? '1 to 3' : '1 or 2');
  function rulesList() {
    const c = castChoice();
    const t = taskTime();
    const count = c.count === 'random' ? rangeWords() : +c.count ? String(Session.askedCount(c.count, tableSize())) : 'Auto';
    return [
      { k: 'Traitors', v: count + (c.none ? ' · ' + Math.round(c.none * 100) + '% none' : '') },
      { k: 'Jobs', v: clock(t) },
      { k: 'Table', v: tableTime() ? clock(tableTime()) : 'Auto' },
      { k: 'Twists', v: !twistsOn() ? 'Off' : oftenStop().label + (earlyOn() ? ' · from day 1' : '') },
      ...(tableSize() >= BOATS_FROM ? [{ k: 'Last Boat', v: boatsOn() ? 'Day 2' : 'Off' }] : []),
      { k: 'Roles', v: hiddenOn() ? 'Hidden' : 'Revealed', hot: hiddenOn() },
    ];
  }
  function paintRules() {
    const box = el('lobby-rules');
    if (!box) return;
    const list = Party.isHost ? rulesList() : sharedRules;
    box.hidden = !list || !list.length;
    if (box.hidden) return;
    box.innerHTML = '<span class="lr-rules-k">' + (Party.isHost ? 'Tonight' : 'Host\u2019s rules') + '</span>'
      + list.map(r => '<span class="lr-rule' + (r.hot ? ' hot' : '') + '"><small>' + escape(r.k) + '</small>'
        + escape(r.v) + '</span>').join('');
  }

  function paintTask() {
    paintTwists();
    const r = el('lobby-task'), out = el('lobby-task-out');
    if (!r || !out) return;
    const n = taskTime();
    r.min = String(Session.TASK_MIN);
    r.max = String(Session.TASK_SECONDS);
    if (document.activeElement !== r) r.value = String(n);
    out.textContent = clock(n);
    const tr = el('lobby-table'), tout = el('lobby-table-out');
    if (tr && tout) {
      const k = tableTime();
      if (document.activeElement !== tr) tr.value = String(k);
      tout.textContent = k ? clock(k) : 'Auto';
    }
  }

  /* How many Traitors, and the chance of none: the host's to set and
     remembered on this machine. Everybody is told the choice — that is
     how Claudia knows to say "there may be" — and never the hand. */
  const CAST_MODES = ['auto', '1', '2', '3', 'random'];
  function castChoice() {
    const mode = String(GameState.settings.castTraitors || 'auto');
    const none = Math.round(Number(GameState.settings.castNone) || 0);
    return { count: CAST_MODES.indexOf(mode) >= 0 ? mode : 'auto',
             none: Math.max(0, Math.min(50, none)) / 100 };
  }
  function paintCast() {
    const c = castChoice();
    /* A table that cannot hold three is not offered three. The choice is
       kept, and comes back when enough people (or AIs) sit down; until
       then the button lit is the number that would really be dealt. */
    const n = tableSize(), real = +c.count ? String(Session.askedCount(c.count, n)) : c.count;
    document.querySelectorAll('#lobby-cast [data-cast]').forEach(b => {
      const on = b.dataset.cast === real;
      const few = +b.dataset.cast > 0 && Session.askedCount(b.dataset.cast, n) < +b.dataset.cast;
      b.disabled = few;
      b.title = few ? 'Needs ' + Session.THREE_AT + ' or more at the table' : '';
      if (b.dataset.cast === 'random') b.textContent = rangeWords();
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const r = el('lobby-none'), out = el('lobby-none-out');
    if (!r || !out) return;
    const pct = Math.round(c.none * 100);
    if (document.activeElement !== r) r.value = String(pct);
    out.textContent = pct ? pct + '%' : 'Off';
  }

  /* How much you want the cloak, -2 to 2: yours, remembered here, and
     told to the host alone — it would be a tell anywhere else. */
  const WANT_WORDS = { '-2': 'Please no', '-1': 'Rather not', 0: "Don't mind", 1: 'Keen', 2: 'Desperate' };
  function myWant() {
    const n = Math.round(Number(GameState.settings.traitorWant) || 0);
    return Math.max(-2, Math.min(2, n));
  }
  function paintWant() {
    const r = el('lobby-want'), out = el('lobby-want-out');
    if (!r || !out) return;
    const n = myWant();
    if (document.activeElement !== r) r.value = String(n);
    out.textContent = WANT_WORDS[n];
  }
  function tellWant() {
    if (Party.isHost || !Party.connected || !Party.hostId || !Party.self()) return;
    const key = [Party.code, Party.hostId, myWant()].join(':');
    if (key === sentWant) return;
    sentWant = key;
    Party.post('lobby', { want: myWant() }, Party.hostId);
  }

  function launch(seed, players, aiOn, taskSeconds, cast, dealWants, twists, hideRoles, more = {}) {
    const mine = Party.selfId();
    const seated = players.map(p => Object.assign({}, p, { local: p.id === mine }));
    const launchRoom = Party.room;
    AudioBus.resume();
    Voice.unlock();
    Screens.transition(() => {
      if (Party.room !== launchRoom || !Party.connected) return;
      Game.enterShow();
      Show.beginParty({ seed, players: seated, host: Party.isHost, ai: aiOn || null, taskSeconds, tableTalk: more.tableTalk || null,
                        twists: twists !== false, twistsEarly: !!more.twistsEarly,
                        twistChance: Number.isFinite(more.twistChance) ? more.twistChance : null,
                        hideRoles: !!hideRoles, lastBoat: more.lastBoat !== false, mischief: !!more.mischief, cast: cast || null, wants: Party.isHost ? dealWants || null : null });
    }, 420);
  }

  /* ---------------- microphone ---------------- */

  async function toggleMic() {
    if (!VoiceChat.available) {
      const ok = await VoiceChat.start();
      if (!ok) say(VoiceChat.reason || 'No microphone.', 'bad');
      else say('Microphone live.', 'good');
    } else {
      VoiceChat.toggleMuted();
    }
    paint();
  }

  /* ---------------- wiring ---------------- */

  function init() {
    const code = el('code-input');
    code.addEventListener('input', tidyCode);
    /* Four letters in is the end of the input, so treat it as the
       press. Enter does the same from a keyboard. */
    code.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); join(); }
    });

    el('lobby-name').value = Look.getName();
    el('lobby-name').addEventListener('input', () => rename(false));
    el('lobby-name').addEventListener('change', () => rename(true));
    el('lobby-name').addEventListener('blur', () => rename(true));
    el('lobby-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); el('lobby-name').blur(); } });

    const task = el('lobby-task');
    if (task) task.addEventListener('input', () => {
      GameState.settings.taskSeconds = Number(task.value);
      GameState.save();
      paint();
    });
    const table = el('lobby-table');
    if (table) table.addEventListener('input', () => {
      GameState.settings.tableTalk = Number(table.value);
      GameState.save();
      paint();
    });
    const tw = el('lobby-twists');
    if (tw) tw.addEventListener('change', () => {
      GameState.settings.twists = !!tw.checked;
      GameState.save();
      paint();
    });
    const often = el('lobby-often');
    if (often) often.addEventListener('input', () => {
      const o = OFTEN[Math.max(0, Math.min(OFTEN.length - 1, Math.round(Number(often.value))))];
      GameState.settings.twistChance = o.v;
      GameState.save();
      paint();
    });
    const early = el('lobby-early');
    if (early) early.addEventListener('change', () => {
      GameState.settings.twistsEarly = !!early.checked;
      GameState.save();
      paint();
    });
    const bt = el('lobby-boats');
    if (bt) bt.addEventListener('change', () => {
      GameState.settings.lastBoat = !!bt.checked;
      GameState.save();
      paint();
    });
    const hid = el('lobby-hidden');
    if (hid) hid.addEventListener('change', () => {
      GameState.settings.hideRoles = !!hid.checked;
      GameState.save();
      paint();
    });
    document.querySelectorAll('#lobby-tabs [data-tab]').forEach(b => b.addEventListener('click', () => {
      if (tab === b.dataset.tab) return;
      tab = b.dataset.tab;
      if (typeof AudioBus !== 'undefined') AudioBus.play('ui-click');
      paint();
    }));
    const cameo = el('lobby-cameo');
    if (cameo) cameo.addEventListener('click', poke);
    const want = el('lobby-want');
    if (want) want.addEventListener('input', () => {
      GameState.settings.traitorWant = Number(want.value);
      GameState.save();
      paintWant();
      tellWant();
    });
    const none = el('lobby-none');
    if (none) none.addEventListener('input', () => {
      GameState.settings.castNone = Number(none.value);
      GameState.save();
      paint();
    });
    document.querySelectorAll('#lobby-cast [data-cast]').forEach(b => b.addEventListener('click', () => {
      GameState.settings.castTraitors = b.dataset.cast;
      GameState.save();
      paint();
    }));
    el('lobby-host').onclick = host;
    el('lobby-join').onclick = join;
    const copy = el('lobby-copy');
    if (copy) copy.onclick = copyInvite;
    el('lobby-leave').onclick = leave;
    el('lobby-start').onclick = start;
    el('lobby-mic-btn').onclick = toggleMic;
    el('lobby-dress').onclick = change;
    el('lobby-face').onclick = change;
    el('lobby-back').onclick = () => { leave(); Screens.show('play'); };

    Party.on('roster', () => {
      if (!Party.isHost && !seated && Party.roster().length) {
        seated = true;
        say('In. Waiting for the others.', 'good');
      }
      paint();
    });
    Party.on('status', paint);
    Party.on('left', paint);
    Party.on('lobby', (data, from) => {
      // a guest telling the host how much it wants the cloak
      if (Party.isHost) {
        if (data && from && from !== Party.selfId() && Number.isFinite(Number(data.want))) {
          wants[from] = Math.max(-2, Math.min(2, Math.round(Number(data.want))));
        }
        return;
      }
      if (from !== Party.hostId || !Array.isArray(data && data.seats)) return;
      sharedAI = data.seats.slice(0, Party.MAX).filter(b => b && typeof b.name === 'string')
        .map(b => ({ id: b.id, name: b.name, ready: !!b.ready, status: String(b.status || 'waking'),
                     look: b.look && typeof b.look === 'object' ? Look.normalise(b.look) : null }));
      sharedRules = Array.isArray(data.rules) ? data.rules.slice(0, 8).filter(r => r && r.k && r.v)
        .map(r => ({ k: String(r.k).slice(0, 16), v: String(r.v).slice(0, 24), hot: !!r.hot })) : null;
      paint();
    });
    Party.on('error', (m) => {
      /* Some errors drop the room from under us — a refusal, a code
         nobody answered. If we are out, the flags that describe being
         in go with it. */
      if (!Party.connected) { seated = false; started = false; }
      say(m, 'bad');
      paint();
    });
    Party.on('go', (data) => {
      if (Party.isHost || started || !data) return;
      started = true;
      launch(data.seed, data.players || [], data.ai || null, data.taskSeconds, data.cast || null, null, data.twists,
             !!data.hideRoles, { tableTalk: data.tableTalk || null, twistsEarly: !!data.twistsEarly, lastBoat: data.lastBoat !== false, mischief: !!data.mischief,
                                 twistChance: Number.isFinite(data.twistChance) ? data.twistChance : null });
    });
    VoiceChat.on('state', paint);

    Screens.register('lobby', {
      enter() {
        /* `started` is a latch against double-starting one night, not a
           record that a night ever happened. Coming back to the lobby
           with the show over and the room still open has to be able to
           start another one. */
        if (typeof Show === 'undefined' || !Show.running) {
          started = false;
          Party.setLobby();
        }
        el('lobby-name').value = Look.getName();
        paintYou();
        /* Nothing here opens a room. Arriving used to be able to, if
           you had come through a CREATE ROOM on the front door, and a
           screen that quietly hands you a four-letter code you then
           have to explain to two other people is a screen doing
           something you did not ask for. `host()` runs when the button
           marked CREATE ROOM is pressed, and at no other time. */
        paint();
      },
    });
  }

  /* ---------------- invite links ----------------
     `?join=ABCD` on the game's own address. The host copies (or, on a
     phone, shares) it from the room; whoever opens it lands in the
     lobby with the code filled in and is knocking on the door. */
  function inviteLink(code) {
    const u = new URL(location.href);
    u.search = ''; u.hash = '';
    u.searchParams.set('join', code);
    return u.toString();
  }
  async function copyInvite() {
    const code = Party.code;
    if (!code) return;
    const link = inviteLink(code);
    const b = el('lobby-copy');
    const done = (text) => { if (b) { b.textContent = text; setTimeout(() => { b.textContent = 'Copy invite link'; }, 2200); } };
    try {
      if (navigator.share && Input.isTouch) {
        await navigator.share({ title: 'The Traitors', text: 'Join my room: ' + code, url: link });
        done('Shared'); return;
      }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(link); done('Link copied'); say('Invite link copied — send it to them.', 'good'); return; }
    catch (e) {}
    // no clipboard: show it, selected, so it can be copied by hand
    window.prompt('Copy this link and send it:', link);
  }
  function joinFromLink() {
    let code = null;
    try {
      const q = new URLSearchParams(location.search);
      code = Party.normaliseCode(q.get('join') || '');
      if (q.has('join')) {
        q.delete('join');
        const rest = q.toString();
        history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
      }
    } catch (e) { return false; }
    if (!code || !Party.validCode(code)) return false;
    Screens.show('lobby');
    const f = el('code-input');
    if (f) f.value = code;
    join();
    return true;
  }

  return { init, paint, leave, say, joinFromLink, inviteLink, get started() { return started; } };
})();

/* ------------------------------------------------------------------
   boats.js — the Last Boat, on the loch at dusk.

   One evening in a big game nobody is murdered and nobody is voted for.
   There are boats, they take two each, and there are not enough of them.
   You find somebody, you both say yes, and you have a seat; and until
   the ropes come off either of you may climb out again and take a better
   offer. Whoever is still on the shore goes home. The rules are in
   core/boats.js, the landing in world/shore.js; this is the evening.

     intro     the loch, the lamps lit one by one, Claudia's three rules
     scramble  first person: walk up to people, hold a hand out, climb out
     call      the bell, the lamps go red, and there is one round boat
     gone      the ropes come off, and each person left has a last word
               and says what they were
     crossing  twenty seconds in a boat with whoever you chose, and
               nobody else can hear

   What you see of a person is where they are: somebody else's browser
   says where they walk, and the AIs are walked here, on every screen
   alike, from what is public — whoever they are holding a hand out to
   is who they go and stand beside.
------------------------------------------------------------------ */
class BoatsScene extends CastleScene {

  static get HOLD() { return 0.85; }          // a hand, held out
  static get OUT_HOLD() { return 1.1; }       // climbing out on somebody
  static get STAY_HOLD() { return 2.4; }      // and leaving the game for money
  static get REACH() { return 2.7; }          // metres, on your feet
  static get CALL_REACH() { return 7.5; }     // from a boat to the quay, or back

  stageOptions() {
    const s = Session.state;
    this._rec = s.boats;
    const me = s.players.find(p => p.local);
    this._me = me ? me.id : null;
    this._dead = !me || !me.alive;
    const here = s.players.filter(p => p.alive || (s.boats.ashore || []).indexOf(p.id) >= 0)
      .sort((a, b) => a.seat - b.seat);
    return { seed: s.seed + 131 * (s.day + 1), hour: 'dusk', dress: 'boats', weather: 'clear',
             boats: s.boats.boats, players: here };
  }

  _outroShot() { return null; }

  build() {
    const view = super.build();
    const st = this.stage, V = THREE.Vector3;
    this._timers = new Set();
    this._t = 0;
    this._at = new Map();                    // an AI on its feet: id -> { x, z }
    this._board = new Map();                 // stepping aboard: id -> { key, k, from }
    this._hold = null; this._cool = 0; this._touchHeld = new Set(); this._touchPressed = null;
    this._feed = [];
    this._ropes = 0;
    st.seats.forEach(s => this._at.set(s.id, { x: s.home.x, z: s.home.z }));
    st.setDriver((f, dt, t) => this._place(f, dt, t));
    st.setMount(() => this._mount());
    if (this._dead) st.placeMe(new V(0, 0, 5.8), new V(0, 0, -6));
    else {
      const seat = st.mySeat;
      if (seat) st.placeMe(seat.home, st.claudiaPos);
    }
    this._loads();
    // somebody joining a crossing finds the boats already out
    if (/^(gone|crossing|done)$/.test(this._b().stage)) this._cast(true);
    return view;
  }

  _b() { return Session.state.boats || this._rec; }
  _living(id) { const p = Session.playerById(id); return !!(p && p.alive); }
  _nameOf(id, you = 'You') { const p = Session.playerById(id); return !p ? 'somebody' : p.local ? you : p.name; }

  _later(secs, fn) {
    const id = setTimeout(() => { this._timers.delete(id); if (this._alive && this.stage) fn(); }, secs * 1000);
    this._timers.add(id);
  }

  /* ---------------- the evening ---------------- */

  async drive() {
    const s = Session.state, st = this.stage;
    this.music = Music.boats(Music.sceneMusic('boats', s.seed, s.day));
    const at = this._b().stage;
    if (at === 'waiting') {
      await this._intro();
      if (!this._alive) return;
    } else st.setCinematic(false);
    if (at === 'waiting' || at === 'scramble' || at === 'call') {
      await this._scramble();
      if (!this._alive) return;
    }
    if (this._b().stage === 'gone') {
      await this._gone();
      if (!this._alive) return;
    }
    if (Session.state.phase === 'verdict') return this._verdict();
    await this._crossing();
    if (!this._alive || Session.state.phase !== 'boats') return;
    await Scenes.barrier('boats-done-' + Session.state.day);
    if (this._alive && Session.isHost) Net.send({ type: 'advance' });
  }

  // the camera, for this place: every framing here is written for the loch
  _aim(pos, look, fov, o = {}) {
    const V = (a) => (a.isVector3 ? a : new THREE.Vector3(a[0], a[1], a[2]));
    if (this.stage) this.stage.aim(V(pos), V(look), Object.assign({ fov, speed: 0.6 }, o));
  }

  async _intro() {
    const st = this.stage, b = this._b(), Y = st.shore.deckY;
    const n = Session.alive().length, seats = n - b.left, C = st.claudiaPos;
    const lamps = st.shore.lamps.length;
    st.setSharing(false);
    Scenes.Cine.bars(true);
    st.shore.light(0);
    // off the water: the boats, the quay with everybody on it, and the house up behind them
    this._aim([3.4, Y + 1.5, -15.5], [-2.2, Y + 2.6, 8], 52, { cut: true, push: 0.10, speed: 0.25 });
    if (typeof Titles !== 'undefined') {
      Titles.slam('THE LAST BOAT', { kicker: 'Day ' + ((Session.state.day | 0) + 1) + ' · Dusk', sub: 'There are not enough seats.' });
    }
    await this._sleep(1.6);
    for (let i = 1; i <= lamps && this._alive; i++) {
      this._later(i * 0.42, () => { if (this.stage) { this.stage.shore.light(i); if (i % 2) AudioBus.play('bl-lamp'); } });
    }
    await this._sleep(2.8);
    if (!this._alive) return;
    await this._say('boatsOpen', { count: n }, null);
    if (!this._alive) return;
    // along the boats, low, where the water is
    this._aim([-8.4, Y + 0.95, -1.4], [1.0, Y - 0.35, -4.4], 48, { cut: true, push: 0.08, speed: 0.3 });
    await this._say('boatsSeats', { count: seats }, null);
    if (!this._alive) return;
    this._aim([C.x + 1.5, Y + 1.72, C.z + 2.7], [C.x, Y + 1.50, C.z], 34, { cut: true, push: 0.06, speed: 0.3 });
    await this._say('boatsRules', {}, null);
    if (!this._alive) return;
    // everybody, doing the sum
    this._aim([-2.6, Y + 1.85, -1.1], [0.7, Y + 1.15, 4.2], 50, { cut: true, push: 0.06, speed: 0.3 });
    this._react(['glance', 'think', 'glance'], null, 0.6);
    await this._sleep(1.8);
    if (!this._alive) return;
    if (b.money > 0) {
      const c = st.shore.chestAt;
      this._aim([c.x + 0.55, Y + 1.25, c.z + 1.75], [c.x, Y + 0.35, c.z], 36, { cut: true, push: 0.10, speed: 0.3 });
      AudioBus.play('coin');
      await this._say('boatsMoney', { pot: U.money(b.money) }, null);
      if (!this._alive) return;
    }
    this._aim([C.x - 1.3, Y + 1.70, C.z + 2.3], [C.x, Y + 1.52, C.z], 30, { cut: true, push: 0.05, speed: 0.3 });
    await this._say('boatsGo', {}, null);
    if (!this._alive) return;
    Voice.clear();
    await Scenes.barrier('boats-open-' + Session.state.day);
    if (!this._alive) return;
    Scenes.Cine.bars(false);
    st.setCinematic(false);
    st.setSharing(true);
    if (Session.isHost) {
      Net.send({ type: 'boatsOpen' });
      if (typeof BoatsBots !== 'undefined') BoatsBots.start();
    }
    await this._waitFor(() => this._b().stage !== 'waiting' || Session.state.phase !== 'boats', 8000);
  }

  async _scramble() {
    const st = this.stage;
    if (Session.isHost && typeof BoatsBots !== 'undefined') BoatsBots.start();
    this._hudUp();
    st.setControls(true);
    const live = () => /^(waiting|scramble|call)$/.test(this._b().stage) && Session.state.phase === 'boats';
    if (this._b().stage === 'call') this._lastCall(true);
    await this._waitFor(() => !live());
    if (Session.isHost && typeof BoatsBots !== 'undefined') BoatsBots.stop();
    this._hudDown();
  }

  /* Twenty seconds. The bell, everything red, and the round boat is
     untied for whoever gets to it. */
  _lastCall(quiet) {
    if (this._called) return;
    this._called = true;
    const st = this.stage;
    st.shore.setMode('red');
    this._loads();
    if (this.music) this.music.section('lastCall', { at: 'now', glide: 0.2 });
    if (this.music && this.music.setTension) this.music.setTension(1, 1);
    AudioBus.play('bl-bell');
    Input.haptic(60);
    if (typeof Titles !== 'undefined') Titles.slam('LAST CALL', { kicker: 'Twenty seconds', tone: 'blood', hold: 1.2 });
    if (!quiet) {
      const text = ClaudiaLines.line(this._b().boats.some(x => x.cap === 1) ? 'boatsCallCoracle' : 'boatsCall', {}, Session.state.seed + 7);
      if (text) Voice.say(text, { speaker: 'Claudia', public: true });
    }
  }

  /* ---------------- the ropes come off ---------------- */

  _cast(late) {
    if (this._castAt !== undefined) return;
    const st = this.stage, ids = this._b().boats.filter(x => x.seats.length).map(x => x.id);
    const t0 = this._castAt = late ? st.time - 30 : st.time;
    st.shore.castOff(t0, ids);
    // late to it: the thirty seconds they have been rowing, all at once
    if (late) for (let i = 1; i <= 300; i++) st.shore.update(0.1, t0 + i * 0.1, st.camera);
  }

  // where each of the people left behind stands: at the edge, looking out
  _edge(id) {
    const list = this._b().ashore || [], i = Math.max(0, list.indexOf(id)), n = Math.max(1, list.length);
    return new THREE.Vector3((i - (n - 1) / 2) * 1.7 + 0.35, this.stage.shore.deckY, -0.75);
  }

  async _gone() {
    const st = this.stage, Y = st.shore.deckY;
    const list = (this._b().ashore || []).slice();
    st.setSharing(false);
    Voice.clear();
    st.claudia.visible = true;
    // everything stops. nobody has looked round yet
    if (this.music && this.music.silence) this.music.silence(true, 0.25);
    AudioBus.play('bl-rope');
    this._aim([-7.8, Y + 1.3, -1.9], [1.5, Y - 0.2, -4.2], 46, { cut: true, push: 0.05, speed: 0.4 });
    Scenes.Cine.bars(true);
    await Scenes.Drama.still(1.9);
    if (!this._alive) return;
    this._lined = true;                       // the people left walk to the edge
    // and she stands well back from them: it is not her they are looking at
    st.claudia.position.set(-4.4, st.claudia.position.y, 0.9);
    st.claudia.rotation.y = Math.atan2(4.4, -1.6);
    st.shore.setMode('gold');
    this._cast(false);
    if (this.music) { this.music.silence(false); this.music.stinger('cast-off'); this.music.section('away', { at: 'now', glide: 0.4 }); }
    AudioBus.play('bl-oar');
    if (typeof Input !== 'undefined') Input.haptic(40);
    // over their shoulders, at everybody they knew going away from them
    const mid = list.length ? list.map(id => this._edge(id)).reduce((a, v) => a.add(v), new THREE.Vector3()).multiplyScalar(1 / list.length)
                            : new THREE.Vector3(0, Y, -0.7);
    this._aim([mid.x + 1.9, Y + 1.95, mid.z + 3.7], [mid.x - 0.9, Y + 0.95, -12], 46, { cut: true, push: 0.07, speed: 0.22 });
    await this._sleep(3.4);
    if (!this._alive) return;
    if (list.length) {
      const names = list.map(id => this._nameOf(id, 'you'));
      await this._say(list.length > 1 ? 'boatsGoneTwo' : 'boatsGone', { names: joinNames(names), name: names[0], count: list.length }, null);
    }
    await this._sleep(2.2);
    for (const id of list) {
      if (!this._alive) return;
      if (this._living(id)) await this._goodbye(id, list.length);
      if (!this._alive || Session.state.phase === 'verdict') return;
    }
    await this._sleep(0.6);
    if (!this._alive) return;
    if (Session.isHost) Net.send({ type: 'boatsCross' });
    await this._waitFor(() => this._b().stage !== 'gone' || Session.state.phase !== 'boats', 9000);
  }

  // on somebody's face, from the water, with the hill behind them
  _face(id, fov, o = {}) {
    const p = this._edge(id), Y = this.stage.shore.deckY;
    const side = p.x >= 0 ? -1 : 1;
    this._aim([p.x + side * 0.85, Y + 1.58, p.z - 2.25], [p.x, Y + 1.46, p.z], fov, Object.assign({ cut: true, push: 0.10, speed: 0.22 }, o));
  }

  /* One of the people left behind: a last word over the water, and then
     what they were. */
  async _goodbye(id, of) {
    const st = this.stage, p = Session.playerById(id), b = this._b();
    const took = b.stayed.indexOf(id) >= 0;
    const f = st.figureOf(id);
    const day = Session.state.day;
    await Scenes.barrier('boats-word-' + day + '-' + id);
    if (!this._alive) return;
    this._turned = id;
    this._face(id, 30);
    st.setMood(id, took ? 'smug' : 'sad');
    if (took) {
      st.shore.setTaken(b.stayed.every(x => x === id || !this._living(x)));
      AudioBus.play('coin');
      await this._say(this._setFor('boatsTook', p), { name: p.name, pot: U.money(b.money) }, null);
    } else {
      if (f) Figure.act(f, 'headDown');
      await this._say(this._setFor('boatsLeft', p), { name: p.name }, null);
    }
    if (!this._alive) return;
    if (f) Figure.stopAct(f, 'headDown');
    if (this.music && this.music.soften) this.music.soften(0.45, 1.2);
    await this._turnFloor(id, of > 1 ? 9 : 12);
    if (!this._alive) return;
    await Scenes.barrier('boats-role-' + day + '-' + id);
    if (!this._alive) return;
    this._face(id, 22, { push: 0.12 });
    Voice.show(p.local ? 'You' : p.name, 'I am…');
    if (this.music && this.music.soften) this.music.soften(1, 0.6);
    const t0 = Date.now();
    const build = Scenes.Drama.build(st, this.music, 'banish', { camera: false, ramp: 3.2 });
    await Scenes.Drama.peak(build, { since: t0, min: 3.6, max: 5.6 });
    if (!this._alive) { build.cancel(); return; }
    st.letLeave(id, 40000);
    if (Session.isHost) Net.send({ type: 'boatsReveal' });
    const entry = () => (Session.state.banished || []).find(x => x.id === id);
    await this._waitFor(() => !!entry() || !Session.playerById(id), 9000);
    const role = (entry() || {}).role;
    if (!this._alive || !role) { build.cancel(); return; }
    if (role === 'veiled') {
      build.cancel();
      if (this.music) this.music.section('away', { at: 'bar', glide: 1.5 });
      Voice.clear();
      Scenes.Cine.card({ kicker: p.local ? 'You' : p.name, title: 'VEILED', sub: 'Traitor or Faithful — not until the end.', tone: 'slate' });
      await this._sleep(2.6);
      Scenes.Cine.card(null);
    } else {
      const traitor = role === 'traitor';
      await this._strike(role, id, traitor ? 'shoreTraitor' : 'shoreFaithful', build, { ring: traitor ? 4 : 6 });
      if (!this._alive) return;
      Voice.show(p.local ? 'You' : p.name, traitor ? 'I am a Traitor.' : 'I am a Faithful.');
      await this._sleep(traitor ? 1.6 : 2.2);
      if (!this._alive) return;
      Scenes.Cine.card(null);
      // the boats, from the water: they heard it too
      this._afloat(traitor);
      await this._sleep(2.4);
      if (!this._alive) return;
      Voice.clear();
      this._face(id, 32);
      await this._say(this._setFor(traitor ? 'boatsWasTraitor' : 'boatsWasFaithful', p), { name: p.name }, null);
    }
    if (!this._alive) return;
    // up the path, on their own, and the lamps stay lit for nobody
    this._turned = null;
    const e = this._edge(id), V = (x, z) => new THREE.Vector3(x, 0, z);
    this._aim([e.x + 2.6, st.shore.deckY + 2.2, -3.6], [e.x - 0.6, st.shore.deckY + 1.2, 6], 48, { cut: true, push: 0.05, speed: 0.3 });
    if (f) { Figure.setSeated(f, false, { instant: true }); st.walkPath(id, [f.position.clone(), V(e.x * 0.6, 2.4), V(0.4, 9.5)], { speed: 1.35, sit: false }); }
    await this._sleep(3.4);
    if (this.stage) this.stage.leaveNow(id);
  }

  /* Somebody in a boat, hearing it. Nearest boat, both faces. */
  _afloat(caught) {
    const st = this.stage, b = this._b();
    const x = b.boats.filter(q => q.seats.some(id => this._living(id)))[0];
    if (!x) return;
    const a = st.shore.seatAt(x.id, 0), r = a && a.boat;
    if (!r) return;
    const h = r.root.rotation.y, side = r.root.position.x < 0 ? 1 : -1;
    const at = (sx, sz) => [a.pos.x + sx * Math.cos(h) + sz * Math.sin(h), 0, a.pos.z - sx * Math.sin(h) + sz * Math.cos(h)];
    const p = at(side * 2.7, 2.3), l = at(0, 0.6), w = st.shore.waterY;
    this._aim([p[0], w + 1.35, p[2]], [l[0], w + 0.95, l[2]], 44, { cut: true, push: 0.05, speed: 0.25 });
    x.seats.forEach((id) => { const f = st.figureOf(id); if (f) Figure.act(f, caught ? 'gasp' : 'handsFace'); });
  }

  /* ---------------- alone on the water ---------------- */

  async _crossing() {
    const st = this.stage, b = this._b();
    if (b.stage !== 'crossing' && b.stage !== 'done') return;
    Scenes.Drama.end(st, null);
    Scenes.Cine.card(null);
    this._cast(true);
    if (this.music) this.music.section('crossing', { at: 'bar', glide: 1.5 });
    const boat = Boats.boatOf(b, this._me);
    const mine = !!boat && this._living(this._me);
    const other = mine ? Boats.partnerOf(b, this._me) : null;
    if (b.stage === 'crossing') {
      if (mine) {
        st.setCinematic(false);
        Scenes.Cine.bars(false);
        this._lookAtSeat(boat, other);
        st.setSharing(true);
        st.setControls(true);
        const line = ClaudiaLines.line(other ? 'boatsAlone' : 'boatsCoracle', { name: other ? this._nameOf(other) : '' }, Session.state.seed + 3);
        this._card('Out of earshot', other ? 'You and ' + this._nameOf(other) : 'Just you', line || '');
      } else {
        // whoever is not in a boat gets the picture and none of the words
        Scenes.Cine.bars(true);
        const Y = st.shore.deckY;
        this._aim([2.8, Y + 1.7, 0.6], [-1.2, Y + 0.6, -26], 34, { cut: true, push: 0.08, speed: 0.15 });
        this._card('Out of earshot', 'Every boat on its own', 'Whatever they are saying, nobody else can hear it.');
      }
      await this._waitFor(() => this._b().stage !== 'crossing' || Session.state.phase !== 'boats', (Boats.CROSS_SECONDS + 12) * 1000);
      if (!this._alive) return;
    }
    this._card(null);
    st.setSharing(false);
    // and the last of the light
    const Y = st.shore.deckY;
    Scenes.Cine.bars(true);
    this._aim([-3.2, Y + 2.4, 3.2], [1.4, Y + 0.7, -30], 40, { cut: true, push: 0.06, speed: 0.2 });
    await this._say('boatsLanded', {}, null);
    if (!this._alive) return;
    if (this.music && this.music.coda) this.music.coda();
    await this._sleep(0.8);
  }

  _lookAtSeat(boat, other) {
    const st = this.stage, k = boat.seats.indexOf(this._me);
    const s = st.shore.seatAt(boat.id, Math.max(0, k));
    if (!s) return;
    st.rig.yaw = s.ry + Math.PI;
    st.rig.pitch = other ? -0.04 : 0;
  }

  // the small print over the crossing: who you are with, and how long
  _card(kicker, title, sub) {
    let el = this._crossEl;
    if (!kicker) { if (el) { el.classList.remove('on'); const x = el; setTimeout(() => x.remove(), 700); this._crossEl = null; } return; }
    if (!el) {
      el = this._crossEl = document.createElement('div');
      el.className = 'bt-cross';
      document.body.appendChild(el);
    }
    el.innerHTML = '<small>' + castleEsc(kicker) + '</small><b>' + castleEsc(title) + '</b><p>' + castleEsc(sub) + '</p><i></i>';
    void el.offsetWidth;
    el.classList.add('on');
  }

  async _verdict() {
    const o = await Exposed.outcome(8000);
    if (!this._alive || !o) return;
    Scenes.Drama.end(this.stage, null);
    Scenes.Cine.card(null);
    if (this.music) {
      const V = Music.verdictCue(o);
      this.music.stop(1.6);
      this.music = Music.finale(Music.dayMusic(Session.state.seed, Session.state.day));
      this.music.stinger(V.sting);
      this.music.section(V.section, { at: 'bar', glide: 2 });
    }
    const Y = this.stage.shore.deckY;
    this._aim([-3.2, Y + 2.4, 3.2], [1.4, Y + 0.9, -30], 42, { cut: true, push: 0.06, speed: 0.2 });
    await this._say('traitorsGone', {}, null);
    if (!this._alive) return;
    const set = o.role === 'traitor' ? (o.won ? 'wonTraitor' : 'lostTraitorCaught') : (o.won ? 'wonFaithful' : 'lostBurned');
    await this._say(set, { pot: U.money(o.pot) }, null);
    if (!this._alive) return;
    Voice.clear();
    Show.showVerdict(o);
  }

  /* ---------------- where people are ---------------- */

  // the seat you are in, for the camera: null on your feet
  _mount() {
    if (this._dead || !this.stage) return null;
    const b = this._b(), x = Boats.boatOf(b, this._me);
    if (!x || !this._living(this._me)) {
      if (this._wasIn) this._ashoreAgain();
      return null;
    }
    // just in: sitting down turns you to whoever you sat down with
    if (this._wasIn !== x.id) this._lookAtSeat(x, Boats.partnerOf(b, this._me));
    this._wasIn = x.id;
    const s = this.stage.shore.seatAt(x.id, x.seats.indexOf(this._me));
    return s ? { pos: s.pos, ry: s.ry, eye: 1.0 } : null;
  }
  _ashoreAgain() {
    const r = this.stage.shore.boats.get(this._wasIn);
    this._wasIn = null;
    const x = r ? r.root.position.x : 0;
    this.stage.placeMe(new THREE.Vector3(x, 0, -0.7), new THREE.Vector3(x * 0.4, 0, 6));
  }

  /* One figure, once a frame: in a boat, at the edge, or on its feet. */
  _place(f, dt) {
    const st = this.stage, id = f.userData.playerId, b = this._b();
    if (!st || !b) return null;
    const seat = st.seats.find(s => s.id === id);
    const x = Boats.boatOf(b, id);
    if (x) return this._aboard(f, x, x.seats.indexOf(id), seat, dt);
    if (this._board.has(id)) {
      // out of it again: back on the boards by the boat
      const was = this._board.get(id);
      this._board.delete(id);
      if (seat) seat.aboard = false;
      const r = st.shore.boats.get(was.boat), px = r ? r.root.position.x + 0.5 : 0;
      Figure.stopAct(f, 'row');
      Figure.setSeated(f, false, { instant: true });
      f.position.set(px, st.shore.deckY, -0.7);
      f.rotation.y = 0;
      this._at.set(id, { x: px, z: -0.7 });
    }
    const p = Session.playerById(id);
    if (this._lined && (b.ashore || []).indexOf(id) >= 0) {
      const e = this._edge(id);
      f.userData.lookTo = null;
      const moving = this._walkTo(f, id, e.x, e.z, dt, 2.2);
      if (!moving) {
        // out at the boats, until it is their turn to turn round
        const want = this._turned === id ? Math.PI : Math.PI + (e.x > 0.3 ? 0.10 : -0.10);
        f.rotation.y = U.angLerp(f.rotation.y, want, 1 - Math.exp(-4 * dt));
        f.userData.lookTo = this._turned === id ? st.camera.position : new THREE.Vector3(e.x * 0.5, 1.4, -30);
      }
      if (seat) seat.pos.copy(f.position);
      return 'walk';
    }
    if (f.userData.local) { f.position.copy(st.rig.pos); f.rotation.y = st.rig.yaw + Math.PI; return 'walk'; }
    if (!p || !BoatsBots.isAI(p)) { this._handOut(f, id); return null; }        // a person: the stage draws them where they say they are
    return this._stroll(f, id, seat, dt);
  }

  _aboard(f, x, k, seat, dt) {
    const st = this.stage, id = f.userData.playerId, s = st.shore.seatAt(x.id, k);
    if (!s) return null;
    let g = this._board.get(id);
    if (!g || g.boat !== x.id || g.seat !== k) {
      g = { boat: x.id, seat: k, k: g || this._castAt !== undefined ? 1 : 0, from: f.position.clone() };
      this._board.set(id, g);
      if (seat) seat.aboard = true;
      Figure.reachTo(f, null);
      Figure.setLocomotion(f, 0, 0);
      Figure.setSeated(f, true, Object.assign({ instant: g.k >= 1 }, st.shore.seatOpts));
    }
    g.k = Math.min(1, g.k + dt / 0.9);
    const u = U.smoothstep(0, 1, g.k);
    f.position.lerpVectors(g.from, s.pos, u);
    if (g.k < 1) f.position.y += Math.sin(u * Math.PI) * 0.22;
    f.rotation.y = g.k < 1 ? U.angLerp(f.rotation.y, s.ry, 1 - Math.exp(-6 * dt)) : s.ry;
    if (seat) seat.pos.copy(f.position);
    // on the oars, in time with them
    const stroke = s.boat.stroke;
    if (k === 0 && stroke >= 0 && stroke < 0.06 && this._hasRow() && !this._busy(f)) Figure.act(f, 'row');
    // at each other; or, with nobody else in it, at where it is going
    const other = this._b().boats.find(q => q.id === x.id).seats.find(o => o !== id);
    const of = other && st.figureOf(other);
    const seen = other && other === this._me && !st.cinematic ? st.camera.position : of ? of.position : null;
    f.userData.lookTo = seen ? new THREE.Vector3(seen.x, s.pos.y + 0.9, seen.z) : null;
    return 'seat';
  }
  _busy(f) { const A = f.userData.anim; return !!A && A.acts.some(a => !a.out); }
  _hasRow() { return typeof FigureClips !== 'undefined' && !!FigureClips.ACTS.row; }

  // a hand held out, toward whoever it is held out to
  _handOut(f, id) {
    const to = this._b().asks[id], live = Boats.live(this._b());
    const at = live && to ? this._whereIs(to) : null;
    const near = at && Math.hypot(at.x - f.position.x, at.z - f.position.z) < 4;
    Figure.reachTo(f, near ? new THREE.Vector3(at.x, this.stage.shore.deckY + 1.05, at.z) : null);
    return at;
  }
  _whereIs(id) {
    if (id === this._me && !this.stage.cinematic) return this.stage.rig.pos;
    const f = this.stage.figureOf(id);
    return f ? f.position : null;
  }

  /* An AI on its feet. Whoever it is asking is who it stands beside;
     asked, it turns to them; otherwise it keeps to its own bit of quay. */
  _stroll(f, id, seat, dt) {
    const st = this.stage, b = this._b(), at = this._at.get(id) || { x: 0, z: 4 };
    let tx = seat.home.x, tz = seat.home.z, look = null;
    const asked = Object.keys(b.asks).find(k => b.asks[k] === id);
    const target = this._handOut(f, id);
    if (Boats.live(b)) {
      if (b.stayed.indexOf(id) >= 0) {
        const c = st.shore.chestAt;
        tx = c.x + 0.4 + 0.7 * b.stayed.indexOf(id); tz = c.z + 1.0; look = st.claudiaPos;
      } else if (target) {
        // beside them, on this side of them, and never off the boards
        const dx = f.position.x - target.x, dz = f.position.z - target.z, d = Math.hypot(dx, dz) || 1;
        const gap = target.z < -1.5 ? 0 : 1.25;
        tx = target.x + dx / d * gap; tz = Math.max(-1.05, target.z + dz / d * gap); look = target;
      } else if (asked) { tx = at.x; tz = at.z; look = this._whereIs(asked); }
      else if (b.stage === 'call') {
        // nobody has them: down to the edge, looking along the boats
        const r = st.shore.boats.get('coracle');
        tx = r ? r.root.position.x - 0.9 + (seat.home.x % 1) * 0.5 : seat.home.x * 0.8; tz = -0.8; look = null;
      } else {
        // a slow turn about the place, each on their own clock
        const p = this._t * 0.11 + seat.home.x * 1.7;
        tx += Math.sin(p) * 1.3; tz = Math.max(0.4, tz - 1.2 + Math.cos(p * 0.8) * 0.9);
      }
    }
    this._walkTo(f, id, tx, tz, dt, b.stage === 'call' ? 2.6 : 1.9);
    const to = look || (Boats.live(b) ? null : st.claudiaPos);
    f.userData.lookTo = to ? new THREE.Vector3(to.x, st.shore.deckY + 1.5, to.z) : null;
    if (!f.userData.paceNow && to) {
      f.rotation.y = U.angLerp(f.rotation.y, Math.atan2(to.x - f.position.x, to.z - f.position.z), 1 - Math.exp(-4 * dt));
    }
    if (seat) seat.pos.copy(f.position);
    return 'walk';
  }

  /* A step toward somewhere, round the chest and the posts and other
     people. True while there is still a way to go. */
  _walkTo(f, id, tx, tz, dt, speed) {
    const st = this.stage, at = this._at.get(id) || { x: f.position.x, z: f.position.z };
    this._at.set(id, at);
    const dx = tx - at.x, dz = tz - at.z, d = Math.hypot(dx, dz);
    let vx = 0, vz = 0;
    if (d > 0.12) { const v = Math.min(speed, d * 2.4); vx = dx / d * v; vz = dz / d * v; }
    const push = (x, z, r) => {
      const ox = at.x - x, oz = at.z - z, o = Math.hypot(ox, oz);
      if (o >= r || o < 1e-4) return;
      const k = (r - o) / r * 3.2;
      vx += ox / o * k + (d > 0.12 ? -oz / o * k * 0.6 : 0); vz += oz / o * k + (d > 0.12 ? ox / o * k * 0.6 : 0);
    };
    for (const q of st.shore.blockers) push(q.pos.x, q.pos.z, q.r + 0.35);
    push(st.claudiaPos.x, st.claudiaPos.z, 0.8);
    for (const s of st.seats) {
      if (s.id === id || s.aboard) continue;
      const w = this._whereIs(s.id);
      if (w) push(w.x, w.z, 0.75);
    }
    at.x += vx * dt; at.z += vz * dt;
    at.x = U.clamp(at.x, -9.6, 9.6); at.z = U.clamp(at.z, -1.15, 8);
    f.position.set(at.x, st.land.heightAt(at.x, at.z), at.z);
    const v = Math.hypot(vx, vz);
    f.userData.pace = U.damp(f.userData.pace || 0, v, 8, dt);
    const moving = f.userData.paceNow = f.userData.pace > 0.25;
    Figure.setLocomotion(f, moving ? f.userData.pace : 0, 0);
    if (moving && v > 0.05) f.rotation.y = U.angLerp(f.rotation.y, Math.atan2(vx, vz), 1 - Math.exp(-7 * dt));
    return d > 0.25;
  }

  /* ---------------- what has happened ---------------- */

  // each boat's own lamp: dark, half, burning
  _loads() {
    const b = this._b();
    if (!this.stage || !this.stage.shore) return;
    b.boats.forEach(x => this.stage.shore.setLoad(x.id, x.cap === 1 ? (x.seats.length ? 1 : b.stage === 'call' ? 0.8 : 0.12)
      : x.seats.length >= x.cap ? 1 : x.seats.length ? 0.5 : 0.16));
  }

  onEvent(e) {
    super.onEvent(e);
    if (e.type !== 'boat' || !this.stage) return;
    this._loads();
    const N = (id) => this._nameOf(id), me = this._me, st = this.stage;
    if (e.kind === 'call') { this._lastCall(false); this._say2(null, 'Twenty seconds. Get in a boat.', 'red'); return; }
    if (e.kind === 'ask') {
      if (e.b === me) { AudioBus.play('bl-ask'); Input.haptic(35); this._say2(e.a, N(e.a) + ' is holding out a hand to you', 'gold'); }
      return;
    }
    if (e.kind === 'pair') {
      AudioBus.play('bl-board');
      const mine = e.a === me || e.b === me;
      (e.out || []).forEach((o) => {
        const by = o.by, to = by === e.a ? e.b : e.a;
        const f = st.figureOf(o.id);
        if (f) { this._later(0.4, () => Figure.act(f, 'handsFace')); st.setMood(o.id, 'nervous'); }
        if (o.id === me) this._dumped(by, to);
        else this._say2(o.id, N(by) + (by === me ? ' have' : ' has') + ' left ' + N(o.id) + ' for ' + (to === me ? 'you' : N(to)), 'red');
      });
      if (!(e.out || []).length || mine) this._say2(e.a, N(e.a) + ' and ' + (e.b === me ? 'you' : N(e.b)) + ' have the ' + this._boatName(e.boat), mine ? 'green' : '');
      if (mine) { Input.haptic(50); AudioBus.play('coin'); }
      return;
    }
    if (e.kind === 'out') {
      AudioBus.play('bl-board');
      if (e.c === me) this._dumped(e.a, null);
      else this._say2(e.a, N(e.a) + (e.a === me ? ' have' : ' has') + ' climbed out' + (e.c ? ' on ' + N(e.c) : ''), 'red');
      return;
    }
    if (e.kind === 'grab') {
      AudioBus.play('bl-board');
      this._say2(e.a, N(e.a) + (e.a === me ? ' have' : ' has') + ' got the coracle', e.a === me ? 'green' : '');
      return;
    }
    if (e.kind === 'took') {
      AudioBus.play('coin'); AudioBus.play('bl-ask');
      if (this.music) this.music.stinger('twist');
      const f = st.figureOf(e.a);
      if (f) Figure.act(f, 'headDown');
      this._say2(e.a, N(e.a) + ' took ' + U.money(this._b().money) + '. ' + (e.a === me ? 'You are' : 'They are') + ' staying', 'gold');
      if (e.c === me) this._dumped(e.a, null);
      return;
    }
    if (e.kind === 'full' && (e.a === me || e.b === me)) this._say2(null, 'Every boat is taken. Somebody has to climb out.', 'red');
    if (e.kind === 'wait' && (e.a === me || e.b === me)) this._say2(null, 'Give it a moment, then try again.', '');
  }
  _boatName(id) { const x = this._b().boats.find(q => q.id === id); return x ? x.name : 'boat'; }

  // left, by somebody, for somebody: it ought to hurt
  _dumped(by, to) {
    AudioBus.play('bl-left');
    Input.haptic(120);
    if (this.stage && this.stage.shake) this.stage.shake(0.4);
    if (typeof Titles !== 'undefined') {
      Titles.slam(this._nameOf(by).toUpperCase() + ' LEFT YOU', { kicker: to ? 'For ' + this._nameOf(to) : 'You are on the shore', tone: 'blood', hold: 1.3 });
    }
    this._say2(by, this._nameOf(by) + ' left you' + (to ? ' for ' + this._nameOf(to) : ''), 'red');
  }

  /* ---------------- the board, the clock and the prompt ---------------- */

  _hudUp() {
    if (this._dom || typeof document === 'undefined') return;
    const b = this._b(), root = document.createElement('div');
    root.className = 'tk-hud bt-hud' + (Input.isTouch ? ' touch' : '');
    root.innerHTML = `
      <div class="tk-top">
        <div class="tk-clock"><i class="tk-clock-ring"></i><span>1:00</span></div>
        <div class="bt-sum"><b></b><small></small></div>
      </div>
      <div class="bt-you"></div>
      <div class="bt-board"><h4>THE BOATS</h4><ul></ul><div class="bt-shore"><small>ON THE SHORE</small><p></p></div></div>
      <div class="bt-feed"></div>
      <div class="tk-prompt"><div class="tk-ring"></div><span class="tk-prompt-text"></span></div>
      <div class="tk-touch"><button class="tk-use" type="button" data-kbd="E">HAND</button><button class="poison tk-poison" type="button" data-kbd="F">STAY</button></div>`;
    document.body.appendChild(root);
    const q = (sel) => root.querySelector(sel);
    this._dom = { root, clock: q('.tk-clock span'), clockBox: q('.tk-clock'), ring: q('.tk-clock-ring'),
      sum: q('.bt-sum b'), sumNote: q('.bt-sum small'), you: q('.bt-you'), list: q('.bt-board ul'), shore: q('.bt-shore p'),
      board: q('.bt-board'), feed: q('.bt-feed'), prompt: q('.tk-prompt'), promptText: q('.tk-prompt-text'), use: q('.tk-use'), poison: q('.tk-poison') };
    if (this._dead) root.classList.add('dead');
    const hold = (btn, key) => {
      btn.addEventListener('pointerdown', (e) => { e.preventDefault(); this._touchHeld.add(key); });
      const up = () => this._touchHeld.delete(key);
      btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up); btn.addEventListener('pointerleave', up);
    };
    hold(this._dom.use, 'interact');
    hold(this._dom.poison, 'poison');
    this._faces = new Map();
    this._boardKey = null;
    void b;
    this._paint();
  }

  _hudDown() {
    this._hold = null;
    if (!this._dom) return;
    this._dom.root.remove();
    this._dom = null;
    this._prompt = '';
  }

  // a face, taken once and moved about after that
  _faceEl(id) {
    const p = Session.playerById(id);
    let c = this._faces.get(id);
    if (!c) {
      c = document.createElement('canvas');
      c.width = c.height = 48;
      if (p && p.look && typeof Portrait !== 'undefined') Portrait.into(c, p.look, 'head');
      this._faces.set(id, c);
    }
    const w = document.createElement('span');
    w.className = 'bt-face' + (p && p.local ? ' you' : '') + (this._b().stayed.indexOf(id) >= 0 ? ' took' : '');
    w.appendChild(c);
    const n = document.createElement('em');
    n.textContent = p ? (p.local ? 'You' : p.name) : '';
    w.appendChild(n);
    return w;
  }

  _paint() {
    const d = this._dom, b = this._b();
    if (!d) return;
    const now = Date.now(), left = Math.max(0, Math.ceil((b.endsAt - now) / 1000));
    const text = b.stage === 'waiting' ? '…' : Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
    if (d.clock.textContent !== text) {
      d.clock.textContent = text;
      if (b.stage === 'call' && left <= 10 && left > 0) AudioBus.play('bl-tick', { last: left <= 3 });
    }
    d.clockBox.classList.toggle('bell', b.stage === 'call');
    d.ring.style.setProperty('--p', U.clamp((b.endsAt - now) / 1000 / Math.max(1, b.seconds), 0, 1).toFixed(3));
    d.root.classList.toggle('red', b.stage === 'call');

    const living = Session.alive().map(p => p.id);
    const key = JSON.stringify([b.stage, b.boats.map(x => x.seats), b.stayed, b.asks, living.length]);
    if (key === this._boardKey) return;
    this._boardKey = key;
    const free = b.boats.reduce((n, x) => n + (x.cap === 1 && b.stage !== 'call' ? 0 : x.cap - x.seats.length), 0);
    const ashore = living.filter(id => !Boats.boatOf(b, id) && b.stayed.indexOf(id) < 0);
    d.sum.textContent = free ? free + (free === 1 ? ' seat' : ' seats') + ' left' : 'No seats left';
    d.sumNote.textContent = ashore.length ? ashore.length + ' still on the shore' : 'everybody is spoken for';
    d.list.innerHTML = '';
    for (const x of b.boats) {
      const li = document.createElement('li');
      li.className = (x.seats.length >= x.cap ? 'full' : '') + (x.cap === 1 ? ' one' : '') + (x.cap === 1 && b.stage !== 'call' && !x.seats.length ? ' tied' : '')
        + (x.seats.indexOf(this._me) >= 0 ? ' mine' : '');
      li.innerHTML = '<i class="bt-lamp"></i><span class="bt-name">' + castleEsc(x.name) + '</span>';
      const seats = document.createElement('span');
      seats.className = 'bt-seats';
      for (let k = 0; k < x.cap; k++) {
        if (x.seats[k]) seats.appendChild(this._faceEl(x.seats[k]));
        else { const e = document.createElement('span'); e.className = 'bt-empty'; e.textContent = x.cap === 1 && b.stage !== 'call' ? 'tied up' : 'empty'; seats.appendChild(e); }
      }
      li.appendChild(seats);
      d.list.appendChild(li);
    }
    d.shore.innerHTML = '';
    ashore.concat(b.stayed.filter(id => living.indexOf(id) >= 0)).forEach(id => d.shore.appendChild(this._faceEl(id)));
    if (!d.shore.firstChild) d.shore.textContent = 'Nobody';

    // you, in one line
    let you = '', tone = '';
    if (!this._dead) {
      const mine = Boats.boatOf(b, this._me), other = Boats.partnerOf(b, this._me);
      const asking = Object.keys(b.asks).filter(k => b.asks[k] === this._me);
      if (b.stayed.indexOf(this._me) >= 0) { you = 'You took the money. You are staying on the shore.'; tone = 'gold'; }
      else if (mine) { you = other ? 'You have a seat with ' + this._nameOf(other) + (asking.length ? ' — ' + this._nameOf(asking[0]) + ' wants you too' : '') : 'You have the coracle to yourself'; tone = 'green'; }
      else if (asking.length) { you = asking.map(id => this._nameOf(id)).join(' and ') + (asking.length > 1 ? ' want' : ' wants') + ' to row with you'; tone = 'gold'; }
      else { you = 'You do not have a seat'; tone = 'red'; }
    } else you = 'You can only watch';
    d.you.textContent = you;
    d.you.className = 'bt-you ' + tone;
  }

  // what just happened, for a few seconds
  _say2(id, text, tone) {
    const d = this._dom;
    if (!d) return;
    const p = document.createElement('p');
    p.className = tone || '';
    p.textContent = text;
    d.feed.appendChild(p);
    while (d.feed.children.length > 4) d.feed.removeChild(d.feed.firstChild);
    setTimeout(() => { p.classList.add('off'); setTimeout(() => p.remove(), 500); }, 5200);
  }

  _setPrompt(html, cls) {
    const d = this._dom;
    if (!d) return;
    if (!html) {
      if (this._prompt) { d.prompt.classList.remove('on'); this._prompt = ''; }
      return;
    }
    const key = (cls || '') + '|' + html;
    if (key === this._prompt) return;
    this._prompt = key;
    d.promptText.innerHTML = html;
    d.prompt.className = 'tk-prompt on' + (cls ? ' ' + cls : '');
  }

  /* Who you are looking at, near enough to take a hand: a step away on
     your feet, or across the water from one of the boats. Once picked
     they stay picked while they are roughly in front of you. */
  _facing(dt) {
    const st = this.stage, b = this._b(), at = st.rig.pos, yaw = st.rig.yaw;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), inBoat = !!Boats.boatOf(b, this._me);
    const score = (id) => {
      const f = st.figureOf(id);
      if (!f || id === this._me || !this._living(id) || b.stayed.indexOf(id) >= 0) return null;
      const dx = f.position.x - at.x, dz = f.position.z - at.z, dd = Math.hypot(dx, dz);
      const far = inBoat || Boats.boatOf(b, id) ? BoatsScene.CALL_REACH : BoatsScene.REACH;
      if (dd > far + 0.4 || dd < 0.01) return null;
      return { dd, dot: (dx * fx + dz * fz) / dd, far };
    };
    if (this._who) {
      const sc = score(this._who);
      if (sc && sc.dot > 0.55) { this._whoT = 0.35; return this._who; }
      this._whoT -= dt;
      if (this._whoT > 0 && sc) return this._who;
      this._who = null;
    }
    let best = null, bd = 0;
    for (const p of Session.alive()) {
      const sc = score(p.id);
      if (!sc || sc.dd > sc.far || sc.dot < 0.72) continue;
      const v = sc.dot * 2 - sc.dd / sc.far;
      if (v > bd) { bd = v; best = p.id; }
    }
    if (best) { this._who = best; this._whoT = 0.35; }
    return best;
  }

  /* Everything there is to do, and there are two keys for it: E is
     yes, F is leaving. */
  _interact(dt) {
    const d = this._dom, b = this._b(), st = this.stage;
    if (!d) return;
    d.root.classList.toggle('touch', !!Input.isTouch);
    if (this._dead || !Boats.live(b) || !this._living(this._me) || st.cinematic || b.stayed.indexOf(this._me) >= 0) {
      this._setPrompt(''); this._hold = null; d.use.classList.remove('ready'); d.poison.hidden = true; return;
    }
    const want = (key) => Input.held(key) || this._touchHeld.has(key);
    const mine = Boats.boatOf(b, this._me), at = st.rig.pos, now = Date.now();
    const rows = [];
    let yes = null, no = null;

    const who = this._facing(dt);
    const cor = st.shore.boats.get('coracle'), cb = b.boats.find(x => x.cap === 1);
    if (b.stage === 'call' && !mine && cb && !cb.seats.length && cor
        && Math.hypot(cor.root.position.x - at.x, -1.2 - at.z) < 2.1) {
      yes = { key: 'grab', secs: 0.5, send: { type: 'boatGrab' }, text: 'Hold to take the coracle' };
    } else if (who && Boats.partnerOf(b, this._me) !== who) {
      const n = castleEsc(this._nameOf(who)), theirs = b.asks[who] === this._me, sent = b.asks[this._me] === who;
      const with1 = Boats.partnerOf(b, who), leave = mine && mine.cap === 2 ? ' and leave ' + castleEsc(this._nameOf(Boats.partnerOf(b, this._me) || '')) : '';
      if (theirs) yes = { key: 'ask' + who, secs: BoatsScene.HOLD, send: { type: 'boatAsk', targetId: who }, text: 'Hold to take ' + n + '’s hand' + leave };
      else if (sent) rows.push(['', 'Your hand is out to ' + n + '. Talk them round']);
      else yes = { key: 'ask' + who, secs: BoatsScene.HOLD, send: { type: 'boatAsk', targetId: who },
                   text: 'Hold to ask ' + n + (with1 ? ' to leave ' + castleEsc(this._nameOf(with1)) + ' for you' : ' to row with you') };
    }
    const c = st.shore.chestAt;
    if (mine) no = { key: 'out', secs: BoatsScene.OUT_HOLD, send: { type: 'boatOut' }, label: 'OUT', wait: mine.cap === 2 && mine.until > now,
                     text: 'Hold to climb out' };
    else if (b.money > 0 && b.stayed.length < b.left && Math.hypot(c.x - at.x, c.z - at.z) < 2.0) {
      no = { key: 'stay', secs: BoatsScene.STAY_HOLD, send: { type: 'boatStay' }, label: 'STAY',
             text: 'Hold to take ' + U.money(b.money) + ' and leave the game' };
    }
    if (no && no.wait) no = null;
    if (yes) rows.push(['E', yes.text]);
    if (no) rows.push(['F', no.text]);
    d.use.classList.toggle('ready', !!yes);
    d.poison.hidden = !no;
    if (no && d.poison.textContent !== no.label) d.poison.textContent = no.label;

    this._cool = Math.max(0, this._cool - dt);
    const pick = want('interact') ? yes : want('poison') ? no : null;
    if (!pick || this._cool > 0) this._hold = null;
    else {
      if (!this._hold || this._hold.key !== pick.key) this._hold = { key: pick.key, t: 0 };
      this._hold.t += dt;
      if (this._hold.t >= pick.secs) {
        Net.send(Object.assign({ playerId: this._me }, pick.send));
        AudioBus.play('ui-click');
        this._hold = null;
        this._cool = 0.7;
      }
    }
    d.prompt.style.setProperty('--p', this._hold && pick ? Math.min(1, this._hold.t / pick.secs).toFixed(3) : '0');
    this._setPrompt(rows.map(r => (r[0] ? '<kbd>' + r[0] + '</kbd> ' : '') + r[1]).join('<em></em>'), no && !yes ? 'poison' : '');
  }

  /* ---------------- the frame ---------------- */

  update(dt) {
    this._t += dt;
    super.update(dt);
    const st = this.stage;
    if (!st) return;
    if (this._dom) { this._interact(dt); this._paint(); }
    if (this._crossEl) {
      const b = this._b(), bar = this._crossEl.lastElementChild;
      if (bar) bar.style.setProperty('--p', U.clamp((b.endsAt - Date.now()) / 1000 / Boats.CROSS_SECONDS, 0, 1).toFixed(3));
    }
    // the water, always; and the oars of the nearest boat, once they are pulling
    this._lap = (this._lap === undefined ? 1 : this._lap) - dt;
    if (this._lap <= 0) { this._lap = 2.6 + Math.random() * 2.4; AudioBus.play('bl-lap', { bus: 'ambience' }); }
    if (this._castAt !== undefined) {
      const boats = [...st.shore.boats.values()].filter(r => r.stroke >= 0);
      const mine = !this._dead && Boats.boatOf(this._b(), this._me);
      const r = (mine && st.shore.boats.get(mine.id)) || boats[0];
      if (r) {
        if (r.stroke >= 0 && r.stroke < (this._stroke || 0)) {
          const far = r.root.position.distanceTo(st.camera.position);
          if (far < 45) AudioBus.play('bl-oar', { k: U.clamp(1.25 - far / 38, 0.12, 1) });
        }
        this._stroke = r.stroke;
      }
    }
  }

  outro() {
    if (!this.stage || !this._alive) return Promise.resolve();
    this._dim = SceneOutro.dim(this.stage, 1.1, 0.25);
    return this._dim.done;
  }

  dispose() {
    if (this._timers) { this._timers.forEach(clearTimeout); this._timers.clear(); }
    if (typeof BoatsBots !== 'undefined') BoatsBots.stop();
    this._hudDown();
    if (this._crossEl) { this._crossEl.remove(); this._crossEl = null; }
    super.dispose();
  }
}

/* ---------------- what it sounds like ---------------- */
if (typeof AudioBus !== 'undefined' && AudioBus.define) {
  const noise = (ctx, len, shape) => {
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * shape(i / d.length);
    const src = ctx.createBufferSource(); src.buffer = buf; return src;
  };
  const through = (ctx, dest, src, type, hz, q, gain) => {
    const f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = type; f.frequency.value = hz; f.Q.value = q; g.gain.value = gain;
    src.connect(f); f.connect(g); g.connect(dest); return { f, g };
  };
  const partials = (ctx, dest, t, list, decay, gain) => list.forEach(([hz, k], i) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = hz;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain * k, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay / (1 + i * 0.45));
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + decay + 0.1);
  });
  // water against the posts: one slap and the wash after it
  AudioBus.define('bl-lap', (ctx, dest) => {
    const t = ctx.currentTime, n = noise(ctx, 1.6, u => Math.sin(Math.PI * Math.pow(u, 0.45)) * (1 - u));
    const a = through(ctx, dest, n, 'bandpass', 520 + Math.random() * 260, 0.8, 0.16);
    a.f.frequency.setValueAtTime(420, t); a.f.frequency.exponentialRampToValueAtTime(900, t + 0.3); a.f.frequency.exponentialRampToValueAtTime(320, t + 1.5);
    n.start(t);
  });
  // a pull: the rowlock creaks, the blade goes in, the drips after
  AudioBus.define('bl-oar', (ctx, dest, o = {}) => {
    const t = ctx.currentTime, k = o.k === undefined ? 1 : o.k;
    const c = ctx.createOscillator(), cg = ctx.createGain(), cf = ctx.createBiquadFilter();
    c.type = 'sawtooth'; c.frequency.setValueAtTime(94, t); c.frequency.linearRampToValueAtTime(71, t + 0.34);
    cf.type = 'bandpass'; cf.frequency.value = 640; cf.Q.value = 5;
    cg.gain.setValueAtTime(0.0001, t); cg.gain.exponentialRampToValueAtTime(0.10 * k, t + 0.05); cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
    c.connect(cf); cf.connect(cg); cg.connect(dest); c.start(t); c.stop(t + 0.4);
    const n = noise(ctx, 1.15, u => Math.sin(Math.PI * Math.pow(u, 0.35)) * Math.pow(1 - u, 1.4));
    const a = through(ctx, dest, n, 'bandpass', 700, 0.7, 0.34 * k);
    a.f.frequency.setValueAtTime(1300, t + 0.12); a.f.frequency.exponentialRampToValueAtTime(420, t + 1.1);
    n.start(t + 0.12);
    [1.45, 1.62, 1.86].forEach((at, i) => partials(ctx, dest, t + at, [[1500 + i * 340 + Math.random() * 200, 1]], 0.07, 0.022 * k));
  });
  // the bell on the quay: struck twice, a boat's bell and not a church's
  AudioBus.define('bl-bell', (ctx, dest) => {
    const t = ctx.currentTime, B = [[466, 1], [932, 0.55], [1128, 0.5], [1560, 0.32], [2180, 0.2]];
    [0, 0.42, 1.5, 1.92].forEach((at, i) => partials(ctx, dest, t + at, B, 2.6, i > 1 ? 0.10 : 0.16));
  });
  AudioBus.define('bl-tick', (ctx, dest, o = {}) => partials(ctx, dest, ctx.currentTime, [[o.last ? 932 : 699, 1], [o.last ? 2796 : 2097, 0.3]], o.last ? 0.5 : 0.16, 0.10));
  AudioBus.define('bl-ask', (ctx, dest) => { const t = ctx.currentTime; partials(ctx, dest, t, [[587, 1], [1174, 0.3]], 0.5, 0.09); partials(ctx, dest, t + 0.12, [[784, 1], [1568, 0.3]], 0.7, 0.09); });
  AudioBus.define('bl-left', (ctx, dest) => { const t = ctx.currentTime; partials(ctx, dest, t, [[220, 1], [233, 0.9], [110, 0.8]], 1.4, 0.14); partials(ctx, dest, t + 0.16, [[165, 1], [174.6, 0.9]], 1.8, 0.14); });
  AudioBus.define('bl-lamp', (ctx, dest) => { const t = ctx.currentTime, n = noise(ctx, 0.3, u => Math.sin(Math.PI * u)); through(ctx, dest, n, 'bandpass', 900, 0.8, 0.10); n.start(t); });
  // feet going down into a boat, and the boat not liking it
  AudioBus.define('bl-board', (ctx, dest) => {
    const t = ctx.currentTime;
    [0, 0.24].forEach((at) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(128, t + at); o.frequency.exponentialRampToValueAtTime(62, t + at + 0.12);
      g.gain.setValueAtTime(0.0001, t + at); g.gain.exponentialRampToValueAtTime(0.34, t + at + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + at + 0.2);
      o.connect(g); g.connect(dest); o.start(t + at); o.stop(t + at + 0.25);
    });
    const n = noise(ctx, 0.9, u => Math.sin(Math.PI * Math.pow(u, 0.4)) * (1 - u)); through(ctx, dest, n, 'bandpass', 560, 0.8, 0.20); n.start(t + 0.2);
  });
  // ropes off: four of them, down the length of the quay
  AudioBus.define('bl-rope', (ctx, dest) => {
    const t = ctx.currentTime;
    [0, 0.34, 0.62, 1.0].forEach((at, i) => {
      const n = noise(ctx, 0.34, u => Math.pow(1 - u, 2)); through(ctx, dest, n, 'bandpass', 1500 - i * 190, 1.4, 0.22); n.start(t + at);
      const w = noise(ctx, 0.5, u => Math.sin(Math.PI * Math.pow(u, 0.3)) * (1 - u)); through(ctx, dest, w, 'bandpass', 640, 0.8, 0.16); w.start(t + at + 0.24);
    });
  });
}

/* ------------------------------------------------------------------
   roundtable.js — the round table.

   The chamber behind the hall, a ring of chairs, a table with a brass
   inlay and candles round it, and Claudia at the head. This is where
   the programme happens: straight from breakfast, with the chair the
   poison emptied still warm and yesterday's hand-overs in every
   notebook.

     gather   everybody comes in and takes their own seat
     expose   a Traitor who never used the poison is named, and goes —
              that is the day's banishment, and there is no vote
     talk     every microphone open; the day's jobs are up; the host's
              moderator listens until everybody has had their say and
              the room falls quiet, and then Claudia calls it
     slates   everybody writes a name; then one by one, round the
              table, the slates are turned and the names said out loud
     tie      a tie is voted again between the tied; tied twice and
              the castle draws (tie-draw.js: DEADLOCK, a drumroll, a
              wheel of faces that runs down, and the name)
     banish   the banished get a few seconds to speak, then say what
              they were — and the room finds out if it was right

   And then back to work, or to the fire when the table is small
   enough. If the last Traitor has just gone, there is no more game to
   play and the verdict comes up here.
------------------------------------------------------------------ */
class RoundtableScene extends CastleScene {

  /* The table's last shot is the chair somebody has just left. */
  _outroShot() {
    const f = Session.state.finale;
    const gone = f && f.burned && f.burned.length ? f.burned[f.burned.length - 1] : null;
    return gone && this.stage.seats.some(s => s.id === gone.id) ? 'on:' + gone.id : 'table';
  }

  stageOptions() {
    const s = Session.state;
    this._seatedAtStart = false;
    return {
      seed: s.seed + 977 * (s.day + 1),
      hour: 'morning',
      room: 'round',
      dress: 'table',
      seated: true,
      players: Session.alive().slice().sort((a, b) => a.seat - b.seat),
    };
  }

  build() {
    const view = super.build();
    /* Everybody starts at the door and walks to their own chair; the
       others walk in around you. A spectator stands back by the wall. */
    const me = Session.state.players.find(p => p.local);
    this._spectator = !me || !me.alive;
    this.stage.setSeated(false);
    if (!this._spectator) {
      this.stage.rig.pos.set(0, 0, 7.2);
      this.stage.rig.yaw = 0;
      this.stage.setWalk(true);
    }
    this.stage.figures.forEach(f => { if (f) f.userData.hidden = true; });
    return view;
  }

  async drive() {
    // a fourth up from home: the table is not the castle, and it is not the fire
    this.music = Music.roundtable(Music.sceneMusic('table', Session.state.seed, Session.state.day));
    this._quietCues = false;
    /* She comes in last, through the same door, once they are finding
       their seats — and the title lands as she reaches her place. */
    const st0 = this.stage;
    const enter = st0 && st0.claudiaEnter ? st0.claudiaEnter(new THREE.Vector3(-0.7, 0, 7.6), 1.7) : 0;

    await this._gather();
    if (!this._alive) return;
    if (enter) await this._waitFor(() => !this.stage || !this.stage.claudiaWalking, Math.min(10000, enter * 1000 + 1500));
    if (!this._alive) return;
    if (typeof Titles !== 'undefined') Titles.slam('THE ROUND TABLE', { kicker: 'Day ' + ((Session.state.day | 0) + 1) });
    await Scenes.Drama.still(0.8, { tone: false });
    if (!this._alive) return;

    /* A carrier who never used the poison: Claudia deals with that
       first, and it is the table's banishment for the day. */
    const e = await this._exposure();
    if (!this._alive) return;
    if (e && e.playerId) {
      await Scenes.run(Exposed.beats(this, e, Session.state.seed + Session.state.day), this);
      if (!this._alive || Session.state.phase === 'verdict') return;
      await this._waitFor(() => Session.state.finale.stage === 'done' || Session.state.phase !== 'table', 4000);
      if (!this._alive || Session.state.phase !== 'table') return;
      return this._close();
    }

    // the body breakfast found is the first thing on the table
    const s = Session.state;
    const body = (s.murdered || []).find(m => m.day === s.day);
    // no body, because the shield held: the near-miss is the lead
    const saved = !body && s.breakfast && s.breakfast.day === s.day && s.breakfast.shielded
      ? Session.playerById(s.breakfast.shielded) : null;
    if (saved && saved.alive) await this._say(this._setFor('tableOpenShield', saved), { name: saved.name }, 'claudia');
    else await this._say(body ? 'tableOpenBody' : 'tableOpen', body ? { name: body.name } : {}, 'claudia');
    if (!this._alive) return;
    /* A Traitor caught at the last table had friends at it: she lets the
       room sit with that before anybody argues. */
    const caught = (s.banished || []).find(b => b.day === s.day - 1 && b.role === 'traitor' && !b.exposed);
    if (caught) {
      await Scenes.Drama.still(0.9, { tone: false });
      await this._say('vouchFell', { name: caught.name }, 'claudia');
      if (!this._alive) return;
    }
    // a twist that changes this table is said again before anybody argues
    const tw = typeof Twists !== 'undefined' ? Twists.today(s) : null;
    // the host hid every role: said once, at the first table, before anybody argues
    if (s.hideRoles && !(s.banished || []).some(b => !b.exposed)) await this._say('hiddenRolesTable', {}, 'claudia');
    if (tw === 'sealed' || tw === 'veiled') await this._say(tw === 'sealed' ? 'twistTableSealed' : 'twistTableVeiled', {}, 'claudia');
    else if (tw === 'heavy') {
      const holder = s.shield && s.shield.day === s.day ? Session.playerById(s.shield.id) : null;
      if (holder) await this._say('twistTableHeavy', { name: holder.local ? 'You' : holder.name }, 'claudia');
      else await this._say('twistTableHeavyNone', {}, 'claudia');
    }
    if (!this._alive) return;

    // the argument, with the day's jobs on the board
    RoomUI.showBoard(RoomUI.choreBoard());
    if (this.music) this.music.section('debate', { at: 'bar', glide: 3 });
    /* "The floor is yours" — and she leaves the head of the table and
       walks slowly round behind the chairs for as long as it lasts. */
    if (this.stage && this.stage.claudiaCircle) this.stage.claudiaCircle(true);
    await this._say('tableFloor', {}, null);
    if (!this._alive) return;
    await this._openingQuestion();
    if (!this._alive) return;
    this._courtesy(true);
    const ai = typeof AIDirector !== 'undefined' && AIDirector.active ? AIDirector : null;
    const talkSecs = Session.tableSeconds(Session.alive().length);
    // the argument winds itself up over exactly the time it has
    // the last tables start higher: nobody is settling in any more
    const from = 0.2 + 0.35 * (Session.stakes ? Session.stakes() : 0);
    if (this.music && this.music.setTension) { this.music.setTension(from, 0); this.music.setTension(0.95, talkSecs); }
    await this._discussion(talkSecs, {
      judge: ai && ai.claudiaJudge ? ai.claudiaJudge('table') : undefined,
      extraLevels: ai ? () => ai.levels() : undefined,
      onModerator: ai ? () => ai.discussionStarted('table') : undefined,
    });
    this._courtesy(false);
    RoomUI.hideBoard();
    if (!this._alive) return;
    if (ai) ai.discussionEnded('table');
    // time: back to her place at the head of the table before the slates
    if (this.stage && this.stage.claudiaCircle) {
      this.stage.claudiaCircle(false);
      for (let i = 0; i < 45 && this._alive && this.stage && this.stage.claudiaWalking; i++) await this._sleep(0.2);
      if (!this._alive) return;
    }

    // the slates
    let guard = 0;
    while (this._alive && Session.state.phase === 'table' && guard++ < 6) {
      const f = Session.state.finale;
      if (f.stage === 'name') await this._ballot();
      else if (f.stage === 'names') await this._turnSlates();
      else if (f.stage === 'reveal') await this._banish();
      else break;
    }
    if (!this._alive) return;
    if (Session.state.phase === 'verdict') return this._verdict();
    await this._close();
  }

  /* ---------------- sitting down ----------------
     You are already in your chair; the others come in round the table,
     not through it, and sit. A few seconds, not a procession. */

  async _gather() {
    const st = this.stage;
    const V = (x, z) => new THREE.Vector3(x, 0, z);
    const others = st.seats.filter(seat => !seat.local);
    others.forEach((seat, i) => {
      setTimeout(() => {
        if (!this._alive || !this.stage) return;
        const side = seat.home.x >= 0 ? 1 : -1;
        const a = Math.atan2(seat.home.z, seat.home.x);
        const out = V(Math.cos(a) * 3.5, Math.sin(a) * 3.5);
        st.walkIn(seat.id, V(side * 0.7, 7.6), { via: [V(side * 3.4, 3.2), out], speed: 2.2 });
      }, 150 + i * 260);
    });
    if (!this._spectator && st.mySeat) {
      const mine = st.mySeat;
      st.rig.pos.copy(mine.home);
      st.rig.yaw = Math.atan2(-(0 - mine.home.x), -(0 - mine.home.z));
      st.setSeated(true);
    }
    await this._sleep(2.2 + others.length * 0.26);
    if (!this._alive) return;
    await Scenes.barrier('table-sit-' + Session.state.day);
    // anybody who has not finished walking in is in their chair now
    st.figures.forEach((f, i) => {
      if (!f) return;
      if (f.userData.walk) {
        f.userData.walk = null;
        f.position.copy(st.seats[i].home);
        f.rotation.y = Math.atan2(-st.seats[i].home.x, -st.seats[i].home.z);
        Figure.setSeated(f, true, { instant: true });
      }
      f.userData.hidden = false;
    });
  }

  _exposure() {
    if (Session.state.exposure && Session.state.exposure.checked) return Promise.resolve(Session.state.exposure);
    return new Promise((resolve) => {
      let done = false;
      const finish = (ev) => { if (done) return; done = true; off(); resolve(ev); };
      const off = Net.on((ev) => { if (ev.type === 'expose') finish(ev); });
      this._waits.add(() => finish(null));
      Exposed.request();
      setTimeout(() => finish(Session.state.exposure), 4000);
    });
  }

  /* Some tables she starts herself: one pointed question, to somebody
     the public record singles out — yesterday's shield holder, or the
     last one down to breakfast. Every screen picks the same, from the
     seed and the day; never the first table, and not every one. */
  async _openingQuestion() {
    const s = Session.state;
    if ((s.day | 0) < 1) return;
    const h = (Math.imul(((s.seed | 0) ^ 0x7ab1e) >>> 0, 0x9e3779b1) ^ Math.imul(s.day + 7, 0x85ebca6b)) >>> 0;
    if (h % 5 < 2) return;
    const alive = (id) => { const p = id && Session.playerById(id); return p && p.alive ? p : null; };
    const shield = s.shield && s.shield.day === s.day ? alive(s.shield.id) : null;
    const b = s.breakfast && s.breakfast.day === s.day ? s.breakfast : null;
    const last = b && b.arrived && b.arrived.length ? alive(b.arrived[b.arrived.length - 1]) : null;
    const pickShield = shield && (!last || (h >>> 4) % 2 === 0);
    const who = pickShield ? shield : last;
    if (!who) return;
    await this._say(pickShield ? 'tableAskShield' : 'tableAskLast', { name: who.local ? 'You' : who.name }, 'on:' + who.id);
  }

  /* ---------------- the ballot ---------------- */

  async _ballot() {
    const f = Session.state.finale;
    const revote = f.nameRound > 0;
    if (revote) {
      // the split, played as a stand-off between the tied (tie-draw.js)
      await TieDraw.standoff(this, { line: 'tableTie', claudiaShot: 'claudia' });
      if (!this._alive) return;
    }
    if (this.music) this.music.section('slate', { at: 'bar', glide: 1.5 });
    if (revote) {
      // a table that cannot decide goes up a semitone
      if (this.music) this.music.setKey(Music.sceneMusic('table', Session.state.seed, Session.state.day, { revote: f.nameRound }).key);
    } else {
      await this._say('tableClose', {}, 'claudia');
      if (!this._alive) return;
      await this._say('slateIntro', {}, 'claudia');
    }
    if (!this._alive || Session.state.finale.stage !== 'name') return;

    const you = Session.state.players.find(p => p.local);
    if (you && you.alive) {
      const fx = Session.state.finale;
      const targets = Session.alive().filter(p => p.id !== you.id
        && (!fx.tied || fx.tied.indexOf(p.id) >= 0));
      /* The Wise One's panel has a switch on it, and stays open: a name
         can be changed, and the overrule thrown or taken back, until the
         last slate is in. */
      const w = Session.state.wise;
      const wise = !!(Session.myPrivate() || {}).wiseOne && !(w && w.used);
      let over = false, chose = null;
      const sub = () => (over ? 'Overrule: they go' : 'Write their name');
      if (targets.length) {
        this._openVote({
          kicker: revote ? 'Revote' : 'The round table',
          title: 'Who do you want gone?',
          note: wise ? 'You are the Wise One. Overrule once, and your name is the only one that counts.'
               : revote ? 'Only the tied names can go.' : 'You cannot write your own name.',
          keepOpen: wise,
          options: targets.map(p => ({
            id: p.id, label: p.name.toUpperCase(), sub: sub(),
            tone: 'name', action: () => {
              // a vote is written, not clicked: chalk on your slate
              if (typeof Slate !== 'undefined') Slate.write(p.name);
              return { type: 'name', targetId: p.id, overrule: over };
            },
          })),
          onPick: (opt) => { chose = opt.id; },
          toggle: wise ? {
            label: 'OVERRULE THE TABLE', sub: 'Wise One — once per game',
            onChange: (on) => {
              over = on;
              const root = document.getElementById('vote-options');
              [...((root && root.children) || [])].forEach((b) => {
                const el = b.querySelector && b.querySelector('.vb-sub');
                if (el) el.textContent = sub();
              });
              if (chose) Net.send({ type: 'name', playerId: you.id, targetId: chose, overrule: over });
            },
          } : null,
        });
      }
    }
    const offVote = Net.on((e) => {
      if (e.type !== 'vote') return;
      this._paintTally();
      // head down over the slate: who they wrote stays theirs until it turns
      if (e.stage === 'name' && this.stage && this.stage.act) this.stage.act(e.playerId, 'write');
    });
    await this._waitFor(() => Session.state.phase !== 'table' || Session.state.finale.stage !== 'name');
    offVote();
    this._closeVote();
    if (typeof Slate !== 'undefined') Slate.close();
    await this._sleep(0.8);
  }

  async _turnSlates() {
    await this._slates('table-' + Session.state.day);
    if (!this._alive) return;
    const f = Session.state.finale;
    /* Sealed: nothing was turned, so the count is the news. Only the
       winning name's count is said; a tie goes round again as ever. */
    if (f.sealed && f.stage === 'reveal' && f.lastTally && !f.lastTally.overrule) {
      const p = Session.playerById(f.pending);
      const n = (f.lastTally.counts || {})[f.pending] || 0;
      if (p) {
        Scenes.Cine.card({ kicker: 'Sealed slates', title: (p.local ? 'YOU' : p.name.toUpperCase()), sub: n + ' votes', tone: 'slate' });
        await this._say('sealedResult', { name: p.local ? 'You' : p.name, count: String(n) }, 'on:' + p.id);
        Scenes.Cine.card(null);
        if (!this._alive) return;
      }
    }
    // tied twice: the castle draws, and it is the table's biggest moment
    if (f.stage === 'reveal' && f.lot) await TieDraw.play(this, { key: 'table-tie', claudiaShot: 'claudia' });
    // a result that turned on one slate, an overrule or a change of heart is played as what it is
    // (an overrule has already shown the verdict it threw out, in `_wiseReveal`)
    else if (f.stage === 'reveal' && typeof Wildcard !== 'undefined' && !(f.lastTally && f.lastTally.overrule)) {
      await Wildcard.play(this, Wildcard.detect(Session.state));
    }
  }

  /* ---------------- the banishment ---------------- */

  /* The banishment, staged the way the programme stages it: the name,
     the chair pushed back, the walk to stand where everybody can see,
     their own last words — then a drumroll, and they say what they
     are. The stage removes their character at the reveal. */
  async _banish() {
    const f = Session.state.finale;
    const target = Session.playerById(f.pending);
    if (!target) return;
    const st = this.stage;
    const fig = st && st.figureOf ? st.figureOf(target.id) : null;
    // an overrule keeps its music under the name; any other ballot goes quiet
    const overruled = !!(f.lastTally && f.lastTally.overrule);
    // a castle's draw has already had its hit: no second stinger on top
    if (this.music) {
      if (!f.lot) this.music.stinger('banish', { at: 'beat' });
      if (!overruled) this.music.section('reveal', { at: 'bar', glide: 2 });
    }
    // the room waits for her to say it: a held second, the camera already on them
    if (!target.local) Scenes.Drama.shot(st, 'on:' + target.id, { speed: 0.4, push: 0.08 });
    await Scenes.Drama.still(1.4, { tone: false });
    if (!this._alive) return;
    if (st && st.act) { st.act(target.id, 'gasp'); st.setMood(target.id, 'nervous'); }
    await this._say(this._setFor(f.lot ? 'banishLot' : 'banishName', target), { name: target.name }, 'on:' + target.id);
    if (!this._alive) return;
    // it sinks in before anybody moves
    await Scenes.Drama.still(1.2, { tone: false });
    if (!this._alive) return;
    // the chair goes back, and they stand
    this._standUp(target, fig);
    await this._sleep(1.4);
    if (!this._alive) return;
    await this._say(this._setFor('lastWords', target), { name: target.name }, null);
    if (!this._alive) return;
    // a few seconds that belong to them and nobody else: one held string and a heart
    if (this.music) this.music.section('lastWords', { at: 'bar', glide: 1 });
    await this._turnFloor(target.id, Session.LAST_WORDS_SECONDS);
    if (!this._alive) return;
    await Scenes.barrier('table-banish-' + Session.state.day + '-' + target.id);
    if (!this._alive) return;
    // their words are done; a moment of nothing before they turn to the room
    if (this.music && this.music.soften) this.music.soften(0.25, 1.5);
    await Scenes.Drama.still(1.3);
    if (!this._alive) return;
    /* "I am…" — and the build, with the bars in and the room gone dark
       at the edges: a pulse that doubles until it is a roll, a line that
       climbs to the note before home and stays there. Every screen
       starts it off the same barrier, so they reach the top together;
       the answer cuts it to silence, and the colour lands on the hit. */
    Voice.show(target.local ? 'You' : target.name, 'I am…');
    const t0 = Date.now();
    /* The camera on their face, creeping in for as long as the build
       climbs: the show never cuts away from the face before the answer. */
    const face = target.local ? null : 'on:' + target.id;
    const build = Scenes.Drama.build(st, this.music, 'banish', { camera: !!face, shot: face, speed: 0.35, bed: 'drumroll', ramp: 3.6 });
    await Scenes.Drama.peak(build, { since: t0, min: 4.2, max: 6.5 });
    if (!this._alive) { build.cancel(); return; }
    // they are let walk out of the door before the stage takes them
    if (st && st.letLeave && !target.local) st.letLeave(target.id, 40000);
    const role = await this._burn(target.id);
    if (!this._alive || !role) { build.cancel(); return; }
    /* Veiled: the build is cut off, and they do not finish the sentence. */
    if (role === 'veiled') {
      build.cancel();
      Scenes.Drama.end(this.stage, this.music);
      Voice.clear();
      await this._say('banishVeiled', { name: target.name }, 'on:' + target.id);
      if (!this._alive) return;
      Scenes.Cine.card({ kicker: target.local ? 'You' : target.name, title: 'VEILED', sub: 'Traitor or Faithful — not until the end.', tone: 'slate' });
      this._react(['shake', 'headDown', 'nod', 'gasp'], target.id);
      await this._sleep(1.6);
      Scenes.Cine.card(null);
      await this._say('banishedVeiled', { name: target.name }, null);
      if (this.music) { this.music.stinger('walkout', { at: 'beat' }); this.music.section('walkout', { at: 'bar', glide: 0.5 }); }
      await this._walkOut(target, false);
      if (this._alive && this.stage) this.stage.setCinematic(false);
      return;
    }
    const traitor = role === 'traitor';
    /* An innocent sent home is left to ring: the hit, and then a long
       nothing before the lament comes in. A Traitor caught is the
       opposite — the band is straight back in. */
    await this._strike(role, target.id, traitor ? 'banishTraitor' : 'banishFaithful', build, { ring: traitor ? 5 : 10 });
    if (!this._alive) return;
    Voice.show(target.local ? 'You' : target.name, traitor ? 'I am a Traitor.' : 'I am a Faithful.');
    this._react(traitor ? ['clap', 'relief', 'nod', 'relief'] : ['handsFace', 'gasp', 'shake', 'headDown'],
                target.id, traitor ? 0.5 : 0.85);
    await this._sleep(traitor ? 1.6 : 2.4);
    if (!this._alive) return;
    // the table, taking it: two or three of them, one face at a time
    const faces = st ? st.seats.filter(x => x.id !== target.id && !x.local && st.figureOf(x.id))
      .map(x => x.id).sort(() => Math.random() - 0.5).slice(0, traitor ? 2 : 3) : [];
    await Scenes.Drama.faces(st, faces, { each: traitor ? 0.6 : 0.95, push: 0.14, alive: () => this._alive,
      acts: traitor ? ['nod', 'relief', 'clap'] : ['headDown', 'handsFace', 'shake'] });
    if (!this._alive) return;
    Scenes.Cine.card(null);
    Voice.clear();
    if (!traitor) {
      // the weight of it: back on the one they got wrong, and nobody speaks
      if (face) Scenes.Drama.shot(st, face, { speed: 0.3, push: 0.1 });
      await Scenes.Drama.still(2.6, { tone: false });
      if (!this._alive) return;
    }
    await this._say(this._setFor(traitor ? 'banishedTraitor' : 'banishedFaithful', target),
                    { name: target.name }, null);
    if (!this._alive) return;
    Scenes.Drama.end(this.stage, null);
    if (traitor) {
      // a Traitor goes out to the horns
      if (this.music) { this.music.stinger('walkout', { at: 'beat' }); this.music.section('walkout', { at: 'bar', glide: 0.5 }); }
      await this._walkOut(target, false);
    } else {
      // an innocent goes out with the music sunk low under them, and it rises again once the door has shut
      await this._walkOut(target, true);
      if (this._alive && this.music) {
        if (!this.music.soften) this.music.silence(false);
        this.music.section('walkout', { at: 'bar', glide: 3 });
        if (this.music.soften) this.music.soften(1, 3);
      }
    }
    if (this._alive && this.stage) this.stage.setCinematic(false);
  }

  /* Out of the door. They walk the way they came in, slowly, the door
     shuts behind them, and the camera stays on the empty chair. `quiet`
     cuts the band for the walk. Bounded: whatever happens, the figure is
     gone within the stage's deadline, and the scene within ~8 s. */
  async _walkOut(target, quiet) {
    const st = this.stage;
    if (!st || target.local || !st.figureOf || !st.figureOf(target.id)) { if (st && st.leaveNow) st.leaveNow(target.id); return; }
    const fig = st.figureOf(target.id);
    const V = (x, z) => new THREE.Vector3(x, 0, z);
    const side = fig.position.x >= 0 ? 1 : -1;
    // `quiet`: the band sinks under the walk (the recorded score), or goes (the synth)
    if (quiet && this.music) {
      if (this.music.soften) this.music.soften(0.3, 3);
      else if (this.music.silence) this.music.silence(true);
    }
    const secs = st.walkPath(target.id, [fig.position.clone(), V(side * 3.4, 3.2), V(side * 0.7, 7.6), V(side * 0.4, 9.4)],
                             { speed: 1.05, sit: false });
    // follow them to the door, from across the table
    st.aim(new THREE.Vector3(-side * 2.2, 1.7, -2.5), new THREE.Vector3(side * 0.7, 1.4, 7.6), { fov: 46, speed: 0.6 });
    await this._sleep(Math.min(7, Math.max(2.5, secs - 0.6)));
    if (st.leaveNow) st.leaveNow(target.id);
    if (!this._alive) return;
    AudioBus.play('door-shut');
    // the chair they left, for a moment, in silence
    const seat = st.seats.find(x => x.id === target.id);
    if (seat) st.aim(seat.home.clone().multiplyScalar(0.35).setY(1.6), seat.home.clone().setY(0.9), { fov: 40, speed: 0.8 });
    await Scenes.Drama.still(2.2, { tone: quiet && !(this.music && this.music.soften) });
  }

  /* On their feet, a step back from the table, facing the room. */
  _standUp(target, fig) {
    const st = this.stage;
    if (!st) return;
    const seat = st.seats.find(x => x.id === target.id);
    if (!seat) return;
    /* Not behind the chair: that is where the chair back and the
       neighbours' chairs box them in. They step sideways along the ring,
       towards the door, into the gap between this chair and the next,
       and from there the way out is straight outward and clear. */
    const len = Math.hypot(seat.home.x, seat.home.z) || 1;
    const a0 = Math.atan2(seat.home.z, seat.home.x);
    const TAU = Math.PI * 2, norm = (d) => ((d % TAU) + TAU) % TAU;
    const toDoor = Math.atan2(1, 0) - a0;                   // the door is at +z
    const dir = Math.sin(toDoor) >= 0 ? 1 : -1;
    let gap = Infinity;
    for (const o of st.seats) {
      if (o === seat) continue;
      const d = norm(dir * (Math.atan2(o.home.z, o.home.x) - a0));
      if (d > 1e-3 && d < gap) gap = d;
    }
    if (!isFinite(gap)) gap = 1;
    const a1 = a0 + dir * Math.min(gap, 2.2) / 2;
    const out = new THREE.Vector3(Math.cos(a1) * len, 0, Math.sin(a1) * len);
    if (fig) {
      Figure.setSeated(fig, false);
      // out of the chair by its front (the table side), then along to the gap
      const fa = a0 + dir * 0.18;
      const front = new THREE.Vector3(Math.cos(fa) * (len - 0.4), 0, Math.sin(fa) * (len - 0.4));
      st.walkPath(target.id, [seat.home.clone(), front, out], { speed: 0.9, sit: false, face: new THREE.Vector3(0, 0, 0) });
      // the camera, out past the table, on them
      st.aim(new THREE.Vector3(-out.x * 0.55, 1.75, -out.z * 0.55 + 0.4),
             new THREE.Vector3(out.x, 1.5, out.z), { fov: 40, speed: 1.4 });
    } else {
      // it is you: up out of the chair (the camera rises to standing)
      st.rig.walk = true;
      st.setControls(false);
    }
  }

  /* ---------------- and then ---------------- */

  async _close() {
    if (Session.finaleNext()) await this._say('tableToFire', { count: Session.alive().length }, 'claudia');
    else await this._say('tableToWork', {}, 'claudia');
    if (!this._alive) return;
    // the door shuts behind them: the band lands on the key and lets it ring
    if (this.music && this.music.coda) this.music.coda();
    await Scenes.barrier('table-close-' + Session.state.day);
    if (Session.isHost) Net.send({ type: 'advance' });
  }

  async _verdict() {
    const o = await Exposed.outcome(8000);
    if (!this._alive || !o) return;
    this._closeVote();
    if (this.music) {
      const V = Music.verdictCue(o);
      this.music.stop(1.6);
      this.music = Music.finale(Music.dayMusic(Session.state.seed, Session.state.day));
      this.music.stinger(V.sting);
      this.music.section(V.section, { at: 'bar', glide: 2 });
    }
    await this._say('traitorsGone', {}, 'claudia');
    if (!this._alive) return;
    const set = o.role === 'traitor' ? (o.won ? 'wonTraitor' : 'lostTraitorCaught')
              : (o.won ? 'wonFaithful' : 'lostBurned');
    await this._say(set, { pot: U.money(o.pot) }, 'claudia');
    if (!this._alive) return;
    Voice.clear();
    Show.showVerdict(o);
  }
}

function joinNames(list) {
  if (list.length <= 1) return list.join('');
  return list.slice(0, -1).join(', ') + ' or ' + list[list.length - 1];
}

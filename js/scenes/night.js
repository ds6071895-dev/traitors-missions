/* ------------------------------------------------------------------
   night.js — the poison takes.

   The house goes to bed, and everybody's screen goes somewhere
   different, which is the whole point of it:

     a Faithful        is in their own bedroom; the door swings shut
                       and locks, and that is the night — short, and
                       quiet, with the castle settling round them
     a solo Traitor    is in their own bedroom like everybody else, and —
                       only when they have lost one of their own — a choice is
                       put to them there: whether to offer somebody a seat
     multiple Traitors meet together in the turret (`conclave`) to talk and
                       decide who carries tomorrow's poison (or whom to recruit)
     the offered       is woken with the offer, and may say no
     the poisoned      sleep like any Faithful, and find out at breakfast
                       with everybody else, from the empty chair
     the dead          watch the corridor, and hear nothing

   Nothing here decides anything. The buttons are actions, the session
   settles them in private, and every screen finds out only what its
   own private view says. The night is the same length every time,
   whatever was decided and whether or not anybody had to decide, so
   the clock is not a tell: a Faithful asleep and a Traitor deciding
   are on the same screen for the same time.
------------------------------------------------------------------ */
class NightScene extends CastleScene {

  /* The night ends on the bedroom door going, and the dark; breakfast
     opens on the great hall's door (see breakfast.js). */
  get _outroSound() { return 'door-shut'; }
  get _outroDimTo() { return 0; }

  stageOptions() {
    const s = Session.state;
    const me = s.players.find(p => p.local);
    const view = Session.myPrivate() || {};
    this._role = view.role || Session.myRole();
    this._dead = !me || !me.alive;
    this._traitor = !this._dead && this._role === 'traitor';
    const partners = (view.partners || []).map(id => Session.playerById(id)).filter(p => p && p.alive);
    this._turret = this._traitor && partners.length > 0;
    const seed = s.seed + 4111 * (s.day + 1);
    if (this._dead) {
      return { seed, hour: 'night', room: 'corridor', dress: 'none', claudia: false, players: [] };
    }
    if (this._turret) {
      const players = [me, ...partners].sort((a, b) => a.seat - b.seat);
      return { seed, hour: 'night', room: 'turret', dress: 'conclave', seated: true, claudia: false, claudiaAtDoor: true,
               players };
    }
    this._bed = 'bed' + (me.seat % 8);
    return { seed, hour: 'night', room: this._bed, dress: 'bedroom', claudia: false, claudiaAtDoor: true,
             players: [me] };
  }

  build() {
    const view = super.build();
    if (this._bed && this.stage) {
      // you walked in a moment ago: stand inside the door, facing the room
      const door = this.stage.land.doorAt && this.stage.land.doorAt(this._bed);
      if (door) {
        const into = Math.sign(-door.z) || 1;
        this.stage.rig.pos.set(door.x, 0, door.z + into * 1.0);
        this.stage.rig.yaw = into > 0 ? Math.PI : 0;
      }
    }
    return view;
  }

  async drive() {
    const s0 = Session.state;
    // the night is in a key of its own, a long way down from the day's
    this.music = Music.murder('nightfall', Music.sceneMusic('night', s0.seed, s0.day));
    if (typeof Titles !== 'undefined') Titles.slam('NIGHT FALLS', { kicker: 'Night ' + ((s0.day | 0) + 1), tone: 'blood' });
    this._quietCues = true;
    // A host may already have sent the letter while this room was loading.
    this._privateMoved();
    if (this._visiting) return;

    if (this._bed) this._shut();
    /* The day's hardest worker is safe tonight, and the whole house is
       told so before anybody knows where the poison went. */
    const sh = s0.shield && s0.shield.day === s0.day ? Session.playerById(s0.shield.id) : null;
    if (sh) {
      if (this.music) this.music.stinger('shield', { at: 'beat' });
      Scenes.Cine.card({ kicker: 'The shield · ' + s0.shield.n + (s0.shield.n === 1 ? ' job' : ' jobs'),
                         title: sh.local ? 'YOU' : sh.name.toUpperCase(), tone: 'shield',
                         sub: sh.local ? 'The poison cannot take you tonight.' : 'The poison cannot take them tonight.' });
      await this._say(this._setFor('nightFallsShield', sh), { name: sh.name }, null);
      if (!this._visiting) Scenes.Cine.card(null);
    } else await this._say('nightFalls', {}, null);
    if (!this._atNight() || this._visiting) return;

    if (this._dead) return this._watch();
    if (this._turret) return this._choose();
    return this._bedroom();
  }

  /* The door, closing behind you, and the key. */
  _shut() {
    const land = this.stage && this.stage.land;
    if (!land || !land.setDoor) return;
    setTimeout(() => {
      if (!this._alive || this._visiting || !this.stage) return;
      land.setDoor(this._bed, true, false);
      AudioBus.play('door-shut');
      setTimeout(() => {
        if (!this._alive || this._visiting || !this.stage) return;
        land.setDoor(this._bed, true, true);
        AudioBus.play('key-turn');
        if (this.music) this.music.stinger('door-lock', { at: 'now' });
        Voice.show('', 'Your door is locked.');
        setTimeout(() => { if (this._alive && !this._visiting && !Voice.speaking) Voice.clear(); }, 1800);
      }, 900);
    }, 600);
  }

  onEvent(e) {
    super.onEvent(e);
    if (e.type === 'private' || e.type === 'state') this._privateMoved();
  }

  /* Something only this screen may know has changed. */
  _privateMoved() {
    if (!this._atNight() || this._dead || this._visiting) return;
    const v = Session.myPrivate() || {};
    if (v.offer || v.recruitResult) return this._invitation();
    if (this._traitor && v.night) this._paintChoice(v);
  }

  /* ---------------- a Faithful's room ---------------- */

  async _bedroom() {
    /* A Traitor's choice comes up the moment the door is locked; it is
       not made to wait behind Claudia saying goodnight (the clock was
       running behind her and the choice was gone before it was asked). */
    const choice = this._traitor && (Session.myPrivate() || {}).night;
    if (choice && (choice.choose || choice.canRecruit)) return this._choose();
    await this._say('nightFaithful', {}, null);
    if (!this._atNight() || this._visiting) return;
    this._sleepCard();
    await this._waitFor(() => Session.state.phase !== 'night');
  }

  /* The dark, for as long as it lasts. It lasts the same time whether or
     not anybody is deciding anything, and this is what a Faithful sees
     all the way through it. */
  _sleepCard() {
    const s = Session.state;
    const safe = s.shield && s.shield.day === s.day && s.shield.id === (s.players.find(p => p.local) || {}).id;
    Scenes.Cine.card({ kicker: 'Night', title: 'THE CASTLE SLEEPS',
                       sub: safe ? 'You hold the shield. Whatever is in you, it will not take tonight.'
                                 : 'The poison is already in somebody.', tone: 'bad' });
    if (this.music) this.music.section('deed', { at: 'bar', glide: 4 });
  }

  _watch() {
    Scenes.Cine.card({ kicker: 'You are out of the game', title: 'NIGHT',
                       sub: 'The living cannot hear you. Watch.', tone: 'bad' });
    setTimeout(() => Scenes.Cine.card(null), 4000);
  }

  /* A private visit, seen from inside the bedroom or from the turret
     table. The doors here belong to this stage alone. The castle's
     shared door actions would announce which room Claudia visited. */
  _atNight() { return this._alive && Session.state && Session.state.phase === 'night'; }

  async _visit(rushed = false) {
    this._visiting = true;
    Scenes.Cine.card(null);
    if (typeof Titles !== 'undefined') Titles.dismiss();
    Voice.stop();
    const stage = this.stage;
    const room = this._bed || 'turret';
    const door = stage && stage.land.doorAt(room);
    if (!door) return;
    const into = -Math.sign(door.z);
    const at = (depth, height) => new THREE.Vector3(door.x, stage.summitY + height, door.z + into * depth);
    // The four-poster ends on the bedroom centre line. Shoot from the aisle.
    const aisle = this._bed ? 0.65 : 0;
    stage.land.setDoor(room, true, true);
    stage.aim(at(2.9, 1.52).setX(aisle), at(0, 1.16), { cut: true, fov: 49, speed: 5 });
    AudioBus.play('bf-knock');
    if (!rushed) await this._sleep(0.8);
    if (!this._atNight()) return;
    stage.land.setDoor(room, false, false);
    AudioBus.play('door-open');
    stage.claudia.visible = true;
    stage.claudiaEnter(at(-0.35, 0), 1.45);
    if (!rushed) await this._sleep(0.75);
    if (!this._atNight()) return;
    stage.aim(at(2.65, 1.48).setX(aisle), at(0.85, 1.19), {
      cut: GameState.settings.reducedMotion, speed: 1.1, fov: 40,
    });
  }

  async _invitation() {
    const initial = Session.myPrivate();
    await this._visit(initial.offer && initial.offer.endsAt - Date.now() < 5000);
    if (!this._atNight()) return;
    const me = Session.state.players.find(p => p.local);
    const { offer } = Session.myPrivate();
    if (offer) {
      if (this.music) this.music.stinger('murder-hit', { at: 'now' });
      this._say('recruitOffer', { name: me.name }, null);
      this._openVote({
        kicker: 'For ' + me.name + ' alone',
        title: 'Will you join the Traitors?',
        note: 'Silence means no.',
        options: [
          { label: 'Take the cloak', sub: 'Become a Traitor', tone: 'banish',
            action: { type: 'recruitAnswer', accept: true } },
          { label: 'Burn the letter', sub: 'Stay Faithful', tone: 'end',
            action: { type: 'recruitAnswer', accept: false } },
        ],
      });
      this._letter('answer', offer.endsAt);
      await this._waitFor(() => !this._atNight() || !(Session.myPrivate() || {}).offer);
      if (!this._atNight()) return;
      this._closeVote();
      // Let the seal land before the new role is revealed.
      Voice.stop();
      AudioBus.play('slate-knock');
      await this._sleep(0.65);
    }
    if (!this._atNight()) return;
    const v = Session.myPrivate();
    if (!v.recruitResult) return;
    const joined = v.recruitResult === 'joined', expired = v.recruitResult === 'expired';
    const partners = (v.partners || []).map(id => Session.playerById(id)).filter(Boolean);
    return this._answer(joined, {
      kicker: joined ? 'You took the cloak' : expired ? 'Time ran out' : 'The letter is ashes',
      title: joined ? 'YOU ARE A TRAITOR' : 'STILL FAITHFUL',
      sub: joined ? (partners.length === 1 ? 'Your accomplice is ' : 'Your accomplices are ')
                    + castleEsc(partners.map(p => p.name).join(' and ')) + '.'
                  : 'Only the Traitors know you were asked. Who will you tell?',
    }, joined ? 'recruitedYou' : expired ? 'recruitExpired' : 'recruitDeclined');
  }

  /* Even a reply which arrived before the panel closed gets its reveal. */
  async _delivery(offer) {
    const t = Session.playerById(offer.targetId);
    const name = t ? t.name : 'They';
    if (offer.answer === null) {
      AudioBus.play('slate-knock');
      Scenes.Cine.card({ kicker: 'Sealed and sent', title: name.toUpperCase(), cls: 'recruit-sent',
                         sub: 'Claudia has your invitation. Will they take the cloak?' });
      await this._waitFor(() => {
        const n = (Session.myPrivate() || {}).night;
        return !this._atNight() || !n || !n.offer || n.offer.answer !== null;
      });
    }
    if (!this._atNight()) return;
    this._inConclave = false;
    await this._visit();
    if (!this._atNight()) return;
    const v = Session.myPrivate();
    const reply = v.night && v.night.offer;
    if (!reply || reply.answer === null) return;
    const yes = reply.answer;
    const carrier = v.poison && Session.playerById(v.poison.carrier);
    const tomorrow = carrier ? (carrier.local ? ' You carry' : ' ' + castleEsc(carrier.name) + ' carries')
      + ' the poison tomorrow.' : '';
    return this._answer(yes, {
      kicker: 'Claudia returns · ' + name,
      title: yes ? 'ACCEPTED' : reply.expired ? 'NO ANSWER' : 'REFUSED',
      sub: castleEsc(name) + (yes ? ' joins the Traitors.' : ' stays Faithful.') + tomorrow,
    }, yes ? 'recruitAccepted' : reply.expired ? 'recruitSilence' : 'recruitRefused', { name });
  }

  async _answer(yes, card, line, vars = {}) {
    if (this.music) {
      this.music.setTension(0.2, 1);
      this.music.stinger(yes ? 'recruited' : 'murder-hit', { at: 'now' });
    }
    this._say(line, vars, null);
    await this._sleep(0.85);
    if (!this._atNight()) return;
    Scenes.Cine.card({ ...card, cls: 'recruit-result', tone: yes ? 'traitor' : 'faithful' });
  }

  _letter(kind, endsAt) {
    const panel = document.getElementById('vote-options').parentElement;
    panel.dataset.letter = kind;
    this._letterPanel = panel;
    this._deadline = endsAt;
    this._tickLetter();
  }

  _tickLetter() {
    const panel = this._letterPanel;
    const answering = panel.dataset.letter === 'answer';
    const remaining = Math.max(0, this._deadline - Date.now());
    const seconds = Math.ceil(remaining / 1000);
    const duration = answering ? Session.RECRUIT_SECONDS * 1000 : this._deadline - Session.state.night.startedAt;
    const fraction = Math.min(1, remaining / Math.max(1, duration));
    panel.style.setProperty('--remaining', fraction);
    const tally = document.getElementById('vote-tally');
    if (tally.textContent === seconds + 's') return;
    tally.textContent = seconds + 's';
    panel.classList.toggle('urgent', seconds <= 4);
    if (answering && this.music) this.music.setTension(1 - fraction * 0.7, 0.5);
    if (seconds > 0 && seconds <= 4) AudioBus.play('slate-knock');
    if (!seconds) panel.querySelectorAll('button').forEach(b => { b.disabled = true; });
  }

  _closeVote() {
    const panel = this._letterPanel;
    if (panel) {
      delete panel.dataset.letter;
      document.getElementById('vote-tally').textContent = '';
      panel.classList.remove('urgent');
      panel.style.removeProperty('--remaining');
      this._letterPanel = null;
    }
    super._closeVote();
    if (this._alive && this._visiting && this.stage) this.stage.setControls(false);
  }

  /* ---------------- a Traitor's choice ---------------- */

  /* While the turret is choosing, the band knows how long is left: the
     tension climbs from nothing to everything as the seconds go, and
     the clock and the pulse in `conclave` come in on the way. */
  _turretClock() {
    let total = 0;
    const tick = () => {
      if (!this._alive || (!this._panelOpen && !this._inConclave) || !this.music || !this.music.setTension) return;
      const v = Session.myPrivate() || {};
      if (v.night && v.night.endsAt) {
        const left = Math.max(0, (v.night.endsAt - Date.now()) / 1000);
        total = Math.max(total, left, 1);
        this.music.setTension(0.25 + 0.75 * (1 - left / total), 0.6);
      }
      setTimeout(tick, 500);
    };
    tick();
  }

  _showTurretBar(v) {
    if (!this._turret || typeof RoomUI === 'undefined' || !RoomUI.showFloor) return;
    const n = (v && v.night) || {};
    if (!n.endsAt) return;
    const started = (Session.state.night && Session.state.night.startedAt) || Date.now();
    const total = Math.max(1, Math.round((n.endsAt - started) / 1000));
    const partners = (v.partners || []).map(id => Session.playerById(id)).filter(p => p && p.alive);
    const label = partners.length === 1 && partners[0].bot
      ? 'The turret · 1-1 with ' + partners[0].name
      : 'The turret · Talk in secret';
    RoomUI.showFloor({
      all: true,
      endsAt: n.endsAt,
      seconds: total,
      label,
      hideDone: true,
    });
  }

  _hideTurretBar() {
    if (typeof RoomUI !== 'undefined' && RoomUI.hideFloor) RoomUI.hideFloor();
  }

  async _choose() {
    const init = Session.myPrivate() || {};
    const pickEndsAt = (init.night && init.night.endsAt) || 0;
    this._panelOpen = true;
    this._inConclave = this._turret;
    // the turret: the Traitors' motif, low, and the drums under it
    if (this.music) this.music.section('conclave', { at: 'bar', glide: 2 });
    this._turretClock();
    this._showTurretBar(init);
    this._paintChoice(init);
    if (init.night && init.night.canRecruit && !init.night.locked) this._say('conclaveRecruit', {}, null);
    await this._waitFor(() => {
      const w = Session.myPrivate() || {};
      return !w.night || w.night.locked || Session.state.phase !== 'night';
    });
    this._panelOpen = false;
    this._closeVote();
    if (!this._alive || Session.state.phase !== 'night') { this._inConclave = false; this._hideTurretBar(); return; }
    const w = Session.myPrivate() || {};
    if (w.night && w.night.offer) {
      this._hideTurretBar();
      return this._delivery(w.night.offer);
    }
    if (w.poison && w.poison.carrier) {
      const c = Session.playerById(w.poison.carrier);
      Scenes.Cine.card({ kicker: 'Tomorrow', tone: 'traitor',
                         title: c && c.local ? 'YOU CARRY THE POISON' : (c ? c.name.toUpperCase() : 'YOUR PARTNER') + ' CARRIES IT',
                         sub: this._turret && Date.now() < pickEndsAt ? 'Stay in the turret until time is up.' : undefined });
      await this._sleep(2.0);
    }
    if (this._turret && pickEndsAt && Date.now() < pickEndsAt && Session.state.phase === 'night') {
      Scenes.Cine.card(null);
      await this._waitFor(() => {
        const x = Session.myPrivate() || {};
        return Session.state.phase !== 'night' || Date.now() >= ((x.night && x.night.endsAt) || pickEndsAt);
      });
    }
    this._inConclave = false;
    this._hideTurretBar();
    if (!this._alive || Session.state.phase !== 'night') return;
    // and then the same dark as everybody else's, until the morning
    this._sleepCard();
    await this._waitFor(() => Session.state.phase !== 'night');
  }

  /* The panel. With more than one Traitor: who carries it tomorrow, each
     marked with what the others have pointed at. When a seat may be offered: an
     offer to each Faithful, or none. */
  _paintChoice(v) {
    if (!this._panelOpen || !v.night || v.night.locked) return;
    const me = Session.state.players.find(p => p.local);
    const partners = new Set(v.partners || []);
    const picks = v.night.picks || {};
    const mine = picks[me.id];
    const theirs = Object.keys(picks).filter(id => id !== me.id).map(id => ({ by: Session.playerById(id), pick: picks[id] }));
    const marked = (kind, targetId) => theirs.filter(t => t.pick.kind === kind && t.pick.targetId === targetId)
      .map(t => (t.by ? t.by.name : 'Your partner') + ' chose this');
    const chosen = (kind, targetId) => mine && mine.kind === kind && mine.targetId === targetId;
    const options = [];
    if (v.night.choose) {
      const traitors = [me].concat([...partners].map(id => Session.playerById(id)).filter(p => p && p.alive));
      for (const p of traitors) {
        options.push({ label: p.local ? 'I CARRY IT' : p.name.toUpperCase() + ' CARRIES IT',
                       sub: marked('carrier', p.id).join(' · ') || (chosen('carrier', p.id) ? 'Your choice' : 'Tomorrow’s poison'),
                       tone: 'banish', action: { type: 'turretPick', kind: 'carrier', targetId: p.id } });
      }
    }
    if (v.night.canRecruit) {
      const faithful = Session.alive().filter(p => v.night.candidates.includes(p.id));
      for (const p of faithful) {
        options.push({ label: p.name,
                       sub: marked('recruit', p.id).join(' · ') || (chosen('recruit', p.id) ? 'Your choice' : 'Send invitation'),
                       tone: 'end', action: { type: 'turretPick', kind: 'recruit', targetId: p.id } });
      }
      if (!v.night.choose) {
        options.push({ label: 'No invitation', sub: 'Go it alone',
                       tone: 'name', action: { type: 'turretPick', kind: 'none' } });
      }
    }
    const left = Math.max(0, Math.round(((v.night.endsAt || Date.now()) - Date.now()) / 1000));
    const agree = partners.size > 1 ? 'All agree, or the most votes decide. '
      : partners.size ? 'You must both point at the same thing. ' : '';
    this._openVote({
      kicker: v.night.canRecruit ? 'One empty cloak' : 'The turret',
      title: v.night.canRecruit ? (v.night.choose ? 'Choose a carrier or recruit' : 'Whose door should Claudia knock on?')
                                : 'Who carries it tomorrow?',
      note: agree + (v.night.canRecruit ? 'One invitation. They can refuse.' : left + 's before the castle decides for you.'),
      options,
      keepOpen: true,
    });
    const tally = document.getElementById('vote-tally');
    if (tally) tally.innerHTML = '';
    if (v.night.canRecruit) this._letter('choose', v.night.endsAt);
  }

  update(dt) {
    super.update(dt);
    if (this._letterPanel) return this._tickLetter();
    this._noteClock = (this._noteClock || 0) - dt;
    if (this._traitor && this._panelOpen && this._noteClock <= 0) {
      this._noteClock = 1;
      const v = Session.myPrivate() || {};
      const note = document.getElementById('vote-note');
      if (note && v.night && v.night.endsAt) {
        const left = Math.max(0, Math.round((v.night.endsAt - Date.now()) / 1000));
        note.textContent = note.textContent.replace(/\d+s before/, left + 's before');
      }
    }
  }
}

/* A heavy door meeting its frame, and an old key going round in an old
   lock. */
AudioBus.define('door-shut', (ctx, dest, opts = {}) => {
  const t = ctx.currentTime;
  const len = 0.5;
  const k = opts.gain === undefined ? 1 : opts.gain;
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.06));
  const src = ctx.createBufferSource(); src.buffer = buf;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380;
  const g = ctx.createGain(); g.gain.value = 0.9 * k;
  src.connect(lp); lp.connect(g); g.connect(dest);
  src.start(t);
  const o = ctx.createOscillator(); o.type = 'sine';
  o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.3);
  const og = ctx.createGain(); og.gain.setValueAtTime(0.5 * k + 0.001, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
  o.connect(og); og.connect(dest); o.start(t); o.stop(t + 0.4);
});
AudioBus.define('key-turn', (ctx, dest) => {
  const t = ctx.currentTime;
  for (const [at, f, v] of [[0, 2400, 0.18], [0.12, 1900, 0.14], [0.32, 900, 0.35]]) {
    const len = 0.05;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.008));
    const src = ctx.createBufferSource(); src.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 4;
    const g = ctx.createGain(); g.gain.value = v;
    src.connect(bp); bp.connect(g); g.connect(dest);
    src.start(t + at);
  }
});

/* ------------------------------------------------------------------
   scenes.js — every room of the game.

   A scene plugs into the engine as build() -> { scene, camera }, then
   start/update/dispose.

   On top of that sits a beat sequencer, which is the part that matters.
   A scene written as control flow becomes a thicket of timers and
   half-finished callbacks the moment it is interrupted. Written as a
   list of beats it stays readable, and cancelling and "she is still
   talking" are handled once, here, instead of in three scene files
   that each get it slightly wrong.

     Scenes.run([
       { shot: 'crest' },
       { line: () => Lines.pick('welcome'), hold: 0.8 },
       { card: { kicker:'Your role', title:'FAITHFUL' }, wait: 3 },
       { then: () => Net.send({ type:'advance' }) },
     ]);

   Dialogue and its staging are deliberately not skippable. The same
   click that captures the pointer for first-person look must never also
   cut Claudia off. Every wait is still cancellable by scene teardown,
   so leaving mid-sentence cannot leave anything running.
------------------------------------------------------------------ */
const Scenes = (() => {

  const dom = {};
  let active = null;          // the live scene instance
  let token = 0;              // bumps on every stop, orphaning old beats
  let startOff = null;
  let startTimer = null;

  function cache() {
    if (dom.root) return;
    dom.root = document.getElementById('cine');
    dom.card = document.getElementById('cine-card');
    dom.cardKicker = document.getElementById('cine-card-kicker');
    dom.cardTitle = document.getElementById('cine-card-title');
    dom.cardSub = document.getElementById('cine-card-sub');
  }

  /* ---------------- the overlay ---------------- */

  /* Letterbox up means a ceremony is on: a slate, a body, a name, a
     colour. The AIs read it as "the room is not yours" (see
     AIDirector's claudiaBusy), so they never chat across one. */
  let barsOn = false, cardWait = 0;
  const Cine = {
    get barsOn() { return barsOn; },
    on(v = true) {
      cache();
      if (dom.root) dom.root.classList.toggle('on', !!v);
      if (!v) { Cine.card(null); Voice.clear(); }
    },
    // letterbox is separate from the overlay: the finale keeps its bars
    // while a vote panel is up, and the vote panel is not cinematic
    bars(v = true) {
      cache();
      barsOn = !!v;
      if (dom.root) dom.root.classList.toggle('bars', !!v);
    },
    card(spec) {
      cache();
      if (!dom.card) return;
      clearTimeout(cardWait); cardWait = 0;
      if (!spec) { dom.card.classList.remove('on'); return; }
      // a title is still up in the middle of the screen: the card comes in as it goes
      const busy = typeof Titles !== 'undefined' && Titles.busyMs ? Titles.busyMs() : 0;
      if (busy > 0) { cardWait = setTimeout(() => { cardWait = 0; Cine.card(spec); }, busy); return; }
      dom.card.className = 'cine-card' + (spec.tone ? ' t-' + spec.tone : '') + (spec.cls ? ' ' + spec.cls : '');
      // restart its entrance even when the last card had the same tone
      void dom.card.offsetWidth;
      dom.card.className += ' on';
      if (dom.cardKicker) dom.cardKicker.textContent = spec.kicker || '';
      if (dom.cardTitle) dom.cardTitle.textContent = spec.title || '';
      if (dom.cardSub) dom.cardSub.innerHTML = spec.sub || '';
      AudioBus.play('card-in', { tone: spec.tone });
    },
  };

  /* ---------------- cancellable waiting ---------------- */

  const pending = new Set();   // every in-flight wait, so a teardown can end them

  function wait(seconds) {
    if (!(seconds > 0)) return Promise.resolve();
    return new Promise((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        pending.delete(finish);
        resolve();
      };
      const timer = setTimeout(finish, seconds * 1000);
      // a scene torn down mid-wait must not leave this hanging
      pending.add(finish);
    });
  }

  /* ---------------- the beat runner ---------------- */

  /* How many beat lists are mid-ceremony right now. A list parked on an
     `until` is waiting for the room, not performing, so it does not
     count. This is what the AI players ask before they speak: Claudia's
     pauses between sentences are silent, and a gate that only watched for
     her voice let them in. */
  let performing = 0;
  async function run(beats, scene) {
    performing++;
    try { return await runBeats(beats, scene); } finally { performing--; }
  }

  /* Her next fixed line, if the list has one coming: the server reads it
     while she says this one, so it is ready the moment she gets to it.
     A line made by a function waits — it may depend on what happens. */
  function readAhead(beats, from) {
    if (typeof Voice === 'undefined' || !Voice.prefetch) return;
    for (let k = from + 1; k < Math.min(beats.length, from + 4); k++) {
      const b = beats[k];
      if (!b || typeof b !== 'object' || b.when) return;
      if (!b.line) continue;
      const l = b.line;
      if (typeof l === 'object' && l.text && (l.speaker === undefined || l.speaker === 'Claudia')) Voice.prefetch(l.text);
      return;
    }
  }

  async function runBeats(beats, scene) {
    const mine = token;
    for (let i = 0; i < beats.length; i++) {
      const raw = beats[i];
      if (mine !== token) return false;
      const b = typeof raw === 'function' ? raw() : raw;
      if (!b) continue;
      if (b.when && !b.when()) continue;

      if (b.shot && scene && scene.setShot) scene.setShot(b.shot, b);
      if (b.card !== undefined) Cine.card(typeof b.card === 'function' ? b.card() : b.card);
      if (b.then) { const r = b.then(); if (r && typeof r.then === 'function') await r; }
      if (mine !== token) return false;

      if (b.line) {
        const l = typeof b.line === 'function' ? b.line() : b.line;
        if (l && l.text) {
          if (scene && scene.setSpeaking) scene.setSpeaking(l.who || 'claudia');
          const saying = Voice.say(l.text, { speaker: l.speaker === undefined ? 'Claudia' : l.speaker,
                                             rate: l.rate, pitch: l.pitch, public: !!l.public });
          readAhead(beats, i);
          await saying;
          if (mine !== token) return false;
          if (scene && scene.setSpeaking) scene.setSpeaking(null);
        }
      }
      if (mine !== token) return false;

      const hold = b.hold === undefined ? (b.line ? 0.5 : 0) : b.hold;
      if (hold) await wait(hold);
      if (b.wait) await wait(b.wait);
      if (mine !== token) return false;

      if (b.line && b.keep !== true) Voice.clear();
      if (b.until) {
        // park here until something outside says otherwise
        performing--;
        let ok;
        try { ok = await b.until(); } finally { performing++; }
        if (mine !== token || ok === false) return false;
      }
    }
    return mine === token;
  }

  /* A named rendezvous inside a scene. It is mostly invisible because
     public beat lists have deterministic timing; the hill uses it after
     the private role/task material, where those lists intentionally
     differ from one player to the next. */
  function barrier(key) {
    const s = typeof Session !== 'undefined' ? Session.state : null;
    const shared = typeof Party !== 'undefined' && Party.connected;
    if (!s || !s.players || s.players.length < 2 || !Net.connected || !shared) {
      return Promise.resolve(true);
    }
    if ((s.syncPassed || []).indexOf(key) >= 0) return Promise.resolve(true);
    return new Promise((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        off();
        clearInterval(retry);
        pending.delete(cancel);
        resolve(true);
      };
      const cancel = () => {
        if (done) return;
        done = true;
        off();
        clearInterval(retry);
        pending.delete(cancel);
        resolve(false);
      };
      const off = Net.on(e => { if (e.type === 'sync' && e.key === key) finish(); });
      pending.add(cancel);
      const ready = () => Net.send({ type: 'syncReady', key });
      ready();
      const retry = setInterval(ready, 600);
      /* Cover an event that crossed between the state check and listener. */
      Promise.resolve().then(() => {
        if (Session.state && (Session.state.syncPassed || []).indexOf(key) >= 0) finish();
      });
    });
  }

  /* ---------------- lifecycle ---------------- */

  /* `opts.after` is a curtain: a promise the room waits on before it
     says it is ready, so it is drawn (and warmed) underneath the
     interlude but does not begin — no line, no clock — until the
     painting lifts. Every client waits on its own, then the ready gate
     below lines them up as before. */
  function play(instance, opts = {}) {
    stop();
    cache();
    token++;
    active = instance;
    const view = instance.build();
    Engine.setView(view, (dt, t) => {
      if (active === instance) instance.update(dt, t);
      Input.endFrame();
    });
    if (opts.after && typeof opts.after.then === 'function') {
      opts.after.then(() => { if (active === instance) gate(instance); });
    } else gate(instance);
    return instance;
  }

  function gate(instance) {
    const begin = () => {
      if (active !== instance) return;
      clearInterval(startTimer); startTimer = null;
      if (startOff) { startOff(); startOff = null; }
      if (instance.start) instance.start();
    };
    const s = typeof Session !== 'undefined' ? Session.state : null;
    const shared = typeof Party !== 'undefined' && Party.connected;
    if (s && s.players && s.players.length > 1 && Net.connected && shared
        && s.phase !== 'verdict') {
      if (s.scene && s.scene.phase === s.phase && s.scene.started) begin();
      else {
        const phase = s.phase;
        startOff = Net.on(e => { if (e.type === 'scene' && e.phase === phase) begin(); });
        const ready = () => {
          if (active === instance) Net.send({ type: 'sceneReady', phase });
        };
        ready();
        startTimer = setInterval(ready, 600);
      }
    } else {
      // nobody to wait for: the room's clocks start now, as it begins
      if (s && s.phase && typeof Session.beganAlone === 'function') Session.beganAlone(s.phase);
      begin();
    }
  }

  function stop() {
    token++;
    clearInterval(startTimer); startTimer = null;
    if (startOff) { startOff(); startOff = null; }
    pending.forEach(fn => { try { fn(); } catch (e) {} });
    pending.clear();
    Voice.stop();
    if (active) {
      try { if (active.dispose) active.dispose(); } catch (e) { console.warn(e); }
      active = null;
    }
    Cine.on(false);
    Cine.bars(false);
    Engine.clearView();
  }

  /* A soft swell under a card landing. Its brightness is the tone, so a
     role card and a calmer card do not sound like the same event. */
  AudioBus.define('card-in', (ctx, dest, o = {}) => {
    const t = ctx.currentTime;
    const dark = o.tone === 'traitor' || o.tone === 'bad';
    const base = dark ? 88 : 176;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(400, t);
    lp.frequency.exponentialRampToValueAtTime(dark ? 900 : 3200, t + 0.5);
    lp.connect(dest);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(dark ? 0.30 : 0.22, t + 0.09);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (dark ? 2.2 : 1.5));
    g.connect(lp);

    for (const [mult, det] of [[1, 0], [1.5, 3], [2, -4], [dark ? 1.06 : 3, 6]]) {
      const o1 = ctx.createOscillator();
      o1.type = dark ? 'sawtooth' : 'triangle';
      o1.frequency.value = base * mult;
      o1.detune.value = det;
      const gg = ctx.createGain();
      gg.gain.value = 1 / (mult * 2.2);
      o1.connect(gg); gg.connect(g);
      o1.start(t); o1.stop(t + 2.4);
    }
  });

  /* ---------------- the big beat ----------------
     A name, a body, a colour. Each of them used to be announced with a
     long wait, which is not the same thing as drama: drama is the band
     cutting out, the bars coming in and the camera finding a face, and
     then a hit — and all of that is under a second. `hush` is the
     breath before, `hit` is the blow, `end` gives the player their eyes
     back. A scene that was already cinematic (the fire's pouch, a
     banished player on their feet) stays cinematic. */
  const drama = new WeakMap();
  // the build a scene gets when there is no band to build with
  const NO_BUILD = { live: false, holding: false, p: 0, shape: null, release() { return 0; }, cancel() {} };
  let vig = null;
  const vignette = (on) => {
    if (!vig && typeof document !== 'undefined') vig = document.getElementById('drama-vignette');
    if (vig && vig.classList) vig.classList.toggle('on', !!on);
  };
  const Drama = {
    hush(stage, music, shot, o = {}) {
      Cine.bars(true);
      vignette(true);
      if (stage && stage.setCinematic && o.camera !== false) {
        if (!drama.has(stage)) {
          drama.set(stage, { was: !!stage.cinematic, controls: !!(stage.rig && stage.rig.controls) });
        }
        stage.setCinematic(true, shot || null, { speed: o.speed || 2.2, cut: !!o.cut, push: o.push });
      }
      if (music && music.silence && o.silent !== false) music.silence(true);
      return wait(o.hold != null ? o.hold : 0.6);
    },
    hit(stage, music, sting, o = {}) {
      if (music && sting && music.stinger) music.stinger(sting);
      else if (music && music.silence) music.silence(false);
      if (stage && stage.shake && o.shake !== 0) stage.shake(o.shake || 0.45);
      if (o.flash && typeof document !== 'undefined') {
        const el = document.getElementById('screen-flash');
        if (el && el.style) {
          el.style.transition = 'none';
          el.style.background = o.flash;
          el.style.opacity = '1';
          setTimeout(() => { el.style.transition = 'opacity .6s ease-out'; el.style.opacity = '0'; }, 80);
          setTimeout(() => { el.style.transition = ''; }, 900);
        }
      }
      if (typeof Input !== 'undefined' && Input.haptic) Input.haptic(o.haptic || 30);
    },
    shot(stage, shot, o = {}) {
      if (!stage || !stage.setShot) return;
      const go = () => stage.setShot(shot, { speed: o.speed || 1.6, cut: !!o.cut, push: o.push });
      /* A cut is a film's beat: with the recorded score playing, a hard
         cut waits for the next beat if it is under a quarter-second away.
         Staging only — nothing a rule waits on goes through here. */
      const d = o.cut && typeof Titles !== 'undefined' ? Titles.untilBeat('beat', 0.25) : null;
      if (d != null && d > 0.02) setTimeout(go, Math.round(d * 1000)); else go();
    },
    /* The long breath before an answer, which `hush` is the short one
       of: the bars and the dark edges as before, the camera if asked
       for, and under it the band's build (see `music/build.js`) — a
       crescendo that climbs to the top and holds there until somebody
       releases it with the answer. Returns the build. A scene with no
       band gets one that does nothing, so the staging is the same. */
    build(stage, music, shape, o = {}) {
      Cine.bars(true);
      vignette(true);
      if (stage && stage.setCinematic && o.camera !== false) {
        if (!drama.has(stage)) {
          drama.set(stage, { was: !!stage.cinematic, controls: !!(stage.rig && stage.rig.controls) });
        }
        stage.setCinematic(true, o.shot || null, { speed: o.speed || 2.2, cut: !!o.cut });
      }
      if (!music || !music.build) return NO_BUILD;
      return music.build({ shape, secs: o.secs, ramp: o.ramp, bed: o.bed });
    },
    /* Wait for a build to reach its top: at least `min` seconds and at
       most `max` from `since` (a `Date.now()`), and sooner than `min`
       never — so a screen with no band waits as long as one with. */
    peak(b, o = {}) {
      const since = o.since || Date.now();
      const min = o.min != null ? o.min : 0, max = o.max != null ? o.max : 8;
      return new Promise((resolve) => {
        const look = () => {
          const el = (Date.now() - since) / 1000;
          if (el >= max || (el >= min && (!b || !b.live || b.holding))) return resolve();
          setTimeout(look, 50);
        };
        look();
      });
    },
    end(stage, music) {
      Cine.bars(false);
      vignette(false);
      if (music && music.silent && music.silence) music.silence(false);
      const was = stage && drama.get(stage);
      if (!was) return;
      drama.delete(stage);
      if (!was.was && stage.setCinematic) {
        stage.setCinematic(false);
        if (!was.controls && stage.setControls) stage.setControls(false);
      }
    },
  };

  return { play, stop, run, wait, barrier, Cine, Drama,
           get active() { return active; },
           get running() { return !!active; },
           get performing() { return performing > 0; },
           get botSpeechBlocked() {
             const s = typeof Session !== 'undefined' && Session.state;
             return performing > 0 || !!(active && active.botIntroPending) || !!(s && s.phase === 'hill');
           } };
})();

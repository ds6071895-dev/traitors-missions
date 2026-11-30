/* ------------------------------------------------------------------
   music/tracks.js — the recorded score.

   The film score is rendered offline with ACE-Step 1.5 (see
   scripts/music-gen) into assets/music/*.m4a, with a manifest that knows
   each track's beat grid, where a build hits and where a bed loops.
   This file plays it, behind the very surface the synth `Score` in
   music.js has — `section`, `stinger`, `build` → `release`, `strike`,
   `coda`, `duck`, `silence`, `setTension`, `setMuffle`, `stop` — so the
   scenes do not know which band they have. `music/track-map.js` says
   which track a section, a stinger or a build shape means.

   Two ways to play a file:

     beds    long and looping: streamed through an <audio> element (a
             "deck") into Web Audio, so a phone never holds two minutes
             of decoded stereo in memory. Two decks crossfade on a
             downbeat; a bed that has looped twice hands over to the next
             one in its pool.
     builds  short and exact: decoded, cropped to the seconds around the
     & hits  impact, and played as buffers on the audio clock. A build is
             seeked so its top lands exactly `secs` from now, and holds
             there (a sample-exact loop of its last bars) until the
             answer comes; `strike` cuts everything, waits a breath and
             lands the hit, and returns that wait so the picture can land
             with it.

   No manifest, no decks, a file that will not play: Music falls back to
   the synth for that cue (`usable`), so the game is never silent.
------------------------------------------------------------------ */
const MusicTracks = (() => {
  const BASE = 'assets/music/';
  const EPS = 0.0001;
  const LEVEL = 0.62;          // a -14 LUFS master into the music bus; the synth sat a little under
  const TALK_DUCK = 0.28;      // as music.js: the most the band may sit at while somebody talks
  const SILENCE_MAX = 9;
  const CODA_MAX = 12;
  const HOLD_MAX = 14;         // as music/build.js
  const ROTATE_AFTER = 2;      // loops of one bed before the pool moves on
  const DANGER_MIN = 10;       // seconds between the castle's own changes of bed
  const MAX_DECKS = 4;

  let manifest = null;
  let status = 'idle';         // idle | loading | ready | failed
  let disabled = false;
  const bad = new Set();       // ids that would not load or play
  let failures = 0;

  const lite = () => !!(typeof AudioBus !== 'undefined' && AudioBus.lite && AudioBus.lite());
  // seconds of a build kept either side of its impact once decoded
  const PRE = () => (lite() ? 11 : 14);
  const POST = () => (lite() ? 6 : 9);
  const CACHE = () => (lite() ? 6 : 10);

  const ctxNow = () => (AudioBus.ctx ? AudioBus.ctx.currentTime : 0);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const meta = (id) => (manifest && manifest.tracks && manifest.tracks[id]) || null;
  const url = (id) => BASE + meta(id).file;
  const playable = (id) => !!meta(id) && !bad.has(id);

  /* ---------------- the manifest ---------------- */

  function setManifest(m) {
    manifest = m && m.tracks ? m : null;
    status = manifest ? 'ready' : 'failed';
    return status === 'ready';
  }

  function init() {
    if (status !== 'idle' || typeof fetch === 'undefined') return;
    try {
      const q = typeof location !== 'undefined' ? location.search || '' : '';
      if (/[?&]synth(=1)?(&|$)/.test(q)) { disabled = true; status = 'failed'; return; }
    } catch (e) {}
    status = 'loading';
    fetch(BASE + 'manifest.json', { cache: 'no-cache' })
      .then(r => (r.ok ? r.json() : null))
      .then(m => setManifest(m))
      .catch(() => { status = 'failed'; });
  }

  // can this cue be played from tracks right now?
  function usable(cue) {
    if (disabled || status !== 'ready' || failures >= 4) return false;
    if (typeof AudioBus === 'undefined' || !AudioBus.ready || !AudioBus.ctx) return false;
    if (typeof Audio === 'undefined') return false;
    const map = MusicTrackMap.sections[cue];
    if (!map) return false;
    // at least one bed must exist: this cue's own, or any other's to borrow
    const has = (m) => Object.values(m).some(e => e.bed && e.bed.some(playable));
    return has(map) || Object.values(MusicTrackMap.sections).some(has);
  }

  /* ---------------- decoded buffers (builds and hits) ---------------- */

  const BUF = new Map();       // id -> { p, buf, off0, used }

  function decodeData(ctx, ab) {
    return new Promise((res, rej) => {
      try {
        const p = ctx.decodeAudioData(ab, res, rej);
        if (p && p.then) p.then(res, rej);
      } catch (e) { rej(e); }
    });
  }

  // keep only the seconds around the impact: a phone does not need the whole build
  function crop(ctx, full, m) {
    const sr = full.sampleRate;
    const hit = m.hitAt != null ? m.hitAt : 0;
    const a = m.kind === 'hit' ? Math.max(0, hit - 0.05) : Math.max(0, hit - PRE());
    const b = Math.min(full.duration, (m.kind === 'hit' ? hit + 16 : hit + POST()));
    const n = Math.max(1, Math.floor((b - a) * sr));
    if (a <= 0.001 && n >= full.length - 1) return { buf: full, off0: 0 };
    const out = ctx.createBuffer(full.numberOfChannels, n, sr);
    for (let c = 0; c < full.numberOfChannels; c++) {
      out.getChannelData(c).set(full.getChannelData(c).subarray(Math.floor(a * sr), Math.floor(a * sr) + n));
    }
    return { buf: out, off0: a };
  }

  function decode(id) {
    const ctx = AudioBus.ctx;
    if (!ctx || !playable(id)) return Promise.resolve(null);
    let e = BUF.get(id);
    if (e) { e.used = Date.now(); return e.p; }
    e = { buf: null, off0: 0, used: Date.now() };
    e.p = fetch(url(id))
      .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('http ' + r.status))))
      .then(ab => decodeData(ctx, ab))
      .then(full => { const c = crop(ctx, full, meta(id)); e.buf = c.buf; e.off0 = c.off0; return e; })
      .catch(() => { bad.add(id); BUF.delete(id); return null; });
    BUF.set(id, e);
    // the least recently used go first; anything still loading stays
    if (BUF.size > CACHE()) {
      const old = [...BUF.entries()].filter(([, v]) => v.buf).sort((x, y) => x[1].used - y[1].used);
      while (BUF.size > CACHE() && old.length) BUF.delete(old.shift()[0]);
    }
    return e.p;
  }

  const ready = (id) => { const e = BUF.get(id); if (e && e.buf) { e.used = Date.now(); return e; } return null; };

  /* ---------------- decks (beds) ---------------- */

  const DECKS = [];
  let unlocked = false;

  // a quarter-second of silence, for blessing the decks inside a gesture
  let silentUrl = null;
  function silence() {
    if (silentUrl) return silentUrl;
    const n = 2400, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 9600, true); v.setUint32(28, 19200, true); v.setUint16(32, 2, true);
    v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
    try { silentUrl = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })); } catch (e) { silentUrl = ''; }
    return silentUrl;
  }

  function makeDeck() {
    const ctx = AudioBus.ctx;
    const el = new Audio();
    el.preload = 'auto';
    el.crossOrigin = 'anonymous';
    if ('playsInline' in el) el.playsInline = true;
    const node = ctx.createMediaElementSource(el);
    const gain = ctx.createGain();
    gain.gain.value = EPS;
    node.connect(gain);
    const d = { el, node, gain, owner: null, id: null, to: null, tok: 0 };
    el.addEventListener && el.addEventListener('error', () => {
      if (d.id && el.src && !/^blob:|^data:/.test(el.src)) { bad.add(d.id); failures++; if (d.owner) d.owner._deckFailed(d); }
    });
    DECKS.push(d);
    return d;
  }

  /* iOS lets a media element play without a tap only once a tap has
     played it. So the first gesture plays silence through every deck,
     and from then on they are ours. */
  function unlock() {
    if (unlocked || typeof Audio === 'undefined' || !AudioBus.ctx) return;
    unlocked = true;
    try {
      while (DECKS.length < 2) makeDeck();
      const src = silence();
      for (const d of DECKS) {
        if (!src || d.id) continue;
        d.el.src = src;
        const p = d.el.play();
        if (p && p.then) p.then(() => d.el.pause(), () => {});
      }
    } catch (e) {}
  }

  function acquire(owner, target) {
    let d = DECKS.find(x => !x.owner);
    if (!d && DECKS.length < MAX_DECKS) d = makeDeck();
    if (!d) { d = DECKS[0]; release(d); }
    d.owner = owner;
    d.tok++;
    try { d.gain.disconnect(); } catch (e) {}
    d.gain.connect(target);
    return d;
  }

  function release(d) {
    if (!d) return;
    d.tok++;
    try { d.el.pause(); } catch (e) {}
    try { d.gain.disconnect(); } catch (e) {}
    d.owner = null;
  }

  function deckStart(d, id, offset, fade, level = 1) {
    const ctx = AudioBus.ctx, t = ctx.currentTime;
    if (d.id !== id) { d.el.src = url(id); d.id = id; }
    try { d.el.currentTime = Math.max(0, offset || 0); } catch (e) {}
    const g = d.gain.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(EPS, t);
    g.linearRampToValueAtTime(level, t + Math.max(0.02, fade));
    const p = d.el.play();
    if (p && p.catch) p.catch(() => { if (d.owner) d.owner._deckFailed(d); });
  }

  function deckFade(d, fade) {
    if (!d) return;
    const ctx = AudioBus.ctx, t = ctx.currentTime, tok = ++d.tok;
    const g = d.gain.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(Math.max(EPS, g.value), t);
    g.linearRampToValueAtTime(EPS, t + Math.max(0.02, fade));
    setTimeout(() => { if (d.tok === tok) release(d); }, (Math.max(0.02, fade) + 0.08) * 1000);
  }

  /* ---------------- the score ---------------- */

  const DEAD = { live: false, holding: false, p: 0, shape: null, release() { return 0; }, cancel() {} };

  function parseRef(ref) {
    if (Array.isArray(ref)) { for (const r of ref) { const x = parseRef(r); if (x) return x; } return null; }
    if (!ref || typeof ref !== 'string') return null;
    const fromHit = ref.endsWith('@');
    const id = fromHit ? ref.slice(0, -1) : ref;
    return playable(id) ? { id, fromHit } : null;
  }

  // the top of a build: where the climb ends, which is the hit unless the track breathes first
  function topOf(m) {
    if (m.topAt != null) return m.topAt;
    return m.hitAt != null ? m.hitAt - 0.03 : m.duration;
  }

  class TrackScore {
    constructor(cueName, opts = {}) {
      this.ctx = AudioBus.ctx;
      this.dest = AudioBus.bus('music');
      this.map = MusicTrackMap.sections[cueName];
      this.ok = !!(this.ctx && this.dest && this.map && status === 'ready');
      this.tracks = true;
      if (!this.ok) return;
      const c = this.ctx;
      this.cueName = cueName;
      this.sections = this.map;              // reveal.js asks `sections[name]`
      this.names = Object.keys(this.map);
      this.level = LEVEL;
      this._live = opts._live || null;

      // bed and hits → out (level, silence, duck) → talk → muffle → music bus
      this.out = c.createGain(); this.out.gain.value = EPS;
      this.talk = c.createGain(); this.talk.gain.value = 1;
      this.muffle = c.createBiquadFilter(); this.muffle.type = 'lowpass'; this.muffle.frequency.value = 20000;
      this.out.connect(this.talk); this.talk.connect(this.muffle); this.muffle.connect(this.dest);
      // the bed has its own level (a hit pushes it down) and its own tone (the tension opens it)
      this.tone = c.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 20000; this.tone.Q.value = 0.5;
      this.bedBus = c.createGain(); this.bedBus.gain.value = 1;
      this.bedBus.connect(this.tone); this.tone.connect(this.out);
      this.fxBus = c.createGain(); this.fxBus.gain.value = 1;
      this.fxBus.connect(this.out);

      this.seed = opts.seed | 0;
      this.variant = opts.variant | 0;
      this.key = opts.key | 0;
      this.tension = 0.5; this.intensity = 1; this._tens = null; this._toneK = -1;
      this.flags = {};
      this.silent = false; this.paused = false;
      this._holdUntil = 0; this._ended = 0; this._silentAt = 0;
      this._build = null;
      this._hitUntil = 0;
      this._hits = [];
      this.bed = null;                       // { deck, id, pool, loops, xf }
      this._pending = null;                  // { id, pool, at, fade, offset }
      this._lastBed = null;
      this._keepDuck = 1;
      this._danger = { on: false, since: 0, at: -1e9 };
      this.speakDuck = true; this._talking = false;
      this.timer = null;
      this._picks = {};
      const first = opts.section && this.map[opts.section] ? opts.section : this.names[0];
      this.secName = first;
    }

    get sectionName() { return this.secName; }
    get part() { return null; }
    get gear() { return 0; }
    get bpm() { const m = this.bed && meta(this.bed.id); return m ? m.bpm : 120; }

    /* ---------------- choosing ---------------- */

    /* The same moment on the same night sounds the same for everybody
       in it; tomorrow, something else. A pool is walked from the score's
       variant, past anything that will not play. */
    _pick(pool, salt = 0) {
      if (!pool || !pool.length) return null;
      const n = pool.length;
      const start = ((this.variant | 0) + salt) % n;
      for (let k = 0; k < n; k++) {
        const id = pool[(start + k + n) % n];
        if (playable(id)) return id;
      }
      return null;
    }

    // one track per build shape for the life of this score, so it can be fetched ahead
    _pickBuild(shape) {
      const pool = MusicTrackMap.builds[shape] || MusicTrackMap.builds.banish;
      if (!(shape in this._picks)) {
        const h = Math.abs(Music.hash ? Music.hash(this.seed, this.variant, shape.length * 31 + shape.charCodeAt(0)) : this.variant);
        // any build at all is better than none: a handful of songs still gets its crescendos
        this._picks[shape] = this._pick(pool, h % pool.length)
          || this._pick([].concat(...Object.values(MusicTrackMap.builds)));
      }
      return this._picks[shape];
    }

    // the first bed this cue can play from any of its sections, then from the whole score
    _anyBed() {
      for (const e of Object.values(this.map)) { const id = e.bed && this._pick(e.bed); if (id) return id; }
      for (const sec of Object.values(MusicTrackMap.sections)) {
        for (const e of Object.values(sec)) { const id = e.bed && this._pick(e.bed); if (id) return id; }
      }
      return null;
    }

    /* ---------------- the transport ---------------- */

    start() {
      if (!this.ok || this.timer) return this;
      const c = this.ctx, t = c.currentTime;
      this.out.gain.cancelScheduledValues(t);
      this.out.gain.setValueAtTime(EPS, t);
      this.out.gain.linearRampToValueAtTime(this.level, t + 1.2);
      const clock = typeof Music !== 'undefined' && Music.clock;
      this.timer = clock ? clock.add(() => this._pump()) : (() => { const iv = setInterval(() => this._pump(), 60); return () => clearInterval(iv); })();
      this._enter(this.secName, { at: 'now', glide: 0.6 });
      this._warm();
      return this;
    }

    // fetch what this score will need, and the next scene's first beds
    _warm() {
      for (const shape of Object.keys(MusicTrackMap.builds)) {
        if ((MusicTrackMap.warm[this.cueName] || []).includes(shape)) {
          const id = this._pickBuild(shape);
          if (id) decode(id);
        }
      }
      for (const ref of MusicTrackMap.hits[this.cueName] || []) {
        const r = parseRef(MusicTrackMap.stingers[ref] || ref);
        if (r) decode(r.id);
      }
      const nextCues = MusicTrackMap.next[this.cueName] || [];
      setTimeout(() => {
        for (const cue of nextCues) {
          const sec = MusicTrackMap.sections[cue];
          const first = sec && Object.values(sec).find(e => e.bed);
          const id = first && this._pick(first.bed);
          if (id && typeof fetch !== 'undefined') fetch(url(id)).catch(() => {});
        }
      }, 8000);
    }

    section(name, o = {}) {
      if (!this.ok || !this.map[name]) return false;
      if (this._ended) this._ended = 0;
      this.secName = name;
      this._enter(name, o);
      return true;
    }

    _enter(name, o = {}) {
      const e = this.map[name];
      if (e.keep) {
        this._keepDuck = e.duck != null ? e.duck : 1;
        this._bedLevel(this._keepDuck, 0.8);
        if (!this.bed && !this._pending && this._lastBed) this._queue(this._lastBed.id, this._lastBed.pool, 0, 1.2);
        return;
      }
      this._keepDuck = 1;
      this._bedLevel(1, 0.6);
      // a score made by hand may not have this section's beds: borrow one of the cue's
      const id = this._pick(e.bed) || this._anyBed();
      if (!id) return;
      if (this.bed && this.bed.id === id && !this._pending) return;
      if (this._pending && this._pending.id === id) return;
      const now = this.ctx.currentTime;
      let at = now;
      if (o.at !== 'now' && this.bed) at = this.nextBeat(o.at === 'beat' ? 'beat' : 'bar');
      // a hit still ringing has the floor; the bed comes in under its tail
      if (this._hitUntil > at) at = this._hitUntil - 0.6;
      const glide = clamp(o.glide != null ? o.glide : 1.5, 0.25, 3.5);
      this._queue(id, e.bed, at - now, this.bed ? glide : Math.min(glide, 0.8), this._partOf(id));
    }

    /* One song, several parts. With only a few songs made, the same bed
       comes back scene after scene and day after day; starting it from a
       different bar line of its loop each time (chosen by the score's
       variant and the section, so everybody in the room hears the same)
       makes it sound like another part of the film rather than a repeat. */
    _partOf(id) {
      const m = meta(id);
      if (!m || m.loopStart == null || !m.downbeats || !m.downbeats.length) return 0;
      const n = (this.variant | 0) + this.names.indexOf(this.secName) * 3 + (this.cueName.length | 0);
      if (n % 4 === 0) return 0;                       // a quarter of the time, the top of the song
      const bars = m.downbeats.filter(b => b >= m.loopStart && b < m.loopEnd - 8);
      if (!bars.length) return 0;
      // phrase lines only (every fourth bar), so it starts where music starts
      const phrases = bars.filter((_, i) => i % 4 === 0);
      return phrases[(n * 7) % phrases.length];
    }

    _queue(id, pool, delay, fade, offset) {
      this._pending = { id, pool, at: this.ctx.currentTime + Math.max(0, delay), fade, offset };
      if (delay <= 0.03) this._startPending();
    }

    _startPending() {
      const P = this._pending;
      this._pending = null;
      if (!P || !playable(P.id)) return;
      const old = this.bed;
      const d = acquire(this, this.bedBus);
      deckStart(d, P.id, P.offset || 0, P.fade);
      if (old) deckFade(old.deck, P.fade);
      this.bed = { deck: d, id: P.id, pool: P.pool, loops: old && old.id === P.id ? old.loops : 0, xf: false };
      this._lastBed = { id: P.id, pool: P.pool };
    }

    _deckFailed(d) {
      if (!this.bed || this.bed.deck !== d) return;
      const pool = this.bed.pool;
      this.bed = null;
      release(d);
      const id = this._pick(pool);
      if (id) this._queue(id, pool, 0, 0.6);
    }

    _bedLevel(k, secs) {
      if (!this.ok) return;
      const t = this.ctx.currentTime, g = this.bedBus.gain;
      g.cancelScheduledValues(t);
      g.setValueAtTime(Math.max(EPS, g.value), t);
      g.linearRampToValueAtTime(Math.max(EPS, k), t + Math.max(0.03, secs));
    }

    /* The audio time of the next beat or bar line of the bed, from its
       beat grid and where the deck has got to. Now, if there is no bed. */
    nextBeat(unit = 'beat') {
      const now = this.ctx.currentTime;
      const b = this.bed, m = b && meta(b.id);
      if (!m || !b.deck) return now;
      const pos = b.deck.el.currentTime || 0;
      const grid = unit === 'bar' ? (m.downbeats || m.beats) : m.beats;
      if (!grid || !grid.length) return now;
      for (const x of grid) if (x > pos + 0.03) return now + Math.min(x - pos, unit === 'bar' ? 4 * 60 / m.bpm : 60 / m.bpm);
      return now;
    }

    beat() {
      const b = this.bed, m = b && meta(b.id);
      if (!m || !m.beats || !m.beats.length) return null;
      const spb = 60 / m.bpm, pos = b.deck.el.currentTime || 0;
      let last = m.beats[0];
      for (const x of m.beats) { if (x > pos) break; last = x; }
      const since = clamp(pos - last, 0, spb);
      return { spb, sinceBeat: since, toBeat: spb - since };
    }

    setTension(v, secs = 1.5) {
      if (!this.ok) return;
      const to = clamp(v, 0, 1);
      if (!(secs > 0)) { this.tension = to; this.intensity = 0.6 + 0.8 * to; this._tens = null; return; }
      this._tens = { from: this.tension, to, t0: this.ctx.currentTime, dur: secs };
    }
    setIntensity(v) {
      this.intensity = clamp(v, 0, 1.5);
      this.tension = clamp((this.intensity - 0.6) / 0.8, 0, 1);
      this._tens = null;
    }
    // the flags are read only for the castle's role-blind danger (see `_pump`)
    setFlag(name, on) { if (this.ok) this.flags[name] = !!on; }
    setFlags(o) { if (this.ok && o) for (const k in o) this.flags[k] = !!o[k]; }
    setKey(k) { this.key = k | 0; }
    setProgression() {}
    setGear() {}
    setVariant(n) { this.variant = n | 0; }
    riser() { return { stop() {} }; }

    setMuffle(v, time = 0.25) {
      if (!this.ok) return;
      const k = clamp(v, 0, 1);
      const hz2 = 20000 * Math.pow(420 / 20000, k);
      const t = this.ctx.currentTime, f = this.muffle.frequency;
      f.cancelScheduledValues(t);
      f.setValueAtTime(Math.max(20, f.value), t);
      f.exponentialRampToValueAtTime(Math.max(20, hz2), t + time);
    }

    setPaused(v) {
      if (!this.ok || this.paused === v) return;
      this.paused = v;
      const t = this.ctx.currentTime;
      this.out.gain.cancelScheduledValues(t);
      this.out.gain.setTargetAtTime(v || this.silent ? EPS : this.level, t, 0.12);
      if (this.bed) { try { if (v) this.bed.deck.el.pause(); else this.bed.deck.el.play().catch(() => {}); } catch (e) {} }
    }

    duck(amount = 0.35, time = 0.9) {
      if (!this.ok || this.paused || this.silent) return;
      if (this.ctx.currentTime < this._holdUntil) return;
      const t = this.ctx.currentTime, g = this.out.gain;
      g.cancelScheduledValues(t);
      g.setValueAtTime(Math.max(EPS, g.value), t);
      g.exponentialRampToValueAtTime(Math.max(0.02, this.level * amount), t + 0.08);
      g.exponentialRampToValueAtTime(this.level, t + Math.max(0.2, time));
    }

    // true silence; the bed keeps its place underneath, like the synth's clock
    silence(on = true) {
      if (!this.ok) return;
      const t = this.ctx.currentTime;
      if (!on && !this.silent && t < this._holdUntil) return;
      this.silent = !!on;
      this._silentAt = t;
      const g = this.out.gain;
      g.cancelScheduledValues(t);
      g.setValueAtTime(Math.max(EPS, g.value), t);
      if (on) g.exponentialRampToValueAtTime(EPS, t + 0.06);
      else if (!this.paused) g.linearRampToValueAtTime(this.level, t + 0.012);
    }

    speakerDuck(on) {
      this.speakDuck = !!on;
      if (!on && this.ok) { this._talking = false; this.talk.gain.setTargetAtTime(1, this.ctx.currentTime, 0.4); }
    }

    /* ---------------- hits ---------------- */

    /* Play a hit at T: a hit track from its impact, or the impact of a
       build. The bed steps back under it and comes up again as the tail
       dies. Returns the tail's length, or 0 if the hit is not loaded
       yet (it is fetched for next time, and the bed breathes instead). */
    _hit(ref, T, o = {}) {
      const r = parseRef(ref);
      if (!r) return 0;
      const e = ready(r.id);
      if (!e) { decode(r.id); if (o.duck != null) this._breathe(0.6); return 0; }
      const m = meta(r.id);
      const from = Math.max(0, (m.hitAt != null ? m.hitAt : 0) - e.off0 - 0.004);
      const src = this.ctx.createBufferSource();
      src.buffer = e.buf;
      const g = this.ctx.createGain();
      g.gain.value = o.gain != null ? o.gain : 1;
      src.connect(g); g.connect(this.fxBus);
      const at = Math.max(this.ctx.currentTime + 0.005, T);
      src.start(at, from);
      const tail = Math.max(0, e.buf.duration - from);
      const H = { src, g, end: at + tail };
      this._hits.push(H);
      src.onended = () => { this._hits = this._hits.filter(x => x !== H); try { g.disconnect(); } catch (x) {} };
      this._hitUntil = Math.max(this._hitUntil, at + Math.min(tail, 4.5));
      if (o.duck != null) {
        const b = this.bedBus.gain, k = this._keepDuck;
        b.cancelScheduledValues(at - 0.001 > this.ctx.currentTime ? this.ctx.currentTime : at);
        b.setValueAtTime(Math.max(EPS, b.value), Math.max(this.ctx.currentTime, at - 0.03));
        b.linearRampToValueAtTime(Math.max(EPS, o.duck * k), at + 0.04);
        b.setValueAtTime(Math.max(EPS, o.duck * k), at + Math.min(tail, 3));
        b.linearRampToValueAtTime(k, at + Math.min(tail, 3) + 2);
      }
      return tail;
    }

    // the bed takes a breath: a little dip that marks a moment without a track of its own
    _breathe(k) {
      const t = this.ctx.currentTime, g = this.bedBus.gain, base = this._keepDuck;
      g.cancelScheduledValues(t);
      g.setValueAtTime(Math.max(EPS, g.value), t);
      g.linearRampToValueAtTime(Math.max(EPS, base * k), t + 0.05);
      g.linearRampToValueAtTime(base, t + 0.7);
    }

    _cutHits(fade) {
      const t = this.ctx.currentTime;
      for (const H of this._hits) {
        try {
          H.g.gain.cancelScheduledValues(t);
          H.g.gain.setValueAtTime(Math.max(EPS, H.g.gain.value), t);
          H.g.gain.linearRampToValueAtTime(EPS, t + fade);
          H.src.stop(t + fade + 0.02);
        } catch (e) {}
      }
      this._hits = [];
      this._hitUntil = 0;
    }

    stinger(kind, o = {}) {
      if (!this.ok) return;
      const s = MusicTrackMap.stingers[kind];
      if (s == null) return;
      if (this.silent) this.silence(false);
      if (!Array.isArray(s) && typeof s === 'object') { if (s.duck < 1) this._breathe(s.duck); return; }
      const T = o.at === 'bar' ? this.nextBeat('bar') : o.at === 'beat' ? this.nextBeat('beat') : this.ctx.currentTime + 0.01;
      this._hit(s, T, { duck: 0.3 });
    }

    /* ---------------- builds ---------------- */

    build(o = {}) {
      if (!this.ok) return DEAD;
      if (this._build) this._build.cancel(0.2);
      if (this.silent) this.silence(false);
      if (o.bed && this.map[o.bed]) this.section(o.bed, { at: 'now', glide: 0.3 });
      const shape = o.shape || 'banish';
      const S = (typeof MusicBuild !== 'undefined' && MusicBuild.SHAPES[shape]) || { ramp: 4, breath: 0.4 };
      const id = this._pickBuild(shape);
      const timed = o.secs > 0;
      const len = Math.max(0.6, timed ? o.secs : (o.ramp || S.ramp));
      const c = this.ctx, now = c.currentTime;
      const t0 = now + 0.03, tTop = t0 + len;
      const e = id && ready(id);
      if (id && !e) decode(id);
      const self = this;
      let src = null, g = null, dead = false;

      if (e) {
        const m = meta(id);
        const top = topOf(m) - e.off0;
        const bar = 4 * 60 / (m.bpm || 120);
        let offset = top - len, startAt = t0;
        if (offset < 0) { startAt = t0 - offset; offset = 0; }
        src = c.createBufferSource();
        src.buffer = e.buf;
        // at the top it holds: the last bar or two before the impact, over and over
        const loopLen = Math.min(top - 0.05, len < 3 ? bar : 2 * bar);
        if (loopLen > 0.3) { src.loop = true; src.loopStart = top - loopLen; src.loopEnd = top; }
        g = c.createGain();
        g.gain.setValueAtTime(EPS, now);
        g.gain.linearRampToValueAtTime(o.gain != null ? Math.min(1.3, o.gain) : 1, startAt + (offset > 0 ? 0.25 : 0.05));
        src.connect(g); g.connect(this.fxBus);
        src.start(startAt, offset);
        // the build takes over from the bed as it climbs
        const b = this.bedBus.gain;
        b.cancelScheduledValues(now);
        b.setValueAtTime(Math.max(EPS, b.value), now);
        b.linearRampToValueAtTime(0.12 * this._keepDuck, now + Math.max(0.4, len * 0.7));
      }

      function kill(fade) {
        if (dead) return;
        dead = true; H.live = false;
        if (self._build === H) self._build = null;
        if (src) {
          const t = c.currentTime;
          try {
            g.gain.cancelScheduledValues(t);
            g.gain.setValueAtTime(Math.max(EPS, g.gain.value), t);
            g.gain.linearRampToValueAtTime(EPS, t + Math.max(0.02, fade));
            src.stop(t + Math.max(0.02, fade) + 0.02);
          } catch (x) {}
        }
      }

      const H = {
        live: true, shape, t0, tTop, timed, id,
        get p() { return clamp((c.currentTime - t0) / len, 0, 1); },
        get holding() { return c.currentTime >= tTop; },
        pump(tNow) { if (!dead && tNow > tTop + HOLD_MAX) H.cancel(1.5); },
        release(sting, r = {}) {
          if (dead) {
            if (sting) self.stinger(sting, r);
            if (r.then) self.section(r.then, { at: 'now', glide: 0.3 });
            return 0;
          }
          kill(0.04);
          return self.strike(sting, Object.assign({ breath: S.breath, _from: e ? id : null }, r));
        },
        cancel(fade = 0.3) {
          if (dead) return;
          kill(fade);
          self._bedLevel(self._keepDuck, 0.8);
        },
      };
      this._build = H;
      return H;
    }

    /* The hit after a breath. Everything sounding is cut, the room holds
       its breath for `breath` seconds, then the hit lands — the answer's
       own track, or the build's own impact — and the next bed comes in
       under its tail. Returns the breath, so the picture lands with it. */
    strike(sting, o = {}) {
      if (!this.ok) return 0;
      const c = this.ctx, now = c.currentTime;
      const breath = Math.max(0, o.breath != null ? o.breath : 0.4);
      const T = now + breath + 0.02;
      if (this._build) { const b = this._build; this._build = null; try { b.cancel(0.04); } catch (e) {} }
      this._cutHits(0.04);
      // the bed is cut, not turned down
      const was = this.bed;
      if (was) { deckFade(was.deck, 0.04); this.bed = null; }
      this._pending = null;

      // which hit answers
      const own = MusicTrackMap.stingers[sting];
      let ref = null;
      const isRef = (v) => typeof v === 'string' || Array.isArray(v);
      if (MusicTrackMap.answers.has(sting) && isRef(own)) ref = own;
      else if (o._from) ref = o._from + '@';
      else if (isRef(own)) ref = own;
      const tail = ref ? this._hit(ref, T, {}) : 0;

      // and what comes after it
      this._ended = o.end ? T - 0.001 : 0;
      const g = this.out.gain;
      this.silent = false;
      this._holdUntil = T;
      g.cancelScheduledValues(now);
      g.setValueAtTime(Math.max(EPS, g.value), now);
      if (breath > 0.05) { g.linearRampToValueAtTime(EPS, now + 0.04); g.setValueAtTime(EPS, T - 0.004); }
      g.linearRampToValueAtTime(this.paused ? EPS : this.level, T + 0.01);
      const bb = this.bedBus.gain;
      bb.cancelScheduledValues(now);
      bb.setValueAtTime(this._keepDuck, T);

      if (!o.end) {
        const then = o.then && this.map[o.then] ? o.then : null;
        // `ring`: how long the hit is left alone before the band comes back —
        // long after an innocent is sent home, short when a Traitor is caught
        const ring = o.ring != null ? Math.max(0.02, o.ring) : tail > 0 ? Math.min(3.2, tail * 0.45) : 0.02;
        if (then) {
          this.secName = then;
          const e = this.map[then];
          if (e.bed) { const id = this._pick(e.bed); if (id) this._queue(id, e.bed, T + ring - now, tail > 0 ? 2 : 0.4); }
          else if (was) this._queue(was.id, was.pool, T + ring - now, tail > 0 ? 2 : 0.4, this._resumeAt(was.id));
        } else if (was) {
          this._queue(was.id, was.pool, T + ring - now, tail > 0 ? 2 : 0.4, this._resumeAt(was.id));
        }
      }
      return T - now;
    }

    // where a bed picks up again after a hit: the top of its loop, a downbeat
    _resumeAt(id) { const m = meta(id); return (m && m.loopStart) || 0; }

    /* The end of a scene: the bed lands on its next bar line and dies
       away, instead of being stopped mid-phrase. */
    coda(o = {}) {
      if (!this.ok || this._ended) return 0;
      const now = this.ctx.currentTime;
      const T = this.nextBeat(o.at === 'beat' ? 'beat' : 'bar');
      const ring = o.ring != null ? o.ring : 2.8;
      this._ended = T;
      this._pending = null;
      if (this._build) this._build.cancel(0.3);
      const b = this.bedBus.gain;
      b.cancelScheduledValues(now);
      b.setValueAtTime(Math.max(EPS, b.value), T);
      b.linearRampToValueAtTime(EPS, T + ring * 0.8);
      const lead = T - now;
      setTimeout(() => { if (this._ended === T) this.stop(0.3); }, (lead + ring * 0.85) * 1000);
      return lead;
    }

    stop(fade = 1.2) {
      if (!this.ok) return;
      if (this._live) this._live.delete(this);
      if (this._build) this._build.cancel(Math.min(0.3, fade));
      if (this.timer) { this.timer(); this.timer = null; }
      const t = this.ctx.currentTime, g = this.out.gain;
      g.cancelScheduledValues(t);
      g.setValueAtTime(Math.max(EPS, g.value), t);
      g.exponentialRampToValueAtTime(EPS, t + Math.max(0.05, fade));
      const bed = this.bed;
      this.bed = null; this._pending = null;
      setTimeout(() => {
        if (bed) release(bed.deck);
        this._cutHits(0.02);
        try { this.out.disconnect(); } catch (e) {}
        try { this.bedBus.disconnect(); } catch (e) {}
      }, (Math.max(0.05, fade) + 0.2) * 1000);
      this._stopped = true;
    }

    /* ---------------- the clock ---------------- */

    _pump() {
      if (!this.ok || this._stopped) return;
      const now = this.ctx.currentTime;
      if (this.silent && now - (this._silentAt || now) > SILENCE_MAX) this.silence(false);
      if (this._ended && now > this._ended + CODA_MAX) {
        this._ended = 0;
        if (!this.bed && this._lastBed) this._queue(this._lastBed.id, this._lastBed.pool, 0, 1.5);
      }
      if (this._pending && now >= this._pending.at - 0.03) this._startPending();
      if (this._build) { try { this._build.pump(now); } catch (e) { this._build = null; } }
      if (this.paused) return;

      // the tension walks; it opens the bed's tone and lifts its level a touch
      if (this._tens) {
        const k = clamp((now - this._tens.t0) / this._tens.dur, 0, 1);
        this.tension = this._tens.from + (this._tens.to - this._tens.from) * k;
        this.intensity = 0.6 + 0.8 * this.tension;
        if (k >= 1) this._tens = null;
      }
      const tk = Math.round(clamp(this.tension / 0.55, 0, 1) * 20) / 20;
      if (tk !== this._toneK) {
        this._toneK = tk;
        this.tone.frequency.setTargetAtTime(1600 * Math.pow(20000 / 1600, tk), now, 0.4);
      }

      if (this.speakDuck) {
        let loud = false;
        try {
          loud = (typeof VoiceChat !== 'undefined' && VoiceChat.talkers && VoiceChat.talkers().length > 0)
            || (typeof Voice !== 'undefined' && !!Voice.speaking);
        } catch (e) {}
        if (loud !== this._talking) {
          this._talking = loud;
          this.talk.gain.setTargetAtTime(loud ? TALK_DUCK : 1, now, loud ? 0.08 : 0.8);
        }
      }

      this._dangerTick(now);

      // the bed: loop on its loop points, and move on through its pool
      const b = this.bed;
      if (!b || b.xf || this._pending) return;
      const m = meta(b.id), el = b.deck.el;
      if (!m) return;
      const pos = el.currentTime || 0;
      const spb = 60 / (m.bpm || 120);
      if (m.loopEnd && pos >= m.loopEnd - spb) {
        b.loops++;
        const others = (b.pool || []).filter(x => x !== b.id && playable(x));
        if (b.loops >= ROTATE_AFTER && others.length && !this._dangerOwns()) {
          // a long scene does not hear one track four times: the pool moves on
          const next = others[(b.loops + this.variant) % others.length];
          const nm = meta(next);
          this._queue(next, b.pool, 0, 2.4, (nm && nm.loopStart) || 0);
        } else {
          // round again: the same track from the top of its loop, a beat's crossfade
          const left = Math.max(0, m.loopEnd - pos);
          this._queue(b.id, b.pool, 0, Math.max(0.25, left + spb * 0.5), Math.max(0, m.loopStart - left));
          if (this.bed) this.bed.loops = b.loops;
        }
      } else if (el.ended || (!m.loopEnd && pos >= m.duration - 0.3)) {
        // a one-shot that has finished: it stays finished
        this.bed = null;
        release(b.deck);
      }
    }

    /* The castle moves to a darker bed on its own when the moment turns
       dangerous for you — shut in with somebody, or followed. Role-blind
       flags only: what plays from your speaker is heard by every open
       microphone in the room, so nothing private may change it (the
       poison flags are ignored here). */
    _dangerOwns() { return this._danger.on; }
    _dangerTick(now) {
      const pool = MusicTrackMap.danger[this.cueName];
      if (!pool || !this.bed) return;
      const cur = this.map[this.secName];
      if (!cur || !cur.bed || cur.bed === pool || cur.bed.every(x => pool.includes(x))) return;
      const want = !!(this.flags.sealed || this.flags.followed);
      const D = this._danger;
      if (want !== D.on && now - D.at > DANGER_MIN) {
        D.on = want; D.at = now;
        const id = want ? this._pick(pool) : this._pick(cur.bed);
        if (id && id !== this.bed.id) this._queue(id, want ? pool : cur.bed, this.nextBeat('bar') - now, 2.5);
      }
    }
  }

  function score(cue, opts = {}, live) {
    return new TrackScore(cue, Object.assign({}, opts, { _live: live }));
  }

  // the live score's next beat, for staging that wants to land on it
  function nextBeatOf(live, unit) {
    for (const s of live || []) if (s && s.tracks && s.ok && s.bed) return s.nextBeat(unit);
    return null;
  }

  if (typeof window !== 'undefined' && typeof document !== 'undefined') init();

  return { init, setManifest, usable, score, decode, unlock, nextBeatOf, TrackScore, DEAD,
           get status() { return status; }, get manifest() { return manifest; },
           get bad() { return bad; }, disable(v = true) { disabled = !!v; },
           get disabled() { return disabled; }, topOf, meta, url };
})();

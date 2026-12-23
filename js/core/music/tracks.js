/* ------------------------------------------------------------------
   music/tracks.js — the recorded score.

   The film score is written for this game, as code, and rendered offline
   with a sampled orchestra (see scripts/score) into assets/music/*.m4a,
   with a manifest that knows each track's beat grid, where a build hits
   and where a bed loops. This file plays it, behind the very surface the
   synth `Score` in music.js has — `section`, `stinger`, `build` →
   `release`, `strike`, `coda`, `duck`, `silence`, `setTension`,
   `setMuffle`, `stop` — so the scenes do not know which band they have.
   `music/track-map.js` says which track a section, a stinger or a build
   shape means.

   Nothing is ever cut from one song into another. A song that is leaving
   *sinks*: it darkens and backs away into the hall (`deckSink`). Over it
   plays a link — a few seconds of orchestra that starts on the old song's
   chord, turns it, hangs on the dominant of the new one, breathes, and
   lands on the new song's first bar (`_go`). The links are written for
   every pair of keys, in four manners: quick, grand, dark and bright.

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
  const STOP_MIN = 2.6;        // seconds: the shortest a scene's band may take to go
  const HOLD_MAX = 14;         // as music/build.js
  const ROTATE_AFTER = 2;      // loops of one bed before the pool moves on
  const DANGER_MIN = 10;       // seconds between the castle's own changes of bed
  const MAX_DECKS = 5;
  const SINK = 5.0;            // seconds a song takes to go under when a scene ends
  const FRESH = 7;             // seconds after which a song that has gone is no longer in anybody's ear
  const LINK_WAIT = 0.9;       // seconds a change waits for its link to load before going without
  const PRE_ROLL = 0.25;       // seconds of silence or run-up every bed has before its first bar

  let manifest = null;
  let status = 'idle';         // idle | loading | ready | failed
  let disabled = false;
  const bad = new Set();       // ids that would not load or play
  let failures = 0;

  const lite = () => !!(typeof AudioBus !== 'undefined' && AudioBus.lite && AudioBus.lite());
  // seconds of a build kept either side of its impact once decoded
  const PRE = () => (lite() ? 11 : 14);
  const POST = () => (lite() ? 8 : 12);
  // a reveal's own track is the music of the moment after it: keep most of it
  const HIT_KEEP = () => (lite() ? 26 : 44);
  const EDGE_OUT = 3.0;        // seconds a cropped buffer fades out over, so it never stops dead
  const EDGE_IN = 0.08;        // and in, where it was cut out of the middle of a bar
  const CACHE = () => (lite() ? 10 : 18);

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
    // a link is all bridge: every second of it is used
    if (m.kind === 'link') return { buf: full, off0: 0 };
    const sr = full.sampleRate;
    const hit = m.hitAt != null ? m.hitAt : 0;
    const a = m.kind === 'hit' ? Math.max(0, hit - 0.05) : Math.max(0, hit - PRE());
    const b = Math.min(full.duration, (m.kind === 'hit' ? hit + HIT_KEEP() : hit + POST()));
    const n = Math.max(1, Math.floor((b - a) * sr));
    if (a <= 0.001 && n >= full.length - 1) return { buf: full, off0: 0 };
    const out = ctx.createBuffer(full.numberOfChannels, n, sr);
    for (let c = 0; c < full.numberOfChannels; c++) {
      out.getChannelData(c).set(full.getChannelData(c).subarray(Math.floor(a * sr), Math.floor(a * sr) + n));
    }
    fadeEdges(out, a > 0.001 && m.kind !== 'hit', b < full.duration - 0.01);
    return { buf: out, off0: a };
  }

  /* A crop ends wherever the arithmetic said, usually mid-phrase: the
     last seconds are faded (an equal-power curve, so it sounds like the
     band letting go, not a fader), and a crop that starts mid-bar gets a
     few milliseconds in so it does not click. */
  function fadeEdges(buf, fin, fout) {
    const sr = buf.sampleRate, n = buf.length;
    const nOut = fout ? Math.min(n, Math.floor(EDGE_OUT * sr)) : 0;
    const nIn = fin ? Math.min(n - nOut, Math.floor(EDGE_IN * sr)) : 0;
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < nIn; i++) d[i] *= Math.sin((i / nIn) * Math.PI / 2);
      for (let i = 0; i < nOut; i++) d[n - 1 - i] *= Math.sin((i / nOut) * Math.PI / 2);
    }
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
    // its own tone and its own way into the hall, for when it is let go (`deckSink`)
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 20000; lp.Q.value = 0.4;
    const send = ctx.createGain();
    send.gain.value = 0;
    node.connect(gain);
    gain.connect(lp); lp.connect(send);
    const d = { el, node, gain, lp, send, owner: null, id: null, to: null, tok: 0 };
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
        if (p && p.then) p.then(() => { if (!d.owner) d.el.pause(); }, () => {});   // unless a song has it already
      }
    } catch (e) {}
  }

  function acquire(owner, target) {
    let d = DECKS.find(x => !x.owner);
    if (!d && DECKS.length < MAX_DECKS) d = makeDeck();
    if (!d) { d = DECKS[0]; release(d); }
    d.owner = owner;
    d.tok++;
    try { d.lp.disconnect(); } catch (e) {}
    d.lp.connect(target);
    d.lp.connect(d.send);
    return d;
  }

  function release(d) {
    if (!d) return;
    d.tok++;
    try { d.el.pause(); } catch (e) {}
    try { d.lp.disconnect(); } catch (e) {}
    d.owner = null;
  }

  /* The hall the songs go away into: three seconds of a big stone room,
     made once. A small phone does without it. */
  let hallIn = null;
  function hall() {
    if (hallIn || lite()) return hallIn;
    const ctx = AudioBus.ctx;
    if (!ctx || !ctx.createConvolver) return null;
    try {
      const sr = ctx.sampleRate, n = Math.floor(3.2 * sr);
      const ir = ctx.createBuffer(2, n, sr);
      for (let c = 0; c < 2; c++) {
        const d = ir.getChannelData(c);
        let x = 12345 + c * 777, z = 0, e = 0;
        for (let i = 0; i < n; i++) {
          x = (Math.imul(x, 1664525) + 1013904223) | 0;
          const t = i / sr;
          // it darkens as it dies
          z += (0.08 + 0.5 * Math.exp(-t * 1.6)) * (x / 2147483648 - z);
          d[i] = z * Math.exp(-t * 2.2) * Math.min(1, t * 45);
          e += d[i] * d[i];
        }
        const k = 1 / Math.sqrt(e || 1);
        for (let i = 0; i < n; i++) d[i] *= k;
      }
      const conv = ctx.createConvolver();
      conv.normalize = false;
      conv.buffer = ir;
      const lvl = ctx.createGain();
      lvl.gain.value = LEVEL;
      conv.connect(lvl); lvl.connect(AudioBus.bus('music'));
      hallIn = conv;
    } catch (e) { hallIn = null; }
    return hallIn;
  }

  /* Let a song go, as a film does: the top closes, it backs off into the
     hall, and it is gone in `secs` without ever having stopped. */
  function deckSink(d, secs) {
    if (!d) return;
    const ctx = AudioBus.ctx, t = ctx.currentTime, tok = ++d.tok;
    const g = d.gain.gain, f = d.lp.frequency, w = d.send.gain;
    const now = Math.max(EPS, g.value);
    g.cancelScheduledValues(t);
    g.setValueAtTime(now, t);
    g.linearRampToValueAtTime(Math.max(EPS, now * 0.78), t + secs * 0.45);
    g.linearRampToValueAtTime(EPS, t + secs);
    f.cancelScheduledValues(t);
    f.setValueAtTime(18000, t);
    f.exponentialRampToValueAtTime(1800, t + secs * 0.4);
    f.exponentialRampToValueAtTime(260, t + secs);
    const h = hall();
    if (h) {
      try { d.send.connect(h); } catch (e) {}
      w.cancelScheduledValues(t);
      w.setValueAtTime(EPS, t);
      w.linearRampToValueAtTime(0.7, t + secs * 0.45);
    }
    setTimeout(() => { if (d.tok === tok) release(d); }, (secs + 0.1) * 1000);
  }

  // fetched and wound to its place, but not started: so it can come in on the second
  function deckLoad(d, id, offset) {
    const at = Math.max(0, offset || 0);
    if (d.id !== id) { d.el.src = url(id); d.id = id; }
    try { if (Math.abs((d.el.currentTime || 0) - at) > 0.01) d.el.currentTime = at; } catch (e) {}
  }

  function deckStart(d, id, offset, fade, level = 1) {
    const ctx = AudioBus.ctx, t = ctx.currentTime;
    deckLoad(d, id, offset);
    d.lp.frequency.cancelScheduledValues(t);
    d.lp.frequency.setValueAtTime(20000, t);
    d.send.gain.cancelScheduledValues(t);
    d.send.gain.setValueAtTime(0, t);
    try { d.send.disconnect(); } catch (e) {}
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

  /* A bed's phrase lines (every fourth downbeat inside its loop, where
     music starts) with how loud the eight bars after each one are, from
     the manifest's energy curve (dB, a value every half second or so). */
  const PHR = new Map();
  function phrasesOf(id) {
    if (PHR.has(id)) return PHR.get(id);
    const m = meta(id);
    let out = [];
    if (m && m.loopStart != null && m.downbeats && m.downbeats.length) {
      const bars = m.downbeats.filter(b => b >= m.loopStart && b < m.loopEnd - 20);   // with room to be heard before it comes round
      const E = Array.isArray(m.energy) ? m.energy : null;
      const hop = E && E.length ? m.duration / E.length : 0;
      const spanSecs = 8 * 4 * 60 / (m.bpm || 120);
      out = bars.filter((_, i) => i % 4 === 0).map((t) => {
        let e = 0;
        if (hop > 0) {
          const a = Math.floor(t / hop), b = Math.min(E.length, Math.max(a + 1, Math.floor((t + spanSecs) / hop)));
          let sum = 0, k = 0;
          for (let i = a; i < b; i++) if (isFinite(E[i])) { sum += Math.pow(10, E[i] / 10); k++; }
          e = k ? 10 * Math.log10(sum / k) : 0;
        }
        return { t, e };
      });
    }
    PHR.set(id, out);
    return out;
  }

  /* ---------------- what is in the room's ear ---------------- */

  const tonicOf = (id) => { const m = meta(id); return m && typeof m.key === 'string' ? m.key.charAt(0) : null; };
  // the last song anybody heard, whichever scene it belonged to, and when it began to go
  /* The last dozen songs heard, oldest first, over every scene: pools
     overlap and days are few, and nothing should come round again while
     there is a song nobody has heard. */
  const HEARD = [];
  const EAR = { tonic: null, gone: 0, led: false };
  // the link that is playing, if one is: { to, landAt, g, src }
  let LINK = null;
  // what the film before a room promised it would open on: { cue, section, id }
  let LED = null;
  function heard() {
    if (!EAR.tonic) return null;
    return !EAR.gone || ctxNow() - EAR.gone < FRESH ? EAR.tonic : null;
  }
  function linkId(style, from, to) {
    if (!from || !to) return null;
    for (const st of [style, 'grand', 'quick']) {
      const id = `link-${st}-${from}${to}`;
      if (playable(id)) return id;
    }
    return null;
  }
  const mannerFor = (cue, section) => MusicTrackMap.mannerOf[cue + ':' + section] || MusicTrackMap.manner[cue] || 'grand';
  const linkNow = () => (LINK && ctxNow() < LINK.landAt - 0.35 ? LINK : null);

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
      this._leads = opts.leads || null;      // the bed the next scene opens on, if it is known (`leadsTo`)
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
      this._where = {};                      // where each bed had got to when it was last cut off
      this._uses = {};                       // how often a section or a hit has come round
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
      let stale = null;
      for (let k = 0; k < n; k++) {
        const id = pool[(start + k + n) % n];
        if (!playable(id)) continue;
        // something this player heard a scene or two ago can wait, if there is anything else
        if (!HEARD.includes(id)) return id;
        if (!stale || HEARD.indexOf(id) < HEARD.indexOf(stale)) stale = id;
      }
      return stale;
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

    /* The hit a stinger means. A pool of them is walked, so the third
       Traitor of the night does not fall to the same chord as the first;
       two stingers with one pool (the two role cards) always agree. */
    _refFor(kind) {
      const s = MusicTrackMap.stingers[kind];
      if (!Array.isArray(s)) return typeof s === 'string' ? s : null;
      const pool = s.filter(r => parseRef(r));
      if (!pool.length) return null;
      const name = s.join();
      let h = 0;
      for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) | 0;
      return pool[(Math.abs(h) + Math.abs(this.seed % 97) + (this.variant | 0) + (this._uses[name] | 0)) % pool.length];
    }
    _used(kind) {
      const s = MusicTrackMap.stingers[kind];
      if (!Array.isArray(s)) return;
      const name = s.join();
      this._uses[name] = (this._uses[name] | 0) + 1;
      const next = parseRef(this._refFor(kind));
      if (next) decode(next.id);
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
      this.out.gain.linearRampToValueAtTime(this.level, t + (heard() ? 0.4 : 2.2));
      const clock = typeof Music !== 'undefined' && Music.clock;
      this.timer = clock ? clock.add(() => this._pump()) : (() => { const iv = setInterval(() => this._pump(), 60); return () => clearInterval(iv); })();
      this._first = true;
      this._enter(this.secName, { at: 'now', glide: 0.6 });
      this._first = false;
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
        const r = parseRef(this._refFor(ref));
        if (r) decode(r.id);
      }
      this._warmLinks();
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

    // the quick links out of the song that is playing, into the other songs of this scene
    _warmLinks() {
      if (this._leads) { const id = linkId(this._leads.style, this.bed && tonicOf(this.bed.id), tonicOf(this._leads.id)); if (id) decode(id); }
      const from = this.bed ? tonicOf(this.bed.id) : null;
      if (!from) return;
      const want = new Set();
      for (const e of Object.values(this.map)) if (e.bed) { const id = linkId('quick', from, tonicOf(this._pick(e.bed))); if (id) want.add(id); }
      [...want].slice(0, 4).forEach(decode);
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
      const wasDuck = this._keepDuck;
      this._keepDuck = 1;
      this._bedLevel(1, wasDuck < 0.9 ? 2 : 0.6);
      // a score made by hand may not have this section's beds: borrow one of the cue's
      // back in the same section later the same night: the next song of its pool
      const seen = this._uses['s:' + name] | 0;
      // the film before this room has already led everybody to one of these
      const led = LED && LED.cue === this.cueName && LED.section === name && playable(LED.id) ? LED.id : null;
      if (this._first || led) LED = null;
      const id = led || this._pick(e.bed, seen) || this._anyBed();
      if (!id) return;
      if (this.bed && this.bed.id === id && !this._pending) return;
      if (this._pending && this._pending.id === id) return;
      this._uses['s:' + name] = seen + 1;
      const now = this.ctx.currentTime;
      let at = now;
      if (o.at !== 'now' && this.bed) at = this.nextBeat(o.at === 'beat' ? 'beat' : 'bar');
      // a hit still ringing has the floor; the bed comes in under its tail
      if (this._hitUntil > at) at = this._hitUntil - 0.6;
      const glide = clamp(o.glide != null ? o.glide : 1.5, 0.25, 4);
      // a hit still ringing goes as the new bed arrives, not on top of it
      if (this._hits.length) this._fadeHits(at, Math.max(glide, 1.5) + 0.5);
      // the credits let the verdict have its say first
      if (e.after && this.bed && this.bed.at != null) at = Math.max(at, this.bed.at + e.after);
      const off = this._partOf(id);
      // a hit is its own bridge, and a scene that says "now" means now: everything else is led there
      const urgent = o.at === 'now' && glide < 0.5 && !this._first;
      if (!urgent && !this._hits.length && this._go(id, e.bed, off, { at, style: this._first ? null : 'quick' })) return;
      this._queue(id, e.bed, at - now, this.bed ? glide : Math.min(glide, 1.2), off);
    }

    /* Lead the room from the song in its ear to this one: the old one
       sinks, a link plays over it, and the new one comes in on the bar
       the link lands on. False if there is nothing to lead from, or no
       link: the caller crosses over by itself. `style` left out is the
       manner of this scene's own opening. */
    _go(id, pool, offset, o = {}) {
      const from = this.bed ? tonicOf(this.bed.id) : heard();
      const now = this.ctx.currentTime;
      const running = linkNow();
      // the scene before has already begun to lead here (`stop`)
      if (running && !this.bed) {
        this._prep(id, offset);
        this._pending = { id, pool, at: running.landAt, fade: 0.06, offset };
        return true;
      }
      // a room that took longer to stand up than its link did: it is in the key already, so just come in
      if (!this.bed && EAR.led && from === tonicOf(id)) return false;
      const lid = linkId(o.style || mannerFor(this.cueName, this.secName), from, tonicOf(id));
      if (!lid) return false;
      this._pending = { id, pool, at: Infinity, fade: 0.06, offset, link: lid, from: Math.max(now, o.at || now), until: Math.max(now, o.at || now) + LINK_WAIT };
      decode(lid);
      this._pumpLink(now);
      return true;
    }

    // start the link as soon as it is loaded and its bar has come; without it, sink and cross over
    _pumpLink(now) {
      const P = this._pending;
      if (!P || !P.link || now < P.from - 0.05) return;
      const e = ready(P.link);
      if (!e && now < P.until && playable(P.link)) return;
      const old = this.bed;
      if (!e) {
        P.link = null; P.at = now + (old ? 1.2 : 0); P.fade = 2.4;
        if (old) { deckSink(old.deck, 3.6); this.bed = null; }
        return;
      }
      const L = this._playLink(P.link, Math.max(now + 0.02, P.from));
      if (old) { deckSink(old.deck, Math.min(SINK + 1, (L.landAt - now) * 0.86)); this.bed = null; }
      P.link = null; P.at = L.landAt;
      this._prep(P.id, P.offset);
    }

    _playLink(lid, at) {
      const e = ready(lid), m = meta(lid), c = this.ctx;
      const src = c.createBufferSource();
      src.buffer = e.buf;
      const g = c.createGain();
      g.gain.value = 1;
      src.connect(g); g.connect(this.fxBus);
      src.start(at);
      const L = { src, g, to: tonicOf(lid), landAt: at + (m.landAt != null ? m.landAt : 3), end: at + m.duration };
      LINK = L;
      src.onended = () => { if (LINK === L) LINK = null; try { g.disconnect(); } catch (x) {} };
      return L;
    }
    _cutLink(fade) {
      const L = LINK;
      if (!L) return;
      LINK = null;
      const t = this.ctx.currentTime;
      try {
        L.g.gain.cancelScheduledValues(t);
        L.g.gain.setValueAtTime(Math.max(EPS, L.g.gain.value), t);
        L.g.gain.linearRampToValueAtTime(EPS, t + Math.max(0.03, fade));
        L.src.stop(t + Math.max(0.03, fade) + 0.02);
      } catch (e) {}
    }

    // have the next song loaded and wound on before its bar comes
    _prep(id, offset) {
      if (this._ready && this._ready.id === id) return;
      if (this._ready) release(this._ready);
      const d = acquire(this, this.bedBus);
      deckLoad(d, id, Math.max(0, offset || 0));
      this._ready = d;
    }

    /* The part of a piece a moment starts on. Every piece opens quietly and
       grows, so unless the map says otherwise a scene hears it from the top.
       each section says what
       it wants (`part` in the map) — 'intro' is the top of the song, its
       quiet opening; 'calm' a low phrase under talk; 'drive' the loudest
       stretch; anything else, any phrase. The phrases are ranked by how
       loud the song really is over the next eight bars (the manifest's
       energy curve), not by guessing from where they are. */
    _partOf(id, part) {
      const m = meta(id);
      if (!m) return 0;
      const want = part || (this.map[this.secName] && this.map[this.secName].part) || 'any';
      if (want === 'intro' || want === 'any') return 0;
      const P = phrasesOf(id);
      if (!P.length) return 0;
      const n = Math.abs((this.variant | 0) + this.names.indexOf(this.secName) * 3 + (this.cueName.length | 0));
      const ranked = P.slice().sort((x, y) => x.e - y.e);
      const third = Math.max(1, Math.ceil(ranked.length / 3));
      const pool = want === 'calm' ? ranked.slice(0, third) : ranked.slice(-third);
      return pool[n % pool.length].t;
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
      this._leave();
      const d = this._ready && this._ready.id === P.id ? this._ready : acquire(this, this.bedBus);
      if (this._ready && this._ready !== d) release(this._ready);
      this._ready = null;
      deckStart(d, P.id, P.offset || 0, P.fade);
      // round again is the same players playing on; anybody else's song is let go
      if (old) { if (old.id === P.id) deckFade(old.deck, Math.max(1.6, P.fade)); else deckSink(old.deck, Math.max(2.2, P.fade * 1.5)); }
      EAR.tonic = tonicOf(P.id); EAR.gone = 0; EAR.led = false;
      { const i = HEARD.indexOf(P.id); if (i >= 0) HEARD.splice(i, 1); HEARD.push(P.id); if (HEARD.length > 12) HEARD.shift(); }
      this.bed = { deck: d, id: P.id, pool: P.pool, loops: old && old.id === P.id ? old.loops : 0, xf: false, at: this.ctx.currentTime };
      this._lastBed = { id: P.id, pool: P.pool };
      this._warmLinks();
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
    /* `fade`: how long the band takes to go (or come back). Going is
       never a chop — half a second unless the scene asks — and coming
       back after a held silence is a swell, not a switch; a stinger
       landing on the silence asks for 0 so its attack is its own. */
    silence(on = true, fade) {
      if (!this.ok) return;
      const t = this.ctx.currentTime;
      if (!on && !this.silent && t < this._holdUntil) return;
      if (!!on === this.silent && fade == null) return;
      this.silent = !!on;
      this._silentAt = t;
      if (on) this._cutLink(Math.max(0.03, fade != null ? fade : 0.5));
      const g = this.out.gain;
      g.cancelScheduledValues(t);
      g.setValueAtTime(Math.max(EPS, g.value), t);
      if (on) g.exponentialRampToValueAtTime(EPS, t + Math.max(0.03, fade != null ? fade : 0.5));
      else if (!this.paused) g.linearRampToValueAtTime(this.level, t + Math.max(0.012, fade != null ? fade : 1.2));
    }

    /* The band sits back to `k` of itself over `secs` and stays there:
       under a walk out, a held look, anything that wants the music
       present but out of the way. 1 brings it back. */
    soften(k = 0.35, secs = 2.5) {
      if (!this.ok) return;
      this._keepDuck = clamp(k, 0.02, 1);
      this._bedLevel(this._keepDuck, secs);
      const t = this.ctx.currentTime;
      for (const H of this._hits) {
        if (H.fading) continue;          // already on its way out: leave its fade alone
        try {
          const g = H.g.gain;
          g.cancelScheduledValues(t);
          g.setValueAtTime(Math.max(EPS, g.value), t);
          g.linearRampToValueAtTime(Math.max(EPS, (H.level || 1) * this._keepDuck), t + secs);
        } catch (e) {}
      }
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
      const H = { src, g, end: at + tail, level: g.gain.value };
      this._hits.push(H);
      src.onended = () => { this._hits = this._hits.filter(x => x !== H); try { g.disconnect(); } catch (x) {} };
      this._hitUntil = Math.max(this._hitUntil, at + Math.min(tail, 4.5));
      if (o.duck != null) {
        const b = this.bedBus.gain, k = this._keepDuck;
        b.cancelScheduledValues(at - 0.001 > this.ctx.currentTime ? this.ctx.currentTime : at);
        b.setValueAtTime(Math.max(EPS, b.value), Math.max(this.ctx.currentTime, at - 0.03));
        b.linearRampToValueAtTime(Math.max(EPS, o.duck * k), at + 0.04);
        const hold = Math.min(tail, 3.5);
        b.setValueAtTime(Math.max(EPS, o.duck * k), at + hold);
        b.linearRampToValueAtTime(k, at + hold + 2.5);
        // and the hit gives the floor back as the bed returns: one band at a time
        if (tail > hold + 0.5) {
          H.fading = true;
          g.gain.setValueAtTime(g.gain.value, at + hold);
          g.gain.exponentialRampToValueAtTime(EPS, at + hold + 2.5);
          src.stop(at + hold + 2.6);
        }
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

    // let what is ringing go over `secs` from audio time `at` (a crossfade, not a cut)
    _fadeHits(at, secs) {
      const now = this.ctx.currentTime, t = Math.max(now, at);
      for (const H of this._hits) {
        H.fading = true;
        try {
          const g = H.g.gain;
          g.cancelScheduledValues(t);
          g.setValueAtTime(Math.max(EPS, t > now + 0.01 ? (H.level || 1) * Math.min(1, this._keepDuck) : g.value), t);
          g.exponentialRampToValueAtTime(EPS, t + Math.max(0.05, secs));
          H.src.stop(t + Math.max(0.05, secs) + 0.05);
        } catch (e) {}
      }
      this._hitUntil = Math.min(this._hitUntil, t + secs * 0.5);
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
      const m0 = MusicTrackMap.stingers[kind];
      if (m0 == null) return;
      const s = Array.isArray(m0) ? this._refFor(kind) : m0;
      if (s == null) return;
      /* While the room is being led somewhere, the landing is the
         punctuation: a soft one is dropped, and a blow (one with no beat
         to wait for) stops the leading and lands. */
      if (typeof s === 'string' && (linkNow() || (this._pending && this._pending.link))) {
        if (o.at === 'bar' || o.at === 'beat') return;
        this._cutLink(0.25);
        if (this._pending) { this._pending.link = null; this._pending.at = this.ctx.currentTime + 2.5; this._pending.fade = 2; }
      }
      if (this.silent) this.silence(false, 0);
      if (!Array.isArray(s) && typeof s === 'object') { if (s.duck < 1) this._breathe(s.duck); return; }
      /* On the band's beat: asked for, or — when the next beat is close
         enough that nobody would see the picture wait — anyway. */
      const now = this.ctx.currentTime;
      let T = o.at === 'bar' ? this.nextBeat('bar') : o.at === 'beat' ? this.nextBeat('beat') : now + 0.01;
      if (o.at == null && this.bed && !this.silent) { const nb = this.nextBeat('beat'); if (nb - now < 0.2) T = Math.max(T, nb); }
      this._hit(s, T, { duck: 0.18 });
      this._used(kind);
    }

    /* ---------------- builds ---------------- */

    build(o = {}) {
      if (!this.ok) return DEAD;
      if (this._build) this._build.cancel(0.4);
      if (this.silent) this.silence(false, 0.6);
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
        // it comes up out of the bed rather than switching on
        const rise = clamp(len * 0.3, 0.35, 1.4);
        g.gain.setValueAtTime(EPS, now);
        g.gain.setValueAtTime(EPS, startAt);
        g.gain.linearRampToValueAtTime(o.gain != null ? Math.min(1.3, o.gain) : 1, startAt + rise);
        src.connect(g); g.connect(this.fxBus);
        src.start(startAt, offset);
        /* The build is another recording, in its own tempo and key: two
           of them at once is two bands arguing. So the bed hands over
           completely — out under the build's first second or so — and
           anything still ringing from a hit goes with it. */
        const b = this.bedBus.gain;
        b.cancelScheduledValues(now);
        b.setValueAtTime(Math.max(EPS, b.value), now);
        b.linearRampToValueAtTime(EPS, startAt + rise + 0.2);
        this._fadeHits(now, rise + 0.2);
        this._cutLink(rise + 0.2);
        if (this._pending && this._pending.link) { this._pending.link = null; this._pending.at = now + rise; }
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
          self._bedLevel(self._keepDuck, Math.max(1.6, fade * 2));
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
      /* Into the breath: the band lets go over the first part of it
         rather than being chopped (a chop is what a crash sounds like).
         A breath of nothing gets a fast but still rounded release. */
      const cut = breath > 0.05 ? clamp(breath * 0.45, 0.12, 0.9) : 0.03;
      if (this._build) { const b = this._build; this._build = null; try { b.cancel(cut); } catch (e) {} }
      this._cutHits(cut);
      this._cutLink(cut);
      const was = this.bed || (this._pending && { id: this._pending.id, pool: this._pending.pool }) || this._lastBed;
      if (this.bed) { this._leave(); deckFade(this.bed.deck, cut); this.bed = null; }
      this._pending = null;

      // which hit answers
      const own = this._refFor(sting) || MusicTrackMap.stingers[sting];
      let ref = null;
      const isRef = (v) => typeof v === 'string' || Array.isArray(v);
      if (MusicTrackMap.answers.has(sting) && isRef(own)) ref = own;
      else if (o._from) ref = o._from + '@';
      else if (isRef(own)) ref = own;
      const tail = ref ? this._hit(ref, T, {}) : 0;
      if (ref && ref === own) this._used(sting);

      // and what comes after it
      this._ended = o.end ? T - 0.001 : 0;
      const g = this.out.gain;
      this.silent = false;
      this._holdUntil = T;
      g.cancelScheduledValues(now);
      g.setValueAtTime(Math.max(EPS, g.value), now);
      if (breath > 0.05) { g.exponentialRampToValueAtTime(EPS, now + cut); g.setValueAtTime(EPS, T - 0.004); }
      g.linearRampToValueAtTime(this.paused ? EPS : this.level, T + 0.01);
      const bb = this.bedBus.gain;
      bb.cancelScheduledValues(now);
      bb.setValueAtTime(this._keepDuck, T);

      if (!o.end) {
        const then = o.then && this.map[o.then] ? o.then : null;
        // `ring`: how long the hit is left alone before the band comes back —
        // long after an innocent is sent home, short when a Traitor is caught
        // a hit that was not loaded in time leaves nothing to ring: the band is not kept waiting
        const asked = o.ring != null ? Math.max(0.02, o.ring) : null;
        const ring = tail > 0 ? (asked != null ? asked : Math.min(3.2, tail * 0.45)) : Math.min(asked != null ? asked : 0.02, 1.2);
        /* The bed comes back in under the hit, and the hit goes as it
           arrives: a slow crossfade, so the tail of one recording is
           never left playing over the start of another. */
        const xf = tail > 0 ? clamp(tail - ring, 1.2, 4) : (ring > 0.3 ? 1.5 : 0.4);
        const back = (id, pool, off) => { this._queue(id, pool, T + ring - now, xf, off); if (tail > 0) this._fadeHits(T + ring, xf + 0.6); };
        if (then) {
          this.secName = then;
          const e = this.map[then];
          if (e.bed) { const seen = this._uses['s:' + then] | 0; this._uses['s:' + then] = seen + 1; const id = this._pick(e.bed, seen); if (id) back(id, e.bed, this._partOf(id, e.part)); }
          else if (was) back(was.id, was.pool, this._resumeAt(was.id));
        } else if (was) {
          back(was.id, was.pool, this._resumeAt(was.id));
        }
      }
      return T - now;
    }

    /* Where a bed picks up again after a hit: not from the top, but at
       the next phrase after the one it was cut off in, as if the band had
       gone on underneath. Round again if there is not much of it left. */
    _resumeAt(id) {
      const m = meta(id);
      if (!m) return 0;
      const top = m.loopStart || 0, was = this._where[id];
      if (was == null) return top;
      const next = phrasesOf(id).map(p => p.t).filter(t => t >= was - 1).sort((a, b) => a - b)[0];
      return next != null && next < (m.loopEnd || m.duration) - 12 ? next : top;
    }
    _leave() {
      if (!this.bed) return;
      const el = this.bed.deck.el;
      this._where[this.bed.id] = el.currentTime || 0;
    }

    /* The end of a scene: the bed lands on its next bar line and dies
       away, instead of being stopped mid-phrase. */
    coda(o = {}) {
      if (!this.ok || this._ended) return 0;
      const now = this.ctx.currentTime;
      const T = this.nextBeat(o.at === 'beat' ? 'beat' : 'bar');
      const ring = o.ring != null ? o.ring : 4.5;
      this._ended = T;
      this._pending = null;
      if (this._build) this._build.cancel(0.3);
      const b = this.bedBus.gain;
      b.cancelScheduledValues(now);
      b.setValueAtTime(Math.max(EPS, b.value), T);
      b.exponentialRampToValueAtTime(EPS, T + ring * 0.8);
      this._fadeHits(T, ring * 0.8);
      const lead = T - now;
      setTimeout(() => { if (this._ended === T) this.stop(0.3); }, (lead + ring * 0.85) * 1000);
      return lead;
    }

    /* A scene's end. The song is not faded out, it is let go: it sinks
       into the hall under whatever comes next. If the score was told
       where the night goes from here (`leads`), the link there starts
       now, across the cut, and the next scene's band lands on it. */
    stop(fade = 1.2) {
      if (!this.ok) return;
      if (this._stopped) return;
      this._stopped = true;
      if (this._live) this._live.delete(this);
      if (this._build) this._build.cancel(0.6);
      const t = this.ctx.currentTime, g = this.out.gain;
      const quick = fade <= 0.6;            // leaving the game, not a change of scene
      const secs = quick ? STOP_MIN : clamp(fade * 4, STOP_MIN + 0.6, SINK);
      let stay = secs;
      const from = this.bed ? tonicOf(this.bed.id) : null;
      if (this.bed) { EAR.tonic = from; EAR.gone = t; EAR.led = false; deckSink(this.bed.deck, secs); }
      if (this._ready) { release(this._ready); this._ready = null; }
      this._fadeHits(t, secs);
      const N = this._leads;
      if (N) LED = N;
      if (N && !quick && !this.silent && playable(N.id)) {
        const lid = linkId(N.style, from || heard(), tonicOf(N.id));
        if (lid && ready(lid)) {
          const L = this._playLink(lid, t + 0.05);
          stay = L.end - t;
          this._linger = true;
          // from its landing on, the room is already in the new key
          EAR.tonic = L.to; EAR.gone = L.landAt; EAR.led = true;
        }
      }
      this.bed = null; this._pending = null;
      if (!this._linger) {
        // the scene's own level goes with it, last
        g.cancelScheduledValues(t);
        g.setValueAtTime(Math.max(EPS, g.value), t);
        g.setValueAtTime(Math.max(EPS, g.value), t + secs * 0.6);
        g.linearRampToValueAtTime(EPS, t + secs);
        if (this.timer) { this.timer(); this.timer = null; }
      }
      setTimeout(() => {
        if (this.timer) { this.timer(); this.timer = null; }
        this._cutHits(0.02);
        try { this.out.disconnect(); } catch (e) {}
        try { this.bedBus.disconnect(); } catch (e) {}
      }, (stay + 0.3) * 1000);
    }

    /* ---------------- the clock ---------------- */

    _pump() {
      if (!this.ok) return;
      const now = this.ctx.currentTime;
      if (this._stopped) { if (this._linger) this._listen(now); return; }
      if (this.silent && now - (this._silentAt || now) > SILENCE_MAX) this.silence(false);
      if (this._ended && now > this._ended + CODA_MAX) {
        this._ended = 0;
        if (!this.bed && this._lastBed) this._queue(this._lastBed.id, this._lastBed.pool, 0, 1.5);
      }
      if (this._pending && this._pending.link) this._pumpLink(now);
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

      this._listen(now);
      this._dangerTick(now);

      // the bed: loop on its loop points, and move on through its pool
      const b = this.bed;
      if (!b || b.xf || this._pending) return;
      const m = meta(b.id), el = b.deck.el;
      if (!m) return;
      const pos = el.currentTime || 0;
      const left = m.loopEnd ? m.loopEnd - pos : Infinity;
      const others = (b.pool || []).filter(x => x !== b.id && playable(x));
      const moveOn = b.loops + 1 >= ROTATE_AFTER && others.length && !this._dangerOwns();
      // the way round again is loaded a few seconds before it is needed
      if (left < 5 && left > 1 && !moveOn && !this._ready) this._prep(b.id, Math.max(0, m.loopStart - PRE_ROLL));
      if (left <= PRE_ROLL + 0.04) {
        b.loops++;
        if (moveOn) {
          // a long scene does not hear one track four times: the pool moves on, led there like any other change
          const next = others[(b.loops + this.variant) % others.length];
          if (!this._go(next, b.pool, 0, { style: 'quick', at: now + Math.max(0, left) })) {
            this._queue(next, b.pool, Math.max(0, left), 2.4, 0);
          }
        } else {
          // round again: the same track from its loop's first bar, landing on this one's last bar line,
          // with this one's last chord still ringing in the hall
          b.xf = true;
          this._queue(b.id, b.pool, 0, 0.12, Math.max(0, m.loopStart - Math.max(0, left)));
          if (this.bed) this.bed.loops = b.loops;
        }
      } else if (el.ended || (!m.loopEnd && pos >= m.duration - 0.3)) {
        // a one-shot that has finished: it stays finished
        this.bed = null;
        release(b.deck);
      }
    }

    // somebody is talking: the band sits under them
    _listen(now) {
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
        if (id && id !== this.bed.id) {
          const at = this.nextBeat('bar'), into = want ? pool : cur.bed;
          if (!this._go(id, into, 0, { style: 'quick', at })) this._queue(id, into, at - now, 2.5);
        }
      }
    }
  }

  function score(cue, opts = {}, live) {
    return new TrackScore(cue, Object.assign({}, opts, { _live: live }));
  }

  /* The bed a cue will open on, without playing it: how a film scene
     between two rooms knows which key it is leading to. */
  function opening(cue, section, opts = {}) {
    if (!usable(cue)) return null;
    const e = MusicTrackMap.sections[cue][section];
    if (!e || !e.bed) return null;
    const id = TrackScore.prototype._pick.call({ variant: opts.variant | 0 }, e.bed);
    return id ? { id, cue, section, style: mannerFor(cue, section) } : null;
  }

  // the live score's next beat, for staging that wants to land on it
  function nextBeatOf(live, unit) {
    for (const s of live || []) if (s && s.tracks && s.ok && s.bed) return s.nextBeat(unit);
    return null;
  }

  if (typeof window !== 'undefined' && typeof document !== 'undefined') init();

  return { init, setManifest, usable, score, opening, linkId, EAR, get link() { return LINK; }, decode, unlock, nextBeatOf, TrackScore, DEAD,
           get status() { return status; }, get manifest() { return manifest; },
           get bad() { return bad; }, disable(v = true) { disabled = !!v; },
           get disabled() { return disabled; }, topOf, meta, url };
})();

/* ------------------------------------------------------------------
   music-tracks.test.js — the recorded score (music/tracks.js), counted.

   Nobody can listen to a test, but whether the right track is asked
   for, whether a build is seeked so its top lands on the second the
   scene asked for, whether the hit after a breath lands when `strike`
   said it would, whether a bed loops on its loop points and moves on,
   and whether anything private could change what your speaker plays —
   those are sums. So is coverage: every section, stinger and build
   shape the synth knows has to mean something here too.
------------------------------------------------------------------ */
const fs = require('fs');
const path = require('path');
const H = require('./harness');
const { test, atest, eq, ok } = H;
const { makeCtx } = require('./music-rig');

const ROOT = H.ROOT;
const SPECS = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/music-gen/specs.json'), 'utf8'));
const SPEC_IDS = new Set(SPECS.tracks.map(t => t.id));

/* ---------------- a fake manifest, shaped like pick.py's ---------------- */

function fakeManifest() {
  const tracks = {};
  for (const s of SPECS.tracks) {
    if (s.id.startsWith('smoke')) continue;
    const spb = 60 / s.bpm, dur = s.duration;
    const beats = [];
    for (let t = 0.2; t < dur; t += spb) beats.push(+t.toFixed(3));
    const m = { file: s.id + '.m4a', kind: s.kind, bpm: s.bpm, key: s.key, duration: dur,
                beats, downbeats: beats.filter((_, i) => i % 4 === 0), energy: [] };
    if (s.kind === 'build') { m.hitAt = +(dur * 0.75).toFixed(3); m.topAt = +(m.hitAt - 0.4).toFixed(3); }
    if (s.kind === 'hit') m.hitAt = 0.3;
    if (s.kind === 'bed' || s.kind === 'credits') { m.loopStart = m.downbeats[2]; m.loopEnd = m.downbeats[2] + 16 * 4 * spb; }
    tracks[s.id] = m;
  }
  return { version: 1, tracks };
}

/* ---------------- the rig ---------------- */

function rig(o = {}) {
  const ac = makeCtx();
  ac.sampleRate = 8000;
  const timers = [];
  const fakeTimeout = (fn, ms) => { timers.push({ fn, at: ac.currentTime + (ms || 0) / 1000 }); return timers.length; };
  // buffers that know their own length, as a real AudioBuffer does
  ac.createBuffer = (ch, n, sr = 8000) => {
    const data = Array.from({ length: ch }, () => new Float32Array(n));
    return { numberOfChannels: ch, length: n, sampleRate: sr, duration: n / sr, getChannelData: (i) => data[i] };
  };
  ac.decodeAudioData = (ab, res) => { const b = ac.createBuffer(2, Math.round(ab.seconds * 8000)); res && res(b); return Promise.resolve(b); };
  ac.createMediaElementSource = (el) => ({ el, connect(x) { if (!x) throw new Error('connect to nothing'); return x; }, disconnect() {} });
  // the offset a buffer is started from, which the rig does not keep
  const cbs = ac.createBufferSource;
  ac.createBufferSource = () => { const n = cbs(); const st = n.start; n.start = (t, off) => { n.offset = off || 0; st(t); }; return n; };
  const els = [];
  class Audio {
    constructor() { this.src = ''; this.currentTime = 0; this.paused = true; this.ended = false; els.push(this); }
    play() { this.paused = false; return Promise.resolve(); }
    pause() { this.paused = true; }
    addEventListener() {}
  }
  const dest = { connect() {}, disconnect() {} };
  const AudioBus = { get ctx() { return ac; }, ready: true, bus: () => dest, noiseSource: () => ac.createBufferSource(), lite: () => false };
  const man = o.manifest === undefined ? fakeManifest() : o.manifest;
  const fetched = [];
  const fetch = (u) => {
    fetched.push(u);
    const id = String(u).replace(/^.*\//, '').replace(/\.m4a$/, '');
    const m = man && man.tracks[id];
    return Promise.resolve({ ok: !!m, json: () => Promise.resolve(man), arrayBuffer: () => Promise.resolve({ seconds: m ? m.duration : 1 }) });
  };
  const noop = () => 0;
  const G = H.load(['js/core/util.js', 'js/core/music/mix.js', 'js/core/music/instruments.js',
                    'js/core/music/build.js', 'js/core/music/mood.js',
                    'js/core/music/themes.js', 'js/core/music/stingers.js', 'js/core/music/cues.js',
                    'js/core/music/track-map.js', 'js/core/music/tracks.js', 'js/core/music.js'],
                   { AudioBus, Audio, fetch, setInterval: noop, clearInterval: noop, setTimeout: fakeTimeout,
                     URL: { createObjectURL: () => 'blob:x' }, Blob: function () {}, ...(o.extra || {}) });
  if (man) G.MusicTracks.setManifest(man);
  // advance the clock: the score's own pump, and any timers that fall due
  function run(scores, secs) {
    const end = ac.currentTime + secs;
    while (ac.currentTime < end - 1e-9) {
      ac.currentTime += 0.04;
      scores.forEach(s => s._pump());
      for (let i = 0; i < timers.length; i++) if (timers[i] && timers[i].at <= ac.currentTime) { const t = timers[i]; timers[i] = null; t.fn(); }
    }
  }
  const settle = () => new Promise(r => setImmediate(r)).then(() => new Promise(r => setImmediate(r)));
  return { G, ac, Music: G.Music, T: G.MusicTracks, MAP: G.MusicTrackMap, els, run, settle, fetched };
}

const srcsSince = (ac, from) => ac.log.starts.slice(from).filter(x => x.kind === 'noise').map(x => x.n);

(async () => {

/* ---------------- coverage ---------------- */

test('every section of every synth cue means something in the recorded score', () => {
  const { G, MAP } = rig();
  for (const [cue, c] of Object.entries(G.MusicCues.CUES)) {
    ok(MAP.sections[cue], 'no track map for cue ' + cue);
    for (const name of Object.keys(c.sections)) ok(MAP.sections[cue][name], cue + '.' + name + ' is not mapped');
  }
});

test('every stinger and every build shape is mapped or deliberately quiet', () => {
  const { G, MAP } = rig();
  for (const k of Object.keys(G.MusicStingers.STINGERS)) ok(k in MAP.stingers, 'stinger ' + k + ' is not mapped');
  for (const k of Object.keys(G.MusicBuild.SHAPES)) ok(MAP.builds[k] && MAP.builds[k].length, 'build ' + k + ' has no tracks');
});

test('every name a scene calls is one the map knows', () => {
  const { MAP } = rig();
  const dir = path.join(ROOT, 'js/scenes');
  const files = fs.readdirSync(dir).map(f => path.join(dir, f)).concat([path.join(ROOT, 'js/core/scenes.js'), path.join(ROOT, 'js/main.js')]);
  const all = new Set(Object.values(MAP.sections).flatMap(s => Object.keys(s)));
  let n = 0;
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8');
    for (const m of src.matchAll(/\.section\('([A-Za-z0-9]+)'/g)) { n++; ok(all.has(m[1]), path.basename(f) + ': section ' + m[1]); }
    for (const m of src.matchAll(/\.stinger\('([a-z-]+)'[,)]/g)) { n++; ok(m[1] in MAP.stingers, path.basename(f) + ': stinger ' + m[1]); }
    for (const m of src.matchAll(/Drama\.build\([^,]+,[^,]+,\s*'([a-z]+)'/g)) { n++; ok(MAP.builds[m[1]], path.basename(f) + ': build ' + m[1]); }
    for (const m of src.matchAll(/shape:\s*'([a-z]+)'/g)) { n++; ok(MAP.builds[m[1]], path.basename(f) + ': shape ' + m[1]); }
  }
  ok(n >= 50, 'only found ' + n + ' calls; the patterns have drifted');
});

test('every track the map names is a spec that will be rendered', () => {
  const { MAP } = rig();
  const ids = new Set();
  for (const s of Object.values(MAP.sections)) for (const e of Object.values(s)) (e.bed || []).forEach(x => ids.add(x));
  for (const v of Object.values(MAP.stingers)) [].concat(typeof v === 'object' && !Array.isArray(v) ? [] : v).forEach(x => ids.add(x.replace(/@$/, '')));
  for (const v of Object.values(MAP.builds)) v.forEach(x => ids.add(x));
  for (const id of ids) ok(SPEC_IDS.has(id), id + ' is mapped but not in specs.json');
  // and the specs know what they are: a build or a hit has a hit, a bed loops
  for (const s of SPECS.tracks) ok(['bed', 'build', 'hit', 'credits'].includes(s.kind), s.id + ' kind ' + s.kind);
  for (const v0 of Object.values(MAP.stingers)) {
    if (typeof v0 === 'object' && !Array.isArray(v0)) continue;
    for (const v of [].concat(v0)) {
      const id = v.replace(/@$/, ''), sp = SPECS.tracks.find(t => t.id === id);
      ok(v.endsWith('@') ? sp.kind === 'build' : sp.kind === 'hit', v + ': an @ ref must be a build, a plain one a hit');
    }
  }
});

test('the shipped manifest, if there is one, has every file and sane timings', () => {
  const mf = path.join(ROOT, 'assets/music/manifest.json');
  if (!fs.existsSync(mf)) return;          // not rendered yet: the synth plays
  const man = JSON.parse(fs.readFileSync(mf, 'utf8'));
  for (const [id, m] of Object.entries(man.tracks)) {
    ok(fs.existsSync(path.join(ROOT, 'assets/music', m.file)), id + ': ' + m.file + ' missing');
    ok(m.bpm > 40 && m.bpm < 220, id + ' bpm ' + m.bpm);
    if (m.hitAt != null) ok(m.hitAt > 0 && m.hitAt < m.duration, id + ' hit outside the track');
    if (m.topAt != null) ok(m.topAt <= m.hitAt && m.topAt > 0, id + ' top after the hit');
    if (m.loopStart != null) {
      ok(m.loopEnd > m.loopStart + 8 && m.loopEnd < m.duration, id + ' loop');
      // whole four-bar phrases, counted on the song's own downbeats (real songs drift)
      const bars = m.downbeats.filter(d => d >= m.loopStart - 0.01 && d < m.loopEnd - 0.01).length;
      ok(m.downbeats.some(d => Math.abs(d - m.loopStart) < 0.01) && m.downbeats.some(d => Math.abs(d - m.loopEnd) < 0.01),
         id + ' loop is not on downbeats');
      ok(bars >= 16 && bars % 4 === 0, id + ' loop is ' + bars + ' bars, not whole phrases');
    }
  }
});

/* ---------------- choosing a band ---------------- */

test('a cue with tracks gets the recorded score; no manifest or ?synth gets the synth', () => {
  let r = rig();
  let s = r.Music.play('tasks', { section: 'work', variant: 2 });
  ok(s.tracks && s.ok, 'tasks should play from tracks');
  eq(r.els.filter(e => /work-3\.m4a$/.test(e.src)).length, 1, 'variant 2 is the third work bed');
  s.stop(0.1);
  r = rig({ manifest: null });
  s = r.Music.play('tasks', { section: 'work' });
  ok(s.ok && !s.tracks, 'no manifest: the synth');
  s.stop(0.1);
  r = rig();
  r.T.disable(true);
  s = r.Music.play('roundtable', {});
  ok(s.ok && !s.tracks, 'disabled: the synth');
  s.stop(0.1);
});

test('a score with no playable bed at all falls back to the synth', () => {
  const r = rig();
  for (const id of Object.keys(r.T.manifest.tracks)) r.T.bad.add(id);
  const s = r.Music.play('explore');
  ok(s.ok && !s.tracks, 'nothing to play: the synth');
  s.stop(0.1);
});

test('a handful of songs still scores every scene: sections borrow, builds borrow', () => {
  const few = fakeManifest();
  const keep = new Set(['night-1', 'debate-1', 'banish-1', 'reveal-traitor']);
  for (const id of Object.keys(few.tracks)) if (!keep.has(id)) delete few.tracks[id];
  const r = rig({ manifest: few });
  const s = r.Music.play('murder', { section: 'dawn' });   // no breakfast bed was made
  ok(s.tracks, 'murder plays from tracks');
  r.run([s], 1);
  eq(s.bed && s.bed.id, 'night-1', 'breakfast borrows the night bed');
  const b = s.build({ shape: 'letter', secs: 2 });
  eq(b.id, 'banish-1', 'the letter borrows the only build there is');
  s.stop(0.1);
  const t = r.Music.play('title', {});
  ok(t.tracks && (r.run([t], 1), t.bed), 'the front door borrows a bed from another scene');
  t.stop(0.1);
});

const CORE13 = ['title-1', 'work-1', 'night-1', 'breakfast-1', 'debate-1', 'fire-1', 'win-faithful', 'win-traitor',
                'banish-1', 'slate-1', 'ceremony-1', 'reveal-traitor', 'reveal-faithful'];

test('the thirteen songs of the short list cover every section, build and hit', () => {
  const few = fakeManifest();
  for (const id of Object.keys(few.tracks)) if (!CORE13.includes(id)) delete few.tracks[id];
  const r = rig({ manifest: few });
  const has = (v) => [].concat(v).some(x => CORE13.includes(String(x).replace(/@$/, '')));
  for (const [cue, sec] of Object.entries(r.MAP.sections)) {
    for (const [n, e] of Object.entries(sec)) if (e.bed) ok(has(e.bed), cue + '.' + n + ' has none of the 13');
  }
  for (const [k, v] of Object.entries(r.MAP.stingers)) if (typeof v === 'string' || Array.isArray(v)) ok(has(v), 'stinger ' + k);
  for (const [k, v] of Object.entries(r.MAP.builds)) ok(has(v), 'build ' + k);
  // one song, several parts: two days start the day's bed in different places
  const a = r.Music.play('tasks', { section: 'work', variant: 1 });
  const offA = a._partOf('work-1'); a.stop(0.1);
  const b = r.Music.play('tasks', { section: 'work', variant: 2 });
  const offB = b._partOf('work-1'); b.stop(0.1);
  ok(offA !== offB, 'day 1 and day 2 start the same song at ' + offA + ' and ' + offB);
  const m = few.tracks['work-1'];
  for (const off of [offA, offB]) ok(off === 0 || m.downbeats.includes(off), 'a part starts on a bar line: ' + off);
});

/* ---------------- hits and builds ---------------- */

await atest('strike: true silence for the breath, then the answer lands exactly when it said', async () => {
  const r = rig();
  const s = r.Music.play('roundtable', { variant: 0 });
  await r.settle();                         // the warm list decodes
  r.run([s], 2);
  const from = r.ac.log.starts.length;
  const wait = s.strike('reveal-traitor', { then: 'banishTraitor', breath: 0.5 });
  ok(Math.abs(wait - 0.52) < 1e-6, 'strike returns the breath: ' + wait);
  const hit = srcsSince(r.ac, from)[0];
  ok(hit, 'the hit was booked');
  ok(Math.abs(hit.started - (r.ac.currentTime + wait)) < 0.01, 'hit at ' + hit.started);
  // the band is cut to silence for the breath
  ok(s.out.gain.value <= s.level + 1e-9, 'level');
  r.run([s], 4);
  ok(r.els.some(e => /title-1\.m4a$/.test(e.src) && !e.paused), 'banishTraitor comes in under the tail');
  s.stop(0.1);
});

await atest('a timed build is seeked so its top lands on the second the scene asked for', async () => {
  const r = rig();
  const s = r.Music.play('finale', { variant: 0 });
  await r.settle();
  r.run([s], 1);
  const from = r.ac.log.starts.length;
  const b = s.build({ shape: 'pouch', secs: 3.5 });
  ok(b.live && b.id, 'a pouch build with a track');
  const src = srcsSince(r.ac, from)[0];
  const m = r.T.meta(b.id);
  const e = (await r.T.decode(b.id));
  const top = r.T.topOf(m) - e.off0;
  ok(src.loop && Math.abs(src.loopEnd - top) < 1e-6 && src.loopStart < top, 'holds on the bars before the top');
  // where the playhead will be at the top: started + (top - offset)
  ok(Math.abs(src.started + (top - src.offset) - b.tTop) < 0.01, 'top lands at tTop');
  ok(Math.abs(b.tTop - (r.ac.currentTime + 3.53)) < 0.02, 'tTop is secs away');
  r.run([s], 4);
  ok(b.holding, 'holding at the top');
  const from2 = r.ac.log.starts.length;
  const wait = b.release('slate-turn', {});
  const hit = srcsSince(r.ac, from2)[0];
  ok(hit && hit.buffer === e.buf, 'a release with no answer of its own lands on the build\'s own impact');
  ok(Math.abs(hit.offset - (m.hitAt - e.off0 - 0.004)) < 1e-6, 'from the impact');
  ok(Math.abs(wait - 1.22) < 1e-9, 'the pouch holds its breath: ' + wait);
  s.stop(0.1);
});

await atest('an open build released with a reveal lands on the reveal, not its own impact', async () => {
  const r = rig();
  const s = r.Music.play('roundtable', {});
  await r.settle();
  const b = s.build({ shape: 'banish', ramp: 3.6, bed: 'drumroll' });
  r.run([s], 5);
  const from = r.ac.log.starts.length;
  const wait = b.release('reveal-faithful', { then: 'banishFaithful' });
  ok(wait > 0.4, 'banish breathes: ' + wait);
  const hit = srcsSince(r.ac, from)[0];
  const rf = await r.T.decode('reveal-faithful');
  ok(hit && hit.buffer === rf.buf, 'the faithful reveal answered');
  s.stop(0.1);
});

await atest('a build that is never released lets go of itself', async () => {
  const r = rig();
  const s = r.Music.play('roundtable', {});
  await r.settle();
  const b = s.build({ shape: 'banish' });
  r.run([s], 24);
  ok(!b.live, 'still holding after ' + 24 + ' s');
});

test('a build with nothing decoded yet still keeps time, so the staging waits the same', () => {
  const r = rig();
  const s = r.Music.play('roundtable', {});
  const b = s.build({ shape: 'slate', secs: 2 });   // nothing has decoded: no await
  ok(b.live && !b.holding, 'live');
  r.run([s], 2.2);
  ok(b.holding, 'holding by the clock');
  ok(b.release('slate-turn') > 0, 'and releasing it is still a strike');
});

/* ---------------- beds ---------------- */

await atest('a bed loops on its loop points, then the pool moves on', async () => {
  const r = rig();
  const s = r.Music.play('tasks', { section: 'work', variant: 0 });
  r.run([s], 1);
  const m = r.T.meta('work-1');
  const el = s.bed.deck.el;
  ok(/work-1/.test(el.src), 'work-1');
  const spb = 60 / m.bpm;
  el.currentTime = m.loopEnd - spb + 0.01;
  r.run([s], 0.1);
  ok(/work-1/.test(s.bed.deck.el.src) && s.bed.deck.el !== el, 'round again on a fresh deck');
  ok(Math.abs(s.bed.deck.el.currentTime - (m.loopStart - (m.loopEnd - (m.loopEnd - spb + 0.01)))) < 0.05, 'from the top of the loop');
  s.bed.deck.el.currentTime = m.loopEnd - spb + 0.01;
  r.run([s], 0.1);
  ok(s._pending && !/work-1/.test(s._pending.id), 'after two loops another work bed is queued');
  // on this one's last bar line, not a beat early
  r.run([s], spb);
  ok(!/work-1/.test(s.bed.deck.el.src), 'after two loops another work bed: ' + s.bed.deck.el.src);
  s.stop(0.1);
});

test('a section change waits for the bar line and crossfades', () => {
  const r = rig();
  const s = r.Music.play('roundtable', { variant: 0 });
  r.run([s], 1);
  const before = s.bed.id;
  s.bed.deck.el.currentTime = 3.0;
  s.section('debate', { at: 'bar', glide: 2 });
  ok(s._pending && s._pending.id !== before, 'queued');
  ok(s._pending.at > r.ac.currentTime, 'not before the bar line');
  r.run([s], 2.5);
  ok(s.bed.id === 'debate-2', 'debate bed is playing: ' + s.bed.id);
  s.stop(0.1);
});

test('keep sections leave the bed alone; lastWords sits it down', () => {
  const r = rig();
  const s = r.Music.play('roundtable', {});
  r.run([s], 1);
  const id = s.bed.id;
  s.section('lastWords');
  r.run([s], 1);
  eq(s.bed.id, id, 'same bed');
  ok(s.bedBus.gain.value < 0.5, 'sat down: ' + s.bedBus.gain.value);
  s.stop(0.1);
});

/* ---------------- privacy ---------------- */

test('nothing private changes what your speaker plays', () => {
  const r = rig();
  const s = r.Music.play('tasks', { section: 'work', variant: 1 });
  r.run([s], 12);
  const id = s.bed.id;
  s.setFlags({ poison: true, poisonNear: true, private: true, poisonReady: true });
  r.run([s], 15);
  eq(s.bed.id, id, 'poison flags moved the bed');
  ok(!s._pending, 'nothing queued');
  // the role cards sound the same
  eq(JSON.stringify(r.MAP.stingers['role-traitor']), JSON.stringify(r.MAP.stingers['role-faithful']), 'role stingers differ');
  // a role-blind danger does move it, once it has held for a while
  s.setFlags({ sealed: true });
  r.run([s], 11);
  ok(r.MAP.danger.tasks.includes((s._pending && s._pending.id) || s.bed.id), 'sealed moves to a danger bed');
  s.stop(0.1);
});

/* ---------------- the desk ---------------- */

test('duck, silence, muffle and the talkers act on the recorded score too', () => {
  const talking = { on: false };
  const r = rig({ extra: { VoiceChat: { talkers: () => (talking.on ? ['x'] : []) } } });
  const s = r.Music.play('murder', {});
  r.run([s], 2);
  s.silence(true);
  r.run([s], 0.2);
  ok(s.out.gain.value < 0.01, 'silent');
  r.run([s], 10);
  ok(s.out.gain.value > 0.1, 'a silence nobody answered lets go');
  talking.on = true;
  r.run([s], 0.2);
  ok(Math.abs(s.talk.gain.value - 0.28) < 1e-6, 'ducked under a talker');
  s.setMuffle(1);
  ok(s.muffle.frequency.value < 500, 'muffled');
  s.stop(0.1);
  ok(!r.Music.live.has(s), 'stop takes it out of the live set');
});

test('coda: the bed dies away from its next bar line and the score ends itself', () => {
  const r = rig();
  const s = r.Music.play('roundtable', {});
  r.run([s], 1);
  const lead = s.coda();
  ok(lead >= 0 && lead < 2, 'lead ' + lead);
  r.run([s], lead + 4.5);
  ok(s._stopped, 'stopped after ringing');
});

test('Music.nextBeat reads the live bed\'s grid', () => {
  const r = rig();
  const s = r.Music.play('tasks', { section: 'work' });
  r.run([s], 0.5);
  s.bed.deck.el.currentTime = 1.0;
  const t = r.Music.nextBeat('beat');
  const m = r.T.meta(s.bed.id);
  const want = m.beats.find(b => b > 1.03) - 1.0;
  ok(Math.abs(t - r.ac.currentTime - want) < 1e-6, 'next beat ' + (t - r.ac.currentTime) + ' vs ' + want);
  s.stop(0.1);
});

H.report();
})();

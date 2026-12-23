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

/* ---------------- a fake manifest, shaped like scripts/score/publish.js's ----------------
   One piece for every id the map names, and the links between every pair
   of keys, so the sums here do not depend on what the music sounds like. */

const MAPPED = (() => {
  const G = H.load(['js/core/music/track-map.js']);
  const M = G.MusicTrackMap, kind = new Map();
  for (const sec of Object.values(M.sections)) for (const e of Object.values(sec)) for (const id of e.bed || []) kind.set(id, 'bed');
  for (const list of Object.values(M.danger)) for (const id of list) kind.set(id, 'bed');
  for (const list of Object.values(M.builds)) for (const id of list) kind.set(id, 'build');
  for (const s of Object.values(M.stingers)) for (const r of Array.isArray(s) ? s : []) if (!r.endsWith('@')) kind.set(r, 'hit');
  return kind;
})();
const KEYS = ['C', 'D', 'E', 'G', 'A'], STYLES = ['quick', 'grand', 'dark', 'bright'];

function fakeManifest() {
  const tracks = {};
  let n = 0;
  const add = (id, kind, extra) => {
    const bpm = 100 + (n * 7) % 60, spb = 60 / bpm, dur = kind === 'bed' ? 0.25 + 40 * 4 * spb + 3 : kind === 'build' ? 20 : 12;
    const beats = [];
    for (let t = 0.25; t < dur; t += spb) beats.push(+t.toFixed(3));
    const m = { file: id + '.m4a', kind, bpm, key: KEYS[n % 5] + 'm', duration: dur,
                beats, downbeats: beats.filter((_, i) => i % 4 === 0), energy: [] };
    if (kind === 'build') { m.hitAt = 13; m.topAt = 12.97; }
    if (kind === 'hit') m.hitAt = 0.05;
    if (kind === 'bed') { m.loopStart = 0.25; m.loopEnd = +(0.25 + 40 * 4 * spb).toFixed(3); }
    tracks[id] = Object.assign(m, extra);
    n++;
  };
  for (const [id, kind] of MAPPED) add(id, kind);
  for (const st of STYLES) for (const a of KEYS) for (const b of KEYS) {
    add(`link-${st}-${a}${b}`, 'link', { key: b + 'm', from: a, to: b, landAt: st === 'quick' ? 3.4 : 8.2, duration: st === 'quick' ? 5.9 : 13.2 });
  }
  return { version: 2, tracks };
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

test('a build is named with an @ where its impact is a hit, and every pool has a choice in it', () => {
  const { MAP } = rig();
  const builds = new Set([].concat(...Object.values(MAP.builds)));
  for (const [k, v] of Object.entries(MAP.stingers)) {
    if (!Array.isArray(v)) continue;
    for (const x of v) ok(x.endsWith('@') === builds.has(x.replace(/@$/, '')), k + ': ' + x);
  }
  // no two days, nights, mornings or tables running on the same piece
  for (const [cue, sec, n] of [['tasks', 'work', 8], ['murder', 'nightfall', 6], ['murder', 'dawn', 4], ['murder', 'breakfast', 5],
                               ['roundtable', 'debate', 6], ['roundtable', 'gather', 3], ['finale', 'arrival', 4]]) {
    ok(new Set(MAP.sections[cue][sec].bed).size >= n, cue + '.' + sec + ' has ' + MAP.sections[cue][sec].bed.length);
  }
  for (const c of Object.keys(MAP.sections)) ok(MAP.manner[c], c + ' has no manner of being led to');
});

test('the shipped score has every piece the map names, and a link between every two keys', () => {
  const mf = path.join(ROOT, 'assets/music/manifest.json');
  if (!fs.existsSync(mf)) return;
  const man = JSON.parse(fs.readFileSync(mf, 'utf8'));
  for (const [id, kind] of MAPPED) {
    const m = man.tracks[id];
    ok(m, id + ' is mapped but was never written');
    eq(m.kind === 'vista' ? 'bed' : m.kind, kind, id);
    ok(KEYS.includes(m.key[0]) && !/[#b]/.test(m.key), id + ' is in ' + m.key + ', which no link reaches');
  }
  for (const st of STYLES) for (const a of KEYS) for (const b of KEYS) ok(man.tracks[`link-${st}-${a}${b}`], `no ${st} link ${a} to ${b}`);
  const files = fs.readdirSync(path.join(ROOT, 'assets/music')).filter(f => f.endsWith('.m4a'));
  eq(files.length, Object.keys(man.tracks).length, 'files nobody plays');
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
      ok(bars >= 16 && bars % 2 === 0, id + ' loop is ' + bars + ' bars, not whole phrases');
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
  const keep = new Set(['night-1', 'debate-1', 'banish-1', 'reveal-traitor-1']);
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
  ok(r.els.some(e => /caught-1\.m4a$/.test(e.src) && !e.paused), 'banishTraitor comes in under the tail');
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
  const pool = await Promise.all(r.MAP.stingers['reveal-faithful'].map(id => r.T.decode(id)));
  ok(hit && pool.some(e => e.buf === hit.buffer), 'a faithful reveal answered');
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
  el.currentTime = m.loopEnd - 3;
  r.run([s], 0.1);
  ok(s._ready && s._ready.id === 'work-1', 'the way round again is loaded before it is needed');
  el.currentTime = m.loopEnd - 0.2;
  r.run([s], 0.1);
  ok(/work-1/.test(s.bed.deck.el.src) && s.bed.deck.el !== el, 'round again on a fresh deck');
  ok(Math.abs(s.bed.deck.el.currentTime - (m.loopStart - 0.2)) < 0.06, 'so its first bar lands on the last bar line: ' + s.bed.deck.el.currentTime);
  s.bed.deck.el.currentTime = m.loopEnd - 0.2;
  r.run([s], 0.1);
  ok(s._pending && !/work-1/.test(s._pending.id), 'the second time round another work bed is on its way');
  await r.settle();
  r.run([s], 5);
  ok(!/work-1/.test(s.bed.deck.el.src), 'another work bed: ' + s.bed.deck.el.src);
  s.stop(0.1);
});

/* ---------------- one song into another ---------------- */

const linksSince = (r, from) => r.ac.log.starts.slice(from).filter(x => x.kind === 'noise' && x.n.buffer && x.n.buffer.duration < 14).map(x => x.n);

await atest('a change of section is led there: the old song sinks, a link plays, the new one lands with it', async () => {
  const r = rig();
  const s = r.Music.play('roundtable', { variant: 0 });
  r.run([s], 1);
  await r.settle();
  const old = s.bed.deck, was = s.bed.id;
  old.el.currentTime = 3.0;
  const from = r.ac.log.starts.length;
  s.section('debate', { at: 'bar', glide: 3 });
  ok(s._pending && s._pending.link, 'a link is asked for');
  eq(s._pending.link, `link-quick-${r.T.meta(was).key[0]}${r.T.meta(s._pending.id).key[0]}`, 'from this key to that one');
  await r.settle();
  r.run([s], 3);
  const src = linksSince(r, from)[0];
  ok(src, 'the link played');
  const land = src.started + 3.4;
  ok(old.lp.frequency.value < 400, 'the old song is under: ' + old.lp.frequency.value);
  ok(!s.bed, 'the new one has not come in early');
  r.run([s], land - r.ac.currentTime + 0.06);
  ok(s.bed && s.bed.id === 'debate-1', 'it lands on the link: ' + (s.bed && s.bed.id));
  eq(s.bed.deck.el.currentTime, 0, 'from its first bar');
  s.stop(0.1);
});

await atest('a scene is led in from whatever the last one was playing', async () => {
  const r = rig();
  const a = r.Music.play('tasks', { section: 'work', variant: 0 });
  r.run([a], 3);
  a.stop(1.2);
  const deck = r.els.find(e => /work-1/.test(e.src));
  ok(!deck.paused, 'it is still going under, not stopped');
  r.run([a], 1);
  const b = r.Music.play('murder', { section: 'nightfall', variant: 0 });
  eq(b._pending && b._pending.link, `link-dark-${r.T.meta('work-1').key[0]}${r.T.meta('night-1').key[0]}`, 'the night is dark');
  await r.settle();
  r.run([a, b], 12);
  eq(b.bed && b.bed.id, 'night-1', 'and the night plays');
  ok(deck.paused, 'the day has gone');
  b.stop(0.1);
});

await atest('the film between two rooms starts the way there as it ends, and the room lands on it', async () => {
  const r = rig();
  const v = r.Music.vista({ to: 'table', seed: 7, day: 1, secs: 10 });
  ok(v.tracks && /^vista-table/.test(v.bed ? v.bed.id : v._pending.id), 'a cue for the table');
  await r.settle(); r.run([v], 1); await r.settle(); r.run([v], 8);
  const want = r.Music.sceneMusic('table', 7, 1);
  const from = r.ac.log.starts.length;
  v.stop();
  const L = r.T.link;
  ok(L, 'the link is already playing');
  eq(linksSince(r, from).length, 1, 'once');
  r.run([v], 2.5);
  const t = r.Music.roundtable(want);
  eq(t._pending.at, L.landAt, 'the table waits for its landing');
  r.run([v, t], L.landAt - r.ac.currentTime + 0.1);
  eq(L.to, r.T.meta(t.bed.id).key[0], 'which is in its key');
  eq(linksSince(r, from).length, 1, 'and nobody started another');
  t.stop(0.1);
});

await atest('a film and the room after it agree on the song, whatever has been heard since', async () => {
  const r = rig();
  for (let day = 0; day < 9; day++) {
    const v = r.Music.vista({ to: 'night', seed: 99, day });
    const want = v._leads.id;
    await r.settle(); r.run([v], 9); await r.settle();
    v.stop();
    const n = r.Music.murder('nightfall', r.Music.sceneMusic('night', 99, day));
    r.run([v, n], 9.5);
    eq(n.bed && n.bed.id, want, 'night ' + day);
    n.stop(1.2); r.run([n], 6);
  }
});

await atest('after a blow the song goes on from about where it was, not from the top', async () => {
  const r = rig();
  const s = r.Music.play('roundtable', { section: 'debate' });
  await r.settle(); r.run([s], 1);
  const id = s.bed.id, m = r.T.meta(id);
  s.bed.deck.el.currentTime = m.loopStart + 24;
  s.strike('tie', { breath: 0.4 });
  r.run([s], 25);
  eq(s.bed && s.bed.id, id, 'the same song');
  ok(s.bed.deck.el.currentTime >= m.loopStart + 22, 'from ' + s.bed.deck.el.currentTime);
  s.stop(0.1);
});

await atest('a blow in the middle of a link stops the leading and lands', async () => {
  const r = rig();
  const s = r.Music.play('roundtable', { variant: 0 });
  r.run([s], 1); await r.settle();
  s.section('debate', { at: 'bar', glide: 3 });
  await r.settle(); r.run([s], 1.5);
  ok(r.T.link, 'being led');
  s.stinger('name', { at: 'beat' });
  ok(r.T.link, 'a small thing does not stop it');
  const w = s.strike('reveal-traitor', { then: 'banishTraitor', breath: 0.5 });
  ok(!r.T.link && w > 0.5, 'a reveal does');
  r.run([s], 6);
  eq(s.bed && s.bed.id, 'caught-1', 'and the band comes back');
  s.stop(0.1);
});

await atest('a link is kept whole: trimmed like a build it would end before it landed', async () => {
  const r = rig();
  const s = r.Music.play('tasks', {});
  for (const id of ['link-grand-CD', 'link-dark-AE', 'link-bright-GG', 'link-quick-DE']) {
    const m = r.T.meta(id), e = await r.T.decode(id);
    ok(e.off0 === 0 && e.buf.duration >= m.duration - 0.01 && m.landAt < e.buf.duration, id + ' is ' + e.buf.duration + ' s of ' + m.duration);
  }
  s.stop(0.1);
});

test('a link that will not load does not hold the music up', () => {
  const r = rig();
  const s = r.Music.play('roundtable', { variant: 0 });
  r.run([s], 1);
  s.section('debate', { at: 'bar', glide: 2 });      // nothing decodes here: no await
  r.run([s], 6);
  ok(s.bed && s.bed.id === 'debate-1', 'it crossed over by itself: ' + (s.bed && s.bed.id));
  s.stop(0.1);
});

test('the same section again the same night is the next piece, and so is the same hit', () => {
  const r = rig();
  const s = r.Music.play('roundtable', { variant: 0 });
  r.run([s], 1);
  const got = [];
  for (let k = 0; k < 3; k++) { s.section('debate', { at: 'now', glide: 0.3 }); r.run([s], 3); got.push(s.bed.id); s.section('slate', { at: 'now', glide: 0.3 }); r.run([s], 3); }
  eq(new Set(got).size, 3, got.join(' '));
  const a = s._refFor('reveal-traitor'); s._used('reveal-traitor');
  ok(a !== s._refFor('reveal-traitor'), 'the next reveal is another one');
  eq(s._refFor('role-traitor'), s._refFor('role-faithful'), 'but the role cards never differ');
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
  ok(s.bedBus.gain.value < 0.7, 'sat down: ' + s.bedBus.gain.value);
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

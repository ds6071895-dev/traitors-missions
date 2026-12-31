/* A bot match with a key in its link: where the key goes, who sounds like
   whom, and that a night never stalls because a voice did not come. */
const H = require('./harness');
const { test, atest, eq, ok, report } = H;
const { URLSearchParams } = require('url');

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

function world(o = {}) {
  const calls = [], spoken = [], said = [], shown = [];
  let url = 'http://x/' + (o.link || '');
  const store = o.store || new Map();
  const at = () => new URL(url);
  const location = { get pathname() { return at().pathname; }, get search() { return at().search; }, get hash() { return at().hash; } };
  const audio = { state: o.state || 'running', t0: Date.now(), get currentTime() { return (Date.now() - this.t0) / 1000; }, destination: {},
    createGain: () => ({ connect() {}, disconnect() {} }),
    createBuffer: (c, n, r) => ({ duration: n / r, getChannelData: () => new Float32Array(n) }),
    createBufferSource: () => ({ connect() {}, start(w) { this.at = w; audio.played.push(this); }, stop() { this.stopped = true; } }), played: [] };
  const elements = new Map();
  const ctx = H.load(['js/core/pibble.js', 'js/core/voice.js', 'js/core/bot-voices.js'], {
    location, history: { state: null, replaceState(s, t, to) { url = new URL(to, url).href; } },
    sessionStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) },
    document: { getElementById(id) { if (!elements.has(id)) elements.set(id, { set textContent(v) { if (id === 'cine-sub' && v) shown.push(v); }, classList: { toggle() {} } }); return elements.get(id); }, addEventListener() {} },
    addEventListener() {}, console: Object.assign({}, console, { warn() {} }), URLSearchParams, Uint8Array, Float32Array, DataView,
    GameState: { settings: {}, save() {} }, AudioBus: { ctx: audio, bus: () => ({}) },
    speechSynthesis: { getVoices: () => [{ name: 'Sonia', lang: 'en-GB' }, { name: 'Google UK English Female', lang: 'en-GB' }, { name: 'Daniel', lang: 'en-GB' }], cancel() {}, addEventListener() {}, speak(u) { spoken.push(u.text); said.push(u); setTimeout(() => u.onend(), 5); } },
    SpeechSynthesisUtterance: function (t) { this.text = t; },
    fetch: async (to, init) => {
      calls.push({ to, init, body: JSON.parse(init.body) });
      if (o.status) return { ok: false, status: o.status };
      // 0.3 s of sound, in pieces that split a sample in half
      const all = new Uint8Array(14400), cuts = [0, 5001, 9001, 14400]; let i = 0;
      return { ok: true, body: { getReader: () => ({ read: async () => (i < 3 ? { done: false, value: all.subarray(cuts[i], cuts[++i]) } : { done: true }) }) } };
    },
  });
  ctx.Voice.init();
  const q = () => { const m = new Map(); for (const raw of [location.search, location.hash]) new URLSearchParams(raw.replace(/^[?#]/, '')).forEach((v, k) => m.set(k, v)); return m; };
  const begin = (key = 'k') => { ctx.BotVoices.start(key, [{ name: 'Me', local: true }, { name: 'Morag' }, { name: 'Fergus' }, { name: 'Isla' }]); ctx.Voice.setReader(ctx.BotVoices); };
  return { ctx, calls, said, spoken, shown, store, q, begin, audio, V: ctx.BotVoices, url: () => url };
}

(async () => {
  test('the key comes out of the address bar and stays with the tab', () => {
    const w = world({ link: '?bots=finale&n=6#assemblyai=SECRET&seed=4' });
    eq(w.V.keyFrom(w.q()), 'SECRET');
    eq(w.url(), 'http://x/?bots=finale&n=6#seed=4');
    eq(w.V.keyFrom(w.q()), 'SECRET', 'a reload still has it');
    const b = world({ link: '?assemblyai=S2&bots=1' });
    eq([b.V.keyFrom(b.q()), b.url()], ['S2', 'http://x/?bots=1'], 'either side of the #');
    const off = world({ link: '?bots=1#assemblyai=off', store: w.store });
    eq([off.V.keyFrom(off.q()), w.store.size], ['', 0], 'and it can be forgotten');
  });

  test('Claudia has a voice nobody else has, and the bots each have their own', () => {
    const w = world(); w.begin();
    const v = ['Morag', 'Fergus', 'Isla'].map(w.V.voiceOf);
    eq(w.V.voiceOf('Claudia'), 'aai-charlotte');
    eq(new Set([...v, 'aai-charlotte']).size, 4);
    ok(w.V.F.includes(v[0]) && w.V.M.includes(v[1]) && w.V.F.includes(v[2]));
    const S = require('../server/speech.js');
    ok([...w.V.F, ...w.V.M, w.V.CLAUDIA].every(x => S.ASSEMBLY_VOICES.has(x)), 'the ones the server uses');
  });

  test('the wobble is the same however the sound arrives, and nothing is lost', () => {
    const P = require('../js/core/pibble.js'), x = Float32Array.from({ length: 48000 }, (_, i) => Math.sin(i / 20));
    const whole = P.warble()(x), f = P.warble(), bits = [];
    for (let i = 0, n = 1; i < x.length; i += n, n = (n * 7) % 997 + 1) bits.push(...f(x.subarray(i, i + n)));
    ok(Math.abs(whole.length - bits.length) < 2 && whole.every((v, i) => i >= bits.length || Math.abs(v - bits[i]) < 1e-3));
    ok(whole.length > 30000 && whole.length < 40000, 'two seconds become ' + whole.length / 24000);
    const speeds = Array.from({ length: 400 }, (_, i) => P.speed(i / 100));
    ok(Math.min(...speeds) > 1.1 && Math.max(...speeds) > 1.8, 'never slower than life, and it cracks');
    for (const g of ['Um. Hello. I am Pibble.', 'Effect.', 'It says here: pause for effect.']) eq(P.phrases(g).map(p => p.text).join(' '), g);
  });

  await Promise.all([
    atest('lines are read by AssemblyAI, and the same line is only paid for once', async () => {
      const w = world(); w.begin('KEY');
      await w.ctx.Voice.say('Good evening.');
      await w.ctx.Voice.say('It was not me.', { speaker: 'Fergus' });
      await w.ctx.Voice.say('Good evening.');
      eq(w.calls.map(c => c.body.voice_id), ['aai-charlotte', w.V.voiceOf('Fergus')]);
      eq(w.calls[0].init.headers.Authorization, 'KEY');
      eq(w.spoken, [], 'the browser\'s own voice stays out of it');
      ok(w.audio.played.length >= 3);
      eq(w.shown.filter(x => /not me/.test(x)).length > 0, true, 'with its caption');
    }),
    atest('a refused key says so once, and the browser reads the night instead', async () => {
      const w = world({ status: 401 }); w.begin();
      await w.ctx.Voice.say('One.');
      await w.ctx.Voice.say('Two.');
      eq([w.calls.length, w.spoken], [1, ['One.', 'Two.']]);
      ok(/did not accept/.test(w.V.refused));
    }),
    atest('nothing is asked for, or paid for, before the page can make a sound', async () => {
      const w = world({ state: 'suspended' }); w.begin();
      w.ctx.Voice.prefetch('Soon.');
      await w.ctx.Voice.say('Now.');
      eq(w.calls.length, 0);
    }),
    atest('the butler has a voice of his own, sped up and wobbling', async () => {
      const w = world(); w.begin();
      ok(![...w.V.F, ...w.V.M, w.V.CLAUDIA].includes(w.V.voiceOf('Mr Pibble')), 'and no bot has it');
      w.ctx.Voice.prefetch('Um.', 'pibble');
      await w.ctx.Voice.say('Um.', { speaker: 'Mr Pibble', as: 'pibble' });
      eq(w.calls.map(c => c.body.voice_id), ['aai-hoyt'], 'read ahead, and only once');
      const secs = w.audio.played.reduce((a, s) => a + s.buffer.duration, 0);
      ok(secs > 0.18 && secs < 0.25, '0.3 s of actor is ' + secs.toFixed(2) + ' s of butler');
    }),
    atest('without a key the browser does him: a man, squeaking on the last word', async () => {
      const w = world();
      ok(w.ctx.Voice.audible());
      await w.ctx.Voice.say('I do the towels.', { speaker: 'Mr Pibble', as: 'pibble', rate: 1.12 });
      eq(w.said.map(u => [u.text, u.pitch, u.voice.name]), [['I do the', 1.5, 'Daniel'], ['towels.', 2, 'Daniel']]);
      eq(w.shown[w.shown.length - 1], 'I do the towels.', 'captioned as one line');
      const c = world();
      await c.ctx.Voice.say('Good evening.');
      eq([c.said[0].pitch, c.said[0].rate], [1, 0.94], 'and Claudia is not touched');
    }),
    atest('a line cut off stops at once', async () => {
      const w = world(); w.begin();
      const p = w.ctx.Voice.say('A long one.');
      await sleep(30);
      w.ctx.Voice.skip ? w.ctx.Voice.skip() : w.ctx.Voice.stop();
      await p;
      ok(w.audio.played.every(s => s.stopped));
    }),
  ]);
  report();
})();

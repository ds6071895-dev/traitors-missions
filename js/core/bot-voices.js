/* ------------------------------------------------------------------
   bot-voices.js — a rehearsal with proper voices.

   A bot match (`bots.js`) is one browser and no room, so there is no
   server behind it to read a line out. Given an AssemblyAI key in the
   link, this browser asks AssemblyAI itself: Claudia in her own voice
   and a different one for each bot, played as it arrives.

     ?bots=all#assemblyai=YOUR_KEY       (`&assemblyai=` works as well)

   After the `#` is the better place: a browser never sends that part to
   any server. Either way the key is taken out of the address bar as soon
   as it has been read, and kept for this tab only, so a reload still has
   it and nothing else does. It is sent to AssemblyAI and nowhere else.
   `assemblyai=off` forgets it.

   `Voice` does the timing and the captions, as for any other line. If
   AssemblyAI will not read one, the browser's own voice does.
------------------------------------------------------------------ */
const BotVoices = (() => {

  const URL_SPEECH = 'https://tts.us.assemblyai.com/v1/speech';
  const RATE = 24000;
  const STORE = 'traitors.bots.assemblyai';
  const PARAM = 'assemblyai';
  const KEEP = 60;                 // lines kept, so one heard twice is paid for once
  // the same voices the room server uses (server/speech.js), less the one Mr Pibble has (pibble.js)
  const CLAUDIA = 'aai-charlotte';
  const F = ['aai-selena', 'aai-darla', 'aai-kendra', 'aai-nancy', 'aai-lawanda'];
  const M = ['aai-montgomery', 'aai-wallace', 'aai-arno', 'aai-ernest', 'aai-peter', 'aai-irwin',
             'aai-brayden', 'aai-arvid', 'aai-gregorio'];
  const WOMEN = new Set(['Morag', 'Isla', 'Catriona', 'Elspeth', 'Mhairi', 'Senga']);
  const MEN = new Set(['Struan', 'Fergus', 'Hamish', 'Rab', 'Douglas', 'Ainsley']);

  let key = '', refused = '', told = null;
  let cast = new Map();            // name -> voice
  let playing = null;              // { stop }
  const lines = new Map();         // voice|text -> line, oldest first

  /* ---------------- the key ---------------- */

  function strip() {
    try {
      const clean = (raw, mark) => {
        const parts = String(raw || '').replace(/^[?#]/, '').split('&').filter(p => p && p.split('=')[0] !== PARAM);
        return parts.length ? mark + parts.join('&') : '';
      };
      history.replaceState(history.state, '', location.pathname + clean(location.search, '?') + clean(location.hash, '#'));
    } catch (e) { /* it stays in the address bar, and still works */ }
  }

  // `q` is the link's parameters. Returns the key, or ''
  function keyFrom(q) {
    const raw = q.has(PARAM) ? String(q.get(PARAM) || '').trim() : null;
    if (raw === null) { try { return sessionStorage.getItem(STORE) || ''; } catch (e) { return ''; } }
    const k = /^(off|no|none|0)?$/i.test(raw) ? '' : raw;
    try { if (k) sessionStorage.setItem(STORE, k); else sessionStorage.removeItem(STORE); } catch (e) {}
    strip();
    return k;
  }

  /* ---------------- who sounds like whom ---------------- */

  function start(k, players, onChange) {
    key = k || ''; refused = ''; told = onChange || null;
    cast = new Map();
    let f = 0, m = 0;
    (players || []).filter(p => !p.local).forEach((p, i) => {
      const woman = WOMEN.has(p.name) || (!MEN.has(p.name) && i % 2 === 0);
      cast.set(p.name, woman ? F[f++ % F.length] : M[m++ % M.length]);
    });
  }
  function stop() { hush(); key = ''; told = null; cast.clear(); lines.clear(); }
  const voiceOf = (speaker) => cast.get(speaker) || (speaker === Pibble.NAME ? Pibble.ASSEMBLY : CLAUDIA);

  function refuse(why) {
    refused = why;
    console.warn('[bots] ' + why);
    if (told) told(why);
  }

  /* ---------------- reading ---------------- */

  /* A line on its way: `pcm` fills as it is read, and `wake` is called
     for every piece and at the end. */
  function read(text, voice) {
    const id = voice + '|' + text, had = lines.get(id);
    if (had) { lines.delete(id); lines.set(id, had); return had; }
    const line = { pcm: [], done: false, error: null, wake: null };
    lines.set(id, line);
    while (lines.size > KEEP) lines.delete(lines.keys().next().value);
    const wake = () => { if (line.wake) line.wake(); };
    const nose = voice === Pibble.ASSEMBLY ? Pibble.warble(RATE) : null;
    (async () => {
      const res = await fetch(URL_SPEECH, {
        method: 'POST', referrerPolicy: 'no-referrer', credentials: 'omit',
        headers: { Authorization: key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voice_id: voice, sample_rate: RATE, encoding: 'pcm_s16le', container: 'raw', stream: true }),
      });
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) refuse('AssemblyAI did not accept that key');
        else if (res.status === 402) refuse('The AssemblyAI account is out of credit');
        throw new Error('AssemblyAI speech ' + res.status);
      }
      const body = res.body.getReader();
      let odd = null;                    // half a sample left over from the last piece
      for (;;) {
        const { done, value } = await body.read();
        if (done) break;
        let b = value;
        if (odd !== null) { b = new Uint8Array(value.length + 1); b[0] = odd; b.set(value, 1); odd = null; }
        if (b.length & 1) { odd = b[b.length - 1]; b = b.subarray(0, b.length - 1); }
        if (!b.length) continue;
        const view = new DataView(b.buffer, b.byteOffset, b.length), out = new Float32Array(b.length / 2);
        for (let i = 0; i < out.length; i++) out[i] = view.getInt16(i * 2, true) / 32768;
        line.pcm.push(nose ? nose(out) : out);
        wake();
      }
      if (!line.pcm.length) throw new Error('AssemblyAI sent no sound');
    })().catch((e) => { line.error = e; lines.delete(id); }).then(() => { line.done = true; wake(); });
    return line;
  }

  const awake = () => { const c = AudioBus.ctx; return c && c.state === 'running' ? c : null; };

  /* Read `text` aloud. `onStart` when the first of it is heard; resolves
     { ok } when the last of it has been. `final` means there is no point
     asking again. */
  function say(text, speaker, onStart) {
    hush();
    const ctx = awake();
    if (!key || refused) return Promise.resolve({ ok: false, final: true, message: refused || 'No key' });
    // nothing may be played until the page has been clicked, so nothing is paid for either
    if (!ctx) return Promise.resolve({ ok: false, final: true, message: 'The page has not been clicked yet' });
    const line = read(text, voiceOf(speaker));
    return new Promise((resolve) => {
      const out = ctx.createGain();
      out.connect(AudioBus.bus('sfx') || ctx.destination);
      const live = new Set();
      let next = 0, at = 0, timer = null, over = false;
      const me = { stop: () => end({ ok: false, hushed: true }) };
      const end = (r) => {
        if (over) return;
        over = true;
        clearTimeout(timer);
        if (line.wake === more) line.wake = null;
        if (playing === me) playing = null;
        live.forEach(s => { try { s.stop(); } catch (e) {} });
        try { out.disconnect(); } catch (e) {}
        resolve(r);
      };
      const more = () => {
        if (over) return;
        let ready = 0;
        for (let i = next; i < line.pcm.length; i++) ready += line.pcm[i].length;
        // a fifth of a second in hand before starting, and pieces no smaller than that after
        if (ready && (line.done || ready >= RATE * 0.2)) {
          const buf = ctx.createBuffer(1, ready, RATE), d = buf.getChannelData(0);
          for (let k = 0; next < line.pcm.length; next++) { d.set(line.pcm[next], k); k += line.pcm[next].length; }
          const src = ctx.createBufferSource();
          src.buffer = buf; src.connect(out);
          const first = !at;
          at = Math.max(at, ctx.currentTime + (first ? 0.03 : 0.005));
          src.start(at);
          at += buf.duration;
          live.add(src);
          src.onended = () => live.delete(src);
          if (first && onStart) onStart();
        }
        if (!line.done) return;
        // cut off part way: what was heard is the line
        if (!at) { end({ ok: false, final: !!refused, message: line.error ? line.error.message : 'No sound' }); return; }
        clearTimeout(timer);
        timer = setTimeout(() => end({ ok: true }), Math.max(0, at - ctx.currentTime) * 1000 + 40);
      };
      playing = me;
      line.wake = more;
      more();
    });
  }

  function prefetch(text, speaker) { if (key && !refused && awake()) read(text, voiceOf(speaker)); }
  function hush() { if (playing) playing.stop(); }

  return { keyFrom, start, stop, say, prefetch, hush, voiceOf, CLAUDIA, F, M,
           get ready() { return !!key && !refused; }, get refused() { return refused; } };
})();

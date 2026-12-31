/* ------------------------------------------------------------------
   voice.js — Claudia, out loud.

   `speechSynthesis` sounds like a robot mostly for reasons you can fix
   from here, and this module is those fixes:

   - Pick the voice properly. The OS voice list is a junk drawer with a
     couple of very good neural voices in it. Score the list rather than
     taking getVoices()[0], and let the player override, because what is
     installed varies wildly between machines.
   - Speak a sentence at a time. Queueing short utterances puts real
     pauses at full stops, which is most of the difference between
     reading and presenting — and it sidesteps Chrome's habit of
     truncating anything past about fifteen seconds, without the
     pause/resume nudge that swallows words on half the platforms.
   - Never let the show depend on it. No synthesiser, muted, a refused
     gesture, a voice that fires no events: every one of those falls
     through to subtitles held for a readable time, and the scene above
     cannot tell the difference. `say()` always resolves, exactly once.

   Nothing here routes through AudioBus — the browser will not let it —
   so muting is handled separately and deliberately.
------------------------------------------------------------------ */
const Voice = (() => {

  const synth = (typeof window !== 'undefined' && window.speechSynthesis) || null;
  const supported = !!(synth && typeof SpeechSynthesisUtterance === 'function');

  let voices = [];
  let chosenURI = null;
  let muted = false;
  let token = 0;              // bumps on cancellation to orphan old callbacks
  let live = null;            // { resolve, timer }
  let hostSpeaking = false;   // Claudia's unscripted room-wide voice
  let held = [];              // the utterances of the line in the air — see `next`
  let started = false;

  const dom = {};

  /* ---------------- choosing a voice ---------------- */

  const GOOD = /natural|neural|premium|enhanced|online/i;
  const NAMED = /libby|sonia|serena|kate|martha|amy|emma|fiona|moira|hazel|stephanie|isabella/i;
  const POOR = /compact|eloquence|espeak|festival|pico/i;
  const MALE = /\bmale\b|daniel|arthur|ryan|george|oliver|james|thomas|brian/i;

  function score(v) {
    const n = v.name || '';
    const lang = (v.lang || '').toLowerCase().replace('_', '-');
    let s = 0;
    if (lang.startsWith('en-gb')) s += 120;
    else if (lang.startsWith('en-ie') || lang.startsWith('en-au')) s += 70;
    else if (lang.startsWith('en')) s += 45;
    else return -1000;                        // she is not going to be French
    if (/google uk english female/i.test(n)) s += 60;
    if (GOOD.test(n)) s += 60;
    if (NAMED.test(n)) s += 45;
    if (/google/i.test(n)) s += 18;
    if (MALE.test(n)) s -= 30;                // a preference, not a rule
    if (POOR.test(n)) s -= 50;
    return s;
  }

  function refresh() {
    if (!supported) return;
    try { voices = synth.getVoices() || []; } catch (e) { voices = []; }
  }

  function best() {
    if (!voices.length) return null;
    if (chosenURI) {
      const want = voices.find(v => v.voiceURI === chosenURI);
      if (want) return want;
    }
    return voices.slice().sort((a, b) => score(b) - score(a))[0] || null;
  }

  /* The butler's, when the browser has to do him: a man's voice if there
     is one, British first, so that sending it up to the ceiling is funny. */
  function butler() {
    const men = voices.filter(v => MALE.test(v.name || '') && !/female/i.test(v.name || '') && score(v) > -500);
    return men.sort((a, b) => score(b) - score(a))[0] || best();
  }
  // whether a line said now would be heard at all, by any voice
  const audible = () => !muted && (canRemote() || !!(supported && best()));

  function list() {
    refresh();
    return voices.slice()
      .sort((a, b) => score(b) - score(a))
      .filter(v => score(v) > -500)
      .map(v => ({ uri: v.voiceURI, name: v.name, lang: v.lang }));
  }

  function setVoice(uri) {
    chosenURI = uri || null;
    GameState.settings.voiceURI = chosenURI;
    GameState.save();
  }

  /* ---------------- the subtitle line ---------------- */

  function cache() {
    dom.wrap = document.getElementById('cine-caption');
    dom.speaker = document.getElementById('cine-speaker');
    dom.text = document.getElementById('cine-sub');
  }

  function show(speaker, text) {
    if (!dom.text) cache();
    // Contestants speak without captions; Claudia keeps hers even if a
    // delayed contestant line arrives while she owns the room.
    const bot = speaker && typeof Session !== 'undefined' && Session.state
      && Session.state.players.some(p => p.bot && p.name === speaker);
    if (text && speaker !== 'Claudia' && (bot || hostSpeaking || (live && live.claudia))) return;
    if (dom.speaker) dom.speaker.textContent = speaker || '';
    // Some beats begin with a substituted local name, including after
    // a full stop in a multi-sentence take. Keep ordinary pronouns intact.
    if (speaker === 'Claudia' && text) text = text.replace(/(^|[.!?…]\s+)([“"‘']?)you\b/g, '$1$2You');
    if (dom.text) dom.text.textContent = text || '';
    if (dom.wrap) dom.wrap.classList.toggle('on', !!text);
  }

  function clear() { show('', ''); }

  /* ---------------- speaking ---------------- */

  /* The hand-off between one sentence and the next. It is a full stop,
     so it is charged for in `readTime` below rather than being time the
     clock does not know about. */
  const GAP = 190;

  /* How long the line takes out loud, which is also how long it is held
     for a player with no voice or muted: one clock for everybody. It has
     to be honest, and honest here means erring long. The beat ends when
     this says it does and the *next* line opens with `synth.cancel()`,
     so a clock that is a word short takes that word off the end of the
     line — which is exactly what it sounded like.

     Installed voices are not one speed. Across the neural ones a
     character is somewhere between fifty-five and seventy-two
     milliseconds at rate 1, and the old sixty was the middle of that
     range: right on average, and therefore short on half the lines.
     Sixty-eight is the slow end, which is the number this wants. The
     rest is what happens either side of the words — the wait before the
     first phoneme, the breath an engine leaves at a full stop on top of
     our own hand-off, and a margin so the deadline lands after the last
     word rather than on it. */
  const MS_PER_CHAR = 68;   // at rate 1, the slowest voice rather than the mean
  const OVERHEAD = 820;     // speak() to first phoneme, plus the busy beat
  const BREATH = 250;       // what the engine itself leaves at a full stop
  const TAIL = 260;         // margin: the deadline lands after her, not on her

  const readTime = (text, rate = 0.94) => {
    const body = String(text);
    const gaps = Math.max(0, sentences(body).length - 1);
    return Math.min(26000, OVERHEAD + TAIL
                         + (body.length * MS_PER_CHAR) / (rate || 1)
                         + gaps * (GAP + BREATH));
  };

  // full stops, question marks and the em dashes she actually pauses on
  function sentences(text) {
    return String(text)
      .split(/(?<=[.!?…])\s+|\s+—\s+/)
      .map(s => s.trim())
      .filter(Boolean);
  }

  function settle(t, resolve) {
    if (t !== token || !live) return;
    lastSpoke.at = Date.now();
    const l = live;
    live = null;
    if (l.timer) clearTimeout(l.timer);
    resolve();
  }

  /* With an AI Claudia, every line of hers — the public ones and the
     ones only you may hear — is read aloud by the room server in her
     own voice (AssemblyAI, or Deepgram) and sent to this browser alone.
     The browser's own synthesiser is only ever the fallback for a line
     the server could not read (no key, or the service refused it), never a mode the night
     drifts into.

     The beat is held for whichever is longer: the text clock everybody
     shares, or the audio actually finishing — capped, so a line that
     never reports back cannot hold the show. The clock, and her caption,
     start when her voice does (the server says when the first frame
     went out), so the words on the screen are the words in the air; a
     voice slow to come is not waited for beyond START_WAIT. */
  const START_WAIT = 1200;
  let remote = false;
  let remoteLine = 0;
  let remotePlaying = false;
  const remoteWaits = new Map();     // line id -> fn({ ok })
  let remoteWired = false;
  function setRemote(on) {
    remote = !!on;
    if (remote && !remoteWired && typeof Party !== 'undefined' && Party.on) {
      remoteWired = true;
      Party.on('claudia', (m) => {
        const w = m && remoteWaits.get(String(m.line));
        if (!w) return;
        if (m.op === 'start') { if (w.start) w.start(); return; }
        remoteWaits.delete(String(m.line));
        w.end({ ok: m.op === 'done', message: m.message || null });
      });
    }
    if (!remote) hushRemote();
  }
  /* A rehearsal has no room server to read for it. Given a key in its
     link it reads for itself (bot-voices.js), and for the bots as well as
     for her: `reader` is { ready, say(text, speaker, onStart), prefetch, hush }. */
  let reader = null;
  function setReader(r) { if (reader && !r) reader.hush(); reader = r || null; }
  const reading = () => !!(reader && reader.ready);
  const canRemote = () => reading() || remote && typeof Party !== 'undefined' && Party.connected
    && Party.serverRoom && typeof Party.claudia === 'function';
  const lastSpoke = { at: 0 };
  /* "She has finished" can be lost — a turn cut off, a reconnect — and a
     Claudia stuck speaking holds the band ducked and every AI silent for
     the rest of the night. No turn of hers runs this long. */
  let hostSpeakingTimer = null;
  function setHostSpeaking(on) {
    hostSpeaking = !!on;
    clearTimeout(hostSpeakingTimer);
    if (hostSpeaking) hostSpeakingTimer = setTimeout(() => setHostSpeaking(false), 32000);
    if (hostSpeaking) clear(); else lastSpoke.at = Date.now();
    if (typeof VoiceChat !== 'undefined' && VoiceChat.refreshSpeechGate) VoiceChat.refreshSpeechGate();
  }
  function hushRemote() {
    for (const w of remoteWaits.values()) w.end({ ok: false, hushed: true });
    remoteWaits.clear();
    if (reader) reader.hush();
    else if (remotePlaying && typeof Party !== 'undefined' && Party.claudia) Party.claudia({ op: 'hush' });
    remotePlaying = false;
  }
  function askRemote(text, start, speaker, as) {
    const line = 'l' + (++remoteLine);
    remotePlaying = true;
    if (reader) return reader.say(text, speaker, start).then((r) => { if (line === 'l' + remoteLine) remotePlaying = false; return r; });
    return new Promise((resolve) => {
      remoteWaits.set(line, { start, end: (r) => { if (line === 'l' + remoteLine) remotePlaying = false; resolve(r); } });
      Party.claudia({ op: 'say', text, line, as });
    });
  }

  /* A line she is about to say, read ahead by the server so it is ready
     the moment it is asked for. Nothing is played. */
  function prefetch(text, as) {
    const body = String(text || '').trim();
    if (!body || muted) return;
    if (reading()) { reader.prefetch(body, as === 'pibble' ? Pibble.NAME : undefined); return; }
    if (!remote || !canRemote()) return;
    Party.claudia({ op: 'prefetch', text: body, as });
  }

  /* Claudia does not talk over an AI that is mid-sentence: she waits
     for it to finish (a few seconds at most), then speaks. Until then
     the AIs treat her as already speaking, so nobody new starts. */
  const WAIT_FOR_AI_MS = 9000;
  let waitingForAI = 0;
  function say(text, opts = {}) {
    const claudiaLine = opts.speaker === undefined || opts.speaker === 'Claudia';
    if (claudiaLine && !opts._waited && typeof AIDirector !== 'undefined' && AIDirector.botTalking && AIDirector.botTalking()) {
      const mine = ++token;
      waitingForAI++;
      return new Promise((resolve) => {
        const t0 = Date.now();
        const look = () => {
          if (mine !== token) { waitingForAI--; resolve(); return; }      // something newer took the voice
          if (Date.now() - t0 < WAIT_FOR_AI_MS && AIDirector.botTalking()) { setTimeout(look, 100); return; }
          waitingForAI--;
          say(text, Object.assign({}, opts, { _waited: true })).then(resolve);
        };
        setTimeout(look, 100);
      });
    }
    const t = ++token;
    if (live) { const l = live; live = null; if (l.timer) clearTimeout(l.timer); l.resolve(); }
    if (remotePlaying) hushRemote();
    // Chrome drops or clips an utterance spoken in the same tick as a
    // cancel that interrupted something, so a busy synthesiser gets a beat
    let busy = false;
    if (supported) { try { busy = synth.speaking || synth.pending; synth.cancel(); } catch (e) {} }

    const body = String(text || '').trim();
    clear();
    show(opts.speaker === undefined ? 'Claudia' : opts.speaker, body);
    if (!body) return Promise.resolve();

    const claudia = opts.speaker === undefined || opts.speaker === 'Claudia';

    return new Promise((resolve) => {
      const done = () => settle(t, resolve);
      live = { resolve, timer: null, claudia };
      if (claudia) {
        if (typeof AIDirector !== 'undefined' && AIDirector.pauseBots) AIDirector.pauseBots();
        /* One Claudia at a time: the script has the room, so a live AI
           Claudia still finishing a thought is cut off rather than heard
           underneath her own scripted line. */
        if (typeof AIDirector !== 'undefined' && AIDirector.hushClaudia) AIDirector.hushClaudia();
        if (typeof VoiceChat !== 'undefined' && VoiceChat.refreshSpeechGate) VoiceChat.refreshSpeechGate();
      }

      /* Every listener holds the shared reading clock. A voice that takes
         longer also holds its room until the audio finishes. */
      const duration = readTime(body, opts.rate === undefined ? 0.94 : opts.rate);

      /* With an AI Claudia the browser's voice is never used for her, not
         even for a line the server stumbled over: the line is asked for
         again (the room may be reconnecting, or the voice service busy), and if it
         still will not come it is held as subtitles for its reading time.
         A robot voice halfway through a night of real voices is worse than a
         line read in silence. */
      // the butler is read by whoever reads Claudia, and is never lost for a voice of some kind
      const pibble = opts.as === 'pibble';
      if (((claudia || pibble) && remote || reading()) && !opts.silent && !muted) {
        if (typeof Music !== 'undefined' && Music.duckAll) Music.duckAll(0.45, 0.6);
        let clock = false, heard = false, begun = false;
        const speaker = opts.speaker === undefined ? 'Claudia' : opts.speaker;
        /* Her real voice says when it has finished, so the clock under it
           is only a floor for a line that arrives clipped — not the slow
           robot-voice estimate, which left a second or two of nothing
           after every line. A line held as subtitles alone keeps that. */
        const voiced = Math.min(duration, (body.length * 46) / (opts.rate || 0.94));
        const begin = (spoken) => {
          if (begun || t !== token || !live) return;
          begun = true;
          show(speaker, body);
          setTimeout(() => { clock = true; if (heard) done(); }, spoken === false ? duration : voiced);
        };
        clear();
        setTimeout(begin, START_WAIT);
        live.timer = setTimeout(done, duration * 1.6 + 6000 + START_WAIT);
        const attempt = (n) => {
          if (t !== token || !live) return;
          if (!canRemote()) {
            // not in a room that can read it right now: wait for the connection
            if (n < 12) setTimeout(() => attempt(n + 1), 500);
            else { begin(false); heard = true; if (clock) done(); }
            return;
          }
          askRemote(body, () => begin(true), speaker, opts.as).then((r) => {
            if (t !== token || !live) return;
            if (r.ok) { begin(); heard = true; lastSpoke.at = Date.now(); if (clock) done(); return; }
            if (r.hushed) return;
            // a rehearsal falls back on the browser's own voice, as one without a key has all along
            if ((reader || pibble) && (r.final || n >= 1)) {
              clearTimeout(live.timer);
              begun = true;
              show(speaker, body);
              speakLocal(body, opts, t, done, false, duration);
              return;
            }
            console.warn('Claudia line did not come back from the server:', r.message);
            if (n < 3 && !/No (?:Deepgram|voice) key/.test(r.message || '')) setTimeout(() => attempt(n + 1), 400 + n * 700);
            else { begin(false); heard = true; if (clock) done(); }   // silent: the subtitles carry it
          });
        };
        attempt(0);
        return;
      }
      speakLocal(body, opts, t, done, busy, duration);
    });
  }

  function speakLocal(body, opts, t, done, busy, duration) {
      /* `silent` is not a fallback, it is a choice: your own line at the
         table is read, not performed, because hearing yourself dubbed by
         the host's voice is worse than reading it. */
      const voice = supported && !opts.silent
        ? (opts.as === 'pibble' ? butler() : opts.voiceURI ? (voices.find(v => v.voiceURI === opts.voiceURI) || best()) : best())
        : null;
      if (!supported || muted || opts.silent || !voice) {
        live.timer = setTimeout(done, duration);
        return;
      }

      if (typeof Music !== 'undefined' && Music.duckAll) Music.duckAll(0.45, 0.6);

      const parts = opts.as === 'pibble' ? Pibble.phrases(body) : sentences(body).map(s => ({ text: s }));
      let i = 0, finished = false;
      held = [];

      // Hold the beat until the final utterance ends as well as the shared
      // text clock. Slow local voices must not release the bots mid-speech.
      let clock = false;
      live.timer = setTimeout(done, duration * 1.6 + 6000);
      setTimeout(() => { clock = true; if (finished && t === token) done(); }, duration);

      const next = () => {
        if (t !== token || !live || finished) return;
        if (i >= parts.length) { finished = true; if (clock) done(); return; }
        const part = parts[i++];
        const u = new SpeechSynthesisUtterance(part.text);
        u.voice = voice;
        u.lang = voice.lang || 'en-GB';
        u.rate = part.rate || (opts.rate === undefined ? 0.94 : opts.rate);
        u.pitch = part.pitch || (opts.pitch === undefined ? 1.0 : opts.pitch);
        u.volume = opts.volume === undefined ? 1 : opts.volume;
        /* One hand-off per utterance, whichever event arrives. Engines
           differ on whether a cancelled or failed sentence gets `onend`
           as well as `onerror`, and two hand-offs from one sentence
           queue two more behind it — at which point the one in the
           middle is spoken over and lost. */
        const advance = (ms) => {
          if (u._handed) return;
          u._handed = true;
          if (t === token) setTimeout(next, ms);
        };
        u.onend = () => advance(part.gap === undefined ? GAP : part.gap);
        u.onerror = () => advance(60);
        // Chrome garbage-collects an utterance nothing holds, and its
        // `onend` never fires — which silently drops every later
        // sentence. Hold the whole line, not just the newest of it:
        // the one still speaking is the one that must not be collected.
        held.push(u);
        try { synth.speak(u); } catch (e) { advance(30); }
      };
      if (busy) setTimeout(next, 80); else next();
  }

  // Cancellation is reserved for teardown and browser lifecycle events;
  // ordinary show input never calls this or cuts a line short.
  function skip() {
    token++;
    if (remotePlaying) hushRemote();
    if (supported) { try { synth.cancel(); } catch (e) {} }
    if (live) {
      const l = live; live = null;
      if (l.timer) clearTimeout(l.timer);
      l.resolve();
    }
  }

  function stop() { hostSpeaking = false; skip(); clear(); }

  function setMuted(m) {
    muted = !!m;
    if (muted && supported) { try { synth.cancel(); } catch (e) {} }
  }

  /* ---------------- boot ---------------- */

  function init() {
    if (started) return;
    started = true;
    chosenURI = GameState.settings.voiceURI || null;
    if (!supported) return;
    refresh();
    // Chrome hands back an empty list on the first ask
    try { synth.addEventListener('voiceschanged', refresh); }
    catch (e) { synth.onvoiceschanged = refresh; }
    setTimeout(refresh, 250);
    setTimeout(refresh, 1200);
    // a tab going away with speech queued comes back talking over itself
    document.addEventListener('visibilitychange', () => { if (document.hidden) skip(); });
    window.addEventListener('pagehide', stop);
  }

  /* Safari will not speak until it has seen a gesture, so the first
     touch speaks one silent space. Once a page, not once a button: on
     an iPad starting the speech engine takes the audio away from Web Audio, and the context stops — the
     whole band and every sound effect with it. Doing it on PLAY, with
     the overture already going, is what silenced the front door. So it
     happens at the first gesture, before the band has started, and the
     context is asked to start again as soon as the speech engine lets
     go. Only a refusal (no gesture counted yet) lets it try again.

     Only WebKit asks for this: Chrome, Edge and Firefox let a page
     speak once it has had any gesture at all, so on them the silent
     space is all risk and no use. Every browser on an iPhone or iPad
     is WebKit underneath. */
  const WEBKIT = (() => {
    try {
      const n = navigator, ua = n.userAgent || '';
      const ios = /iPad|iPhone|iPod/.test(ua) || (n.platform === 'MacIntel' && n.maxTouchPoints > 1);
      return ios || (/Safari\//.test(ua) && !/Chrome|Chromium|Edg\/|OPR\/|Firefox|Android/.test(ua));
    } catch (e) { return false; }
  })();
  let unlocked = false, unlockU = null;
  function unlock() {
    if (!supported || unlocked || !WEBKIT) return;
    unlocked = true;
    const wake = () => {
      if (typeof AudioBus === 'undefined' || !AudioBus.resume) return;
      AudioBus.resume();
      setTimeout(() => AudioBus.resume(), 250);
      setTimeout(() => AudioBus.resume(), 1200);
    };
    try {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      u.onend = wake;
      u.onerror = (e) => { if (e && e.error === 'not-allowed') unlocked = false; wake(); };
      unlockU = u;               // Chrome drops the events of an utterance nothing holds
      synth.speak(u);
    } catch (e) { unlocked = false; }
    wake();
  }

  return { init, unlock, say, prefetch, stop, clear, show, list, setVoice, setMuted, refresh, setRemote, setReader, setHostSpeaking, audible,
           get remote() { return remote; },
           /* Whether a line is still running its clock. Not "is the
              synthesiser making a noise" — a muted player and a machine
              with no speech in it still hold the beat for the reading
              time, and that is the thing anybody outside here wants to
              know. Used as a liveness signal: a room that is still
              talking is a room whose ceremony has not stalled. */
           get speaking() { return !!live || hostSpeaking || waitingForAI > 0; },
           // she has a line to say and is letting an AI finish first
           get waitingForAI() { return waitingForAI > 0; },
           // one of her scripted lines is being read right now (not the live AI Claudia)
           get reading() { return !!(live && live.claudia); },
           /* Milliseconds since a line last finished, for anybody who needs
              to leave a breath after her before speaking themselves. */
           get sinceSpoke() { return live || hostSpeaking ? 0 : Date.now() - lastSpoke.at; },
           get supported() { return supported; },
           get muted() { return muted; },
           get current() { const v = best(); return v ? { uri: v.voiceURI, name: v.name, lang: v.lang } : null; } };
})();

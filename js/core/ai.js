/* ------------------------------------------------------------------
   ai.js — the host's line to the room's AI bridge.

   Everything here is host-only and goes through the room server, which
   holds the keys and the sockets (`server/ai-bridge.js`): AssemblyAI (or
   Deepgram) for ears and voices, OpenRouter for every AI seat's own
   mind. The browser never calls them itself, bar one thing: connecting
   OpenRouter by signing in (OAuth with PKCE), which hands this browser a
   key for the host's own OpenRouter account.

   It knows nothing about the game. `AIPlayers` decides who exists and
   `AIDirector` decides who speaks; this is only the wire.
------------------------------------------------------------------ */
const AI = (() => {

  const CLAUDIA = (typeof ServerAudio !== 'undefined' && ServerAudio.CLAUDIA)
    || 'c1a0d1a0-0000-4000-8000-00000000c1a0';
  const KEY_STORE = 'traitors.deepgram';          // the old single key: Deepgram's
  const STORE = { assemblyai: 'traitors.assemblyai', openrouter: 'traitors.openrouter', deepgram: KEY_STORE,
                  model: 'traitors.ai.model', paidFallback: 'traitors.ai.paidFallback' };
  const PKCE_STORE = 'traitors.openrouter.pkce';

  let status = 'off';                // off | checking | ready | error
  let error = null;
  let info = {};                     // what the bridge last said: speech, model, free tier…
  let catalog = null;                // { paid: [...], free: [...] } from OpenRouter
  const decisions = new Map();       // reqId -> resolve
  const agents = new Map();          // id -> { ready, speaking, since, error }
  const listeners = new Map();
  let wired = false;

  function on(evt, fn) {
    if (!listeners.has(evt)) listeners.set(evt, new Set());
    listeners.get(evt).add(fn);
    return () => listeners.get(evt).delete(fn);
  }
  function emit(evt, a) {
    (listeners.get(evt) || []).forEach(fn => { try { fn(a); } catch (e) { console.warn(e); } });
  }

  function wire() {
    if (wired || typeof Party === 'undefined') return;
    wired = true;
    Party.on('ai', (m) => {
      if (!m || !m.op) return;
      const a = m.id ? agents.get(m.id) : null;
      switch (m.op) {
        case 'status':
          status = m.ok === true ? 'ready' : m.ok === false ? 'error' : 'checking';
          error = m.ok === false ? (m.error || 'The key did not work.') : (m.warning || null);
          if (m.ok !== null) info = m;
          break;
        case 'models': catalog = { paid: m.paid || [], free: m.free || [], live: !!m.live }; break;
        case 'decided': {
          const done = decisions.get(m.reqId);
          if (done) { decisions.delete(m.reqId); done(m); }
          break;
        }
        case 'ready': if (a) { a.ready = true; a.error = null; } break;
        case 'speaking': if (a) { a.speaking = true; a.since = Date.now(); } break;
        case 'done': if (a) a.speaking = false; break;
        case 'error': if (a) a.error = m.message; else error = m.message; break;
        case 'closed': agents.delete(m.id); break;
        default: break;
      }
      emit(m.op, m);
      emit('any', m);
    });
  }

  const send = (msg) => { wire(); if (typeof Party !== 'undefined' && Party.ai) Party.ai(msg); };

  /* ---------------- the keys ----------------
     Each remembered on this machine only, if the host ticks Remember. */

  const read = (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const write = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} };

  function storedKey(which) { return read(STORE[which || 'deepgram'] || KEY_STORE); }
  function remember(key, keep, which) { write(STORE[which || 'deepgram'] || KEY_STORE, keep ? key : ''); }
  function settings() {
    return { assemblyai: read(STORE.assemblyai), openrouter: read(STORE.openrouter), deepgram: read(STORE.deepgram),
             model: read(STORE.model), paidFallback: read(STORE.paidFallback) === '1' };
  }
  function saveChoice(model, paidFallback) {
    if (model !== undefined) write(STORE.model, model || '');
    if (paidFallback !== undefined) write(STORE.paidFallback, paidFallback ? '1' : '');
  }

  /* `keys`: { assemblyai, openrouter, deepgram, model, paidFallback }. A
     bare string is the old single Deepgram key. */
  function configure(keys) {
    wire();
    status = 'checking';
    error = null;
    const k = typeof keys === 'string' ? { deepgram: keys } : (keys || {});
    send({ op: 'configure', assemblyai: String(k.assemblyai || '').trim(), openrouter: String(k.openrouter || '').trim(),
           deepgram: String(k.deepgram || '').trim(), model: k.model || undefined, paidFallback: !!k.paidFallback });
    emit('status', { ok: null });
  }
  function models() { send({ op: 'models' }); }

  /* ---------------- OpenRouter sign-in ----------------
     A small window opens OpenRouter; the host signs in and approves;
     OpenRouter sends that window back to openrouter.html with a one-time
     code, which it swaps — with the secret made here — for a key, and
     hands back. The room stays open in this window the whole time. */
  const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  async function connectOpenRouter() {
    const verifier = b64url(crypto.getRandomValues(new Uint8Array(48)));
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
    const state = b64url(crypto.getRandomValues(new Uint8Array(12)));
    write(PKCE_STORE, JSON.stringify({ verifier, state, at: Date.now() }));
    const back = new URL('openrouter.html', location.href).href;
    const url = 'https://openrouter.ai/auth?callback_url=' + encodeURIComponent(back)
      + '&code_challenge=' + b64url(digest) + '&code_challenge_method=S256&state=' + state;
    return new Promise((resolve) => {
      let done = false;
      const finish = (key) => {
        if (done) return;
        done = true;
        window.removeEventListener('message', onMsg);
        window.removeEventListener('storage', onStore);
        clearInterval(poll);
        resolve(key || '');
      };
      const onMsg = (e) => { if (e.origin === location.origin && e.data && e.data.type === 'openrouter-key') finish(e.data.key); };
      const onStore = (e) => { if (e.key === STORE.openrouter && e.newValue) finish(e.newValue); };
      window.addEventListener('message', onMsg);
      window.addEventListener('storage', onStore);
      const win = window.open(url, 'openrouter', 'width=520,height=720');
      if (!win) location.assign(url);                 // a blocked pop-up: this window goes instead
      const poll = setInterval(() => { if (win && win.closed) setTimeout(() => finish(read(STORE.openrouter)), 300); }, 800);
    });
  }

  /* ---------------- who answers ----------------
     The bridge's small judge model. Resolves with { id } (an AI seat, or
     null for nobody) or null when it could not say — the caller then
     goes by its own rules. */
  let reqSeq = 0;
  function decide(question, timeoutMs = 2600) {
    if (status !== 'ready') return Promise.resolve(null);
    const reqId = 'd' + (++reqSeq) + '-' + Date.now().toString(36);
    return new Promise((resolve) => {
      const t = setTimeout(() => { decisions.delete(reqId); resolve(null); }, timeoutMs + 600);
      decisions.set(reqId, (m) => { clearTimeout(t); resolve(m.error ? null : { id: m.id || null }); });
      send(Object.assign({ op: 'decide', reqId, timeoutMs }, question));
    });
  }

  /* ---------------- voices ---------------- */

  function spawn(spec) {
    if (!spec || !spec.id) return;
    agents.set(spec.id, { ready: false, speaking: false, since: 0, error: null, name: spec.name || '',
                          buildBrief: null });
    // Claudia is spawned with her own instructions; every seat is its own mind.
    send({ op: spec.id === CLAUDIA ? 'spawn' : 'seat', id: spec.id, name: spec.name, voice: spec.voice,
           prompt: spec.id === CLAUDIA ? spec.prompt : undefined, functions: spec.functions || [] });
  }
  // Each seat's briefing is built fresh for every turn it takes.
  const prompt = (id, build, secret) => { const a = agents.get(id); if (a) { a.buildBrief = build; a.secret = secret || null; } };
  /* Word for word, queued behind anything already being said. */
  const say = (id, text) => { const a = agents.get(id); if (a) a.speaking = true; send({ op: 'say', id, text }); };
  /* A turn: something the voice should answer, in its own words. */
  /* `muted`: the words without the voice — a reply written in the
     Traitors' chat. The bridge drops that turn's audio. */
  /* `o.facts`: the facts the text starts with. The seat's mind gets the
     newest facts every turn and keeps only the rest in its memory. */
  const ask = (id, text, o) => {
    const a = agents.get(id); if (a) a.speaking = true;
    send({ op: 'ask', id, text, muted: !!(o && o.muted), chat: !!(o && o.chat), facts: o && o.facts ? String(o.facts) : undefined,
           brief: a?.buildBrief?.(!!o?.chat, o?.reply) });
  };
  const tool = (id, callId, name, content) => send({ op: 'tool', id, callId, name, content: String(content) });
  const hush = (id, on) => { const a = agents.get(id); if (a && on) a.speaking = false; send({ op: 'hush', id, on: !!on }); };
  const close = (id) => { agents.delete(id); send({ op: 'close', id }); };
  const listen = (humans) => send({ op: 'listen', humans });
  /* A line just said aloud, and the people who heard it: helps their
     transcription make out the answer. */
  const context = (to, text) => { if (to.length && text) send({ op: 'context', to, text }); };
  function end() { send({ op: 'end' }); agents.clear(); }

  /* A fresh id for a new voice, in the shape the room's audio expects. */
  function newId() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
    const h = () => Math.floor(Math.random() * 16).toString(16);
    const s = (n) => Array.from({ length: n }, h).join('');
    return s(8) + '-' + s(4) + '-4' + s(3) + '-8' + s(3) + '-' + s(12);
  }

  return {
    CLAUDIA, on, configure, models, connectOpenRouter, decide, settings, saveChoice,
    spawn, prompt, say, ask, tool, hush, close, listen, context, end, newId,
    storedKey, remember,
    get info() { return info; },
    get catalog() { return catalog; },
    agent: (id) => agents.get(id) || null,
    speaking: (id) => !!(agents.get(id) && agents.get(id).speaking),
    anySpeaking: () => [...agents.values()].some(a => a.speaking),
    get status() { return status; },
    get error() { return error; },
    get ready() { return status === 'ready'; },
    get available() { return typeof Party !== 'undefined' && Party.connected && Party.isHost && !!Party.serverRoom; },
  };
})();

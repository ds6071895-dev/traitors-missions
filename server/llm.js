'use strict';
/* ------------------------------------------------------------------
   llm.js — OpenRouter, for the AI contestants' minds.

   Every AI seat thinks with its own text model call: its own system
   prompt, its own memory, its own secrets. This file is only the line
   to OpenRouter: which models to try, in what order, how hard to let
   each one think, and what to do when one is slow, full or out of
   free requests. It knows nothing about the game.

   The host picks a model in the lobby, free or paid. Every pick has
   fallbacks behind it, so one model that is down, slow or rate-limited
   costs a second, not a silent AI.

   Free models (an id ending ":free") share one allowance per OpenRouter
   account: 20 requests a minute, and 50 a day — 1,000 a day once the
   account has ever bought 10 credits. A whole game is a few hundred
   requests, so the lobby says so, and this file stops trying free
   models for the rest of the day the moment OpenRouter says the daily
   allowance is gone.
------------------------------------------------------------------ */

const OPENROUTER_URL = process.env.OPENROUTER_URL || 'https://openrouter.ai/api/v1';
const FREE_ROUTER_ID = 'openrouter/free';
const MODELS_TTL_MS = 60 * 60 * 1000;

/* What the lobby offers. Picked on 2026-12-21 from OpenRouter's own list
   (price, speed, the Artificial Analysis intelligence index where it has
   one, tool support). Anything OpenRouter no longer lists is hidden. */
/* Free models, as they behaved live on 2026-12-21 with thinking off: the
   Nemotrons answered in about a second (Super played best: right votes,
   reasons a person would give; Lightning is quickest, as the judge);
   OpenRouter's own free router sometimes handed a request to a model
   that took a minute; Gemma and GLM were often busy upstream (429);
   Nemotron 3 Ultra's provider was missing (404). Every pick falls back
   through the others. */
const CATALOG = {
  paid: [
    { id: 'anthropic/claude-haiku-5.5', label: 'Claude Haiku 5.5', note: 'Recommended — quick, sharp, stays in character' },
    { id: 'mistralai/mistral-5-flash', label: 'Mistral 5 Flash', note: 'Smartest per penny; thinks a moment first' },
    { id: 'openai/gpt-6-luna', label: 'GPT-6 Luna', note: 'Quick' },
    { id: 'deepseek/deepseek-v4.1-flash', label: 'DeepSeek V4.1 Flash', note: 'Cheap and quick' },
    { id: 'anthropic/claude-sonnet-5.5', label: 'Claude Sonnet 5.5', note: 'Cleverest, slower, about 20× the price' },
  ],
  free: [
    { id: 'nvidia/nemotron-3.5-super-vl:free', label: 'Nemotron 3.5 Super', note: 'Recommended free — the sharpest free player, about a second or two' },
    { id: 'nvidia/nemotron-3.5-lightning:free', label: 'Nemotron 3.5 Lightning', note: 'Fastest free, a simpler player' },
    { id: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free', label: 'Nemotron 3 Nano Omni', note: 'Quick' },
    { id: FREE_ROUTER_ID, label: 'OpenRouter\'s free router', note: 'Whatever free model is up — sometimes very slow' },
    { id: 'google/gemma-4-31b-it:free', label: 'Gemma 4 31B', note: 'Good, but often busy' },
    { id: 'z-ai/glm-5.3:free', label: 'GLM 5.3', note: 'Clever, but thinks first: slow, often busy' },
  ],
};
const DEFAULT_MODEL = CATALOG.paid[0].id;

const DEFAULT_FREE = CATALOG.free[0].id;
/* The quick judge of who answers: small, fast, no thinking. */
const DECIDERS = {
  paid: ['openai/gpt-6-luna', 'deepseek/deepseek-v4.1-flash', 'anthropic/claude-haiku-5.5'],
  free: ['nvidia/nemotron-3.5-lightning:free', 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free', 'nvidia/nemotron-3.5-super-vl:free', FREE_ROUTER_ID],
};
const FREE_ROUTER = FREE_ROUTER_ID;

const isFree = (id) => /:free$/.test(String(id || '')) || id === FREE_ROUTER;

/* ---------------- the model list ---------------- */

let modelsCache = null;           // { at, byId: Map }
async function liveModels(fetchImpl, base = OPENROUTER_URL) {
  if (modelsCache && Date.now() - modelsCache.at < MODELS_TTL_MS) return modelsCache.byId;
  try {
    const res = await fetchImpl(base + '/models', { headers: { Accept: 'application/json' } });
    if (!res || !res.ok) throw new Error('models ' + (res && res.status));
    const j = await res.json();
    const byId = new Map();
    for (const m of (j && j.data) || []) if (m && m.id) byId.set(m.id, m);
    if (byId.size) modelsCache = { at: Date.now(), byId };
    return byId;
  } catch (e) {
    return modelsCache ? modelsCache.byId : null;
  }
}
function resetModelsCache() { modelsCache = null; }

const perMillion = (v) => Math.round(Number(v || 0) * 1e6 * 100) / 100;
const usesTools = (m) => !m || (m.supported_parameters || []).includes('tools');

/* The lobby's picker: the catalog, priced from the live list, plus any
   other free model OpenRouter lists today that can use tools. */
async function catalog(fetchImpl, base) {
  const live = await liveModels(fetchImpl, base);
  const row = (c, free) => {
    const m = live && live.get(c.id);
    return { id: c.id, label: c.label, note: c.note || '', free,
             input: m ? perMillion(m.pricing && m.pricing.prompt) : null,
             output: m ? perMillion(m.pricing && m.pricing.completion) : null };
  };
  const keep = (c) => !live || c.id === FREE_ROUTER || (live.has(c.id) && usesTools(live.get(c.id)));
  const paid = CATALOG.paid.filter(keep).map(c => row(c, false));
  const free = CATALOG.free.filter(keep).map(c => row(c, true));
  /* Only the free models tried live: others on the list included one that
     answers only with tool calls and one that took twenty seconds. */
  return { paid, free, live: !!live, defaultModel: DEFAULT_MODEL, defaultFree: DEFAULT_FREE };
}

/* The order to try models in for one pick. A free pick falls back to the
   other free models, then OpenRouter's own free router, then — only if
   the host allowed it — a cheap paid one. A paid pick falls back to the
   other quick paid models, and last to the free ones. */
function chainFor(pick, { paidFallback = false } = {}) {
  const want = String(pick || DEFAULT_MODEL);
  const free = CATALOG.free.map(c => c.id);
  const paid = [DEFAULT_MODEL, 'openai/gpt-6-luna', 'deepseek/deepseek-v4.1-flash'];
  const chain = isFree(want)
    ? [want, ...free, ...(paidFallback ? paid : [])]
    : [want, ...paid, ...free];
  return [...new Set(chain)];
}
function deciderChain(pick, opts = {}) {
  return isFree(pick)
    ? [...DECIDERS.free, ...(opts.paidFallback ? DECIDERS.paid : [])]
    : [...DECIDERS.paid, ...DECIDERS.free];
}

/* How hard a model may think. A spoken reply must come quickly, so it
   thinks not at all where the model allows that, and as little as it
   allows where it does not. A vote may think a little. Models whose
   thinking cannot be set are sent nothing. */
const EFFORTS = ['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'];
function reasoningFor(info, want) {
  const r = info && info.reasoning;
  // Unknown (OpenRouter's free router, a model with no reasoning settings listed): ask for what we want.
  if (!r) return { effort: want, exclude: true };
  const list = r.supported_efforts;
  /* No efforts listed. A model that may stop thinking is told to (Nemotron
     Lightning thinks by default and spent its whole answer on it); one
     that must think is left to its default. */
  if (list === undefined || list === null || !list.length) {
    if (r.mandatory) return want === 'none' ? undefined : { effort: want, exclude: true };
    return { effort: want, exclude: true };
  }
  if (list.includes(want)) return { effort: want, exclude: true };
  const at = EFFORTS.indexOf(want);
  const up = list.filter(e => EFFORTS.indexOf(e) >= at).sort((a, b) => EFFORTS.indexOf(a) - EFFORTS.indexOf(b));
  return { effort: up[0] || list[list.length - 1], exclude: true };
}

/* ---------------- one call ---------------- */

class LLMError extends Error {
  constructor(message, kind, status) { super(message); this.kind = kind; this.status = status; }
}

function classify(status, body) {
  const err = (body && body.error) || {};
  const text = String(err.message || (typeof body === 'string' ? body : '') || '').slice(0, 300);
  const raw = JSON.stringify(err.metadata || '').slice(0, 600);
  if (status === 401) return new LLMError('OpenRouter did not accept that key.', 'auth', status);
  if (status === 402) return new LLMError('The OpenRouter account has no credit for paid models.', 'credit', status);
  if (status === 403 && /key limit|limit exceeded|openrouter_key_limit/i.test(text + raw)) {
    return new LLMError('This OpenRouter key\'s spending limit is used up, so paid models are refused — raise the key\'s limit on OpenRouter, or pick a free model.', 'credit', status);
  }
  if (status === 429) {
    if (/upstream/i.test(text + raw)) return new LLMError('That free model is busy right now.', 'busy', status);
    const daily = /per-?day|daily/i.test(text + raw);
    return new LLMError(daily ? 'The free models\' daily allowance is used up.' : 'OpenRouter is rate-limiting this account.',
                        daily ? 'daily' : 'rate', status);
  }
  if (status === 404 || (status >= 400 && /not found/i.test(raw))) return new LLMError(text || 'That model is not available.', 'missing', status);
  if (status === 403) return new LLMError(text || 'The model refused the request.', 'moderated', status);
  if (status === 404) return new LLMError(text || 'That model is not available.', 'missing', status);
  if (status === 408 || status >= 500) return new LLMError(text || 'The model is unavailable.', 'down', status);
  return new LLMError(text || ('OpenRouter error ' + status), 'bad', status);
}

/* What is known not to work for a while, so a turn does not waste its
   seconds on it again:
     - per key: the day's free allowance gone (until midnight UTC), the
       account's free per-minute limit hit, paid models refused (no
       credit, or the key's own spending limit);
     - per model: busy upstream (OpenRouter's "temporarily rate-limited
       upstream", shared by everybody on the free pool), or missing at its
       provider. */
const freeUse = new Map();         // key -> { spentDay, freeUntil, paidUntil }
const modelCool = new Map();       // model -> until
const utcDay = () => new Date().toISOString().slice(0, 10);
function freeState(key) {
  let f = freeUse.get(key);
  if (!f) { f = { spentDay: '', freeUntil: 0, paidUntil: 0 }; freeUse.set(key, f); }
  return f;
}
function blocked(key, model) {
  const f = freeState(key), t = Date.now();
  if ((modelCool.get(model) || 0) > t) return true;
  if (isFree(model)) return f.spentDay === utcDay() || f.freeUntil > t;
  return f.paidUntil > t;
}
function coolModel(model, ms) { modelCool.set(model, Date.now() + ms); }
// blocked for the key itself (the day's free allowance, the free per-minute limit, no credit) — not just resting
function keyBlocked(key, model) {
  const f = freeState(key), t = Date.now();
  if (isFree(model)) return f.spentDay === utcDay() || f.freeUntil > t;
  return f.paidUntil > t;
}

/* Ask for one reply. `models` in order; every model gets a share of the
   time left, and the last one gets all of it. Resolves with
   { text, toolCalls, message, model } or rejects with the last LLMError.

   Two things make it quick:
   - `hedgeMs`: a model that has not begun to answer by then is not
     waited on alone — the next model is asked as well, and whichever
     begins first is kept (the other is dropped). A free model that hangs
     for ten seconds now costs a second, not the turn.
   - `onDelta(textSoFar)`: the reply is streamed, and the words are handed
     over as they are written, so a voice can start on the first sentence
     while the rest is still coming. */
async function chat({ key, models, messages, tools, toolChoice, maxTokens = 900, temperature = 0.85,
                      effort = 'none', timeoutMs = 10000, signal, fetchImpl, base = OPENROUTER_URL,
                      onIssue = () => {}, referer, json = false, hedgeMs = 0, onDelta = null }) {
  if (!key) throw new LLMError('No OpenRouter key.', 'auth', 0);
  if (signal && signal.aborted) throw new LLMError('Cancelled.', 'abort', 0);
  const live = await liveModels(fetchImpl, base);
  const deadline = Date.now() + timeoutMs;
  const list = models.filter((m, i) => models.indexOf(m) === i);
  let qi = 0, last = null;

  /* The next model worth asking, or null. One resting after being busy
     is skipped while there are others — and tried after all, rather than
     nothing, when there are not. */
  const resting = [];
  const nextModel = () => {
    while (qi < list.length) {
      const model = list[qi++];
      const info = live && live.get(model);
      if (live && model !== FREE_ROUTER && !info) continue;           // gone from OpenRouter
      if (tools && tools.length && info && !usesTools(info)) continue;
      if (blocked(key, model)) {
        last = last || new LLMError(isFree(model) ? 'The free models are unavailable right now.' : 'Paid models are unavailable on this key.', 'rate', 429);
        if ((modelCool.get(model) || 0) > Date.now() && !keyBlocked(key, model)) resting.push({ model, info });
        continue;
      }
      return { model, info, lastOne: qi >= list.length && !resting.length };
    }
    const r = resting.shift();
    return r ? { model: r.model, info: r.info, lastOne: !resting.length } : null;
  };

  const bodyFor = (model, info) => {
    const body = { model, messages, max_tokens: maxTokens };
    const reasoning = reasoningFor(info, effort);
    if (reasoning) body.reasoning = reasoning;
    const thinking = reasoning && reasoning.effort !== 'none';
    if (!(thinking && /^anthropic\//.test(model))) body.temperature = temperature;
    if (tools && tools.length) {
      body.tools = tools.map(f => ({ type: 'function', function: f }));
      body.tool_choice = toolChoice || 'auto';
      // Claude cannot be made to call a tool while it thinks: it is asked, and the vote's cue says to
      if (thinking && /^anthropic\//.test(model) && typeof body.tool_choice === 'object') body.tool_choice = 'auto';
    }
    if (json && info && (info.supported_parameters || []).includes('response_format')) body.response_format = { type: 'json_object' };
    body.provider = { sort: 'latency', allow_fallbacks: true };
    if (onDelta) body.stream = true;
    return body;
  };

  const failed = (model, status, j) => {
    const e = classify(status, j);
    const f = freeState(key);
    if (e.kind === 'daily') { f.spentDay = utcDay(); onIssue(e); }
    else if (e.kind === 'rate' && isFree(model)) f.freeUntil = Date.now() + 20000;
    else if (e.kind === 'credit') { f.paidUntil = Date.now() + 5 * 60000; onIssue(e); }
    else if (e.kind === 'busy') coolModel(model, 45000);
    else if (e.kind === 'missing') coolModel(model, 10 * 60000);
    else if (e.kind === 'auth') onIssue(e);
    return e;
  };

  /* One request to one model. `begun()` is called on its first word (or
     its whole answer, unstreamed); `got` is what it has said so far. */
  function attempt(pick, ms, begun) {
    const { model, info } = pick;
    const ac = new AbortController();
    const a = { model, ac, got: { text: '', calls: [] }, started: false, timer: null };
    a.timer = setTimeout(() => ac.abort(), ms);
    a.promise = (async () => {
      const res = await fetchImpl(base + '/chat/completions', {
        method: 'POST', signal: ac.signal,
        headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json',
                   'X-Title': 'The Traitors (game)', ...(referer ? { 'HTTP-Referer': referer } : {}) },
        body: JSON.stringify(bodyFor(model, info)),
      });
      const type = String((res.headers && typeof res.headers.get === 'function' && res.headers.get('content-type')) || '');
      let j = null, message = null, servedBy = model;
      if (res.ok && onDelta && /event-stream/.test(type) && res.body && typeof res.body.getReader === 'function') {
        // Server-sent events: content and tool calls a piece at a time.
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = '', calls = [];
        const take = (data) => {
          if (data === '[DONE]') return;
          let c = null;
          try { c = JSON.parse(data); } catch (e) { return; }
          if (c.error && !c.choices) throw failed(model, 502, c);
          if (c.model) servedBy = c.model;
          const ch = c.choices && c.choices[0];
          if (!ch) return;
          if (ch.error) throw classify(502, { error: ch.error });
          const d = ch.delta || {};
          let grew = false;
          if (typeof d.content === 'string' && d.content) { a.got.text += d.content; grew = true; }
          for (const tc of d.tool_calls || []) {
            const n = Number.isInteger(tc.index) ? tc.index : calls.length;
            const slot = calls[n] = calls[n] || { id: '', name: '', arguments: '' };
            if (tc.id) slot.id = tc.id;
            if (tc.function && tc.function.name) slot.name += tc.function.name;
            if (tc.function && typeof tc.function.arguments === 'string') slot.arguments += tc.function.arguments;
            grew = true;
          }
          a.got.calls = calls;
          if (grew) {
            if (!a.started) { a.started = true; begun(a); }
            if (a.won && a.got.text) onDelta(a.got.text);
          }
        };
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          let nl;
          while ((nl = buf.indexOf('\n')) >= 0) {
            const line = buf.slice(0, nl).trim();
            buf = buf.slice(nl + 1);
            if (line.startsWith('data:')) take(line.slice(5).trim());
          }
        }
        if (buf.trim().startsWith('data:')) take(buf.trim().slice(5).trim());
        message = { content: a.got.text, tool_calls: calls.filter(Boolean).map(c => ({ id: c.id, function: { name: c.name, arguments: c.arguments } })) };
      } else {
        try { j = await res.json(); } catch (e) { j = null; }
        if (!res.ok || (j && j.error && !j.choices)) throw failed(model, res.status === 200 ? 502 : res.status, j);
        const choice = j && j.choices && j.choices[0];
        if (choice && choice.error) throw classify(502, { error: choice.error });
        message = (choice && choice.message) || {};
        if (j && j.model) servedBy = j.model;
      }
      const text = typeof message.content === 'string' ? message.content
        : Array.isArray(message.content) ? message.content.map(p => (p && p.text) || '').join('') : '';
      const toolCalls = (message.tool_calls || []).slice(0, 4).map((c, n) => ({
        id: String((c && c.id) || ('call_' + Date.now().toString(36) + n)).slice(0, 80),
        name: String((c && c.function && c.function.name) || '').slice(0, 64),
        arguments: String((c && c.function && c.function.arguments) || '{}').slice(0, 2000) || '{}',
      })).filter(c => c.name);
      if (!text.trim() && !toolCalls.length) throw new LLMError('The model said nothing.', 'empty', 200);
      if (!a.started) { a.started = true; begun(a); }
      return { text, toolCalls, model: servedBy,
               message: { role: 'assistant', content: text || null,
                          ...(toolCalls.length ? { tool_calls: toolCalls.map(c => ({ id: c.id, type: 'function', function: { name: c.name, arguments: c.arguments } })) } : {}) } };
    })();
    return a;
  }

  return new Promise((resolve, reject) => {
    const running = new Set();
    let winner = null, over = false, hedge = null;
    const end = (err, val) => {
      if (over) return;
      over = true;
      clearTimeout(hedge);
      clearTimeout(stopAll);
      for (const a of running) { clearTimeout(a.timer); if (a !== winner || err) a.ac.abort(); }
      if (signal) signal.removeEventListener('abort', cancelled);
      if (err) reject(err); else resolve(val);
    };
    const cancelled = () => end(new LLMError('Cancelled.', 'abort', 0));
    if (signal) signal.addEventListener('abort', cancelled, { once: true });
    // the whole call's deadline: whoever is still going is stopped
    const stopAll = setTimeout(() => { for (const a of running) a.ac.abort(); }, Math.max(0, deadline - Date.now()));

    const begun = (a) => {
      if (winner || over) return;
      winner = a;
      a.won = true;
      clearTimeout(hedge);
      clearTimeout(a.timer);                    // it has begun: only the deadline can stop it now
      for (const o of running) if (o !== a) o.ac.abort();
      if (onDelta && a.got.text) onDelta(a.got.text);
    };
    const armHedge = () => {
      clearTimeout(hedge);
      if (hedgeMs > 0) hedge = setTimeout(() => { if (!over && !winner && running.size < 2) launch(); }, hedgeMs);
    };
    function launch() {
      if (over) return false;
      const left = deadline - Date.now();
      if (left < 700) return false;
      const pick = nextModel();
      if (!pick) return false;
      const share = pick.lastOne ? left : Math.max(2500, Math.round(left * 0.6));
      const a = attempt(pick, Math.min(left, share), begun);
      running.add(a);
      a.promise.then((val) => {
        running.delete(a);
        clearTimeout(a.timer);
        if (over) return;
        if (!winner) { winner = a; a.won = true; }
        if (winner === a) end(null, val);
      }, (err) => {
        running.delete(a);
        clearTimeout(a.timer);
        if (over) return;
        if (err instanceof LLMError && err.kind === 'auth') return end(err);
        const e = err instanceof LLMError ? err
          : new LLMError(a.ac.signal.aborted ? 'The model was too slow.' : String(err && err.message || err), a.ac.signal.aborted ? 'slow' : 'down', 0);
        // an abort we caused because another model won says nothing about this one
        if (!(winner && winner !== a)) last = (last && e.kind === 'slow' && last.kind !== 'slow') ? last : e;
        if (winner === a) {
          // it had begun and then broke off: what it said stands
          if (a.got.text.trim()) return end(null, { text: a.got.text, toolCalls: [], model: a.model, message: { role: 'assistant', content: a.got.text } });
          winner = null;
        }
        if (winner) return;
        if (!running.size) { if (!launch()) end(last || new LLMError('No model answered in time.', 'slow', 0)); }
        else armHedge();
      });
      armHedge();
      return true;
    }
    if (!launch()) end(last || new LLMError('No model answered in time.', 'slow', 0));
  });
}

/* What OpenRouter says about a key: whether it works, and whether the
   account has ever bought credit (which decides 50 or 1,000 free a day). */
async function checkKey(key, fetchImpl, base = OPENROUTER_URL) {
  const res = await fetchImpl(base + '/key', { headers: { Authorization: 'Bearer ' + key } });
  if (res.status === 401 || res.status === 403) return { ok: false, error: 'OpenRouter did not accept that key.' };
  if (!res.ok) return { ok: true, warning: 'Could not check the OpenRouter key (' + res.status + ').' };
  let d = {};
  try { d = ((await res.json()) || {}).data || {}; } catch (e) { d = {}; }
  const fr = d.free_model_daily_requests || null;
  return { ok: true, freeTier: d.is_free_tier === true, freeDaily: fr && Number.isFinite(fr.limit) ? fr.limit : null,
           freeLeft: fr && Number.isFinite(fr.remaining) ? fr.remaining : null,
           limitLeft: Number.isFinite(d.limit_remaining) ? d.limit_remaining : null };
}

module.exports = { chat, checkKey, catalog, chainFor, deciderChain, reasoningFor, isFree, liveModels,
                   resetModelsCache, LLMError, CATALOG, DEFAULT_MODEL, DEFAULT_FREE, OPENROUTER_URL, freeUse, modelCool };

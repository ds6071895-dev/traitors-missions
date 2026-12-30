/* ------------------------------------------------------------------
   ai-players.js — filling the empty chairs.

   The host's lobby panel for AI contestants and AI Claudia. Two things
   go in once (each optionally remembered on this machine only): an
   AssemblyAI key, for the ears and the voices, and an OpenRouter
   connection — signed in, or a pasted key — for the minds, with the
   model they think with, free or paid. (A Deepgram key still works for
   the ears and voices, for a host who has one.) The host picks how many
   AI players join the people already in the room; each one is given a
   name, a look and a voice of its own and woken straight away.

   Every AI is its own mind with its own memory. Live Claudia is one more.
------------------------------------------------------------------ */
const AIPlayers = (() => {

  const MAX_TOTAL = 12;
  const EARS_PER_MIN = 0.60 / 60;    // AssemblyAI realtime (agent) speech-to-text, per person: 0.45, + 0.10 Voice Focus, + 0.05 prompting
  const TTS_PER_CHAR = 15 / 1e6;     // AssemblyAI text-to-speech
  const NIGHT_MINUTES = 45;
  const CALLS_PER_NIGHT = 320;       // AI turns plus "who answers?" judgements, a busy night
  const TOKENS_IN = 6500, TOKENS_OUT = 120;
  /* Offered before OpenRouter's live list arrives (server/llm.js has the same). */
  const FALLBACK_MODELS = {
    paid: [{ id: 'anthropic/claude-haiku-5.5', label: 'Claude Haiku 5.5', note: 'Recommended — quick, sharp, stays in character', input: 0.1, output: 0.5 },
           { id: 'mistralai/mistral-5-flash', label: 'Mistral 5 Flash', note: 'Smartest per penny; thinks a moment first', input: 0.08, output: 0.24 },
           { id: 'openai/gpt-6-luna', label: 'GPT-6 Luna', note: 'Quick', input: 0.1, output: 0.5 }],
    free: [{ id: 'nvidia/nemotron-3.5-super-vl:free', label: 'Nemotron 3.5 Super', note: 'Recommended free — the sharpest free player, about a second or two', input: 0, output: 0 },
           { id: 'nvidia/nemotron-3.5-lightning:free', label: 'Nemotron 3.5 Lightning', note: 'Fastest free, a simpler player', input: 0, output: 0 }],
  };
  const DEFAULT_MODEL = 'anthropic/claude-haiku-5.5';

  const FIRST = ['Morag', 'Ainsley', 'Struan', 'Isla', 'Fergus', 'Catriona', 'Hamish',
                 'Elspeth', 'Callum', 'Mhairi', 'Douglas', 'Kirsty', 'Lachlan', 'Fiona'];
  /* Voices, by build: a figure that looks like one voice should sound
     like it. Claudia gets the British one nobody else may have. */
  const VOICES_F = ['aura-2-thalia-en', 'aura-2-andromeda-en', 'aura-2-helena-en', 'aura-2-luna-en',
                    'aura-2-theia-en', 'aura-2-athena-en', 'aura-2-callista-en'];
  const VOICES_M = ['aura-2-draco-en', 'aura-2-apollo-en', 'aura-2-orion-en', 'aura-2-hyperion-en',
                    'aura-2-arcas-en', 'aura-2-zeus-en', 'aura-2-atlas-en'];
  const FEMININE = new Set(['Morag', 'Isla', 'Catriona', 'Elspeth', 'Mhairi', 'Kirsty', 'Fiona', 'Ainsley']);
  /* AssemblyAI has five of the one kind of voice left once Claudia has
     hers, and ten of the other: with no more than five of these names at
     the table, eleven AIs are eleven different voices. */
  const FEMININE_MOST = 5;
  const CLAUDIA_VOICE = 'aura-2-pandora-en';

  let want = 0;                      // how many the host asked for
  let claudia = false;
  const seats = [];                  // [{ id, name, look, voice, ready, status }]
  let claudiaReady = false;
  let painted = null;
  let wired = false;

  /* ---------------- who they are ---------------- */

  function makeSeat(i) {
    const used = new Set(seats.map(s => s.name));
    const r = U.makeRng(((Date.now() ^ (i * 7919)) >>> 0) || 7);
    const full = seats.filter(s => FEMININE.has(s.name)).length >= FEMININE_MOST;
    const pool = FIRST.filter(n => !used.has(n) && !(full && FEMININE.has(n)));
    const name = pool[r.int(0, pool.length - 1)] || ('Guest ' + (i + 1));
    const L = Look.LISTS;
    // a coat nobody else among them is wearing, while there is one
    const worn = new Set(seats.map(s => s.look.coat));
    const coats = L.COAT.map((_, c) => c).filter(c => !worn.has(c));
    const look = Look.normalise({
      build: r.int(0, L.BUILD.length - 1), skin: r.int(0, L.SKIN.length - 1),
      hair: r.int(0, L.HAIR.length - 1), hairColour: r.int(0, L.HAIR_COLOUR.length - 1),
      coat: coats.length ? coats[r.int(0, coats.length - 1)] : r.int(0, L.COAT.length - 1), accent: r.int(0, L.ACCENT.length - 1),
      hat: r.int(0, L.HAT.length - 1), scarf: r.int(0, L.SCARF.length - 1),
    });
    const usedVoices = new Set(seats.map(s => s.voice));
    const list = FEMININE.has(name) ? VOICES_F : VOICES_M;
    const voice = list.find(v => !usedVoices.has(v)) || list[i % list.length];
    return { id: AI.newId(), name, look, voice, ready: false, status: 'waking' };
  }

  function sync(humans) {
    const room = Math.max(0, MAX_TOTAL - humans);
    const count = Math.min(want, room);
    while (seats.length > count) { const s = seats.pop(); AI.close(s.id); }
    if (!AI.ready) return;
    while (seats.length < count) {
      const s = makeSeat(seats.length);
      seats.push(s);
      AI.spawn({ id: s.id, name: s.name, voice: s.voice,
                 functions: typeof AIDirector !== 'undefined' ? AIDirector.BOT_FUNCTIONS : [] });
    }
    if (claudia && !AI.agent(AI.CLAUDIA)) {
      claudiaReady = false;
      AI.spawn({ id: AI.CLAUDIA, name: 'Claudia', voice: CLAUDIA_VOICE,
                 prompt: 'You are Claudia, the host of The Traitors. Wait.',
                 functions: typeof AIDirector !== 'undefined' ? AIDirector.CLAUDIA_FUNCTIONS : [] });
    }
    if (!claudia && AI.agent(AI.CLAUDIA)) { AI.close(AI.CLAUDIA); claudiaReady = false; }
  }

  function wire() {
    if (wired) return;
    wired = true;
    AI.on('any', (m) => {
      const s = seats.find(x => x.id === m.id);
      if (m.op === 'ready') { if (s) { s.ready = true; s.status = 'ready'; } if (m.id === AI.CLAUDIA) claudiaReady = true; }
      if (m.op === 'error' && s) s.status = 'error: ' + String(m.message || '').slice(0, 40);
      if (m.op === 'status' && m.ok) { sync(Party.roster().length); if (!AI.catalog) AI.models(); }
      if (typeof Lobby !== 'undefined' && Lobby.paint) Lobby.paint();
    });
  }

  /* ---------------- the panel ---------------- */

  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isFree = (id) => /:free$/.test(String(id || '')) || id === 'openrouter/free';
  const pickedModel = () => AI.settings().model || DEFAULT_MODEL;
  function modelList() {
    const c = AI.catalog && (AI.catalog.paid.length || AI.catalog.free.length) ? AI.catalog : FALLBACK_MODELS;
    return { paid: c.paid || [], free: c.free || [] };
  }
  const price = (m) => (m.input == null ? '' : ' · $' + m.input + '/$' + m.output + ' per M tokens');

  function paintPanel(root, humans) {
    if (!root) return;
    wire();
    if (!AI.available) {
      root.innerHTML = '<div class="ai-note">AI players need the game to be opened from its server.</div>';
      painted = null;
      return;
    }
    if (painted !== root || !root.querySelector('#ai-key')) build(root);
    sync(humans);
    const room = Math.max(0, MAX_TOTAL - humans);
    const el = (id) => root.querySelector('#' + id);
    el('ai-count').textContent = String(Math.min(want, room));
    el('ai-less').disabled = want <= 0;
    el('ai-more').disabled = want >= room || !AI.ready;
    el('ai-claudia').checked = claudia;
    el('ai-claudia').disabled = !AI.ready;
    const st = AI.status, info = AI.info || {};
    const via = info.speech === 'deepgram' ? 'Deepgram voices' : info.speech === 'assemblyai' ? 'AssemblyAI voices' : '';
    el('ai-status').textContent = st === 'ready' ? '● Connected · ' + via + (AI.error ? ' · ' + AI.error : '')
      : st === 'checking' ? '● Checking…'
      : st === 'error' ? '● ' + (AI.error || 'That key did not work.')
      : '● Not connected';
    el('ai-status').className = 'ai-status ' + st;
    el('ai-body').classList.toggle('off', !AI.ready);
    el('ai-check').textContent = st === 'ready' ? 'Update' : 'Connect';
    el('ai-or-state').textContent = info.brain ? 'Connected' : (el('ai-or-key').value ? 'Key pasted' : '');
    paintModels(root);
    // the twelve chairs: the people here, the AI seats, and what is left
    const ai = Math.min(want, room);
    el('ai-chairs').innerHTML = Array.from({ length: MAX_TOTAL }, (_, i) =>
      '<i class="' + (i < humans ? 'h' : i < humans + ai ? 'a' : '') + '"></i>').join('');
    // what a night costs
    const model = pickedModel();
    const m = [...modelList().paid, ...modelList().free].find(x => x.id === model);
    const minds = isFree(model) ? 0 : ai ? CALLS_PER_NIGHT * ((TOKENS_IN * ((m && m.input) || 0.1)) + (TOKENS_OUT * ((m && m.output) || 0.5))) / 1e6 : 0;
    const talk = (ai || claudia) ? (humans * NIGHT_MINUTES * EARS_PER_MIN + (ai * 4500 + (claudia ? 15000 : 0)) * TTS_PER_CHAR) : 0;
    el('ai-cost').textContent = ai || claudia
      ? 'A ' + NIGHT_MINUTES + '-minute night: about $' + talk.toFixed(2) + ' of AssemblyAI credit'
        + (isFree(model) ? ' and free OpenRouter requests (see the limits above).' : ' and $' + minds.toFixed(2) + ' of OpenRouter credit.')
      : '';
  }

  function paintModels(root) {
    const el = (id) => root.querySelector('#' + id);
    const sel = el('ai-model');
    const list = modelList();
    const sig = JSON.stringify([list.paid.map(m => m.id), list.free.map(m => m.id)]);
    const model = pickedModel();
    if (sel.dataset.sig !== sig) {
      sel.dataset.sig = sig;
      const opt = (m) => '<option value="' + esc(m.id) + '">' + esc(m.label) + (m.note ? ' — ' + esc(m.note) : '') + (m.free ? '' : esc(price(m))) + '</option>';
      sel.innerHTML = '<optgroup label="Paid (uses OpenRouter credit)">' + list.paid.map(opt).join('') + '</optgroup>'
        + '<optgroup label="Free (strict daily limits)">' + list.free.map(m => opt(Object.assign({ free: true }, m))).join('') + '</optgroup>';
    }
    if (![...sel.options].some(o => o.value === model)) {
      const o = document.createElement('option'); o.value = model; o.textContent = model; sel.appendChild(o);
    }
    if (sel.value !== model) sel.value = model;
    const free = isFree(model);
    const info = AI.info || {};
    el('ai-fallback-row').style.display = free ? '' : 'none';
    el('ai-fallback').checked = AI.settings().paidFallback;
    const left = info.freeLeft != null && info.freeDaily != null ? ' Your account has ' + info.freeLeft + ' of ' + info.freeDaily + ' free requests left today.'
      : info.freeTier === true ? ' Your account has never bought credit, so it gets 50 a day.' : '';
    el('ai-free-note').style.display = free ? '' : 'none';
    el('ai-free-note').textContent = 'Free models on OpenRouter: 20 requests a minute and 50 a day per account — '
      + '1,000 a day once the account has ever bought $10 of credit. One game uses roughly 200–400 requests, so 50 a day '
      + 'runs out in the first round table. Free models can also be slow or busy at peak times, and are switched for the next '
      + 'free one when they are.' + left;
  }

  function build(root) {
    painted = root;
    root.innerHTML =
        '<div class="ai-card">'
      + '<div class="ai-head"><span class="ai-spark">✦</span><div><b>AI players</b>'
      + '<small>Every AI is its own mind, with its own memory · AssemblyAI ears and voices</small></div></div>'
      + '<div class="ai-label">Voices &amp; ears</div>'
      + '<div class="ai-key"><span class="ai-key-ico">🔑</span><input id="ai-key" type="password" autocomplete="off" spellcheck="false" '
      + 'placeholder="AssemblyAI API key ($50 free credit, no card)" data-nav></div>'
      + '<div class="ai-label">Minds</div>'
      + '<div class="ai-key"><button class="btn ai-connect ai-or" id="ai-or" data-nav>Sign in to OpenRouter</button>'
      + '<input id="ai-or-key" type="password" autocomplete="off" spellcheck="false" placeholder="…or paste an OpenRouter key" data-nav>'
      + '<span class="ai-or-state" id="ai-or-state"></span></div>'
      + '<label class="ai-model"><span>Model</span><select id="ai-model" data-nav></select></label>'
      + '<div class="ai-note ai-free" id="ai-free-note"></div>'
      + '<label class="ai-switch" id="ai-fallback-row"><input type="checkbox" id="ai-fallback" data-nav><i></i>'
      + 'If the free models run out, use a cheap paid one (needs OpenRouter credit)</label>'
      + '<details class="ai-more"><summary data-nav>Have a Deepgram key instead?</summary>'
      + '<div class="ai-key"><span class="ai-key-ico">🔑</span><input id="ai-dg-key" type="password" autocomplete="off" spellcheck="false" '
      + 'placeholder="Deepgram API key (used only without AssemblyAI)" data-nav></div></details>'
      + '<div class="ai-meta"><span class="ai-status" id="ai-status"></span>'
      + '<label class="ai-switch"><input type="checkbox" id="ai-remember" data-nav><i></i>Remember</label>'
      + '<button class="btn primary ai-connect" id="ai-check" data-nav>Connect</button></div>'
      + '<div class="ai-body" id="ai-body">'
      + '<div class="ai-seats-row"><div><b>AI contestants</b><small>Fill the empty chairs</small></div>'
      + '<div class="ai-stepper"><button class="ai-round" id="ai-less" data-nav>−</button><b id="ai-count">0</b>'
      + '<button class="ai-round" id="ai-more" data-nav>+</button></div></div>'
      + '<div class="ai-chairs" id="ai-chairs"></div>'
      + '<label class="ai-switch big"><input type="checkbox" id="ai-claudia" data-nav><i></i>'
      + '<span><b>AI Claudia</b><small>A live host in her own voice, who reads the room</small></span></label>'
      + '</div>'
      + '<div class="ai-cost" id="ai-cost"></div>'
      + '</div>';
    const el = (id) => root.querySelector('#' + id);
    const saved = AI.settings();
    if (saved.assemblyai) el('ai-key').value = saved.assemblyai;
    if (saved.openrouter) el('ai-or-key').value = saved.openrouter;
    if (saved.deepgram) el('ai-dg-key').value = saved.deepgram;
    el('ai-remember').checked = !!(saved.assemblyai || saved.openrouter || saved.deepgram);
    const keys = () => ({ assemblyai: el('ai-key').value.trim(), openrouter: el('ai-or-key').value.trim(),
                          deepgram: el('ai-dg-key').value.trim(), model: pickedModel(), paidFallback: AI.settings().paidFallback });
    const keep = () => {
      const k = keys(), on = el('ai-remember').checked;
      AI.remember(k.assemblyai, on, 'assemblyai'); AI.remember(k.openrouter, on, 'openrouter'); AI.remember(k.deepgram, on, 'deepgram');
    };
    const connect = () => { keep(); AI.configure(keys()); repaint(); };
    el('ai-check').onclick = connect;
    el('ai-remember').onchange = keep;
    el('ai-or').onclick = async () => {
      el('ai-or').disabled = true;
      el('ai-or-state').textContent = 'Waiting for OpenRouter…';
      try {
        const key = await AI.connectOpenRouter();
        if (key) {
          el('ai-or-key').value = key;
          // the sign-in page keeps the key; Remember decides whether it stays
          if (!el('ai-remember').checked) AI.remember('', false, 'openrouter');
          connect();
        }
      } finally { el('ai-or').disabled = false; repaint(); }
    };
    el('ai-model').onchange = () => {
      AI.saveChoice(el('ai-model').value);
      if (AI.status === 'ready' || AI.status === 'error') AI.configure(keys());
      repaint();
    };
    el('ai-fallback').onchange = () => {
      AI.saveChoice(undefined, el('ai-fallback').checked);
      if (AI.status === 'ready') AI.configure(keys());
      repaint();
    };
    el('ai-less').onclick = () => { want = Math.max(0, want - 1); repaint(); };
    el('ai-more').onclick = () => { want = Math.min(MAX_TOTAL - 1, want + 1); repaint(); };
    el('ai-claudia').onchange = () => { claudia = el('ai-claudia').checked; repaint(); };
    AI.models();
    // stored keys are used without asking again
    const k = keys();
    if ((k.assemblyai || k.openrouter || k.deepgram) && AI.status === 'off') AI.configure(k);
  }

  function repaint() { if (typeof Lobby !== 'undefined' && Lobby.paint) Lobby.paint(); }

  /* The chairs, as the lobby and the start button see them. */
  function seatList(humans) {
    const room = Math.max(0, MAX_TOTAL - humans);
    return seats.slice(0, Math.min(want, room));
  }

  /* Leaving the room ends every voice it opened. */
  function reset() {
    seats.splice(0).forEach(s => AI.close(s.id));
    if (AI.agent(AI.CLAUDIA)) AI.close(AI.CLAUDIA);
    want = 0; claudia = false; claudiaReady = false;
  }

  return {
    paintPanel, seats: seatList, reset,
    get claudia() { return claudia && claudiaReady; },
    get wantsClaudia() { return claudia; },
    CLAUDIA_VOICE,
  };
})();

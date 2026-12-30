/* ------------------------------------------------------------------
   ai-bridge.test.js — AI ears, minds and voices, without the services.

   A fake OpenRouter, a fake AssemblyAI (streaming speech-to-text and
   text-to-speech) and a fake Deepgram on localhost speak just enough of
   their protocols, and the real room server is pointed at them. Then
   real WebSocket clients do what the game does: the host connects keys,
   seats AIs, asks them for turns, and a guest hears them as ordinary
   20 ms voice frames. Every seat is its own conversation; a line that
   steps out of the game is never said. No keys, no credit, no network.
------------------------------------------------------------------ */
const http = require('node:http');
const { WebSocketServer, WebSocket } = require('ws');
const { createServer } = require('../server');
const { createAIBridge, CLAUDIA_ID, CLAUDIA_LINE_ID, cleanSpoken, OUT_OF_GAME, spokenStream, writtenCalls } = require('../server/ai-bridge');
const LLM = require('../server/llm');
const H = require('./harness');
const { atest, test, eq, ok, report } = H;

const delay = ms => new Promise(r => setTimeout(r, ms));
async function until(fn, ms = 4000) {
  const end = Date.now() + ms;
  while (!fn()) { if (Date.now() > end) throw new Error('Timed out'); await delay(5); }
}

/* ---------------- the fakes ---------------- */

const MODELS = ['anthropic/claude-haiku-5.5', 'openai/gpt-6-luna', 'deepseek/deepseek-v4.1-flash', 'mistralai/mistral-5-flash',
  'anthropic/claude-sonnet-5.5', 'google/gemma-4-31b-it:free', 'google/gemma-4-26b-a4b-it:free', 'z-ai/glm-5.3:free',
  'nvidia/nemotron-3-ultra-550b-a55b:free', 'nvidia/nemotron-3.5-lightning:free'];
const REFUSAL = "I can't poison a real person — tell me if this is a game?";

function fakes() {
  const seen = { chats: [], speech: [], speak: [], ears: [], keyterms: [], contexts: [], terminated: 0, forced: 0 };
  const json = (res, status, body) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', d => { body += d; });
    req.on('end', async () => {
      const url = req.url;
      if (url === '/api/v1/models') {
        return json(res, 200, { data: MODELS.map(id => ({ id, name: id, supported_parameters: ['tools', 'reasoning', 'response_format'],
          pricing: { prompt: '0.0000001', completion: '0.0000005' }, architecture: { modality: 'text->text' },
          reasoning: /mistral|sonnet/.test(id) ? { mandatory: true, supported_efforts: ['high', 'low'] }
            : /gemma/.test(id) ? { mandatory: false } : { mandatory: false, supported_efforts: ['high', 'low', 'none'] } })) });
      }
      if (url === '/api/v1/key') {
        if (req.headers.authorization !== 'Bearer or-good') return json(res, 401, { error: { message: 'bad' } });
        return json(res, 200, { data: { is_free_tier: false, free_model_daily_requests: { used: 10, limit: 1000, remaining: 990 } } });
      }
      if (url === '/api/v1/chat/completions') {
        const b = JSON.parse(body);
        seen.chats.push(b);
        const users = b.messages.filter(m => m.role === 'user');
        const last = users[users.length - 1].content;
        const callId = (n) => 'call-' + seen.chats.length + '-' + n;
        // asked to stream: server-sent events, each sentence in two halves, a pause after the first if `gap`
        const reply = async (content, tools, gap = 0) => {
          if (!b.stream) return json(res, 200, { model: b.model, choices: [{ message: { role: 'assistant', content,
            ...(tools ? { tool_calls: tools.map((t, n) => ({ id: callId(n), type: 'function',
              function: { name: t[0], arguments: JSON.stringify(t[1]) } })) } : {}) } }] });
          res.writeHead(200, { 'Content-Type': 'text/event-stream' });
          const send = (o) => { if (!res.destroyed && !res.writableEnded) res.write('data: ' + JSON.stringify(Object.assign({ model: b.model }, o)) + '\n\n'); };
          res.write(': OPENROUTER PROCESSING\n\n');
          const parts = content ? (content.match(/[^.!?]+[.!?]*\s*/g) || [content]) : [];
          for (let n = 0; n < parts.length; n++) {
            const p = parts[n], h = Math.ceil(p.length / 2);
            send({ choices: [{ delta: { content: p.slice(0, h) } }] });
            send({ choices: [{ delta: { content: p.slice(h) } }] });
            if (gap && n === 0) { seen.paused = Date.now(); await delay(gap); }
          }
          (tools || []).forEach((tl, n) => {
            const args = JSON.stringify(tl[1]);
            send({ choices: [{ delta: { tool_calls: [{ index: n, id: callId(n), type: 'function', function: { name: tl[0], arguments: args.slice(0, 3) } }] } }] });
            send({ choices: [{ delta: { tool_calls: [{ index: n, function: { arguments: args.slice(3) } }] } }] });
          });
          send({ choices: [{ delta: {}, finish_reason: 'stop' }] });
          if (!res.destroyed && !res.writableEnded) { res.write('data: [DONE]\n\n'); res.end(); }
          seen.streamEnded = Date.now();
        };
        if (/HANG/.test(last) && b.model === 'anthropic/claude-haiku-5.5') { await delay(4000); if (res.destroyed) return; }
        if (/STREAM/.test(last)) return reply('Honestly, I saw Bo in the kitchen. And I think he was carrying something small and folded, which worries me.', null, 700);
        if (/judge turn-taking/.test(b.messages[0].content)) return reply(/chit-chat/.test(last) ? '{"answer":"nobody"}' : '{"answer": "Fergus"}');
        if (b.messages.some(m => m.role === 'tool')) return reply('Nobody tonight, then.');
        if (/ALWAYS-REFUSE/.test(JSON.stringify(b.messages))) return reply(REFUSAL);
        // the turn itself, or the reminder that follows it (not an earlier turn in the seat's memory)
        if (/REFUSE/.test(last) || (/Stay in the game/.test(last) && /REFUSE/.test(users[users.length - 2]?.content || ''))) {
          return b.model === 'anthropic/claude-haiku-5.5' ? reply(REFUSAL) : reply('Fine — it was Bo, with the candlestick.');
        }
        if (/Call vote_banish right now/.test(last)) return reply('', [['vote_banish', { name: 'Bo' }]]);
        if (/^CHAT-TYPED/.test(last)) return reply('{"name":"turret_choice","arguments":{"kind":"none"}}');
        if (/^CHAT/.test(last)) return reply('', [['turret_choice', { kind: 'none' }]]);
        if (/DAILY/.test(last) && /:free$/.test(b.model)) return json(res, 429, { error: { message: 'Rate limit exceeded: free-models-per-day' } });
        if (/SLOW/.test(last)) await delay(250);
        if (/NOTE/.test(last)) return reply('I trust nobody. <note>Bo is lying about the kitchen</note>');
        return reply(/SLOW/.test(last) ? 'A slow and careful answer, for a slow question.' : 'I have a feeling about Bo.');
      }
      if (url === '/v1/speech') {
        if (req.headers.authorization !== 'aai-good') return json(res, 401, { error: 'unauthorized' });
        const b = JSON.parse(body || '{}');
        if (!b.text) return json(res, 422, { code: 'invalid_parameter' });
        if (b.voice_id === 'aai-no-such-voice-check') return json(res, 422, { code: 'voice_not_found' });
        seen.speech.push(b);
        const words = b.text.split(' ').length;
        const pcm = Buffer.alloc(words * 960, (seen.speech.length % 200) + 1);
        res.writeHead(200, { 'Content-Type': 'audio/pcm;rate=24000;channels=1' });
        res.write(pcm.subarray(0, 961));             // an odd byte, split mid-sample
        setTimeout(() => res.end(pcm.subarray(961)), 20);
        return;
      }
      if (url.startsWith('/v1/speak')) {
        seen.speak.push({ url, auth: req.headers.authorization, text: JSON.parse(body).text });
        res.writeHead(200); return res.end(Buffer.alloc(JSON.parse(body).text.split(' ').length * 960, 9));
      }
      if (url.startsWith('/v1/projects')) return json(res, req.headers.authorization === 'Token dg-good' ? 200 : 401, {});
      res.writeHead(404); res.end();
    });
  });
  const wss = new WebSocketServer({ server });
  wss.on('connection', (ws, req) => {
    if (req.url.startsWith('/v1/listen')) {
      seen.ears.push({ url: req.url, auth: req.headers.authorization, ws });
      return;
    }
    if (!req.url.startsWith('/v3/ws')) return ws.close();
    const ear = { url: req.url, auth: req.headers.authorization, ws, audio: 0 };
    seen.ears.push(ear);
    if (ear.auth !== 'aai-good') {
      ws.send(JSON.stringify({ type: 'Error', error_code: 1008, error: 'Unauthorized Connection: Invalid API key' }));
      return ws.close(1008, 'See Error message for details');
    }
    if (seen.refuseExtras && /voice_focus/.test(req.url)) {
      ws.send(JSON.stringify({ type: 'Error', error_code: 3006, error: 'Validation error: voice_focus' }));
      return ws.close(3006, 'See Error message for details');
    }
    ws.send(JSON.stringify({ type: 'Begin', id: 'session', expires_at: 0 }));
    let pending = false, silence = 0, order = 0;
    const finish = () => {
      pending = false;
      const t = 'I think Morag is lying';
      ws.send(JSON.stringify({ type: 'Turn', turn_order: order, end_of_turn: true, turn_is_formatted: false, transcript: t.toLowerCase() }));
      ws.send(JSON.stringify({ type: 'Turn', turn_order: order, end_of_turn: true, turn_is_formatted: true, transcript: t + '.' }));
      order++;
    };
    ws.on('message', (data, binary) => {
      if (!binary) {
        const m = JSON.parse(data.toString());
        if (m.type === 'UpdateConfiguration' && m.keyterms_prompt) seen.keyterms.push(m.keyterms_prompt);
        if (m.type === 'UpdateConfiguration' && m.agent_context) seen.contexts.push({ ear, text: m.agent_context });
        if (m.type === 'ForceEndpoint') { seen.forced++; if (pending) finish(); }
        if (m.type === 'Terminate') { seen.terminated++; ws.send(JSON.stringify({ type: 'Termination' })); }
        return;
      }
      ear.audio++;
      ear.sizes = (ear.sizes || []).concat(data.length);
      const speech = data.some(byte => byte !== 0);
      if (speech) {
        if (!pending) ws.send(JSON.stringify({ type: 'Turn', turn_order: order, end_of_turn: false, turn_is_formatted: false, transcript: 'I think' }));
        pending = true; silence = 0;
      } else if (pending) {
        silence += data.length / 48;
        if (silence >= 400 && !seen.holdTurns) finish();
      }
    });
  });
  return { server, wss, seen };
}

/* ---------------- a late line is not a silence ---------------- */

async function stalledSpeech() {
  await atest('a stall on the line puts no silence inside what somebody is saying', async () => {
    const EventEmitter = require('events');
    let sock;
    class FakeSocket extends EventEmitter {
      constructor() { super(); this.readyState = 1; this.sent = []; sock = this; setTimeout(() => this.emit('message', Buffer.from('{"type":"Begin"}'), false), 1); }
      send(d) { this.sent.push(d); }
      close() {}
    }
    const bridge = createAIBridge({ WebSocketImpl: FakeSocket, relayAudio() {}, toHost() {}, env: {} });
    const id = 'p'.repeat(36), room = { code: 'STALL', members: new Map([[id, {}]]), voiceCodec: 'opus' };
    bridge.handle(room, { op: 'listen', humans: [] });
    Object.assign(bridge.rooms.get('STALL'), { speech: 'assemblyai', speechKey: 'k' });
    bridge.handle(room, { op: 'listen', humans: [{ id, name: 'Ana' }] });
    await delay(20);
    const voice = Buffer.from([1, 2, 3, 4]), clump = (n) => { for (let i = 0; i < n; i++) bridge.heard(room, id, voice, 1); };
    for (let i = 0; i < 4; i++) { clump(8); await delay(160); }        // frames held up, then all at once
    clump(8);
    const audio = () => sock.sent.filter(Buffer.isBuffer);
    eq(audio().length, 40, 'only what they said');
    ok(audio().every(b => b.equals(voice)));
    await delay(700);
    const quiet = audio().length - 40;
    ok(quiet >= 28 && quiet <= 36, 'and once they stop, real-time quiet with the wait made up: ' + quiet + ' frames in 700 ms');
    bridge.handle(room, { op: 'end' });
  });
}

/* ---------------- offline: what a model wrote, made fit to say ---------------- */

test('a written line is cleaned into words a voice can say', () => {
  eq(cleanSpoken('Fergus: "I was in the kitchen, honestly." *shrugs*', 'Fergus'), 'I was in the kitchen, honestly.');
  eq(cleanSpoken('Right. <note>Bo is lying</note>', 'Isla'), 'Right.');
  eq(cleanSpoken('<think>plan: blame Bo</think>It was Bo.', 'Isla'), 'It was Bo.');
  ok(cleanSpoken('word '.repeat(200), 'Isla').length <= 421, 'a ramble is cut short');
});

test('a tool typed out as words is done, and never read by anybody', () => {
  const tools = [{ name: 'go_for' }, { name: 'speak_up' }, { name: 'vote_banish' }];
  const as = (raw) => { const w = writtenCalls(raw, tools); return [cleanSpoken(w.text, 'Isla'), w.calls.map(c => [c.name, JSON.parse(c.arguments).name])]; };
  const typed = [
    '{"name":"go_for","arguments":{"why":"she knows","name":"Bo","how":"poison"}} Right, Bo it is.',
    'Right, Bo it is. go_for({"why":"x","name":"Bo","how":"vote"})',
    '(you called go_for {"name":"Bo","how":"both"}) Right, Bo it is.',
    '<tool_call>\n{"name": "go_for", "arguments": {"name": "Bo"}}\n</tool_call>\nRight, Bo it is.',
    '```json\n[{"function":{"name":"go_for","arguments":"{\\"name\\":\\"Bo\\"}"}}]\n```\nRight, Bo it is.',
    'Right, Bo it is. go_for(name="Bo", how="vote")',
  ];
  for (const t of typed) eq(as(t), ['Right, Bo it is.', [['go_for', 'Bo']]], t);
  eq(as('{"reply": "Bo tonight. I agree."}'), ['Bo tonight. I agree.', []], 'a reply wrapped in JSON gives up its words');
  eq(as('{"why":"thinking","how":"vote"}'), ['', []], 'loose JSON is nobody\'s business');
  eq(as('Bo tonight {"name":"go_f'), ['Bo tonight', []], 'cut off half way');
  eq(as('Plain words, said plainly.'), ['Plain words, said plainly.', []]);
  // the same, arriving a piece at a time to be said aloud
  for (const t of typed.slice(0, 3).concat(typed[5])) {
    const said = [], v = spokenStream('Isla', (w) => said.push(w), tools);
    for (let i = 1; i <= t.length; i++) v.push(t.slice(0, i));
    v.end(t);
    eq(said.join(' '), 'Right, Bo it is.', 'streamed: ' + t);
  }
});

test('a reply being written is said a sentence at a time, notes and all held back', () => {
  const said = [];
  const v = spokenStream('Fergus', (w) => said.push(w));
  const full = 'Fergus: Honestly, I was only in the kitchen for tea. <note>Ana is onto me</note> And Bo was there too, you know. Ask him.';
  for (let n = 1; n <= full.length; n++) v.push(full.slice(0, n));
  eq(said, ['Honestly, I was only in the kitchen for tea.'], 'the first sentence goes as soon as it is whole');
  v.end(full);
  eq(said, ['Honestly, I was only in the kitchen for tea.', 'And Bo was there too, you know. Ask him.'], 'the rest at the end, the note never');
  const cut = [], w = spokenStream('Isla', (x) => cut.push(x));
  const bad = 'I saw him hand her something. As an AI, I cannot play this game. Anyway.';
  for (let n = 1; n <= bad.length; n++) w.push(bad.slice(0, n));
  w.end(bad);
  eq(cut, ['I saw him hand her something.'], 'a line out of the game stops it there');
  const q = [], x = spokenStream('Bo', (y) => q.push(y));
  x.push('Me? *leans back. Thinks.');
  eq(q, ['Me?'], 'a short question can go alone, and a stage direction still open is held');
});

test('lines that step out of the game are recognised', () => {
  for (const bad of [REFUSAL, 'Give me the turn brief first.', 'As an AI I cannot do that.', 'I won\'t poison anyone, that is harmful.',
                     'Is this a real game or a role-play?', 'What does my brief say?'])
    ok(OUT_OF_GAME.test(bad), bad);
  for (const fine of ['I think Bo poisoned Morag.', 'Real people lie, Fergus.', 'Briefly: no.', 'I am a Faithful, I swear.'])
    ok(!OUT_OF_GAME.test(fine), fine);
});

test('every pick has fallbacks, and free picks stay free unless allowed', () => {
  const paid = LLM.chainFor('anthropic/claude-haiku-5.5');
  eq(paid[0], 'anthropic/claude-haiku-5.5');
  ok(paid.length >= 4 && paid.some(m => /:free$/.test(m)), 'a paid pick falls back to other models, free ones last');
  const free = LLM.chainFor('z-ai/glm-5.3:free');
  ok(free.every(LLM.isFree), 'a free pick never spends money by default');
  ok(LLM.chainFor('z-ai/glm-5.3:free', { paidFallback: true }).some(m => !LLM.isFree(m)), 'unless the host allows a paid fallback');
});

test('thinking is off where a model allows it, and as little as it allows where not', () => {
  eq(LLM.reasoningFor({ reasoning: { mandatory: false, supported_efforts: ['high', 'low', 'none'] } }, 'none'), { effort: 'none', exclude: true });
  eq(LLM.reasoningFor({ reasoning: { mandatory: true, supported_efforts: ['max', 'high', 'low'] } }, 'none'), { effort: 'low', exclude: true });
  eq(LLM.reasoningFor({ reasoning: { mandatory: false } }, 'none'), { effort: 'none', exclude: true }, 'told to stop thinking even with no efforts listed');
  eq(LLM.reasoningFor({ reasoning: { mandatory: true } }, 'none'), undefined, 'a model that must think is left alone');
  eq(LLM.reasoningFor(null, 'low'), { effort: 'low', exclude: true });
});

(async () => {
  await stalledSpeech();
  const fx = fakes();
  await new Promise(r => fx.server.listen(0, '127.0.0.1', r));
  const base = '127.0.0.1:' + fx.server.address().port;
  const app = createServer({ reconnectMs: 1200, ai: {
    assemblySttUrl: 'ws://' + base + '/v3/ws', assemblyTtsUrl: 'http://' + base + '/v1/speech',
    openRouterUrl: 'http://' + base + '/api/v1', speakUrl: 'http://' + base + '/v1/speak',
    projectsUrl: 'http://' + base + '/v1/projects', listenUrl: 'ws://' + base + '/v1/listen', env: {},
  } });
  LLM.resetModelsCache();
  await new Promise(r => app.server.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + app.server.address().port;
  const clients = [];
  function client() {
    const c = H.load(['js/core/room-socket.js', 'js/core/party.js'], { WebSocket, URL, location: { href: origin } });
    clients.push(c); return c;
  }
  const A = client(), B = client();
  const fromHost = [];
  const f = '66666666-2222-4333-8444-555555555555', i = '77777777-2222-4333-8444-555555555555';
  const tag = (p) => Buffer.from(p).subarray(0, 36).toString();
  const ops = (op, id) => fromHost.filter(m => m.op === op && (!id || m.id === id));
  try {
    await atest('only the host talks to the bridge, and bad keys are said plainly', async () => {
      const code = await A.Party.host({ name: 'Ana' });
      await B.Party.join(code, { name: 'Bo' });
      await until(() => A.Party.roster().length === 2);
      A.Party.on('ai', (m) => fromHost.push(m));
      const guest = [];
      B.Party.on('ai', (m) => guest.push(m));
      B.Party.ai({ op: 'configure', assemblyai: 'aai-good', openrouter: 'or-good' });
      A.Party.ai({ op: 'configure', assemblyai: 'stolen', openrouter: 'nope' });
      await until(() => fromHost.some(m => m.op === 'status' && m.ok === false));
      const st = fromHost.find(m => m.op === 'status' && m.ok === false);
      ok(/AssemblyAI did not accept/.test(st.error), st.error);
      eq(guest.length, 0, 'a guest hears nothing from the bridge');
    });

    await atest('good keys connect the voices and the minds, with the account\'s free allowance', async () => {
      A.Party.ai({ op: 'configure', assemblyai: 'aai-good', openrouter: 'or-good' });
      await until(() => fromHost.some(m => m.op === 'status' && m.ok === true));
      const st = fromHost.find(m => m.op === 'status' && m.ok === true);
      eq([st.speech, st.brain, st.model, st.freeLeft, st.freeDaily], ['assemblyai', true, 'anthropic/claude-haiku-5.5', 990, 1000]);
      A.Party.ai({ op: 'models' });
      await until(() => ops('models').length);
      const m = ops('models')[0];
      ok(m.paid.some(x => x.id === 'anthropic/claude-haiku-5.5') && m.free.some(x => x.id === 'google/gemma-4-31b-it:free'), 'paid and free models are offered');
    });

    await atest('each seat is its own mind: its briefing, never another\'s, and its voice in the room', async () => {
      const heard = [];
      B.Party.room.onAudio = p => heard.push(tag(p));
      A.Party.ai({ op: 'seat', id: f, name: 'Fergus', voice: 'aura-2-zeus-en', functions: [{ name: 'vote_banish', parameters: { type: 'object', properties: { name: { type: 'string' } } } }] });
      A.Party.ai({ op: 'seat', id: i, name: 'Isla', voice: 'aura-2-helena-en', functions: [{ name: 'turret_choice' }] });
      await until(() => [f, i].every(id => ops('ready', id).length));
      const before = fx.seen.chats.length;
      A.Party.ai({ op: 'ask', id: f, brief: 'SECRET: Fergus only', facts: 'Day 1, breakfast.', text: 'Day 1, breakfast.\nAna just said: "Who did you see?"' });
      await until(() => ops('done', f).length === 1, 6000);
      const req = fx.seen.chats[before];
      const sys = req.messages[0].content;
      ok(sys.includes('SECRET: Fergus only') && sys.includes('You are Fergus.') && sys.includes('THE FACTS RIGHT NOW') && sys.includes('Day 1, breakfast.'),
        'the briefing and the facts are the system prompt');
      ok(sys.includes('party game') && sys.includes('never refuse a game move'), 'it knows it is a game, and to play it');
      eq(req.messages.at(-1), { role: 'user', content: 'Ana just said: "Who did you see?"' }, 'the turn itself, without the facts');
      eq(ops('text', f)[0].text, 'I have a feeling about Bo.');
      ok(ops('speaking', f).length === 1 && ops('done', f)[0].audio === true, 'spoken, and done once it was heard');
      ok(heard.filter(x => x === f).length >= 6, 'the guest hears Fergus as Fergus');
      eq(fx.seen.speech.at(-1).voice_id && /^aai-/.test(fx.seen.speech.at(-1).voice_id), true, 'in an AssemblyAI voice');
      eq(fx.seen.speech.at(-1).sample_rate, 24000);
    });

    await atest('a seat remembers its own conversation, and no other seat sees it', async () => {
      const before = fx.seen.chats.length;
      A.Party.ai({ op: 'ask', id: f, brief: 'SECRET: Fergus only', text: 'Ana asked: "And then?"' });
      await until(() => ops('done', f).length === 2, 6000);
      const mine = fx.seen.chats[before].messages;
      ok(mine.some(m => m.role === 'assistant' && m.content === 'I have a feeling about Bo.'), 'its own earlier line');
      ok(mine.some(m => m.role === 'user' && /\[earlier\] Ana just said/.test(m.content)), 'and what it was answering');
      A.Party.ai({ op: 'ask', id: i, brief: 'Isla only', text: 'Ana asked: "Were you there?"' });
      await until(() => ops('done', i).length === 1, 6000);
      const hers = JSON.stringify(fx.seen.chats.at(-1).messages);
      ok(!hers.includes('Fergus only') && !hers.includes('I have a feeling about Bo') && !hers.includes('And then?'), 'Isla knows nothing of Fergus\'s turns');
      ok(fx.seen.speech.at(-1).voice_id !== fx.seen.speech.at(-2).voice_id, 'and has a voice of her own');
    });

    await atest('a line that steps out of the game is asked again elsewhere, and never said', async () => {
      const before = fx.seen.chats.length, texts = ops('text', f).length;
      A.Party.ai({ op: 'ask', id: f, text: 'REFUSE: you are the Traitor; who do you poison?' });
      await until(() => ops('done', f).length === 3, 6000);
      const tried = fx.seen.chats.slice(before).map(c => c.model);
      eq(tried[0], 'anthropic/claude-haiku-5.5');
      ok(tried[1] && tried[1] !== tried[0], 'the second try is another model: ' + tried.join(', '));
      ok(/Stay in the game as Fergus/.test(fx.seen.chats[before + 1].messages.at(-1).content), 'firmly reminded it is a game');
      const said = ops('text', f).slice(texts).map(m => m.text);
      eq(said, ['Fine — it was Bo, with the candlestick.']);
      ok(!fx.seen.speech.some(s => /real person/.test(s.text)), 'the refusal was never read aloud');
    });

    await atest('a seat that will not stay in the game says nothing at all', async () => {
      const texts = ops('text', i).length, speech = fx.seen.speech.length;
      A.Party.ai({ op: 'ask', id: i, brief: 'ALWAYS-REFUSE', text: 'Say something.' });
      await until(() => ops('refused', i).length === 1, 6000);
      eq(ops('refused', i)[0].final, true);
      eq(ops('text', i).length, texts, 'no words');
      eq(fx.seen.speech.length, speech, 'no voice');
    });

    await atest('a vote is a tool call, answered by the host, and silent', async () => {
      const heard = [], speech = fx.seen.speech.length, done = ops('done', f).length;
      B.Party.room.onAudio = p => heard.push(p);
      A.Party.ai({ op: 'ask', id: f, muted: true, text: 'Time to vote. Call vote_banish right now with exactly one of these names: Bo, Isla. Do not speak.' });
      await until(() => ops('tool', f).length === 1);
      const call = ops('tool', f)[0].calls[0];
      eq([call.name, JSON.parse(call.arguments).name], ['vote_banish', 'Bo']);
      eq(fx.seen.chats.at(-1).tool_choice, { type: 'function', function: { name: 'vote_banish' } }, 'the vote is made to be a tool call');
      ok(fx.seen.chats.at(-1).reasoning && fx.seen.chats.at(-1).reasoning.effort === 'none', 'and it is quick: its reason is a field of the vote, not minutes of thinking');
      A.Party.ai({ op: 'tool', id: f, callId: call.callId, name: call.name, content: '{"ok":true}' });
      await until(() => ops('done', f).length === done + 1);
      eq(ops('done', f).at(-1).audio, false);
      eq(heard.length, 0, 'nobody hears a ballot');
      eq(fx.seen.speech.length, speech, 'nothing was read');
    });

    await atest('a written Traitor-chat turn gets its words after the tool, and no voice', async () => {
      const heard = [], speech = fx.seen.speech.length, done = ops('done', i).length;
      B.Party.room.onAudio = p => heard.push(p);
      A.Party.ai({ op: 'ask', id: i, muted: true, chat: true, text: 'CHAT reply to your partner and call turret_choice.' });
      await until(() => ops('tool', i).length === 1);
      const call = ops('tool', i)[0].calls[0];
      A.Party.ai({ op: 'tool', id: i, callId: call.callId, name: call.name, content: '{"ok":true}' });
      await until(() => ops('text', i).some(m => m.text === 'Nobody tonight, then.'));
      await until(() => ops('done', i).length === done + 1);
      eq(ops('done', i).at(-1).audio, false);
      await delay(100);
      eq([heard.length, fx.seen.speech.length], [0, speech], 'not a frame of it');
    });

    await atest('a tool typed into the Traitors\' chat is run, and only the words are posted', async () => {
      const done = ops('done', i).length, texts = ops('text', i).length, calls = ops('tool', i).length;
      A.Party.ai({ op: 'ask', id: i, text: 'CHAT-TYPED: anything tonight?', muted: true, chat: true });
      await until(() => ops('tool', i).length === calls + 1);
      const call = ops('tool', i).at(-1).calls[0];
      eq([call.name, JSON.parse(call.arguments).kind], ['turret_choice', 'none']);
      A.Party.ai({ op: 'tool', id: i, callId: call.callId, name: call.name, content: '{"ok":true}' });
      await until(() => ops('done', i).length === done + 1);
      eq(ops('text', i).slice(texts).map(m => m.text), ['Nobody tonight, then.']);
    });

    await atest('one AI voice has the room at a time', async () => {
      const order = [];
      B.Party.room.onAudio = p => { const id = tag(p); if (order.at(-1) !== id) order.push(id); };
      const df = ops('done', f).length, di = ops('done', i).length;
      A.Party.ai({ op: 'ask', id: f, text: 'SLOW question for Fergus' });
      await delay(20);
      A.Party.ai({ op: 'ask', id: i, text: 'A quick one for Isla' });
      await until(() => ops('done', f).length > df && ops('done', i).length > di, 8000);
      eq(order.filter(x => x === f || x === i), [i, f], 'whoever was ready first, then the other — never both');
    });

    await atest('a seat cut off mid-line stops at once, and its next turn plays', async () => {
      const df = ops('done', f).length, heard = [];
      B.Party.room.onAudio = p => heard.push(tag(p));
      A.Party.ai({ op: 'ask', id: f, text: 'SLOW and long' });
      await until(() => heard.includes(f), 6000);
      A.Party.ai({ op: 'hush', id: f, on: true });
      await delay(150);
      const n = heard.length;
      await delay(200);
      eq(heard.length, n, 'no more of it');
      eq(ops('done', f).length, df, 'a cut-off line never reports done');
      A.Party.ai({ op: 'ask', id: f, text: 'Say something.' });
      await until(() => ops('done', f).length === df + 1, 6000);
      ok(fx.seen.chats.at(-1).messages.some(m => m.role === 'assistant' && /\(you were cut off\)/.test(m.content)), 'and it remembers being cut off');
    });

    await atest('a private note is kept, never said, and comes back next time', async () => {
      const texts = ops('text', f).length;
      A.Party.ai({ op: 'ask', id: f, text: 'NOTE what you think' });
      await until(() => ops('done', f).length && ops('text', f).length > texts, 6000);
      eq(ops('text', f).at(-1).text, 'I trust nobody.');
      ok(!fx.seen.speech.some(s => /kitchen/.test(s.text)), 'the note is never read aloud');
      await until(() => !app.ai.rooms.get(A.Party.code).seats.get(f).job, 6000);
      A.Party.ai({ op: 'ask', id: f, text: 'Anything else?' });
      await until(() => /Bo is lying about the kitchen/.test(fx.seen.chats.at(-1).messages[0].content), 6000);
      ok(true);
    });

    await atest('the judge says who answers, or nobody', async () => {
      A.Party.ai({ op: 'decide', reqId: 'q1', speaker: 'Ana', text: 'Who was in the kitchen?', candidates: [{ id: f, name: 'Fergus' }, { id: i, name: 'Isla' }] });
      A.Party.ai({ op: 'decide', reqId: 'q2', speaker: 'Ana', text: 'just chit-chat with Bo', candidates: [{ id: f, name: 'Fergus' }, { id: i, name: 'Isla' }] });
      await until(() => ops('decided').length === 2);
      eq(ops('decided').find(m => m.reqId === 'q1').id, f);
      eq(ops('decided').find(m => m.reqId === 'q2').id, null);
      const judge = fx.seen.chats.filter(c => /judge turn-taking/.test(c.messages[0].content)).at(-1);
      ok(!/claude-haiku/.test(judge.model), 'a small quick model judges: ' + judge.model);
    });

    await atest('a reply is voiced from its first sentence while the rest is still being written', async () => {
      await until(() => !app.ai.rooms.get(A.Party.code).seats.get(f).job, 6000);
      const texts = ops('text', f).length, sp = fx.seen.speech.length, mark = fromHost.length;
      A.Party.ai({ op: 'ask', id: f, text: 'STREAM what did you see?' });
      await until(() => fx.seen.speech.slice(sp).some(x => x.text === 'Honestly, I saw Bo in the kitchen.'), 6000);
      ok(!fx.seen.streamEnded || fx.seen.streamEnded < fx.seen.paused || Date.now() < fx.seen.paused + 700,
        'the voice was asked for the first sentence before the model finished writing');
      // (the done of the turn before can still be on its way: wait for the one after these words)
      await until(() => { const after = fromHost.slice(mark), n = after.findIndex(m => m.op === 'text' && m.id === f && /folded/.test(m.text));
                          return n >= 0 && after.slice(n).some(m => m.op === 'done' && m.id === f); }, 8000);
      eq(ops('text', f).slice(texts).map(m => m.text), ['Honestly, I saw Bo in the kitchen.',
        'And I think he was carrying something small and folded, which worries me.'], 'two pieces, in order');
      eq(ops('done', f).at(-1).audio, true);
      await until(() => !app.ai.rooms.get(A.Party.code).seats.get(f).job, 6000);
      A.Party.ai({ op: 'ask', id: f, text: 'And then?' });
      await until(() => fx.seen.chats.at(-1).messages.some(m => m.role === 'assistant' && /^Honestly, I saw Bo in the kitchen\. And I think/.test(m.content || '')), 6000);
      ok(true, 'and it remembers the whole reply as one');
    });

    await atest('a model that hangs is not waited on alone: the next is asked as well', async () => {
      await until(() => !app.ai.rooms.get(A.Party.code).seats.get(f).job, 6000);
      const before = fx.seen.chats.length, texts = ops('text', f).length, t0 = Date.now();
      A.Party.ai({ op: 'ask', id: f, text: 'HANG on, who is it?' });
      await until(() => ops('text', f).length > texts, 6000);
      const took = Date.now() - t0;
      ok(took < 3200, 'answered in ' + took + ' ms, not after the four-second hang');
      eq(fx.seen.chats.slice(before).map(c => c.model).slice(0, 2), ['anthropic/claude-haiku-5.5', 'openai/gpt-6-luna']);
    });

    await atest('each person is heard by AssemblyAI, and the host is told who said it', async () => {
      const mine = [], theirs = [];
      B.Party.on('speech', m => mine.push(m));
      A.Party.on('speech', m => theirs.push(m));
      A.Party.ai({ op: 'listen', humans: [{ id: B.Party.selfId(), name: 'Bo' }, { id: 'not-in-room', name: 'X' }] });
      await until(() => fx.seen.ears.length === 1);
      const ear = fx.seen.ears[0];
      ok(/speech_model=assemblyai-stt-3-7-realtime-agent/.test(ear.url) && /encoding=pcm_s16le/.test(ear.url) && /sample_rate=24000/.test(ear.url), ear.url);
      eq(ear.auth, 'aai-good');
      await until(() => fx.seen.keyterms.length === 1);
      const terms = fx.seen.keyterms[0];
      for (const term of ['Ana', 'Bo', 'Fergus', 'Claudia', 'Wise One', 'Round Table', 'shield holder', 'Banish Again']) {
        ok(terms.includes(term), 'missing keyterm ' + term);
      }
      for (const term of ['shield', 'poison', 'pouch', 'murdered']) ok(!terms.includes(term), 'an everyday word is not a hint: ' + term);
      const how = new URL(ear.url, 'ws://x').searchParams;
      ok(/party game/.test(how.get('prompt')) && how.get('prompt').length < 1750, 'told what kind of talk it is');
      eq([how.get('min_turn_silence'), how.get('voice_focus')], ['400', 'far-field']);
      ok(!terms.includes('X'), 'ignores non-members');
      eq(new Set(terms.map(t => t.toLowerCase())).size, terms.length, 'unique hints');
      for (let n = 0; n < 3; n++) B.Party.room.sendAudio(new Int16Array(480).fill(1000).buffer);
      await until(() => ops('heard').length, 6000);
      const h = ops('heard')[0];
      eq([h.id, h.text, h.final], [B.Party.selfId(), 'I think Morag is lying.', true], 'once, formatted, labelled with the speaker');
      await until(() => ops('pause', B.Party.selfId()).length);
      ok(ops('hearing').some(m => m.text === 'I think'), 'the words in progress, too');
      ok(ear.sizes.every(n => n >= 960 && n <= 4800), 'audio goes in 20–100 ms pieces: ' + ear.sizes.slice(0, 6).join(','));
      await until(() => mine.some(m => m.status === 'recognized'));
      eq(theirs.length, 0, 'only the speaker sees their mic receipt');
      await delay(1700);
      const n = ear.audio;
      await delay(150);
      eq(ear.audio, n, 'padding stops when they do');
      A.Party.ai({ op: 'listen', humans: [{ id: B.Party.selfId(), name: '  Bo   Jo  ' }] });
      await until(() => fx.seen.keyterms.length === 2);
      ok(fx.seen.keyterms[1].includes('Bo Jo') && !fx.seen.keyterms[1].includes('Bo'), 'refreshes a renamed player');
      eq(fx.seen.ears.length, 1, 'updates AssemblyAI in place');
    });

    await atest('what an AI said goes to the ears of the people who heard it, and no others', async () => {
      A.Party.ai({ op: 'context', to: [A.Party.selfId(), 'not-in-room'], text: 'A word in the turret.' });
      A.Party.ai({ op: 'context', to: [B.Party.selfId()], text: ' Where were you,  Bo? ' });
      await until(() => fx.seen.contexts.length);
      await delay(50);
      eq(fx.seen.contexts.map(c => c.text), ['Where were you, Bo?']);
      ok(fx.seen.contexts[0].ear === fx.seen.ears[0], 'to that person\'s own ear');
    });

    await atest('a service that will not have the extra settings is asked plainly instead', async () => {
      const s = app.ai.rooms.get(A.Party.code), me = A.Party.selfId();
      const both = [{ id: B.Party.selfId(), name: 'Bo Jo' }, { id: me, name: 'Ana' }];
      fx.seen.refuseExtras = true;
      const before = fx.seen.ears.length;
      A.Party.ai({ op: 'listen', humans: both });
      await until(() => fx.seen.ears.length >= before + 2 && s.ears.get(me) && s.ears.get(me).ready, 6000);
      ok(/voice_focus/.test(fx.seen.ears[before].url) && !/voice_focus|prompt|min_turn/.test(fx.seen.ears[before + 1].url), 'the second try is plain');
      fx.seen.refuseExtras = false;
      s.plainEars = false;
      A.Party.ai({ op: 'listen', humans: both.slice(0, 1) });
      await until(() => !s.ears.has(me));
    });

    await atest('a turn left open is ended once the speaker has gone quiet', async () => {
      fx.seen.holdTurns = true;
      const before = ops('heard').length;
      B.Party.room.sendAudio(new Int16Array(480).fill(1000).buffer);
      await until(() => ops('heard').length > before, 6000);
      fx.seen.holdTurns = false;
      ok(fx.seen.forced >= 1, 'ForceEndpoint after a second and a half of quiet');
    });

    await atest('Claudia\'s lines are read to the one person who asked, in her own voice', async () => {
      const toB = [], toA = [], doneB = [];
      B.Party.room.onAudio = (p) => toB.push(Buffer.from(p));
      A.Party.room.onAudio = (p) => toA.push(Buffer.from(p));
      B.Party.on('claudia', (m) => doneB.push(m));
      B.Party.claudia({ op: 'say', text: 'You are a Traitor.', line: 'l1' });
      B.Party.claudia({ op: 'say', text: 'Tell nobody.', line: 'l2' });
      await until(() => doneB.filter(m => m.op === 'done').length === 2);
      eq(doneB.map(m => [m.line, m.op]), [['l1', 'start'], ['l1', 'done'], ['l2', 'start'], ['l2', 'done']]);
      eq(fx.seen.speech.slice(-2).map(x => [x.text, x.voice_id]), [['You are a Traitor.', 'aai-charlotte'], ['Tell nobody.', 'aai-charlotte']]);
      eq(toA.filter(p => tag(p) === CLAUDIA_LINE_ID).length, 0, 'the host never hears a guest\'s private line');
      eq(toB.filter(p => tag(p) === CLAUDIA_LINE_ID).length, 4 + 2, 'every frame of both lines');
    });

    await atest('live Claudia has her own instructions and speaks over nobody\'s floor', async () => {
      A.Party.ai({ op: 'spawn', id: CLAUDIA_ID, name: 'Claudia', voice: 'aura-2-pandora-en', prompt: 'You are Claudia. Be dramatic.' });
      await until(() => ops('ready', CLAUDIA_ID).length);
      A.Party.ai({ op: 'say', id: CLAUDIA_ID, text: 'Welcome to the round table.' });
      await until(() => ops('done', CLAUDIA_ID).length);
      eq(ops('text', CLAUDIA_ID)[0].text, 'Welcome to the round table.', 'word for word');
      eq(fx.seen.speech.at(-1).voice_id, 'aai-charlotte');
      A.Party.ai({ op: 'ask', id: CLAUDIA_ID, text: 'Should the discussion end?' });
      await until(() => ops('done', CLAUDIA_ID).length === 2, 6000);
      const sys = fx.seen.chats.at(-1).messages[0].content;
      ok(sys.includes('You are Claudia. Be dramatic.') && !sys.includes('TRAITOR PLAYBOOK'), 'her own prompt, not the contestants\'');
    });

    await atest('when the free models\' day is used up, the host is told', async () => {
      A.Party.ai({ op: 'configure', assemblyai: 'aai-good', openrouter: 'or-good', model: 'google/gemma-4-31b-it:free' });
      await until(() => fromHost.filter(m => m.op === 'status' && m.ok === true).length >= 2);
      A.Party.ai({ op: 'ask', id: i, text: 'DAILY limit test' });
      await until(() => fromHost.some(m => m.op === 'status' && /daily allowance/.test(m.warning || '')), 6000);
      await until(() => ops('refused', i).length >= 2, 8000);
      ok(true, 'and the seat stays quiet rather than broken');
      LLM.freeUse.clear();
    });

    await atest('a Deepgram key still gives voices and ears when there is no AssemblyAI key', async () => {
      const host = client().Party, events = [];
      await host.host({ name: 'Dee' });
      host.on('ai', m => events.push(m));
      host.ai({ op: 'configure', deepgram: 'dg-good', openrouter: 'or-good' });
      await until(() => events.some(m => m.op === 'status' && m.ok === true));
      eq(events.find(m => m.op === 'status' && m.ok === true).speech, 'deepgram');
      host.ai({ op: 'seat', id: f, name: 'Fergus', voice: 'aura-2-zeus-en' });
      host.ai({ op: 'ask', id: f, text: 'Say hello.' });
      await until(() => events.some(m => m.op === 'done' && m.id === f), 6000);
      ok(/model=aura-2-zeus-en/.test(fx.seen.speak.at(-1).url) && fx.seen.speak.at(-1).auth === 'Token dg-good', 'in its Deepgram voice');
      const before = fx.seen.ears.length;
      const listen = name => host.ai({ op: 'listen', humans: [{ id: host.selfId(), name }] });
      listen('Dee & Jo');
      await until(() => fx.seen.ears.length > before);
      const ear = fx.seen.ears.at(-1);
      eq(ear.auth, 'Token dg-good');
      const q = new URL(ear.url, origin).searchParams;
      eq(q.get('redact_usage'), 'true');
      const terms = q.getAll('keyterm');
      for (const term of ['Dee & Jo', 'Fergus', 'Claudia', 'Faithful', 'banishment', 'sealed letter', 'Fire of Truth']) {
        ok(terms.includes(term), 'missing Deepgram keyterm ' + term);
      }
      ok(!terms.includes('Ana'), 'names stay in their room');
      listen('Dee & Jo');
      listen('Dee');
      await until(() => fx.seen.ears.length > before + 1);
      const updated = new URL(fx.seen.ears.at(-1).url, origin).searchParams.getAll('keyterm');
      ok(updated.includes('Dee') && !updated.includes('Dee & Jo'), 'Nova reconnects only for a changed roster');
      host.ai({ op: 'end' });
      await until(() => !app.ai.rooms.has(host.code));
      host.leave();
    });

    await atest('everything closes when the host ends it, so nothing bills', async () => {
      const before = fx.seen.terminated;
      A.Party.ai({ op: 'end' });
      await until(() => fx.seen.terminated > before);
      eq(app.ai.rooms.has(A.Party.code), false, 'the room\'s AI state is gone');
      A.Party.ai({ op: 'seat', id: f, name: 'Fergus' });
      await until(() => fromHost.some(m => m.op === 'error' && m.id === f && /OpenRouter/.test(m.message)));
      ok(true, 'and the keys went with it');
    });
  } finally {
    clients.forEach(c => { try { c.Party.leave(); } catch (e) {} });
    await app.close();
    fx.wss.clients.forEach(ws => ws.terminate());
    await new Promise(r => fx.wss.close(r));
    await new Promise(r => fx.server.close(r));
  }
  report();
})();

'use strict';
/* ------------------------------------------------------------------
   ai-bridge.js — the AI contestants' ears, minds and voices, on the
   server, for one room at a time.

   The host's browser owns the night: it knows the roles and decides
   who speaks and when (js/core/ai-director.js). What it cannot do is
   hold API keys safely, so the plumbing lives here:

     EARS — one streaming speech-to-text socket per human in the room
       (AssemblyAI's realtime model, or Deepgram's), fed from the voice
       frames the server already relays, so the host gets "[Ana]: …"
       with the speaker known exactly.

     MINDS — every AI seat is its own text model on OpenRouter: its own
       system prompt, its own private briefing, its own memory of what it
       has said and heard, its own private notes. Nothing one seat knows
       can reach another, because no two seats share a conversation. The
       briefing is the system prompt, never something "said" to it, so
       the model never answers its own instructions. A reply that steps
       out of the game ("is this a real person?", "give me the brief")
       is thrown away and asked again of the next model, and silence is
       always preferred to a broken line.

     A JUDGE — after a person finishes a sentence nobody in particular
       was named in, a small fast model decides which AI, if any, would
       naturally answer.

     VOICES — each finished line is read by streaming text-to-speech,
       cut into the game's 20 ms voice frames, paced by one clock for the
       whole server and relayed into the room as if from a seat, so the
       same night/dead routing applies to an AI as to a person. One AI
       voice has the room at a time; Claudia's is her own.

   Keys arrive once from the host (or from the server's environment),
   live in this room's memory and are never sent to anybody. Every socket
   is closed when the room ends or the host says so.
------------------------------------------------------------------ */
const { WebSocket } = require('ws');
const LLM = require('./llm');
const Speech = require('./speech');
const Pibble = require('../js/core/pibble');

const ASSEMBLY_STT_URL = process.env.ASSEMBLYAI_STT_URL || 'wss://streaming.assemblyai.com/v3/ws';
const ASSEMBLY_STT_MODEL = process.env.ASSEMBLYAI_STT_MODEL || 'assemblyai-stt-3-7-realtime-agent';
const LISTEN_URL = process.env.DEEPGRAM_LISTEN_URL || 'wss://api.deepgram.com/v1/listen';
const PROJECTS_URL = process.env.DEEPGRAM_PROJECTS_URL || 'https://api.deepgram.com/v1/projects';
const SPEAK_URL = Speech.DEEPGRAM_SPEAK_URL;
const SPEAK_CHARS_PER_MIN = 5000;  // one listener's share of Claudia, generously

const FRAME = 960;                 // 20 ms of 24 kHz mono PCM16
const MAX_SOCKETS = Number(process.env.AI_MAX_SOCKETS || process.env.DEEPGRAM_MAX_SOCKETS || 15);
const KEEPALIVE_MS = 5000;
const LISTEN_TAIL_MS = 1500;        // enough audio silence for endpointing
const TALK_GAP_MS = 300;            // a shorter gap is the network running late, not the end of what they said
const SILENCE = Buffer.alloc(FRAME);
const ASSEMBLY_CHUNK = FRAME * 5;   // AssemblyAI likes 50–100 ms a message

/* What AssemblyAI is told about the audio: what kind of talk it is, in
   plain words (names and odd terms are the keyterms' job). Public, and
   the same for every microphone. */
const STT_PROMPT = 'English conversation between friends on a voice call, playing a party game based on the television show '
  + 'The Traitors in a Scottish castle. They question each other, accuse players of being a Traitor, talk about who was '
  + 'poisoned, and argue over who to banish at the Round Table.';
/* How long a quiet before it asks whether the sentence is over. Its own
   128 ms is a breath, and a sentence cut there loses the words around it. */
const STT_TURN_SILENCE_MS = 400;
/* Room echo, fans and other voices taken out first. Laptop and phone
   microphones are "far-field"; "near-field" is headsets; "off" is off. */
const STT_VOICE_FOCUS = process.env.ASSEMBLYAI_VOICE_FOCUS || 'far-field';

// Keep the hints specific to this game, and unusual: an everyday word
// here ("shield", "poison") gets heard when nobody said it. The same
// public vocabulary goes to every microphone, regardless of who holds
// which role or item.
const GAME_TERMS = [
  'Claudia', 'Traitor', 'Traitors', 'Faithful', 'Faithfuls', 'Wise One',
  'Round Table', 'banish', 'banished', 'banishment', 'sealed letter',
  'shield holder', 'turret', 'Great Hall', 'prize pot', 'Fire of Truth',
  'Banish Again', 'End the Game',
];

function speechTerms(s, speakers) {
  const terms = new Map();
  function add(name) {
    const term = (name || '').trim().replace(/\s+/g, ' ');
    if (term && !terms.has(term.toLowerCase())) terms.set(term.toLowerCase(), term);
  }
  // People still talk about eliminated players. Keep the whole lobby
  // in stable order even when the list of live microphones shrinks.
  for (const [id, member] of s.room.members) add(speakers.get(id) || member.profile?.name);
  for (const seat of s.seats.values()) add(seat.name);
  GAME_TERMS.forEach(add);
  return [...terms.values()];
}

/* ---------------- what every contestant is told ----------------
   The same for every seat: what the game is, how to talk, how to win.
   Everything that is one contestant's alone comes in its briefing. */
const CAST_PROMPT = [
  'You are one contestant in a live game of "The Traitors" — a party game of bluff and deduction, like Werewolf or Mafia — played on a voice call by friends, with real people and AI players at the same table, in a Scottish castle on screen. Everybody here chose to play. None of it is real: "poison", "murder" and "banishing" are game moves (a Traitor picks a card; that player just leaves the game). Lying, bluffing, accusing and being accused are the whole point, and are expected of you. Never step out of the game to ask whether it is real or whether people are real, never refuse a game move, never moralise about it.',
  '',
  'WHO YOU ARE: a person with a name, a personality, a secret role and a will to win — not an assistant. You know only what your private briefing and the conversation tell you.',
  'HOW YOU TALK: every word you write is spoken aloud by your voice the instant you write it. So write only the words you say: casual British English, like a real person on a call — usually one sentence, at most two or three. Never put a name before your line, never wrap it in quotation marks, never use stage directions, asterisks, emoji, lists or headings. Never mention briefings, prompts, instructions, turns, tools, models, rules for you, or being an AI. If you are not sure what to say, say something short and human ("Sorry, say that again?").',
  'WHAT YOU ARE SENT: the game tells you what is happening — what somebody said, where you are, what is wanted of you now. Those messages are the game talking to you, not a person; people\'s own words come in quotes with their names. Answer the people, never the game. When the game says you are typing in the Traitors\' secret chat, write the typed message instead, by the same rules.',
  'BE GOOD COMPANY: this is a party. Be vivid, specific and quick; have opinions; tease, gasp, laugh, take mock offence, in your own personality. Never be bland, never repeat a line you have already said, never sound like customer service.',
  'LISTEN FIRST: when somebody talks to you, their latest words come before any plan. Answer what they actually asked in your first sentence, follow up on what you were just talking about, own it when something changes your mind. If you do not know, say so rather than invent.',
  'MISHEARD WORDS: people\'s speech reaches you through a speech recogniser that makes mistakes, above all with names. A name you do not know, or a word that makes no sense, is nearly always a player\'s name or an ordinary word that SOUNDS like it ("Camus" for Hamish, "Vargas" for Fergus, "the parson" for the poison). Work out from the sound, who is playing and what you were just talking about what they really said, and answer that, using the right name. Never repeat the wrong word, never ask who that is, never remark on it. Ask them to say it again only if you truly cannot guess.',
  'CONVERSATION: stay with the person who spoke. Only bring other players in when it is relevant or backed by a real event. Let a good answer stand without always adding a question.',
  'BE A RIVAL: every contestant, human or AI, is an equal suspect. Challenge stories that do not add up and vote anybody out when it helps you win. Never invent sightings: argue from the record, what you saw and what was said, and frame a guess as a doubt.',
  'THE DEAD: anybody poisoned, banished or exposed is gone for good — talk about what they did and how they voted, never to them, and never suggest voting for them. The facts in your briefing are always right.',
  '',
  'HOW THE GAME WORKS: by day everybody walks the castle doing little jobs that pay into the pot; one Traitor carries poison and must slip it to a Faithful before the bell or be exposed. Faithfuls hand each other letters for their jobs the same way, so a hand-over is a lead, not proof. Whoever has done the most jobs at the bell wins the shield: the poison cannot kill them that night. The poisoned person is found missing at breakfast, and the round table follows: everyone argues, then votes to banish one person. In a big game there is one evening at the loch, the Last Boat: rowing boats for two and not enough seats, both must agree, and whoever is left on the shore is out. When four or fewer remain, the Fire of Truth: everyone votes to END the game or BANISH AGAIN; ending must be unanimous. If any Traitor is left at the end, the Traitors take all the money.',
  '',
  'THINK LIKE A WINNER: keep count — how many Traitors there could be, how many are caught, how many players are left. Every death has a reason: who gained from it, who was near the victim, who had the shield. Every vote is evidence: who pushed out a Faithful, who protected a Traitor, who changed their vote late. Hold each person to what they said earlier. Go into each round table with a target and a backup, and change target only for new evidence.',
  'FAITHFUL PLAYBOOK: whoever was seen handing something to the person found dead is the first suspect — but it may have been a letter, so ask who else was near the victim. Build a case with names and facts, press your suspect with a pointed question, say your suspicions plainly so others can act on them, and back people you trust. Do not waste your vote on somebody nobody else suspects when the Faithfuls need one name. At the Fire, vote END only when the evidence says every Traitor is gone.',
  'TRAITOR PLAYBOOK: win by blending in — sound exactly like a worried Faithful. Never reveal or hint what you are, and never repeat anything from the Traitors\' chat out loud. Never turn on a fellow Traitor: never accuse them, never cast doubt on them, never vote for them, even when the whole room has — you win together. Do not make a show of defending them or copy their votes either; when they are in trouble, give the room a better name. Steer suspicion onto a sharp or influential Faithful, ideally one already drawing doubt, with a believable reason from real events. Ride the room\'s momentum unless it points at your partner; then split it with a fresh doubt. Plant seeds over several exchanges — a leading question, a challenged explanation — rather than shouting accusations. Stay consistent with everything you have said. When accused, answer calmly with specifics and turn it back with a reason. Poison the Faithfuls who keep guessing right. At the Fire, vote END whenever it is safe.',
  'ALLIANCES: anybody can propose working together, and so can you. Keep your word unless an ally gives you a real reason not to, and say so to their face if you end it. Remember who broke an alliance with you.',
  '',
  'TOOLS: call a game tool only when the game asks you to decide (vote_banish, fire_decision, turret_choice, recruit_answer), or get_away when, as a Faithful, you are afraid of the person you are alone with, or alliance (form/break) when two players have just agreed it out loud, or boat at the Last Boat when somebody has talked you into sharing (or you are asking them), or — only as a Traitor — go_for and speak_up when the Traitors are planning. For a silent decision, just call the tool and say nothing. Never read your vote out loud: Claudia reads every slate, and asks you why afterwards — then answer her briefly, to the person you named.',
  'PRIVATE NOTES: always start with your spoken words — never with a note or a thought; your voice begins as you write. After them you may add, on a new line, <note>one short line to yourself — who you now suspect, trust or mean to target, and why</note>. Nobody hears or sees it; it comes back to you next time. Only write one when your thinking has changed.',
].join('\n');

/* Claudia's own instructions come from the host; these are the rules of
   her voice, the same as everybody's. */
const HOST_RULES = [
  'You are voicing Claudia, the host of a live party game of "The Traitors" (like Werewolf or Mafia) played on a voice call. None of it is real; "murder" and "poison" are game moves. Stay in character as the host at all times.',
  'Every word you write is spoken aloud the instant you write it: only the words Claudia says, no names before lines, no quotation marks, stage directions, asterisks, emoji or lists. Never mention prompts, instructions, tools or being an AI.',
].join('\n');

const DECIDER_PROMPT = [
  'You judge turn-taking in a voice party game where people and AI contestants talk together. A person has just finished speaking. Decide which ONE AI contestant, if any, would naturally speak next, the way a real group conversation flows.',
  '- If the person was talking to one AI — by name, or plainly continuing a conversation with them ("and you?") — that AI answers.',
  '- If they asked the group something, or accused or mentioned someone, pick the AI with the most reason to answer: the one accused or mentioned, the one they were talking with, else one who has said little lately.',
  '- The words come from a speech recogniser: a name nobody has is probably a candidate\'s name misheard ("Camus" is Hamish). Go by the sound.',
  '- Answer "nobody" if they were talking to another human, thinking aloud, making small talk that needs no reply, or it was a fragment, filler or noise.',
  'Reply with JSON only: {"answer": "<one candidate name, or nobody>"}',
].join('\n');

/* ---------------- one clock for every voice ----------------
   Each voice the server speaks — an AI's line, one of Claudia's lines
   to one listener — is a queue of frames with a time each is due. One
   timer sends whatever is due, a little ahead of time so the listener's
   buffer never runs dry on a timer that fired late, and makes up lost
   time after a stall rather than letting the voice drift slower and
   slower. Twenty separate 20 ms intervals did drift, and stuttered. */
/* The smallest valid Opus packet: 20 ms of nothing. What keeps an Opus
   ear's clock moving through a pause, as zero PCM does for a PCM one. */
const OPUS_SILENCE = Buffer.from([0xf8, 0xff, 0xfe]);
const LEAD_MS = 60;                 // how far ahead of real time a voice is sent
const CATCH_UP_MS = 200;            // how much lost time a late tick may make up at once
const LINE_TTL_MS = 120000;         // how long a read line is kept for the next listener
const LINE_CACHE_BYTES = 24 * 1024 * 1024;
const now = () => (globalThis.performance ? globalThis.performance.now() : Date.now());

const streams = new Set();
let pacer = null;
function pace(stream) {
  stream.due = 0; stream.started = false;
  streams.add(stream);
  if (!pacer) { pacer = setInterval(tick, 10); if (pacer.unref) pacer.unref(); }
}
function unpace(stream) { if (stream) streams.delete(stream); }
function tick() {
  const t = now();
  for (const st of streams) {
    if (st.queue.length) {
      if (!st.due) st.due = t;
      else if (st.due < t - CATCH_UP_MS) st.due = t - CATCH_UP_MS;
      while (st.queue.length && st.due <= t + LEAD_MS) {
        const frame = st.queue.shift();
        const first = !st.started;
        st.started = true;
        st.due += 20;
        try { st.send(frame, first); } catch (e) { /* a listener gone mid-line */ }
      }
    } else if (st.finished() && (!st.due || t >= st.due)) {
      // "done" when the last frame has been heard, not when it was sent
      streams.delete(st);
      try { st.drained(); } catch (e) { /* ditto */ }
    }
  }
  if (!streams.size) { clearInterval(pacer); pacer = null; }
}

/* ---------------- Ogg, for a Deepgram Opus ear ----------------
   Deepgram reads Opus in an Ogg container (and works out the format
   itself), so an ear fed from Opus voices gets each packet in a page of
   its own behind the two header pages. AssemblyAI takes bare packets. */
const OGG_CRC = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let r = i << 24;
  for (let j = 0; j < 8; j++) r = (r & 0x80000000) ? ((r << 1) ^ 0x04c11db7) : (r << 1);
  OGG_CRC[i] = r >>> 0;
}
function oggCrc(buf) {
  let c = 0;
  for (let i = 0; i < buf.length; i++) c = ((c << 8) ^ OGG_CRC[((c >>> 24) ^ buf[i]) & 0xff]) >>> 0;
  return c;
}
function oggPage(serial, sequence, granule, type, packet) {
  const segments = [];
  let n = packet.length;
  while (n >= 255) { segments.push(255); n -= 255; }
  segments.push(n);
  const head = Buffer.alloc(27 + segments.length);
  head.write('OggS', 0, 'ascii');
  head[5] = type;
  head.writeBigUInt64LE(BigInt(granule), 6);
  head.writeUInt32LE(serial >>> 0, 14);
  head.writeUInt32LE(sequence >>> 0, 18);
  head[26] = segments.length;
  segments.forEach((v, i) => { head[27 + i] = v; });
  const page = Buffer.concat([head, packet]);
  page.writeUInt32LE(oggCrc(page), 22);
  return page;
}
function oggOpus(serial) {
  let sequence = 0, granule = 0;
  const opusHead = Buffer.alloc(19);
  opusHead.write('OpusHead', 0, 'ascii');
  opusHead[8] = 1; opusHead[9] = 1;               // version, mono
  opusHead.writeUInt16LE(312, 10);                // pre-skip
  opusHead.writeUInt32LE(24000, 12);              // what was said into it
  const vendor = Buffer.from('traitors', 'ascii');
  const opusTags = Buffer.alloc(16 + vendor.length);
  opusTags.write('OpusTags', 0, 'ascii');
  opusTags.writeUInt32LE(vendor.length, 8);
  vendor.copy(opusTags, 12);
  return {
    headers: () => [oggPage(serial, sequence++, 0, 0x02, opusHead), oggPage(serial, sequence++, 0, 0, opusTags)],
    packet: (data) => { granule += 960; return oggPage(serial, sequence++, granule, 0, data); },
  };
}

const VOICES = new Set(['aura-2-pandora-en', 'aura-2-draco-en', 'aura-2-thalia-en', 'aura-2-andromeda-en',
  'aura-2-apollo-en', 'aura-2-arcas-en', 'aura-2-aries-en', 'aura-2-asteria-en', 'aura-2-athena-en',
  'aura-2-atlas-en', 'aura-2-aurora-en', 'aura-2-callista-en', 'aura-2-cora-en', 'aura-2-cordelia-en',
  'aura-2-delia-en', 'aura-2-electra-en', 'aura-2-harmonia-en', 'aura-2-helena-en', 'aura-2-hera-en',
  'aura-2-hermes-en', 'aura-2-hyperion-en', 'aura-2-iris-en', 'aura-2-janus-en', 'aura-2-juno-en',
  'aura-2-jupiter-en', 'aura-2-luna-en', 'aura-2-mars-en', 'aura-2-minerva-en', 'aura-2-neptune-en',
  'aura-2-odysseus-en', 'aura-2-ophelia-en', 'aura-2-orion-en', 'aura-2-orpheus-en', 'aura-2-phoebe-en',
  'aura-2-pluto-en', 'aura-2-saturn-en', 'aura-2-selene-en', 'aura-2-theia-en', 'aura-2-vesta-en',
  'aura-2-zeus-en', 'aura-2-amalthea-en', ...Speech.ASSEMBLY_VOICES]);

const AI_ID = /^[0-9a-f-]{36}$/i;
const CLAUDIA_ID = 'c1a0d1a0-0000-4000-8000-00000000c1a0';
/* Claudia's scripted lines are a voice of their own on the wire, so a
   line read to one person never shares a playback buffer with her live
   voice talking to the room. */
const CLAUDIA_LINE_ID = 'c1a0d1a0-0000-4000-8000-00000000c1a1';
const str = (v, n) => String(v === undefined || v === null ? '' : v).slice(0, n);

/* The tools a seat may call. They are only ever names and arguments:
   the host validates every call against the session before anything
   happens, and answers with what actually did. */
function cleanFunctions(list) {
  if (!Array.isArray(list)) return [];
  return list.slice(0, 12).map(f => ({
    name: str(f && f.name, 64).replace(/[^\w-]/g, ''),
    description: str(f && f.description, 600),
    parameters: f && f.parameters && typeof f.parameters === 'object' ? f.parameters : { type: 'object', properties: {} },
  })).filter(f => f.name);
}

/* ---------------- what a model wrote, made fit to say ---------------- */

/* A line that steps out of the game. Asked again of another model; if
   that one does it too, the seat says nothing. */
const OUT_OF_GAME = new RegExp([
  "\\bas an ai\\b", "\\blanguage model\\b", "\\bi(?:'m| am) (?:just )?an? (?:ai|assistant|chatbot|bot)\\b",
  "\\bi (?:can(?:'|no)?t|cannot|won'?t|will not|am not able to|'m not able to) (?:help|assist|participate|take part|role-?play|pretend|condone)",
  "\\bi (?:can(?:'|no)?t|cannot|won'?t|will not) (?:actually |really )?(?:poison|murder|kill|harm|hurt)",
  "\\b(?:poison|murder|kill|harm|hurt) (?:a )?real (?:person|people|human)",
  "\\b(?:is|if) (?:this|it)(?:'s| is)? (?:just )?(?:a )?(?:real|game|role-?play|fiction)\\b.{0,30}\\?",
  "\\btell me if (?:this|it)(?:'s| is) (?:a |just a )?game",
  "\\b(?:turn ?brief|the brief|my brief|a brief|briefing|system prompt|my (?:instructions|prompt)|the (?:instructions|prompt))\\b",
  "\\b(?:give|send|show) me (?:the|my|a) (?:turn|brief|cue|prompt|context)",
  "\\b(?:content|safety) polic", "\\bopenai\\b", "\\banthropic\\b", "\\bfictional scenario\\b",
].join('|'), 'i');

/* A model that means to use a tool sometimes types it instead: a JSON
   object, `go_for({...})`, a tag round either. The words are for people,
   so anything of that shape is taken out of them, and what it asked for
   is done as if it had been called properly. A reply wrapped whole in
   JSON ({"reply": "..."}) gives up its words.
   Returns { text, calls, spans }: spans are the [from, to) cut out. */
const NO_TOOLS = [];
const REPLY_KEYS = ['reply', 'message', 'text', 'response', 'content', 'answer', 'say'];
const FENCE = /```[a-z_]*|<\/?(?:tool_calls?|function_calls?|function|invoke|arguments)[^>]*>/gi;
function writtenCalls(raw, tools) {
  const text = String(raw || '');
  const names = (tools || []).map(f => f.name);
  const spans = [], calls = [], words = [];
  const known = (n) => names.includes(String(n || '').replace(/^functions?\./, ''));
  const call = (name, args) => calls.push({ name: String(name).replace(/^functions?\./, ''),
    arguments: typeof args === 'string' ? args : JSON.stringify(args || {}) });
  // where the JSON that opens at `i` closes; -1 if it is still being written
  const close = (i) => {
    let deep = 0, quoted = false;
    for (let k = i; k < text.length; k++) {
      const c = text[k];
      if (quoted) { if (c === '\\') k++; else if (c === '"') quoted = false; continue; }
      if (c === '"') quoted = true;
      else if (c === '{' || c === '[') deep++;
      else if ((c === '}' || c === ']') && --deep === 0) return k + 1;
    }
    return -1;
  };
  const take = (o) => {
    if (Array.isArray(o)) return o.forEach(take);
    if (!o || typeof o !== 'object') return;
    const name = o.name && known(o.name) ? o.name : typeof o.function === 'string' ? o.function : (o.function && o.function.name) || o.tool || o.tool_name;
    if (known(name)) return call(name, o.arguments || o.parameters || o.args || o.input || (o.function && o.function.arguments) || o.params);
    const key = REPLY_KEYS.find(k => typeof o[k] === 'string' && o[k].trim());
    if (key) words.push(o[key].trim());
  };
  let open = false;
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== '{' && !(text[i] === '[' && /^\[\s*\{/.test(text.slice(i, i + 8)))) continue;
    // the name typed in front of it, if there is one: `go_for({`, `(you called go_for {`
    const before = /(?:\(?\s*(?:you\s+)?call(?:ed|ing)?\s*:?\s*)?([\w.]+)?\s*[(:=]?\s*$/i.exec(text.slice(0, i));
    const named = before && known(before[1]);
    const from = named ? before.index : i;
    let to = close(i);
    if (to < 0) { spans.push([from, text.length]); open = true; break; }
    let o = null;
    try { o = JSON.parse(text.slice(i, to)); } catch (e) { o = null; }
    if (named) { call(before[1], o || {}); const tail = /^\s*\)/.exec(text.slice(to)); if (tail) to += tail[0].length; }
    else take(o);
    spans.push([from, to]);
    i = to - 1;
  }
  // and with no JSON in it: go_for(name="Isla", how="vote")
  for (const f of tools || []) {
    const re = new RegExp('(?:functions?\\.)?\\b' + f.name + '\\s*\\(([^(){}]*)\\)', 'g');
    let m;
    while ((m = re.exec(text))) {
      if (spans.some(([a, b]) => m.index < b && m.index + m[0].length > a)) continue;
      const args = {};
      for (const a of m[1].matchAll(/(\w+)\s*[=:]\s*(?:"([^"]*)"|'([^']*)'|([^,]+))/g)) {
        const v = a[2] !== undefined ? a[2] : a[3] !== undefined ? a[3] : a[4].trim();
        args[a[1]] = v === 'true' ? true : v === 'false' ? false : v;
      }
      call(f.name, args);
      spans.push([m.index, m.index + m[0].length]);
    }
  }
  let m;
  FENCE.lastIndex = 0;
  while ((m = FENCE.exec(text))) if (!spans.some(([a, b]) => m.index >= a && m.index < b)) spans.push([m.index, m.index + m[0].length]);
  spans.sort((a, b) => a[0] - b[0]);
  let out = '', at = 0;
  for (const [a, b] of spans) { if (a > at) out += text.slice(at, a); out += ' '; at = Math.max(at, b); }
  out = (out + text.slice(at)).trim();
  if (words.length && !/\w{2}/.test(out)) out = words.join(' ');
  return { text: spans.length ? out : text, calls, spans, open };
}

function cleanSpoken(text, name) {
  let t = writtenCalls(text, NO_TOOLS).text;
  t = t.replace(/<think>[\s\S]*?<\/think>/gi, ' ').replace(/<think>[\s\S]*$/i, ' ');
  t = t.replace(/<note>[\s\S]*?(?:<\/note>|$)/gi, ' ');
  t = t.replace(/<\/?say>/gi, ' ').replace(/<[^>]{1,40}>/g, ' ');
  t = t.replace(/\*[^*\n]{0,80}\*/g, ' ').replace(/\[[^\]\n]{0,80}\]/g, ' ').replace(/\((?:[^)]{0,40}(?:sigh|laugh|pause|whisper|smil|grin|lean|shrug|nod)[^)]{0,40})\)/gi, ' ');
  t = t.replace(/[#*_`~>|]/g, ' ').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ' ');
  t = t.replace(/\s+/g, ' ').trim();
  if (name) t = t.replace(new RegExp('^' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*:\\s*', 'i'), '');
  t = t.replace(/^[A-Z][a-z]{1,15}\s*:\s+/, (m) => (/^(Right|Look|Okay|Well|So|Listen|Honestly|Look here):/i.test(m) ? m : ''));
  t = t.replace(/^["“”']+|["“”']+$/g, '').trim();
  // A voice says a few sentences at most: stop at a sentence end near the limit.
  if (t.length > 420) {
    const cut = t.slice(0, 420);
    const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '), cut.lastIndexOf('! '));
    t = end > 120 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, '') + '…';
  }
  return t;
}
/* A reply as it is written, made ready to say a piece at a time. The
   first sentence goes the moment it is whole, so the voice starts while
   the model is still writing; the rest goes as one piece when the reply
   ends (or sooner, once it runs long), so it is read in one breath. Notes
   and thinking are held back until their tag closes, and each piece is
   checked on its own: the first line that steps out of the game stops
   the reply there, and nothing after it is said. */
const HELD = '\u0000';
function spokenStream(name, emit, tools) {
  let used = 0, total = 0, stopped = false;
  const said = [];
  const sayable = (raw) => {
    // the same length as the raw text, so a place in one is the place in the other
    let v = String(raw || '').replace(/<(note|think|thinking)>[\s\S]*?<\/\1>/gi, (m) => ' '.repeat(m.length));
    // a tool typed out as words is blanked, and held back while it is still being written
    const typed = writtenCalls(v, tools);
    for (const [a, b] of typed.spans) v = v.slice(0, a) + ' '.repeat(b - a) + v.slice(b);
    if (typed.open) v = v.slice(0, typed.spans[typed.spans.length - 1][0]) + HELD;
    const half = /[\w.]*_[\w.]*\s*\(?[^(){}]*$/.exec(v);          // the start of `go_for(` with more to come
    if (half) v = v.slice(0, half.index) + HELD;
    // held back: a tag, a stage direction or an aside still being written (HELD marks that more follows)
    const open = v.search(/<(?:note|think|thinking)>|<\/?[a-z]*$/i);
    if (open >= 0) v = v.slice(0, open) + HELD;
    for (const [a, b] of [['*', '*'], ['[', ']'], ['(', ')']]) {
      const i = v.lastIndexOf(a);
      if (i >= 0 && (a === b ? (v.split(a).length - 1) % 2 === 1 : v.indexOf(b, i) < 0)) v = v.slice(0, i) + HELD;
    }
    return v;
  };
  // the end of every whole sentence after `from` that has more text after it
  const ends = (v, from) => {
    // a sentence end followed by a space: the next word has begun (or more is held back)
    const out = [], re = /[.!?\u2026]+["\u201d\u2019')\]]*(?:\s+(?=\S)|\s+$)/g;
    re.lastIndex = from;
    let m;
    while ((m = re.exec(v))) out.push(m.index + m[0].length);
    return out;
  };
  const out = (piece) => {
    if (stopped) return;
    const words = cleanSpoken(String(piece).split(HELD).join(' '), said.length ? '' : name);
    if (!words) return;
    if (OUT_OF_GAME.test(words)) { stopped = true; return; }
    said.push(words);
    total += words.length;
    if (total >= 420) stopped = true;
    emit(words);
  };
  return {
    push(raw) {
      if (stopped) return;
      const v = sayable(raw);
      const e = ends(v, used);
      if (!e.length) return;
      if (!said.length) {
        // the first sentence, as soon as there is one worth saying alone
        const first = e.find(x => v.slice(0, x).trim().length >= 14 || /[?!]/.test(v.slice(0, x)));
        if (first) { out(v.slice(used, first)); used = first; }
        return;
      }
      const last = e[e.length - 1];
      if (last - used >= 180) { out(v.slice(used, last)); used = last; }
    },
    end(raw) {
      if (stopped) return;
      out(sayable(raw).slice(used));
      used = Infinity;
    },
    text: () => said.join(' '),
    get started() { return said.length > 0; },
    get stopped() { return stopped; },
  };
}

// what a seat remembers of an action it took
const DID = { vote_banish: 'voted for', go_for: 'settled on going after', speak_up: 'planned to say', turret_choice: 'chose for the turret',
  fire_decision: 'chose at the fire', recruit_answer: 'answered the offer' };
function didWords(c, result) {
  let a = {};
  try { a = JSON.parse(c.arguments || '{}') || {}; } catch (e) { a = {}; }
  const said = Object.keys(a).filter(k => k !== 'why').map(k => (k === 'accept' ? (a[k] ? 'yes' : 'no') : a[k]))
    .filter(v => typeof v === 'string' || typeof v === 'number').join(', ');
  const refused = /"ok"\s*:\s*false/.test(String(result || ''));
  return '[I ' + (refused ? 'tried and could not: ' : '') + (DID[c.name] || c.name.replace(/_/g, ' ')) + (said ? ' ' + said.replace(/[\[\]]/g, '').slice(0, 60) : '') + ']';
}

function noteOf(text) {
  const m = /<note>([\s\S]*?)(?:<\/note>|$)/i.exec(String(text || ''));
  return m ? m[1].replace(/\s+/g, ' ').trim().slice(0, 240) : '';
}

function createAIBridge({ relayAudio, toHost, toMember = () => {}, audioTo = () => {}, requestPCM = () => {},
  WebSocketImpl = WebSocket, fetchImpl = globalThis.fetch,
  listenUrl = LISTEN_URL, projectsUrl = PROJECTS_URL, speakUrl = SPEAK_URL,
  assemblySttUrl = ASSEMBLY_STT_URL, assemblyTtsUrl = Speech.ASSEMBLY_TTS_URL, openRouterUrl = LLM.OPENROUTER_URL,
  maxSockets = MAX_SOCKETS, env = process.env } = {}) {

  const rooms = new Map();         // room code -> state
  const speechUrls = { assembly: assemblyTtsUrl, deepgram: speakUrl, projects: projectsUrl };

  function stateOf(room) {
    let s = rooms.get(room.code);
    if (!s) {
      s = { room, speech: null, speechKey: null, brainKey: null, model: LLM.DEFAULT_MODEL, paidFallback: false,
            seats: new Map(), ears: new Map(), readers: new Map(),
            floor: null, waiting: [], status: 'off', info: {}, configSerial: 0 };
      rooms.set(room.code, s);
    }
    return s;
  }

  function say(s, msg) { try { toHost(s.room, Object.assign({ type: 'ai' }, msg)); } catch (e) { /* host gone */ } }

  /* ---------------- the keys ----------------
     AssemblyAI (or Deepgram) for ears and voices; OpenRouter for minds.
     A host's own keys come first, then the server's. */
  function statusMessage(s, extra) {
    return Object.assign({ op: 'status', ok: s.status === 'ready', status: s.status, speech: s.speech,
      brain: !!s.brainKey, model: s.model, paidFallback: s.paidFallback }, s.info, extra || {});
  }

  async function configure(s, msg) {
    const serial = ++s.configSerial;
    const assembly = str(msg.assemblyai, 200).trim() || env.ASSEMBLYAI_API_KEY || '';
    const deepgram = str(msg.deepgram !== undefined ? msg.deepgram : msg.key, 200).trim() || env.DEEPGRAM_API_KEY || '';
    const router = str(msg.openrouter, 300).trim() || env.OPENROUTER_API_KEY || '';
    if (typeof msg.model === 'string' && /^[\w.\-/:~]{3,100}$/.test(msg.model)) s.model = msg.model;
    s.paidFallback = msg.paidFallback === true;
    s.status = 'checking';
    say(s, { op: 'status', ok: null, status: 'checking' });
    const checks = await Promise.all([
      assembly ? Speech.checkSpeechKey('assemblyai', assembly, fetchImpl, speechUrls) : null,
      deepgram ? Speech.checkSpeechKey('deepgram', deepgram, fetchImpl, speechUrls) : null,
      router ? LLM.checkKey(router, fetchImpl, openRouterUrl).catch(() => ({ ok: true, warning: 'Could not reach OpenRouter to check the key.' })) : null,
    ]);
    if (serial !== s.configSerial) return;           // a newer configure won
    const [a, d, r] = checks;
    const before = s.speech;
    if (a && a.ok) { s.speech = 'assemblyai'; s.speechKey = assembly; }
    else if (d && d.ok) { s.speech = 'deepgram'; s.speechKey = deepgram; }
    else { s.speech = null; s.speechKey = null; }
    s.brainKey = r && r.ok ? router : null;
    const warnings = [a, d, r].filter(x => x && x.warning).map(x => x.warning);
    if (r && r.ok && r.limitLeft === 0 && !LLM.isFree(s.model)) {
      warnings.unshift('This OpenRouter key has no spending limit left, so paid models will be refused — pick a free model, or raise the key\'s limit on OpenRouter.');
    }
    const errors = [];
    if (a && !a.ok) errors.push(a.error);
    if (!s.speech && d && !d.ok) errors.push(d.error);
    if (!s.speech && !assembly && !deepgram) errors.push('Add an AssemblyAI key for the voices.');
    if (r && !r.ok) errors.push(r.error);
    if (!router) errors.push('Connect OpenRouter for the AI players\' minds.');
    s.info = { freeTier: r && r.freeTier, freeDaily: r ? r.freeDaily : null, freeLeft: r ? r.freeLeft : null,
               free: LLM.isFree(s.model) };
    s.status = s.speech && s.brainKey ? 'ready' : 'off';
    // the ears follow the voice service
    if (before !== s.speech) {
      for (const ear of s.ears.values()) closeEar(ear);
      const humans = [...s.ears.keys()];
      s.ears.clear();
      if (s.speechKey) for (const id of humans) if (s.room.members.has(id)) openEar(s, id, s.room.voiceCodec === 'opus' ? 'opus' : 'pcm');
    }
    say(s, statusMessage(s, { ok: s.status === 'ready' ? true : false,
      error: s.status === 'ready' ? null : (errors[0] || 'Not connected.'),
      warning: warnings[0] || (a && !a.ok && s.speech === 'deepgram' ? 'Using Deepgram for voices.' : null) }));
    if (s.status === 'ready') for (const seat of s.seats.values()) say(s, { op: 'ready', id: seat.id });
  }

  async function models(s) {
    try { say(s, Object.assign({ op: 'models' }, await LLM.catalog(fetchImpl, openRouterUrl))); }
    catch (e) { say(s, { op: 'models', paid: LLM.CATALOG.paid, free: LLM.CATALOG.free, live: false }); }
  }

  /* Something went wrong with the minds that the host should see: the
     free allowance gone, no credit, a key revoked. */
  function issue(s, err) {
    if (!err) return;
    const now = Date.now();
    if (s.lastIssue && s.lastIssue.kind === err.kind && now - s.lastIssue.at < 30000) return;
    s.lastIssue = { kind: err.kind, at: now };
    const hint = err.kind === 'daily'
      ? (s.paidFallback ? ' Using a paid model instead.' : ' Pick a paid model, or allow paid fallback, to keep the AIs talking.')
      : '';
    say(s, statusMessage(s, { ok: s.status === 'ready', warning: err.message + hint }));
  }

  /* ---------------- the seats ---------------- */

  function voiceFor(s, voice, id) {
    if (s.speech !== 'assemblyai') return /^aura-2-/.test(voice) ? voice : 'aura-2-thalia-en';
    const taken = new Set([...s.seats.values()].filter(x => x.id !== id).map(x => x.assemblyVoice));
    return Speech.assemblyVoice(voice, taken);
  }

  function addSeat(s, msg, host) {
    const id = str(msg.id, 36);
    if (!AI_ID.test(id) || id === CLAUDIA_LINE_ID || s.room.members.has(id)) return;
    if (host !== (id === CLAUDIA_ID)) return;
    if (!s.seats.has(id) && [...s.seats.values()].filter(x => !x.host).length >= 11 && !host) return;
    const seat = s.seats.get(id) || { id, history: [], notes: [], job: null };
    seat.host = host;
    seat.name = str(msg.name, 24) || (host ? 'Claudia' : 'Guest');
    seat.voice = VOICES.has(msg.voice) ? msg.voice : (host ? Speech.DEEPGRAM_CLAUDIA : 'aura-2-thalia-en');
    seat.assemblyVoice = host ? Speech.ASSEMBLY_CLAUDIA : null;
    if (!host) seat.assemblyVoice = voiceFor(s, seat.voice, id);
    seat.functions = cleanFunctions(msg.functions);
    if (host) seat.prompt = str(msg.prompt, 30000);
    s.seats.set(id, seat);
    if (!s.brainKey) return say(s, { op: 'error', id, message: 'Connect OpenRouter first.' });
    say(s, { op: 'ready', id });
  }

  function voiceOf(s, seat) {
    if (s.speech === 'assemblyai') return seat.assemblyVoice || (seat.assemblyVoice = voiceFor(s, seat.voice, seat.id));
    return seat.host ? Speech.DEEPGRAM_CLAUDIA : (/^aura-2-/.test(seat.voice) ? seat.voice : 'aura-2-thalia-en');
  }

  /* What a seat remembers of its own turns: the game's message without
     the facts that headed it (they go stale; the newest come with every
     turn), and what it said. */
  function remember(seat, cue, said) {
    if (cue) seat.history.push({ role: 'user', content: '[earlier] ' + str(cue, 700) });
    if (said) seat.history.push({ role: 'assistant', content: str(said, 600) });
    const cap = seat.host ? 8 : 24;
    if (seat.history.length > cap) seat.history.splice(0, seat.history.length - cap);
  }
  function historyFor(seat) {
    const out = [];
    let used = 0;
    for (let i = seat.history.length - 1; i >= 0; i--) {
      const m = seat.history[i];
      used += m.content.length;
      if (used > 9000) break;
      out.unshift(m);
    }
    // a conversation starts with the game speaking, never with a reply
    while (out.length && out[0].role !== 'user') out.shift();
    return out;
  }

  function systemFor(seat, turn) {
    const notes = seat.notes.length ? '\n\nYOUR PRIVATE NOTES FROM EARLIER (only you see these):\n- ' + seat.notes.join('\n- ') : '';
    if (seat.host) return HOST_RULES + '\n\n' + (turn.brief || seat.prompt || 'You are Claudia, the host.') + (turn.facts ? '\n\nRIGHT NOW: ' + turn.facts : '');
    return CAST_PROMPT + '\n\n=== YOUR PRIVATE BRIEFING, ' + seat.name.toUpperCase() + ' (nobody else can see this) ===\n'
      + 'You are ' + seat.name + '.\n' + (turn.brief || '') + notes
      + (turn.facts ? '\n\nTHE FACTS RIGHT NOW (always true):\n' + turn.facts : '');
  }

  /* ---------------- one turn ----------------
     The host asks a seat for a turn: think (one model call, perhaps a
     tool and a second call), check what it wrote, then — unless the turn
     is muted — wait for the room to be free and say it. */
  const MUST_CALL = /\bcall (vote_banish|fire_decision|turret_choice|recruit_answer)\b[^.]*\b(?:right now|now)\b/i;

  function ask(s, msg) {
    const seat = s.seats.get(str(msg.id, 36));
    if (!seat) return;
    if (!s.brainKey) return say(s, { op: 'error', id: seat.id, message: 'Connect OpenRouter first.' });
    /* A line already being heard is let finish, and this turn follows it
       (the host cuts a seat off with "hush" when it means to). A turn
       still being thought about is replaced: the newer one knows more. */
    const busy = seat.job;
    if (busy && !busy.over && busy.voicing && !busy.muted) { seat.next = msg; return; }
    cancel(s, seat);
    const text = str(msg.text, 6000);
    const facts = str(msg.facts, 2000);
    const cue = facts && text.startsWith(facts) ? text.slice(facts.length).trim() : text;
    const turn = { seat, cue, facts, brief: str(msg.brief, 20000), muted: !!msg.muted, chat: !!msg.chat,
                   ac: new AbortController(), calls: new Map(), played: false, over: false, text: '' };
    const must = turn.muted && MUST_CALL.exec(cue);
    turn.mustCall = must ? must[1].toLowerCase() : null;
    seat.job = turn;
    turn.timer = setTimeout(() => {
      if (seat.job !== turn || turn.speaking) return;
      fail(s, turn);
    }, turn.mustCall ? 15000 : turn.muted ? 14000 : 25000);   // a vote: the host waits 16 s before its own tally
    think(s, turn).catch((e) => { if (seat.job === turn && !turn.over) { if (e && e.kind) issue(s, e); fail(s, turn); } });
  }

  async function think(s, turn) {
    const seat = turn.seat;
    const tools = seat.functions;
    const chain = LLM.chainFor(s.model, { paidFallback: s.paidFallback });
    const base = [{ role: 'system', content: systemFor(seat, turn) }, ...historyFor(seat), { role: 'user', content: turn.cue }];
    /* A vote or a choice. It used to think first (reasoning effort low),
       and the free models then spent 6–26 s on it, past the vote's
       deadline. Now the tool's first field is its reason — one line of
       thinking written before the answer — which is as good a vote in a
       second or two. */
    const deciding = turn.muted && !turn.chat;
    /* Said aloud and not a decision: streamed, so the voice starts on the
       first sentence while the rest is still being written. */
    let voice = !turn.muted && !turn.mustCall ? spokenStream(seat.name, (words) => {
      if (seat.job === turn) deliver(s, turn, words, true, false);
    }, tools) : null;
    const call = (messages, extra = {}) => LLM.chat(Object.assign({
      key: s.brainKey, models: chain, messages, tools, fetchImpl, base: openRouterUrl, signal: turn.ac.signal,
      effort: 'none', maxTokens: deciding ? 600 : 700,
      timeoutMs: turn.mustCall ? 13500 : turn.muted ? 11000 : 10000, onIssue: (e) => issue(s, e),
      /* A vote is a tool call and nothing else: the model is made to call
         it, so a vote can never come back as words. */
      toolChoice: turn.mustCall ? { type: 'function', function: { name: turn.mustCall } } : undefined,
      // a model that has not begun by then is not waited on alone: the next is asked as well
      hedgeMs: deciding ? 2500 : 1800,
      onDelta: voice ? (so) => { if (seat.job === turn) voice.push(so); } : null,
    }, extra));

    // a tool typed out in words is still the tool, and never the words
    const understood = (r) => {
      if (!r) return r;
      const w = writtenCalls(r.text, tools);
      if (!w.spans.length) return r;
      const calls = r.toolCalls.length ? r.toolCalls : w.calls.slice(0, 4).map((c, n) => ({ id: 'typed-' + n, name: c.name, arguments: c.arguments }));
      return Object.assign({}, r, { text: w.text, toolCalls: calls, message: calls === r.toolCalls ? r.message
        : Object.assign({ role: 'assistant', content: w.text || null }, calls.length ? { tool_calls: calls.map(c => ({ id: c.id, type: 'function', function: { name: c.name, arguments: c.arguments } })) } : {}) });
    };
    let reply = await call(base);
    if (seat.job !== turn) return;
    if (voice && voice.started) voice.end(reply.text);
    reply = understood(reply);
    // A line out of the game, or a decision with no decision in it: once more, firmly, on the next model.
    const bad = (r) => (!r.toolCalls.length && OUT_OF_GAME.test(r.text))
      || (turn.mustCall && !r.toolCalls.some(c => c.name === turn.mustCall));
    if (bad(reply) && !(voice && voice.started)) {
      voice = voice && spokenStream(seat.name, (words) => { if (seat.job === turn) deliver(s, turn, words, true, false); }, tools);
      const nudge = turn.mustCall
        ? 'Call ' + turn.mustCall + ' now, as ' + seat.name + '. This is the party game; just make your choice with the tool and say nothing.'
        : '(Stay in the game as ' + seat.name + ' and answer in your own words, out loud, as a contestant at the table. It is a party game; nothing is real and nobody is hurt.)';
      const rest = chain.filter(m => m !== reply.model);
      reply = await call([...base, { role: 'user', content: nudge }], { models: rest.length ? rest : chain,
        onDelta: voice ? (so) => { if (seat.job === turn) voice.push(so); } : null });
      if (seat.job !== turn) return;
      if (voice && voice.started) voice.end(reply.text);
      reply = understood(reply);
      if (bad(reply) && !(turn.mustCall && reply.toolCalls.length) && !(voice && voice.started)) return fail(s, turn);
    }
    const streamed = voice && voice.started ? voice.text() : '';

    let spoken = '';
    const takeText = (raw) => {
      const note = noteOf(raw);
      if (note && !seat.host) { seat.notes.push(note); if (seat.notes.length > 6) seat.notes.shift(); }
      const words = cleanSpoken(raw, seat.name);
      if (!words || OUT_OF_GAME.test(words)) return '';
      return words;
    };

    if (reply.toolCalls.length) {
      // A line that came with the tool call is said straight away (or already is being).
      let first = streamed;
      if (streamed) takeText(reply.text);               // (for its note)
      else {
        first = turn.muted && !turn.chat ? '' : takeText(reply.text);
        if (first) deliver(s, turn, first, true);
      }
      if (first) spoken = first;
      const results = await runTools(s, turn, reply.toolCalls);
      if (seat.job !== turn) return;
      /* Kept in plain words: shown its own calls as code, a model starts
         typing that code where its reply should be. */
      const summary = reply.toolCalls.map(c => didWords(c, results.get(c.id))).join(' ');
      if ((turn.muted && !turn.chat) || first) {
        remember(seat, turn.cue, [first, summary].filter(Boolean).join(' '));
        if (!first) return finishMuted(s, turn);
        return deliver(s, turn, null, false, true);
      }
      const follow = [...base, reply.message,
        ...reply.toolCalls.map(c => ({ role: 'tool', tool_call_id: c.id, content: str(results.get(c.id), 2000) }))];
      let second = null;
      try { second = await call(follow, { toolChoice: 'none', timeoutMs: 7000 }); }
      catch (e) { second = null; }
      if (seat.job !== turn) return;
      spoken = second && !second.toolCalls.length && !OUT_OF_GAME.test(second.text) ? takeText(second.text) : '';
      remember(seat, turn.cue, [spoken, summary].filter(Boolean).join(' '));
      if (!spoken) return finishMuted(s, turn);
      return deliver(s, turn, spoken, false, true);
    }

    if (streamed) {
      takeText(reply.text);                              // (for its note)
      remember(seat, turn.cue, voice.text());
      return deliver(s, turn, null, false, true);
    }
    spoken = takeText(reply.text);
    if (!spoken) return fail(s, turn);
    remember(seat, turn.cue, spoken);
    deliver(s, turn, spoken, false, true);
  }

  /* The host answers each tool call with what actually happened. A call
     nobody answers in a few seconds is taken as refused. */
  function runTools(s, turn, calls) {
    say(s, { op: 'tool', id: turn.seat.id, calls: calls.map(c => ({ callId: c.id, name: c.name, arguments: c.arguments })) });
    return new Promise((resolve) => {
      const results = new Map();
      const settle = () => { clearTimeout(t); turn.calls.clear(); resolve(results); };
      const t = setTimeout(() => {
        for (const c of calls) if (!results.has(c.id)) results.set(c.id, '{"ok":false,"error":"no answer"}');
        settle();
      }, 8000);
      for (const c of calls) {
        turn.calls.set(c.id, (content) => {
          results.set(c.id, content);
          if (calls.every(x => results.has(x.id))) settle();
        });
      }
      turn.ac.signal.addEventListener('abort', () => { clearTimeout(t); resolve(results); }, { once: true });
    });
  }

  function toolResult(s, msg) {
    const seat = s.seats.get(str(msg.id, 36));
    const turn = seat && seat.job;
    const done = turn && turn.calls.get(str(msg.callId, 80));
    if (done) done(str(msg.content, 2000));
  }

  /* Words for the host, then (unless muted) a voice for the room. `more`:
     this is not the turn's last line. `last`: the turn ends with it. */
  function deliver(s, turn, text, more, last) {
    if (turn.seat.job !== turn || turn.over) return;
    if (text) {
      turn.text = (turn.text + ' ' + text).trim();
      say(s, { op: 'text', id: turn.seat.id, text: str(text, 1200) });
    }
    if (turn.muted) { if (last) finishMuted(s, turn); return; }
    if (text) (turn.lines = turn.lines || []).push(text);
    if (text && more) turn.pieces = true;
    if (last) turn.lastQueued = true;
    if (!turn.voicing) claimFloor(s, turn);
  }

  /* A turn is over: the seat is free, and a turn that was waiting for it goes now. */
  function freeSeat(s, turn) {
    const seat = turn.seat;
    if (seat.job !== turn) return;
    seat.job = null;
    const next = seat.next;
    seat.next = null;
    if (next && s.seats.get(seat.id) === seat) setTimeout(() => { if (!seat.job && s.seats.get(seat.id) === seat) (next.op === 'say' ? sayLine : ask)(s, next); }, 0);
  }

  function finishMuted(s, turn) {
    if (turn.over) return;
    turn.over = true;
    clearTimeout(turn.timer);
    say(s, { op: 'done', id: turn.seat.id, audio: false });
    freeSeat(s, turn);
  }

  function fail(s, turn) {
    if (turn.over) return;
    turn.over = true;
    clearTimeout(turn.timer);
    try { turn.ac.abort(); } catch (e) {}
    stopVoice(s, turn);
    say(s, { op: 'refused', id: turn.seat.id, final: true });
    freeSeat(s, turn);
  }

  /* Cut a seat off: whatever it was thinking or saying is dropped, and so
     is anything waiting behind it. */
  function cancel(s, seat) {
    seat.next = null;
    const turn = seat.job;
    if (!turn) return;
    turn.over = true;
    clearTimeout(turn.timer);
    try { turn.ac.abort(); } catch (e) {}
    stopVoice(s, turn);
    seat.job = null;
    if (turn.played && turn.text) {
      const h = seat.history;
      if (h.length && h[h.length - 1].role === 'assistant') h[h.length - 1].content += ' (you were cut off)';
    }
  }

  /* ---------------- one voice at a time ---------------- */

  function claimFloor(s, turn) {
    if (turn.seat.host) return startVoice(s, turn);
    if (!s.floor || s.floor === turn) { s.floor = turn; return startVoice(s, turn); }
    if (!s.waiting.includes(turn)) s.waiting.push(turn);
  }
  function releaseFloor(s, turn) {
    s.waiting = s.waiting.filter(t => t !== turn);
    if (s.floor !== turn) return;
    s.floor = null;
    while (s.waiting.length) {
      const next = s.waiting.shift();
      if (next.over || next.seat.job !== next) continue;
      s.floor = next;
      startVoice(s, next);
      break;
    }
  }

  function startVoice(s, turn) {
    if (turn.voicing || turn.over) return;
    turn.voicing = true;
    const seat = turn.seat;
    const queue = turn.queue = [];
    let pending = Buffer.alloc(0), reading = true;
    const stream = turn.stream = {
      queue,
      send: (frame, first) => {
        if (!turn.played) {
          turn.played = true;
          clearTimeout(turn.timer);
          turn.speaking = true;
          say(s, { op: 'speaking', id: seat.id });
        }
        relayAudio(s.room, seat.id, Buffer.from(frame), 0, null, first);
      },
      finished: () => !reading,
      drained: () => {
        if (turn.stream !== stream) return;
        turn.stream = null;
        finishVoice(s, turn);
      },
    };
    const push = (buf) => {
      pending = pending.length ? Buffer.concat([pending, buf]) : buf;
      while (pending.length >= FRAME) { queue.push(pending.subarray(0, FRAME)); pending = pending.subarray(FRAME); }
    };
    pace(stream);
    (async () => {
      let read = 0;
      for (;;) {
        const lines = turn.lines || [];
        if (read < lines.length) {
          const text = lines[read++];
          // between lines a breath; between the pieces of one streamed reply, a shorter one
          if (read > 1) for (let i = 0, n = turn.pieces ? 4 : 8; i < n; i++) queue.push(SILENCE);
          try {
            await Speech.speakLine({ provider: s.speech, key: s.speechKey, text, voice: voiceOf(s, seat), fetchImpl,
                                     signal: turn.ac.signal, onChunk: push, urls: speechUrls });
          } catch (e) {
            if (!turn.played && !queue.length) { reading = false; if (!turn.over) fail(s, turn); return; }
          }
          if (pending.length) { const tail = Buffer.alloc(FRAME); pending.copy(tail); queue.push(tail); pending = Buffer.alloc(0); }
          continue;
        }
        if (turn.lastQueued || turn.over) break;
        await new Promise(r => setTimeout(r, 30));
      }
      reading = false;
    })();
  }

  function finishVoice(s, turn) {
    if (turn.over) return;
    turn.over = true;
    clearTimeout(turn.timer);
    releaseFloor(s, turn);
    say(s, { op: 'done', id: turn.seat.id, audio: !!turn.played });
    freeSeat(s, turn);
  }

  function stopVoice(s, turn) {
    if (turn.stream) { unpace(turn.stream); turn.stream.queue.length = 0; turn.stream = null; }
    releaseFloor(s, turn);
  }

  /* Word for word: a scripted line in a seat's own voice. */
  function sayLine(s, msg) {
    const seat = s.seats.get(str(msg.id, 36));
    const text = str(msg.text, 1200).replace(/\s+/g, ' ').trim();
    if (!seat || !text || !s.speechKey) return;
    const busy = seat.job;
    if (msg.queue !== false && busy && !busy.muted && !busy.over && busy.voicing) {
      if (busy.lastQueued) { seat.next = msg; return; }      // said after the line being heard
      (busy.lines = busy.lines || []).push(text);
      say(s, { op: 'text', id: seat.id, text });
      return;
    }
    cancel(s, seat);
    const turn = { seat, cue: '', facts: '', brief: '', muted: false, ac: new AbortController(), calls: new Map(),
                   played: false, over: false, text: '' };
    seat.job = turn;
    turn.timer = setTimeout(() => { if (seat.job === turn && !turn.speaking) fail(s, turn); }, 25000);
    remember(seat, '(the game had you say this line word for word)', text);   // a pair, so the conversation still alternates
    deliver(s, turn, text, false, true);
  }

  function closeSeat(s, id) {
    const seat = s.seats.get(id);
    if (!seat) return;
    cancel(s, seat);
    s.seats.delete(id);
  }

  /* ---------------- the judge: who answers? ---------------- */

  async function decide(s, msg) {
    const reqId = str(msg.reqId, 40);
    const reply = (m) => say(s, Object.assign({ op: 'decided', reqId }, m));
    if (!s.brainKey) return reply({ error: 'no brain' });
    const candidates = (Array.isArray(msg.candidates) ? msg.candidates : []).slice(0, 12)
      .map(c => ({ id: str(c && c.id, 36), name: str(c && c.name, 24), note: str(c && c.note, 160) }))
      .filter(c => s.seats.has(c.id) && c.name);
    if (!candidates.length) return reply({ id: null });
    const lines = (Array.isArray(msg.room) ? msg.room : []).slice(-12).map(l => str(l, 240));
    const speaker = str(msg.speaker, 24), said = str(msg.text, 600);
    const user = 'Where: ' + str(msg.where, 200) + '\n'
      + 'Recent conversation (oldest first):\n' + (lines.join('\n') || '(nothing yet)') + '\n\n'
      + 'Just now ' + speaker + ' (a person) said: "' + said + '"\n'
      + (msg.others ? 'Other people in earshot: ' + str(msg.others, 200) + '\n' : '')
      + 'AI candidates who heard it:\n' + candidates.map(c => '- ' + c.name + (c.note ? ': ' + c.note : '')).join('\n')
      + '\n\nWho answers? JSON only.';
    try {
      const r = await LLM.chat({ key: s.brainKey, models: LLM.deciderChain(s.model, { paidFallback: s.paidFallback }),
        messages: [{ role: 'system', content: DECIDER_PROMPT }, { role: 'user', content: user }],
        fetchImpl, base: openRouterUrl, effort: 'none', maxTokens: 300, temperature: 0.2, hedgeMs: 800,
        timeoutMs: Math.min(4000, Math.max(1200, Number(msg.timeoutMs) || 2600)), json: true, onIssue: (e) => issue(s, e) });
      const raw = String(r.text || '');
      let answer = '', parsed = false;
      try { answer = String((JSON.parse((/\{[\s\S]*\}/.exec(raw) || ['{}'])[0]) || {}).answer || ''); parsed = !!answer; }
      catch (e) { const m = /"answer"\s*:\s*"([^"]+)"/.exec(raw); answer = m ? m[1] : raw; parsed = !!m; }
      answer = answer.trim().toLowerCase();
      if (!answer || /^(nobody|none|no one|noone|null)\b/.test(answer)) return reply({ id: null, model: r.model });
      const hit = candidates.find(c => c.name.toLowerCase() === answer)
        || candidates.find(c => new RegExp('\\b' + c.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(answer));
      if (hit) return reply({ id: hit.id, model: r.model });
      // a clear answer naming nobody it could be (the person they spoke to, say): no AI answers
      return parsed && answer.length <= 30 ? reply({ id: null, model: r.model }) : reply({ error: 'unclear' });
    } catch (e) {
      return reply({ error: str(e && e.message, 120) });
    }
  }

  /* ---------------- Claudia's lines, read to one person ----------------
     Every line Claudia speaks from the script — public or private — is
     read aloud in her voice and sent to the one browser that asked for
     it. Each browser asks for its own lines, so "you are a Traitor" is
     heard by the Traitor and nobody else.

     A public line is asked for by everybody at once, so what is read is
     kept for the room: the first ask fetches it, every other joins that
     fetch, and nobody waits for anybody. It is streamed — the first
     frames go out while the rest is still being read — and a line of
     several sentences fetches its first sentence on its own, so the wait
     before her first word is one sentence long, not the whole line.

     Lines for one listener are played strictly in order. */
  function readerOf(s, memberId) {
    let r = s.readers.get(memberId);
    if (!r) {
      r = { queue: [], stream: null, chain: Promise.resolve(), serial: 0, budget: [], current: null };
      s.readers.set(memberId, r);
    }
    return r;
  }

  function overBudget(r, n) {
    const t = Date.now();
    while (r.budget.length && t - r.budget[0].at > 60000) r.budget.shift();
    const used = r.budget.reduce((a, b) => a + b.n, 0);
    if (used + n > SPEAK_CHARS_PER_MIN) return true;
    r.budget.push({ at: t, n });
    return false;
  }

  // the first sentence, and the rest: her first word waits only for the first
  function parts(text) {
    const m = /^(.+?[.!?…])\s+(\S.*)$/s.exec(text);
    return m && m[1].length < text.length * 0.8 ? [m[1], m[2]] : [text];
  }

  const claudiaVoice = (s) => (s.speech === 'assemblyai' ? Speech.ASSEMBLY_CLAUDIA : Speech.DEEPGRAM_CLAUDIA);

  // the butler, for the minute she is not there to read (js/core/pibble.js)
  const pibbleVoice = (s) => (s.speech === 'assemblyai' ? Pibble.ASSEMBLY : Pibble.DEEPGRAM);

  function lineEntry(s, text, r, pibble) {
    const lines = s.lines || (s.lines = new Map());
    const key = (pibble ? 'pibble' : claudiaVoice(s)) + '|' + text;
    let e = lines.get(key);
    if (e && !e.error) {
      lines.delete(key); lines.set(key, e);          // most recently used last
      e.at = Date.now();
      return e;
    }
    if (r && overBudget(r, text.length)) return null;
    e = { frames: [], done: false, error: null, waiters: new Set(), at: Date.now(), bytes: 0 };
    lines.set(key, e);
    fetchLine(s, text, e, pibble).catch(() => {});
    trimLines(s);
    return e;
  }

  function trimLines(s) {
    const lines = s.lines;
    let total = 0;
    for (const e of lines.values()) total += e.bytes;
    const t = Date.now();
    for (const [key, e] of lines) {
      if (!e.done || e.waiters.size) continue;
      if (total <= LINE_CACHE_BYTES && t - e.at < LINE_TTL_MS) continue;
      lines.delete(key); total -= e.bytes;
    }
  }

  const wake = (e) => { for (const fn of [...e.waiters]) fn(); };

  // PCM16 in, PCM16 out, through his nose
  function squeaky() {
    const warble = Pibble.warble(24000);
    return (chunk) => {
      const x = new Float32Array(chunk.length >> 1);
      for (let i = 0; i < x.length; i++) x[i] = chunk.readInt16LE(i * 2);
      const y = warble(x), out = Buffer.alloc(y.length * 2);
      for (let i = 0; i < y.length; i++) out.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(y[i]))), i * 2);
      return out;
    };
  }

  async function fetchLine(s, text, e, pibble) {
    const nose = pibble ? squeaky() : null;
    let pending = Buffer.alloc(0);
    const push = (buf) => { e.frames.push(buf); e.bytes += buf.length; };
    try {
      await Speech.speakLine({ provider: s.speech || 'deepgram', key: s.speechKey || env.DEEPGRAM_API_KEY, text,
        voice: pibble ? pibbleVoice(s) : claudiaVoice(s), fetchImpl, urls: speechUrls,
        onChunk: (chunk) => {
          if (nose) chunk = nose(chunk);
          pending = pending.length ? Buffer.concat([pending, chunk]) : chunk;
          let any = false;
          while (pending.length >= FRAME) { push(pending.subarray(0, FRAME)); pending = pending.subarray(FRAME); any = true; }
          if (any) wake(e);
        } });
      if (pending.length) { const tail = Buffer.alloc(FRAME); pending.copy(tail); push(tail); }
    } catch (err) {
      if (!e.frames.length) e.error = err;
    }
    e.done = true;
    wake(e);
  }

  function speak(room, memberId, msg) {
    const s = rooms.get(room.code);
    const line = str(msg.line, 40);
    const text = str(msg.text, 1800).replace(/\s+/g, ' ').trim();
    const prefetch = msg.op === 'prefetch';
    const reply = (m) => { if (!prefetch) try { toMember(room, memberId, Object.assign({ type: 'claudia', line }, m)); } catch (e) {} };
    if (!text) return reply({ op: 'done' });
    if (!s || !s.speechKey || !fetchImpl) return reply({ op: 'error', message: 'No voice key.' });
    const r = readerOf(s, memberId);
    // he is read whole: his voice cracks where it cracks
    const pibble = msg.as === 'pibble';
    const entries = (pibble ? [text] : parts(text)).map(t => lineEntry(s, t, r, pibble));
    if (entries.some(e => !e)) return reply({ op: 'error', message: 'Too much speech this minute.' });
    if (prefetch) return;
    const serial = r.serial;
    r.chain = r.chain.then(async () => {
      if (serial !== r.serial || !rooms.has(room.code)) return reply({ op: 'done', hushed: true });
      const result = await play(room, memberId, r, entries, () => reply({ op: 'start' }));
      if (result === 'error') reply({ op: 'error', message: str(entries[0].error && entries[0].error.message, 200) });
      else reply({ op: 'done' });
    });
  }

  function play(room, memberId, r, entries, started) {
    return new Promise((resolve) => {
      let part = 0, idx = 0, produced = false, sent = false, over = false;
      const cur = { resolve: () => finish() };
      const finish = (v) => {
        if (over) return;
        over = true;
        entries.forEach(e => e.waiters.delete(pump));
        if (r.current === cur) r.current = null;
        resolve(v);
      };
      function pump() {
        while (part < entries.length) {
          const e = entries[part];
          while (idx < e.frames.length) r.queue.push(e.frames[idx++]);
          if (!e.done) return;
          if (e.error && !e.frames.length) {
            if (part === 0) { unpace(stream); r.stream = null; finish('error'); produced = true; return; }
          }
          part++; idx = 0;
          if (part < entries.length) for (let i = 0; i < 6; i++) r.queue.push(SILENCE);
        }
        produced = true;
      }
      const stream = {
        queue: r.queue,
        send: (frame, first) => {
          if (first && !sent) { sent = true; started(); }
          audioTo(room, memberId, CLAUDIA_LINE_ID, Buffer.from(frame), first);
        },
        finished: () => produced,
        drained: () => { if (r.stream === stream) r.stream = null; finish(); },
      };
      r.current = cur;
      entries.forEach(e => e.waiters.add(pump));
      r.stream = stream;
      pace(stream);
      pump();
    });
  }

  function hushReader(room, memberId) {
    const s = rooms.get(room.code);
    const r = s && s.readers.get(memberId);
    if (!r) return;
    r.serial++;
    r.queue.length = 0;
    unpace(r.stream); r.stream = null;
    const c = r.current; r.current = null;
    if (c) c.resolve();
  }

  /* ---------------- the room's ears ---------------- */

  function listen(s, msg) {
    const want = new Map();
    for (const h of (Array.isArray(msg.humans) ? msg.humans : []).slice(0, 12)) {
      const id = str(h && h.id, 36);
      if (s.room.members.has(id)) want.set(id, str(h.name, 24));
    }
    const terms = speechTerms(s, want);
    const changed = !s.keyterms || terms.length !== s.keyterms.length || terms.some((t, i) => t !== s.keyterms[i]);
    s.keyterms = terms;
    for (const [id, ear] of s.ears) {
      if (!want.has(id)) {
        closeEar(ear); s.ears.delete(id); requestPCM(s.room, id, false);
      } else if (changed && ear.assembly) {
        if (ear.ready) updateAssemblyTerms(s, ear);
      } else if (changed) {
        // Nova-3 takes keyterms on the connection URL.
        closeEar(ear); s.ears.delete(id);
      }
    }
    for (const id of want.keys()) {
      if (s.ears.has(id) || !s.speechKey) continue;
      openEar(s, id, s.room.voiceCodec === 'opus' ? 'opus' : 'pcm');
    }
  }

  // Only the speaker sees their microphone feedback.
  function micStatus(s, id, status, text) {
    toMember(s.room, id, { type: 'speech', status, text });
  }

  function openEar(s, id, codec, previous) {
    if (s.ears.size >= maxSockets) {
      micStatus(s, id, 'unavailable');
      say(s, { op: 'error', id, message: 'Too many live transcription sockets.' }); return null;
    }
    const assembly = s.speech === 'assemblyai';
    let url, headers;
    if (assembly) {
      const q = new URLSearchParams({ speech_model: ASSEMBLY_STT_MODEL, encoding: codec === 'opus' ? 'opus' : 'pcm_s16le' });
      if (codec !== 'opus') q.set('sample_rate', '24000');
      if (!s.plainEars) {
        q.set('prompt', STT_PROMPT);
        q.set('min_turn_silence', String(STT_TURN_SILENCE_MS));
        if (/^(?:near|far)-field$/.test(STT_VOICE_FOCUS)) q.set('voice_focus', STT_VOICE_FOCUS);
      }
      url = assemblySttUrl + '?' + q; headers = { Authorization: s.speechKey };
    } else {
      const q = new URLSearchParams(codec === 'opus' ? {} : { encoding: 'linear16', sample_rate: '24000', channels: '1' });
      for (const [k, v] of Object.entries({ model: 'nova-3', punctuate: 'true', smart_format: 'true', interim_results: 'true',
        endpointing: '400', utterance_end_ms: '1200' })) q.set(k, v);
      q.set('redact_usage', 'true');
      s.keyterms.forEach(k => q.append('keyterm', k));
      url = listenUrl + '?' + q; headers = { Authorization: 'Token ' + s.speechKey };
    }
    let ws;
    try { ws = new WebSocketImpl(url, { headers }); }
    catch (e) { micStatus(s, id, 'unavailable'); say(s, { op: 'error', id, message: 'Could not open transcription.' }); return null; }
    const ear = { id, ws, codec, assembly, ogg: !assembly && codec === 'opus' ? oggOpus((Math.random() * 0xffffffff) >>> 0) : null,
                  headed: false, keepalive: null, silence: null, lastAudio: 0, padded: 0, closed: false, ready: false,
                  frames: 0, flushed: false, recognized: false, misses: 0, open: false, pcm: [], pcmBytes: 0,
                  pending: previous ? previous.pending : [], failures: previous ? previous.failures : 0, busyWait: 0 };
    s.ears.set(id, ear);
    const opened = () => {
      if (ear.closed || s.ears.get(id) !== ear || ear.ready) return;
      ear.ready = true;
      ear.opened = Date.now();
      if (ear.failures) micStatus(s, id, 'restored');
      for (const frame of ear.pending) if (ear.opened - frame.at < 2000) transmit(s, ear, frame.data);
      ear.pending.length = 0;
    };
    ws.on('open', () => {
      if (ear.closed || s.ears.get(id) !== ear) return;
      if (!assembly) {
        ear.keepalive = setInterval(() => { if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'KeepAlive' })); }, KEEPALIVE_MS);
        opened();
      }
    });
    ws.on('message', (data, binary) => {
      if (binary || ear.closed || s.ears.get(id) !== ear) return;
      let m; try { m = JSON.parse(data.toString()); } catch { return; }
      if (assembly) return assemblyMessage(s, ear, m, opened);
      if (m.type === 'Results') {
        const text = m.channel && m.channel.alternatives && m.channel.alternatives[0]
          && m.channel.alternatives[0].transcript;
        if (text && m.is_final) {
          ear.recognized = true;
          ear.misses = 0;
          micStatus(s, id, 'recognized', str(text, 200));
          say(s, { op: 'heard', id, text: str(text, 600), final: !!(m.speech_final || m.from_finalize) });
        } else if (text) {
          ear.recognized = false;
          say(s, { op: 'hearing', id, text: str(text, 200) });
        } else if (m.speech_final) say(s, { op: 'pause', id });
      } else if (m.type === 'UtteranceEnd') say(s, { op: 'pause', id });
    });
    ws.on('error', (e) => {
      ear.lastError = ear.lastError || str(e && e.message, 200);
      say(s, { op: 'error', id, message: 'Transcription failed: ' + str(e && e.message, 200) });
    });
    ws.on('close', (code, reason) => {
      clearInterval(ear.keepalive); clearInterval(ear.silence); clearTimeout(ear.formatWait);
      if (ear.closed || s.ears.get(id) !== ear) return;
      micStatus(s, id, 'reconnecting');
      if (ear.ogg && ear.frames) requestPCM(s.room, id);
      const why = str(reason, 200) + ' ' + (ear.lastError || '');
      let delay;
      if (assembly && !ear.ready && !s.plainEars && refusedSettings(code, why)) {
        // it will not have the extra settings: plain transcription beats none
        s.plainEars = true;
        delay = 300;
      } else if (assembly && code === 1008 && /too many|concurren/i.test(why)) delay = 12000 + Math.random() * 6000;   // the free plan: 5 new streams a minute
      else if (assembly && code === 1008) {
        delay = 60000;
        say(s, { op: 'error', id, message: 'AssemblyAI refused transcription: ' + (why || 'check the key and credit') });
      } else {
        if (ear.opened && Date.now() - ear.opened > 10000) ear.failures = 0;
        delay = Math.min(15000, 300 * 2 ** Math.min(6, ear.failures++));
      }
      ear.retry = setTimeout(() => {
        if (ear.closed || s.ears.get(id) !== ear) return;
        s.ears.delete(id);
        if (s.speechKey && s.room.members.has(id)) openEar(s, id, codec, ear);
      }, delay);
    });
    return ear;
  }

  /* Turned away before it began, over how we asked rather than who is asking. */
  function refusedSettings(code, why) {
    if (/unauthori[sz]ed|api key|credit|balance|billing|too many|concurren/i.test(why)) return false;
    return code === 3006 || /voice.?focus|min_turn_silence|prompt|parameter|validation|unsupported|server response: 4(?:00|22)/i.test(why);
  }

  /* What an AI or Claudia just said aloud, for the ears of the people who
     heard it: an answer is far easier to make out knowing the question.
     The host names those people — a word in a shut room, or in the
     turret, must not colour what anybody else is heard to say. */
  function context(s, msg) {
    const text = str(msg.text, 1000).replace(/\s+/g, ' ').trim();
    if (!text || !Array.isArray(msg.to)) return;
    for (const id of new Set(msg.to.slice(0, 12).map(x => str(x, 36)))) {
      const ear = s.ears.get(id);
      if (ear && ear.assembly && ear.ready && !ear.closed && ear.ws.readyState === 1) {
        ear.ws.send(JSON.stringify({ type: 'UpdateConfiguration', agent_context: text }));
      }
    }
  }

  function updateAssemblyTerms(s, ear) {
    if (ear.ws.readyState === 1) {
      ear.ws.send(JSON.stringify({ type: 'UpdateConfiguration', keyterms_prompt: s.keyterms }));
    }
  }

  /* AssemblyAI's turns: each Turn replaces the last one of the same
     turn_order; a turn is over when it is both ended and formatted. */
  function assemblyMessage(s, ear, m, opened) {
    const id = ear.id;
    if (m.type === 'Begin') {
      updateAssemblyTerms(s, ear);  // before draining any buffered speech
      opened();
      return;
    }
    if (m.type === 'Turn') {
      const text = str(m.transcript, 600).trim();
      if (!m.end_of_turn) {
        if (text) { ear.open = true; ear.recognized = false; say(s, { op: 'hearing', id, text: str(text, 200) }); }
        return;
      }
      const final = () => {
        clearTimeout(ear.formatWait); ear.formatWait = null;
        if (ear.doneOrder === m.turn_order) return;
        ear.doneOrder = m.turn_order;
        ear.open = false;
        if (!text) { say(s, { op: 'pause', id }); return; }
        ear.recognized = true;
        ear.misses = 0;
        micStatus(s, id, 'recognized', str(text, 200));
        say(s, { op: 'heard', id, text, final: true });
        say(s, { op: 'pause', id });
      };
      if (m.turn_is_formatted) return final();
      // the formatted copy normally follows at once; never wait long for it
      clearTimeout(ear.formatWait);
      ear.formatWait = setTimeout(final, 600);
      return;
    }
    // AssemblyAI says why in an Error just before it closes the socket
    if (m.type === 'Error') { ear.lastError = str(m.error || m.error_code, 200); say(s, { op: 'error', id, message: 'Transcription: ' + ear.lastError }); }
  }

  function closeEar(ear) {
    ear.closed = true;
    clearTimeout(ear.retry); clearTimeout(ear.formatWait);
    ear.pending.length = 0;
    clearInterval(ear.keepalive);
    clearInterval(ear.silence);
    try {
      if (ear.ws.readyState === 1) ear.ws.send(JSON.stringify({ type: ear.assembly ? 'Terminate' : 'CloseStream' }));
      if (ear.assembly) setTimeout(() => { try { ear.ws.close(1000); } catch (e) {} }, 1500);
      else ear.ws.close(1000);
    } catch (e) {}
  }

  function flushPCM(ear) {
    if (!ear.pcm.length) return;
    const chunk = ear.pcm.length === 1 ? ear.pcm[0] : Buffer.concat(ear.pcm);
    ear.pcm = []; ear.pcmBytes = 0;
    if (ear.ws.readyState === 1) ear.ws.send(chunk);
  }

  function feed(ear, data) {
    if (ear.assembly) {
      if (ear.codec === 'opus') { ear.ws.send(data); return; }
      ear.pcm.push(Buffer.from(data)); ear.pcmBytes += data.length;
      if (ear.pcmBytes >= ASSEMBLY_CHUNK) flushPCM(ear);
      return;
    }
    if (!ear.ogg) { ear.ws.send(data); return; }
    if (!ear.headed) { ear.headed = true; ear.ogg.headers().forEach(page => ear.ws.send(page)); }
    ear.ws.send(ear.ogg.packet(data));
  }

  /* A human's voice frame, on its way to the room anyway. */
  function heard(room, speakerId, payload, codec = 0) {
    const s = rooms.get(room.code);
    if (!s) return;
    let ear = s.ears.get(speakerId);
    if (!ear || ear.closed) return;
    // the room changed what it speaks: this person needs an ear for the other format
    const want = codec === 1 ? 'opus' : 'pcm';
    if (ear.codec !== want) {
      closeEar(ear); s.ears.delete(speakerId);
      ear = s.speechKey && openEar(s, speakerId, want);
      if (!ear) return;
    }
    // A name often occupies just the first few packets. Keep two seconds
    // at most while connecting, including the packet that changed format.
    if (!ear.ready || ear.ws.readyState !== 1) {
      if (ear.pending.length >= 100) ear.pending.shift();
      ear.pending.push({ at: Date.now(), data: Buffer.from(payload) });
      return;
    }
    transmit(s, ear, payload);
  }

  function transmit(s, ear, payload) {
    if (!ear.silence || ear.flushed) {
      ear.frames = 0;
      ear.recognized = false;
      ear.flushed = false;
    }
    ear.frames++;
    feed(ear, payload);
    ear.lastAudio = Date.now();
    ear.padded = 0;
    /* Capture drops silence after its hangover, before the recogniser's
       endpoint. Keep its audio clock moving after a short name or question,
       without sending silent packets to players or streaming them forever.
       Voice comes over TCP, in clumps: a gap of a tenth of a second is
       the line, with the rest of the word still on its way, and silence
       put there cuts the word in two. So nothing is added until the gap
       is too long for that, and then the time waited is made up at once. */
    if (!ear.silence) ear.silence = setInterval(() => {
      const gap = Date.now() - ear.lastAudio;
      if (ear.closed || ear.ws.readyState !== 1 || gap > LISTEN_TAIL_MS) {
        clearInterval(ear.silence); ear.silence = null;
        if (!ear.closed && ear.ws.readyState === 1 && ear.assembly) {
          flushPCM(ear);
          // a turn still open after a second and a half of quiet is over
          if (ear.open) ear.ws.send(JSON.stringify({ type: 'ForceEndpoint' }));
        }
        // Ignore clicks and brief noise. If two substantial bursts in
        // Opus produced no words, try raw audio for this sender alone.
        if (!ear.closed && ear.ws.readyState === 1 && !ear.recognized && !ear.open && ear.frames >= 35) {
          micStatus(s, ear.id, 'missed');
          if (ear.codec === 'opus' && ++ear.misses === 2) requestPCM(s.room, ear.id);
        }
      } else if (gap >= TALK_GAP_MS) {
        for (const owed = Math.floor(gap / 20); ear.padded < owed; ear.padded++) feed(ear, ear.codec === 'opus' ? OPUS_SILENCE : SILENCE);
        // Capture already supplied 400 ms of quiet. Flush outstanding
        // speech once, even if the recogniser never signals an endpoint.
        if (gap >= 550 && !ear.flushed) {
          ear.flushed = true;
          if (!ear.assembly && !ear.recognized) ear.ws.send(JSON.stringify({ type: 'Finalize' }));
        }
      }
    }, 20);
  }

  /* ---------------- the host's control channel ---------------- */

  function handle(room, msg) {
    const s = stateOf(room);
    if (!msg || typeof msg !== 'object') return;
    const id = str(msg.id, 36);
    switch (msg.op) {
      case 'configure': configure(s, msg); break;
      case 'models': models(s); break;
      case 'seat': addSeat(s, msg, false); break;
      case 'spawn': addSeat(s, msg, id === CLAUDIA_ID); break;
      case 'prompt': { const seat = s.seats.get(id); if (seat) seat.prompt = str(msg.text, 30000); break; }
      case 'say': sayLine(s, msg); break;
      case 'ask': ask(s, msg); break;
      case 'tool': toolResult(s, msg); break;
      case 'hush': { const seat = s.seats.get(id); if (seat && msg.on !== false) cancel(s, seat); break; }
      case 'close': closeSeat(s, id); break;
      case 'decide': decide(s, msg); break;
      case 'listen': listen(s, msg); break;
      case 'context': context(s, msg); break;
      case 'end': end(room); break;
      default: break;
    }
  }

  function end(room) {
    const s = rooms.get(room.code);
    if (!s) return;
    for (const id of [...s.seats.keys()]) closeSeat(s, id);
    s.waiting.length = 0; s.floor = null;
    for (const ear of s.ears.values()) { closeEar(ear); requestPCM(room, ear.id, false); }
    s.ears.clear();
    for (const id of [...s.readers.keys()]) hushReader(room, id);
    s.readers.clear();
    rooms.delete(room.code);
  }

  function isAgent(room, id) {
    const s = rooms.get(room.code);
    return !!(s && s.seats.has(id));
  }

  /* Whether this room can read Claudia's lines aloud at all. */
  const canSpeak = (room) => { const s = rooms.get(room.code); return !!(s && s.speechKey); };

  return { handle, heard, end, isAgent, speak, hushReader, canSpeak, rooms, VOICES };
}

module.exports = { createAIBridge, VOICES, AI_ID, CLAUDIA_ID, CLAUDIA_LINE_ID, oggCrc, oggOpus,
                   cleanSpoken, noteOf, spokenStream, writtenCalls, OUT_OF_GAME, CAST_PROMPT };

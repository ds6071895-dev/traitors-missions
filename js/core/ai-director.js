/* ------------------------------------------------------------------
   ai-director.js — who speaks, and when, and what they know.

   The host's browser owns the night and the role table, so it is the
   only place an AI contestant can be given the truth about itself. This
   file is that place. It never decides anything a person could not: an
   AI votes, murders and answers an ultimatum by calling a tool, and the
   tool sends the same action a button would, through the same reducer
   that checks everybody's.

   What each AI voice knows is rebuilt from scratch whenever the night
   moves: its own role (and its partner, if it is a Traitor), everything
   public — who is left, who was murdered, who was banished and what
   they were, the board, the votes — and a transcript of the room with
   every line labelled by who said it. The people's lines come from
   Deepgram transcribing each microphone separately; the AIs' lines come
   from the AIs. A Traitor's turret talk is only ever shown to the other
   Traitor.

   Turn-taking is the part that makes eight voices on one call bearable.
   No AI hears raw audio, so none of them answers on its own; this file
   picks one at a time — whoever was just addressed by name, or whoever
   has said least, usually in a gap the people have left, occasionally
   cutting in. Each voice gets time to start its point before sustained
   human speech can interrupt it. Microphone noise and filler sounds do
   not take the room away from a contestant.

   They play to win: each keeps a read on everybody with its reasons,
   a plan for the phase, the alliances it has made (with people or with
   each other) and what it was told in private — and every turn starts
   with who is still playing and who is gone, because a voice's own
   history still has the dead in it. An AI that asks another a question
   by name gets that one's answer next, for a few exchanges at most.

   AI Claudia speaks the show's own lines word for word, so subtitles and
   voice agree, and judges the open discussions: when everybody has had
   their say and the room has gone quiet, she is asked whether this is
   the moment, and either closes it or turns to whoever has been
   hiding.
------------------------------------------------------------------ */
const AIDirector = (() => {

  // how a banished player's role reads in a prompt: a veiled one is unknown
  const roleWords = (r) => (r === 'traitor' ? 'a TRAITOR' : r === 'veiled' ? 'veiled: role unknown until the end' : 'a Faithful');

  const TICK_MS = 200;
  /* A beat after recognised speech before an AI starts anything. It was
     0.4 s, and a breath in the middle of a sentence is longer than that:
     the AI answered half of what you said and talked over the rest.
     Answering a person waits for `turnGap()`, which reads whether they
     have actually finished. */
  const QUIET_BEFORE_BOT = 1.1;
  const BOT_COOLDOWN = 9;            // an AI does not speak twice in this many seconds
  const TURN_TIMEOUT = 26;           // a reply that never finishes is abandoned
  const CHAT_TIMEOUT = 12;           // ...and a written one sooner: it has no audio to wait for
  const VOTE_DEADLINE = 16;          // seconds before a vote falls back to the seed
  const TRANSCRIPT = 70;             // lines kept in a prompt
  const ECHO_MS = 20000;             // how long an AI's own words can come back through a person's microphone
  const TALK_TOGETHER_MS = 14000;    // two people speaking within this are talking to each other
  const LULL_AMONG_PEOPLE = 0.9;     // give a human conversation a little more room
  const ROOM_TURN_GAP = 3000;        // leave space for people between unprompted comments
  /* An AI mid-sentence is only cut off by somebody who clearly means to
     take over: a couple of seconds in, five real words, a second and a
     half of talking. A laugh, an "mm", a word to the person beside you
     or a bit of its own voice back through a speaker no longer stops it. */
  const SPEECH_GRACE_MS = 2200;     // protected opening, measured from actual audio, not the request
  const INTERRUPT_HOLD_MS = 1500;   // continued human speech, rather than one overlapping word
  const INTERRUPT_WORDS = 5;
  const INTERRUPT_GAP_MS = 1200;    // allow for the recognizer's spacing between interim results
  const CUT_IN_CHECK_MS = 6000;     // one chance per interval, not one roll every clock tick
  const CUT_IN_GAP_MS = 18000;      // leave plenty of human conversation between assertive turns
  /* No cutting in. The user's rule: an AI never starts while a person is
     talking. It waits for the gap, however keen it is. */
  const CUT_IN_CHANCE = 0;
  const VISIT_GAP = 40000;           // occasional job-time approaches, across the whole cast
  const VISIT_PERSON_GAP = 65000;    // do not keep interrupting the same human
  const ASK_FOR_A_WORD = 0.55;       // of those approaches, how many ask to talk in private
  const ASK_ANSWER_MS = 25000;       // how long a "can I have a word?" waits for a yes
  const DISTRUST = 4;                // a read this bad and a Faithful will not be alone with you
  const DISTRUST_TOP = 2.5;          // …or this bad, if you are the one it suspects most

  let active = false;
  let timer = null;
  const offs = [];
  let bots = [];                     // [{ id, name }]
  let claudiaLive = false;
  const lines = [];                  // [{ who, name, text, t, scope }]
  const state = new Map();           // botId -> per-bot bookkeeping
  let speaking = null;               // { id, since } — the one voice that has the room
  let lastHuman = 0;                 // Date.now() a person last spoke
  /* One person talking without a break holds the room, and every AI
     waits for a gap that never comes. Past FLOOR_LIMIT_MS of that, with
     no AI heard in between, one of them breaks in anyway (`breakIn`). */
  const FLOOR_LIMIT_MS = 20000;
  const HOLD_GAP_MS = 4000;          // a pause shorter than this is no room for an AI to answer in
  const holds = new Map();           // person -> { since, last } of their current unbroken run
  let lastBotHeard = 0;              // Date.now() an AI's voice was last coming out of the speakers
  let nextBreakAt = 0;
  let promptDirty = true;
  let judgeAsk = null;               // { at, verdict }
  const unanswered = new Map();     // at most one outstanding question per person
  let heardLast = null;              // { id, name, text, at, named } — a person's words nobody has answered yet
  const asked = new Set();           // one-shot cue keys
  const chronicle = [];              // everything public that has happened, in order — never trimmed
  const voteLog = [];                // [{ day, voter, target }] — every name said aloud
  const humanTalk = [];              // [{ id, at }] — who among the people spoke lately
  let commentOpportunity = 0;
  let lastBotTurn = 0;
  let leaveRoomUntil = 0;
  let nextCutInAt = 0;
  const visitedAt = new Map();
  const asks = new Map();            // humanId -> { bot, at } — an AI asked them for a private word
  const decided = new Map();         // 'bot:human' -> { agree, why, at } — a "follow me" already answered
  const uneasy = new Set();          // 'bot:human' — an AI got away from this person; it remembers
  const queued = new Map();          // botId -> { cue, until } — something to say as soon as it may
  const callbacks = new Set();       // 'day:botId' — who was asked to bring up an earlier day at this table
  const pacts = [];                  // [{ a, b, by, day, broken: null | { by, why, day } }] — alliances, made out loud
  const allyAsks = new Map();        // otherId -> { bot, at } — an AI proposed working together and waits for a yes
  const plans = new Map();           // personId -> { target, day } — who they said aloud they are voting for
  const stances = [];                // [{ day, who, about, kind, ears }] — accusations and defences said aloud
  const memories = new Map();        // botId -> [{ who, text, at }] — what was said to it in private, kept for good
  let pendingAI = null;              // { from, to, text, at, ally } — an AI spoke to another AI, who should answer
  let aiRun = 0;                     // AI-to-AI turns since a person last spoke
  let lastPairAt = 0;                // the last time two AIs at work were given a word with each other
  const pairedToday = new Set();     // 'day:a:b' — pairs that have already had their word today
  let roomRemarks = 0;               // unprompted AI-to-AI remarks in this phase

  /* ---------------- the tools ---------------- */

  const BOT_FUNCTIONS = [
    { name: 'vote_banish', description: 'Write a name on your slate at the round table or the fire. Only when Claudia or the game asks you to vote.',
      parameters: { type: 'object', properties: { name: { type: 'string', description: 'Exactly one of the names you were offered.' },
                                                  overrule: { type: 'boolean', description: 'Wise One only, once per game, at a round table: true makes your name the one banished, whatever everybody else wrote.' } }, required: ['name'] } },
    { name: 'fire_decision', description: 'At the Fire of Truth: end the game, or banish again.',
      parameters: { type: 'object', properties: { choice: { type: 'string', enum: ['end', 'banish'], description: 'end or banish' } }, required: ['choice'] } },
    { name: 'turret_choice', description: 'Traitors only, in the turret at night: who carries tomorrow\'s poison (kind carrier, with a Traitor\'s name), offer a Faithful a seat (kind recruit, with their name), or nothing (kind none).',
      parameters: { type: 'object', properties: { kind: { type: 'string', enum: ['carrier', 'recruit', 'none'], description: 'carrier, recruit or none' },
                                                  name: { type: 'string', description: 'Who, for carrier or recruit.' } }, required: ['kind'] } },
    { name: 'recruit_answer', description: 'Answer the Traitors’ offer of a seat: join them, or refuse and stay Faithful.',
      parameters: { type: 'object', properties: { accept: { type: 'boolean', description: 'true to become a Traitor' } }, required: ['accept'] } },
    { name: 'done_talking', description: 'Say you have said enough at the round table, so the table can move on.',
      parameters: { type: 'object', properties: {} } },
    { name: 'get_away', description: 'By day in the castle only. If you are Faithful and have come to suspect the person you are with is a Traitor, call this to hurry off to where other people are before they can slip you the poison. Make a quick excuse as you go.',
      parameters: { type: 'object', properties: { name: { type: 'string', description: 'Who you are getting away from.' } }, required: ['name'] } },
    { name: 'alliance', description: 'Shake on an alliance once you and another player have both said out loud that you will work together (form), or end one because they betrayed you or you now suspect them (break). Only call it after it was really agreed or broken in the conversation.',
      parameters: { type: 'object', properties: { name: { type: 'string', description: 'The other player.' },
                                                  action: { type: 'string', enum: ['form', 'break'], description: 'form or break' } }, required: ['name', 'action'] } },
  ];
  const CLAUDIA_FUNCTIONS = [
    { name: 'end_discussion', description: 'Call time on the discussion now. Use when everybody has had their say and the room has run out of things to say, at the most dramatic moment.',
      parameters: { type: 'object', properties: {} } },
    { name: 'invite_player', description: 'Turn to a quiet contestant by name and draw them out.',
      parameters: { type: 'object', properties: { name: { type: 'string', description: 'Their name' } }, required: ['name'] } },
    { name: 'keep_going', description: 'Let the discussion run on — there is more to come.',
      parameters: { type: 'object', properties: {} } },
  ];

  const CLAUDIA_VOICE = 'aura-2-pandora-en';     // the same as the lobby's (ai-players.js)

  /* ---------------- lifecycle ---------------- */

  function start() {
    stop();
    const s = Session.state;
    if (!s || !Session.isHost || typeof AI === 'undefined' || !AI.available || !AI.ready) return false;
    bots = s.players.filter(p => p.bot).map(p => ({ id: p.id, name: p.name, voice: p.voice }));
    claudiaLive = !!(s.ai && s.ai.claudia) && !!AI.agent(AI.CLAUDIA);
    if (!bots.length && !claudiaLive) return false;
    active = true;
    lines.length = 0;
    state.clear();
    asked.clear();
    chronicle.length = 0;
    voteLog.length = 0;
    humanTalk.length = 0;
    wordsAt.clear();
    holds.clear();
    lastBotHeard = 0;
    nextBreakAt = 0;
    commentOpportunity = 0;
    lastBotTurn = 0;
    leaveRoomUntil = 0;
    lastHuman = Date.now();
    nextCutInAt = Date.now() + CUT_IN_CHECK_MS;
    lastBanter = 0;
    visitedAt.clear();
    asks.clear();
    decided.clear();
    uneasy.clear();
    queued.clear();
    pacts.length = 0;
    callbacks.clear();
    owed.clear();
    pushedBack.clear();
    thoughtsDone.clear();
    huddles.length = 0;
    soldOut.clear();
    allyAsks.clear();
    plans.clear();
    stances.length = 0;
    memories.clear();
    pendingAI = null;
    aiRun = 0;
    lastPairAt = Date.now();
    pairedToday.clear();
    roomRemarks = 0;
    tableOpened = false;
    claudiaLastBusy = 0;
    speaking = null;
    judgeAsk = null;
    heardLast = null;
    unanswered.clear();
    /* A new night is a new cast. The voices were made in the lobby and
       may have played a whole game since; a prompt update does not wipe
       what they said and heard then, so the old night comes back as
       memories of people and deaths from another game. Each one starts
       this night as a fresh voice with nothing behind it. */
    sentAt.clear();
    for (const b of bots) {
      state.set(b.id, { spoken: 0, last: 0, said: 0, pending: new Map(), turnKey: null });
      if (AI.agent(b.id) && AI.close) AI.close(b.id);
      AI.spawn({ id: b.id, name: b.name, voice: b.voice || 'aura-2-thalia-en',
                 prompt: promptFor(b), functions: BOT_FUNCTIONS });
    }
    if (claudiaLive) {
      if (AI.close) AI.close(AI.CLAUDIA);
      AI.spawn({ id: AI.CLAUDIA, name: 'Claudia', voice: CLAUDIA_VOICE,
                 prompt: claudiaPrompt(), functions: CLAUDIA_FUNCTIONS });
    }
    AI.listen(s.players.filter(p => !p.bot).map(p => ({ id: p.id, name: p.name })));
    offs.push(AI.on('heard', onHeard));
    // the recogniser's "that utterance is over": the person has stopped, not paused
    offs.push(AI.on('pause', (m) => { if (heardLast && heardLast.id === m.id) heardLast.ended = Date.now(); }));
    if (typeof TraitorChat !== 'undefined' && TraitorChat.on) offs.push(TraitorChat.on(onChat));
    chatAsk = null;
    order = null;
    turretOrder = null;
    silentTurns.clear();
    offs.push(AI.on('hearing', (m) => {
      if (!humanSpeaker(m)) return;
      lastHuman = Date.now();
      wordsAt.set(m.id, lastHuman);
      noteHold(m.id);
      interrupt(m.id, m.text);
    }));
    offs.push(AI.on('refused', (m) => {
      if (!m.final || !speaking || speaking.id !== m.id) return;
      /* A turn of its own at the table (its "Why?", its last words) is
         asked again while the floor is still its: given up, it said nothing. */
      const f = Session.state && Session.state.floor;
      if (speaking.firm && f && !f.done && f.playerId === m.id) asked.delete('floor:' + f.playerId + ':' + f.endsAt);
      retryReply();
      speaking.after = null;
      finishTurn(m.id);
    }));
    offs.push(AI.on('text', onText));
    offs.push(AI.on('speaking', (m) => {
      if (m.id === AI.CLAUDIA) { pauseBots(); hostSpeech(true); }
      else if (outOfTurn(m.id)) AI.hush(m.id, true);
      else if (speaking && speaking.id === m.id && speaking.chat) speaking.audioAt = Date.now();
      else if (botSpeechBlocked(Session.state, m.id)) pauseBots();
      else if (speaking && speaking.id === m.id && speaking.audioAt === null) {
        /* The reply took a second or two to write and voice, and a
           person started talking in the meantime: say nothing rather
           than talk over them, and answer them once they stop. */
        if (!speaking.firm && voiceNow(m.id) && wordsNear(m.id)) {
          const origin = speaking.origin;
          AI.hush(m.id, true);
          finishTurn(m.id);
          if (origin && !heardLast) heardLast = Object.assign({}, origin, { at: Date.now() });
          return;
        }
        speaking.audioAt = lastBotHeard = Date.now();
      }
    }));
    offs.push(AI.on('tool', onTool));
    offs.push(AI.on('done', onDone));
    offs.push(AI.on('closed', (m) => {
      if (speaking && speaking.id === m.id) {
        retryReply();
        speaking = null;
        thread = null;
      }
    }));
    offs.push(AI.on('error', (m) => {
      if (m.id === AI.CLAUDIA) hostSpeech(false);
      if (speaking && m.id === speaking.id) { retryReply(); if (m.id !== AI.CLAUDIA && !speaking.chat) AI.hush(m.id, true); speaking = null; }
    }));
    offs.push(Net.on(onNet));
    timer = setInterval(tick, TICK_MS);
    refreshPrompts(true);
    return true;
  }

  function stop() {
    active = false;
    clearInterval(timer);
    timer = null;
    offs.splice(0).forEach(off => { try { off(); } catch (e) {} });
    chatAsk = null;
    turretOrder = null;
    speaking = null;
    lateChat.clear();
    silentTurns.clear();
    thread = null;
  }

  /* ---------------- what each voice knows ---------------- */

  const nameOf = (id) => { const p = Session.playerById(id); return p ? p.name : 'Somebody'; };

  function publicPicture() {
    const s = Session.state;
    const alive = Session.alive().map(p => p.name);
    const out = [];
    out.push('Day ' + (s.day + 1) + '. Phase: ' + phaseWords(s) + '.');
    out.push('Still in the game: ' + alive.join(', ') + '.');
    if (s.murdered.length) out.push('Murdered (all were Faithful): ' + s.murdered.map(m => m.name).join(', ') + '.');
    if (s.banished.length) out.push('Banished: ' + s.banished.map(b => b.name + ' (' + roleWords(b.role) + ')').join(', ') + '.');
    out.push(dealtWords(s) + ' Prize pot: ' + U.money(s.pot) + '.');
    if (s.chores && s.chores.done) {
      out.push('Jobs done round the castle today: '
        + Session.alive().map(p => p.name + ' ' + (s.chores.done[p.id] || 0)).join(', ') + '.');
    }
    if (s.phase === 'tasks') {
      const lead = Session.shieldLeader();
      out.push(lead ? lead.name + ' is leading the jobs, so would win the shield if the bell went now.'
                    : 'Nobody has finished a job yet, so nobody is in line for the shield.');
    } else if (shieldedTonight(s.shield && s.shield.id) && s.phase === 'night') {
      out.push(s.shield.name + ' holds the shield tonight: the poison cannot kill them.');
    }
    const b = s.breakfast;
    if (b && b.day === s.day && b.shielded && (s.phase === 'breakfast' || s.phase === 'table')) {
      out.push('Yesterday the poison went into ' + b.shieldName + ', but they held the shield and survived. Whoever handed them something is the likely Traitor. This is the talk of the morning: argue about it — why would the Traitors go for ' + b.shieldName + '? What did ' + b.shieldName + ' know, or who were they getting close to? And did the Traitors know about the shield and do it on purpose, to look clean?');
    }
    const f = s.finale;
    if (s.wise && s.wise.used) {
      out.push('The Wise One was ' + nameOf(s.wise.used.id) + ', chosen in secret by the Traitors on the first day; they used their one overrule and banished ' + nameOf(s.wise.used.targetId) + '.');
    } else if (s.wise && s.wise.done) {
      out.push('The Traitors secretly chose a Wise One on the first day. Once, at a round table, the Wise One can overrule the vote and banish whoever they name. Nobody but the Traitors and the Wise One knows who it is.');
    }
    // an overrule waiting to be turned is not said: the room learns of it at the last slate
    if (f && f.namesShown && f.namesShown.length) {
      out.push('Votes said aloud so far: ' + f.namesShown.map(v => nameOf(v.playerId) + ' named ' + nameOf(v.targetId)).join('; ') + '.');
    }
    return out.join('\n');
  }

  /* Who is out, and how. A voice's own conversation history is older
     than the game's latest turn and still has the dead in it, talking —
     so this goes with every turn it is asked to take, not only in its
     prompt, and wins over whatever the history says. */
  function goneList(s) {
    const out = [];
    for (const m of s.murdered || []) out.push({ id: m.id, name: m.name, how: 'poisoned on day ' + (m.day + 1) + ', a Faithful' });
    for (const b of s.banished || []) {
      out.push({ id: b.id, name: b.name, how: (b.exposed ? 'exposed' : 'banished') + ' on day ' + (b.day + 1) + ', ' + roleWords(b.role) });
    }
    for (const p of s.players) if (!p.alive && !out.some(x => x.id === p.id)) out.push({ id: p.id, name: p.name, how: 'left the game' });
    return out;
  }
  // Traitors caught or gone who were on this voice's side
  function lostPartners(botId) {
    const s = Session.state;
    return (s.banished || []).filter(x => x.role === 'traitor' && x.id !== botId).map(x => x.name).join(' and ');
  }
  function factsNow(s) {
    const gone = goneList(s);
    return '[Facts right now — trust these over anything earlier in your conversation. Still playing: '
      + Session.alive().map(p => p.name).join(', ') + '.'
      + (gone.length ? ' GONE for good, so they cannot hear you, answer you or be voted for — talk about them, never to them or as if they are still here: '
        + gone.map(g => g.name + ' (' + g.how + ')').join('; ') + '.' : '')
      + ']';
  }

  /* The day's work is found out at breakfast and argued over at the round
     table after it: until breakfast it happened today, after it yesterday. */
  const shieldedTonight = (id) => {
    const s = Session.state;
    return !!id && !!s && !!s.shield && s.shield.id === id && s.shield.day === s.day;
  };

  const beforeBreakfast = () => !!Session.state && (Session.state.phase === 'tasks' || Session.state.phase === 'night');

  /* What the room was told about the count — and so what an AI may
     reason from. A hidden count is told as the range, never the hand. */
  const mostDealt = (s) => (s.dealt !== null && s.dealt !== undefined ? (s.dealt || 1)
    : s.cast && s.cast.count === '1' ? 1 : 2);
  function dealtWords(s) {
    if (s.dealt !== null && s.dealt !== undefined) return 'Traitors dealt at the start: ' + (s.dealt || 1) + '.';
    const none = s.cast && s.cast.none > 0;
    const range = s.cast && s.cast.count === '1' ? 'one' : s.cast && s.cast.count === '2' ? 'two' : 'one or two';
    return 'Traitors dealt at the start: ' + range + (none ? ', or possibly none at all' : '')
      + ' (the host kept the exact number secret).';
  }

  function phaseWords(s) {
    switch (s.phase) {
      case 'hill': return 'the welcome on the estate';
      case 'tasks': return 'the day: everybody is walking round the castle doing little jobs for the pot, and one Traitor is trying to slip poison to a Faithful without being seen';
      case 'night': return 'night — everybody is locked in their rooms; the poison is taking somebody';
      case 'breakfast': return 'breakfast — finding out who was murdered';
      case 'table': return 'the round table, arguing about who poisoned whom and deciding who to banish';
      case 'finale': return 'the final fire — the Fire of Truth';
      default: return s.phase;
    }
  }

  function transcriptFor(botId, traitor, keep) {
    const mine = lines.filter(l => (l.scope !== 'turret' || traitor) && (!l.ears || l.ears.indexOf(botId) >= 0 || l.who === botId))
      .slice(-(keep || TRANSCRIPT));
    if (!mine.length) return '(nobody has said anything yet)';
    // somebody who has gone since said this while they were still here
    const out = (id) => { const p = Session.playerById(id); return !!p && !p.alive; };
    const who = (l) => (l.who === botId ? l.name + ' (you)' : out(l.who) ? l.name + ', since gone' : l.name);
    return mine.map(l => '[' + who(l) + (l.chat ? ', TYPED in the secret Traitors\' chat — never said aloud' : '') + ']: ' + l.text).join('\n');
  }

  /* What was said to this voice when hardly anybody else could hear —
     a word between jobs, behind a door. The transcript forgets; this
     does not, so "you told me on day one you trusted Bo" still lands. */
  function memoriesText(botId) {
    const m = memories.get(botId) || [];
    return m.length ? m.map(x => '- ' + x.text).join('\n') : '(nothing yet)';
  }
  function remember(botId, who, text) {
    if (!isBot(botId)) return;
    const list = memories.get(botId) || [];
    const last = list[list.length - 1];
    // one person's sentence, transcribed in pieces, is one memory
    if (last && last.who === who && who && Date.now() - last.at < 12000 && last.quote) {
      last.quote = (last.quote + ' ' + text).slice(-260);
      last.text = last.head + '"' + last.quote + '"';
      last.at = Date.now();
    } else if (who) {
      const head = 'Day ' + (Session.state.day + 1) + ', in a quiet word, ' + nameOf(who) + ' told you: ';
      const quote = String(text).slice(0, 260);
      list.push({ who, at: Date.now(), head, quote, text: head + '"' + quote + '"' });
    } else list.push({ who: null, at: Date.now(), text: 'Day ' + (Session.state.day + 1) + ': ' + text });
    if (list.length > 30) list.splice(0, list.length - 30);
    memories.set(botId, list);
    promptDirty = true;
  }

  /* What this one contestant saw with their own eyes today, in words. */
  function notesFor(v) {
    const notes = (v && v.notes) || [];
    if (!notes.length) return '(nothing yet)';
    const now = Session.state ? Session.state.day : 0;
    const working = beforeBreakfast();
    return notes.slice(-30).map(n => {
      const when = (n.day === now ? (working ? 'today' : 'yesterday') : 'day ' + (n.day + 1)) + ' at ' + Math.floor(n.t / 60) + ':' + String(n.t % 60).padStart(2, '0');
      const where = typeof Chores !== 'undefined' ? Chores.roomName(n.room) : (n.room || 'somewhere');
      if (n.kind === 'handover') return '- ' + when + ': you saw ' + nameOf(n.a) + ' hand something to ' + nameOf(n.b) + ' in ' + where + '.';
      if (n.kind === 'door') return '- ' + when + ': you saw ' + nameOf(n.who) + (n.shut ? ' shut' : ' open') + ' the door of ' + where + '.';
      const who = (n.ids || []).map(nameOf);
      return '- ' + when + ': you were ' + (n.shut ? 'behind a shut door in ' : 'in ') + where + (who.length ? ' with ' + who.join(', ') : ' alone') + '.';
    }).join('\n');
  }

  /* ---------------- memory and judgement ----------------
     The recent transcript is a window; the chronicle is the whole game.
     Every murder, banishment, exposure and name said aloud is kept in
     order, so on day four an AI can still say "you voted for Kirsty on
     day one and she was Faithful". */
  const STRATEGY_FAITHFUL = [
    'STRATEGY (Faithful): Play to win, not to chat. Remember who voted for whom each round: when a banished player is revealed, the people who pushed them out (if Faithful) or kept protecting them (if Traitor) are your leads.',
    'Check what people claimed against what you saw and against what they said earlier. Whoever was seen handing something to the person found dead at breakfast is the first suspect — but they may claim it was a letter, so ask who else was near the victim. Build a case with names and facts, press the person you suspect with a pointed question, and only change your target for new evidence. Do not vote randomly or just follow the loudest voice, and do not accuse without a reason you can say aloud.',
    'Say your suspicions plainly so the others can act on them, and back up people you trust. Count: how many Traitors could there be, how many have been caught, and who has voted for a Faithful every time. Do not throw your vote away on somebody nobody else suspects when the Faithfuls need to agree on one name. Every contestant at the table — humans and other players alike — is equally likely to be a Traitor; never give someone a free pass or avoid voting for them just because they are active, friendly, or human. At the Fire of Truth, vote to END only when the evidence says every Traitor is gone.',
  ].join(' ');
  const STRATEGY_TRAITOR = [
    'STRATEGY (Traitor): Play to win, and win by blending in. Sound like a worried Faithful. Do not defend your partner too hard or vote with them every time — distance yourself from them sometimes, even vote against them if it saves you.',
    'Steer suspicion onto a sharp or influential Faithful, ideally someone already drawing doubt, with a believable reason from the real events. Follow the room\'s momentum unless it points at your partner, then split it. Stay consistent with everything you have said before — never contradict your earlier claims about where you were — and when accused, answer calmly with specifics and turn it back with a reason.',
    'Notice which Faithfuls keep guessing right: they are the dangerous ones. Never reveal or hint that you are a Traitor.',
    'At round tables and finales, actively plant seeds of doubt: pick one plausible detail from the public conversation, ask a leading question, challenge a convenient explanation, or gently draw another player into your theory — and do not hesitate to frame, cast doubt on, or vote out a human Faithful, especially if they are sharp or leading the room. Dig into their answer on a later turn. Frame uncertain claims as doubts, not invented eyewitness evidence. Build a believable case over several exchanges rather than repeating accusations or revealing secret knowledge.',
  ].join(' ');
  const ALLIANCE_PLAY = [
    'ALLIANCES: anybody — a person or one of the other players — can propose working together, and so can you. An ally compares notes with you, tells you who they are voting for, and has your back when the table turns on you.',
    'Keep your word to an ally unless they give you a real reason not to, and say so to their face if you end it. Remember who broke an alliance with you, and who an ally voted for: an ally who votes against you, or keeps defending somebody who turns out a Traitor, has told you something.',
    'Speak to the other players by name, not only to the people: ask them questions, challenge them, back them up.',
  ].join(' ');

  const PERSONALITIES = [
    'Warm and cheeky: use gentle teasing and make nervous people feel included, then get surprisingly sharp when a story does not add up.',
    'Curious detective: ask specific follow-up questions, enjoy spotting contradictions, and use dry, understated humour.',
    'Playfully competitive: celebrate good deductions, offer a little friendly pushback, and make bold but revisable predictions.',
    'Sociable sceptic: notice how people react, bring quieter people into the chat, and puncture tension with a brief witty observation.',
  ];

  /* THE RECORD: one line per day, kept whole however long the game runs,
     so an AI on day four can still say "you named Kirsty on day one".
     Public only — a sealed day has no names on it, a veiled one no role
     — plus this voice's own alliances, which it was party to. */
  function recordText(botId) {
    const s = Session.state;
    if (!s) return '';
    const out = [];
    const last = s.phase === 'table' || s.phase === 'finale' || s.phase === 'verdict' ? s.day : s.day - 1;
    for (let d = 0; d <= last && d <= s.day; d++) {
      const bits = [];
      const tw = (s.twistsUsed || []).find(t => t.day === d);
      if (tw) bits.push('twist: ' + tw.id);
      for (const m of s.murdered || []) if (m.day === d) bits.push(m.name + ' poisoned');
      const votes = voteLog.filter(v => v.day === d);
      if (tw && tw.id === 'sealed') bits.push('slates sealed — nobody knows who voted for whom');
      else if (votes.length) {
        bits.push('votes: ' + votes.map(v => nameOf(v.voter) + '→' + nameOf(v.target)).join(', '));
        const mine = votes.filter(v => v.target === botId).map(v => nameOf(v.voter));
        if (mine.length) bits.push(mine.join(' and ') + ' wrote YOUR name');
      }
      for (const b of s.banished || []) if (b.day === d) bits.push(b.name + (b.exposed ? ' exposed' : ' banished') + ' (' + roleWords(b.role) + ')');
      for (const p of pacts) {
        if (p.a !== botId && p.b !== botId) continue;
        const other = nameOf(p.a === botId ? p.b : p.a);
        if (p.day === d) bits.push('you allied with ' + other);
        if (p.broken && p.broken.day === d) bits.push('your alliance with ' + other + ' broke');
      }
      if (bits.length) out.push('Day ' + (d + 1) + ': ' + bits.join('; ') + '.');
    }
    return out.join('\n');
  }

  /* At a table after the first, one or two AIs (the seed's choice) are
     asked once to bring up something concrete from an earlier day. More
     than that and every voice sounds like a court stenographer. */
  /* What this AI owes the room: a thing that happened to it that it
     will not let go — a slate with its name on, an ally who voted
     against it, somebody it vouched for revealed a Traitor. Queued as it
     happens (host only), said once, at the next table or breakfast. */
  const owed = new Map();                 // botId -> [{ day, cue }]
  function owe(botId, cue) {
    if (!isBot(botId) || !(Session.playerById(botId) || {}).alive) return;
    const list = owed.get(botId) || [];
    if (list.length < 3) list.push({ day: Session.state ? Session.state.day : 0, cue });
    owed.set(botId, list);
  }
  function owedCue(b, s) {
    if (s.phase !== 'table' && s.phase !== 'breakfast') return '';
    const list = owed.get(b.id);
    if (!list || !list.length) return '';
    const x = list.shift();
    return ' ' + x.cue;
  }

  /* Whom this voice has stood up for out loud, and how that went: the
     record of its own word, so it can stake its game on somebody — and
     answer for it when that somebody turns out a Traitor. */
  function claimsText(botId) {
    const s = Session.state;
    const roleOf = new Map((s.banished || []).map(b => [b.id, b.role]));
    const seen = new Map();
    for (const x of stances) if (x.who === botId && x.kind === 'defend' && !seen.has(x.about)) seen.set(x.about, x.day);
    if (!seen.size) return '(you have not stood up for anybody out loud yet)';
    return [...seen.entries()].map(([id, d]) => {
      const r = roleOf.get(id);
      return 'You stood up for ' + nameOf(id) + ' on day ' + (d + 1)
        + (r === 'traitor' ? ' — and they were a TRAITOR. The room remembers.' : r === 'faithful' ? ' — they were Faithful.' : '.');
    }).join('\n');
  }

  function callbackCue(b, s) {
    if (s.phase !== 'table' || (s.day | 0) < 1) return '';
    const key = s.day + ':' + b.id;
    if (callbacks.has(key)) return '';
    const ids = bots.map(x => x.id).filter(id => (Session.playerById(id) || {}).alive).sort();
    if (!ids.length) return '';
    const h = Math.imul(((s.seed | 0) ^ 0x5ca11) >>> 0, 0x9e3779b1) ^ Math.imul(s.day + 1, 0x85ebca6b);
    const n = ids.length > 3 ? 2 : 1;
    const chosen = new Set();
    for (let k = 0; chosen.size < n && k < 8; k++) chosen.add(ids[((h >>> (k * 3)) >>> 0) % ids.length]);
    if (!chosen.has(b.id)) return '';
    callbacks.add(key);
    return ' This time, bring up one specific thing from an earlier day, by its day number — a vote, an alliance, who was with the dead — from THE RECORD, and ask somebody to answer for it.';
  }

  function chronicleText(keep) {
    if (!chronicle.length) return '(nothing yet — the game has only just begun)';
    const kept = keep ? chronicle.slice(-keep) : chronicle;
    return (kept.length < chronicle.length ? '(…' + (chronicle.length - kept.length) + ' earlier events left out here; the gone list and your read still count them…)\n' : '') + kept.join('\n');
  }

  /* Who looks guilty, from the record: a vote for somebody who turned out
     Faithful is a bad sign, a vote for a Traitor is a good one, and what
     this voice saw with its own eyes counts for more than either. A
     Traitor reads the same table the other way round — the dangerous
     ones are the people who vote correctly. */
  function suspicion(botId, traitor) {
    const s = Session.state;
    const score = new Map(), why = new Map();
    const bump = (id, n, reason) => {
      if (!id || id === botId) return;
      score.set(id, (score.get(id) || 0) + n);
      if (reason) { const w = why.get(id) || []; if (w.indexOf(reason) < 0) w.push(reason); why.set(id, w); }
    };
    const roleOf = new Map((s.banished || []).map(b => [b.id, b.role]));
    const gone = (id) => { const p = Session.playerById(id); return !p || !p.alive; };
    const view = Session.privateView(botId) || {};
    const partners = new Set(view.partners || []);
    for (const v of voteLog) {
      const r = roleOf.get(v.target);
      if (!r || r === 'veiled') continue;
      const right = r === 'traitor', d = ' on day ' + (v.day + 1);
      if (traitor) bump(v.voter, right ? 3 : -1, right ? 'voted out ' + nameOf(v.target) + d + ', a Traitor' : null);
      else bump(v.voter, right ? -2.5 : 3, 'voted for ' + nameOf(v.target) + d + ', who turned out ' + (right ? 'a Traitor' : 'Faithful'));
    }
    // a slate with your own name on it is not forgotten
    for (const v of voteLog) if (v.target === botId) bump(v.voter, traitor ? 0.5 : 1, 'wrote YOUR name on day ' + (v.day + 1));
    /* What people said aloud, once it is known how it turned out: who
       stood up for a Traitor, who hounded a Faithful out. Once per
       person, subject and day, however often they repeated it. */
    const counted = new Set();
    for (const x of stances) {
      if (x.ears && x.ears.indexOf(botId) < 0 && x.who !== botId) continue;
      const k = x.who + ':' + x.about + ':' + x.kind + ':' + x.day;
      if (counted.has(k)) continue;
      counted.add(k);
      const r = roleOf.get(x.about), who = nameOf(x.about);
      if (traitor) {
        if (x.kind === 'accuse' && (x.about === botId || partners.has(x.about))) bump(x.who, 1, 'has been pointing at ' + (x.about === botId ? 'you' : 'your partner ' + who));
        else if (x.kind === 'accuse' && r === 'traitor') bump(x.who, 1, 'saw through ' + who);
      } else if (x.kind === 'defend' && r === 'traitor') bump(x.who, 2, 'stood up for ' + who + ', who turned out a Traitor');
      else if (x.kind === 'accuse' && r === 'faithful') bump(x.who, 1, 'pushed against ' + who + ', who was Faithful');
      else if (x.kind === 'accuse' && r === 'traitor') bump(x.who, -1, 'called out ' + who + ' before they were caught');
      else if (x.kind === 'accuse' && x.about === botId) bump(x.who, 0.5, 'has been pointing at you, and you know you are Faithful');
    }
    if (!traitor) {
      // a hand-over to somebody who was dead by the next breakfast is the one that matters
      const poisoned = new Set((s.murdered || []).map(m => m.id + ':' + m.day));
      for (const n of view.notes || []) {
        if (n.kind === 'handover') {
          const dead = poisoned.has(n.b + ':' + n.day);
          bump(n.a, dead ? 6 : 2, 'you saw them hand something to ' + nameOf(n.b) + ' on day ' + (n.day + 1)
            + (dead ? ', and ' + nameOf(n.b) + ' was poisoned that night' : ''));
          bump(n.b, 0.5);
        }
        // shutting yourself in somewhere is not a crime, but it is noticed
        if (n.kind === 'door' && n.shut) bump(n.who, 0.5, 'shut themselves in ' + roomWords(n.room));
      }
      // somebody it has already run from
      for (const k of uneasy) { const [a, o] = k.split(':'); if (a === botId) bump(o, 3, 'scared you off when you were alone with them'); }
      for (const p of pacts) {
        if (p.a !== botId && p.b !== botId) continue;
        const o = p.a === botId ? p.b : p.a;
        if (!p.broken) bump(o, -1.5, 'your ally since day ' + (p.day + 1));
        else if (p.broken.by === o) bump(o, 3, 'broke your alliance: ' + p.broken.why);
      }
    } else {
      for (const id of partners) { score.set(id, -99); why.set(id, ['your fellow Traitor']); }
    }
    return Session.alive().filter(p => p.id !== botId && !gone(p.id))
      .map(p => ({ id: p.id, name: p.name, score: score.get(p.id) || 0, why: why.get(p.id) || [] }))
      .sort((a, b) => b.score - a.score);
  }

  function readText(botId, traitor) {
    const list = suspicion(botId, traitor);
    if (!list.length) return '(nobody left to judge)';
    return list.map(x => x.name + ' ' + (x.score > 0 ? '+' : '') + Math.round(x.score * 10) / 10
      + (x.why.length ? ' (' + x.why.slice(0, 3).join('; ') + ')' : '')).join(', ')
      + (traitor ? '. (Your partner is safe; the high scores are the Faithfuls who have been getting it right — the dangerous ones.)' : '.');
  }

  /* ---------------- what the room is saying ----------------
     Accusations and defences, picked out of every line said aloud, so
     the read can later say "you stood up for Hamish, and Hamish was a
     Traitor" — and so a voice knows where the room is leaning before
     it votes. Crude, but it only has to be roughly right. */
  const DISTRUST_WORDS = /\b(?:don'?t trust|do not trust|wouldn'?t trust|can'?t trust|not trusting)\b/i;
  const DEFEND_WORDS = /\b(?:trust|innocent|faithful|vouch|believe (?:him|her|them|you)|not (?:a |the )?traitor|isn'?t (?:a |the )?traitor|wasn'?t (?:him|her|them|you)|leave (?:him|her|them|you) alone|on (?:his|her|their|your) side|backing (?:him|her|them|you))\b/i;
  const ACCUSE_WORDS = /\b(?:suspect\w*|suspicious|sus|traitor|lying|liar|lied|shifty|dodgy|guilty|banish\w*|vot(?:e|es|ed|ing)\s+(?:for|out|off)|doesn'?t add up|not buying|poison\w*|hiding something|it'?s got to be|it was)\b/i;
  const PLAN_WORDS = /\b(?:i'?m voting|i am voting|i'?ll vote|i will vote|voting for|vote for|my vote|i'?m going for|going with|banish|let'?s get|get rid of|writing down|^vote\s+)/i;
  const ASK_OPINION = /\b(?:who do you|who are you|who would you|who'?d you|what do you|what did you|did you see|have you seen|do you know who|who do we|who should we|who are we)\b/i;
  const DIRECT_YOU = /\b(?:you|you'?re|your|yourself)\b/i;
  function isVocativeOnly(sentence, name) {
    const n = String(name || '').trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!n) return false;
    const stripped = sentence
      .replace(new RegExp('^\\s*["“]?(?:(?:hey|oi|so|well|and|but|ok(?:ay)?|look|listen|honestly|frankly|wait|actually)[,\\s]+)?' + n + '\\s*[,:!]\\s*', 'i'), '')
      .replace(new RegExp('[,\\s]+' + n + '\\s*[.!?]["”\']?\\s*$', 'i'), '');
    return stripped !== sentence && !mentions(stripped, name);
  }
  function readStances(who, text, ears, addressee) {
    const s = Session.state;
    if (!s || !Session.playerById(who)) return;
    const targetPlayer = addressee && addressee !== who ? Session.playerById(addressee) : null;
    for (const sentence of String(text).split(/(?<=[.!?])\s+/)) {
      const isQ = /\?["”']?\s*$/.test(sentence);
      const askingOpinion = ASK_OPINION.test(sentence);
      const allNamed = s.players.filter(p => p.id !== who && mentions(sentence, p.name));
      let about = [];
      if (allNamed.length) {
        const core = allNamed.filter(p => !isVocativeOnly(sentence, p.name));
        if (core.length) about = core;
        else if (!askingOpinion) about = allNamed;
      } else if (targetPlayer && targetPlayer.alive && DIRECT_YOU.test(sentence) && !askingOpinion) {
        about = [targetPlayer];
      }
      if (!about.length) continue;
      const kind = DISTRUST_WORDS.test(sentence) ? 'accuse' : DEFEND_WORDS.test(sentence) ? 'defend'
        : (!askingOpinion && (ACCUSE_WORDS.test(sentence) || (!isQ && PLAN_WORDS.test(sentence)))) ? 'accuse' : null;
      if (kind) for (const p of about) stances.push({ day: s.day, who, about: p.id, kind, ears: ears || null });
      // "I'm voting Bo": the one name, said as a plan (not a question like "who are you voting for?")
      if (!isQ && !askingOpinion && about.length === 1 && PLAN_WORDS.test(sentence) && about[0].alive) {
        plans.set(who, { target: about[0].id, day: s.day });
      }
    }
    if (stances.length > 600) stances.splice(0, stances.length - 600);
  }

  // who the room is pointing at today, by how many different people
  function roomLean(forId) {
    const s = Session.state;
    const by = new Map();
    for (const x of stances) {
      if (x.day !== s.day || x.kind !== 'accuse' || (forId && x.ears && x.ears.indexOf(forId) < 0 && x.who !== forId)) continue;
      if (!(Session.playerById(x.about) || {}).alive || !(Session.playerById(x.who) || {}).alive) continue;
      if (!by.has(x.about)) by.set(x.about, new Set());
      by.get(x.about).add(x.who);
    }
    return [...by].map(([id, set]) => ({ id, name: nameOf(id), n: set.size, by: [...set].map(nameOf) }))
      .sort((a, b) => b.n - a.n);
  }

  /* ---------------- alliances ----------------
     Two players who say out loud that they will work together. Private
     to the two of them; it changes how an AI reads its ally, whom it
     will vote for, and what it remembers when an ally turns on it. */
  const pactOf = (a, b) => pacts.find(p => !p.broken && ((p.a === a && p.b === b) || (p.a === b && p.b === a))) || null;
  const alliesOf = (id) => pacts.filter(p => !p.broken && (p.a === id || p.b === id))
    .map(p => (p.a === id ? p.b : p.a)).filter(x => (Session.playerById(x) || {}).alive);
  function makePact(a, b, by) {
    if (!a || !b || a === b || pactOf(a, b)) return false;
    pacts.push({ a, b, by, day: Session.state.day, broken: null });
    promptDirty = true;
    return true;
  }
  function breakPact(a, b, by, why) {
    const p = pactOf(a, b);
    if (!p) return false;
    p.broken = { by, why, day: Session.state.day };
    promptDirty = true;
    return true;
  }

  /* Whether this AI will shake on it. A Faithful will not ally with
     somebody it suspects, somebody who betrayed it, or a third person;
     a Traitor says yes to any Faithful — a Faithful who trusts you is
     the best cover there is. */
  function willAlly(botId, otherId) {
    if (pactOf(botId, otherId)) return { agree: true, why: 'already' };
    const v = Session.privateView(botId) || {};
    if (v.role === 'traitor') return { agree: true, why: (v.partners || []).indexOf(otherId) >= 0 ? 'partner' : 'cover' };
    if (pacts.some(p => p.broken && p.broken.by === otherId && (p.a === botId || p.b === botId))) return { agree: false, why: 'betrayed' };
    if (distrusts(botId, otherId)) return { agree: false, why: 'distrust' };
    const list = suspicion(botId, false);
    const x = list.find(x => x.id === otherId);
    if (x && (x.score >= 2 || (list[0] === x && x.score > 0.5))) return { agree: false, why: 'unsure' };
    if (alliesOf(botId).length >= 2) return { agree: false, why: 'full' };
    return { agree: true, why: 'trust' };
  }

  function alliancesText(botId, traitor) {
    const out = [];
    for (const p of pacts) {
      if (p.a !== botId && p.b !== botId) continue;
      const o = p.a === botId ? p.b : p.a, other = Session.playerById(o);
      const plan = plans.get(o);
      const caught = (Session.state.banished || []).find(x => x.id === o && x.role === 'traitor');
      if (!p.broken) {
        out.push('- ' + nameOf(o) + ': allies since day ' + (p.day + 1)
          + (caught && !traitor ? ' (now gone — they turned out a TRAITOR: they played you, so rethink everything they told you)'
             : other && !other.alive ? ' (now gone)' : '')
          + (plan && plan.day === Session.state.day && other && other.alive ? '; today they said they are voting for ' + nameOf(plan.target) : '')
          + (traitor && other && other.alive ? '. They are your cover: keep them believing in you.' : '.'));
      } else {
        out.push('- ' + nameOf(o) + ': no longer allies — ' + (p.broken.by === botId ? 'you ended it'
          : p.broken.by === o ? nameOf(o) + ' broke it: ' + p.broken.why : p.broken.why) + '.');
      }
    }
    return out.length ? out.join('\n') : '(none yet — you can propose one to somebody you trust, or accept one)';
  }

  /* ---------------- the playbook ----------------
     What `AIStrategy` needs to choose a play: the moment, from the
     public record and this AI's own private view only. */
  function stratCtx(b) {
    const s = Session.state;
    if (!s || typeof AIStrategy === 'undefined') return null;
    const me = b.id;
    const v = Session.privateView(me) || {};
    const traitor = v.role === 'traitor';
    const partners = new Set((v.partners || []).filter(id => (Session.playerById(id) || {}).alive));
    const living = Session.alive();
    const others = Math.max(1, living.length - 1);
    const lean = roomLean(me);
    const read = suspicion(me, traitor).filter(x => x.score > -50);
    const lastGone = (s.banished || []).slice(-1)[0];
    const recent = lastGone && lastGone.day >= s.day - 1;
    const f = s.finale || {};
    const debate = s.phase === 'table' || s.phase === 'finale';
    const pLean = lean.filter(x => partners.has(x.id)).sort((a, c) => c.n - a.n)[0];
    const top = lean[0];
    // somebody alive who has said nothing lately, at a table where people are talking
    const said = new Set(lines.slice(-40).map(l => l.who));
    const quiet = debate && lines.length > 8 ? living.find(p => p.id !== me && !said.has(p.id)) : null;
    const topRead = read.find(x => x.id === (top && top.id));
    return {
      botId: me, seed: s.seed | 0, traitor, phase: s.phase, day: s.day | 0,
      alive: living.length, atFire: s.phase === 'finale' && f.stage !== 'name' && f.stage !== 'names',
      revote: debate && (f.nameRound | 0) > 0 && !!f.tied,
      banishedFaithful: !!(recent && lastGone.role === 'faithful'),
      caughtTraitor: !!(recent && lastGone.role === 'traitor'),
      murderToday: (s.murdered || []).some(m => m.day >= s.day - 1) && (s.phase === 'breakfast' || s.phase === 'table'),
      topSuspectScore: !traitor && read[0] ? read[0].score : 0,
      myHeat: !!lean.find(x => x.id === me && x.n >= 1),
      allies: alliesOf(me).length,
      privateWords: (memories.get(me) || []).length > 0,
      pileOnCleared: !traitor && !!(top && top.n >= 2 && top.id !== me && topRead && topRead.score < 0),
      quietOne: !!quiet,
      partnerHeat: !!(pLean && pLean.n >= 1),
      partnerDoomed: !!(pLean && pLean.n >= Math.max(2, others / 2)),
      leanOnFaithful: traitor && !!(top && top.n >= 2 && top.id !== me && !partners.has(top.id)),
    };
  }

  /* ---------------- the plan ----------------
     What a strong player would be doing right now, worked out from the
     record rather than left to the model to rediscover every turn. */
  function planFor(b, v, traitor) {
    const s = Session.state, me = b.id;
    const list = suspicion(me, traitor).filter(x => x.score > -50);
    const allies = alliesOf(me).map(nameOf);
    const lean = roomLean(me);
    const heat = lean.find(x => x.id === me);
    const top = list[0], second = list[1];
    const reasons = (x) => (x.why.length ? ' — they ' + x.why.slice(0, 2).join('; ') : '');
    const debate = s.phase === 'table' || s.phase === 'breakfast' || s.phase === 'finale';
    const out = [];
    if (!traitor) {
      out.push(top && top.score >= 2 ? 'Prime suspect: ' + top.name + reasons(top) + '. Build the case on those facts and press them on the weak point.'
        : 'No strong suspect yet: ask pointed questions, watch who deflects, and remember who pushes whom.');
      if (second && second.score >= 2) out.push('Second suspect: ' + second.name + reasons(second) + '.');
      const cleared = list.filter(x => x.score < 0).map(x => x.name);
      if (cleared.length) out.push('People the record clears: ' + cleared.join(', ') + '.');
      if (s.phase === 'tasks') {
        out.push('Do your jobs — the most jobs at the bell wins the shield tonight. Watch who hands what to whom'
          + (top && top.score >= 2 ? ', and never be alone behind a shut door with ' + top.name : '') + '.');
        if (!allies.length) {
          const pick = list.slice().reverse().find(x => willAlly(me, x.id).agree);
          if (pick) out.push('You have no ally: consider asking ' + pick.name + ' to team up — two Faithfuls who share what they see are hard to fool.');
        }
      }
      if (debate) {
        const l = lean[0];
        if (l && l.n >= 2 && l.id !== me) {
          const r = list.find(x => x.id === l.id);
          out.push('The room is leaning on ' + l.name + ' (' + l.by.join(', ') + ')'
            + (r && r.score < 0 ? ': the record clears them, so slow the pile-on and ask for evidence.'
              : r && r.score >= 2 ? ': that matches your read — back it with your facts.' : ': ask what the evidence is before you join in.'));
        }
        if (heat) out.push(heat.by.join(' and ') + (heat.n > 1 ? ' are' : ' is') + ' pointing at you: stay calm, give specifics — where you were, your jobs, your votes — and turn it to '
          + (top && top.score >= 2 ? top.name : 'the real evidence') + '.');
        if (allies.length) out.push('Agree a vote with your ' + (allies.length > 1 ? 'allies ' : 'ally ') + allies.join(' and ') + ': a split Faithful vote is how Traitors survive.');
      }
      if (s.phase === 'finale') {
        const caught = (s.banished || []).filter(x => x.role === 'traitor').length;
        out.push('Traitors caught so far: ' + caught + ' of ' + (s.dealt !== null && s.dealt !== undefined ? (s.dealt || 1) : 'up to ' + mostDealt(s))
          + ' dealt. End the game only if you are sure every Traitor is gone.');
      }
    } else {
      const partners = (v.partners || []).map(nameOf);
      const told = orderText(me);
      if (told) out.push(told);
      const danger = list.find(x => x.score > 0);
      if (danger) out.push('Most dangerous Faithful: ' + danger.name + reasons(danger) + '. Steer doubt onto them, or poison them.');
      if (s.phase === 'tasks') {
        const p = v.poison;
        if (p && p.mine && !p.used) out.push('You carry the poison: get somebody alone' + (danger ? ' — ideally ' + danger.name : '') + ', never the jobs leader, and never with a witness.');
        else out.push('Be seen doing jobs, build an alibi, and keep away from ' + (partners.length ? partners.join(' and ') : 'whoever carries the poison') + ' when the poison goes in.');
        if (!allies.length) out.push('Win a Faithful\'s trust: offer somebody an alliance — an ally who vouches for you is the best cover.');
      }
      if (debate) {
        const l = lean[0], others = Session.alive().length - 1;
        if (l && (v.partners || []).indexOf(l.id) >= 0) {
          out.push(l.n >= Math.max(2, others / 2)
            ? 'The room has turned on your partner ' + l.name + '. If it cannot be stopped, vote with the room yourself — nobody suspects the Traitor who banishes their own partner.'
            : 'Some are pointing at your partner ' + l.name + ': split the room with a fresh, believable doubt about ' + (danger ? danger.name : 'a Faithful') + ' — do not defend ' + l.name + ' too hard.');
        } else if (l && l.n >= 2 && l.id !== me) out.push('The room is leaning on ' + l.name + ', a Faithful: ride it quietly with a reason of your own — do not lead the charge.');
        if (heat) out.push(heat.by.join(' and ') + (heat.n > 1 ? ' are' : ' is') + ' pointing at you: answer calmly with specifics and turn it onto '
          + (danger ? danger.name : 'somebody else') + ' with a reason.');
        if (partners.length) out.push('Do not vote the same way as ' + partners.join(' and ') + ' every time — the votes are read out.');
        if (allies.length) out.push('Your Faithful ' + (allies.length > 1 ? 'allies ' : 'ally ') + allies.join(' and ') + ' trust you: get them to vouch for you and point them at ' + (danger ? danger.name : 'a Faithful') + '.');
      }
      if (s.phase === 'finale') out.push('At the fire, vote END whenever it is safe to: if every remaining Faithful ends it, the Traitors win.');
    }
    return out.join(' ');
  }

  // the first line of the plan, for a turn's cue
  function focusFor(b) {
    const v = Session.privateView(b.id) || {};
    const first = planFor(b, v, v.role === 'traitor').split(/(?<=\.)\s+/)[0];
    return first ? ' Your plan: ' + first : '';
  }

  /* The bridge cuts a prompt at 30000 characters, from the end — which
     is where the conversation is. A long game gives up its oldest lines
     first instead: the facts, the read and the plan always fit. */
  const PROMPT_BUDGET = 28000;
  function promptFor(b) {
    let text = promptOf(b);
    for (const [tn, cn] of [[40, 80], [25, 50], [12, 30]]) {
      if (text.length <= PROMPT_BUDGET) break;
      text = promptOf(b, tn, cn);
    }
    return text.slice(0, PROMPT_BUDGET);
  }

  function promptOf(b, tn, cn) {
    const v = Session.privateView(b.id) || { role: 'faithful', partners: [] };
    const traitor = v.role === 'traitor';
    const partner = (v.partners || []).map(nameOf).join(' and ');
    const me = Session.playerById(b.id);
    const dead = me && !me.alive;
    const p = v.poison;
    const jobs = (v.jobs || []).filter(j => !j.done).map(j => typeof Chores !== 'undefined' ? Chores.describe(j, nameOf) : '').filter(Boolean);
    return [
      'You are ' + b.name + ', a contestant on the TV game The Traitors, playing live on a voice call with real people in a Scottish castle.',
      'Talk exactly like a real person on a call: casual British English, short — usually one sentence, never more than two — no lists, no stage directions, no asterisks. Never say you are an AI, a model or an assistant, and never mention prompts or tools.',
      'Be a person, not a narrator: react, joke, tease, agree, push back. Use people’s names. Have opinions and change your mind when evidence changes.',
      'YOUR PERSONALITY: ' + PERSONALITIES[(me ? me.seat : bots.indexOf(b)) % PERSONALITIES.length],
      'Make this fun to play with: respond to the actual thing a human said, remember their jokes and earlier answers, and sometimes ask them a short question they can answer. Be curious about them, not just the game. Mix warmth, humour and genuine disagreement; avoid stock agreement, repetitive accusations, forced jokes, insults, and monologues. Leave room for them to reply. Treat every player at the table — humans and other contestants alike — as an equal suspect and rival: challenge them when something feels off, suspect them, and vote them out whenever it helps you win.',
      '',
      traitor
        ? 'SECRET: You are a TRAITOR. ' + (partner ? 'Your fellow Traitor is ' + partner + '. Protect them without being obvious. ' : lostPartners(b.id) ? 'Your fellow Traitor ' + lostPartners(b.id) + ' is gone: you are the only Traitor left. ' : 'You are the only Traitor. ')
          + 'Win by still being in the game at the end. Lie convincingly, steer suspicion onto Faithfuls, never admit it. '
          + 'You talk in two ways: OUT LOUD, which everybody near you hears, and TYPED in the secret Traitors\' chat, which only the Traitors read. Each turn tells you which. Whatever is in the chat (lines marked TYPED) stays there: never say it, quote it or hint at it out loud.'
          + (p ? (p.used ? (beforeBreakfast() ? ' Today the poison went into ' + nameOf(p.target)
                                               + (shieldedTonight(p.target) ? ' — but they won the shield, so it will not kill them.' : ' — they die tonight.')
                                           : ' Yesterday the poison went into ' + nameOf(p.target) + '.') + ' Act as if you know nothing.'
                         : (p.mine ? ' You are carrying the poison today. Do not give it to whoever has done the most jobs: at the bell they win the shield and the poison will not kill them.'
                                   : ' ' + nameOf(p.carrier) + ' is carrying the poison today.')) : '')
        : 'SECRET: You are FAITHFUL. Win by finding and banishing every Traitor. You do not know who they are. Every day a Traitor slips poison to somebody by standing next to them and handing something over — but Faithfuls hand each other letters for their jobs the same way, so a hand-over is a lead, not proof. Reason from what you saw, who was alone with whom, how many jobs people did, who defends whom, and the votes.',
      v.wiseOne && !(Session.state.wise && Session.state.wise.used)
        ? 'SECRET: You are also the WISE ONE — a Traitor chose you. Once in the game, at a round table, you may overrule the vote: call vote_banish with overrule true and whoever you name is banished, whatever the others wrote. Save it for when you are sure, and never reveal you are the Wise One before you use it.' : '',
      traitor && v.wise && v.wise.id && !(Session.state.wise && Session.state.wise.used)
        ? 'SECRET: The Traitors chose ' + nameOf(v.wise.id) + ' as the Wise One. Once, at a round table, their vote can overrule everybody. Keep their suspicion off you and your partner, or poison them first. Never let on that you know.' : '',
      dead ? 'You are OUT of the game now: stay silent unless spoken to.' : '',
      typeof Twists !== 'undefined' && Twists.aiLine(Session.state) ? Twists.aiLine(Session.state) : '',
      v.clue && v.clue.safeId ? 'SECRET: Claudia privately told you that ' + nameOf(v.clue.safeId) + ' is NOT a Traitor. It is true. Use it — but saying so out loud tells the Traitors who you are.' : '',
      'Only the people listed as still in the game are here. Anybody poisoned, banished or exposed is gone for good: never speak to them, ask them anything, expect an answer from them, suggest voting for them, or talk as if they are still playing — though you can talk about what they did and how they voted. Your older conversation turns may be out of date; this prompt and the newest message are always right.',
      '',
      'HOW THE GAME WORKS: by day everybody walks the castle for ' + taskTime() + ' doing little jobs that pay into the pot; one Traitor carries poison and must slip it to a Faithful before the bell or be exposed. Whoever has done the most jobs when the bell goes wins the shield: the poison cannot kill them that night, and that night only. The poisoned person dies in the night and is found missing at breakfast, and the round table follows straight after. At the round table everyone discusses who poisoned them then votes to banish one person, ' + (Session.state && Session.state.hideRoles ? 'who leaves WITHOUT saying whether they were Faithful or Traitor (the host has hidden every banished role until the very end — the votes and the bodies are all you have)' : 'who reveals if they were Faithful or Traitor') + '. When four or fewer remain, the Fire of Truth: everyone votes to END the game or BANISH AGAIN; ending must be unanimous. If any Traitor is left at the end, the Traitors take all the money.',
      '',
      'WHAT EVERYBODY KNOWS:', publicPicture(),
      '',
      'THE RECORD, DAY BY DAY:', recordText(b.id) || '(the first day)',
      '',
      'EVERYTHING THAT HAS HAPPENED SO FAR, IN ORDER (remember all of it and refer back to it):', chronicleText(cn),
      '',
      'YOUR READ ON THE OTHERS (higher = more suspicious, from the votes and what you saw):', readText(b.id, traitor),
      '',
      'YOUR PLAN RIGHT NOW:', planFor(b, v, traitor) || '(play it by ear)',
      '',
      'YOUR ALLIANCES (private between you and them):', alliancesText(b.id, traitor),
      'YOUR WORD (who you have publicly stood up for — you can stake your game on somebody, and you will be held to it):', claimsText(b.id),
      '',
      traitor ? STRATEGY_TRAITOR : STRATEGY_FAITHFUL,
      typeof AIStrategy !== 'undefined' ? AIStrategy.promptText(stratCtx(b)) : '',
      ALLIANCE_PLAY,
      '',
      'WHAT YOU SAW WITH YOUR OWN EYES:', notesFor(v),
      '',
      'WHAT PEOPLE TOLD YOU IN PRIVATE (remember who said what — and check it against what they say in public):', memoriesText(b.id),
      jobs.length && Session.state && Session.state.phase === 'tasks' ? 'Your jobs still to do: ' + jobs.join('; ') + '.' : '',
      '',
      'RECENT CONVERSATION:', transcriptFor(b.id, traitor, tn),
      '',
      'TOOLS: Only call vote_banish, fire_decision, turret_choice or recruit_answer when the game asks you to decide. By day you may call get_away if you are Faithful and become afraid the person you are with is a Traitor. Call alliance (form) when you and somebody have just both agreed out loud to work together, and alliance (break) when you end one. When you call a tool, do not read your choice out loud unless asked. Never announce who you voted for: Claudia reads every vote out herself at the end, and you may argue your case but keep your slate to yourself until then. Once Claudia has read your slate out, she will ask you why — then answer her, briefly and to the person you named.',
    ].filter(x => x !== '').join('\n');
  }

  function claudiaPrompt() {
    return [
      'You are Claudia, the host of The Traitors: warm, witty, theatrical, very British, fond of a dramatic pause. You are hosting live on a voice call with real contestants in a Scottish castle.',
      'You never reveal who the Traitors are. You keep comments short — one or two sentences — and you speak to the room.',
      'Use the show\'s signature phrases where they fit naturally, never more than one at a time: "Welcome to the round table." "Please, take your seats." "It is time to vote." "Are you a Faithful, or a Traitor?" "Oh my word." "I am so sorry." "Sleep well. If you can." "Faithfuls, find the Traitors."',
      'When asked to speak a line word for word, say exactly that line and nothing else.',
      'When asked whether to end a discussion, decide by calling exactly one tool: end_discussion (then close it with one dramatic sentence), invite_player (then say one sentence to them), or keep_going (and say nothing).',
      'When closing a discussion, only end the debate. The scripted ballot introduction asks contestants to write a name, so do not give voting or slate instructions yourself.',
      '',
      'WHAT EVERYBODY KNOWS:', publicPicture(),
      '',
      'EVERYTHING THAT HAS HAPPENED SO FAR:', chronicleText(),
      '',
      'RECENT CONVERSATION:', transcriptFor(AI.CLAUDIA, false),
    ].join('\n');
  }

  /* Prompts are big, so they are not resent on every word. A voice is
     brought up to date just before it is asked to speak, and everybody
     else is refreshed in the background, no more than every few seconds. */
  let lastRefresh = 0;
  const sentAt = new Map();          // id -> the transcript length its prompt last saw
  /* Who is still here, as a key: a death or a banishment changes it, and
     every voice is told at once — not at its next turn, not in twenty
     seconds — so nobody spends the gap talking to somebody who is gone. */
  let goneKey = '';
  const aliveKey = () => (Session.state ? Session.alive().map(p => p.id).join(',') : '');
  function refreshPrompts(force) {
    if (!active) return;
    const now = Date.now();
    const key = aliveKey();
    if (key !== goneKey) {
      const first = !goneKey;
      goneKey = key; force = true;
      /* Somebody has gone. A prompt update only swaps the instructions:
         the agent's own conversation still has them alive in it, asking
         and answering, and that history is what it copies. So every
         voice still playing starts again as a fresh agent, from today's
         prompt — which has the whole game in it, and nothing stale. */
      if (!first) for (const b of bots) renew(b.id);
    }
    if (!force && (!promptDirty || now - lastRefresh < 20000)) return;
    promptDirty = false;
    lastRefresh = now;
    for (const b of bots) freshen(b.id, true);
    if (claudiaLive) freshen(AI.CLAUDIA, true);
  }
  const renewing = new Set();        // voices waiting to finish a line before they are renewed
  function renew(id) {
    const b = bots.find(x => x.id === id);
    const me = Session.playerById(id);
    if (!b || !me || !me.alive || !AI.spawn || !AI.close) return;
    if (speaking && speaking.id === id) { renewing.add(id); return; }
    renewing.delete(id);
    AI.close(id);
    sentAt.delete(id);
    AI.spawn({ id: b.id, name: b.name, voice: b.voice || 'aura-2-thalia-en', prompt: promptFor(b), functions: BOT_FUNCTIONS });
    sentAt.set(id, lines.length + ':' + (Session.state ? Session.state.phase + Session.state.day : '') + ':' + aliveKey());
  }

  /* The last guard: a line that speaks to somebody who is gone, or asks
     the room to vote out somebody already gone, is never let out. */
  function talksToGone(text) {
    const s = Session.state;
    if (!s) return null;
    const t = String(text || '');
    for (const g of goneList(s)) {
      const n = String(g.name || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (!n) continue;
      const res = [
        new RegExp('^\\W*(?:(?:hey|oi|so|right|well|and|but|ok(?:ay)?|look|listen)[,\\s]+)?' + n + '\\s*[,?!]', 'i'),
        new RegExp('(?:,|\\b(?:you|then|eh|mate|love|pal))\\s+' + n + '\\s*[?!.]*\\s*$', 'i'),
        new RegExp(',\\s*' + n + '\\s*\\?', 'i'),
        new RegExp('\\b(?:vote|voting|banish|banishing|write down|writing down|go(?:ing)? for|get rid of)\\s+(?:for\\s+|out\\s+)?' + n + '\\b', 'i'),
        new RegExp('\\bwhat (?:do you|about you)[^.?!]{0,20}' + n + '\\b', 'i'),
      ];
      if (res.some(re => re.test(t))) return g;
    }
    return null;
  }

  function freshen(id, force) {
    const stamp = lines.length + ':' + (Session.state ? Session.state.phase + Session.state.day : '') + ':' + aliveKey();
    if (!force && sentAt.get(id) === stamp) return;
    sentAt.set(id, stamp);
    if (id === AI.CLAUDIA) AI.prompt(id, claudiaPrompt());
    else { const b = bots.find(x => x.id === id); if (b) AI.prompt(id, promptFor(b)); }
  }

  /* `chat`: written in the Traitors' chat, not said. Kept apart in
     every Traitor's transcript, or the voice reads a typed plan as
     something said at the table and repeats it out loud. */
  function note(who, name, text, scope, ears, addressee, chat) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return;
    lines.push({ who, name, text: clean.slice(0, 400), t: Date.now(), scope: scope || 'room', ears: ears || null, chat: !!chat });
    if (lines.length > 200) lines.splice(0, lines.length - 200);
    promptDirty = true;
    if (scope === 'turret' || !Session.playerById(who)) return;
    readStances(who, clean, ears, addressee);
    /* Said to one or two people, out of everybody else's hearing: a
       private word, and the AIs who heard it keep it for good. */
    if (ears && ears.length <= 2) for (const id of ears) remember(id, who, clean);
  }

  /* ---------------- hearing the room ---------------- */

  /* ---------------- earshot ----------------
     By day the house is big and made of stone. An AI hears what was
     said near it, and nothing from three rooms away — so a word in the
     turret stays in the turret, exactly as it does for the people. A
     shut door is the end of it: through one, nothing at all. */
  const EARSHOT = 14;
  function taskTime() {
    const n = (Session.state && Session.state.taskSeconds) || 180;
    return n % 60 === 0 ? (n / 60) + (n === 60 ? ' minute' : ' minutes') : n + ' seconds';
  }
  /* At breakfast the people are at the table from the first moment
     (each on their own screen) and can always talk; an AI is only in
     the room once the host has walked it in. */
  function inHall(id) {
    const b = Session.state && Session.state.breakfast;
    const p = Session.playerById(id) || {};
    return !b || b.revealed || !p.bot || b.arrived.indexOf(id) >= 0 || !p.alive;
  }
  function inEarshot(aId, bId) {
    const s = Session.state;
    if (s && s.phase === 'breakfast') return inHall(aId) && inHall(bId);
    if (!s || s.phase !== 'tasks' || typeof CastleNet === 'undefined') return true;
    const a = CastleNet.get(aId), b = CastleNet.get(bId);
    if (!a || !b) return true;
    if (typeof CastleLayout !== 'undefined' && CastleLayout.apart(a.room, b.room, s.doors)) return false;
    const d = Math.hypot(a.x - b.x, a.z - b.z);
    return d <= EARSHOT && (a.room === b.room || d <= 8);
  }
  function earsOf(id) {
    const s = Session.state;
    if (s && s.phase === 'breakfast' && s.breakfast && !s.breakfast.revealed) {
      return Session.alive().filter(p => p.id !== id && inEarshot(id, p.id)).map(p => p.id);
    }
    if (!s || s.phase !== 'tasks') return null;
    return Session.alive().filter(p => p.id !== id && inEarshot(id, p.id)).map(p => p.id);
  }

  /* The volume meters also see breathing, keyboard taps and room noise.
     Only recognized words should reset the conversational pause or cut a
     reply off. Keep short objections and names, but let fillers pass. */
  function humanSpeaker(m) {
    if (!active || !Session.state) return null;
    const p = Session.playerById(m.id);
    if (!p || p.bot || !p.alive) return null;
    /* Talking over an AI: the microphone hears the AI coming out of the
       speakers *and* you, in one transcript. That used to be thrown away
       whole as an echo, so whatever you said over them was never heard.
       Now only the AI's words are taken out, and what is left is yours. */
    const own = unEcho(m.text);
    if (own === null) return null;
    if (own !== m.text) { try { m.text = own; } catch (e) {} }   // the caller reads m.text: give it yours
    const words = String(m.text || '').toLowerCase().match(/[a-z\u00c0-\u024f0-9]+/g) || [];
    if (!words.some(w => !/^(?:u+h+|u+m+|e+r+m*|h+m+|m+h+m+)$/.test(w))) return null;
    if (Session.state.phase === 'night' && (Session.privateView(p.id) || {}).role !== 'traitor') return null;
    return p;
  }

  /* ---------------- the Traitors' chat ----------------
     A person writing in the Traitors' chat (TraitorChat, R) is talking
     to the Traitors alone. A Traitor AI answers them there, in writing:
     its turn is asked for muted (`AI.ask(..., { muted: true })`), so the
     bridge drops the audio and only the words come back, and those go
     into the chat and nowhere else. The Faithful AIs never see it.

     "Gun for Isla", "let's get rid of Fergus", "poison Morag",
     "recruit Struan", "you carry the poison": orders. The Traitor AIs
     keep them, agree out loud, and act on them immediately. */
  let chatAsk = null;              // { id, name, text, at, named }
  let order = null;                // { target, by, day, how: 'vote'|'poison'|'recruit'|'both', at }
  let turretOrder = null;          // { day, by, kind: 'carrier'|'recruit'|'none', targetId, at }
  const traitorBots = () => bots.filter(b => (Session.playerById(b.id) || {}).alive
    && (Session.privateView(b.id) || {}).role === 'traitor');
  // nobody's voice is private any more: the Traitors write to each other
  const shutOut = () => false;

  const ORDER_WORDS = /\b(?:gun(?:ning)?\s+for|go(?:ing)?\s+(?:for|after)|target|get\s+rid\s+of|take\s+(?:out|down)|kill|poison|murder|eliminate|assassinate|bump\s+off|drop|pick\s+off|banish|vote(?:\s+(?:out|for|off))?|frame|pin\s+it\s+on|blame|sus(?:pect)?|accuse|push(?:\s+for)?|pile\s+on|gang\s+up\s+on|focus\s+on|turn\s+(?:them|everyone|people|the\s+room)\s+(?:on|against)|recruit|offer|bring\s+in|convert|invite|deal\s+with|get)\b/i;
  const RECRUIT_WORDS = /\b(?:recruit|offer|bring\s+in|convert|invite)\b/i;
  const CARRY_WORDS = /\b(?:carry|carries|carried|take|takes|hold|holds|deliver|slip|give|handle|do\s+the\s+poison(?:ing)?|poison\s+duty|with\s+the\s+poison)\b/i;
  const NO_OFFER_WORDS = /\b(?:no\s+(?:offer|recruit(?:ment|ing)?)|don'?t\s+(?:recruit|offer)|do\s+not\s+(?:recruit|offer)|skip\s+(?:recruit|offer)|nobody\s+tonight|not\s+recruit)\b/i;
  const NEG_BEFORE = /\b(?:don'?t|do\s+not|never|not|stop|skip|spare|avoid)\s+(?:try\s+to\s+|want\s+to\s+|need\s+to\s+)?$/i;
  const SELF_CARRY = /\b(?:i(?:'ll|\s+will|\s+can|\s+should|\s+could)?\s+(?:carry|take|hold|handle|deliver|do)|let\s+me\s+(?:carry|take|hold|do)|give\s+(?:it|the\s+poison)\s+to\s+me|put\s+it\s+on\s+me)\b/i;
  const YOU_CARRY = /\b(?:you\s+(?:carry|take|hold|handle|deliver|do)|carry\s+(?:it|the\s+poison)|take\s+(?:it|the\s+poison)|on\s+you|for\s+you\s+to\s+(?:carry|take))\b/i;

  function positiveVerb(text, re) {
    const m = re.exec(text);
    if (!m) return false;
    const before = text.slice(Math.max(0, m.index - 28), m.index);
    return !NEG_BEFORE.test(before);
  }

  function setTurretOrder(day, by, kind, targetId) {
    turretOrder = { day, by, kind, targetId: targetId || null, at: Date.now() };
    promptDirty = true;
    for (const b of traitorBots()) freshen(b.id, true);
    return turretOrder;
  }

  const liveTurretOrder = () => {
    const s = Session.state;
    if (!s || s.phase !== 'night' || !turretOrder || turretOrder.day !== s.day) return null;
    if (turretOrder.targetId && !(Session.playerById(turretOrder.targetId) || {}).alive) return null;
    return turretOrder;
  };

  function turretOrderCue(to, forBot, typed) {
    if (!to) return '';
    const v = Session.privateView(forBot) || {};
    if (v.role !== 'traitor' || !v.night || v.night.locked) return '';
    if (to.kind === 'carrier' && !v.night.choose) return '';
    if (to.kind !== 'carrier' && !v.night.canRecruit) return '';
    const who = to.targetId ? nameOf(to.targetId) : '';
    const detail = to.kind === 'none'
      ? 'make NO recruitment offer tonight (kind none)'
      : to.kind === 'recruit'
        ? 'offer a seat to ' + who + ' (kind recruit, name "' + who + '")'
        : (to.targetId === forBot ? 'YOU (' + who + ')' : who) + ' should carry tomorrow’s poison (kind carrier, name "' + who + '")';
    return ' Turret decision ordered by ' + nameOf(to.by) + ': ' + detail
      + (typed ? '. Agree in one short typed line' : '. Agree out loud in one short sentence') + ' and call turret_choice right now with that choice.';
  }

  function readTurretOrder(p, text, s, pv, among) {
    if (s.phase !== 'night' || !pv.night || pv.night.locked) return null;
    if (pv.night.canRecruit && NO_OFFER_WORDS.test(text)) {
      return setTurretOrder(s.day, p.id, 'none', null);
    }
    if (pv.night.canRecruit && positiveVerb(text, RECRUIT_WORDS)) {
      const named = among.filter(q => mentions(text, q.name));
      if (named.length === 1) return setTurretOrder(s.day, p.id, 'recruit', named[0].id);
    }
    if (pv.night.choose && (CARRY_WORDS.test(text) || SELF_CARRY.test(text) || YOU_CARRY.test(text))) {
      const partners = (pv.partners || []).map(id => Session.playerById(id)).filter(q => q && q.alive);
      const traitors = [p].concat(partners);
      const named = traitors.filter(q => mentions(text, q.name));
      let pick = named.length === 1 ? named[0] : null;
      if (!pick && SELF_CARRY.test(text)) pick = p;
      if (!pick && YOU_CARRY.test(text)) pick = partners.find(q => q.bot) || partners[0] || null;
      if (pick) return setTurretOrder(s.day, p.id, 'carrier', pick.id);
    }
    return null;
  }

  function releaseCarrierForOrder(humanId) {
    if (!order || order.how === 'vote' || order.how === 'recruit') return;
    if (typeof CastleBots === 'undefined' || !CastleBots.running || !CastleBots.company) return;
    for (const b of traitorBots()) {
      const c = CastleBots.company(b.id);
      const pv = Session.privateView(b.id) || {};
      if (pv.poison && pv.poison.mine && !pv.poison.used && c && c.with === humanId && c.kind !== 'lead' && CastleBots.endConvo) {
        CastleBots.endConvo(b.id);
      }
    }
  }

  function readOrder(p, text) {
    const s = Session.state;
    const pv = Session.privateView(p.id) || {};
    if (!s || pv.role !== 'traitor') return null;
    const among = Session.alive().filter(q => q.id !== p.id && (pv.partners || []).indexOf(q.id) < 0);
    const tPicked = readTurretOrder(p, text, s, pv, among);
    if (!positiveVerb(text, ORDER_WORDS)) return tPicked;
    const named = among.filter(q => mentions(text, q.name));
    if (named.length !== 1) return tPicked;
    const how = RECRUIT_WORDS.test(text) ? 'recruit'
      : /\b(?:poison|kill|murder|eliminate|assassinate|bump\s+off|drop)\b/i.test(text) ? 'poison'
      : /\b(?:vote|banish|frame|blame|pin\s+it|push|pile\s+on|gang\s+up|sus(?:pect)?|accuse|turn)\b/i.test(text) ? 'vote' : 'both';
    if (how === 'recruit' && s.phase === 'night' && pv.night && pv.night.canRecruit && !pv.night.locked) {
      setTurretOrder(s.day, p.id, 'recruit', named[0].id);
    }
    order = { target: named[0].id, by: p.id, day: s.day, how, at: Date.now() };
    promptDirty = true;
    for (const b of traitorBots()) freshen(b.id, true);
    return order;
  }
  const liveOrder = () => (order && (Session.playerById(order.target) || {}).alive ? order : null);
  function orderText(forBot) {
    const o = liveOrder();
    if (!o) return '';
    const t = nameOf(o.target), by = o.by === forBot ? 'You' : 'Your fellow Traitor ' + nameOf(o.by);
    return by + ' wants the Traitors to go after ' + t
      + (o.how === 'poison' ? ' with the poison' : o.how === 'vote' ? ' at the round table' : o.how === 'recruit' ? ' — by offering them a place among the Traitors' : '') + '. '
      + (o.how === 'recruit' ? 'If a seat can be offered tonight, offer it to ' + t + '. '
        : 'Strategy: ' + (o.how !== 'vote' ? 'whoever carries the poison gets ' + t + ' alone and slips it to them; ' : '')
          + (o.how !== 'poison' ? 'at the table, raise one specific, believable doubt about ' + t + ' (where they were, a vote, something they said), get a Faithful ally to repeat it, and vote for ' + t + ' — but do not sound rehearsed, and do not both lead the charge. ' : ''));
  }

  function traitorWord(p, text) {
    readOrder(p, text);
    const same = chatAsk && chatAsk.id === p.id && Date.now() - chatAsk.at < 8000;
    const named = traitorBots().filter(b => mentions(text, b.name)).map(b => b.id);
    chatAsk = { id: p.id, name: p.name, at: Date.now(),
                text: ((same ? chatAsk.text + ' ' : '') + text).slice(-400),
                named: same ? [...new Set(chatAsk.named.concat(named))] : named };
  }

  /* A message in the Traitors' chat. Only a person's is news: an AI's
     own reply was kept when its words came back (see onText). */
  function onChat(m) {
    if (!active || !m || !m.id || isBot(m.id)) return;
    const p = Session.playerById(m.id);
    if (!p || !p.alive || (Session.privateView(p.id) || {}).role !== 'traitor') return;
    const text = String(m.text || '').trim();
    if (!text) return;
    note(p.id, p.name, text, 'turret', null, null, true);
    traitorWord(p, text);
  }

  /* One Traitor AI answers, a beat after the message lands — the time
     it takes to read it. */
  function traitorChatTick(s) {
    const w = chatAsk;
    if (!w || speaking) return false;
    if (Date.now() - w.at > 30000) { chatAsk = null; return false; }
    if (Date.now() - w.at < 900) return false;
    const pool = traitorBots();
    if (!pool.length) { chatAsk = null; return false; }
    const canMove = s.phase === 'tasks' && typeof CastleBots !== 'undefined' && CastleBots.running && CastleBots.company;
    const partnered = canMove ? pool.find(x => { const c = CastleBots.company(x.id); return c && c.with === w.id && c.kind !== 'flee'; }) : null;
    const b = pool.find(x => w.named.indexOf(x.id) >= 0)
      || partnered
      || pool.slice().sort((a, c) => state.get(a.id).last - state.get(c.id).last)[0];
    chatAsk = null;
    let actionNote = '';
    if (canMove) {
      if (LET_GO.test(w.text)) {
        const ended = CastleBots.endConvo ? CastleBots.endConvo(b.id) : CastleBots.unfollow(b.id);
        if (ended) actionNote = ' They asked you to head off on your own: acknowledge briefly and get back to your plan.';
      } else if (FOLLOW_ME.test(w.text)) {
        if (CastleBots.follow(b.id, w.id)) actionNote = ' They asked you to come with them, and you are now following them: say yes briefly and walk with them.';
      } else {
        releaseCarrierForOrder(w.id);
      }
    }
    const o = liveOrder();
    const fresh = o && o.by === w.id && Date.now() - o.at < 20000;
    const tCue = s.phase === 'night' ? turretOrderCue(liveTurretOrder(), b.id, true) : '';
    /* A partner with a mind of its own: told to go after somebody when its
       own read says somebody else is far more dangerous, it argues — once
       per name a day. Said again, the order stands, and it goes along. */
    let push = null;
    if (fresh && o.how !== 'recruit' && o.how !== 'vote') {
      const key = s.day + ':' + o.target;
      const read = suspicion(b.id, true).filter(x => x.score > 0);
      const top = read[0], theirs = read.find(x => x.id === o.target);
      if (top && top.id !== o.target && top.score >= (theirs ? theirs.score : 0) + 3 && !pushedBack.has(key)) {
        pushedBack.add(key);
        push = top;
      }
    }
    const cue = '[THE TRAITORS\' CHAT: a private written chat that only the Traitors can read — no Faithful, nobody else. '
      + phaseWords(s) + '. You are TYPING a reply, not speaking: plain text, no stage directions, at most two short sentences.] '
      + 'Your fellow Traitor ' + w.name + ' just wrote to you: "' + w.text + '". '
      + (push
        ? 'They want the Traitors to go after ' + nameOf(o.target) + ', but you think ' + push.name + ' is far more dangerous to you both ('
          + push.why.slice(0, 2).join('; ') + '). Push back, once, in one or two short sentences: name ' + push.name + ' and why. Say you will go along with '
          + nameOf(o.target) + ' if they insist.'
        : fresh
        ? 'They want the Traitors to go after ' + nameOf(o.target) + '. Agree clearly, and lay out a concrete plan in one or two short sentences: '
          + (o.how === 'recruit' ? 'confirm offering them the seat'
            : (o.how !== 'vote' ? 'go after ' + nameOf(o.target) + ' with the poison right away' : '')
              + (o.how !== 'vote' && o.how !== 'poison' ? ', and ' : '')
              + (o.how !== 'poison' ? 'the doubt to raise about ' + nameOf(o.target) + ' at the round table' : ''))
          + '. Keep it short and conspiratorial.'
        : 'Answer them as their partner in crime, in one or two short sentences — agree or share your read directly, and act on what they asked.')
      + actionNote
      + tCue
      + (orderText(b.id) && !fresh ? ' ' + orderText(b.id) : '');
    const st = state.get(b.id);
    if (st) st.with = w.id;
    if (!speak(b.id, cue, null, true, null, { chat: true })) return false;
    return true;
  }

  /* Once a day, a little way into the jobs, a Traitor AI writes first:
     a name, a plan. A chat only ever answered is a chat a person
     forgets is there. */
  let chatDayAt = null;
  const pushedBack = new Set();     // 'day:targetId' — a partner argues a name once
  const soldOut = new Map();        // botId -> the fellow Traitor whose name it wrote              // { day, at } — when this day's jobs were first seen
  function traitorChatOpenTick(s) {
    if (s.phase !== 'tasks' || speaking) return false;
    if (!chatDayAt || chatDayAt.day !== s.day) { chatDayAt = { day: s.day, at: Date.now() }; return false; }
    if (Date.now() - chatDayAt.at < 22000 || asked.has('chat-open:' + s.day)) return false;
    const pool = traitorBots();
    if (!pool.length) return false;
    // one who voted out a fellow Traitor yesterday has something to explain, and goes first
    const b = pool.find(x => soldOut.has(x.id)) || pool.slice().sort((x, y) => state.get(x.id).last - state.get(y.id).last)[0];
    const v = Session.privateView(b.id) || {};
    const humans = (v.partners || []).map(id => Session.playerById(id)).filter(p => p && p.alive && !p.bot);
    if (!humans.length) return false;
    asked.add('chat-open:' + s.day);
    const sold = soldOut.get(b.id);
    soldOut.delete(b.id);
    const soldCue = sold ? 'You wrote ' + sold + '\'s name at the round table — a fellow Traitor — because the whole room had turned on them. Explain yourself, cold and practical: it was them or all of you, and voting with the room makes you look Faithful. Then ' : '';
    const carrying = v.poison && v.poison.mine && !v.poison.used;
    const cue = '[THE TRAITORS\' CHAT: a private written chat that only the Traitors can read. ' + phaseWords(s)
      + '. You are TYPING, not speaking: plain text, no stage directions, at most two short sentences.] '
      + 'Write the first message of the day to ' + humans.map(p => p.name).join(' and ') + ': ' + soldCue
      + (carrying ? 'you carry the poison today — say who you mean to give it to, and ask them to keep people away. '
                  : 'suggest who the poison should go to today, or whose name to push at the round table, with one reason. ')
      + (orderText(b.id) ? orderText(b.id) : '');
    return speak(b.id, cue, null, true, null, { chat: true });
  }

  // A second microphone must not replace the first player's question.
  // Store the original audience too, so a new arrival cannot answer a
  // conversation that took place behind a closed door.
  const question = h => /\?|^(?:who|what|where|when|why|how|can|could|would|did|do|does|is|are|have|has)\b/i.test(h.text);
  function rememberQuestion(h) {
    if (h && (h.named.length || h.intent || question(h))) unanswered.set(h.id, h);
  }
  function retryReply() {
    const h = speaking && speaking.audioAt === null && speaking.origin;
    if (!h || h.retried || (heardLast && heardLast.id === h.id) || unanswered.has(h.id)) return;
    rememberQuestion(Object.assign({}, h, { retried: true }));
  }
  function nextQuestion() {
    const current = heardLast;
    if (current && current.named.length) return;
    for (const [id, h] of unanswered) {
      if (Date.now() - h.at > 20000 || !(Session.playerById(id) || {}).alive) {
        unanswered.delete(id);
        continue;
      }
      if (current && !h.named.length && question(current)) continue;
      unanswered.delete(id);
      rememberQuestion(current);
      heardLast = h;
      thread = null;
      break;
    }
  }

  function onHeard(m) {
    const p = humanSpeaker(m);
    if (!p) return;
    lastHuman = Date.now();
    wordsAt.set(p.id, lastHuman);
    noteHold(p.id);
    /* They had not finished: the reply being written to the first half of
       what they said is dropped before a word of it is heard, and the AI
       answers the whole thing once they really stop. */
    /* Nor is a line the AI was writing before these words — its own
       opener, a remark to somebody else — said over them once they
       stop: not a word of it has been heard yet, and saying it would
       answer the room of five seconds ago. That was the AI that "does
       not listen": asked something straight out, it said its piece
       and only came to the question afterwards, if at all. */
    const fresh = speaking && !speaking.firm && !speaking.chat && speaking.audioAt === null
      && speaking.id !== AI.CLAUDIA && isBot(speaking.id) && inEarshot(p.id, speaking.id);
    const mine = fresh && speaking.origin && speaking.origin.id === p.id;
    if (fresh && (mine || wordsOf(m.text).length >= 3 || mentions(m.text, nameOf(speaking.id)))) {
      const origin = speaking.origin;
      AI.hush(speaking.id, true);
      finishTurn(speaking.id);
      thread = null;
      if (mine && !heardLast) heardLast = Object.assign({}, origin, { at: Date.now() });
      else if (!mine) rememberQuestion(origin);
    }
    interrupt(p.id, m.text);
    const s = Session.state;
    const turret = s.phase === 'night';
    humanTalk.push({ id: p.id, at: Date.now() });
    if (humanTalk.length > 12) humanTalk.shift();
    const solo = !turret ? oneOnOneBot(p.id, s) : null;
    note(p.id, p.name, m.text, turret ? 'turret' : 'room', turret ? null : earsOf(p.id), solo ? solo.id : null);
    if (turret) readOrder(p, m.text);
    // a person talking over a conversation the AIs were having ends it
    thread = null;
    pendingAI = null;
    aiRun = 0;
    /* Somebody said an AI's name: that AI is next, if it may speak at
       all. A name of somebody gone is a name, not a question to them —
       the dead do not answer from the grave. */
    const named = [];
    const audience = listeners(p.id, s).map(b => b.id);
    for (const b of bots) {
      if (!audience.includes(b.id)) continue;
      if (mentions(m.text, b.name)) {
        named.push(b.id);
        const st = state.get(b.id);
        if (st) st.addressed = Date.now();
      }
    }
    /* Held until the room goes quiet, so a sentence transcribed in three
       pieces is answered once, as the whole sentence. */
    {
      if (heardLast && heardLast.id !== p.id) {
        rememberQuestion(heardLast);
        heardLast = null;
      }
      if (!heardLast) heardLast = unanswered.get(p.id);
      unanswered.delete(p.id);
      const same = heardLast && Date.now() - heardLast.at < 8000
        && audience.length === heardLast.audience.length && audience.every(id => heardLast.audience.includes(id));
      named.sort((a, b) => Number(calledBy(m.text, nameOf(b))) - Number(calledBy(m.text, nameOf(a))));
      heardLast = {
        id: p.id, name: p.name, at: Date.now(), audience,
        text: ((same ? heardLast.text + ' ' : '') + m.text).slice(-400),
        named: same ? [...new Set(heardLast.named.concat(named))] : named,
        intent: same ? heardLast.intent : null,
        final: !!m.final,
        ended: 0,
      };
    }
  }

  /* Words, for comparing what a microphone heard with what was said
     out loud a moment ago. */
  const wordsOf = (t) => String(t || '').toLowerCase().split(/[^a-z\u00c0-\u024f']+/).filter(w => w.length > 1);
  /* What a transcript says once the words an AI or Claudia has just said
     aloud are taken out of it: `null` if it was all echo, the text if
     none of it was, and the remainder if it was both. */
  /* Measured from when the voice stopped, not when its words arrived: a
     six-second sentence's echo is transcribed after it ends, and counted
     from its start it came back as the person's own words — the AIs
     then answered somebody for what an AI had said. */
  const ECHO_RECENT_MS = 3000;
  function isEchoLine(l, now) {
    if (l.chat || (l.who !== AI.CLAUDIA && !isBot(l.who))) return false;
    if (speaking && l.who === speaking.id && l.t >= speaking.since) return true;
    if (l.who === AI.CLAUDIA && typeof Voice !== 'undefined'
        && (Voice.speaking || (now - l.t < 20000 && Voice.sinceSpoke < ECHO_RECENT_MS))) return true;
    return now - Math.max(l.t, l.until || 0) < ECHO_RECENT_MS;
  }
  function unEcho(text) {
    // Only subtract an ordered phrase. Shared vocabulary alone would
    // erase "I was NOT in the kitchen" after "I was in the kitchen".
    const tokens = Array.from(String(text || '').matchAll(/[a-z\u00c0-\u024f']{2,}/gi));
    if (tokens.length < 2) return text;
    const words = tokens.map(m => m[0].toLowerCase());
    const now = Date.now();
    for (let i = lines.length - 1; i >= 0 && now - lines[i].t < ECHO_MS; i--) {
      const l = lines[i];
      if (!isEchoLine(l, now)) continue;
      // A two-word answer is only echo during the original turn.
      if (words.length === 2 && !(speaking && l.who === speaking.id && l.t >= speaking.since)) continue;
      const said = wordsOf(l.text);
      // Longest common contiguous phrase, keeping just one row of lengths.
      const lengths = new Uint16Array(said.length + 1);
      let best = 0, end = 0;
      for (let j = 0; j < words.length; j++) {
        for (let k = said.length; k > 0; k--) {
          lengths[k] = words[j] === said[k-1] ? lengths[k-1] + 1 : 0;
          if (lengths[k] > best) { best = lengths[k]; end = j; }
        }
      }
      if (best === words.length) return null;
      if (best < 3 || best < words.length * 0.7) continue;
      const before = text.slice(0, tokens[end-best+1].index);
      const after = text.slice(tokens[end].index + tokens[end][0].length);
      const rest = (before + ' ' + after).trim();
      // A single changed word can reverse the meaning of the whole line.
      if (wordsOf(rest).length === 1 && !bots.some(b => mentions(rest,b.name))) return text;
      return rest;
    }
    return text;
  }

  /* More than one person talking to each other: usually leave a longer
     gap before joining, apart from the occasional assertive turn. */
  function humansTalkingTogether() {
    const now = Date.now();
    const ids = new Set(humanTalk.filter(x => now - x.at < TALK_TOGETHER_MS).map(x => x.id));
    return ids.size >= 2;
  }

  /* Names, as speech-to-text hears them. These are Highland names and
     the transcriber spells what it heard — "Mhairi" comes back as
     "Vari", "Catriona" as "Katrina" — so an exact match missed exactly
     the people most likely to be spoken to. */
  const SOUNDS_LIKE = {
    mhairi: ['vari', 'vary', 'varie', 'vahri', 'varri', 'mhari', 'mari', 'marie'],
    catriona: ['katrina', 'catrina', 'katriona', 'caitriona', 'katrine'],
    elspeth: ['elsbeth', 'elspet', 'elsbet'],
    struan: ['strewn', 'struen', 'strawn', 'stroan', 'stuan'],
    lachlan: ['lochlan', 'lachlin', 'locklan', 'lochlin', 'lacklan', 'locklin'],
    ainsley: ['ainslie', 'ainslee', 'ansley', 'annsley'],
    kirsty: ['kirstie', 'kirsti', 'kirstey', 'kristy', 'kirstin'],
    callum: ['calum', 'kallum', 'calem'],
    morag: ['moraig', 'morak', 'morrag', 'morog'],
    hamish: ['haymish', 'hameesh'],
    fergus: ['fergis', 'ferguson'],
    fiona: ['fionna', 'fionah'],
    isla: ['islay', 'isle', 'eila', 'ayla', 'isler'],
    douglas: ['dougie', 'duglas', 'doug'],
  };
  function editsApart(a, b) {
    if (Math.abs(a.length - b.length) > 1) return 2;
    const row = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      let prev = row[0]; row[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const cur = row[j];
        row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
        prev = cur;
      }
    }
    return row[b.length];
  }
  /* Whole words only. A name found inside another word is not a name:
     "anybody" is not Bo, "grab" is not Rab and "Islay" is not Isla — and
     treating them as names made the AIs fall silent, leaving a remark to
     the room "to" somebody who was never mentioned. */
  function mentions(text, name) {
    const lower = String(text || '').toLowerCase();
    const want = String(name || '').toLowerCase().trim();
    if (!want) return false;
    const words = lower.split(/[^a-z\u00c0-\u024f']+/).map(w => w.replace(/'s$/, '').replace(/'/g, '')).filter(Boolean);
    const parts = want.split(/\s+/);
    for (let i = 0; i + parts.length <= words.length; i++) {
      if (parts.every((p, k) => words[i + k] === p)) return true;
    }
    const alias = SOUNDS_LIKE[want] || [];
    for (const word of words) {
      if (alias.indexOf(word) >= 0) return true;
      if (want.length >= 5 && word.length >= 4 && editsApart(word, want) <= 1) return true;
    }
    return false;
  }

  /* Let a contestant get their opening out. A brief overlapping word is
     not a takeover; continued speech from the same nearby person is. */
  function interrupt(humanId, text) {
    if (thread && Session.playerById(humanId) && Session.playerById(humanId).alive) thread = null;
    if (!speaking || speaking.id === AI.CLAUDIA || speaking.firm || speaking.carry) return;
    const p = Session.playerById(humanId);
    if (!p || !p.alive || !inEarshot(humanId, speaking.id)) return;
    const now = Date.now();
    let overlap = speaking.overlap;
    if (!overlap || overlap.id !== humanId || now - overlap.last > INTERRUPT_GAP_MS) {
      overlap = speaking.overlap = { id: humanId, since: now, last: now };
    }
    overlap.last = now;
    const words = String(text || '').toLowerCase().match(/[a-z\u00c0-\u024f0-9]+/g) || [];
    const phrase = words.join(' ');
    /* Interim results are repeated as finals, sometimes several times.
       Time between copies is not evidence of somebody still talking. A
       short acknowledgement also leaves the current sentence intact. */
    if (overlap.text === phrase) return;
    overlap.text = phrase;
    if (words.length < INTERRUPT_WORDS) return;
    if (speaking.audioAt === null || now - speaking.audioAt < SPEECH_GRACE_MS
        || now - overlap.since < INTERRUPT_HOLD_MS) return;
    AI.hush(speaking.id, true);
    finishTurn(speaking.id);
  }

  function onText(m) {
    if (!active) return;
    const s = Session.state;
    if (m.id === AI.CLAUDIA) {
      note(AI.CLAUDIA, 'Claudia', m.text, 'room');
      if (!claudiaScripted) Net.send({ type: 'cue', text: m.text, voice: true, id: 'claudia' });
      else Net.send({ type: 'cue', text: m.text, voice: true, id: 'claudia', quiet: true });
      claudiaScripted = false;
      return;
    }
    const b = bots.find(x => x.id === m.id);
    if (!b) return;
    /* A reply written in the Traitors' chat goes there and nowhere else:
       no caption, no room transcript, whatever else is going on. */
    const mine = speaking && speaking.id === b.id;
    // A silent ballot/offer tool call never prints captions or leaks into the room transcript.
    if (!mine && (silentTurns.get(b.id) || 0) > Date.now()) return;
    if ((mine && speaking.chat) || (!mine && (lateChat.get(b.id) || 0) > Date.now())) {
      if (mine && speaking.onText) { const started = speaking.onText; speaking.onText = null; started(); }
      const words = cleanChat(m.text);
      if (!words || !(Session.playerById(b.id) || {}).alive) return;
      note(b.id, b.name, words, 'turret', null, null, true);
      if (typeof TraitorChat !== 'undefined' && TraitorChat.postFor) TraitorChat.postFor(b.id, words);
      return;
    }
    // A cancelled/deferred turn can still deliver text after Claudia takes over.
    if (botSpeechBlocked(s, b.id)) { AI.hush(b.id, true); return; }
    // nor does anybody hear from somebody who is out of the game
    if (!(Session.playerById(b.id) || {}).alive) { AI.hush(b.id, true); return; }
    // a word to the dead: dropped before most of it is heard, and never remembered
    const ghost = talksToGone(m.text);
    if (ghost) {
      AI.hush(b.id, true);
      if (speaking && speaking.id === b.id) finishTurn(b.id);
      renew(b.id);
      return;
    }
    /* A Traitor giving itself away out loud — the plan from the chat, the
       poison in its own hand — is cut off as its words arrive, which is
       as its voice starts: a syllable, not the confession. */
    if (s.phase !== 'night' && givesAway(b.id, m.text)) {
      AI.hush(b.id, true);
      if (speaking && speaking.id === b.id) finishTurn(b.id);
      return;
    }
    if (speaking && speaking.id === b.id && speaking.onText) {
      const started = speaking.onText;
      speaking.onText = null;
      started();
    }
    const turret = s.phase === 'night';
    const turn = speaking && speaking.id === b.id ? speaking : null;
    const st = state.get(b.id);
    const addressee = (turn && (turn.to || (turn.origin && turn.origin.id))) || (st && st.with) || null;
    note(b.id, b.name, m.text, turret ? 'turret' : 'room', turret ? null : earsOf(b.id), addressee);
    if (thread && thread.waiting === b.id) thread.said.push({ id: b.id, name: b.name, text: m.text });
    spokeTo(b, m.text, s);
    /* Captions follow the voice: by day a line from across the house is
       not something your screen should print. */
    if (!turret) Net.send({ type: 'cue', text: m.text, voice: true, id: b.id,
                            near: s.phase === 'tasks' ? (earsOf(b.id) || []) : undefined });
  }

  function onDone(m) {
    if (m.id === AI.CLAUDIA) hostSpeech(false);
    if (speaking && speaking.id === m.id) {
      const secs = (Date.now() - speaking.since) / 1000;
      if (typeof Moderator !== 'undefined') Moderator.credit(m.id, Math.min(secs, 30));
      const c = typeof CastleBots !== 'undefined' && CastleBots.company ? CastleBots.company(m.id) : null;
      if (c && c.with && c.kind !== 'flee' && Session.state && Session.state.phase === 'tasks'
          && oneOnOneBot(c.with, Session.state)) {
        engageIfClose(m.id, c.with, Session.state);
      }
      finishTurn(m.id);
    } else if (silentTurns.has(m.id)) {
      silentTurns.delete(m.id);
    }
  }

  /* After a written turn ends, whatever that voice says for a few
     seconds more is still the chat reply arriving late — never words
     for the room. */
  const lateChat = new Map();        // bot id -> Date.now() until which its words are chat
  const silentTurns = new Map();     // bot id -> Date.now() until which silent ballot/offer text is dropped
  function finishTurn(id) {
    // when this voice stopped: its words can still come back through a microphone for a moment
    if (speaking && speaking.id === id) {
      const end = Date.now();
      for (let i = lines.length - 1; i >= 0 && lines[i].t >= speaking.since - 50; i--) if (lines[i].who === id) lines[i].until = end;
    }
    const st = state.get(id);
    if (st) { st.last = Date.now(); st.said++; }
    if (speaking && speaking.id === id && !speaking.chat && speaking.audioAt !== null && id !== AI.CLAUDIA) lastBotHeard = Date.now();
    if (speaking && speaking.id === id && speaking.chat) lateChat.set(id, Date.now() + 10000);
    if (speaking && speaking.id === id) {
      const cb = speaking.after;
      speaking = null;
      if (cb) cb();
    }
    if (thread && thread.waiting === id) {
      thread.waiting = null;
      thread.nextAt = Date.now() + 450 + Math.random() * 850;
    }
    if (renewing.has(id)) renew(id);
  }

  function hostSpeech(on) {
    Net.send({ type: 'cue', id: 'claudia', voice: true,
      text: on ? 'Claudia is speaking.' : 'Claudia has finished.', vars: { speaking: String(on) } });
  }

  /* `o.chat`: a written reply in the Traitors' chat. Nobody hears it, so
     nothing that holds the AIs' voices back holds it back. */
  function speak(id, cue, after, firm, onText, o) {
    const chat = !!(o && o.chat);
    if (!active || (!chat && id !== AI.CLAUDIA && botSpeechBlocked(Session.state, id))) return false;
    if (id === AI.CLAUDIA && typeof Voice !== 'undefined' && Voice.reading) return false;
    // A dropped voice socket is removed by AI. Reopen it on demand so
    // this request queues behind its settings instead of vanishing.
    if (id !== AI.CLAUDIA && !AI.agent(id)) renew(id);
    speaking = { id, since: Date.now(), audioAt: null, overlap: null, chat,
      after: after || null, firm: !!firm, onText: onText || null, to: null, ally: false };
    if (id !== AI.CLAUDIA) lastBotTurn = Date.now();
    freshen(id, false);
    const self = id === AI.CLAUDIA ? null : Session.playerById(id);
    /* The facts go first, and the dead go last as well: a model reads the
       end of what it is given hardest, and an AI asking a poisoned man
       where he was last night is the mistake people notice most. */
    const gone = Session.state ? goneList(Session.state) : [];
    AI.ask(id, factsNow(Session.state) + '\n'
      + (self ? '[You are ' + self.name + '. Anybody named in quotes below is somebody else talking, not you; never answer as them or speak for them.]\n' : '')
      + (self && !chat ? aloudTag(id) : '')
      + cue
      + (gone.length ? '\n[Remember: ' + gone.map(g => g.name).join(', ') + ' ' + (gone.length > 1 ? 'are' : 'is')
        + ' out of the game and cannot hear or answer. Do not address them, ask them anything, or suggest voting for them.]' : ''),
      chat ? { muted: true } : undefined);
    return true;
  }
  const GIVES_AWAY = [
    /\b(?:I|we)\s+(?:just\s+|already\s+|finally\s+)?(?:slipped|gave|handed|passed|got|put)\s+(?:\w+\s+){0,3}?(?:the|my|our)\s+poison\b/i,
    /\b(?:I|we)(?:'ve|\s+have)?\s+(?:just\s+|already\s+)?(?:poisoned|murdered)\b/i,
    /\b(?:I|we)(?:'m|'re|\s+am|\s+are)\s+(?:carrying|holding)\s+the\s+poison\b/i,
    // ("So I'm the Traitor now, am I?" is a defence, not a confession: not matched)
    /\bmy\s+fellow\s+traitor\b|\b(?:the|our)\s+traitors'?\s+chat\b/i,
    /\b(?:in|on)\s+(?:the|our)\s+chat\b|\bas\s+we\s+(?:agreed|planned)\b/i,
  ];
  function givesAway(id, text) {
    if ((Session.privateView(id) || {}).role !== 'traitor') return false;
    return GIVES_AWAY.some(re => re.test(String(text || '')));
  }

  /* A Traitor's voice has two channels in one conversation: the secret
     typed chat and its own voice in the room. Every spoken turn says
     which it is, or the plan written in the chat a minute ago comes out
     at the round table ("slipping him the poison already"). */
  function aloudTag(id) {
    const v = Session.privateView(id) || {};
    if (v.role !== 'traitor') return '';
    const night = Session.state && Session.state.phase === 'night';
    return '[SPOKEN OUT LOUD' + (night ? ', in the turret' : ' — every contestant in earshot hears this, Faithfuls included')
      + '. Nothing from the secret Traitors\' chat may be said aloud: no plans, no poison, no names you agreed there, and never mention that a chat exists.]\n';
  }

  function askSilent(id, cue) {
    if (!active || botSpeechBlocked(Session.state, id)) return false;
    freshen(id, false);
    silentTurns.set(id, Date.now() + 25000);
    const self = Session.playerById(id);
    const gone = Session.state ? goneList(Session.state) : [];
    AI.ask(id, factsNow(Session.state) + '\n'
      + (self ? '[You are ' + self.name + '. Anybody named in quotes below is somebody else talking, not you; never answer as them or speak for them.]\n' : '')
      + cue
      + (gone.length ? '\n[Remember: ' + gone.map(g => g.name).join(', ') + ' ' + (gone.length > 1 ? 'are' : 'is')
        + ' out of the game and cannot hear or answer. Do not address them, ask them anything, or suggest voting for them.]' : ''),
      { muted: true });
    return true;
  }

  /* A voice model writes for the ear: strip what would read oddly. */
  function cleanChat(t) {
    return String(t || '').replace(/\*[^*]{0,40}\*/g, ' ').replace(/\[[^\]]{0,60}\]/g, ' ')
      .replace(/^\s*["“]|["”]\s*$/g, '').replace(/\s+/g, ' ').trim().slice(0, 280);
  }

  /* ---------------- AIs talking to each other ----------------
     One AI says another's name — a question, a challenge, "Fergus, you
     were there" — and that one answers next, as a person would. A few
     exchanges at most, then the people get the room back; a person
     speaking ends it at once. */
  const AI_RUN_MAX = 3;
  /* Spoken to, not merely mentioned: "Isla, where were you?", "what do
     you think, Isla?", or any question with their name in it. "I agree
     with Fergus" is not Fergus's turn. */
  function addresses(text, name) {
    if (!mentions(text, name)) return false;
    const n = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return /\?/.test(text) || new RegExp('(?:^|[.!?]\\s*)' + n + '\\b', 'i').test(text)
      || new RegExp(',\\s*' + n + '\\s*[.!?]', 'i').test(text);
  }
  function calledBy(text, name) {
    if (!mentions(text, name)) return false;
    const n = String(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp('(?:^|[.!?]\\s*)(?:hey\\s+|oi\\s+)?' + n + '\\s*[,?!]', 'i').test(text)
      || new RegExp(',\\s*' + n + '\\s*[.!?]*\\s*$', 'i').test(text);
  }
  function hears(listenerId, speakerId, s) {
    const p = Session.playerById(listenerId);
    if (!p || !p.alive) return false;
    if (s.phase === 'night') return (Session.privateView(listenerId) || {}).role === 'traitor';
    return inEarshot(speakerId, listenerId);
  }
  function spokeTo(b, text, s) {
    const turn = speaking && speaking.id === b.id ? speaking : null;
    if (pendingAI && pendingAI.from === b.id && turn && pendingAI.turn === turn) {
      pendingAI.text = (pendingAI.text + ' ' + text).slice(-400);     // the rest of the same turn
      return;
    }
    const meant = turn && turn.to ? bots.find(x => x.id === turn.to) : null;
    // the first name said is usually the one spoken to: "Isla, where were you?"
    const at = (o) => { const i = String(text).toLowerCase().indexOf(o.name.toLowerCase()); return i < 0 ? 1e9 : i; };
    const to = meant || bots.filter(o => o.id !== b.id && addresses(text, o.name) && hears(o.id, b.id, s))
      .sort((x, y) => at(x) - at(y))[0];
    if (!to || !hears(to.id, b.id, s)) return;
    pendingAI = { from: b.id, to: to.id, text: String(text).slice(0, 400), at: Date.now(), ally: !!(turn && turn.ally), turn };
  }

  function answerAI(s, quiet) {
    const p = pendingAI;
    const from = bots.find(x => x.id === p.from), to = bots.find(x => x.id === p.to);
    if (!from || !to || Date.now() - p.at > 20000 || aiRun >= AI_RUN_MAX || !hears(to.id, from.id, s)) { pendingAI = null; return; }
    // a breath after they finish; a person who starts talking goes first
    if (quiet < QUIET_BEFORE_BOT || Date.now() - state.get(from.id).last < 700) return;
    pendingAI = null;
    aiRun++;
    state.get(to.id).with = from.id;
    const origin = { id: from.id, name: from.name, text: p.text, named: [to.id] };
    thread = { origin, said: [], left: 0, waiting: to.id, nextAt: 0, used: new Set([to.id, from.id]) };
    const where = s.phase === 'tasks' ? castleWhere(to, from)
      : s.phase === 'night' ? 'It is night. You are in the turret, meeting in secret with your fellow Traitor, where nobody else can hear.'
      : 'Right now: ' + phaseWords(s) + '.';
    let deal = '';
    if (p.ally || ALLY.test(p.text)) {
      const d = willAlly(to.id, from.id);
      if (d.agree) makePact(to.id, from.id, from.id);
      deal = ' ' + allyAnswer(to, from, d);
    }
    speak(to.id, where + ' ' + from.name + ' just said to you: "' + p.text + '". '
      + 'Answer ' + from.name + ' out loud, directly and as yourself, in one or two short sentences — agree, push back, or ask them something pointed.'
      + deal
      + (aiRun < AI_RUN_MAX - 1 ? ' You can put a question back to them, or bring somebody else in by name.' : ' Then leave room for the others.')
      + strategyCue(to, s));
  }

  /* At breakfast, in the lulls between arrivals, the table talks among
     itself: an AI turns to somebody — usually another AI — about last
     night. A few times a breakfast at most. */
  function roomTurn(s, quiet) {
    if (s.phase !== 'breakfast' || roomRemarks >= 3 || quiet < 12 || Date.now() - lastBotTurn < 12000
        || Date.now() < leaveRoomUntil) return;
    const living = bots.filter(b => (Session.playerById(b.id) || {}).alive);
    if (!living.length) return;
    living.sort((a, b) => state.get(a.id).said - state.get(b.id).said);
    const b = living[0];
    const others = Session.alive().filter(p => p.id !== b.id);
    if (!others.length) return;
    const ais = others.filter(p => p.bot);
    const to = ais.length && Math.random() < 0.6 ? ais[Math.floor(Math.random() * ais.length)] : others[Math.floor(Math.random() * others.length)];
    roomRemarks++;
    if (speak(b.id, 'Right now: ' + phaseWords(s) + '. Turn to ' + to.name + ' and say one or two short sentences to them by name about last night — who you think did it and why, or ask them straight out where they were or who they suspect.'
      + focusFor(b))) speaking.to = to.bot ? to.id : null;
  }

  /* By day, two AIs working side by side have a word. With somebody in
     earshot it is spoken — overhear it if you can; with nobody about it
     happens off-stage, and they simply remember it. */
  const PAIR_GAP = 30000;
  function pairTick(s, quiet) {
    if (quiet < 3 || Date.now() - lastPairAt < PAIR_GAP || Date.now() - lastBotTurn < ROOM_TURN_GAP
        || Date.now() < leaveRoomUntil || typeof CastleBots === 'undefined' || !CastleBots.running
        || typeof CastleNet === 'undefined') return false;
    lastPairAt = Date.now();
    const busy = (id) => !!(CastleBots.company && CastleBots.company(id));
    const free = bots.filter(b => (Session.playerById(b.id) || {}).alive && !busy(b.id));
    const pairs = [];
    for (let i = 0; i < free.length; i++) {
      for (let j = i + 1; j < free.length; j++) {
        const a = free[i], c = free[j];
        const pa = CastleNet.get(a.id), pc = CastleNet.get(c.id);
        if (!pa || !pc || pa.room !== pc.room || Math.hypot(pa.x - pc.x, pa.z - pc.z) > 6 || !inEarshot(a.id, c.id)) continue;
        const key = s.day + ':' + [a.id, c.id].sort().join(':');
        if (pairedToday.has(key)) continue;
        const heard = s.players.some(p => !p.bot && p.alive && (inEarshot(p.id, a.id) || inEarshot(p.id, c.id)));
        pairs.push({ a, c, key, heard });
      }
    }
    if (!pairs.length) return false;
    const pool = pairs.some(p => p.heard) ? pairs.filter(p => p.heard) : pairs;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    pairedToday.add(pick.key);
    const [a, c] = Math.random() < 0.5 ? [pick.a, pick.c] : [pick.c, pick.a];
    if (!pick.heard) { quietWord(a, c, s); return true; }
    return openPair(a, c, s);
  }

  function openPair(a, c, s) {
    const va = Session.privateView(a.id) || {};
    const traitor = va.role === 'traitor';
    const where = 'You are doing your jobs in ' + roomWords((CastleNet.get(a.id) || {}).room) + ', and ' + c.name
      + ' is working right beside you. Other people are close enough to overhear.';
    let cue, ally = false;
    if ((va.partners || []).indexOf(c.id) >= 0) {
      cue = where + ' ' + c.name + ' is your fellow Traitor, but people can hear you: say something to ' + c.name
        + ' by name like two Faithfuls would — the jobs, or a harmless guess about who did it. Never hint at the poison or your roles.';
    } else if (!pactOf(a.id, c.id) && alliesOf(a.id).length < 2 && willAlly(a.id, c.id).agree && Math.random() < 0.5) {
      ally = true;
      cue = where + ' Ask ' + c.name + ', by name, in one or two short sentences, whether they want to team up — compare notes and vote together — and give one real reason you trust them.'
        + (traitor ? ' Secret: a Faithful ally is cover for a Traitor. Sound sincere.' : '');
    } else {
      const top = suspicion(a.id, traitor).find(x => x.id !== c.id && x.score > 0);
      cue = where + ' Say something to ' + c.name + ' by name: '
        + (top ? 'tell them you have doubts about ' + top.name + (traitor || !top.why.length ? '' : ' (' + top.why.slice(0, 2).join('; ') + ')') + ' and ask what they make of it.'
               : 'ask them who they suspect so far, and why.')
        + ' One or two short, natural sentences.'
        + (traitor ? ' Secret Traitor goal: steer them onto a Faithful with a real detail; never reveal your role.' : '');
    }
    thread = null;
    if (!speak(a.id, cue + focusFor(a))) return false;
    speaking.to = c.id;
    speaking.ally = ally;
    state.get(a.id).with = c.id;
    return true;
  }

  /* A word in private, caught: two AIs who were talking quietly, and a
     person who walks into earshot of them. They stop, and look at you —
     the host tells that person's screen (a 'huddleHush' cue, which only
     their screen stages), once per huddle. Only while it is fresh, and
     only while the two are still together in that room. */
  const HUDDLE_MS = 45000;
  const huddles = [];
  function huddleTick(s) {
    const now = Date.now();
    for (let i = huddles.length - 1; i >= 0; i--) {
      const h = huddles[i];
      const pa = CastleNet.get(h.a), pc = CastleNet.get(h.c);
      if (now > h.until || h.day !== s.day || !pa || !pc || pa.room !== h.room || pc.room !== h.room
          || !(Session.playerById(h.a) || {}).alive || !(Session.playerById(h.c) || {}).alive) { huddles.splice(i, 1); continue; }
      const walker = s.players.find(p => !p.bot && p.alive && !h.near.has(p.id) && (inEarshot(p.id, h.a) || inEarshot(p.id, h.c)));
      if (!walker) continue;
      huddles.splice(i, 1);
      Net.send({ type: 'cue', set: 'huddleHush', vars: { a: h.a, c: h.c, to: walker.id, room: h.room } });
      remember(h.a, null, walker.name + ' walked in on you and ' + nameOf(h.c) + ' talking quietly, and you both stopped.');
      remember(h.c, null, walker.name + ' walked in on you and ' + nameOf(h.a) + ' talking quietly, and you both stopped.');
    }
  }

  function quietWord(a, c, s) {
    const room = roomWords((CastleNet.get(a.id) || {}).room);
    const ta = (Session.privateView(a.id) || {}).role === 'traitor', tc = (Session.privateView(c.id) || {}).role === 'traitor';
    if (ta && tc) return;          // partners keep the real talk for the turret
    // the two of them, heads together, for a while: anybody who walks in on it sees them stop
    const pa = CastleNet.get(a.id);
    if (pa && pa.room) {
      const near = new Set(s.players.filter(p => !p.bot && p.alive && (inEarshot(p.id, a.id) || inEarshot(p.id, c.id))).map(p => p.id));
      huddles.push({ a: a.id, c: c.id, room: pa.room, day: s.day, until: Date.now() + HUDDLE_MS, near });
      if (huddles.length > 6) huddles.shift();
    }
    const tell = (from, to, traitor) => {
      const top = suspicion(from.id, traitor).find(x => x.id !== to.id && x.score > 0);
      if (!top) return;
      remember(to.id, null, 'between jobs in ' + room + ', ' + from.name + ' told you quietly they have doubts about ' + top.name
        + (!traitor && top.why.length ? ' — they say ' + top.name + ' ' + top.why[0] : '') + '.');
      stances.push({ day: s.day, who: from.id, about: top.id, kind: 'accuse', ears: [to.id] });
    };
    tell(a, c, ta);
    tell(c, a, tc);
    if (!pactOf(a.id, c.id) && alliesOf(a.id).length < 2 && alliesOf(c.id).length < 2
        && willAlly(a.id, c.id).agree && willAlly(c.id, a.id).agree && Math.random() < 0.5) {
      makePact(a.id, c.id, a.id);
      remember(a.id, null, 'between jobs in ' + room + ', you and ' + c.name + ' agreed to work together.');
      remember(c.id, null, 'between jobs in ' + room + ', you and ' + a.name + ' agreed to work together.');
    }
  }

  /* ---------------- alliances, out loud ----------------
     "Morag, want to team up?" — the AI decides in code, from its read,
     and the cue tells it what it decided, so its words match the deal.
     "Our alliance is over" ends one. A yes to an AI's own proposal
     seals it. */
  const ALLY = /\b(?:alliance|allies|ally|team up|teaming up|work together|working together|stick together|each other'?s backs?|got your back|have your back|be a team|join forces|vote together|on my side|trust each other|partner up|pact)\b/i;
  const UNALLY = /\b(?:alliance is over|alliance is off|break (?:our|the|this) alliance|end (?:our|the|this) alliance|no longer allies|not allies any ?more|you betrayed me)\b/i;

  function allyAnswer(b, other, d) {
    const traitor = (Session.privateView(b.id) || {}).role === 'traitor';
    if (d.agree) {
      return d.why === 'already' ? 'You are already allies with ' + other.name + ': reassure them in one short sentence.'
        : 'You have decided to say YES to an alliance with ' + other.name + ': shake on it out loud and say one thing you will do together — compare notes, vote together, watch each other\'s backs.'
          + (traitor && d.why !== 'partner' ? ' Secret: a Faithful ally is the best cover a Traitor has — be warm, and use them.' : '');
    }
    return {
      distrust: 'You will NOT ally with ' + other.name + ': you suspect they could be a Traitor. Dodge it politely without accusing them — "let\'s see how the table goes".',
      betrayed: 'You will NOT ally with ' + other.name + ': they broke an alliance with you before. Say no, and remind them why.',
      unsure: 'You are not sure about ' + other.name + ' yet: do not commit — say you want to see how they vote first.',
      full: 'You already have allies and will not spread yourself thin: say no kindly and keep it friendly.',
    }[d.why] || 'Say no kindly.';
  }

  function allianceIntent(s, quiet) {
    const h = heardLast;
    if (!h || h.intent || h.allied === h.text || quiet < turnGap(h) || s.phase === 'night') return;
    h.allied = h.text;
    const near = audienceNow(h, s);
    if (!near.length) return;
    const named = near.find(b => h.named.indexOf(b.id) >= 0) || null;
    const said = '"' + h.text + '"';
    if (UNALLY.test(h.text)) {
      const b = named || near.find(b => pactOf(b.id, h.id));
      if (b && breakPact(b.id, h.id, h.id, h.name + ' ended it on day ' + (s.day + 1))) {
        answer(h, b, h.name + ' just said ' + said + ' — they have ended your alliance. React in one short sentence, as yourself: hurt, cool, or suspicious of why.');
      }
      return;
    }
    const ask = allyAsks.get(h.id);
    const asker = ask && Date.now() - ask.at < ASK_ANSWER_MS ? near.find(b => b.id === ask.bot) || null : null;
    if (asker && (!named || named === asker) && !ALLY.test(h.text)) {
      const t = h.text.toLowerCase().replace(/\bno (?:problem|worries)\b|\bnot a problem\b/g, 'sure');
      const y = t.search(YES), n = t.search(NO);
      if (y < 0 && n < 0) return;
      allyAsks.delete(h.id);
      if (n >= 0 && (y < 0 || n < y)) {
        answer(h, asker, h.name + ' turned down your alliance. Take it lightly in a few words — "fair enough" — but remember it.');
        return;
      }
      makePact(asker.id, h.id, asker.id);
      answer(h, asker, h.name + ' just said ' + said + ' to your alliance: you are allies now. ' + allyAnswer(asker, h, { agree: true, why: 'trust' }));
      return;
    }
    if (!ALLY.test(h.text)) return;
    // to whoever was named, or whoever they were already talking with
    const toPerson = !named && s.players.some(p => p.id !== h.id && !p.bot && mentions(h.text, p.name));
    if (toPerson) return;
    const partner = near.find(b => { const st = state.get(b.id); return st.with === h.id && Date.now() - st.last < 45000; });
    const b = named || asker || partner
      || (s.phase === 'tasks' && typeof CastleNet !== 'undefined' ? nearest(near, h.id, 8) : near.length === 1 ? near[0] : null);
    if (!b) return;
    if (asker === b) allyAsks.delete(h.id);
    const d = willAlly(b.id, h.id);
    if (d.agree) makePact(b.id, h.id, h.id);
    answer(h, b, h.name + ' just said ' + said + ' — they want an alliance with you. ' + allyAnswer(b, h, d));
  }

  /* ---------------- tool calls ---------------- */

  function onTool(m) {
    if (!active) return;
    for (const c of m.calls || []) {
      let args = {};
      try { args = c.arguments ? JSON.parse(c.arguments) : {}; } catch (e) { args = {}; }
      const answer = m.id === AI.CLAUDIA ? claudiaTool(c.name, args) : botTool(m.id, c.name, args);
      AI.tool(m.id, c.callId, c.name, JSON.stringify(answer));
      // the ballot is in: whatever that muted turn says next is not wanted
      if (answer && answer.ok && (c.name === 'vote_banish' || c.name === 'fire_decision')) closeSilent(m.id);
    }
  }

  /* A silent ballot is told not to speak, so Deepgram often never says
     that turn is over: the voice stayed "talking" through the slates,
     was cut off there, and its "Why?" a few seconds later was held back
     behind that cut-off turn (or dropped by the next one) until its ten
     seconds were up. It said nothing. The turn is closed as soon as the
     vote is in, so the voice is clear long before it is asked why. */
  function closeSilent(id) {
    if (!silentTurns.has(id) || (speaking && speaking.id === id)) return;
    silentTurns.delete(id);
    if (AI.speaking(id)) AI.hush(id, true);
  }

  function findByName(name, among) {
    const want = String(name || '').trim().toLowerCase();
    if (!want) return null;
    const list = among || Session.alive();
    const exact = list.find(p => p.name.toLowerCase() === want)
      || list.find(p => p.name.toLowerCase().startsWith(want) || want.startsWith(p.name.toLowerCase()));
    if (exact) return exact;
    const mentioned = list.filter(p => mentions(want, p.name));
    return mentioned.length === 1 ? mentioned[0] : null;
  }

  function botTool(botId, name, a) {
    const s = Session.state;
    const me = Session.playerById(botId);
    if (!me || !me.alive) return { ok: false, reason: 'You are out of the game.' };
    const f = s.finale;
    if (name === 'vote_banish') {
      if (!f || f.stage !== 'name') return { ok: false, reason: 'There is no vote open.' };
      const options = ballotOptions(botId);
      const t = findByName(a.name, options);
      if (!t) return { ok: false, reason: 'Choose one of: ' + options.map(p => p.name).join(', ') };
      const overrule = !!a.overrule && !!(Session.privateView(botId) || {}).wiseOne && s.phase === 'table'
        && !(s.wise && s.wise.used);
      Net.send({ type: 'name', playerId: botId, targetId: t.id, overrule });
      return { ok: true, voted: t.name, overrule };
    }
    if (name === 'fire_decision') {
      if (!f || f.stage !== 'decide') return { ok: false, reason: 'There is no decision open.' };
      const choice = a.choice === 'end' ? 'end' : 'banish';
      Net.send({ type: 'decide', playerId: botId, choice });
      return { ok: true, choice };
    }
    if (name === 'turret_choice') {
      const v = Session.privateView(botId);
      if (!v || !v.night || v.role !== 'traitor' || v.night.locked) return { ok: false, reason: 'Only a Traitor in the turret can do that.' };
      const kind = a.kind === 'recruit' ? 'recruit' : a.kind === 'carrier' ? 'carrier' : 'none';
      let target = null;
      if (kind === 'carrier') {
        const traitors = [me].concat((v.partners || []).map(id => Session.playerById(id)).filter(Boolean));
        target = findByName(a.name, traitors) || me;
      } else if (kind === 'recruit') {
        const faithful = Session.alive().filter(p => p.id !== botId && (v.partners || []).indexOf(p.id) < 0);
        target = findByName(a.name, faithful);
        if (!target || !v.night.canRecruit) return { ok: false, reason: 'You cannot offer that seat.' };
      }
      Net.send({ type: 'turretPick', playerId: botId, kind, targetId: target ? target.id : null });
      return { ok: true, kind, who: target ? target.name : null };
    }
    if (name === 'recruit_answer') {
      const v = Session.privateView(botId);
      if (!v || !v.offer) return { ok: false, reason: 'Nobody has offered you anything.' };
      Net.send({ type: 'recruitAnswer', playerId: botId, accept: !!a.accept });
      return { ok: true };
    }
    if (name === 'get_away') {
      if (s.phase !== 'tasks' || typeof CastleBots === 'undefined' || !CastleBots.running) return { ok: false, reason: 'Only by day in the castle.' };
      const c = CastleBots.company(botId);
      const from = findByName(a.name) || (c ? Session.playerById(c.with) : null);
      if (!from || from.id === botId) return { ok: false, reason: 'Say who you are getting away from.' };
      uneasy.add(botId + ':' + from.id);
      promptDirty = true;
      CastleBots.flee(botId, from.id);
      return { ok: true };
    }
    if (name === 'alliance') {
      const other = findByName(a.name);
      if (!other || other.id === botId) return { ok: false, reason: 'Name somebody still in the game.' };
      if (a.action === 'break') {
        return breakPact(botId, other.id, botId, me.name + ' ended it on day ' + (s.day + 1)) ? { ok: true } : { ok: false, reason: 'You were not allies.' };
      }
      // another AI decides for itself; a person said yes out loud, or the voice would not be calling this
      if (other.bot && !willAlly(other.id, botId).agree) return { ok: false, reason: other.name + ' has not agreed to it.' };
      makePact(botId, other.id, botId);
      return { ok: true, ally: other.name };
    }
    if (name === 'done_talking') {
      if (s.floor && s.floor.all && !s.floor.done) Net.send({ type: 'yieldFloor', playerId: botId });
      return { ok: true };
    }
    return { ok: false, reason: 'Unknown tool.' };
  }

  function claudiaTool(name, a) {
    if (!judgeAsk) return { ok: true };
    if (name === 'end_discussion') judgeAsk.verdict = 'close';
    else if (name === 'invite_player') {
      const p = findByName(a.name);
      judgeAsk.verdict = p ? 'invite:' + p.id : 'keep';
    } else judgeAsk.verdict = 'keep';
    return { ok: true };
  }

  function ballotOptions(voterId) {
    const f = Session.state.finale;
    return Session.alive().filter(p => p.id !== voterId && (!f.tied || f.tied.indexOf(p.id) >= 0));
  }

  /* ---------------- the clock ---------------- */

  /* How long a person has to have been quiet before an AI answers them.
     The recogniser says when a sentence ended (`final`: its endpoint;
     `ended`: a whole utterance over), and the words say whether it
     sounds finished: "so I think we should…", "and", "um" are a person
     still talking, not a person waiting for a reply. */
  // a sentence that ends on these has not ended, punctuated or not
  const TRAILING = /\b(?:and|but|because|cos|or|um+|uh+|er+m?)\W*$/i;
  // ...and on these, unless the recogniser heard it finish (a full stop, a question mark)
  const TRAILING_SOFT = /\b(?:so|like|the|a|an|i|if|that|with|to|of|my|your|is|was|were|we|they|i'm|i've|mean|maybe|just|about|for|in|at)\W*$/i;
  function turnGap(h, among) {
    const text = String((h && h.text) || '').trim();
    let gap;
    // (a `final` already has 0.4 s of silence behind it: the recogniser's endpoint)
    const done = /[?!.]["”']?$/.test(text);
    /* These count from the last word heard, which already arrives a
       moment after the person stopped, and the reply then takes a second
       or so to write and voice: 2.4 s here was a four-second silence
       before anybody answered. The trailing-word rule is what stops an
       AI cutting a sentence in half, not the length of the wait. */
    if (!text || TRAILING.test(text) || (!done && TRAILING_SOFT.test(text))) gap = 1.6;
    else if (h.ended && h.ended >= h.at) gap = done ? 0.3 : 0.6;
    else if (h.final) gap = done ? 0.45 : 0.8;
    else gap = 1.2;      // mid-utterance: the recogniser has not heard them stop
    // a question put to an AI by name is plainly for it
    if (h.named && h.named.length && /\?["”']?$/.test(text) && (h.final || h.ended)) gap = Math.min(gap, 0.35);
    return gap + (among ? 0.4 : 0);
  }

  function humansQuietFor() {
    return (Date.now() - lastHuman) / 1000;
  }

  /* A person's voice on the meters right now — anybody's, or only
     those within earshot of `near`. In the turret at night only a
     Traitor counts, the same as the words. A meter also hears a fan or
     a television, so a stretch counts only while it is new — the words
     take a second to arrive — or while it is still bringing words. */
  const VOICE_UNHEARD_MS = 2500;
  const wordsAt = new Map();         // person -> Date.now() of their last recognised words
  /* Somebody near actually saying words, by the recogniser, just now —
     not only a lit meter, which a fan, a breath or this AI's own voice
     coming back through a speaker also light. */
  const WORDS_FRESH_MS = 1500;
  function wordsNear(near) {
    const now = Date.now();
    for (const [id, at] of wordsAt) {
      if (now - at > WORDS_FRESH_MS) continue;
      const p = Session.playerById(id);
      if (p && p.alive && (!near || inEarshot(id, near))) return true;
    }
    return false;
  }
  function voiceNow(near) {
    const s = Session.state;
    if (!s || typeof VoiceChat === 'undefined' || !VoiceChat.voicedFor) return false;
    const now = Date.now();
    for (const p of s.players) {
      if (p.bot || !p.alive || !VoiceChat.voiced(p.id)) continue;
      if (VoiceChat.voicedFor(p.id) > VOICE_UNHEARD_MS && now - (wordsAt.get(p.id) || 0) > VOICE_UNHEARD_MS) continue;
      if (s.phase === 'night' && (Session.privateView(p.id) || {}).role !== 'traitor') continue;
      if (near && !inEarshot(p.id, near)) continue;
      return true;
    }
    return false;
  }

  function tick() {
    if (!active || !Session.state) return;
    const s = Session.state;
    refreshPrompts(false);
    if (speaking && speaking.chat && Date.now() - speaking.since > CHAT_TIMEOUT * 1000) {
      AI.hush(speaking.id, true);           // a reply that never came is not let out later
      finishTurn(speaking.id);
    }
    /* A reply that never comes, or never ends, is given up — and cut off
       as it is: freeing the turn while its voice runs on is how the next
       AI ended up talking over it. A line already being heard is timed
       from its first word, so a slow-to-write answer is not chopped. */
    if (speaking && !speaking.chat && Date.now() - (speaking.audioAt || speaking.since) > TURN_TIMEOUT * 1000) {
      if (speaking.id !== AI.CLAUDIA) AI.hush(speaking.id, true);
      finishTurn(speaking.id);
    }
    if (s.phase === 'hill') wiseTick(s);
    if (s.phase === 'tasks') huddleTick(s);
    if (voiceNow()) lastHuman = Date.now();
    const quiet = humansQuietFor();
    // the chat is written: nothing the room is hearing holds a reply in it back
    if (traitorChatTick(s)) return;
    // nobody talks over Claudia: an AI mid-sentence gives way to her
    if (botSpeechBlocked(s, s.floor && !s.floor.done ? s.floor.playerId : null)) {
      /* The game wants the room — a card, a camera move, the breath
         after Claudia. An AI already halfway through a sentence is let
         finish it; it is only cut off if Claudia herself starts talking
         (and she waits a few seconds for it first: see Voice.say). A
         sentence chopped off by a cutscene was the "interrupted by the
         game" the user kept hearing. */
      if (!botTalking() || claudiaTalkingNow()) pauseBots();
      return;
    }
    if (traitorChatOpenTick(s)) return;

    // the floor: a turn that belongs to an AI is spoken, then handed back
    const f = s.floor;
    if (f && !f.done && f.playerId && isBot(f.playerId)) {
      const key = 'floor:' + f.playerId + ':' + f.endsAt;
      if (!asked.has(key) && !speaking) {
        asked.add(key);
        const lastWords = s.finale && s.finale.stage === 'reveal' && s.finale.pending === f.playerId;
        const why = !lastWords && whyCue(f.playerId, s);
        speak(f.playerId, why ? why : lastWords
          ? 'You have just been banished by the table. Say your last words to them in two sentences. Never say or hint whether you were a Traitor or a Faithful — no "I am a…", no "I was a…" — because the castle reveals it right after you finish.'
          : 'It is your turn to speak by the fire, and nobody may interrupt.'
            + strategyCue({ id: f.playerId }, s)
            + saidAtFire(f.playerId, s)
            + ' Make your case in two sentences: who you suspect and why, or why you should be trusted.',
        () => setTimeout(() => {
          const st = Session.state;
          if (st && st.floor && st.floor.playerId === f.playerId) Net.send({ type: 'yieldFloor', playerId: f.playerId });
        }, 600), true);
      }
      return;
    }

    if (!speaking && (!f || f.done || f.all)) nextQuestion();
    // the open table: one AI at a time, in the gaps people leave
    if (f && !f.done && f.all) {
      // answers whoever spoke, chains on, and otherwise joins the argument itself
      chatTick(s, quiet);
      // an AI that has spoken its piece says so
      for (const b of bots) {
        const st = state.get(b.id), me = Session.playerById(b.id);
        if (!me || !me.alive || (f.ready || []).indexOf(b.id) >= 0) continue;
        if (st.said >= 3 && Date.now() - st.last > 12000) Net.send({ type: 'yieldFloor', playerId: b.id });
      }
      return;
    }

    // a person holding the floor is not to be talked over
    const floored = f && !f.done;
    if (s.phase === 'night') { nightTick(s); if (!floored) chatTick(s, quiet); return; }
    /* At the table and the fire the room talks only when Claudia has
       opened it (the debate, above) or handed someone the floor. The
       slates, the tie, the walk out, the pouches: nobody chats into
       those, even in the silences between Claudia's lines. */
    if ((s.phase === 'table' || s.phase === 'finale') && s.finale) {
      if (floored && f.playerId && !isBot(f.playerId) && askedOnFloor(s, quiet)) return;
      ballotTick(s);
      return;
    }
    // everywhere else — the hill, the castle by day, breakfast — the
    // AIs talk back when they are talked to
    if (s.phase === 'tasks') { intents(s, quiet); if (!heardLast && sayQueued(quiet)) return; }
    chatTick(s, quiet);
  }

  /* A person with the floor at the fire asks an AI something straight
     out — "Morag, why should I trust you?" — and stops. It is their
     floor, but a question asked to somebody's face is waiting for an
     answer: that AI gives one, briefly, once a floor. Without this the
     fire was the one place where nobody ever answered you. */
  function askedOnFloor(s, quiet) {
    const f = s.floor, h = heardLast;
    if (speaking || !h || h.id !== f.playerId || !h.named.length || !/\?/.test(h.text)) return false;
    if (Date.now() - h.at > 15000) { heardLast = null; return false; }
    const key = 'floor-ask:' + f.playerId + ':' + f.endsAt;
    if (asked.has(key) || voiceNow() || quiet < turnGap(h, false) + 0.5) return false;
    const b = bots.find(x => x.id === h.named[0] && (Session.playerById(x.id) || {}).alive);
    if (!b) return false;
    asked.add(key);
    heardLast = null;
    const ok = speak(b.id, 'Right now: ' + phaseWords(s) + '. ' + h.name + ' has the floor, and just asked you to your face: "' + h.text + '". '
      + 'Answer their question directly and honestly-sounding, in one or two short sentences, then stop — it is still their turn to speak.'
      + ' Respond to what they actually asked; do not make a speech of your own.');
    if (ok) speaking.origin = h;
    return ok;
  }

  /* What the others said at this fire, for an AI about to speak by it:
     whoever asked it something, or named it, is answered first. */
  function saidAtFire(botId, s) {
    if (s.phase !== 'finale') return '';
    const since = Date.now() - 4 * 60000;
    const me = nameOf(botId);
    const heard = lines.filter(l => !l.chat && l.scope !== 'turret' && l.t >= since && l.who !== botId
      && l.who !== AI.CLAUDIA && (!l.ears || l.ears.indexOf(botId) >= 0)).slice(-6);
    if (!heard.length) return '';
    const toMe = heard.filter(l => mentions(l.text, me));
    return ' Said at this fire so far: ' + heard.map(l => l.name + ': "' + l.text + '"').join(' / ') + '.'
      + (toMe.length ? ' ' + [...new Set(toMe.map(l => l.name))].join(' and ') + ' spoke to you or about you: answer them first, by name, before anything else.' : ' React to the strongest of those points.');
  }

  /* ---------------- ordinary conversation ----------------
     Talk to the room and the room talks back — the way a room does. One
     of them answers first, after the beat it takes a person to realise
     they are the one answering. Then, as often as not, somebody else
     picks it up; and with a full house, sometimes a third. Never two at
     once, never all of them. A person speaking ends the follow-up chain;
     a voice already underway gets its opening before giving way.

     Whoever was named answers. A remark aimed at another person by name
     is left to them. By day only the AIs in earshot can hear it at all. */
  let thread = null;     // { origin, said: [{ id, name, text }], left, waiting, nextAt, used: Set }
  let lastPhase = null;
  let lastBanter = 0;

  /* Claudia has the room while she is speaking, in the breath after she
     has, and anywhere between two sentences of a ceremony she is still in
     the middle of (the cameras and cards between lines are silent). */
  const AFTER_CLAUDIA_MS = 3500;     // a few seconds of room after she stops
  let claudiaLastBusy = 0;
  function claudiaBusy() {
    const now = Date.now();
    const talking = (claudiaLive && AI.speaking(AI.CLAUDIA))
      || (typeof Voice !== 'undefined' && !!Voice.speaking)
      || (typeof Scenes !== 'undefined' && (!!Scenes.performing || !!Scenes.botSpeechBlocked))
      || ceremonyOn();
    if (talking) claudiaLastBusy = now;
    return talking || now - claudiaLastBusy < AFTER_CLAUDIA_MS
      || (typeof Voice !== 'undefined' && Voice.sinceSpoke < AFTER_CLAUDIA_MS);
  }

  /* A ceremony is the letterbox being up (slates, a body, a banishment,
     a pouch): the gaps between its beats are silent on purpose, and an
     AI chatting into one of them was the "talking at the wrong time".
     The open debate is never a ceremony, whatever the bars say. */
  function ceremonyOn() {
    const s = Session.state;
    if (s && s.floor && !s.floor.done && s.floor.all) return false;
    return typeof Scenes !== 'undefined' && !!(Scenes.Cine && Scenes.Cine.barsOn);
  }

  /* An AI Claudia has just handed the floor to is not chatter: it was
     asked to speak, and three and a half seconds of nothing on top of the
     time its reply takes to write is a long dead pause on a 30-second
     clock. It waits only for her to actually stop, and a breath. */
  const FLOOR_AFTER_CLAUDIA_MS = 700;
  const floorTurn = (s, id) => !!id && !!s && !!s.floor && !s.floor.done && s.floor.playerId === id && isBot(id);
  function botSpeechBlocked(s, id) {
    if (!s || s.phase === 'hill' || s.phase === 'verdict') return true;
    const busy = claudiaBusy();
    if (!floorTurn(s, id)) return busy;
    const now = Date.now();
    const talking = (claudiaLive && AI.speaking(AI.CLAUDIA))
      || (typeof Voice !== 'undefined' && !!Voice.speaking)
      || (typeof Scenes !== 'undefined' && (!!Scenes.performing || !!Scenes.botSpeechBlocked));
    return talking || now - claudiaLastBusy < FLOOR_AFTER_CLAUDIA_MS
      || (typeof Voice !== 'undefined' && Voice.sinceSpoke < FLOOR_AFTER_CLAUDIA_MS);
  }

  /* One AI voice at a time, whatever let a second one through: a voice
     starting up that does not hold the turn — the tail of a reply given
     up on, a turn that outlived its slot — is cut off at once. Written
     chat replies and silent ballots make no sound and are left alone. */
  function outOfTurn(id) {
    if (!active || id === AI.CLAUDIA || !isBot(id)) return false;
    if (speaking && speaking.id === id) return false;
    if (silentTurns.has(id) || (lateChat.get(id) || 0) > Date.now()) return false;
    return true;
  }

  // an AI whose voice is coming out of the speakers right now
  function botTalking() {
    return !!(active && speaking && speaking.id !== AI.CLAUDIA && speaking.audioAt !== null && AI.speaking(speaking.id));
  }
  function claudiaTalkingNow() {
    return (claudiaLive && AI.speaking(AI.CLAUDIA))
      || (typeof Voice !== 'undefined' && !!Voice.speaking && !Voice.waitingForAI);
  }
  function pauseBots() {
    if (!active) return;
    // a reply being written in the Traitors' chat is heard by nobody: let it finish
    const writing = speaking && speaking.chat ? speaking.id : null;
    if (speaking && speaking.id !== AI.CLAUDIA && !writing) {
      const f = Session.state && Session.state.floor;
      if (speaking.firm && f) asked.delete('floor:' + f.playerId + ':' + f.endsAt);
      retryReply();
      speaking.after = null;
      AI.hush(speaking.id, true);
      finishTurn(speaking.id);
    }
    for (const b of bots) if (b.id !== writing && AI.speaking(b.id)) AI.hush(b.id, true);
    thread = null;
  }

  /* The round table and the fire open with her: until the floor has been
     opened to the room nobody there starts a conversation. */
  let tableOpened = false;
  function tableNotOpen(s) {
    if (s.phase !== 'table' && s.phase !== 'finale') return false;
    if (s.floor && !s.floor.done) tableOpened = true;
    return !tableOpened;
  }

  function chatTick(s, quiet) {
    if (speaking) return;
    // Claudia has the room; nobody talks over her
    if (botSpeechBlocked(s) || tableNotOpen(s)) return;
    // somebody who will not stop has had long enough: one AI talks anyway
    if (!(s.floor && !s.floor.done && s.floor.playerId)) {
      const hog = hogger();
      if (hog && breakIn(s, hog)) return;
    }
    /* And nobody starts while a person is talking — by the live meter,
       not only by the words, which arrive a second late. */
    if (voiceNow()) { lastHuman = Date.now(); return; }
    if (s.floor && !s.floor.done && s.floor.playerId) return;
    allianceIntent(s, quiet);
    // one AI just spoke to another by name: that one answers before anybody chips in
    if (pendingAI && !heardLast && !(thread && thread.waiting)) { thread = null; return answerAI(s, quiet); }
    if (thread && !thread.waiting && !heardLast) return followUp(s, quiet);
    const h = heardLast;
    if (!h) {
      if (s.floor && s.floor.all) return openTurn(s, quiet);
      if (s.phase === 'tasks') return pairTick(s, quiet) || banter(s, quiet);
      return roomTurn(s, quiet);
    }
    if (Date.now() - h.at > 20000) { heardLast = null; return; }
    const soloBot = oneOnOneBot(h.id, s);
    // Usually wait for a gap; occasionally take a short, assertive turn.
    const among = !soloBot && humansTalkingTogether() && !h.named.length;
    const waiting = quiet < turnGap(h, among);
    const cutIn = waiting && canCutIn(quiet);
    if (waiting && !cutIn) return;
    heardLast = null;
    const b = replier(h, s);
    if (!b) return;
    /* A person who spoke to the room gets an answer. This used to skip
       every other remark that did not name an AI, which is a room that
       ignores you half the time. Only two people talking to each other
       are left to it, now and then. */
    if (!soloBot && !cutIn && !h.named.length && among && !question(h)) {
      leaveRoomUntil = Date.now() + ROOM_TURN_GAP;
      return;
    }
    if (soloBot && s.phase === 'tasks') engageIfClose(b.id, h.id, s);
    const st = state.get(b.id);
    st.with = h.id;
    st.addressed = 0;
    const pool = soloBot ? [] : audienceNow(h, s).filter(x => x.id !== b.id);
    const n = pool.length;
    // Occasionally one other voice joins; then the humans get the room back.
    let left = 0;
    const intent = h.intent && h.intent.bot === b.id ? h.intent.cue : null;
    if (!soloBot && !cutIn && !intent && n >= 1 && Math.random() < 0.35) left++;
    thread = { origin: h, said: [], left, waiting: b.id, nextAt: 0, used: new Set([b.id]) };
    const cue = intent || chatCue(b, h, s) + (cutIn
      ? ' Briefly cut in with one relevant point, naturally and confidently. One short sentence; do not ask permission to speak.' : '');
    if (speak(b.id, cue)) speaking.origin = h;
  }

  function noteHold(id) {
    const now = Date.now();
    const h = holds.get(id);
    if (!h || now - h.last > HOLD_GAP_MS) holds.set(id, { since: now, last: now });
    else h.last = now;
  }
  // the person who has kept the room longest past the limit, if anybody has
  function hogger() {
    const now = Date.now();
    if (now < nextBreakAt) return null;
    let best = null;
    for (const [id, h] of holds) {
      if (now - h.last > HOLD_GAP_MS) continue;
      const p = Session.playerById(id);
      if (!p || !p.alive) continue;
      const held = now - Math.max(h.since, lastBotHeard);
      if (held >= FLOOR_LIMIT_MS && (!best || held > best.held)) best = { id, held, name: p.name };
    }
    return best;
  }
  /* Firm, so neither their voice at the start nor their carrying on
     over it stops the AI: that is the point. It answers what they have
     been saying, calls out an accusation with no reason behind it, and
     hands the room to somebody else. */
  function breakIn(s, hog) {
    const near = listeners(hog.id, s);
    if (!near.length) return false;
    nextBreakAt = Date.now() + 8000;
    const b = near.slice().sort((x, y) => state.get(x.id).last - state.get(y.id).last)[0];
    const said = lines.filter(l => l.who === hog.id && !l.chat && l.t >= Date.now() - hog.held).slice(-4).map(l => l.text).join(' / ');
    const others = s.players.filter(p => p.alive && p.id !== hog.id && p.id !== b.id && inEarshot(hog.id, p.id));
    const accused = others.filter(p => said && mentions(said, p.name));
    const handTo = accused[0] || others.find(p => !p.bot) || others[0];
    const secs = Math.round(hog.held / 1000);
    const where = s.phase === 'tasks' ? castleWhere(b, { id: hog.id, name: hog.name, text: said })
      : 'Right now: ' + phaseWords(s) + '.';
    const cue = where + ' ' + hog.name + ' has been talking without a break for ' + secs
      + ' seconds and nobody else has been able to get a word in.'
      + (said ? ' Lately they have said: "' + said + '".' : '')
      + ' Break in now, firmly but not rudely: tell ' + hog.name + ' to let other people speak. Answer what they have actually said in one short sentence'
      + ' — if they keep repeating an accusation or a name without giving any reason, say so plainly and ask for the reason.'
      + (handTo ? ' Then hand the room to ' + handTo.name + (accused[0] ? ', whom they have been accusing,' : '') + ' by name.' : '')
      + ' Three short sentences at most. Do not apologise for interrupting.'
      + ((s.phase === 'table' || s.phase === 'finale') ? strategyCue(b, s) : '');
    thread = null;
    heardLast = null;
    if (!speak(b.id, cue, null, true)) return false;
    const st = state.get(b.id);
    st.with = hog.id;
    return true;
  }

  const otherHumansNear = (humanId, s) => s.players.some(p => !p.bot && p.alive && p.id !== humanId && hears(p.id, humanId, s));

  function oneOnOneBot(humanId, s) {
    if (!s || (s.phase !== 'tasks' && s.phase !== 'night' && s.phase !== 'breakfast')) return null;
    if (otherHumansNear(humanId, s)) return null;
    const near = listeners(humanId, s);
    return near.length === 1 ? near[0] : null;
  }

  function engageIfClose(botId, humanId, s) {
    if (!s || s.phase !== 'tasks' || typeof CastleBots === 'undefined' || !CastleBots.engage) return false;
    const existing = CastleBots.company && CastleBots.company(botId);
    if (existing && existing.with === humanId && existing.kind !== 'flee') return CastleBots.engage(botId, humanId, 22);
    if (typeof CastleNet === 'undefined') return false;
    const pa = CastleNet.get(botId), ph = CastleNet.get(humanId);
    if (!pa || !ph) return false;
    const close = (pa.room && pa.room === ph.room) || Math.hypot(pa.x - ph.x, pa.z - ph.z) <= 4.5;
    return close ? CastleBots.engage(botId, humanId, 22) : false;
  }

  function convoWith(humanId) {
    const s = Session.state;
    if (!active || !s || !humanId) return null;
    if (s.phase === 'night') {
      const b = oneOnOneBot(humanId, s);
      return b ? { id: b.id, name: b.name } : null;
    }
    if (s.phase === 'tasks' && typeof CastleBots !== 'undefined' && CastleBots.company) {
      for (const b of bots) {
        const c = CastleBots.company(b.id);
        if (c && c.with === humanId && c.kind !== 'flee') return { id: b.id, name: b.name };
      }
    }
    return null;
  }

  function canCutIn(quiet) {
    const now = Date.now();
    if (quiet >= QUIET_BEFORE_BOT || now < nextCutInAt || now < leaveRoomUntil
        || now - lastBotTurn < CUT_IN_GAP_MS) return false;
    nextCutInAt = now + CUT_IN_CHECK_MS;
    return Math.random() < CUT_IN_CHANCE;
  }

  /* The AIs who could have heard this person: everybody, or by day
     whoever is near enough. */
  function listeners(humanId, s) {
    return bots.filter(b => {
      const p = Session.playerById(b.id);
      if (!p || !p.alive || !inEarshot(humanId, b.id)) return false;
      // in the turret at night, only the other Traitor is there
      if (s.phase === 'night') { const v = Session.privateView(b.id); return !!v && v.role === 'traitor'; }
      return true;
    });
  }

  function audienceNow(h, s) {
    if (!(Session.playerById(h.id) || {}).alive) return [];
    return listeners(h.id, s).filter(b => h.audience.includes(b.id));
  }

  function replier(h, s) {
    const now = Date.now();
    const living = audienceNow(h, s);
    const meant = h.intent && living.find(b => b.id === h.intent.bot);
    if (meant) return meant;
    if (h.named.length) return living.find(b => b.id === h.named[0]) || null;
    if (!living.length) return null;
    const others = s.players.filter(p => !p.bot && p.alive && p.id !== h.id && inEarshot(h.id, p.id));
    /* Talking to a person, by name: theirs to answer. Spoken to — "Bo,
       come here", "what do you think, Bo?" — not merely named: "I think
       Bo did it" is said to whoever is listening, and used to be met
       with silence from every AI in the room. */
    if (others.some(p => calledBy(h.text, p.name)) && s.phase !== 'table' && s.phase !== 'finale') return null;
    // whoever this person was just talking with keeps the thread
    const partner = living.find(b => { const st = state.get(b.id); return st.with === h.id && now - st.last < 45000; });
    if (partner && Math.random() < 0.7) return partner;
    const pool = living.slice().sort((a, b) => state.get(a.id).last - state.get(b.id).last);
    return Math.random() < 0.6 ? pool[0] : pool[Math.floor(Math.random() * pool.length)];
  }

  function chatCue(b, h, s) {
    const me = Session.playerById(b.id);
    const where = s.phase === 'tasks' ? castleWhere(b, h)
      : s.phase === 'night' ? 'It is night. You are in the turret, meeting in secret with your fellow Traitor, where nobody else can hear.'
      : 'Right now: ' + phaseWords(s) + '.';
    const toYou = h.named.indexOf(b.id) >= 0;
    const solo = oneOnOneBot(h.id, s) === b;
    /* The game plan is background; what they said is the turn. It goes
       last, where the model reads hardest — after the plan it came
       second to "say the name and ask who is with you", and the AI
       pushed its plan instead of answering. */
    const plan = strategyCue(b, s).trim();
    const line = where + (plan ? ' [Your game, as background — use it only where it fits your answer: ' + plan + ']' : '')
      + ' ' + h.name + ' just said' + (toYou || solo ? ' to you' : '') + ': "' + h.text + '". '
      + (me && !me.alive ? 'You are out of the game, but answer them kindly. ' : '');
    const tCue = s.phase === 'night' ? turretOrderCue(liveTurretOrder(), b.id) : '';
    const listen = ' Respond to what ' + h.name + ' actually said: if they asked something, answer it first, plainly; if they made a point, react to that point. Do not change the subject.';
    if (solo) {
      return line + (s.phase === 'night'
        ? 'You are having a 1-on-1 conversation in the turret. Answer ' + h.name + ' out loud, directly and naturally, in one or two short sentences — react to what they said or ask what they think.'
        : 'You are in a 1-on-1 conversation with ' + h.name + '. Answer ' + h.name + ' out loud, directly and naturally, in one or two short sentences — react to what they said and ask or share something back.')
        + tCue + listen;
    }
    return line
      + 'Answer ' + h.name + ' out loud, naturally, as yourself — react like a person would, in one short sentence'
      + (s.phase === 'table' || s.phase === 'finale' ? ', two at most — and use what you remember of the game so far: the votes, who was banished, what you saw. Address their point directly, press for a specific answer, or build on their theory.' : '. Be playful when it fits, and sometimes ask a genuine follow-up question.')
      + tCue + listen;
  }

  /* An occasional second voice hears the answer and adds something new. */
  function followUp(s, quiet) {
    const t = thread;
    if (!t.left || !t.said.length) { thread = null; return; }
    if (Date.now() < t.nextAt) return;
    if (quiet < QUIET_BEFORE_BOT) { thread = null; return; } // a person is talking: let them
    const pool = audienceNow(t.origin, s).filter(b => !t.used.has(b.id));
    if (!pool.length) { thread = null; return; }
    pool.sort((a, b) => state.get(a.id).last - state.get(b.id).last);
    const b = Math.random() < 0.6 ? pool[0] : pool[Math.floor(Math.random() * pool.length)];
    t.left--;
    t.used.add(b.id);
    t.waiting = b.id;
    const so = t.said.map(x => x.name + ' answered: "' + x.text + '"').join(' Then ');
    speak(b.id, (s.phase === 'tasks' ? 'You are nearby, doing your jobs, and overheard this. ' : '')
      + t.origin.name + ' said: "' + t.origin.text + '". ' + so + '. '
      + 'Chip in yourself — agree, tease, disagree, or ask something — in one short, casual sentence. '
      + 'Do not repeat what they said, and do not start with their name every time. Give the human something to respond to.'
      + strategyCue(b, s));
  }

  /* An occasional detour between jobs. Movement brings the contestant
     over first; the conversation starts only once they really arrive. */
  function banter(s, quiet) {
    if (s.phase !== 'tasks' || quiet < 3 || Date.now() - lastBanter < VISIT_GAP
        || Date.now() - lastBotTurn < ROOM_TURN_GAP || Date.now() < leaveRoomUntil
        || typeof CastleBots === 'undefined' || !CastleBots.running) return;
    lastBanter = Date.now();
    if (commentOpportunity++ % 2 === 1) return;
    const humans = Session.alive().filter(p => !p.bot && Date.now() - (visitedAt.get(p.id) || 0) >= VISIT_PERSON_GAP);
    const pairs = [];
    for (const b of bots) {
      if (!CastleBots.canApproach(b.id)) continue;
      const pose = CastleNet.get(b.id);
      if (!pose) continue;
      for (const h of humans) {
        const to = CastleNet.get(h.id);
        if (to && Math.hypot(to.x - pose.x, to.z - pose.z) < 24) pairs.push([b, h]);
      }
    }
    if (!pairs.length) return;
    const [b, h] = pairs[Math.floor(Math.random() * pairs.length)];
    if (CastleBots.approach(b.id, h.id)) visitedAt.set(h.id, Date.now());
  }

  function startEncounter(botId, humanId, onSpoken) {
    if (!active || !Session.state || Session.state.phase !== 'tasks' || speaking
        || botSpeechBlocked(Session.state) || humansQuietFor() < QUIET_BEFORE_BOT
        || Date.now() - lastBotTurn < ROOM_TURN_GAP) return false;
    if (shutOut(botId, humanId)) return false;
    const b = bots.find(b => b.id === botId), h = Session.playerById(humanId);
    const pose = CastleNet.get(botId), to = CastleNet.get(humanId);
    if (!b || !h || h.bot || !h.alive || !(Session.playerById(botId) || {}).alive
        || !pose || !to || !inEarshot(botId, humanId) || Math.hypot(pose.x - to.x, pose.z - to.z) > 2.2) return false;
    const where = typeof Chores !== 'undefined' ? Chores.roomName(pose && pose.room) : 'the castle';
    const v = Session.privateView(botId) || {};
    state.get(botId).with = humanId;
    thread = { origin: { id: h.id, name: h.name, text: '(nothing — you started this)', named: [] },
               said: [], left: 0, waiting: b.id, nextAt: 0, used: new Set([b.id]) };
    const shut = shutInWith(b, h);
    /* Sometimes it is more than a chat: a Faithful with a suspicion to
       share, or a Traitor with one to plant, asks for a word in private. */
    if (!shut && typeof CastleBots !== 'undefined' && CastleBots.lead && Math.random() < ASK_FOR_A_WORD && !distrusts(botId, humanId)) {
      asks.set(humanId, { bot: botId, at: Date.now() });
      return speak(b.id, 'You have taken a break between jobs and walked over to ' + h.name + ' in ' + where + '. '
        + 'Ask them, in one short casual sentence, whether you can have a quick word in private — somewhere with a door you can shut — because there is something you want to tell them. '
        + 'Do not say what it is yet, and stop there so they can answer.'
        + (v.role === 'traitor' ? ' Secret Traitor goal: once you are alone you will plant a seed of doubt about a Faithful. Sound like a worried Faithful.' : ''), null, false, onSpoken);
    }
    // somebody it trusts and is not yet allied with: sometimes, an offer
    const offer = !pactOf(botId, humanId) && alliesOf(botId).length < 2 && willAlly(botId, humanId).agree && Math.random() < 0.3;
    if (offer) allyAsks.set(humanId, { bot: botId, at: Date.now() });
    const solo = oneOnOneBot(humanId, Session.state) === b;
    return speak(b.id, 'You have taken a short break between jobs and walked over to ' + h.name + ' in ' + where + '. '
      + (solo ? 'You are entering a 1-on-1 conversation with ' + h.name + '. ' : '')
      + 'Start a friendly, interesting conversation with them. Share one specific thing you actually saw and ask what they make of it. '
      + 'Your real observations:\n' + notesFor(v) + '\n'
      + 'If you have no useful observation, ask about their job or follow up something they said earlier; never invent a sighting. '
      + 'One or two short, casual sentences. Be warm or lightly playful, and invite an answer.'
      + (offer ? ' Then ask them if they fancy teaming up — comparing notes and voting together.' : '')
      + (v.role === 'traitor' ? ' Secret Traitor goal: use a real detail to plant a subtle seed of doubt about another Faithful, as a question rather than proof.' : '')
      + (v.poison && v.poison.mine && !v.poison.used && (v.partners || []).indexOf(humanId) < 0
        ? ' Secret carrier goal: keep them chatting while you get close enough to slip the poison. Sound friendly and ordinary; never mention the poison, the plan, or your role.' : ''), null, false, onSpoken);
  }

  const isBot = (id) => bots.some(b => b.id === id);

  /* ---------------- company by day ----------------
     "Follow me", "come with me", "this way": the AI being spoken to — by
     name, or the nearest one that heard — decides for itself whether to
     go. A Faithful will not go off alone with somebody it suspects; a
     Traitor carrying the poison never says no to a quiet room. "You can
     go" lets it get back to its jobs. And when an AI has asked for a
     private word, a yes from that person is what it was waiting for. */
  const LET_GO = /\b(?:stop following|quit following|you can go|go away|leave me alone|off you go|you can leave|back to your (?:jobs?|tasks?|work)|that'?s all|see you later|catch you later|bye|on your way)\b/i;
  const FOLLOW_ME = /\b(?:follow me|come with me|come along|walk with me|come here|come over here|this way|tag along|join me)\b/i;
  const YES = /\b(?:yes|yeah|yep|yup|sure|ok|okay|alright|all right|of course|go on|why not|lead the way|lead on|aye|absolutely|definitely|certainly|go ahead|fine)\b/i;
  const NO = /\b(?:no|nope|nah|not now|busy|later|rather not|not really)\b/i;

  // Faithful, and somebody it would not be alone with
  function distrusts(botId, otherId) {
    if (!active || !Session.state || !isBot(botId)) return false;
    const v = Session.privateView(botId);
    if (!v || v.role === 'traitor') return false;
    if (uneasy.has(botId + ':' + otherId)) return true;
    const list = suspicion(botId, false);
    const x = list.find(x => x.id === otherId);
    return !!x && (x.score >= DISTRUST || (x.score >= DISTRUST_TOP && list[0] === x));
  }

  /* For a Traitor choosing whom to poison: how dangerous each Faithful
     is — the ones voting right and pointing at the Traitors go first. */
  function threats(botId) {
    const out = new Map();
    if (!active || !Session.state || !isBot(botId)) return out;
    for (const x of suspicion(botId, true)) if (x.score > 0) out.set(x.id, Math.min(6, x.score));
    return out;
  }

  const roomWords = (room) => typeof Chores !== 'undefined' ? Chores.roomName(room) : 'a room';
  function shutInWith(b, h) {
    const a = CastleNet.get(b.id), o = CastleNet.get(h.id);
    return !!(a && o && a.room && a.room === o.room && typeof CastleLayout !== 'undefined'
      && CastleLayout.sealed(a.room, Session.state.doors));
  }
  function castleWhere(b, h) {
    if (shutInWith(b, h)) {
      const v = Session.privateView(b.id) || {};
      return 'You are behind a shut door in ' + roomWords(CastleNet.get(b.id).room) + ' with ' + h.name + ': nobody outside can hear.'
        + (v.role !== 'traitor' ? ' If you come to think they are a Traitor, call get_away.' : '');
    }
    const c = typeof CastleBots !== 'undefined' && CastleBots.company ? CastleBots.company(b.id) : null;
    if (c && c.kind === 'follow' && c.with === h.id) return 'You are walking round the castle with ' + h.name + ', who asked you to come along.';
    return 'You are walking round the castle doing your jobs.';
  }

  function nearest(list, id, within) {
    const at = CastleNet.get(id);
    if (!at) return null;
    let best = null, bd = within;
    for (const b of list) {
      const q = CastleNet.get(b.id);
      const d = q ? Math.hypot(q.x - at.x, q.z - at.z) : Infinity;
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  }

  // the reply to this, whatever else it might have said
  function answer(h, b, cue) {
    h.intent = { bot: b.id, cue };
    h.named = [b.id].concat(h.named.filter(id => id !== b.id));
    const st = state.get(b.id);
    if (st) st.with = h.id;
  }

  function intents(s, quiet) {
    const h = heardLast;
    if (!h || h.acted === h.text || quiet < turnGap(h)
        || typeof CastleBots === 'undefined' || !CastleBots.running || !CastleBots.company) return;
    h.acted = h.text;
    const near = audienceNow(h, s);
    if (!near.length) return;
    const named = near.find(b => h.named.indexOf(b.id) >= 0) || null;
    const said = '"' + h.text + '"';
    const ask = asks.get(h.id);
    const asker = ask && Date.now() - ask.at < ASK_ANSWER_MS ? near.find(b => b.id === ask.bot) || null : null;

    if (LET_GO.test(h.text)) {
      const b = named || near.find(b => { const c = CastleBots.company(b.id); return c && c.with === h.id && c.kind !== 'flee'; });
      const ended = b && (CastleBots.endConvo ? CastleBots.endConvo(b.id) : CastleBots.unfollow(b.id));
      if (ended) {
        answer(h, b, h.name + ' just said ' + said + ' — they are letting you go. Say a quick, friendly goodbye in a few words and get back to your jobs.');
      }
      return;
    }

    if (FOLLOW_ME.test(h.text)) {
      // "come with me, Bo" is for Bo: only a name, or nobody's, brings an AI
      const toPerson = !named && s.players.some(p => !p.bot && p.id !== h.id && mentions(h.text, p.name));
      const b = named || asker || (toPerson ? null : nearest(near, h.id, 8));
      if (!b) return;
      const d = willFollow(b, h, asker === b);
      const v = Session.privateView(b.id) || {};
      if (d.agree && CastleBots.follow(b.id, h.id)) {
        if (asker === b) asks.delete(h.id);
        const carrier = v.poison && v.poison.mine && !v.poison.used && (v.partners || []).indexOf(h.id) < 0;
        answer(h, b, h.name + ' just said ' + said + ' — they want you to come with them, and you have decided to go. '
          + 'Say yes in a few casual words, like "Lead the way", and walk with them.'
          + (carrier ? ' Secret: a quiet room alone with them is your chance to slip them the poison. Sound friendly and ordinary; never mention it.'
             : v.role === 'traitor' && (v.partners || []).indexOf(h.id) < 0 ? ' Secret Traitor goal: if you get them alone, plant a subtle seed of doubt about a Faithful.' : ''));
      } else if (d.why === 'distrust') {
        answer(h, b, h.name + ' just said ' + said + ' — they want you to go off somewhere with them. You do not trust them: you suspect they could be the Traitor carrying the poison, and you will not be alone with them. '
          + 'Say no politely with a believable excuse, like a job you have to finish, in one short sentence. Do not accuse them to their face.');
      } else {
        answer(h, b, h.name + ' just said ' + said + ' — they want you to come with them, but you would rather get on with your jobs right now. Say no kindly in one short sentence; maybe later.');
      }
      return;
    }

    // the answer to "can I have a word?"
    if (asker && (!named || named === asker)) {
      const t = h.text.toLowerCase().replace(/\bno (?:problem|worries)\b|\bnot a problem\b/g, 'sure');
      const y = t.search(YES), n = t.search(NO);
      if (y < 0 && n < 0) return;
      asks.delete(h.id);
      if (n >= 0 && (y < 0 || n < y)) {
        answer(h, asker, h.name + ' does not want a private word right now. Say "no worries" or similar, in a few words, and leave it.');
        return;
      }
      const room = CastleBots.lead(asker.id, h.id);
      answer(h, asker, room
        ? h.name + ' said yes to a private word. Tell them to follow you, in a few casual words — you are taking them to ' + roomWords(room) + ', where you can shut the door. Do not say what it is about yet.'
        : privateCue(asker, h, false));
    }
  }

  function willFollow(b, h, theyAsked) {
    const key = b.id + ':' + h.id, prev = decided.get(key);
    if (prev && Date.now() - prev.at < 30000) return prev;
    const v = Session.privateView(b.id) || {};
    const c = CastleBots.company(b.id);
    let out;
    if ((c && c.kind === 'flee' && c.with === h.id) || distrusts(b.id, h.id)) out = { agree: false, why: 'distrust' };
    else if (theyAsked) out = { agree: true, why: 'asked' };
    else if (v.role === 'traitor') {
      const partner = (v.partners || []).indexOf(h.id) >= 0;
      const carrier = !!(v.poison && v.poison.mine && !v.poison.used);
      out = { agree: partner || carrier || Math.random() < 0.8, why: 'busy' };
    } else out = { agree: Math.random() < 0.85, why: 'busy' };
    out.at = Date.now();
    decided.set(key, out);
    return out;
  }

  /* Alone behind a shut door: a Faithful says who it suspects and asks
     who they do; a Traitor plants a seed about a Faithful who has been
     getting too close. */
  function privateCue(b, h, shut) {
    const v = Session.privateView(b.id) || {};
    const pose = CastleNet.get(b.id);
    const head = shut
      ? 'You and ' + h.name + ' are alone in ' + roomWords(pose && pose.room) + ' with the door shut: nobody else can hear you. '
      : h.name + ' said yes to a private word, and there is nobody close enough to hear. ';
    // alone together is the moment to offer a deal, if there is none yet
    const offer = !pactOf(b.id, h.id) && alliesOf(b.id).length < 2 && willAlly(b.id, h.id).agree;
    if (offer) allyAsks.set(h.id, { bot: b.id, at: Date.now() });
    const deal = offer ? ' Then ask them whether they will team up with you — compare notes and vote together.' : '';
    if (v.role === 'traitor') {
      const mark = suspicion(b.id, true).find(x => x.id !== h.id && (v.partners || []).indexOf(x.id) < 0 && x.score > -50);
      return head + 'Secret Traitor goal: plant a believable seed of doubt'
        + (mark ? ' about ' + mark.name : ' about a Faithful')
        + ' — use a real detail from the game, put it as a worry or a question rather than proof, and ask ' + h.name + ' to keep it between the two of you.' + deal + ' '
        + 'Two or three short sentences, as a worried Faithful. Never reveal your role.';
    }
    const top = suspicion(b.id, false).find(x => x.id !== h.id);
    return head + (top && top.score > 0
      ? 'Tell them quietly that you have your doubts about ' + top.name + ' and why (' + (top.why.slice(0, 2).join('; ') || 'from the votes') + '), then ask who they suspect.'
      : 'Tell them quietly you do not know who to trust yet, and ask them straight out who they suspect and why.')
      + deal + ' Two or three short sentences. What you actually saw:\n' + notesFor(v)
      + '\nNever invent a sighting. If anything they say makes you think THEY are a Traitor, call get_away and make an excuse to leave.';
  }

  // the castle telling us what an AI's feet just did
  function moved(kind, botId, otherId) {
    if (!active) return;
    const b = bots.find(x => x.id === botId), o = Session.playerById(otherId);
    if (!b || !o) return;
    if (kind === 'fled') {
      uneasy.add(botId + ':' + otherId);
      promptDirty = true;
      queue(b.id, 'You have suddenly decided you do not trust ' + o.name + ' — you think they could be the Traitor with the poison — and you are getting away from them before they can slip it to you. '
        + 'Make a quick excuse in a few words as you hurry off. Do not accuse them yet.');
    } else if (kind === 'private' && !o.bot) {
      queue(b.id, privateCue(b, o, true));
    } else if (kind === 'stood-up') {
      if (asks.get(otherId) && asks.get(otherId).bot === botId) asks.delete(otherId);
    }
  }

  function queue(id, cue) { queued.set(id, { cue, until: Date.now() + 8000 }); }

  /* A line the castle has given an AI goes first, in the next gap. */
  function sayQueued(quiet) {
    if (speaking || !queued.size) return false;
    for (const [id, q] of queued) {
      if (Date.now() > q.until || !(Session.playerById(id) || {}).alive) { queued.delete(id); continue; }
      if (quiet < QUIET_BEFORE_BOT) return false;
      queued.delete(id);
      thread = null;
      return speak(id, q.cue);
    }
    return false;
  }

  function nextSpeaker(s) {
    const now = Date.now();
    const living = bots.filter(b => (Session.playerById(b.id) || {}).alive);
    if (!living.length) return null;
    // whoever was just named goes first
    const named = living.find(b => { const st = state.get(b.id); return st.addressed && now - st.addressed < 8000; });
    if (named) { state.get(named.id).addressed = 0; return named; }
    const ready = living.filter(b => now - state.get(b.id).last > BOT_COOLDOWN * 1000
                                      && (s.floor.ready || []).indexOf(b.id) < 0);
    if (!ready.length) return null;
    // the one who has said least, with a little chance so it does not feel like a rota
    ready.sort((a, b) => state.get(a.id).said - state.get(b.id).said);
    return Math.random() < 0.75 ? ready[0] : ready[Math.floor(Math.random() * ready.length)];
  }

  /* Nobody has said anything the AIs owe an answer to: at the open table
     one of them carries the argument on, in the gap the people leave. */
  function openTurn(s, quiet) {
    if (Date.now() - lastBotTurn < ROOM_TURN_GAP || Date.now() < leaveRoomUntil) return;
    if (quiet < (humansTalkingTogether() ? LULL_AMONG_PEOPLE : QUIET_BEFORE_BOT)) return;
    const b = nextSpeaker(s);
    if (b) speak(b.id, cueFor(b, s));
  }

  function cueFor(b, s) {
    const last = lines.filter(l => !l.chat).slice(-1)[0];
    const st = state.get(b.id);
    const cue = st.said === 0 ? 'The discussion is open. Share one specific suspicion with its reason, and put it to somebody by name — a person or one of the other players. Two sentences at most.'
      : last && last.who !== b.id && last.who !== 'system' ? 'React to what ' + last.name + ' just said. Add a new angle or ask a specific follow-up question; do not simply agree. Two sentences at most.'
      : 'Add one new point to the discussion, or ask somebody a pointed question by name — a person or one of the other players. Two sentences at most.';
    return cue + strategyCue(b, s);
  }

  /* Claudia has just read this AI's slate out and asked it why. The
     answer is its own read of the person it wrote down — the reasons it
     has been keeping (see `suspicion`) — or, for a Traitor, a reason that
     sounds like a Faithful's. One or two sentences, said to the room. */
  function whyCue(botId, s) {
    const f = s && s.finale;
    if (!f || f.stage !== 'names' || (f.nameQueue || [])[0] !== botId || f.sealed) return null;
    const target = f.names && Session.playerById(f.names[botId]);
    if (!target) return null;
    const traitor = (Session.privateView(botId) || {}).role === 'traitor';
    const read = suspicion(botId, traitor).find(x => x.id === target.id);
    const reasons = read && read.why && read.why.length ? read.why.slice(0, 2).join('; ') : '';
    const who = target.local ? target.name + ' (a real person at the table)' : target.name;
    return 'Claudia has just read out your slate: you wrote ' + who + '. She asks you, in front of everybody, why. '
      + 'Answer her in one or two short sentences, looking at ' + target.name + ', in your own voice. '
      + (traitor
        ? 'Secret: give a reason a Faithful would believe' + (reasons ? ' — you could lean on this: ' + reasons : '') + '. Never hint at what you are.'
        : (reasons ? 'Your real reasons: ' + reasons + '. Say the strongest one plainly.' : 'Say honestly what made you doubt them.'))
      + ' Do not repeat the name of anybody else\'s vote, and do not say "I vote" again — the slate is already turned.';
  }

  function strategyCue(b, s) {
    if (s.phase !== 'table' && s.phase !== 'finale') return '';
    const v = Session.privateView(b.id);
    return (v && v.role === 'traitor'
      ? ' Secret Traitor goal: dig into this exchange and plant one believable seed of doubt about a Faithful — including a human if they are sharp or drawing heat. Use a real remark, vote or observation, ask a leading question, and let the room draw the conclusion. Stay in character as a Faithful; never expose private knowledge.'
      : ' Test the theory against what was actually said or seen — challenge anyone whose story feels thin, human or otherwise, and only back them when their answer makes sense.')
      + focusFor(b) + (typeof AIStrategy !== 'undefined' ? AIStrategy.cue(stratCtx(b)) : '') + callbackCue(b, s) + owedCue(b, s);
  }

  /* ---------------- ballots ---------------- */

  function ballotTick(s) {
    const f = s.finale;
    // the voting is over: a ballot turn still open (a fallback vote, no tool call) is closed now
    if (f.stage !== 'name' && f.stage !== 'decide') for (const b of bots) closeSilent(b.id);
    if (s.floor && !s.floor.done) return;
    const key = s.phase + ':' + s.day + ':' + f.round + ':' + f.nameRound + ':' + f.stage;
    let slot = 0;
    for (const b of bots) {
      const me = Session.playerById(b.id);
      if (!me || !me.alive) continue;
      if (f.stage === 'name' && !f.names[b.id]) {
        const options = ballotOptions(b.id);
        if (!options.length) continue;
        // shuffle the ballot order per voter so nobody is favoured or skipped by seat position
        const shown = options.slice();
        for (let i = shown.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = shown[i]; shown[i] = shown[j]; shown[j] = tmp;
        }
        const wise = s.phase === 'table' && !!(Session.privateView(b.id) || {}).wiseOne && !(s.wise && s.wise.used);
        askOnce(b.id, key, 'Time to vote. Call vote_banish right now with exactly one of these names: '
          + shown.map(p => p.name).join(', ') + '. Do not speak or say it out loud. ' + voteAdvice(b.id, options)
          + (wise ? ' You are the Wise One: add overrule true only if you are sure enough to spend your one overrule now.' : ''),
          () => {
            const t = fallbackVote(b.id, options);
            Net.send({ type: 'name', playerId: b.id, targetId: t.id, overrule: wise && sureOf(b.id, t.id) });
          }, { silent: true, delay: (slot++) * 700 });
      }
      if (f.stage === 'decide' && !f.votes[b.id]) {
        askOnce(b.id, key, 'The Fire of Truth: do you believe every Traitor is gone? Call fire_decision right now with end or banish. Do not speak.',
          () => Net.send({ type: 'decide', playerId: b.id, choice: fallbackDecide(b.id) }),
          { silent: true, delay: (slot++) * 700 });
      }
    }
  }

  /* One cue per decision, with the seed's answer standing by in case the
     voice never calls the tool. Silent ballots run concurrently once
     Claudia finishes, and each voice gets the full deadline after it is
     actually asked rather than timing out behind another bot or Claudia. */
  function askOnce(botId, key, cue, fallback, opts) {
    const st = state.get(botId);
    const k = key + ':' + botId;
    if (st.pending.has(k)) return;
    st.pending.set(k, Date.now());
    const silent = !!(opts && opts.silent);
    const delay = (opts && opts.delay) || 0;
    const phase = Session.state.phase, day = Session.state.day;
    const deadline = key.includes(':order:') ? 5 : VOTE_DEADLINE;
    let armed = false;
    const current = () => {
      if (!active || state.get(botId) !== st || !Session.state
          || Session.state.phase !== phase || Session.state.day !== day) return false;
      if (key === 'offer:' + day) return !!(Session.privateView(botId) || {}).offer;
      if (key.startsWith('night:')) {
        const n = (Session.privateView(botId) || {}).night;
        if (!n || n.locked || !(n.choose || n.canRecruit)) return false;
        if (key.includes(':order:')) {
          const to = liveTurretOrder();
          const m = n.picks && n.picks[botId];
          if (!to || (m && m.kind === to.kind && (m.targetId || null) === (to.targetId || null))) return false;
        }
        return true;
      }
      const f = Session.state.finale;
      return !!f && key === phase + ':' + day + ':' + f.round + ':' + f.nameRound + ':' + f.stage
        && (f.stage === 'name' ? !f.names[botId] : f.stage === 'decide' && !f.votes[botId]);
    };
    const armFallback = () => {
      if (armed) return;
      armed = true;
      setTimeout(() => {
        if (!current()) return;
        try { fallback(); } catch (e) { /* the moment passed */ }
      }, deadline * 1000);
    };
    const go = () => {
      if (!current()) return;
      if (botSpeechBlocked(Session.state) || (!silent && speaking)) { setTimeout(go, 500); return; }
      const sent = silent ? askSilent(botId, cue) : speak(botId, cue);
      if (sent) armFallback();
      else setTimeout(go, 500);
    };
    if (delay > 0) setTimeout(go, delay);
    else go();
  }

  /* The seed's answer: whoever the transcript has most suspicion on, else
     whoever the room is already naming, else anybody. A Traitor never
     names its partner if it can help it. */
  /* Every name on the ballot, best first, from this voice's point of
     view: its read, where the room is leaning, what its allies said they
     will do, and never its own ally. A Traitor keeps its partner off the
     slate — unless the room has already made up its mind, when voting
     with it is the cleanest thing a Traitor can do. */
  function rankVote(botId, options) {
    const s = Session.state;
    const v = Session.privateView(botId) || {};
    const traitor = v.role === 'traitor';
    const partners = new Set(v.partners || []);
    const allies = alliesOf(botId);
    const read = new Map(suspicion(botId, traitor).map(x => [x.id, x]));
    const lean = new Map(roomLean(botId).map(x => [x.id, x.n]));
    const others = Math.max(1, Session.alive().length - 1);
    const sx = typeof AIStrategy !== 'undefined' ? stratCtx({ id: botId }) : null;
    return options.map(p => {
      const r = read.get(p.id) || null, n = lean.get(p.id) || 0;
      let sc = (r ? Math.max(-20, r.score) : 0) + n * (traitor ? 1.5 : 0.75);
      // the plays this AI is using push its slate their way (see ai-strategy.js)
      if (sx) sc += AIStrategy.voteBias(sx, { id: p.id, n, score: r ? r.score : 0, partner: partners.has(p.id), ally: allies.indexOf(p.id) >= 0 });
      for (const a of allies) {
        const pl = plans.get(a);
        if (pl && pl.day === s.day && pl.target === p.id) sc += traitor ? 1 : 2;
      }
      if (allies.indexOf(p.id) >= 0) sc -= traitor ? 1 : 5;
      const o = traitor ? liveOrder() : null;
      if (o && o.target === p.id && o.how !== 'poison' && o.how !== 'recruit') sc += 12;
      if (partners.has(p.id)) sc = n >= Math.max(2, others / 2) ? n * 1.5 - 1 : -99;
      return { p, sc, r, n };
    }).sort((a, b) => b.sc - a.sc);
  }

  function voteAdvice(botId, options) {
    const s = Session.state;
    const v = Session.privateView(botId) || {};
    const ranked = rankVote(botId, options);
    const best = ranked[0];
    const second = ranked[1];
    const out = [];
    if (best && best.sc >= 1.5) {
      const why = (best.r ? best.r.why.slice(0, 2) : []).concat(best.n ? [best.n + (best.n === 1 ? ' person has' : ' people have') + ' been pointing at them'] : []);
      out.push('On the record your strongest choice is ' + best.p.name + (why.length ? ' (' + why.join('; ') + ')' : '') + '.');
      if (second && second.sc >= 1.5 && second.sc >= best.sc - 1) {
        out.push(second.p.name + ' is close behind on the record.');
      }
    } else {
      out.push('Nobody stands out strongly on the record yet — judge every player on the ballot equally from what was said and done, and do not spare whoever has been talking most or leading the room.');
    }
    for (const a of alliesOf(botId)) {
      const pl = plans.get(a);
      if (pl && pl.day === s.day && options.some(o => o.id === pl.target)) out.push('Your ally ' + nameOf(a) + ' said they are voting for ' + nameOf(pl.target) + '.');
    }
    const allies = alliesOf(botId).filter(a => options.some(o => o.id === a));
    if (allies.length) out.push('Do not vote for your ally ' + allies.map(nameOf).join(' or ') + ' unless you are now sure they are a Traitor.');
    const partners = (v.partners || []).filter(id => options.some(o => o.id === id));
    if (v.role === 'traitor' && partners.length) {
      out.push(best && partners.indexOf(best.p.id) >= 0
        ? 'The room is set on your partner ' + best.p.name + ' anyway: voting with it keeps you clean.'
        : 'Never vote for your partner ' + partners.map(nameOf).join(' or ') + ' while they can still be saved.');
    }
    return out.join(' ') + ' Every player on the ballot is equally eligible — decide for yourself.';
  }

  function fallbackVote(botId, options) {
    const ranked = rankVote(botId, options);
    const usable = ranked.filter(x => x.sc > -50);
    const pool = usable.length ? usable : ranked;
    const top = pool[0] ? pool[0].sc : 0;
    // Real evidence wins; never peek at unrevealed slates or count casual name mentions.
    if (top > 0) {
      const leaders = pool.filter(x => x.sc >= top - 0.5);
      return leaders[Math.floor(Math.random() * leaders.length)].p;
    }
    // Nothing to go on: anybody not cleared or allied, chosen fairly across humans and AIs alike.
    const anybody = pool.filter(x => x.sc >= 0);
    const pick = anybody.length ? anybody : pool;
    return pick[Math.floor(Math.random() * pick.length)].p;
  }

  /* Whether the seed's answer is sure enough to spend the overrule on:
     the evidence well ahead of anybody else's, or the last table before
     the fire, when it is now or never. */
  function sureOf(botId, targetId) {
    const list = suspicion(botId, false);
    const top = list[0], next = list[1];
    if (!top || top.id !== targetId) return false;
    return Session.finaleNext() || (top.score >= 6 && (!next || top.score - next.score >= 3));
  }

  function fallbackDecide(botId) {
    const v = Session.privateView(botId) || {};
    if (v.role === 'traitor') return 'end';
    const s = Session.state;
    const caught = s.banished.filter(b => b.role === 'traitor').length;
    return caught >= mostDealt(s) ? 'end' : (Math.random() < 0.45 ? 'end' : 'banish');
  }

  /* ---------------- the Wise One ----------------
     Ten seconds at the hill, when nobody may speak, so an AI Traitor
     chooses without a voice: a beat in, and the Faithful it would most
     like to steer — anybody, on the first day. A partner's pick stands. */
  function wiseTick(s) {
    const w = s.wise;
    if (!w || w.done) return;
    for (const b of bots) {
      const v = Session.privateView(b.id);
      if (!v || v.role !== 'traitor' || !v.wise || v.wise.pick) continue;
      const key = 'wise:' + b.id;
      if (asked.has(key)) return;
      asked.add(key);
      const pool = Session.alive().filter(p => p.id !== b.id && (v.partners || []).indexOf(p.id) < 0);
      if (!pool.length) return;
      const t = pool[Math.floor(Math.random() * pool.length)];
      setTimeout(() => {
        const st = Session.state;
        if (!active || !st || !st.wise || st.wise.done) return;
        const now = Session.privateView(b.id);
        if (now && now.wise && !now.wise.pick) Net.send({ type: 'wisePick', playerId: b.id, targetId: t.id });
      }, 2000 + Math.random() * 3500);
      return;
    }
  }

  /* ---------------- the night ---------------- */

  /* At nightfall, what each AI really thought that day — for the end of
     the game, where it is read out with everything else. Its own read
     (see `suspicion`), in a sentence, with no extra call to the model. */
  const thoughtsDone = new Set();
  function noteThoughts(s) {
    if (thoughtsDone.has(s.day) || !Session.recordThought) return;
    thoughtsDone.add(s.day);
    for (const b of bots) {
      const me = Session.playerById(b.id);
      if (!me || !me.alive) continue;
      const v = Session.privateView(b.id) || {};
      const traitor = v.role === 'traitor';
      const read = suspicion(b.id, traitor).filter(x => x.score > 0 && x.score > -50);
      const top = read[0];
      let text;
      if (traitor) {
        text = top ? 'Wanted ' + top.name + ' gone: ' + (top.why[0] || 'too sharp by half') + '.'
                   : 'Nobody was close. Kept smiling.';
      } else {
        text = top ? 'Suspected ' + top.name + (top.why.length ? ' — ' + top.why[0] : '') + '.'
                   : 'Had no idea who it was.';
      }
      Session.recordThought(b.id, text);
    }
  }

  function nightTick(s) {
    noteThoughts(s);
    for (const b of bots) {
      const v = Session.privateView(b.id);
      if (!v) continue;
      if (v.offer) {
        askOnce(b.id, 'offer:' + s.day, 'A knock at your door: the Traitors offer you a seat at their table. You may join them or refuse — refusing costs you nothing. Call recruit_answer right now. Do not speak.',
          () => Net.send({ type: 'recruitAnswer', playerId: b.id, accept: Math.random() < 0.4 }),
          { silent: true });
      }
      if (!v.night || v.night.locked || v.role !== 'traitor') continue;
      if (!v.night.choose && !v.night.canRecruit) continue;
      const me = Session.playerById(b.id);
      const partnerIds = v.partners || [];
      const partners = partnerIds.map(nameOf);
      const lead = Object.keys(v.night.picks).filter(k => k !== b.id).map(k => v.night.picks[k])[0];
      const mine = v.night.picks[b.id];
      const to = liveTurretOrder();
      const toApplies = to && ((to.kind === 'carrier' && v.night.choose) || (to.kind !== 'carrier' && v.night.canRecruit));
      const matchesTo = toApplies && mine && mine.kind === to.kind && (mine.targetId || null) === (to.targetId || null);
      if (mine && (toApplies ? matchesTo : (!lead || (lead.kind === mine.kind && lead.targetId === mine.targetId)))) continue;
      const humanPartner = partnerIds.some(id => { const p = Session.playerById(id); return p && p.alive && !p.bot; });
      const now = Date.now(), left = v.night.endsAt ? v.night.endsAt - now : 0;
      const elapsed = s.night && s.night.startedAt ? now - s.night.startedAt : 99999;
      const pendingReply = (heardLast && now - heardLast.at < 5000) || (chatAsk && now - chatAsk.at < 5000);
      if (!toApplies && v.night.choose && humanPartner && !lead && v.night.endsAt && left > 10000) {
        if (partners.length === 1 && !speaking && !botSpeechBlocked(s) && elapsed >= 3500 && humansQuietFor() >= 1.5
            && !asked.has('turret-open:' + s.day)) {
          asked.add('turret-open:' + s.day);
          speak(b.id, 'You are in a 1-on-1 conversation in the turret with ' + partners[0]
            + '. Open the conversation naturally in one short sentence — bring up who should carry tomorrow’s poison'
            + (v.night.canRecruit ? ' or whether to offer a Faithful a seat' : '')
            + ' and ask what they think, without locking in a choice yet.');
        }
        continue;
      }
      if (toApplies && (pendingReply || now - to.at < 4000)) continue;
      const faithful = Session.alive().filter(p => p.id !== b.id && partnerIds.indexOf(p.id) < 0);
      const cue = (partners.length ? 'You are in the turret with ' + partners.join(' and ') : 'You are alone in your bedroom') + '. '
        + (toApplies ? turretOrderCue(to, b.id).trim() : (
          (v.night.choose ? 'Decide who carries tomorrow’s poison: you (' + me.name + ') or ' + partners.join(' or ') + ' — call turret_choice with kind carrier and the name. ' : '')
          + (v.night.canRecruit ? 'You may instead offer one Faithful a seat (kind recruit, one of: ' + faithful.map(p => p.name).join(', ') + '), or nothing (kind none). ' : '')
          + (liveOrder() && liveOrder().how === 'recruit' && v.night.canRecruit && faithful.some(p => p.id === liveOrder().target)
            ? 'Your fellow Traitor ' + nameOf(liveOrder().by) + ' wants to offer the seat to ' + nameOf(liveOrder().target) + ': do that unless you have a strong reason. ' : '')
          + (lead ? 'Your partner has chosen ' + lead.kind + (lead.targetId ? ' ' + nameOf(lead.targetId) : '') + ' — agree unless you have a strong reason. ' : '')
          + 'Say your reasoning in one sentence, then call turret_choice.'));
      const key = toApplies
        ? 'night:' + s.day + ':order:' + to.kind + ':' + (to.targetId || '') + ':' + to.at
        : 'night:' + s.day + ':' + (lead ? lead.kind + lead.targetId : 'own');
      askOnce(b.id, key, cue, () => {
        const w = Session.privateView(b.id);
        if (!w || !w.night || w.night.locked) return;
        const t = liveTurretOrder();
        if (t && ((t.kind === 'carrier' && w.night.choose) || (t.kind !== 'carrier' && w.night.canRecruit))) {
          Net.send({ type: 'turretPick', playerId: b.id, kind: t.kind, targetId: t.targetId });
          return;
        }
        const l = Object.keys(w.night.picks).filter(k => k !== b.id).map(k => w.night.picks[k])[0];
        if (l) Net.send({ type: 'turretPick', playerId: b.id, kind: l.kind, targetId: l.targetId });
        else if (w.night.choose) Net.send({ type: 'turretPick', playerId: b.id, kind: 'carrier', targetId: b.id });
        else Net.send({ type: 'turretPick', playerId: b.id, kind: 'none' });
      });
    }
  }

  /* ---------------- Claudia ---------------- */

  let claudiaScripted = false;
  /* A public line of the show's, as the room heard it. Every browser
     asks the server for its own reading of her scripted lines (see
     `Voice`), so nothing is spoken from here any more; the host only
     writes the line into the transcript the AIs read, so they know what
     Claudia just told the room. */
  function claudiaLine(set, vars, seed) {
    if (!active || !Session.isHost) return;
    const base = ClaudiaLines.baseOf(set);
    if (!ClaudiaLines.isPublic(base)) return;
    const v = Object.assign({}, vars || {});
    if (v.name === 'You' || v.name === 'you') {
      const me = Session.state && Session.state.players.find(p => p.local);
      if (me && me.name) v.name = me.name;
      else delete v.name;
    }
    const text = ClaudiaLines.line(base, v, seed);
    if (text) note(AI.CLAUDIA, 'Claudia', text, 'room');
  }

  /* The moderator's judge, when Claudia is a live voice. The rules still
     find the candidate moment — everybody has spoken, the room has gone
     quiet — and then she is asked whether this is it. If she does not
     answer in time, the rules decide. */
  function claudiaJudge(kind) {
    if (!active || !claudiaLive) return undefined;
    return (pic) => {
      if (judgeAsk && judgeAsk.verdict) {
        const v = judgeAsk.verdict;
        judgeAsk = { at: Date.now(), verdict: null, done: true, keepUntil: v === 'keep' ? Date.now() + 18000 : 0 };
        return v === 'keep' ? null : v;
      }
      if (judgeAsk && !judgeAsk.done && Date.now() - judgeAsk.at > 9000) {
        judgeAsk = null;
        return pic.everyone ? 'close' : null;
      }
      if (judgeAsk && !judgeAsk.done) return null;
      if (judgeAsk && judgeAsk.keepUntil && Date.now() < judgeAsk.keepUntil) return null;
      const min = Math.min(60, 20 + 6 * pic.of);
      const candidate = pic.elapsed >= min && pic.quiet >= 2.2 && (pic.everyone || pic.elapsed > 150);
      if (!candidate || speaking || (typeof Voice !== 'undefined' && Voice.reading)) return null;
      judgeAsk = { at: Date.now(), verdict: null, done: false };
      const stats = pic.spoken.map(x => nameOf(x.id) + ' ' + Math.round(x.seconds) + 's').join(', ');
      AI.ask(AI.CLAUDIA, 'The ' + (kind === 'table' ? 'round table' : 'fire') + ' discussion has run '
        + Math.round(pic.elapsed) + ' seconds. Time each person has spoken: ' + stats + '. '
        + (pic.everyone ? 'Everybody has had their say. ' : 'Not everybody has spoken. ')
        + 'Decide now: end_discussion, invite_player, or keep_going.');
      return null;
    };
  }

  /* A scripted line of hers is starting (see Voice.say): the live AI
     Claudia stops mid-sentence rather than talk over herself. Host only —
     it owns her agent — and only when she is actually talking. */
  function hushClaudia() {
    if (!active || !claudiaLive || !Session.isHost) return;
    if (!AI.speaking(AI.CLAUDIA) && !(speaking && speaking.id === AI.CLAUDIA)) return;
    AI.hush(AI.CLAUDIA, true);
    if (speaking && speaking.id === AI.CLAUDIA) finishTurn(AI.CLAUDIA);
    hostSpeech(false);
  }

  function discussionStarted() { if (claudiaLive) promptDirty = true; }
  function discussionEnded() { judgeAsk = null; }

  /* ---------------- the room moving ---------------- */

  function onNet(e) {
    if (!active) return;
    if (e.type === 'phase' || e.type === 'state' || e.type === 'murder' || e.type === 'reveal'
        || e.type === 'nameReveal' || e.type === 'tally') promptDirty = true;
    /* The banished have had their last words; the role is the card's to
       announce (big text, sound, Claudia). An AI still mid-sentence when
       the floor closes or the reveal lands is cut off, so nobody says
       "I'm a Traitor" over — or after — the card. */
    if (((e.type === 'floor' && e.done) || e.type === 'reveal') && speaking && speaking.id !== AI.CLAUDIA) {
      const f = Session.state && Session.state.finale;
      if (e.type === 'reveal' || (f && f.stage === 'reveal')) { AI.hush(speaking.id, true); finishTurn(speaking.id); }
    }
    if (e.type === 'phase') {
      /* A new room. A sentence that is already coming out of the speakers
         is let finish (Claudia waits for it): chopping it off at every
         change of scene was much of "the AI keeps getting interrupted".
         One still being written is dropped, and nothing said in the
         turret carries out of it. */
      const was = lastPhase;
      lastPhase = Session.state ? Session.state.phase : null;
      if (speaking) {
        const finishing = speaking.id !== AI.CLAUDIA && !speaking.chat && speaking.audioAt !== null
          && AI.speaking(speaking.id) && was !== 'night' && lastPhase !== 'verdict';
        if (finishing) { speaking.after = null; speaking.carry = true; }
        else { AI.hush(speaking.id, true); speaking = null; }
      }
      heardLast = null;
      unanswered.clear();
      thread = null;
      asks.clear();
      queued.clear();
      allyAsks.clear();
      pendingAI = null;
      aiRun = 0;
      roomRemarks = 0;
      lastPairAt = Date.now();
      tableOpened = false;
      claudiaLastBusy = Date.now();
      commentOpportunity = 0;
      leaveRoomUntil = 0;
      nextCutInAt = Date.now() + CUT_IN_CHECK_MS;
      lastBanter = Date.now();
      for (const st of state.values()) st.said = 0;
      const s = Session.state;
      AI.listen(s.players.filter(p => !p.bot && p.alive).map(p => ({ id: p.id, name: p.name })));
    }
    const day = 'Day ' + ((Session.state ? Session.state.day : 0) + 1) + ': ';
    const log = (text) => { chronicle.push(day + text); if (chronicle.length > 120) chronicle.shift(); promptDirty = true; };
    if (e.type === 'phase' && Session.state && Session.state.phase === 'night' && Session.state.shield
        && Session.state.shield.day === Session.state.day) {
      const sh = Session.state.shield;
      log(sh.name + ' did the most jobs (' + sh.n + ') and won the shield: the poison cannot kill them tonight.');
    }
    if (e.type === 'murder' && !e.name && e.shieldName) {
      log('Nobody died: the poison went into ' + e.shieldName + ', but ' + e.shieldName + ' held the shield and survived. Whoever handed ' + e.shieldName + ' something yesterday may be the Traitor.');
    }
    if (e.type === 'murder' && e.name) {
      note('system', 'Claudia', e.name + ' was poisoned yesterday and died in the night. They were a Faithful.', 'room');
      log(e.name + ' was poisoned in the night and found dead at breakfast (a Faithful).');
    }
    if (e.type === 'expose' && e.name) {
      note('system', 'Claudia', e.name + ' carried the poison and never used it, so Claudia exposed them as a TRAITOR.', 'room');
      log(e.name + ' carried the poison and never used it, so Claudia exposed them as a TRAITOR.');
    }
    if (e.type === 'reveal' && e.name) {
      note('system', 'Claudia', e.role === 'veiled' ? e.name + ' was banished, veiled: nobody was told whether they were a Traitor or a Faithful.'
                                                    : e.name + ' was ' + (e.role === 'traitor' ? 'a TRAITOR.' : 'a Faithful.'), 'room');
      if (e.role === 'traitor') {
        const vouched = new Set(stances.filter(x => x.about === e.playerId && x.kind === 'defend').map(x => x.who));
        for (const id of vouched) owe(id, 'You stood up for ' + e.name + ' — and ' + e.name + ' was a TRAITOR. Own it in front of everybody: say how it feels to have been fooled, and who you will not trust again. One or two sentences.');
      }
      log(e.role === 'veiled' ? e.name + ' was banished, veiled: role unknown until the end.'
          : e.name + ' was banished and revealed as ' + (e.role === 'traitor' ? 'a TRAITOR.' : 'a Faithful.'));
    }
    if (e.type === 'nameReveal') {
      const ally = pactOf(e.playerId, e.targetId);
      if (isBot(e.playerId) && ((Session.privateView(e.playerId) || {}).partners || []).indexOf(e.targetId) >= 0) soldOut.set(e.playerId, nameOf(e.targetId));
      if (ally) owe(e.targetId, nameOf(e.playerId) + ' was your ally — and wrote YOUR name on their slate at the last table. Call it out, to their face, by name: you trusted them. One or two sentences, hurt and angry, and ask the room what that says about them.');
      voteLog.push({ day: Session.state ? Session.state.day : 0, voter: e.playerId, target: e.targetId });
      if (!ally && Math.random() < 0.5) owe(e.targetId, nameOf(e.playerId) + ' wrote your name on their slate last time. If it fits, make them answer for it — by name, in one sentence.');
      log(nameOf(e.playerId) + ' voted for ' + nameOf(e.targetId) + '.');
      // a name on an ally's slate is the end of that alliance
      breakPact(e.playerId, e.targetId, e.playerId, 'voted against ' + nameOf(e.targetId) + ' at the table on day ' + ((Session.state ? Session.state.day : 0) + 1));
      if (e.overrule) {
        note('system', 'Claudia', nameOf(e.playerId) + ' is the Wise One, and overrules the table: ' + nameOf(e.targetId) + ' goes.', 'room');
        log(nameOf(e.playerId) + ' was revealed as the Wise One and overruled the table to banish ' + nameOf(e.targetId) + '.');
      }
    }
  }

  return {
    start, stop, pauseBots, botTalking, talksToGone, turnGap, startEncounter, convoWith, claudiaLine, claudiaJudge, discussionStarted, discussionEnded, mentions,
    distrusts, moved, threats,
    // the Traitors' standing order, for the castle bots' choice of victim
    order: () => (active ? liveOrder() : null),
    turretOrder: () => (active ? liveTurretOrder() : null),
    allies: (id) => (active ? alliesOf(id) : []),
    levels: () => new Map(),
    BOT_FUNCTIONS, CLAUDIA_FUNCTIONS,
    get active() { return active; },
    get claudiaLive() { return active && claudiaLive; },
    hushClaudia,
  };
})();

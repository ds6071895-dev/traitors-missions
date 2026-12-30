/* ------------------------------------------------------------------
   ai-director.test.js — the AIs talking back, the way a room does.

   Say something to the room and somebody answers; often somebody else
   picks it up, and with a crowd sometimes a third. Never two at once,
   alternate opportunities for remarks to the room, occasional assertive
   turns and a protected opening before sustained speech can interrupt.
   By day, only the AIs in earshot hear you at all.

   The bridge to the AI services is faked to the calls the director makes; the
   session is the real one; the clock is this file's.
------------------------------------------------------------------ */
const H = require('./harness');
const { test, eq, ok, section } = H;

const FILES = ['js/core/util.js', 'js/core/state.js', 'js/world/castle-layout.js', 'js/core/chores.js',
               'js/core/twists.js', 'js/core/session.js', 'js/scenes/claudia-lines.js', 'js/core/castle-net.js', 'js/core/ai-strategy.js', 'js/core/ai-director.js'];

function world(opts = {}) {
  let now = 1.7e12;
  class FakeDate extends Date {
    constructor(...a) { if (a.length) super(...a); else super(now); }
    static now() { return now; }
  }
  const intervals = [];
  const timeouts = [];
  let seq = opts.random || [0.1];
  let ri = 0;
  const math = Object.create(Math);
  math.random = () => seq[(ri++) % seq.length];
  const listeners = {};
  const asked = [];                // [{ id, text, at }]
  const prompts = [];              // [{ id, text }]
  const netHandlers = [];
  const speaking = new Set();
  const AI = {
    CLAUDIA: 'claudia-id', available: true, ready: true,
    agent: () => ({}), spawn() {}, prompt(id, build) { prompts.push({ id, build, get text() { return build(false); } }); }, listen() {}, say() {}, tool() {},
    ask(id, text, o) { asked.push({ id, text, brief: prompts.findLast(p => p.id === id)?.build(!!o?.chat, o?.reply), at: now, muted: !!(o && o.muted), facts: o && o.facts }); speaking.add(id); },
    hush(id) { speaking.delete(id); },
    speaking: (id) => speaking.has(id),
    on(evt, fn) {
      (listeners[evt] = listeners[evt] || []).push(fn);
      return () => { const a = listeners[evt], i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); };
    },
  };
  if (opts.decide) AI.decide = opts.decide;
  const ctx = H.load(FILES, {
    Date: FakeDate, Math: math,
    setInterval: (fn, ms) => { intervals.push({ fn, ms }); return intervals.length; },
    clearInterval: () => {},
    setTimeout: (fn, ms) => { timeouts.push({ fn, at: now + ms }); return timeouts.length; },
    clearTimeout: () => {},
    AI,
    Net: { on: (fn) => { netHandlers.push(fn); return () => {}; }, send() {} },
    VoiceChat: { levels: new Map(), selfLevel: 0 },
    Voice: { speaking: false },
  });
  ctx.GameState.load();
  const players = [
    { id: 'p1', name: 'Ana', local: true }, { id: 'p2', name: 'Bo' },
    { id: 'm', name: 'Morag', bot: true }, { id: 'f', name: 'Fergus', bot: true },
    { id: 'i', name: 'Isla', bot: true }, { id: 's', name: 'Struan', bot: true },
  ].slice(0, opts.n || 6);
  ctx.Session.startParty({ seed: opts.seed || 7, players, mode: 'host' });
  ctx.Session.state.phase = opts.phase || 'breakfast';
  ctx.AIDirector.start();
  function emit(evt, m) { (listeners[evt] || []).forEach(fn => fn(m)); }
  const W = {
    ctx, asked, speaking, prompts, emit,
    net(e) { netHandlers.forEach(fn => fn(e)); },
    step(sec) {
      const end = now + sec * 1000;
      while (now < end) {
        now += 100;
        for (const t of timeouts.splice(0)) { if (t.at <= now) t.fn(); else timeouts.push(t); }
        intervals.forEach(t => { if (now % t.ms < 100) t.fn(); });
      }
    },
    say(id, text) { emit('hearing', { id }); emit('heard', { id, text, final: true }); },
    /* An AI that was asked finishes speaking: the bridge says what it
       said, then that it is done. */
    reply(id, text) {
      emit('text', { id, text: text || 'Aye.' });
      speaking.delete(id);
      emit('done', { id });
    },
    set phase(p) { ctx.Session.state.phase = p; },
  };
  return W;
}

section('ai — what an AI said helps make out the answer');

test('a spoken line goes to the transcription of the people who heard it, once it has been said', () => {
  const W = world({ random: [0.99] });
  const told = [];
  W.ctx.AI.context = (to, text) => told.push({ to: [...to], text });
  W.say('p1', 'Morag, where were you last night?');
  W.step(2.5);
  W.emit('text', { id: 'm', text: 'In the kitchen.' });
  W.emit('speaking', { id: 'm' });
  W.emit('text', { id: 'm', text: 'Where were you?' });
  eq(told.length, 0, 'not while it is still talking');
  W.speaking.delete('m');
  W.emit('done', { id: 'm' });
  eq(told, [{ to: ['p1', 'p2'], text: 'In the kitchen. Where were you?' }], 'whole, once, to the people and not the AIs');
});

test('a line only one person was near enough to hear goes to that person alone', () => {
  const W = world({ phase: 'tasks', random: [0.99] });
  const told = [];
  W.ctx.AI.context = (to, text) => told.push([...to]);
  const N = W.ctx.CastleNet;
  N.publish('p1', 0, 10, 0);
  N.publish('m', 1, 10, 0);
  for (const id of ['p2', 'i', 'f', 's']) N.publish(id, 0, -22, 0);
  W.step(6);
  W.say('p1', 'Morag, where were you last night?');
  W.step(4);
  eq(W.asked.at(-1).id, 'm');
  W.emit('text', { id: 'm', text: 'Keep this to yourself.' });
  W.emit('speaking', { id: 'm' });
  W.speaking.delete('m');
  W.emit('done', { id: 'm' });
  eq(told, [['p1']]);
});

section('ai — answering the room');

test('bots stay silent throughout the hill and the first castle introduction', () => {
  const W = world({ phase: 'hill' });
  W.say('p1', 'Morag, hello!');
  W.step(10);
  eq(W.asked.length, 0, 'even a named bot waits through the welcome');
  W.phase = 'tasks';
  W.net({ type: 'phase' });
  W.ctx.Scenes = { botSpeechBlocked: true, performing: false };
  W.say('p1', 'Morag, what do you think?');
  W.step(8);
  eq(W.asked.length, 0, 'the castle intro includes its quiet gaps');
  W.ctx.Scenes.botSpeechBlocked = false;
  W.step(5);
  eq(W.asked.length, 1, 'conversation begins after the introduction and a breath');
});

test('a person speaking to the room is answered every time, not every other time', () => {
  const W = world({ random: [0.9] });
  W.say('p1', 'This castle is huge');
  W.step(1.5);
  eq(W.asked.length, 1);
  W.reply(W.asked[0].id);
  W.step(9);
  W.say('p1', 'The staircase is spooky');
  W.step(2);
  eq(W.asked.length, 2, 'the second remark is answered too');
  W.reply(W.asked[1].id);
  W.say('p1', 'Morag, what do you reckon?');
  W.step(2);
  eq(W.asked.length, 3, 'and a direct question');
});

test('Claudia blocks assigned turns as well as queued ballot decisions', () => {
  const W = world();
  W.phase = 'finale';
  const s = W.ctx.Session.state;
  s.floor = { playerId: 'm', done: false, endsAt: 123 };
  W.ctx.Voice.speaking = true;
  W.step(5);
  eq(W.asked.length, 0, 'an assigned floor cannot bypass Claudia');
  W.ctx.Voice.speaking = false;
  W.step(5);
  eq(W.asked.length, 1, 'the floor starts when she has finished');
  W.ctx.Voice.speaking = true;
  W.ctx.AIDirector.pauseBots();
  ok(!W.speaking.has('m'), 'even an uninterruptible floor gives way to Claudia');
  W.ctx.Voice.speaking = false;
  W.step(5);
  eq(W.asked.length, 2, 'the interrupted floor can resume');
  W.reply('m');
  s.floor = null;
  s.finale = { stage: 'name', round: 0, nameRound: 0, names: {}, votes: {} };
  W.step(1);
  const count = W.asked.length;
  W.ctx.Voice.speaking = true;
  W.ctx.AIDirector.pauseBots();
  W.step(5);
  eq(W.asked.length, count, 'already queued decisions also wait');
  s.finale.stage = 'reveal';
  W.ctx.Voice.speaking = false;
  W.step(6);
  eq(W.asked.length, count, 'stale decision requests do not play after the vote');
});

test('personalities invite human interaction and Traitors are coached to plant grounded doubts', () => {
  const W = world({ seed: 1 });
  const prompts = W.prompts.filter(p => p.id !== 'claudia-id');
  ok(prompts.every(p => /YOUR PERSONALITY:/.test(p.text) && /sometimes ask them a short question/.test(p.text)), 'personality and interactive cues');
  ok(new Set(prompts.map(p => p.text.match(/YOUR PERSONALITY: (.*)/)[1])).size > 1, 'different contestants have different personalities');
  ok(prompts.some(p => /SECRET: You are a TRAITOR/.test(p.text) && /actively plant seeds of doubt/.test(p.text)), 'Traitors have a social strategy');
  W.phase = 'table';
  W.ctx.Session.state.floor = { all: true, done: false, ready: [] };
  const traitor = W.ctx.Session.state.players.find(p => p.bot && W.ctx.Session.privateView(p.id).role === 'traitor');
  ok(traitor, 'the seeded cast has a Traitor bot');
  W.say('p1', traitor.name + ', do you believe Bo?');
  W.step(2);
  const reply = W.asked[0];
  ok(/They mentioned Bo/.test(reply.text) && /Answer their latest question first/.test(reply.text));
  ok(!/seed of doubt|plant seeds|Prime suspect|Most dangerous Faithful|YOUR PLAN RIGHT NOW/.test(reply.text + reply.brief),
    'a direct question takes priority over planting a suspicion');
});

test('a remark to the room gets an answer, from one of them, after a breath', () => {
  const W = world();
  W.say('p1', 'This castle is SO cool');
  W.step(0.3);
  eq(W.asked.length, 0, 'nobody cuts in mid-breath');
  W.step(1.2);
  eq(W.asked.length, 1, 'one of them answers');
  ok(/Ana just said/.test(W.asked[0].text) && /This castle is SO cool/.test(W.asked[0].text), 'to what was said');
});

test('one person who never stops talking is broken in on after twenty seconds, and not talked down', () => {
  const W = world();
  const shout = (sec) => { for (let t = 0; t < sec; t += 0.3) { W.say('p1', 'Bo is a Traitor!'); W.step(0.3); } };
  shout(19);
  ok(!W.asked.some(a => /without a break/.test(a.text)), 'nobody breaks in before the limit');
  shout(2);
  const b = W.asked.find(a => /without a break/.test(a.text));
  ok(b, 'one of them breaks in past it');
  ok(/Ana has been talking/.test(b.text) && /Bo is a Traitor/.test(b.text), 'about the person and what they kept saying');
  ok(/hand the room to Bo, whom they have been accusing/.test(b.text), 'and gives the accused the room');
  W.emit('speaking', { id: b.id });
  shout(4);
  ok(W.speaking.has(b.id), 'carrying on shouting does not silence it');
  W.reply(b.id);
  shout(6);
  eq(W.asked.filter(a => /without a break/.test(a.text)).length, 1, 'and the clock starts again after it was heard');
});

test('microphone noise cannot starve a direct reply or the open discussion', () => {
  const W = world();
  W.ctx.VoiceChat.selfLevel = 0.4;
  W.ctx.VoiceChat.levels.set('p2', 0.6);
  W.say('p1', 'Morag, what do you think?');
  W.step(0.6);
  eq(W.asked.length, 1, 'recognized words get a prompt reply despite noisy microphones');
  eq(W.asked[0].id, 'm');
  W.reply('m');
  W.phase = 'table';
  W.ctx.Session.state.floor = { all: true, done: false, ready: [] };
  W.step(6);
  ok(W.asked.length > 1, 'background noise cannot keep the open table silent either');
});

test('empty events and filler sounds neither cancel nor postpone an AI reply', () => {
  const W = world();
  W.say('p1', 'Morag, can you hear me?');
  for (let i = 0; i < 6; i++) {
    W.emit('hearing', { id: 'p2' });
    W.emit('hearing', { id: 'p2', text: 'Um...' });
    W.emit('heard', { id: 'p2', text: 'Hmm.', final: true });
    W.step(0.1);
  }
  eq(W.asked.length, 1, 'small sounds do not reset the response timer');
  eq(W.asked[0].id, 'm', 'the original question is still answered');
  ok(W.speaking.has('m'), 'small sounds do not cut the answer off');
});

test('sustained speech can interrupt after the protected opening, via either transcript event', () => {
  for (const event of ['hearing', 'heard']) {
    const W = world();
    W.say('p1', 'Morag, what do you think?');
    W.step(0.6);
    ok(W.speaking.has('m'));
    W.emit('speaking', { id: 'm' });
    W.step(2.5);
    W.emit(event, { id: 'p2', text: 'No!', final: true });
    ok(W.speaking.has('m'), 'one overlapping word does not cancel the turn');
    W.step(0.8);
    W.emit(event, { id: 'p2', text: 'No, I disagree with that.', final: true });
    ok(W.speaking.has('m'), 'under a second and a half of talking over it is not a takeover');
    W.step(0.8);
    W.emit(event, { id: 'p2', text: 'No, I disagree with that theory, it was Bo.', final: true });
    ok(!W.speaking.has('m'), 'continued speech can take the room via ' + event);
  }
});

test('the protected opening starts at actual audio and is not renewed by later audio segments', () => {
  const W = world();
  W.say('p1', 'Morag, what do you think?');
  W.step(0.6);
  for (let i = 0; i < 15; i++) {
    W.emit('hearing', { id: 'p2', text: 'I have another theory about the timing' });
    W.step(0.2);
  }
  ok(W.speaking.has('m'), 'generation latency cannot use up the opening');
  W.emit('speaking', { id: 'm' });
  for (let i = 0; i < 12; i++) {
    W.emit('hearing', { id: 'p2', text: 'I have another theory about the timing' });
    W.step(0.2);
  }
  ok(W.speaking.has('m'), 'the voice gets its opening despite continuing overlap');
  W.emit('speaking', { id: 'm' });
  W.step(0.2);
  W.emit('hearing', { id: 'p2', text: 'Please listen to my explanation' });
  ok(!W.speaking.has('m'), 'later segments cannot keep renewing protection');
});

test('separate brief interjections do not accumulate into a sustained interruption', () => {
  const W = world();
  W.say('p1', 'Morag, what do you think?');
  W.step(0.6);
  W.emit('speaking', { id: 'm' });
  W.step(2);
  for (let i = 0; i < 3; i++) {
    W.emit('hearing', { id: 'p2', text: 'Yes' });
    W.emit('heard', { id: 'p2', text: 'Yes', final: true });
    W.step(1.4);
  }
  ok(W.speaking.has('m'), 'scattered acknowledgements leave the AI speaking');
});

test('repeated recognition of one phrase does not count as continued human speech', () => {
  const W = world();
  W.say('p1', 'Morag, what do you think?');
  W.step(0.6);
  W.emit('speaking', { id: 'm' });
  W.step(2.5);
  W.emit('hearing', { id: 'p2', text: 'I disagree with that' });
  W.step(0.6);
  W.emit('heard', { id: 'p2', text: 'I disagree with that.', final: true });
  ok(W.speaking.has('m'), 'the final result repeats the interim; it is not another spoken phrase');
  W.step(1);
  W.emit('hearing', { id: 'p2', text: 'I disagree with that because Bo was in the kitchen' });
  ok(!W.speaking.has('m'), 'new words still allow a genuine interruption');
});

test('short acknowledgements cannot cut off a contestant mid-sentence', () => {
  const W = world();
  W.say('p1', 'Morag, what do you think?');
  W.step(0.6);
  W.emit('speaking', { id: 'm' });
  W.step(2);
  W.emit('hearing', { id: 'p2', text: 'Yes' });
  W.step(0.6);
  W.emit('heard', { id: 'p2', text: 'Yes, right.', final: true });
  ok(W.speaking.has('m'), 'a brief acknowledgement is not taking over the room');
});

/* The words arrive a second or more after they are said, and in bursts;
   the meters are live. A reply waits on the meters, and one that took
   so long to write that the person has started again is never heard. */
function metered(W) {
  const on = new Map();                     // id -> how long this stretch has run, ms
  W.ctx.VoiceChat.voiced = (id) => on.has(id);
  W.ctx.VoiceChat.voicedFor = (id) => on.get(id) || 0;
  return on;
}

test('a person still talking between transcripts is not talked over', () => {
  const W = world();
  const voice = metered(W);
  W.say('p1', 'Morag, what do you think of');
  voice.set('p1', 800);
  W.step(3);
  eq(W.asked.length, 0, 'the meter says she is still going');
  voice.delete('p1');
  W.step(1.5);
  eq(W.asked.length, 0, '"what do you think of" is not the end of a sentence');
  W.step(1.2);
  eq(W.asked.length, 1, 'answered once she stops');
});

test('a reply that would start over somebody is dropped, and they are answered when they stop', () => {
  const W = world();
  const voice = metered(W);
  W.say('p1', 'Morag, what do you think?');
  W.step(0.6);
  eq(W.asked.length, 1);
  voice.set('p1', 300);                     // she carries on while Morag is thinking
  W.emit('speaking', { id: 'm' });
  ok(!W.speaking.has('m'), 'Morag does not start over her');
  W.say('p1', 'About the letter, I mean.');
  W.step(3);
  eq(W.asked.length, 1, 'not while she is talking');
  voice.delete('p1');
  W.step(1.5);
  eq(W.asked.length, 2, 'then Morag answers');
  eq(W.asked[1].id, 'm');
  ok(/what do you think\?.*About the letter/.test(W.asked[1].text), 'the whole of what she said');
});

test('a noisy microphone with no words in it does not silence the AIs', () => {
  const W = world();
  const voice = metered(W);
  voice.set('p2', 6000);                    // a fan, a television
  W.say('p1', 'Morag, what do you think?');
  W.step(1.5);
  eq(W.asked.length, 1);
  W.emit('speaking', { id: 'm' });
  ok(W.speaking.has('m'), 'and the reply is spoken');
});

test('assigned AI turns hold their floor against human speech', () => {
  const W = world({ phase: 'finale' });
  W.ctx.Session.state.floor = { playerId: 'm', done: false, endsAt: 123 };
  W.step(0.4);
  W.emit('speaking', { id: 'm' });
  for (let i = 0; i < 20; i++) {
    W.say('p2', 'I would like to speak instead');
    W.step(0.2);
  }
  ok(W.speaking.has('m'), 'a dedicated floor lasts until the contestant finishes');
});

test('an AI never cuts into a person who is still talking', () => {
  const W = world({ random: [0.1] });
  for (let i = 0; i < 60; i++) {
    W.say('p1', 'The timing of that handover does not add up');
    W.step(0.2);
  }
  eq(W.asked.length, 0, 'twelve seconds of talking, and nobody starts over it');
  W.step(2);
  eq(W.asked.length, 1, 'answered once they stop');
});

test('cutting in is occasional and respects Claudia and human-only floors', () => {
  for (const mode of ['unlucky', 'claudia', 'floor']) {
    const W = world({ random: [mode === 'unlucky' ? 0.9 : 0.1] });
    if (mode === 'claudia') W.ctx.Voice.speaking = true;
    if (mode === 'floor') W.ctx.Session.state.floor = { playerId: 'p2', done: false };
    for (let i = 0; i < 50; i++) {
      W.say('p1', 'The timing of that handover does not add up');
      W.step(0.2);
    }
    eq(W.asked.length, 0, 'no assertive turn during ' + mode);
  }
});

test('ongoing recognized speech holds the room until a short pause', () => {
  const W = world();
  W.say('p1', 'Morag, what do you think?');
  for (let i = 0; i < 8; i++) {
    W.emit('hearing', { id: 'p1', text: 'I am still explaining my theory' });
    W.step(0.2);
  }
  eq(W.asked.length, 0, 'a continuing sentence is not talked over');
  W.step(0.4);
  eq(W.asked.length, 1, 'the answer follows a short pause');
});

test('one occasional follow-up picks it up, then leaves room for the humans', () => {
  // a low random number says "yes" to every chance of another voice
  const W = world({ random: [0.05] });
  W.say('p1', 'This castle is SO cool');
  W.step(1.5);
  eq(W.asked.length, 1, 'the first');
  W.step(3);
  eq(W.asked.length, 1, 'nobody else while the first is still talking');
  W.reply(W.asked[0].id, 'It is a bit grand, aye.');
  W.step(0.3);
  eq(W.asked.length, 1, 'a beat between them');
  W.step(1.5);
  eq(W.asked.length, 2, 'then a second');
  ok(W.asked[1].id !== W.asked[0].id, 'a different voice');
  ok(/It is a bit grand/.test(W.asked[1].text), 'that heard the first');
  W.reply(W.asked[1].id, 'Wait till you see the turret.');
  W.step(2);
  eq(W.asked.length, 2, 'two voices are enough, even with a crowd');
  eq(new Set(W.asked.map(a => a.id)).size, 2, 'two different voices');
  W.step(5);
  eq(W.asked.length, 2, 'and then it lets the room breathe');
});

test('with few AIs in the room, it stops at two', () => {
  const W = world({ random: [0.05], n: 4 });   // Ana, Bo, Morag, Fergus
  W.say('p1', 'Lovely day for it');
  W.step(1.5);
  W.reply(W.asked[0].id);
  W.step(2);
  W.reply(W.asked[1].id);
  W.step(4);
  eq(W.asked.length, 2, 'two of two');
});

test('the moment a person speaks, the follow-ups stop and the AIs listen', () => {
  const W = world({ random: [0.05] });
  W.say('p1', 'Has anybody seen the turret?');
  W.step(1.5);
  W.reply(W.asked[0].id, 'Up the stair.');
  W.step(0.2);
  W.say('p2', 'I went up, it is tiny');
  W.step(0.3);
  eq(W.asked.length, 1, 'nobody talks over Bo');
  W.step(1.5);
  eq(W.asked.length, 1, 'two people are talking to each other: the AIs keep out of it');
  W.step(4);
  eq(W.asked.length, 1, 'this is the alternate opportunity: leave it to the people');
  W.say('p2', 'Morag, did you go up there?');
  W.step(1.5);
  eq(W.asked.length, 2, 'a direct question still gets an answer');
  ok(/Bo just said/.test(W.asked[1].text));
});

test('people talking among themselves are not talked over, but are listened to', () => {
  const W = world();
  W.say('p1', 'Bo what did you make of the library?');
  W.step(0.5);
  W.say('p2', 'Honestly I thought it was creepy');
  W.step(0.5);
  eq(W.asked.length, 0, 'no AI cuts in on a conversation between people');
  W.step(3);
  ok(W.asked.length <= 1, 'at most one joins, after a real gap');
  // every word went into what they know
  W.step(25);
  ok(W.prompts.some(x => /creepy/.test(x.text)), 'they heard every word');
});

test('an AI that is named is answered even in a conversation between people', () => {
  const W = world();
  W.say('p2', 'I reckon it was the cook');
  W.step(0.2);
  W.say('p1', 'Morag, what do you think?');
  W.step(1.5);
  eq(W.asked.length, 1, 'she answers at once');
  eq(W.asked[0].id, 'm');
});

test('their own voices coming back through a microphone are not a person talking', () => {
  const W = world({ random: [0.05] });
  W.say('p1', 'Has anybody seen the turret?');
  W.step(1.5);
  const id = W.asked[0].id;
  W.emit('text', { id, text: 'It is up the long stair past the kitchen.' });
  W.emit('hearing', { id: 'p1', text: 'up the long stair past the kitchen' });
  W.emit('heard', { id: 'p1', text: 'up the long stair past the kitchen', final: true });
  ok(W.speaking.has(id), 'the speaker is not cut off by its own echo');
});

test('short echoes from the current AI line do not become human conversation', () => {
  const W = world({ random: [0.9] });
  W.say('p1', 'Morag, where was Bo?');
  W.step(0.6);
  W.emit('speaking', { id: 'm' });
  W.emit('text', { id: 'm', text: 'Bo was standing by the kitchen door before the bell.' });
  W.step(2);
  W.say('p2', 'kitchen door');
  W.reply('m');
  W.step(3);
  eq(W.asked.length, 1, 'a two-word speaker echo is not answered as a new human remark');
});

test('nobody talks over Claudia, and one already talking gives way', () => {
  const W = world();
  W.ctx.Voice.speaking = true;
  W.say('p1', 'Has anybody seen the turret?');
  W.step(3);
  eq(W.asked.length, 0, 'they wait while she speaks');
  W.ctx.Voice.speaking = false;
  W.step(1.5);
  eq(W.asked.length, 0, 'and a few seconds after she stops, not the instant she does');
  W.step(3);
  eq(W.asked.length, 1, 'then they answer');
  W.ctx.Voice.speaking = true;
  W.step(1);
  ok(!W.speaking.has(W.asked[0].id), 'and an AI mid-sentence stops for her');
});

test('the silent gaps inside her ceremony are still hers', () => {
  const W = world({ scenes: true });
  W.ctx.Scenes = { performing: true };
  W.say('p1', 'Has anybody seen the turret?');
  W.step(6);
  eq(W.asked.length, 0, 'between two of her sentences nobody cuts in');
  W.ctx.Scenes.performing = false;
  W.step(5);
  eq(W.asked.length, 1, 'they answer once the ceremony and its pause are over');
});

test('at the round table nobody starts talking before she has opened the floor', () => {
  const W = world();
  W.phase = 'table';
  W.ctx.Session.state.finale = null;          // no ballot cues to muddy the water
  W.say('p1', 'Has anybody seen the turret?');
  W.step(8);
  ok(!W.asked.some(a => /Ana just said/.test(a.text)), 'the table is not open yet');
  W.ctx.Session.state.floor = { all: true, done: false, ready: [], endsAt: Date.now() + 90000 };
  W.say('p1', 'Has anybody seen the turret?');
  W.step(6);
  ok(W.asked.some(a => /Ana just said/.test(a.text)), 'once she has opened it, they answer');
});

test('after the debate, the slates and the walk out are not chatted into', () => {
  const W = world();
  W.phase = 'table';
  W.ctx.Session.state.finale = { stage: 'names', round: 0, nameRound: 0, names: {}, votes: {}, nameQueue: [] };
  // the debate happened: the table was opened, then closed
  W.ctx.Session.state.floor = { all: true, done: false, ready: [], endsAt: Date.now() + 90000 };
  W.step(1);
  W.ctx.Session.state.floor = { all: true, done: true, ready: [], endsAt: Date.now() };
  W.say('p1', 'Has anybody seen the turret?');
  W.step(10);
  ok(!W.asked.some(a => /Ana just said/.test(a.text)), 'nobody answers across the slates');
});

test('a ceremony with the letterbox up is hers, even in its silent gaps', () => {
  const W = world({ scenes: true });
  W.ctx.Scenes = { performing: false, Cine: { barsOn: true } };
  W.say('p1', 'Has anybody seen the turret?');
  W.step(6);
  eq(W.asked.length, 0, 'bars up: nobody chats');
  W.ctx.Scenes.Cine.barsOn = false;
  W.step(5);
  eq(W.asked.length, 1, 'bars down and a breath later, they answer');
});

test('a refused turn gives the room back instead of holding it for half a minute', () => {
  const W = world({ random: [0.9] });
  W.say('p1', 'Has anybody seen the turret?');
  W.step(1.5);
  eq(W.asked.length, 1);
  W.emit('refused', { id: W.asked[0].id, final: true });
  W.say('p1', 'Fergus, hello?');
  W.step(2);
  eq(W.asked.length, 2, 'somebody else answers straight away');
});

section('ai — the open table, and what they remember');

test('at the open table, a person who speaks gets an answer', () => {
  const W = world();
  W.phase = 'table';
  W.ctx.Session.state.floor = { all: true, done: false, ready: [], endsAt: Date.now() + 90000 };
  W.say('p1', 'I think Fergus has been very quiet');
  W.step(1.5);
  eq(W.asked.length, 1, 'one of them answers');
  ok(/Ana just said/.test(W.asked[0].text), 'to what was said');
});

test('the brief keeps votes and banishments after a long argument', () => {
  const W = world();
  const pl = W.ctx.Session.state.players;
  W.net({ type: 'nameReveal', playerId: 'm', targetId: 'f' });
  W.ctx.Session.state.banished.push({ id: 'f', name: 'Fergus', day: 0, role: 'faithful' });
  W.net({ type: 'reveal', name: 'Fergus', role: 'faithful' });
  // a long argument afterwards pushes those events far out of the recent lines
  for (let k = 0; k < 120; k++) W.say('p1', 'filler talk number ' + k + ' about nothing at all');
  W.step(25);
  const last = W.prompts.filter(x => x.id === 'i').pop();
  ok(last, 'a prompt was sent');
  ok(/Morag voted for Fergus/.test(last.text), 'who voted for whom is still there');
  ok(/Fergus was banished and revealed as a Faithful/.test(last.text), 'and what the banished turned out to be');
  ok(/STRATEGY/.test(last.text), 'and how to play to win');
  ok(/YOUR READ ON THE OTHERS/.test(last.text), 'and a read on everybody');
  ok(/Morag \+3/.test(last.text), 'a vote for somebody who was Faithful counts against Morag');
});
test('the record keeps every day whole, and a sealed day has no names on it', () => {
  const W = world();
  const st = W.ctx.Session.state;
  W.net({ type: 'nameReveal', playerId: 'm', targetId: 'f' });
  st.banished.push({ id: 'f', name: 'Fergus', day: 0, role: 'faithful' });
  st.day = 1;
  st.twistsUsed = [{ day: 1, id: 'sealed' }];
  st.twist = { day: 1, id: 'sealed' };
  st.banished.push({ id: 'p2', name: 'P2', day: 1, role: 'veiled' });
  st.phase = 'table';
  for (let k = 0; k < 120; k++) W.say('p1', 'filler talk number ' + k);
  W.step(25);
  const p = W.prompts.filter(x => x.id === 'i').slice(-1)[0].text;
  ok(/THE RECORD, DAY BY DAY/.test(p), 'the record is in the prompt');
  ok(/Day 1: votes: Morag→Fergus; Fergus banished \(a Faithful\)/.test(p), 'day one, whole');
  ok(/Day 2: twist: sealed; slates sealed/.test(p), 'day two says its slates were sealed');
  ok(/veiled: role unknown/.test(p), 'a veiled banishment is not given a role');
  ok(/TODAY'S TWIST — SEALED SLATES/.test(p), 'and the twist is explained');
});

test('whoever is named answers', () => {
  const W = world();
  W.say('p1', 'Isla, where were you just now?');
  W.step(1.5);
  eq(W.asked[0].id, 'i', 'Isla');
  ok(/to you/.test(W.asked[0].text), 'and knows it was to her');
});

test('a remark to another person by name is left to them', () => {
  const W = world();
  W.say('p1', 'Bo, come and look at this');
  W.step(3);
  eq(W.asked.length, 0, 'nobody butts in on Ana and Bo');
});

test('a follow-up stays with the listener when someone else is the subject', () => {
  for (const chance of [0.01, 0.99]) {
    const W = world({ random: [chance] });
    W.say('p1', 'Isla, where were you?');
    W.step(1);
    W.reply('i', 'I was in the library.');
    W.step(2);
    eq(W.asked.length, 1, 'no random second voice in a direct exchange');
    W.say('p1', 'Did you see Morag there?');
    W.step(1);
    eq(W.asked[1].id, 'i');
    ok(W.asked[1].text.includes('They mentioned Morag. Keep speaking to Ana.'));
    ok(W.asked[1].brief.includes('You replied: I was in the library.'));
    W.reply('i', 'No. Why do you ask about Morag?');
    W.step(2);
    eq(W.asked.length, 2, 'a question about Morag does not invite Morag to answer');
    W.say('p1', 'Morag, what did you see?');
    W.step(1);
    W.reply('m', 'A handover.');
    W.say('p1', 'Where?');
    W.step(1);
    eq(W.asked.map(a => a.id), ['i', 'i', 'm', 'm'], 'the new addressee keeps the conversation');
  }
});

test('interrupting a reply keeps the listener without saving a partial answer', () => {
  const W = world();
  W.say('p1', 'Isla, did you see the letter?');
  W.step(1);
  W.emit('speaking', { id: 'i' });
  W.emit('text', { id: 'i', text: 'I was just about to' });
  W.step(2.5);
  for (const text of ['Wait', 'Wait a moment', 'Wait a moment, I meant the other letter.']) {
    W.emit('hearing', { id: 'p1', text });
    W.step(0.8);
  }
  ok(!W.speaking.has('i'));
  W.say('p1', 'Wait a moment, I meant the other letter.');
  W.step(1);
  eq(W.asked.map(a => a.id), ['i', 'i']);
  ok(!W.asked[1].brief.includes('You replied: I was just about to'));
});

test('ordinary words that sound like names do not become conversation topics', () => {
  const W = world();
  W.say('p1', 'Fergus, have you visited the isle before?');
  W.step(1);
  eq(W.asked[0].id, 'f');
  ok(!W.asked[0].text.includes('They mentioned Isla'));
});

test('resolve the listener from the completed question, even without punctuation', () => {
  for (const words of [
    ['What do you think of Morag,', 'Isla?'],
    ['Isla what do you think of Morag'],
    ['Hey Islay, did you see Fergus?'],
    ['Morag,', 'sorry, Isla, what did you see?'],
    ['Where were you Isla?'],
  ]) {
    const W = world();
    for (const part of words) W.say('p1', part);
    W.step(1.5);
    eq(W.asked.map(a => a.id), ['i'], words.join(' '));
  }
});

test('naming a suspect does not invite them to answer for a human or the room', () => {
  const W = world({ phase: 'table' });
  W.ctx.Session.state.floor = { all: true, done: false, ready: [] };
  W.say('p1', 'Bo, did you see Morag in the kitchen?');
  W.step(1.5);
  eq(W.asked.length, 0);
  W.say('p1', 'Has anyone seen Morag?');
  W.step(1.5);
  eq(W.asked.length, 1);
  ok(W.asked[0].id !== 'm');
});

test('an answer beginning with a name is not a request to speak', () => {
  const W = world();
  W.say('p1', 'Isla, who else was there?');
  W.step(1);
  W.reply('i', 'Fergus. He was in the hall.');
  W.step(2);
  eq(W.asked.map(a => a.id), ['i']);
});

test('an explicit group question releases the last speaker', () => {
  const W = world({ random: [0.99] });
  W.say('p1', 'Isla, can we talk?');
  W.step(1);
  W.reply('i', 'Of course.');
  W.say('p1', 'Has anybody seen Fergus today?');
  W.step(1);
  ok(!['i', 'f'].includes(W.asked[1].id), 'a new observer takes the group question');
});

test('the exact pair remembers a relevant answer after unrelated chatter scrolls by', () => {
  const W = world({ random: [0.99] });
  for (const [ask, answer] of [
    ['Isla, where did you find the letter?', 'Behind the green chair.'],
    ['Did you finish the job?', 'Yes.'],
    ['How are you feeling?', 'A bit nervous.'],
    ['What happened next?', 'I went outside.'],
  ]) {
    W.say('p1', ask);
    W.step(1.5);
    eq(W.asked.at(-1).id, 'i');
    W.reply('i', answer);
  }
  // enough to scroll past the 30-line conversation in every briefing
  for (let i = 0; i < 40; i++) W.emit('text', { id: 's', text: 'An unrelated observation ' + i });
  W.say('p1', 'Isla, back to the letter, where exactly?');
  W.step(1.5);
  const brief = W.asked.at(-1).brief;
  ok(brief.includes('You replied: Behind the green chair.'));
  ok(brief.includes('You replied: I went outside.'));
  ok(brief.length <= 20000);              // the bridge's limit for one briefing
  W.reply('i', 'Right at the back.');
  W.say('p2', 'Isla, what was that?');
  W.step(1.5);
  ok(!W.asked.at(-1).brief.includes('green chair'), 'a different person cannot retrieve the exchange');
  W.reply('i', 'Nothing much.');
  W.say('p1', 'Fergus, what about the letter?');
  W.step(1.5);
  ok(!W.asked.at(-1).brief.includes('green chair'), 'another bot has its own memory');
});

test('a question for a distant player is not redirected to a passer-by', () => {
  const W = world({ phase: 'tasks' });
  const N = W.ctx.CastleNet;
  N.start('d0');
  N.publish('p1', 0, 10, 0);
  N.publish('i', 1, 10, 0);
  for (const id of ['p2', 'm', 'f', 's']) N.publish(id, 0, -22, 0);
  W.say('p1', 'Fergus, did you see Isla?');
  W.step(2);
  eq(W.asked.length, 0);
  W.say('p1', 'Isla, were you there?');
  W.step(1);
  eq(W.asked.map(a => a.id), ['i']);
});

test('questions do not create endorsements and mixed opinions stay separate', () => {
  const W = world();
  kill(W, 'i', 'traitor');
  kill(W, 'f', 'traitor');
  W.say('p1', 'Do you trust Fergus?');
  W.say('p1', 'I trust Isla but Fergus is lying.');
  const read = W.prompts.find(p => p.id === 'm').text;
  ok(!/stood up for Fergus/.test(read));
  ok(/stood up for Isla/.test(read));
});

test('a name inside another word is not a name', () => {
  const W = world();
  const m = W.ctx.AIDirector.mentions;
  ok(!m('Has anybody seen the turret?', 'Bo'), 'anybody is not Bo');
  ok(!m('I will grab a coffee', 'Rab'), 'grab is not Rab');
  ok(m('Bo, come here', 'Bo'), 'but Bo is Bo');
  ok(m("That's Morag's chair", 'Morag'), 'and a possessive still counts');
  ok(m('I think Vari is lying', 'Mhairi'), 'and the transcriber\'s spelling still counts');
});

section('ai — by day, only those in earshot');

test('calling a nearby contestant by name during jobs gets an answer, including a repeated call', () => {
  const W = world({ phase: 'tasks', random: [0.9] });
  const N = W.ctx.CastleNet;
  N.start('d0');
  N.publish('p1', 0, 10, 0);
  N.publish('m', 1, 10, 0);
  for (const id of ['p2', 'f', 'i', 's']) N.publish(id, 0, -22, 0);
  W.say('p1', 'Morag!');
  W.step(1.5);
  eq(W.asked.length, 1);
  eq(W.asked[0].id, 'm');
  ok(/to you: "Morag!"/.test(W.asked[0].text), 'the short call is addressed to her');
  W.reply('m', 'Hello Ana.');
  W.say('p1', 'Morag, can you hear me?');
  W.step(1.5);
  eq(W.asked.length, 2, 'a direct call is not swallowed by a cooldown or alternate-comment rule');
  eq(W.asked[1].id, 'm');
});

test('job-time visits are occasional across the cast and do not crowd the same person', () => {
  const W = world({ phase: 'tasks' });
  const visits = [];
  W.ctx.CastleBots = { running: true, canApproach: () => true,
    approach(id, target) { visits.push({ id, target }); return true; } };
  const N = W.ctx.CastleNet;
  N.start('d0');
  N.publish('p1', 0, 10, 0);
  N.publish('p2', 0, -25, 0);
  // each at their own job, too far apart to chat among themselves
  [['m', 5, 10], ['f', 12, 10], ['i', 19, 10], ['s', 5, 17]].forEach(([id, x, z]) => N.publish(id, x, z, 0));
  W.net({ type: 'phase' });
  W.step(39);
  eq(visits.length, 0, 'no immediate rush after entering the castle');
  W.step(2);
  eq(visits.length, 1, 'one bot takes an occasional detour');
  eq(W.asked.length, 0, 'walking over does not speak from across the room');
  W.step(50);
  eq(visits.length, 1, 'the next opportunity is left quiet');
  W.step(31);
  eq(visits.length, 2, 'another visit can happen much later');
});

test('an arriving Traitor shares real observations and uses conversation as poison cover', () => {
  const W = world({ phase: 'tasks', seed: 1 });
  const N = W.ctx.CastleNet;
  N.start('d0');
  N.publish('p1', 0, 10, 0);
  N.publish('i', 6, 10, 0);
  W.step(1.5);
  ok(!W.ctx.AIDirector.startEncounter('i', 'p1'), 'must walk over before speaking');
  N.publish('i', 1.2, 10, 0);
  const privateView = W.ctx.Session.privateView;
  W.ctx.Session.privateView = id => {
    const v = privateView(id);
    return id === 'i' ? Object.assign({}, v, { notes: [{ kind: 'handover', day: 0, t: 25, a: 'f', b: 'm', room: 'hall' }] }) : v;
  };
  let spoken = 0;
  ok(W.ctx.AIDirector.startEncounter('i', 'p1', () => spoken++));
  const cue = W.asked[0].text;
  ok(/Fergus hand something to Morag/.test(cue), 'the actual sighting is in the prompt');
  ok(/never invent a sighting/.test(cue));
  ok(/plant a subtle seed of doubt/.test(cue), 'Traitors can steer the private chat');
  ok(/keep them chatting while you get close enough to slip the poison/.test(cue));
  eq(spoken, 0, 'an unfinished generation is not yet conversation cover');
  W.emit('text', { id: 'i', text: 'Ana, did you see Fergus with that envelope?' });
  eq(spoken, 1, 'the movement controller is told once the bot actually has words');
});

test('in the castle, an AI three rooms away never hears you', () => {
  const W = world();
  W.phase = 'tasks';
  const N = W.ctx.CastleNet;
  N.start('d0');
  N.publish('p1', 0, -22, 0);        // Ana in the turret
  N.publish('p2', 16, 13.5, 0);      // Bo in the corridor
  for (const id of ['m', 'f', 'i', 's']) N.publish(id, -16, 7, 0);   // the AIs in the great hall
  W.say('p1', 'Anybody up here?');
  W.step(3);
  eq(W.asked.length, 0, 'not a word: nobody could hear her');
  N.publish('f', 1, -22, 0);         // Fergus comes up the stair
  W.say('p1', 'Anybody up here?');
  W.step(2);
  eq(W.asked.length, 1, 'Fergus, now he is there');
  eq(W.asked[0].id, 'f');
  ok(/castle doing your jobs/.test(W.asked[0].text), 'and knows where he is');
});

test('in the castle, an AI the other side of a shut door hears nothing — until it is opened', () => {
  const W = world();
  W.phase = 'tasks';
  W.ctx.Session.state.phase = 'tasks';
  const N = W.ctx.CastleNet;
  const d = W.ctx.CastleLayout.doorById('whisky');
  N.start('d0');
  N.publish('p1', d.x, d.z - 1.2, 0);         // Ana, just inside the whisky room
  N.publish('p2', 16, 13.5, 0);
  N.publish('f', d.x, d.z + 1.2, 0);          // Fergus in the library, two metres away
  for (const id of ['m', 'i', 's']) N.publish(id, -16, 7, 0);
  W.ctx.Session.state.doors = { whisky: 1 };
  W.say('p1', 'Is anybody out there?');
  W.step(3);
  eq(W.asked.length, 0, 'not a word through the door');
  W.ctx.Session.state.doors = {};
  W.say('p1', 'Is anybody out there?');
  W.step(2);
  eq(W.asked.map(a => a.id), ['f'], 'Fergus, with the door open');
});

section('ai — the dead stay dead');

function kill(W, id, how) {
  const s = W.ctx.Session.state, p = W.ctx.Session.playerById(id);
  p.alive = false;
  if (how === 'murdered') s.murdered.push({ id, name: p.name, day: s.day });
  else s.banished.push({ id, name: p.name, day: s.day, role: how });
}
const latest = (W, id) => W.prompts.filter(p => p.id === id).slice(-1)[0].text;

test('a dead AI never answers its name, and every turn says who is gone', () => {
  const W = world();
  kill(W, 'm', 'murdered');
  W.say('p1', 'Morag, are you there?');
  W.step(2);
  ok(!W.asked.some(a => a.id === 'm'), 'Morag does not answer from the grave');
  W.say('p1', 'Fergus, where were you last night?');
  W.step(2);
  const turn = W.asked.find(a => a.id === 'f');
  ok(turn, 'Fergus answers his name');
  ok(/GONE for good/.test(turn.text) && /Morag \(poisoned on day 1, a Faithful\)/.test(turn.text), 'his turn says who is gone, and how');
  ok(/Still playing: Ana, Bo, Fergus, Isla, Struan\./.test(turn.text), 'and who is still here');
  ok(/never speak to them/.test(latest(W, 'f')), 'the prompt forbids talking to the gone');
});

test('words from somebody since gone are marked, and a dead voice adds nothing new', () => {
  const W = world();
  W.say('p1', 'Morag, what do you reckon?');
  W.step(2);
  W.reply('m', 'I reckon Bo is hiding something.');
  kill(W, 'm', 'faithful');
  W.emit('text', { id: 'm', text: 'I am still right here with you all.' });
  W.say('p1', 'Fergus, thoughts?');
  W.step(2);
  const p = latest(W, 'f');
  ok(/\[Morag, since gone\]: I reckon Bo/.test(p), 'her old line is hers, from before she went');
  ok(!/still right here/.test(p), 'a late line from the dead never reaches anybody');
  ok(/Morag \(banished on day 1, a Faithful\)/.test(W.asked.slice(-1)[0].text));
});

section('ai — alliances');

test('ask an AI to team up: it shakes on it, remembers it, and will not vote you out', () => {
  const W = world();
  W.say('p1', 'Fergus, do you want to form an alliance with me?');
  W.step(2);
  eq(W.asked[0].id, 'f', 'Fergus answers');
  ok(/decided to say YES/.test(W.asked[0].text), 'his words match the deal');
  eq(W.ctx.AIDirector.allies('f'), ['p1'], 'and it is a deal');
  W.reply('f', 'Deal, Ana.');
  W.say('p2', 'I think Ana is the traitor, honestly. Vote Ana.');
  // let whoever answers Bo, and anybody chipping in, finish
  for (let k = 0; k < 6; k++) { W.step(1); for (const id of [...W.speaking]) W.reply(id, 'Hmm.'); }
  ok(/Ana: allies since day 1/.test(latest(W, 'f')), 'he remembers it');
  const sent = [];
  W.ctx.Net.send = (m) => sent.push(m);
  const s = W.ctx.Session.state;
  W.phase = 'table';
  s.finale = { stage: 'name', names: {}, votes: {}, round: 0, nameRound: 0 };
  // one voice at a time is asked for its slate; each says nothing aloud and is done
  for (let k = 0; k < 6; k++) { W.step(1); for (const id of [...W.speaking]) { W.speaking.delete(id); W.emit('done', { id }); } }
  const cue = W.asked.find(a => a.id === 'f' && /Time to vote/.test(a.text));
  ok(cue && /Do not vote for your ally Ana/.test(cue.text), 'the ballot reminds him');
  W.step(20);
  const vote = sent.find(m => m.type === 'name' && m.playerId === 'f');
  ok(vote && vote.targetId !== 'p1', 'and even his fallback leaves his ally alone');
});

test('a Faithful AI turns down an alliance with somebody it has seen do something odd', () => {
  const W = world();
  const faithful = ['m', 'f', 'i', 's'].find(id => W.ctx.Session.privateView(id).role === 'faithful');
  const name = W.ctx.Session.playerById(faithful).name;
  const pv = W.ctx.Session.privateView;
  W.ctx.Session.privateView = id => {
    const v = pv(id);
    return id === faithful ? Object.assign({}, v, { notes: [{ kind: 'handover', day: 0, t: 25, a: 'p1', b: 'p2', room: 'hall' }] }) : v;
  };
  W.say('p1', name + ', shall we team up?');
  W.step(2);
  eq(W.asked[0].id, faithful);
  ok(/not sure about Ana|NOT ally/.test(W.asked[0].text), 'it will not commit');
  eq(W.ctx.AIDirector.allies(faithful), [], 'no deal');
});

test('a vote against your ally ends the alliance, and it is remembered', () => {
  const W = world();
  W.say('p1', 'Isla, want to work together?');
  W.step(2);
  W.reply('i', 'Go on then.');
  eq(W.ctx.AIDirector.allies('i'), ['p1']);
  W.net({ type: 'nameReveal', playerId: 'p1', targetId: 'i' });
  eq(W.ctx.AIDirector.allies('i'), [], 'broken');
  W.say('p1', 'Isla, no hard feelings?');
  W.step(2);
  ok(/Ana: no longer allies — Ana broke it: voted against Isla/.test(latest(W, 'i')), 'and Isla knows who broke it');
});

test('alone behind a door, an AI offers a deal — and hears your yes', () => {
  const W = world({ phase: 'tasks' });
  const N = W.ctx.CastleNet;
  N.start('d0');
  N.publish('p1', 0, 10, 0);
  N.publish('p2', 0, -25, 0);
  N.publish('f', 1.2, 10, 0);
  for (const id of ['m', 'i', 's']) N.publish(id, -16, -20, 0);
  W.step(1);
  W.ctx.AIDirector.moved('private', 'f', 'p1');
  W.step(1);
  eq(W.asked[0].id, 'f');
  ok(/team up with you/.test(W.asked[0].text), 'Fergus, who has nothing against Ana, offers a deal');
  W.reply('f', 'So, Ana — shall we team up?');
  W.step(1);
  W.say('p1', 'Yeah, go on then.');
  W.step(2);
  eq(W.ctx.AIDirector.allies('f'), ['p1'], 'the yes sealed it');
  ok(/you are allies now/.test(W.asked.slice(-1)[0].text), 'and he shakes on it');
});

section('ai — talking to each other');

test('a named bot can take the second turn and the next human chooses who answers again', () => {
  const W = world();
  W.say('p1', 'Morag, what do you make of all this?');
  W.step(2);
  eq(W.asked[0].id, 'm');
  W.reply('m', 'Honestly, Isla, you went very quiet when the body came up — where were you?');
  W.step(2);
  eq(W.asked[1].id, 'i', 'Isla answers Morag');
  ok(/Morag just said to you: "Honestly, Isla/.test(W.asked[1].text), 'to what Morag said');
  W.reply('i', 'Fergus, tell her, Morag will not listen to me — I was with you all afternoon.');
  W.step(2);
  eq(W.asked.length, 2, 'Isla cannot bring in a third voice');
  W.say('p1', 'Fergus, were you with Isla?');
  W.step(1.5);
  eq(W.asked[2].id, 'f');
  ok(W.asked[2].text.includes('were you with Isla?'));
});

test('mentioning another AI is not handing it the floor; asking it something is', () => {
  const W = world();
  W.say('p1', 'Morag, what do you make of all this?');
  W.step(2);
  W.reply('m', 'I agree with Fergus about the library.');
  W.step(3);
  ok(!W.asked.some(a => a.id === 'f' && /Morag just said to you/.test(a.text)), 'a mention is not a question');
  for (const id of [...W.speaking]) W.reply(id, 'Aye.');      // anybody chipping in finishes
  W.step(1);
  W.say('p1', 'Isla, anything else?');
  W.step(2);
  eq(W.asked.slice(-1)[0].id, 'i');
  W.reply('i', 'What do you think, Fergus?');
  W.step(2);
  ok(W.asked.some(a => a.id === 'f' && /just said to you/.test(a.text)), 'a question is');
});

test('a long game trims the oldest talk, never the facts or the newest lines', () => {
  const W = world();
  for (let k = 0; k < 120; k++) W.net({ type: 'nameReveal', playerId: 'p1', targetId: 'p2' });
  for (let k = 0; k < 215; k++) W.emit('heard', { id: 'p2', text: 'Line ' + k + ' — ' + 'a long, winding remark about the library and the turret and the stair. '.repeat(3), final: true });
  W.say('p1', 'Fergus, the very latest thing I said.');
  W.step(2);
  const p = W.asked.findLast(a => a.id === 'f').brief;
  ok(p.length <= 20000, 'bounded brief: ' + p.length);
  ok(/THE RECORD, DAY BY DAY/.test(p) && /WHAT YOU SAW/.test(p), 'facts and observations survive');
  const strategy = latest(W, 'f');
  ok(/YOUR PLAN RIGHT NOW/.test(strategy) && /YOUR READ ON THE OTHERS/.test(strategy), 'strategy is available for the next independent turn');
  ok(/the very latest thing I said/.test(p), 'and so does the newest line');
});

test('the AIs’ chain gives the room back after a few exchanges', () => {
  const W = world();
  W.say('p1', 'Morag?');
  W.step(2);
  const names = { m: 'Morag', f: 'Fergus', i: 'Isla', s: 'Struan' };
  const order = ['m', 'f', 'i', 's', 'm', 'f', 'i'];
  for (let k = 0; k < order.length - 1; k++) {
    const who = W.asked.slice(-1)[0].id;
    if (who !== order[k]) break;
    W.reply(who, names[order[k + 1]] + ', what do you think?');
    W.step(2);
  }
  ok(W.asked.length <= 2, 'one answer to Ana and at most one follow-up: ' + W.asked.length);
});

test('two AIs working side by side have a word you can overhear', () => {
  const W = world({ phase: 'tasks' });
  W.ctx.CastleBots = { running: true, canApproach: () => false, approach: () => false, company: () => null };
  const N = W.ctx.CastleNet;
  N.start('d0');
  N.publish('p1', 0, 10, 0);
  N.publish('p2', 0, -25, 0);
  N.publish('m', 3, 10, 0);
  N.publish('f', 4, 10, 0);
  N.publish('i', 30, -20, 0);
  N.publish('s', -30, -20, 0);
  W.net({ type: 'phase' });
  W.step(31);
  eq(W.asked.length, 1, 'one of them speaks');
  const a = W.asked[0].id, c = a === 'm' ? 'f' : 'm';
  ok(['m', 'f'].indexOf(a) >= 0 && /working right beside you/.test(W.asked[0].text), 'to the one beside them');
  W.reply(a, (c === 'm' ? 'Morag' : 'Fergus') + ', who are you watching today?');
  W.step(2);
  eq(W.asked[1].id, c, 'and the other answers');
  ok(/just said to you/.test(W.asked[1].text));
});

test('with nobody about, two AIs at work just remember the word', () => {
  const W = world({ phase: 'tasks' });
  W.ctx.CastleBots = { running: true, canApproach: () => false, approach: () => false, company: () => null };
  const ids = ['m', 'f', 'i', 's'];
  const pair = [];
  for (const x of ids) for (const y of ids) {
    if (!pair.length && x < y && !(W.ctx.Session.privateView(x).role === 'traitor' && W.ctx.Session.privateView(y).role === 'traitor')) pair.push(x, y);
  }
  const N = W.ctx.CastleNet;
  N.start('d0');
  N.publish('p1', 0, -25, 0);
  N.publish('p2', 0, -25, 0);
  N.publish(pair[0], 5, 10, 0);
  N.publish(pair[1], 6, 10, 0);
  for (const id of ids.filter(id => pair.indexOf(id) < 0)) N.publish(id, -30, -20, 0);
  W.net({ type: 'phase' });
  W.step(31);
  eq(W.asked.length, 0, 'nobody to hear it, so nothing is voiced');
  eq(W.ctx.AIDirector.allies(pair[0]), [pair[1]], 'but they did a deal between jobs');
  W.step(25);
  ok(/agreed to work together/.test(latest(W, pair[1])), 'and both remember it');
});

section('ai — playing to win');

test('the read gives reasons, and the plan names the suspect', () => {
  const W = world({ phase: 'table' });
  const faithful = ['f', 'i', 's'].find(id => W.ctx.Session.privateView(id).role === 'faithful');
  W.net({ type: 'nameReveal', playerId: 'm', targetId: 'p2' });
  kill(W, 'p2', 'faithful');
  W.net({ type: 'reveal', name: 'Bo', role: 'faithful' });
  W.step(21);
  const p = latest(W, faithful);
  ok(/Morag \+3 \(voted for Bo on day 1, who turned out Faithful\)/.test(p), 'the score comes with its reason');
  ok(/YOUR PLAN RIGHT NOW:/.test(p) && /Prime suspect: Morag/.test(p), 'and a plan to act on it');
});

test('somebody who stood up for a Traitor is suspected once the Traitor is caught', () => {
  const W = world({ phase: 'table' });
  const faithful = ['f', 'i', 's'].find(id => W.ctx.Session.privateView(id).role === 'faithful');
  W.say('p1', 'I trust Bo completely, Bo is innocent.');
  W.step(1);
  kill(W, 'p2', 'traitor');
  W.net({ type: 'reveal', name: 'Bo', role: 'traitor' });
  W.step(21);
  ok(/Ana \+2 \(stood up for Bo, who turned out a Traitor\)/.test(latest(W, faithful)), 'Ana defended a Traitor');
});

test('a Traitor carrying the poison looks for the Faithful who is getting it right', () => {
  let W, traitor;
  // a deal with an AI Traitor in it
  for (let seed = 1; !traitor && seed < 80; seed++) {
    W = world({ seed });
    traitor = ['m', 'f', 'i', 's'].find(id => W.ctx.Session.privateView(id).role === 'traitor');
  }
  ok(traitor, 'found a deal with an AI Traitor');
  // the read works from the public record: who went, and what the castle said they were
  const others = ['p1', 'p2', 'm', 'f', 'i', 's'].filter(id => id !== traitor);
  const [sharp, dull, caught, victim] = others;
  W.net({ type: 'nameReveal', playerId: sharp, targetId: caught });
  W.net({ type: 'nameReveal', playerId: dull, targetId: victim });
  kill(W, caught, 'traitor');
  kill(W, victim, 'faithful');
  const t = W.ctx.AIDirector.threats(traitor);
  ok(t.get(sharp) >= 3, 'voting out a Traitor makes you a target');
  ok(!t.get(dull), 'voting out a Faithful does not');
});

test('1-1 convo by day engages CastleBots, coaches the AI 1-on-1, and ends when dismissed', () => {
  const W = world({ phase: 'tasks' });
  const engaged = [], ended = [];
  let activeConvo = null;
  W.ctx.CastleBots = {
    running: true,
    company: (id) => (activeConvo === id ? { kind: 'convo', with: 'p1' } : null),
    engage(id, target) { activeConvo = id; engaged.push({ id, target }); return true; },
    endConvo(id) { if (activeConvo === id) { activeConvo = null; ended.push(id); return true; } return false; },
    unfollow: () => false,
  };
  const N = W.ctx.CastleNet;
  N.start('d0');
  N.publish('p1', 0, -22, 0);        // Ana in the turret
  N.publish('f', 1.2, -22, 0);       // Fergus alone with Ana
  for (const id of ['p2', 'm', 'i', 's']) N.publish(id, -16, 7, 0);
  W.say('p1', 'Who are you leaning toward?');
  W.step(1.5);
  eq(engaged.length, 1, 'engaged Fergus physically into 1-1 convo');
  eq(engaged[0], { id: 'f', target: 'p1' });
  ok(/1-on-1 conversation with Ana/.test(W.asked[0].text), 'prompt frames the exchange as 1-on-1');
  eq(W.ctx.AIDirector.convoWith('p1').id, 'f');
  W.reply('f', 'Still unsure, Ana.');
  W.say('p1', 'Alright, you can go now.');
  W.step(1.5);
  eq(ended, ['f'], 'dismissal ends the 1-1 convo');
});

test('1-1 turret at night opens a conversation with a human Traitor partner before forcing a pick', () => {
  const W = world({ seed: 1 });
  const now = () => W.ctx.Date.now();
  const basePrivate = W.ctx.Session.privateView.bind(W.ctx.Session);
  const endsAt = now() + 25000;
  W.phase = 'night';
  W.ctx.Session.state.night = { day: 0, startedAt: now() - 4000, endsAt: now() + 30000, choose: true, canRecruit: false };
  W.ctx.Session.privateView = (id) => {
    const v = basePrivate(id);
    if (id === 'p1' || id === 'm') {
      return Object.assign({}, v, {
        role: 'traitor',
        partners: [id === 'p1' ? 'm' : 'p1'],
        night: { choose: true, canRecruit: false, picks: {}, locked: false, offer: null, endsAt },
      });
    }
    return Object.assign({}, v, { role: 'faithful', partners: [], night: null });
  };
  W.step(2);
  eq(W.asked.length, 1, 'AI Traitor opens 1-1 turret conversation first');
  eq(W.asked[0].id, 'm');
  ok(/1-on-1 conversation in the turret/.test(W.asked[0].text));
  ok(!/turret_choice/.test(W.asked[0].text), 'does not immediately force turret_choice on opening');
  eq(W.ctx.AIDirector.convoWith('p1').id, 'm');
  W.reply('m', 'Should I take the poison tomorrow?');
  W.say('p1', 'Yeah, you take it tomorrow.');
  W.step(1.5);
  ok(/1-on-1 conversation in the turret/.test(W.asked.slice(-1)[0].text), 'subsequent reply stays in 1-1 turret framing');
});

test('a Traitor writing in the Traitors\' chat is answered there, in writing, and the orders still work', () => {
  const W = world({ phase: 'tasks' });
  const basePrivate = W.ctx.Session.privateView.bind(W.ctx.Session);
  W.ctx.Session.privateView = (id) => {
    const v = basePrivate(id);
    if (id === 'p1' || id === 'm') {
      return Object.assign({}, v, {
        role: 'traitor',
        partners: [id === 'p1' ? 'm' : 'p1'],
        poison: id === 'm' ? { mine: true, used: false } : null,
      });
    }
    return Object.assign({}, v, { role: 'faithful', partners: [], poison: null });
  };
  let chat = null;
  const posts = [], follows = [], ends = [], cues = [];
  let company = null;
  W.ctx.TraitorChat = { on(fn) { chat = fn; return () => {}; }, postFor(id, text) { posts.push({ id, text }); return true; } };
  W.ctx.Net.send = (e) => { if (e && e.type === 'cue') cues.push(e); };
  W.ctx.CastleBots = {
    running: true,
    company: (id) => (id === 'm' ? company : null),
    follow(id, target) { company = { kind: 'follow', with: target }; follows.push({ id, target }); return true; },
    endConvo(id) { if (company) { company = null; ends.push(id); return true; } return false; },
    unfollow: () => false,
    canApproach: () => false, approach: () => false,
  };
  W.ctx.AIDirector.stop();
  W.ctx.AIDirector.start();
  ok(typeof chat === 'function', 'the director reads the chat');

  chat({ id: 'p1', text: 'Morag, follow me' });
  W.step(1.5);
  eq(W.asked.length, 1, 'answered quickly');
  eq(W.asked[0].id, 'm');
  ok(W.asked[0].muted, 'asked for words, not a voice');
  ok(/TRAITORS' CHAT/.test(W.asked[0].text) && /TYPING/.test(W.asked[0].text), 'told it is writing in the chat');
  eq(follows, [{ id: 'm', target: 'p1' }], 'and it follows on "follow me"');
  W.reply('m', '*leans in* Right behind you.');
  eq(posts, [{ id: 'm', text: 'Right behind you.' }], 'the reply goes into the chat, without stage directions');
  eq(cues.filter(c => c.id === 'm').length, 0, 'and never onto anybody\'s captions');

  W.step(2);
  chat({ id: 'p1', text: 'Poison Fergus now' });
  W.step(1.5);
  eq(W.ctx.AIDirector.order().target, 'f', 'poison order stored for Fergus');
  eq(W.ctx.AIDirector.order().how, 'poison');
  eq(ends, ['m'], 'releases the carrier from following so it can go and poison Fergus');
  eq(W.asked.length, 2, 'answered again');

  // a reply that comes back after its turn was given up is still the chat's
  W.step(14);
  W.reply('m', 'On my way to him.');
  eq(posts.slice(-1)[0], { id: 'm', text: 'On my way to him.' }, 'late words land in the chat');
  eq(cues.filter(c => c.id === 'm').length, 0, 'not in the room');
});

/* A Traitors' chat with Ana and Morag in it, and everybody within
   earshot unless `apart` says otherwise. */
function plotters(phase, o = {}) {
  const W = world({ phase });
  const base = W.ctx.Session.privateView.bind(W.ctx.Session);
  W.ctx.Session.privateView = (id) => Object.assign({}, base(id),
    id === 'p1' || id === 'm' ? { role: 'traitor', partners: [id === 'p1' ? 'm' : 'p1'], poison: id === 'm' ? { mine: true, used: false } : null }
      : { role: 'faithful', partners: [], poison: null });
  W.posts = []; W.cues = []; W.tools = []; W.walks = [];
  W.ctx.TraitorChat = { on(fn) { W.chat = fn; return () => {}; }, postFor(id, text) { W.posts.push(text); return true; } };
  W.ctx.Net.send = (e) => { if (e && e.type === 'cue') W.cues.push(e); };
  W.ctx.AI.tool = (id, callId, name, out) => W.tools.push({ id, name, out: JSON.parse(out) });
  W.ctx.CastleNet.start('d0');
  for (const id of ['p1', 'm']) W.ctx.CastleNet.publish(id, 0, 11, 0);
  for (const id of ['p2', 'f', 'i', 's']) { if (o.apart) W.ctx.CastleNet.publish(id, -16, 7, 0); else W.ctx.CastleNet.publish(id, 1, 11, 0); }
  W.ctx.CastleBots = { running: true, company: () => null, follow: () => false, endConvo: () => false, unfollow: () => false,
    canApproach: () => true, approach(id, to) { W.walks.push(id + '>' + to); return true; } };
  W.ctx.AIDirector.stop(); W.ctx.AIDirector.start();
  W.call = (id, name, args) => { W.emit('tool', { id, calls: [{ callId: 'c', name, arguments: JSON.stringify(args) }] }); return W.tools.slice(-1)[0].out; };
  W.aloud = () => W.asked.filter(a => a.id === 'm' && !a.muted);
  return W;
}

test('told to say something, a Traitor AI says it out loud, as its own idea', () => {
  const W = plotters('tasks');
  W.chat({ id: 'p1', text: 'Morag, tell Bo you saw Fergus drop something in the library' });
  eq(W.ctx.AIDirector.order(), null, 'a story about Fergus is not an order to poison Fergus');
  W.step(1.5);
  ok(W.asked[0].muted && /say something OUT LOUD/.test(W.asked[0].text), 'it agrees in the chat first');
  W.reply('m', 'Consider it done.');
  W.step(6);
  const said = W.aloud()[0];
  ok(said && /saw Fergus drop something/.test(said.text) && /to Bo, by name/.test(said.text), 'then says it, to Bo');
  ok(/SPOKEN OUT LOUD/.test(said.text) && /anybody asked you/.test(said.text), 'and is told never to say who asked');
  W.reply('m', 'Bo, I saw Fergus drop something in the library.');
  eq(W.cues.filter(c => c.id === 'm').length, 1, 'the room hears it');
  eq(W.posts, ['Consider it done.'], 'and only the reply went in the chat');
  W.step(25);
  eq(W.aloud().filter(a => /saw Fergus drop something/.test(a.text) && /Do it NOW/.test(a.text)).length, 1, 'once');
});

test('somebody who cannot hear it is walked over to; a line for the table waits for the table', () => {
  const W = plotters('tasks', { apart: true });
  W.chat({ id: 'p1', text: 'Tell Bo that Isla has been lying' });
  W.step(1.5); W.reply('m', 'On it.');
  W.step(8);
  eq(W.walks[0], 'm>p2', 'it goes to find Bo');
  ok(!W.aloud().some(a => /Do it NOW/.test(a.text)), 'and says nothing to an empty hall');

  const T = plotters('tasks');
  T.chat({ id: 'p1', text: 'Say it was Isla at the round table' });
  T.step(1.5); T.reply('m', 'Gladly.');
  T.step(20);
  ok(!T.aloud().some(a => /Do it NOW/.test(a.text)), 'not by day');
  const s = T.ctx.Session.state;
  T.phase = 'table';
  s.finale = { stage: 'talk', round: 0, nameRound: 0, names: {}, votes: {} };
  s.floor = { all: true, done: false, ready: [], endsAt: T.ctx.Date.now() + 60000 };
  T.step(8);
  ok(T.aloud().some(a => /Isla at the round table/.test(a.text) && /Do it NOW/.test(a.text)), 'at the table it does');
});

test('ordinary chat is not taken for something to say', () => {
  for (const t of ['What did Bo say to you?', 'Tell me who you want', 'I will tell them it was Isla', "Don't say anything to Bo", 'Did you ask Isla?', 'who should we go for', 'ask me later']) {
    const W = plotters('tasks');
    W.chat({ id: 'p1', text: t });
    eq(W.ctx.AIDirector.saying('m'), null, t);
  }
});

test('after you speak it may choose its own target, or decide to speak; told twice, it goes along', () => {
  const W = plotters('tasks');
  W.chat({ id: 'p1', text: 'Poison Fergus' });
  W.step(1.5);
  ok(/go_for/.test(W.asked[0].text) && /speak_up/.test(W.asked[0].text), 'it is told it may decide');
  eq(W.ctx.AIDirector.order('m').target, 'f', 'the order stands until it does');
  W.step(0.5);
  ok(W.call('m', 'go_for', { why: 'Isla keeps guessing right', name: 'Isla', how: 'poison' }).ok);
  eq(W.ctx.AIDirector.order('m').target, 'i', 'now it is after Isla');
  eq(W.ctx.AIDirector.order().target, 'f', 'your own wish is still your own');
  W.reply('m', 'Isla first. She is onto us.');
  W.step(2);
  W.chat({ id: 'p1', text: 'No, poison Fergus' });
  W.step(1.5);
  eq(W.ctx.AIDirector.order('m').target, 'f', 'said twice, it is Fergus');
  ok(!W.call('m', 'go_for', { why: 'x', name: 'Isla', how: 'poison' }).ok, 'and it cannot slip off after Isla');
  ok(!W.call('m', 'go_for', { why: 'x', name: 'Ana', how: 'poison' }).ok, 'nor ever after its partner');
  ok(!W.call('i', 'go_for', { why: 'x', name: 'Bo', how: 'vote' }).ok, 'a Faithful has no such choice');
  W.reply('m', 'Fine. Fergus.');

  ok(!W.call('m', 'speak_up', { say: 'I am carrying the poison' }).ok, 'nothing that gives it away');
  ok(W.call('m', 'speak_up', { say: 'Struan was alone upstairs', to: 'Bo' }).ok);
  W.step(7);
  ok(W.aloud().some(a => /Struan was alone upstairs/.test(a.text)), 'it speaks because it wanted to');
});

test('a Traitor AI never writes, says or is told a word against a fellow Traitor', () => {
  const W = plotters('table');
  const sent = [];
  W.ctx.Net.send = (e) => { sent.push(e); };
  const s = W.ctx.Session.state;
  s.finale = { kind: 'table', stage: 'name', round: 0, nameRound: 0, names: {}, votes: {} };
  // the whole room is against Ana
  for (const who of ['p2', 'f', 'i', 's']) W.emit('text', { id: who, text: 'I am voting for Ana.' });
  W.say('p2', 'Ana is the Traitor, I am voting for Ana');
  W.step(6);
  const cue = W.asked.filter(x => x.id === 'm' && /Time to vote/.test(x.text)).slice(-1)[0].text;
  ok(!/exactly one of these names: [^.]*Ana/.test(cue), 'Ana is not on the ballot Morag is shown');
  ok(/Never vote for your partner Ana, even if/.test(cue) && !/keeps you clean/.test(cue));
  ok(!W.call('m', 'vote_banish', { why: 'x', name: 'Ana' }).ok, 'and cannot be written');
  W.step(20);
  const vote = sent.find(e => e.type === 'name' && e.playerId === 'm');
  ok(vote && vote.targetId !== 'p1', 'left to the tally, it is still somebody else');

  const T = plotters('tasks');
  const heard = () => T.cues.filter(c => c.id === 'm').map(c => c.text);
  T.say('p2', 'Morag, who do you suspect?'); T.step(2);
  ok(/Never accuse, blame or cast doubt on Ana/.test(T.aloud()[0].text), 'every spoken turn says so');
  T.reply('m', 'Honestly, I suspect Ana.');
  eq(heard(), [], 'it is cut off before the room has it');
  for (const line of ["Ana's right, Isla is lying.", "I don't think Ana is the traitor."]) {
    const F = plotters('tasks');
    F.say('p2', 'Morag, and Ana?'); F.step(2); F.reply('m', line);
    eq(F.cues.filter(c => c.id === 'm').map(c => c.text), [line], 'agreeing with Ana, or clearing Ana, is fine');
  }
  // unless there is nobody else to name
  s.finale.tied = ['p1', 'm'];
  ok(W.call('m', 'vote_banish', { why: 'x', name: 'Ana' }).ok, 'with one name on the ballot, it is that one');
});

test('at the fire a Traitor AI ends or banishes as its partner says, typed or spoken, even late', () => {
  for (const [how, words, want] of [['chat', 'Vote banish again', 'banish'], ['say', "Let's end it", 'end'], ['chat', "Don't end it yet, one more banishment", 'banish'],
                                    ['chat', "don't banish, end the game", 'end']]) {
    const W = plotters('finale'), sent = [];
    W.ctx.Net.send = (e) => { sent.push(e); };
    const s = W.ctx.Session.state;
    s.finale = { stage: 'decide', names: {}, votes: {}, round: 0, nameRound: 0 };
    if (how === 'chat') W.chat({ id: 'p1', text: words }); else W.say('p1', words);
    W.step(5);
    const cue = W.asked.filter(x => x.id === 'm' && /Fire of Truth: end/.test(x.text)).slice(-1)[0].text;
    ok(cue.includes('Choose ' + want + ' with them'), words + ' → told ' + want);
    W.step(22);
    eq(sent.filter(e => e.type === 'decide' && e.playerId === 'm').map(e => e.choice)[0], want, words);
  }
  const L = plotters('finale'), sent = [];
  L.ctx.Net.send = (e) => { sent.push(e); };
  L.ctx.Session.state.finale = { stage: 'decide', names: {}, votes: { m: 'end' }, round: 0, nameRound: 0 };
  L.chat({ id: 'p1', text: 'banish again' });
  eq(sent.filter(e => e.type === 'decide').map(e => [e.playerId, e.choice]), [['m', 'banish']], 'a pouch already chosen is changed');
});

test('a name the recogniser got wrong is put right, and an ordinary word is left alone', () => {
  const fix = (t) => world().ctx.AIDirector.hearNames(t, ['Hamish', 'Fergus', 'Morag', 'Isla', 'Ana', 'Bo']);
  eq(fix('Camus, what do you think?'), 'Hamish, what do you think?');
  eq(fix("I think Camus is lying, and it was Vargas's idea"), "I think Hamish is lying, and it was Fergus's idea");
  for (const t of ['This is a disaster', 'Games is all it is', 'Come here', 'The castle in Scotland', 'David said so', 'I saw Hamish']) eq(fix(t), t);
  const W = world();
  W.say('p1', 'Morgan, what do you reckon?');
  W.step(2);
  eq(W.asked[0].id, 'm', 'so the right AI answers');
  ok(/Morag, what do you reckon/.test(W.asked[0].text), 'and it reads its own name');
});

test('the Traitors\' chat ignores Faithfuls and the AIs\' own echoes', () => {
  const W = world({ phase: 'tasks' });
  const basePrivate = W.ctx.Session.privateView.bind(W.ctx.Session);
  W.ctx.Session.privateView = (id) => Object.assign({}, basePrivate(id),
    id === 'p1' || id === 'm' ? { role: 'traitor', partners: [id === 'p1' ? 'm' : 'p1'] } : { role: 'faithful', partners: [] });
  let chat = null;
  W.ctx.TraitorChat = { on(fn) { chat = fn; return () => {}; }, postFor() { return true; } };
  W.ctx.AIDirector.stop();
  W.ctx.AIDirector.start();
  chat({ id: 'p2', text: 'Morag, poison Fergus' });
  chat({ id: 'm', text: 'Agreed.' });
  W.step(3);
  eq(W.asked.length, 0, 'a Faithful cannot write in it, and an AI does not answer itself');
  eq(W.ctx.AIDirector.order(), null, 'and no order was taken');
});

test('direct answers echoing words from a finished AI question are not dropped as echo', () => {
  const W = world({ seed: 1, phase: 'night' });
  const now = () => W.ctx.Date.now();
  const basePrivate = W.ctx.Session.privateView.bind(W.ctx.Session);
  W.ctx.Session.state.night = { day: 0, startedAt: now() - 4000, endsAt: now() + 30000, choose: true, canRecruit: false };
  W.ctx.Session.privateView = (id) => {
    const v = basePrivate(id);
    if (id === 'p1' || id === 'm') {
      return Object.assign({}, v, {
        role: 'traitor',
        partners: [id === 'p1' ? 'm' : 'p1'],
        night: { choose: true, canRecruit: false, picks: {}, locked: false, offer: null, endsAt: now() + 25000 },
      });
    }
    return Object.assign({}, v, { role: 'faithful', partners: [], night: null });
  };
  W.step(2);
  eq(W.asked.length, 1);
  W.reply('m', 'Who should carry the poison tomorrow?');
  W.step(3);
  W.say('p1', 'You carry the poison');
  W.step(1.5);
  eq(W.asked.length, 2, 'short answer sharing question words after turn ends is not swallowed as echo');
  eq(W.ctx.AIDirector.turretOrder().kind, 'carrier');
  eq(W.ctx.AIDirector.turretOrder().targetId, 'm');
});

test('verbal turret orders (you carry, I carry, recruit, no offer) execute turretPick cleanly', () => {
  const W = world({ seed: 1 });
  const now = () => W.ctx.Date.now();
  const sent = [];
  const basePrivate = W.ctx.Session.privateView.bind(W.ctx.Session);
  const picks = {};
  W.ctx.Net.send = (m) => { sent.push(m); if (m.type === 'turretPick') picks[m.playerId] = { kind: m.kind, targetId: m.targetId }; };
  W.phase = 'night';
  W.ctx.Session.state.night = { day: 0, startedAt: now() - 4000, endsAt: now() + 25000, choose: true, canRecruit: true };
  W.ctx.Session.privateView = (id) => {
    const v = basePrivate(id);
    if (id === 'p1' || id === 'm') {
      return Object.assign({}, v, {
        role: 'traitor',
        partners: [id === 'p1' ? 'm' : 'p1'],
        night: { choose: true, canRecruit: true, picks, locked: false, offer: null, endsAt: now() + 25000 },
      });
    }
    return Object.assign({}, v, { role: 'faithful', partners: [], night: null });
  };
  // Negated poison line does not trigger a false order
  W.say('p1', "Don't poison Fergus tonight");
  eq(W.ctx.AIDirector.order(), null, 'negated target line is ignored');

  // Verbal command: "You carry the poison"
  W.say('p1', 'You carry the poison');
  W.step(1.5);
  const cue = W.asked.slice(-1)[0].text;
  ok(/call turret_choice right now/i.test(cue) && /YOU \(Morag\)/.test(cue), 'instructs AI to lock turret_choice immediately');
  W.reply('m', 'Fine, I will take the poison.');
  // Even without tool invocation from LLM and with >10s left on turret clock, fallback executes ordered pick
  W.step(12);
  const pick = sent.find(m => m.type === 'turretPick' && m.playerId === 'm');
  ok(pick && pick.kind === 'carrier' && pick.targetId === 'm', 'dispatches carrier pick matching verbal order');

  // Changing to recruit and no offer
  W.say('p1', 'Offer Isla a seat');
  eq(W.ctx.AIDirector.turretOrder().kind, 'recruit');
  eq(W.ctx.AIDirector.turretOrder().targetId, 'i');
  W.say('p1', 'Actually no offer tonight');
  eq(W.ctx.AIDirector.turretOrder().kind, 'none');
  eq(W.ctx.AIDirector.turretOrder().targetId, null);
  W.say('p1', "I'll carry it tomorrow");
  eq(W.ctx.AIDirector.turretOrder().kind, 'carrier');
  eq(W.ctx.AIDirector.turretOrder().targetId, 'p1');
});

section('ai — listening to the end, and the dead stay dead (2026-11-24)');

test('a person who pauses mid-sentence is not answered until they finish', () => {
  const W = world();
  W.emit('hearing', { id: 'p1' });
  W.emit('heard', { id: 'p1', text: 'I think the person who did it was', final: false });
  W.step(1.4);
  eq(W.asked.length, 0, 'a breath in the middle is not the end');
  W.emit('heard', { id: 'p1', text: 'probably the gardener, because he was in the kitchen.', final: true });
  W.step(1);
  eq(W.asked.length, 1, 'answered once the sentence is done');
  ok(/was probably the gardener, because he was in the kitchen/.test(W.asked[0].text), 'to the whole of it');
});

test('a reply still being written when the person carries on is dropped and asked again', () => {
  const W = world();
  W.say('p1', 'Morag, what do you think?');
  W.step(0.8);
  eq(W.asked.length, 1);
  W.say('p1', 'About the letter, I mean.');
  ok(!W.speaking.has('m'), 'the half-answer never starts');
  W.step(1.5);
  eq(W.asked.length, 2, 'Morag answers again');
  ok(/what do you think\?.*About the letter/.test(W.asked[1].text), 'to all of it');
});

test('turn gaps: unfinished words wait longest, a named question least', () => {
  const W = world();
  const g = W.ctx.AIDirector.turnGap;
  ok(g({ text: 'and then um', final: true, named: [] }) >= 1.5, 'a trailing "um"');
  ok(g({ text: 'it was Bo and', final: true, named: [] }) >= 1.5, 'a trailing "and"');
  ok(g({ text: 'Morag, what do you think?', final: true, named: ['m'] }) <= 0.6, 'a named question');
  ok(g({ text: 'Yeah, go on then.', final: true, named: [] }) < 1, '"go on then." is finished');
  ok(g({ text: 'I reckon it was', final: false, named: [] }) > g({ text: 'I reckon it was Bo.', final: true, named: [] }));
});

test('a line spoken to the dead is dropped without replacing the shared director', () => {
  const W = world();
  const spawned = [];
  W.ctx.AI.spawn = (spec) => spawned.push(spec.id);
  W.ctx.AI.close = () => {};
  kill(W, 'm', 'murdered');
  const T = W.ctx.AIDirector.talksToGone;
  ok(T('Morag, where were you last night?'), 'speaking to her');
  ok(T('I think we should vote for Morag.'), 'voting for her');
  ok(T('What about you, Morag?'), 'asking her');
  ok(!T('Poor Morag was poisoned, it has to be Bo.'), 'talking about her is fine');
  ok(!T('Fergus, what do you reckon?'), 'somebody still here');
  W.say('p1', 'Fergus, thoughts?');
  W.step(2);
  W.emit('text', { id: 'f', text: 'Morag, did you see anything?' });
  const p = latest(W, 'i');
  ok(!/did you see anything/.test(p), 'never reaches anybody');
  eq(spawned, [], 'no fresh agent required');
});

test('when somebody goes, the game refreshes the briefs without reconnecting', () => {
  const W = world();
  const spawned = [];
  W.ctx.AI.spawn = (spec) => spawned.push(spec.id);
  W.ctx.AI.close = () => {};
  W.step(1);
  kill(W, 's', 'faithful');
  W.net({ type: 'reveal' });
  W.step(1);
  eq(spawned, []);
  W.say('p1', 'Isla, who is next?');
  W.step(2);
  ok(/GONE.*Struan/.test(W.asked.at(-1).text));
});

test('a sentence already being spoken runs on through a change of scene', () => {
  const W = world();
  W.say('p1', 'Morag, what do you think?');
  W.step(0.8);
  W.emit('speaking', { id: 'm' });
  W.phase = 'table';
  W.net({ type: 'phase' });
  ok(W.speaking.has('m'), 'not chopped off by the cut');
  W.say('p1', 'Wait, wait, hang on a moment there Morag.');
  W.step(2);
  ok(W.speaking.has('m'), 'and not talked off it either');
});

section('ai — voting fairly (humans and AIs alike)');

test('fallback voting ignores unrevealed slates and casual mentions, so AIs can vote for the human', () => {
  const W = world({ phase: 'table', n: 5, random: [0.01] }); // Ana (p1), Bo (p2), Morag (m), Fergus (f), Isla (i)
  // Lots of casual questions/greetings naming AIs, and Ana already wrote Morag on her secret slate
  W.say('p1', 'Morag, who do you think is the traitor?');
  W.step(1.5); W.reply('m', 'Fergus, who are you voting for?');
  W.step(1.5); W.reply('f', 'Isla, did you see who poisoned anyone?');
  W.step(1.5); W.reply('i', 'Not sure yet, Morag.');
  const sent = [];
  W.ctx.Net.send = (m) => sent.push(m);
  const s = W.ctx.Session.state;
  // Ana has already cast her secret slate for Morag; nobody has accused Morag or Fergus
  s.finale = { stage: 'name', names: { p1: 'm' }, votes: {}, round: 0, nameRound: 0 };
  // Random = 0.01 picks index 0 of the unranked equal pool (p1 = Ana) for every bot whose partner isn't Ana
  W.step(25);
  const votes = sent.filter(m => m.type === 'name');
  ok(votes.length >= 3, 'all living bots voted: ' + votes.length);
  ok(votes.some(v => v.targetId === 'p1'), 'AIs vote for the human instead of copying Ana’s secret slate onto Morag');
  ok(!votes.every(v => v.targetId === 'm'), 'bots do not pile onto Morag from questions and secret slates');
});

test('second-person accusations against a human count toward the vote, while opinion questions do not accuse the addressee', () => {
  const W = world({ phase: 'table', n: 5, random: [0.5] });
  const s = W.ctx.Session.state;
  s.floor = { all: true, done: false, ready: [] };
  // Ana asks Fergus a question (must NOT count as accusing Fergus)
  W.say('p1', 'Fergus, who are you voting for?');
  W.step(1.5);
  eq(W.asked[0].id, 'f');
  // Fergus replies in second person, accusing Ana without repeating her name
  W.reply('f', "I don't trust you at all — your story doesn't add up and I'm voting for you.");
  // Isla also accuses Ana by name
  W.say('p1', 'Isla, what do you reckon?');
  W.step(1.5);
  W.reply('i', 'Honestly, Ana is lying and hiding something.');
  const sent = [];
  W.ctx.Net.send = (m) => sent.push(m);
  s.floor.done = true;
  s.finale = { stage: 'name', names: {}, votes: {}, round: 0, nameRound: 0 };
  W.step(25);
  const byBot = new Map(sent.filter(m => m.type === 'name').map(m => [m.playerId, m.targetId]));
  // Any bot that isn't Ana's Traitor partner should vote for Ana (p1), not Fergus
  const nonPartners = ['m', 'f', 'i'].filter(id => (W.ctx.Session.privateView(id).partners || []).indexOf('p1') < 0);
  ok(nonPartners.length >= 2, 'at least two bots are not partnered with Ana');
  ok(nonPartners.every(id => byBot.get(id) === 'p1'), 'AIs vote for Ana when suspicion points at her: ' + JSON.stringify([...byBot]));
});

test('silent ballots ask every bot concurrently (muted) and wait for Claudia before starting the deadline', () => {
  const W = world({ phase: 'table' });
  const sent = [];
  W.ctx.Net.send = (m) => sent.push(m);
  const s = W.ctx.Session.state;
  W.ctx.Voice.speaking = true;
  s.finale = { stage: 'name', names: {}, votes: {}, round: 0, nameRound: 0 };
  // Claudia speaks for 18 seconds (longer than VOTE_DEADLINE = 16s)
  W.step(18);
  eq(W.asked.filter(a => /Time to vote/.test(a.text)).length, 0, 'nobody is asked while Claudia speaks');
  eq(sent.filter(m => m.type === 'name').length, 0, 'deadline does not fire into fallback while Claudia is still talking');
  W.ctx.Voice.speaking = false;
  // After Claudia finishes + AFTER_CLAUDIA_MS (3.5s) + staggered slots (4 * 0.7s), all 4 bots are asked concurrently without needing done events
  W.step(8);
  const ballotAsks = W.asked.filter(a => /Time to vote/.test(a.text));
  eq(ballotAsks.length, 4, 'all four bots are asked concurrently without blocking behind speaking');
  ok(ballotAsks.every(a => a.muted), 'ballot asks are muted so slates are never spoken aloud');
  // Stray post-vote text during a silent ballot is dropped, not leaked to captions
  W.emit('text', { id: 'm', text: 'I am writing down Ana.' });
  eq(sent.filter(m => m.type === 'cue' && m.id === 'm').length, 0, 'silent ballot text never leaks to captions');
  // Calling vote_banish with the human’s name works
  W.emit('tool', { id: 'm', calls: [{ callId: 'c1', name: 'vote_banish', arguments: '{"name":"Ana"}' }] });
  const vote = sent.find(m => m.type === 'name' && m.playerId === 'm');
  ok(vote && vote.targetId === 'p1', 'vote_banish casts the slate for the human');
});

section('ai — grudges, their word, and why they voted');

test('a slate with your name on it goes in the record, and in the read', () => {
  const W = world();
  const st = W.ctx.Session.state;
  W.net({ type: 'nameReveal', playerId: 'p1', targetId: 'i' });
  st.phase = 'table';
  W.say('p2', 'Morag, you seem fine to me, I trust you.');
  W.step(25);
  const p = W.prompts.filter(x => x.id === 'i').slice(-1)[0].text;
  ok(/Day 1: votes: Ana→Isla; Ana wrote YOUR name/.test(p), 'the record says whose slate had your name');
  ok(/Ana [+][\d.]+ \([^)]*wrote YOUR name on day 1/.test(p), 'and the read holds it against them');
  ok(/YOUR WORD/.test(p), 'every voice is told whom it has stood up for');
});

test('Claudia asks an AI why, and it answers about the name on its slate', () => {
  const W = world();
  const st = W.ctx.Session.state;
  st.phase = 'table';
  st.finale = Object.assign(st.finale || {}, { kind: 'table', stage: 'names', nameQueue: ['m', 'f'], names: { m: 'p2', f: 'p1' } });
  st.floor = { playerId: 'm', endsAt: Date.now() + 8000, seconds: 8, done: false };
  W.step(3);
  const q = W.asked.filter(a => a.id === 'm').map(a => a.text).join('\n');
  ok(/Claudia has just read out your slate: you wrote Bo/.test(q), 'the cue names the slate: ' + q.slice(0, 160));
  ok(!/Make your case in two sentences/.test(q), 'not the fire speech');
});

test('an ally who writes your name is called out at the next table', () => {
  const W = world();
  W.say('p1', 'Isla, want to work together?');
  W.step(2);
  W.reply('i', 'Go on then.');
  W.net({ type: 'nameReveal', playerId: 'p1', targetId: 'i' });
  const st = W.ctx.Session.state;
  st.day = 1; st.phase = 'table';
  st.floor = { playerId: 'i', endsAt: Date.now() + 8000, seconds: 8, done: false };
  W.step(3);
  const q = W.asked.filter(a => a.id === 'i').map(a => a.text).join('\n');
  ok(/Ana was your ally — and wrote YOUR name/.test(q), 'the betrayed AI is told to call it out');
});

test('whoever stood up for a Traitor is made to answer for it', () => {
  const W = world();
  const st = W.ctx.Session.state;
  W.say('p1', 'Fergus, what do you make of Bo?');
  W.step(2);
  W.reply('f', 'I trust Bo completely. Bo is innocent.');
  W.net({ type: 'reveal', playerId: 'p2', name: 'Bo', role: 'traitor', table: true });
  st.banished.push({ id: 'p2', name: 'Bo', day: 0, role: 'traitor' });
  st.players.find(p => p.id === 'p2').alive = false;
  st.day = 1; st.phase = 'table';
  st.floor = { playerId: 'f', endsAt: Date.now() + 8000, seconds: 8, done: false };
  W.step(3);
  const q = W.asked.filter(a => a.id === 'f').map(a => a.text).join('\n');
  ok(/You stood up for Bo — and Bo was a TRAITOR/.test(q), 'Fergus owns it: ' + q.slice(-200));
});

test('an AI Traitor told to go after somebody argues for a more dangerous name — once', () => {
  const W = world({ phase: 'tasks' });
  const st = W.ctx.Session.state;
  const basePrivate = W.ctx.Session.privateView.bind(W.ctx.Session);
  W.ctx.Session.privateView = (id) => Object.assign({}, basePrivate(id),
    id === 'p1' || id === 'm' ? { role: 'traitor', partners: [id === 'p1' ? 'm' : 'p1'] } : { role: 'faithful', partners: [] });
  let chat = null;
  W.ctx.TraitorChat = { on(fn) { chat = fn; return () => {}; }, postFor() { return true; } };
  W.ctx.AIDirector.stop();
  W.ctx.AIDirector.start();
  // Isla voted out Struan, who was a Traitor: she is the one getting it right
  W.net({ type: 'nameReveal', playerId: 'i', targetId: 's' });
  st.banished.push({ id: 's', name: 'Struan', day: 0, role: 'traitor' });
  st.players.find(p => p.id === 's').alive = false;
  st.day = 1;
  chat({ id: 'p1', text: 'Morag, poison Fergus today' });
  W.step(3);
  const first = W.asked.filter(a => a.id === 'm').slice(-1)[0];
  ok(first && /you think Isla is far more dangerous/.test(first.text), 'pushes back with Isla: ' + (first && first.text.slice(0, 300)));
  W.reply('m', 'Isla is the danger.');
  W.step(2);
  chat({ id: 'p1', text: 'No, poison Fergus. Do it.' });
  W.step(3);
  const second = W.asked.filter(a => a.id === 'm').slice(-1)[0];
  ok(second !== first && /Agree clearly/.test(second.text), 'said again, it goes along');
});

test('an AI Traitor who voted out its partner explains itself in the chat next day', () => {
  const W = world({ phase: 'table', n: 6 });
  const st = W.ctx.Session.state;
  const basePrivate = W.ctx.Session.privateView.bind(W.ctx.Session);
  const traitors = ['p1', 'm', 'f'];
  W.ctx.Session.privateView = (id) => Object.assign({}, basePrivate(id),
    traitors.indexOf(id) >= 0 ? { role: 'traitor', partners: traitors.filter(x => x !== id) } : { role: 'faithful', partners: [] });
  W.ctx.TraitorChat = { on() { return () => {}; }, postFor() { return true; } };
  W.ctx.AIDirector.stop();
  W.ctx.AIDirector.start();
  W.net({ type: 'nameReveal', playerId: 'm', targetId: 'f' });
  st.players.find(p => p.id === 'f').alive = false;
  st.day = 1; st.phase = 'tasks';
  W.step(25);
  const q = W.asked.filter(a => a.id === 'm').map(a => a.text).join('\n');
  ok(/You wrote Fergus's name at the round table — a fellow Traitor/.test(q), 'Morag explains: ' + q.slice(0, 200));
});

test('walk in on two AIs talking quietly, and they stop — once, and only on your screen', () => {
  const W = world({ n: 4 });
  W.phase = 'tasks';
  const sent = [];
  W.ctx.Net.send = (m) => sent.push(m);
  W.ctx.CastleBots = { running: true, company: () => null, canApproach: () => false };
  const N = W.ctx.CastleNet;
  N.start('d0');
  N.publish('p1', 0, -22, 0);        // Ana in the turret
  N.publish('p2', 16, 13.5, 0);      // Bo in the corridor
  N.publish('m', -16, 7, 0); N.publish('f', -15, 7.5, 0);   // two AIs, heads together in the great hall
  W.step(40);
  eq(sent.filter(m => m.type === 'cue' && m.set === 'huddleHush').length, 0, 'nobody walked in yet');
  N.publish('p1', -14, 6, 0);        // Ana walks into the hall
  W.step(2);
  const hush = sent.filter(m => m.type === 'cue' && m.set === 'huddleHush');
  eq(hush.length, 1, 'they stop');
  eq([hush[0].vars.a, hush[0].vars.c].sort(), ['f', 'm'], 'the two of them');
  eq(hush[0].vars.to, 'p1', 'and it is Ana who saw it');
  W.step(5);
  eq(sent.filter(m => m.type === 'cue' && m.set === 'huddleHush').length, 1, 'once');
});

section('ai — one voice at a time');

function watchHush(W) {
  const hushed = [];
  const AI = W.ctx.AI, was = AI.hush;
  AI.hush = (id, on) => { hushed.push(id); was(id, on); };
  return hushed;
}

test('an AI voice that starts without holding the turn is cut off at once', () => {
  const W = world({ random: [0.9] });
  const hushed = watchHush(W);
  W.say('p1', 'This castle is huge');
  W.step(1.5);
  eq(W.asked.length, 1);
  const holder = W.asked[0].id;
  W.emit('speaking', { id: holder });
  const stray = ['m', 'f', 'i', 's'].find(id => id !== holder);
  W.emit('speaking', { id: stray });          // the tail of an abandoned line
  ok(hushed.includes(stray), 'the stray voice is hushed');
  ok(!hushed.includes(holder), 'the one with the turn talks on');
});

test('a turn that runs out of time is hushed as it is freed, never left talking', () => {
  const W = world({ random: [0.9] });
  const hushed = watchHush(W);
  W.say('p1', 'This castle is huge');
  W.step(1.5);
  const holder = W.asked[0].id;
  W.step(30);                                 // never voiced, never done
  ok(hushed.includes(holder), 'the slot is not freed with the voice still running');
});

test('a recognized question gets one retry for an empty or stalled reply', () => {
  for (const empty of [true, false]) {
    const W = world({ random: [0.9] });
    W.say('p1', 'Morag, why were you in the library?');
    W.step(2);
    if (empty) {
      W.emit('speaking', { id: 'm' });
      W.emit('done', { id: 'm', audio: false });
    }
    W.step(empty ? 2 : 9);
    eq(W.asked.map(a => a.id), ['m', 'm']);
    ok(W.asked[1].text.includes('why were you in the library?'));
    W.emit('done', { id: 'm', audio: false });
    W.step(3);
    eq(W.asked.length, 2, 'no infinite retries');
  }
});

test('a player can immediately interrupt an optional second voice', () => {
  const W = world({ random: [0.05] });
  W.say('p1', 'Morag, who was there?');
  W.step(2);
  W.reply('m', 'Fergus, do you remember?');
  W.step(2);
  W.emit('speaking', { id: 'f' });
  W.say('p1', 'Isla, did you see them?');
  ok(!W.speaking.has('f'));
  W.step(2);
  eq(W.asked.at(-1).id, 'i');
});

test('a slow reply already being heard is timed from its first word, not chopped', () => {
  const W = world({ random: [0.9] });
  const hushed = watchHush(W);
  W.say('p1', 'This castle is huge');
  W.step(1.5);
  const holder = W.asked[0].id;
  W.step(20);                                 // a long think
  W.emit('speaking', { id: holder });
  W.step(10);                                 // 30 s since asked, 10 s of audio
  ok(!hushed.includes(holder), 'still talking');
});

section('ai — answering "Why?"');

test('a silent ballot is closed once its vote is in, so it is not cut off at the slates', () => {
  const W = world({ phase: 'table' });
  const hushed = watchHush(W);
  W.ctx.Net.send = () => {};
  const s = W.ctx.Session.state;
  s.finale = { kind: 'table', stage: 'name', names: {}, votes: {}, round: 0, nameRound: 0 };
  W.step(8);
  ok(W.speaking.has('m'), 'Morag is asked for her ballot');
  W.emit('tool', { id: 'm', calls: [{ callId: 'c1', name: 'vote_banish', arguments: '{"name":"Ana"}' }] });
  ok(hushed.includes('m'), 'the muted turn is closed as the vote lands');
  ok(!W.speaking.has('m'), 'and no longer counts as talking');
  // another never called the tool: it is closed when the slates begin
  s.finale.stage = 'names'; s.finale.nameQueue = ['m', 'f']; s.finale.names = { m: 'p1', f: 'p2' };
  const open = ['f', 'i', 's'].filter(id => W.speaking.has(id));
  W.step(1);
  ok(open.every(id => hushed.includes(id) && !W.speaking.has(id)), 'leftover ballot turns are closed: ' + open);
  // Claudia asks Morag why, and the question goes to a clear voice
  hushed.length = 0;
  s.floor = { playerId: 'm', endsAt: Date.now() + 14000, seconds: 14, done: false };
  W.step(2);
  ok(W.asked.some(a => a.id === 'm' && /She asks you, in front of everybody, why/.test(a.text)), 'asked why');
  W.emit('speaking', { id: 'm' });
  ok(!hushed.includes('m'), 'and her answer is heard');
});

test('a "Why?" the voice refused is asked again, and the floor is not handed back', () => {
  const W = world({ phase: 'table' });
  const sent = [];
  W.ctx.Net.send = (m) => sent.push(m);
  const s = W.ctx.Session.state;
  s.finale = { kind: 'table', stage: 'names', nameQueue: ['m'], names: { m: 'p2' }, votes: {}, round: 0, nameRound: 0 };
  s.floor = { playerId: 'm', endsAt: Date.now() + 14000, seconds: 14, done: false };
  W.step(2);
  eq(W.asked.filter(a => a.id === 'm').length, 1);
  W.speaking.delete('m');
  W.emit('refused', { id: 'm', final: true });
  W.step(2);
  eq(sent.filter(m => m.type === 'yieldFloor').length, 0, 'her ten seconds are still hers');
  eq(W.asked.filter(a => a.id === 'm' && /why/.test(a.text)).length, 2, 'asked again');
});

section('ai — the chat stays typed, and they listen');

function traitorPair(W) {
  const basePrivate = W.ctx.Session.privateView.bind(W.ctx.Session);
  W.ctx.Session.privateView = (id) => Object.assign({}, basePrivate(id),
    id === 'p1' || id === 'm' ? { role: 'traitor', partners: [id === 'p1' ? 'm' : 'p1'] } : { role: 'faithful', partners: [] });
  let chat = null;
  W.ctx.TraitorChat = { on(fn) { chat = fn; return () => {}; }, postFor() { return true; } };
  W.ctx.AIDirector.stop();
  W.ctx.AIDirector.start();
  return (m) => chat(m);
}

test('what was typed in the Traitors\' chat is marked as typed, and a Traitor\'s spoken turns say they are out loud', () => {
  const W = world({ phase: 'tasks' });
  const chat = traitorPair(W);
  chat({ id: 'p1', text: 'Morag, slip the poison to Fergus today' });
  W.step(1.5);
  const written = W.asked[W.asked.length - 1];
  ok(written.muted && !/SPOKEN OUT LOUD/.test(written.text), 'the chat turn is a typed one');
  W.reply('m', 'Done, Fergus gets it before the bell.');
  W.step(3);
  W.phase = 'table';
  W.ctx.Session.state.floor = { all: true, done: false, ready: [], endsAt: Date.now() + 90000 };
  W.say('p2', 'Morag, what do you make of today?');
  W.step(2);
  const spoken = W.asked[W.asked.length - 1];
  eq(spoken.id, 'm');
  ok(/SPOKEN OUT LOUD/.test(spoken.text) && /Traitors' chat may be said aloud/.test(spoken.text), 'told it is out loud, and the chat stays secret');
  const mine = spoken.brief;
  ok(/Ana, TYPED.*Morag, slip the poison/.test(written.brief), 'her message reaches the private turn');
  ok(!/slip the poison|Fergus gets it|TYPED/.test(mine), 'neither side enters the spoken brief');
  const faithful = W.prompts.filter(x => x.id === 'f').pop().text;
  ok(!/slip the poison/.test(faithful), 'a Faithful never sees it');
});

test('a line an AI has not started saying gives way to a question put to it', () => {
  const W = world({ phase: 'table' });
  W.ctx.Session.state.floor = { all: true, done: false, ready: [], endsAt: Date.now() + 90000 };
  W.step(10);
  ok(W.asked.length >= 1, 'an AI starts writing its own remark');
  const first = W.asked[W.asked.length - 1];
  W.say('p1', 'Fergus, where were you last night?');
  ok(!W.speaking.has(first.id) || first.id === 'f' && W.asked.length > 1, 'the unheard remark is dropped');
  W.step(2);
  const answer = W.asked[W.asked.length - 1];
  eq(answer.id, 'f', 'Fergus answers');
  ok(/where were you last night\?/.test(answer.text), 'the question itself');
  ok(/Answer their latest question first/.test(answer.text), 'and is told to answer it rather than change the subject');
  ok(!/YOUR PLAN RIGHT NOW|Prime suspect/.test(answer.brief + answer.text), 'no competing agenda');
});

test('a remark about somebody else is answered; only one said to them is left to them', () => {
  const W = world();
  W.say('p1', 'I think Bo did it, honestly');
  W.step(2);
  eq(W.asked.length, 1, 'naming Bo is not talking to Bo');
  const V = world();
  V.say('p1', 'What do you reckon, Bo?');
  V.step(3);
  eq(V.asked.length, 0, 'asking Bo is');
});

test('at the fire, a question put to an AI on your floor is answered once, and its own speech answers you', () => {
  const W = world({ phase: 'finale' });
  const s = W.ctx.Session.state;
  s.finale = { kind: 'finale', stage: 'speeches', names: {}, votes: {}, round: 0, nameRound: 0 };
  s.floor = { all: false, queue: ['m'], playerId: 'p1', endsAt: Date.now() + 30000, seconds: 30, done: false };
  W.step(1);
  W.say('p1', 'Morag, why did you vote for Bo yesterday?');
  W.step(2);
  eq(W.asked.length, 1, 'answered on her floor');
  eq(W.asked[0].id, 'm');
  ok(/why did you vote for Bo yesterday\?/.test(W.asked[0].text) && /still their turn/.test(W.asked[0].text), 'briefly, and it is still hers');
  W.reply('m', 'Because he dodged every question.');
  W.step(2);
  W.say('p1', 'Morag, are you sure?');
  W.step(3);
  eq(W.asked.length, 1, 'once a floor, not a back-and-forth');
  s.floor = { all: false, queue: [], playerId: 'm', endsAt: Date.now() + 30000, seconds: 30, done: false };
  W.step(2);
  const speech = W.asked[W.asked.length - 1];
  eq(speech.id, 'm');
  ok(/Said at this fire so far/.test(speech.text) && /Ana: "Morag, are you sure\?"/.test(speech.text), 'its speech hears what was said');
  ok(/Ana spoke to you or about you: answer them first/.test(speech.text), 'and answers her first');
});

test('a Traitor that starts to give itself away out loud is cut off, but a defence is not', () => {
  const W = world({ phase: 'table' });
  const chat = traitorPair(W);
  const cues = [];
  W.ctx.Net.send = (e) => { if (e && e.type === 'cue') cues.push(e); };
  W.ctx.Session.state.floor = { all: true, done: false, ready: [], endsAt: Date.now() + 90000 };
  W.say('p2', 'Morag, what do you think?');
  W.step(2);
  eq(W.asked[W.asked.length - 1].id, 'm');
  W.emit('text', { id: 'm', text: 'Fergus was near the kitchen when I slipped the poison.' });
  ok(!W.speaking.has('m'), 'cut off as the words arrive');
  eq(cues.filter(c => c.id === 'm').length, 0, 'never captioned');
  ok(!W.prompts.some(x => /when I slipped the poison/.test(x.text)), 'nor written into anybody\'s transcript');
  W.emit('text', { id: 'm', text: "So I'm the Traitor now, am I? Bo, who handed him the poison?" });
  eq(cues.filter(c => c.id === 'm').length, 1, 'a defence is not a confession');
});

test('another microphone cannot erase a direct question, including before the first audio', () => {
  for (const delay of [0.1, 0.7]) {
    const W = world({ random: [0.9] });
    W.say('p1', 'Fergus, why did you accuse Morag?');
    W.step(delay);
    W.say('p2', 'I remember that too.');
    W.step(2);
    const turn = W.asked[W.asked.length-1];
    eq(turn.id, 'f');
    ok(/why did you accuse Morag/.test(turn.text), 'the actual question reaches the addressee');
  }
});

test('a dropped bot retries an unanswered question once and restores its voice', () => {
  const W = world();
  let spawns = 0;
  W.say('p1', 'Morag, was it the library?');
  W.step(1);
  W.ctx.AI.agent = () => null;
  W.ctx.AI.close = () => {};
  W.ctx.AI.spawn = () => { spawns++; };
  W.emit('closed', { id: 'm' });
  W.step(1);
  eq(spawns, 1);
  eq(W.asked.map(a => a.id), ['m', 'm']);
  W.emit('closed', { id: 'm' });
  W.step(1);
  eq(W.asked.length, 2, 'no infinite retry loop');
});

test('a group question still gets an answer after another human has spoken', () => {
  const W = world();
  W.say('p1', 'I remember that room.');
  W.step(0.2);
  W.say('p2', 'Has anyone seen the library?');
  W.step(2);
  eq(W.asked.length, 1);
  ok(/Has anyone seen the library/.test(W.asked[0].text));
});

test('an immediate contradiction is not a replay of the last AI line', () => {
  const W = world({ random: [0.9] });
  W.say('p1', 'Morag, where were you?');
  W.step(1);
  W.reply('m', 'I was in the kitchen.');
  W.say('p1', 'I was not in the kitchen.');
  W.step(2);
  eq(W.asked.length, 2);
  ok(/was not in the kitchen/.test(W.asked[1].text));
});

test('a queued question cannot cross a doorway when the listener changes', () => {
  const W = world({ phase: 'tasks' });
  const N = W.ctx.CastleNet;
  N.start('d0');
  N.publish('p1', 0, 10, 0);
  N.publish('m', 1, 10, 0);
  for (const id of ['p2', 'f', 'i', 's']) N.publish(id, 0, -22, 0);
  W.say('p1', 'Morag, can we talk about the letter?');
  W.step(0.1);
  N.publish('m', 0, -22, 0);
  N.publish('f', 1, 10, 0);
  W.step(2);
  eq(W.asked.length, 0, 'no response from the departing listener or the new arrival');
  W.say('p1', 'Fergus, where were you?');
  W.step(1);
  eq(W.asked.map(a => a.id), ['f']);
  ok(!W.asked[0].text.includes('letter'), 'unrelated earlier question stays private');
});

section('ai — the judge: who answers when nobody was named');

/* The stub answers at once, as the bridge's judge would a moment later. */
function judged(answer) {
  const calls = [];
  const decide = (q) => { calls.push(q); return { then(fn) { fn(typeof answer === 'function' ? answer(q) : answer); } }; };
  return { calls, decide };
}

test('the judge picks who answers a question put to the room', () => {
  const J = judged({ id: 's' });
  const W = world({ decide: J.decide, random: [0.99] });
  W.say('p1', 'So who was up in the kitchen last night?');
  W.step(2.5);
  eq(J.calls.length, 1, 'asked once');
  const q = J.calls[0];
  eq([q.speaker, q.text], ['Ana', 'So who was up in the kitchen last night?']);
  ok(q.candidates.length >= 2 && q.candidates.every(c => c.id && c.name), 'with the AIs who heard it');
  ok(q.room.some(l => /kitchen/.test(l)), 'and what has just been said');
  eq(W.asked.at(-1).id, 's', 'and the one it picked answers');
  ok(W.asked.at(-1).facts && W.asked.at(-1).text.startsWith(W.asked.at(-1).facts), 'the facts are sent apart as well');
});

test('when the judge says nobody, nobody answers', () => {
  const J = judged({ id: null });
  const W = world({ decide: J.decide, random: [0.99] });
  W.say('p1', 'Honestly, I just love this castle.');
  W.step(3);
  eq(J.calls.length, 1);
  eq(W.asked.length, 0, 'the room is left to the people');
});

test('a judge that cannot say falls back to the rules', () => {
  const J = judged(null);
  const W = world({ decide: J.decide, random: [0.99] });
  W.say('p1', 'Who was up in the kitchen last night?');
  W.step(2.5);
  eq(J.calls.length, 1);
  eq(W.asked.length, 1, 'somebody still answers a question');
});

test('the judge is asked the moment a sentence ends, and its answer is used once the pause is over', () => {
  const calls = [];
  let answer = null;
  const decide = (q) => { calls.push(q); return { then(fn) { answer = fn; } }; };
  const W = world({ decide, random: [0.99] });
  W.say('p1', 'So who was up in the kitchen last night?');
  eq(calls.length, 1, 'asked as the sentence ended, not after the pause');
  answer({ id: 'i' });
  eq(W.asked.length, 0, 'nobody talks before the pause is over');
  W.step(1.5);
  eq(W.asked.at(-1).id, 'i', 'then the one it picked answers');
  eq(calls.length, 1, 'and it was asked only once');
});

test('more words while the judge thinks: the sentence is judged again, whole', () => {
  const calls = [], answers = [];
  const decide = (q) => { calls.push(q); return { then(fn) { answers.push(fn); } }; };
  const W = world({ decide, random: [0.99] });
  W.say('p1', 'So who was up');
  W.say('p1', 'in the kitchen last night?');
  eq(calls.length, 2);
  ok(/So who was up in the kitchen/.test(calls[1].text), 'the second ask has the whole sentence: ' + calls[1].text);
  answers[0]({ id: 'm' });        // the stale answer is ignored
  answers[1]({ id: 's' });
  W.step(1.5);
  eq(W.asked.map(a => a.id), ['s']);
});

test('one AI alone with a person: the judge decides whether it answers at all', () => {
  const J = judged({ id: null });
  const W = world({ decide: J.decide, random: [0.99], n: 3 });
  W.say('p1', 'Hmm, lovely morning for it.');
  W.step(3);
  eq(J.calls.length, 1, 'asked, with one AI about');
  ok(/only AI who can hear/.test(J.calls[0].candidates[0].note), 'told it is the only one listening');
  eq(W.asked.length, 0, 'and it said nobody, so nobody does');
  const K = judged({ id: 'm' });
  const V = world({ decide: K.decide, random: [0.99], n: 3 });
  V.say('p1', 'So what do you make of all this?');
  V.step(3);
  eq(V.asked.at(-1).id, 'm', 'or that it answers');
});

test('a person named is answered without asking the judge', () => {
  const J = judged({ id: 's' });
  const W = world({ decide: J.decide, random: [0.99] });
  W.say('p1', 'Morag, where were you last night?');
  W.step(2.5);
  eq(J.calls.length, 0, 'no judgement needed');
  eq(W.asked.at(-1).id, 'm');
});

section('ai — every AI makes its own vote');

test('a round-table ballot asks the AI to decide for itself, with the evidence to weigh', () => {
  const W = world({ phase: 'table' });
  const s = W.ctx.Session.state;
  s.finale = { stage: 'name', names: {}, votes: {}, round: 0, nameRound: 0 };
  W.step(8);
  const cues = W.asked.filter(a => /Time to vote/.test(a.text));
  eq(cues.length, 4, 'every AI is asked');
  ok(cues.every(a => a.muted && /This is your own decision/.test(a.text) && /Call vote_banish right now/.test(a.text)), 'its own call, silently');
  ok(cues.every(a => !/your strongest choice is/.test(a.text)), 'the tally is not handed over as the answer');
  ok(cues.every(a => a.brief && a.brief.length > 200), 'with its whole private briefing behind it');
});

test('at the fire each AI weighs end or banish with the count, the gone, and its own side\'s goal', () => {
  const W = world({ phase: 'finale' });
  const s = W.ctx.Session.state;
  s.finale = { stage: 'decide', names: {}, votes: {}, round: 0, nameRound: 0 };
  W.step(8);
  const cues = W.asked.filter(a => /Fire of Truth/.test(a.text));
  eq(cues.length, 4, 'every AI is asked');
  for (const c of cues) {
    const role = W.ctx.Session.privateView(c.id).role;
    ok(/Call fire_decision right now with end or banish/.test(c.text) && /Traitors caught so far: \d/.test(c.text) && /Still at the fire with you/.test(c.text),
      c.id + ' is told the count and who is left');
    ok(role === 'traitor' ? /Saying end is how you win/.test(c.text) : /end it only if you are confident no Traitor is left/.test(c.text),
      c.id + ' (' + role + ') is told what its side needs');
  }
});

test('the called-out AI answers its accuser once and the whole room remembers', () => {
  const W = world({ phase: 'table' });
  const s = W.ctx.Session.state;
  Object.assign(s.finale, { kind: 'table', stage: 'name' });
  W.ctx.Session.dispatch({ type: 'openFloor', all: true, seconds: 60 });
  const call = { type: 'challenge', playerId: 'p1', targetId: 'm' };
  W.ctx.Session.dispatch(call);
  W.net(call);
  W.step(5);
  const replies = W.asked.filter(a => /Defend yourself/.test(a.text));
  eq(replies.map(a => a.id), ['m']);
  ok(replies[0].text.includes('Answer Ana by name'));
  ok(W.prompts.find(p => p.id === 'f').text.includes('Ana called out Morag'));
  W.reply('m', 'Ana, what evidence do you have?');
  W.step(5);
  eq(W.asked.filter(a => /Defend yourself/.test(a.text)).length, 1);
  ok(s.floor.all && !s.floor.done);
});

test('only public, unambiguous table defences go to the host for reactions', () => {
  const W = world({ phase: 'table' });
  const sent = [];
  W.ctx.Net.send = a => { if (a.type === 'tableStance') sent.push(a); };
  W.ctx.Session.state.floor = { all: true, done: false };
  W.say('p1', 'I trust Fergus.');
  W.say('p2', 'Do you trust Morag?');
  W.phase = 'night';
  W.say('p1', 'I trust Isla.');
  eq(sent, [{ type: 'tableStance', playerId: 'p1', targetId: 'f', kind: 'defend' }]);
});

H.report();

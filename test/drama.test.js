/* ------------------------------------------------------------------
   drama.test.js — the show's grammar: faces one at a time, a long
   silence with the room in it, and a card that waits for the title.
------------------------------------------------------------------ */
const H = require('./harness');
const { atest, eq, ok } = H;

function world() {
  let now = 0, serial = 0;
  const timers = new Map(), played = [], elements = new Map();
  const element = () => {
    const el = { textContent: '', innerHTML: '', className: '', style: {}, offsetWidth: 1,
      classList: { _s: new Set(), toggle(c, v) { v ? this._s.add(c) : this._s.delete(c); }, remove(c) { this._s.delete(c); },
                   add(c) { this._s.add(c); }, contains(c) { return this._s.has(c); } } };
    return el;
  };
  const document = {
    getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); },
    createElement: element, body: { appendChild() {} }, addEventListener() {},
  };
  class FakeDate extends Date { static now() { return now; } }
  const ctx = H.load(['js/core/voice.js', 'js/core/titles.js', 'js/core/scenes.js'], {
    document, Date: FakeDate,
    setTimeout(fn, ms) { const id = ++serial; timers.set(id, { fn, at: now + (ms || 0) }); return id; },
    clearTimeout(id) { timers.delete(id); },
    GameState: { settings: {}, save() {} },
    AudioBus: { define() {}, play(name, o) { played.push({ name, o, at: now }); }, init() { return null; } },
    addEventListener() {},
    Session: { state: { day: 0, phase: 'table', players: [] }, alive: () => [], myPrivate: () => ({}) },
  });
  const step = async (ms) => {
    const end = now + ms;
    while (now < end) {
      now += 10;
      for (const [id, t] of [...timers]) if (t.at <= now) { timers.delete(id); t.fn(); }
      await Promise.resolve();
    }
  };
  return { ctx, played, step, el: (id) => document.getElementById(id), get now() { return now; } };
}

(async () => {
  await atest('faces: one cut a face, held for its time, with a reaction on each', async () => {
    const W = world();
    const shots = [], acts = [];
    const stage = { setShot: (s) => shots.push({ s, at: W.now }), act: (id, a) => acts.push(id + ':' + a) };
    const done = W.ctx.Scenes.Drama.faces(stage, ['a', 'b', 'c'], { each: 0.8, acts: ['gasp', 'nod'] });
    await W.step(2600);
    ok(await done, 'finished');
    eq(shots.map(x => x.s), ['on:a', 'on:b', 'on:c'], 'each face in turn');
    ok(shots[1].at - shots[0].at >= 790 && shots[1].at - shots[0].at <= 830, 'held for its time: ' + (shots[1].at - shots[0].at));
    eq(acts, ['a:gasp', 'b:nod', 'c:gasp'], 'reactions cycle');
  });

  await atest('faces stop the moment the scene is gone', async () => {
    const W = world();
    const shots = [];
    let alive = true;
    const done = W.ctx.Scenes.Drama.faces({ setShot: (s) => shots.push(s) }, ['a', 'b', 'c'], { each: 0.5, alive: () => alive });
    await W.step(600);
    alive = false;
    await W.step(1500);
    eq(await done, false, 'reports it was cut short');
    eq(shots.length, 2, 'no face after the scene went');
  });

  await atest('a long silence has the room in it; a short one is left dry', async () => {
    const W = world();
    W.ctx.Scenes.Drama.still(1.8);
    W.ctx.Scenes.Drama.still(0.4);
    await W.step(2000);
    const held = W.played.filter(p => p.name === 'held-breath');
    eq(held.length, 1, 'only the long one');
    eq(held[0].o.secs, 1.8, 'for as long as the silence');
  });

  await atest('a card asked for under a title waits until the title has gone', async () => {
    const W = world();
    W.ctx.Titles.slam('NIGHT FALLS', { kicker: 'Night 1', hold: 2.4 });
    await W.step(300);                       // the title lands (no score: on its fallback)
    W.ctx.Scenes.Cine.card({ kicker: 'Night', title: 'THE CASTLE SLEEPS' });
    await W.step(100);
    ok(!/\bon\b/.test(W.el('cine-card').className), 'not over the title');
    await W.step(3000);
    ok(/\bon\b/.test(W.el('cine-card').className), 'in, once the title has gone');
    eq(W.el('cine-card-title').textContent, 'THE CASTLE SLEEPS');
    // and a card cleared while waiting never comes in
    W.ctx.Titles.slam('BREAKFAST', {});
    await W.step(300);
    W.ctx.Scenes.Cine.card({ title: 'LATE' });
    W.ctx.Scenes.Cine.card(null);
    await W.step(4000);
    ok(W.el('cine-card-title').textContent !== 'LATE', 'a cleared card stays cleared');
  });

  await atest('what really happened: in the order it happened, by name, and you are "You"', async () => {
    const ctx = H.load(['js/core/history-replay.js'], {});
    const h = {
      traitors: ['Morag', 'Ana'],
      wise: { name: 'Bo', by: 'Morag' },
      poisonings: [{ day: 0, by: 'Morag', target: 'Isla', shield: false }, { day: 1, by: 'Ana', target: null, shield: false }],
      slates: [{ day: 0, kind: 'table', round: 0, votes: [{ voter: 'Bo', target: 'Morag' }, { voter: 'Ana', target: 'Bo' }] }],
      nights: [{ day: 0, alone: false, carrier: 'Ana', offer: null, split: true }],
      thoughts: [{ day: 0, name: 'Fergus', text: 'Suspected Bo.' }],
      closest: [{ traitor: 'Morag', by: 'Bo', day: 0 }],
    };
    const c = ctx.HistoryReplay.cards(h, { you: 'Ana' });
    eq(c[0].title, 'MORAG & YOU', 'the Traitors first, and you are you');
    eq(c.map(x => x.kicker), [
      'The Traitors were', 'On the hill',
      'Day 1 · in the castle', 'Day 1 · the round table', 'Day 1 · what they were really thinking', 'Night 1 · the turret',
      'Day 2 · in the castle', 'Closest to the truth'], 'day by day');
    eq(c[2].lines[0], 'Morag slipped the poison to Isla.');
    eq(c[3].lines, ['Bo → Morag', 'You → Bo'], 'every slate');
    ok(c[5].lines.some(l => /could not agree/.test(l)) && c[5].lines.some(l => /You would carry/.test(l)), 'the turret, split');
    eq(c[6].lines[0], 'You carried the poison, and never used it.');
    eq(c[7].title, 'BO', 'and who got there first');
    const none = ctx.HistoryReplay.cards({ traitors: [], nights: [], poisonings: [], slates: [], thoughts: [], closest: [] });
    eq(none[0].title, 'NOBODY', 'a game with no Traitor says so');
  });

  H.report();
})();

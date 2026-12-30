/* Exercise the authority and the real round-table edit on a virtual clock.
   Only the stage, speech engine and audio device are stand-ins. */
const H = require('./harness');
const { test, atest, eq, ok } = H;
const files = ['js/core/util.js', 'js/core/state.js', 'js/core/chores.js', 'js/core/twists.js',
  'js/core/session.js', 'js/scenes/claudia-lines.js', 'js/scenes/castle-scene.js', 'js/scenes/roundtable.js'];
const noop = () => {};
class Vector3 {
  constructor(x, y, z) { Object.assign(this, { x, y, z }); }
  clone() { return new Vector3(this.x, this.y, this.z); }
  setY(y) { this.y = y; return this; }
  multiplyScalar(k) { this.x *= k; this.y *= k; this.z *= k; return this; }
  distanceTo(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); }
}
function table(n, twist) {
  let now = 1700000000000;
  const counts = [], shots = [], cards = [], cues = [];
  const wait = seconds => { now += seconds * 1000; };
  const build = () => ({ cancel: noop, release(sting, o) { cues.push(sting); return o.breath ?? 0.45; } });
  const band = { build, section: noop, soften: noop, stinger: noop, setTension: noop, setKey: noop };
  const ctx = H.load(files, {
    Date: class extends Date { static now() { return now; } },
    setTimeout: noop, clearTimeout: noop,
    THREE: { Vector3 }, Figure: { setSeated: noop }, AudioBus: { define: noop, play: x => cues.push(x) },
    Voice: { show: noop, clear: noop }, Music: { roundtable: () => band, sceneMusic: () => ({}) },
    Net: { send: a => ctx.Session.dispatch({ ...a, authority: true }), on: () => noop },
    RoomUI: { slateCount: (rows, id, progress) => { if (rows) counts.push({ rows, id, progress }); },
      showBoard: noop, hideBoard: noop, choreBoard: noop, tableCall: noop },
    Scenes: {
      wait, barrier: noop, Cine: { card: x => { if (x) cards.push(x); } },
      Drama: { build, end: noop, hit: noop, hush: (st, m, shot, o) => wait(o.hold),
        still: wait, peak: (b, o) => wait(Math.max(0, o.min - (now - o.since) / 1000)),
        shot: (st, shot) => shots.push(shot), faces: (st, ids, o) => wait(ids.length * o.each) },
      run(beats) {
        for (const b of beats) {
          const text = b.line.text;
          // Same fallback speech clock as voice.js, in seconds.
          wait(1.08 + text.length * 0.068 / 0.94 + (text.split(/(?<=[.!?…])\s+|\s+—\s+/).length - 1) * 0.44 + b.hold);
        }
      },
    },
    TieDraw: { play: () => cues.push('draw'), standoff: noop },
    Screens: {}, document: { getElementById: () => null },
  });
  ctx.GameState.load();
  const S = ctx.Session;
  const players = Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'Name' + i, bot: true }));
  const s = S.startParty({ seed: 9, players, rehearsal: true, parts: ['table'], traitorSeat: 3 });
  if (twist) s.twist = { id: twist, day: s.day };
  const scene = new ctx.RoundtableScene();
  const seats = players.map(({ id }, i) => ({ id, home: new Vector3(Math.cos(i) * 2, 0, Math.sin(i) * 2) }));
  scene.stage = {
    seats, update: noop, camera: { aspect: 1.6 }, setGaze: noop, figureOf: id => ({ position: new Vector3(2, 0, 0), userData: {} }),
    aim: noop, act: noop, setMood: noop, setControls: noop, setCinematic: noop, letLeave: noop, leaveNow: noop,
    walkPath: () => 8, table: { userData: { keyLight: { color: { set: noop } } } },
    land: { setLevel: noop, setDoor: id => cues.push(id) },
  };
  scene.music = band;
  scene._gather = () => wait(2.2 + n * 0.26);
  scene._exposure = noop;
  scene._discussion = noop;
  scene._turnFloor = id => cues.push('floor-' + id);
  scene._strike = role => { cues.push(role); wait(1.2); };
  scene._burn = () => { S.dispatch({ type: 'reveal' }); return s.banished.at(-1).role; };
  scene._close = noop;
  const vote = targets => targets.forEach((target, i) =>
    S.dispatch({ type: 'name', playerId: 'p' + i, targetId: 'p' + target }));
  return { S, s, f: s.finale, scene, ctx, counts, cards, shots, cues, wait, vote, seconds: () => (now - 1700000000000) / 1000 };
}

test('only living opponents on the open table, one challenge each, eight seconds shared', () => {
  const { S, s, f, wait } = table(5);
  const call = (from, to) => S.dispatch({ type: 'challenge', playerId: 'p' + from, targetId: 'p' + to });
  const events = [];
  S.on('challenge', x => events.push(x));
  call(0, 1);
  S.dispatch({ type: 'openFloor', all: true, seconds: 30 });
  const clock = JSON.stringify(s.floor);
  s.players[4].alive = false;
  call(0, 4); call(4, 0); call(0, 0); call(0, 7);
  eq(events, []);
  call(0, 1);
  wait(7.999); call(1, 2);
  eq(events.length, 1);
  wait(0.001); call(0, 2); call(1, 2);
  eq(events, [{ playerId: 'p0', targetId: 'p1' }, { playerId: 'p1', targetId: 'p2' }]);
  eq(JSON.stringify(s.floor), clock);
  wait(23); call(2, 3);
  S.dispatch({ type: 'yieldFloor', close: true, authority: true });
  call(2, 3);
  eq(f.challenges.length, 2);
  S.dispatch({ type: 'openFloor', all: true });
  call(0, 1);
  eq(f.challenges.length, 1);
  s.phase = 'finale'; wait(9); call(1, 2);
  eq(f.challenges.length, 1);
});

test('two brief shots, live microphones and a lighting ramp in the final fifteen seconds', () => {
  const { S, s, wait, scene, shots } = table(5);
  const levels = [];
  scene.stage.land.setLevel = x => levels.push(x);
  scene.stage.setCinematic = (on, shot) => shots.push(on ? shot : 'off');
  scene._debating = true;
  S.dispatch({ type: 'openFloor', all: true, seconds: 20 });
  S.dispatch({ type: 'challenge', playerId: 'p1', targetId: 'p2' });
  scene.update(0); wait(1.2); scene.update(0); wait(2.1); scene.update(0);
  eq(shots, ['on:p1', 'on:p2', 'off']);
  eq(levels, [1, 1, 1]);
  wait(6); scene.update(0); wait(10); scene.update(0);
  ok(levels[4] < levels[3] && levels[3] < 1);
  ok(s.floor.all && !s.floor.playerId && !s.floor.done);
});

test('the edit alternates close leaders and cannot call a tie or a heavy slate safe', () => {
  const { ctx } = table(5);
  const race = ctx.CastleScene.race, rows = new Map([['a', 3], ['b', 2]]);
  eq(race(rows, 2, false).focus, 'a');
  eq(race(rows, 1, true, 'a'), { locked: false, decisive: true, focus: 'b' });
  rows.set('a', 4);
  ok(race(rows, 2, true).decisive);
  ok(race(rows, 1, true).locked);
});

test('public accusers, defenders and revealed voters react differently to each outcome', () => {
  const { scene, f, S } = table(8);
  S.dispatch({ type: 'openFloor', all: true });
  S.dispatch({ type: 'challenge', playerId: 'p6', targetId: 'p2' });
  S.dispatch({ type: 'tableStance', authority: true, playerId: 'p5', targetId: 'p2', kind: 'defend', text: 'discard' });
  eq(f.stances, [{ playerId: 'p5', targetId: 'p2', kind: 'defend' }]);
  f.namesShown = [{ playerId: 'p4', targetId: 'p2' }];
  eq(scene._reactions('p2', 'faithful'), [{ id: 'p6', act: 'handsFace' }, { id: 'p5', act: 'shake' }, { id: 'p4', act: 'headDown' }]);
  eq(scene._reactions('p2', 'traitor').map(x => x.act), ['clap', 'gasp', 'relief']);
  f.sealed = true;
  ok(!scene._reactions('p2', 'veiled').some(x => x.id === 'p4'));
});

(async () => {
  await atest('a sealed tie never discloses slate targets, including on a revote', async () => {
    const { S, f, vote, scene, counts } = table(8, 'sealed');
    const events = [];
    S.on('vote', x => events.push(x.targetId));
    scene._waitFor = predicate => {
      ok(!predicate());
      vote([1, 0, 1, 0, 1, 0, 1, 0]);
      ok(predicate(), 'the first ballot releases the vote panel on a sealed tie');
    };
    await scene._ballot();
    eq(f.nameRound, 1); eq(f.prevNames, null);
    vote([1, 0, 0, 0, 0, 0, 0, 0]);
    eq(f.pending, 'p0');
    await scene._turnSlates();
    ok(events.every(x => x === 'sealed'));
    eq(counts, []);
  });

  await atest('a double tie draws once, with a fresh tally for the second ballot', async () => {
    const { vote, f, scene, counts, cues } = table(8);
    for (let i = 0; i < 2; i++) {
      vote([1, 0, 1, 0, 1, 0, 1, 0]);
      await scene._turnSlates();
    }
    eq(counts.filter(x => x.progress === '0 / 8').length, 2);
    eq(cues.filter(x => x === 'draw').length, 1);
    ok(f.lot && f.stage === 'reveal');
  });

  await atest('a swing vote updates the live board as the changed slate turns', async () => {
    const { vote, scene, counts, f } = table(8);
    vote([1, 0, 1, 0, 1, 0, 1, 0]);
    await scene._turnSlates();
    vote([1, 0, 0, 0, 1, 0, 1, 0]);
    await scene._turnSlates();
    eq(f.namesShown.at(-1), { playerId: 'p2', targetId: 'p0' });
    eq(counts.at(-1).rows, [['p0', 5], ['p1', 3]]);
  });

  await atest('rejoining the count restores only shown slates and the shield weight', async () => {
    const { S, s, vote, scene, counts, f } = table(5, 'heavy');
    s.shield = { id: 'p0', day: s.day };
    vote([1, 0, 0, 1, 0]);
    S.dispatch({ type: 'speakName' });
    await scene._slates('test');
    eq(counts[0].rows, [['p1', 2]]);
    eq(counts.at(-1).rows, [['p1', 3], ['p0', 3]]);
    eq(f.nameRound, 1);
  });

  // Identical simulation against 1b916bd. Seconds, excluding variable
  // discussion and human turns. Columns are close contests and landslides.
  const baseline = { 5: [98.21, 98.21], 8: [124.02, 113.45], 12: [144.46, 133.67] };
  for (const n of [5, 8, 12]) for (const close of [true, false]) {
    await atest(n + ' players, ' + (close ? 'close count' : 'landslide') + ', from entry to empty chair', async () => {
      const W = table(n);
      const { scene, f, counts, cues, cards } = W;
      const targets = Array.from({ length: n }, (_, i) => i === 0 || (close && i % 2 === 0 && i < n - 2) ? 1 : 0);
      f.challenges = [{ playerId: 'p3', targetId: 'p2' }];
      const ballot = scene._ballot.bind(scene);
      scene._ballot = async () => {
        // All bots submit while Claudia introduces the ballot.
        const say = scene._say.bind(scene);
        scene._say = async (...args) => { await say(...args); if (args[0] === 'slateIntro') W.vote(targets); };
        await ballot();
      };
      await scene.drive();
      eq(f.namesShown.length, n);
      eq(f.stage, 'done');
      eq(counts.at(-1).progress, n + ' / ' + n);
      eq(counts.at(-1).rows.slice().sort(), Object.entries(f.lastTally.counts).sort());
      ok(cards.some(x => x.sub?.includes('Called out Name2')));
      ok(cues.includes('floor-p0') && cues.includes('faithful'));
      eq(cues.slice(-2), ['table-exit', 'door-shut']);
      const before = baseline[n][close ? 0 : 1];
      ok(Math.abs(W.seconds() / before - 1) <= 0.05, W.seconds() + ' vs ' + before);
      console.log('  ' + W.seconds().toFixed(2) + 's vs ' + before + 's');
    });
  }
  H.report();
})();

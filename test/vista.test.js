/* ------------------------------------------------------------------
   vista.test.js — the films between rooms.

   What they look like has to be looked at. What is checked here is the
   part that is arithmetic: that every browser cuts the same film, that
   a game does not repeat itself, that nothing she says or carries gives
   anything away, that no film outstays its welcome, and that the night
   does not run out while one is playing.
------------------------------------------------------------------ */
const H = require('./harness');
const { test, atest, eq, ok, section } = H;

const FILES = ['js/core/util.js', 'js/core/state.js', 'js/core/chores.js', 'js/core/session.js',
               'js/world/weather.js', 'js/scenes/claudia-lines.js', 'js/scenes/vista.js'];

let clock = 1.7e12;
class FakeDate extends Date {
  constructor(...a) { if (a.length) super(...a); else super(clock); }
  static now() { return clock; }
}
function fresh(extra) {
  const ctx = H.load(FILES, Object.assign({ Date: FakeDate }, extra));
  ctx.GameState.load();
  return ctx;
}
const SEVEN = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((id, i) => ({ id, name: id.toUpperCase() + 'nn', local: i === 0 }));
const DAY = ['tasks', 'night', 'breakfast', 'table'];
const SEEDS = Array.from({ length: 60 }, (_, i) => 1000 + i * 7919);
// a whole game of them, in the order they are shown
const game = (V, seed, days) => {
  const out = [];
  for (let d = 0; d < days; d++) for (const to of DAY) out.push(V.plan(to, { seed, day: d }));
  return out;
};

const ctx = fresh(), V = ctx.Vista;

section('vista — what there is to choose from');

test('there are plenty of flights, and plenty of places for her to walk', () => {
  ok(Object.keys(V.DRONES).length >= 14, 'fourteen flights');
  const walks = Object.values(V.WALKS);
  ok(walks.length >= 5, 'five places');
  ok(walks.reduce((n, w) => n + Object.keys(w.takes).length, 0) >= 8, 'eight set-ups');
  for (const [k, w] of Object.entries(V.WALKS)) {
    const T = Object.values(w.takes);
    ok(T.some(t => !t.ends && !t.tail) && T.some(t => t.ends), k + ' has a way in and a way to stop');
  }
});

test('the hour in the film is the hour of the story', () => {
  for (const seed of SEEDS.slice(0, 20)) for (let d = 0; d < 4; d++) {
    const hours = (to) => V.plan(to, { seed, day: d }).shots.map(s => s.hour);
    ok(hours('tasks').every(h => h === 'morning'), 'work starts in the morning');
    ok(hours('breakfast').every(h => h === 'dawn'), 'breakfast at dawn');
    ok(hours('table').every(h => h === 'day'), 'the table by day');
    const n = hours('night');
    ok(n.every(h => h === 'dusk' || h === 'night') && n[n.length - 1] === 'night', 'the light goes');
    ok(hours('finale').every(h => h === 'night'), 'the last fire is at night');
  }
  eq(V.plan('hill', { seed: 1, day: 0 }), null, 'the welcome has no film');
});

section('vista — one film for everybody');

test('two browsers cut the same film, whatever either has seen before', () => {
  const other = fresh().Vista;
  for (const seed of SEEDS.slice(0, 12)) {
    game(V, seed, 4);                                  // one has been here all along
    for (const to of [...DAY, 'finale']) eq(other.plan(to, { seed, day: 3 }), V.plan(to, { seed, day: 3 }), to);
  }
});

test('about one in three has nobody in it, and never two together', () => {
  let quiet = 0, all = 0;
  for (const seed of SEEDS) {
    const g = game(V, seed, 5);
    ok(g[0].kind === 'claudia', 'she is in the first one');
    g.forEach((f, i) => {
      all++;
      if (f.kind !== 'drone') return;
      quiet++;
      ok(!i || g[i - 1].kind !== 'drone', 'twice running');
    });
  }
  const share = quiet / all;
  ok(share > .22 && share < .42, 'share was ' + share.toFixed(2));
});

test('a flight is not flown again until most of the others have been, nor a place walked', () => {
  for (const seed of SEEDS) {
    const g = game(V, seed, 4);
    const walks = g.filter(f => f.kind === 'claudia').map(f => f.shots.find(s => s.walk).walk);
    walks.forEach((w, i) => ok(!i || walks[i - 1] !== w, 'the same walk twice running'));
    const fly = [].concat(...g.map(f => f.shots.filter(s => s.drone).map(s => s.drone)));
    fly.forEach((d, i) => ok(fly.slice(Math.max(0, i - 3), i).indexOf(d) < 0, d + ' again within three'));
  }
});

test('what is only for the dark is kept for the dark, and the fire for the end', () => {
  for (const seed of SEEDS) {
    for (const f of [...game(V, seed, 4), V.plan('finale', { seed, day: 4 })]) for (const s of f.shots) {
      if (s.drone) {
        const D = V.DRONES[s.drone];
        ok(!D.after || s.hour === 'night' || s.hour === 'dusk', s.drone + ' at ' + s.hour);
        ok(!D.fire || f.to === 'finale', 'a fire before the last night');
      } else ok(!V.WALKS[s.walk].only || V.WALKS[s.walk].only === f.to, s.walk + ' on the way to ' + f.to);
      ok(!!f.fire === (f.to === 'finale'), 'lit only at the end');
    }
  }
});

section('vista — her words');

test('every line she is given is in the film once, in order, and it ends in time', () => {
  for (const seed of SEEDS) for (const to of [...DAY, 'finale']) {
    const film = V.plan(to, { seed, day: 2 });
    for (const n of [1, 2, 3, 4]) {
      const lines = Array.from({ length: n }, (_, i) => ({ text: 'Sentence number ' + i + ' of hers.' }));
      const cut = V.script(film, lines);
      ok(cut.secs <= V.CAP, 'too long: ' + cut.secs);
      if (film.kind === 'drone') { ok(cut.shots.every(s => !s.say), 'nobody talks over a flight'); ok(cut.secs > 7 && cut.secs < 11, 'nine seconds or so'); continue; }
      eq(cut.shots.map(s => s.say).filter(Boolean).join(' '), lines.map(l => l.text).join(' '), 'her words');
      ok(cut.shots.filter(s => s.walk).length >= 2, 'she is on the screen');
    }
  }
});

test('with nothing written for her she still has something to say', () => {
  const bare = H.load(FILES.filter(f => !/claudia-lines/.test(f)), { Date: FakeDate }).Vista;
  for (const to of [...DAY, 'finale']) ok(bare.words(to, {}, 1).every(l => l.text), to);
});

test('less motion means slower pictures, not a different film', () => {
  for (const seed of SEEDS) for (const to of [...DAY, 'finale']) {
    const f = V.plan(to, { seed, day: 1 }), g = V.gentle(f);
    eq(g.shots.map(s => [s.walk, s.take, s.hour, s.secs]), f.shots.map(s => [s.walk, s.take, s.hour, s.secs]), 'the same cut');
    ok(g.shots.every(s => !s.drone || V.DRONES[s.drone].calm), 'and nothing fast');
  }
});

section('vista — the night waits for it');

function toNight(c) {
  c.Session.startParty({ seed: 31, players: SEVEN, mode: 'host' });
  c.Session.dispatch({ type: 'advance', authority: true });
  clock = c.Session.state.chores.endsAt + 50;
  c.Session.dispatch({ type: 'tasksTick', authority: true });
  eq(c.Session.state.phase, 'night');
  return c.Session.state;
}

test('a long film takes nothing off the night', () => {
  const c = fresh(), s = toNight(c), long = s.night.endsAt - s.night.startedAt;
  ok(c.Session.holdNight(40000), 'held');
  ok(!c.Session.holdNight(40000), 'once');
  clock += 25000;                                       // the film, the painting and a slow machine
  c.Session.dispatch({ type: 'nightTick', authority: true });
  eq(c.Session.state.phase, 'night', 'still night');
  ok(!s.night.done, 'and nobody has decided for them');
  ok(c.Session.beganAlone('night'), 'the room begins');
  eq(s.night.startedAt, clock, 'from now');
  eq(s.night.endsAt - clock, long, 'and exactly as long as ever');
  ok(!c.Session.holdNight(40000), 'a night that has begun is not held');
  c.Session.abandon();
});

test('only the host holds it, and only at night', () => {
  const c = fresh();
  c.Session.startParty({ seed: 31, players: SEVEN, mode: 'host' });
  ok(!c.Session.holdNight(40000), 'not on the hill');
  c.Session.abandon();
});

section('vista — when it cannot be shown');

(async () => {
  const el = () => { const e = { style: {}, classList: { add() {}, remove() {} }, children: [1], offsetWidth: 0 }; e.querySelector = () => e; return e; };
  const world = (over) => {
    const root = el();
    const c = fresh(Object.assign({ console: Object.assign({}, console, { warn() {} }), Date }, {
      document: { hidden: false, getElementById: (id) => (id === 'vista' ? root : null) },
      Estate: {}, CastleInterior: {}, Screens: { hideAll() {} }, Input: { setMouseAim() {}, setTouchMode() {} }, Engine: {},
      Scenes: { active: null, stop() { this.active = null; }, play() { throw new Error('no picture'); } } }, over));
    return c;
  };
  await atest('a film that will not build is a film that is not there', async () => {
    const c = world();
    ok(c.Vista.wanted('night'), 'it was going to be shown');
    eq(await c.Vista.play({ to: 'night', state: { seed: 5, day: 1 } }), false);
    ok(!c.Vista.playing, 'nothing left running');
  });
  await atest('one that is called off stops before it is built', async () => {
    const c = world(), ac = new AbortController();
    setTimeout(() => ac.abort(), 20);
    eq(await c.Vista.play({ to: 'table', state: { seed: 5, day: 1 }, signal: ac.signal }), false);
    ok(!c.Vista.playing);
  });
  await atest('the setting turns them off, and on is how it comes', async () => {
    const c = world();
    ok(c.Vista.wanted('tasks'));
    c.GameState.data.settings.films = false;
    ok(!c.Vista.wanted('tasks'));
    c.GameState.data.settings.films = true;
    ok(!c.Vista.wanted('hill') && !c.Vista.wanted('verdict'));
    c.document.hidden = true;
    ok(!c.Vista.wanted('tasks'), 'nor to a tab nobody is looking at');
  });
  H.report();
})();

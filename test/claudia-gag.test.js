/* ------------------------------------------------------------------
   claudia-gag.test.js — going for the host, driven through `dispatch`.

   It must not exist unless somebody turned it on, each part of it can
   happen once, and when it is over the game is exactly where it was.
------------------------------------------------------------------ */
const fs = require('fs'), path = require('path');
const H = require('./harness');
const { test, eq, ok } = H;

const FILES = ['js/core/util.js', 'js/core/state.js', 'js/core/chores.js', 'js/core/twists.js', 'js/core/boats.js', 'js/core/session.js'];
let clock = 1.7e12;
class FakeDate extends Date {
  constructor(...a) { if (a.length) super(...a); else super(clock); }
  static now() { return clock; }
}
// a, b, c are people; anybody after that is an AI
const cast = (n, people = n) => 'abcdefgh'.slice(0, n).split('').map((id, i) => ({ id, name: id.toUpperCase() + 'nn', local: i === 0, bot: i >= people }));
function start(parts, opts = {}, n = 6, people = n) {
  const ctx = H.load(FILES, { Date: FakeDate });
  ctx.GameState.load();
  const S = ctx.Session;
  S.startParty(Object.assign({ seed: 77, players: cast(n, people), mode: 'host', rehearsal: true, twists: false, mischief: true,
                               lastBoat: false, parts, traitorSeat: 1 }, opts));
  const D = (type, o) => S.dispatch(Object.assign({ type, authority: true }, o));
  const vote = (id, choice) => S.dispatch({ type: 'decide', playerId: id, choice });
  const name = (id, targetId, more) => S.dispatch(Object.assign({ type: 'name', playerId: id, targetId }, more));
  return { ctx, S, D, vote, name, f: () => S.state.finale, ids: S.state.players.map(p => p.id) };
}

test('nobody can touch her unless the switch was found', () => {
  const a = start(['finale'], { mischief: false });
  a.vote('a', 'claudia');
  eq(a.f().votes, {}, 'the fire');
  ok(!a.S.canGag('fire') && !a.S.canGag('table') && !a.S.canGag('poison'), 'and nothing is offered');
  const b = start(['table', 'finale'], { mischief: false });
  b.name('a', 'claudia');
  eq(b.f().names, {}, 'the table');
  const c = start(['tasks', 'night', 'table'], { mischief: false });
  c.D('poison', { playerId: 'b', targetId: 'claudia' });
  eq(c.S._peek().poison, null, 'the tea');
});

test('the fire: one pouch is enough, she comes back, and everybody votes again', () => {
  const g = start(['finale']);
  g.ids.forEach((id, i) => g.vote(id, i === 3 ? 'claudia' : 'end'));
  eq(g.f().stage, 'claudia');
  eq(g.f().gag.by, 'd', 'the room is told whose pouch it was');
  eq(g.f().decisionsShown, [], 'and nobody else\'s is opened');
  g.S.dispatch({ type: 'claudiaBack', playerId: 'c', authority: false });
  eq(g.f().stage, 'claudia', 'a guest cannot bring her back early');
  g.D('claudiaBack');
  eq([g.f().stage, g.f().round, g.f().again], ['decide', 0, 1], 'the same question, the same round');
  eq(g.f().votes, {}, 'nothing kept');
  eq(g.S.alive().length, 6, 'nobody is out');
  g.vote('a', 'claudia');
  eq(g.f().votes, {}, 'once a game');
  g.ids.forEach(id => g.vote(id, 'end'));
  eq(g.f().stage, 'decisions');
  while (g.f().stage === 'decisions') g.D('decisionPouch');
  eq(g.f().stage, 'pouches', 'and the fire ends as it always did');
});

test('the table: everybody writes her name, and the ballot starts again', () => {
  const g = start(['table', 'finale']);
  g.ids.forEach(id => g.name(id, 'claudia'));
  eq(g.f().stage, 'claudia');
  eq(g.f().gag.names, g.ids);
  g.D('claudiaBack');
  eq([g.f().stage, g.f().nameRound, g.f().names], ['name', 0, {}]);
  g.name('a', 'claudia');
  eq(g.f().names, {}, 'once a game');
  g.ids.forEach(id => g.name(id, id === 'c' ? 'a' : 'c'));
  while (g.f().stage === 'names') g.D('speakName');
  eq([g.f().stage, g.f().pending], ['reveal', 'c'], 'a real banishment follows');
});

test('the table: AIs go along with the people, and only with all of them', () => {
  const g = start(['table', 'finale'], {}, 6, 2);
  g.name('a', 'claudia'); g.name('b', 'claudia');
  ['c', 'd', 'e', 'f'].forEach(id => g.name(id, 'a'));
  eq(g.f().stage, 'claudia', 'both people wrote it');
  const h = start(['table', 'finale'], {}, 6, 2);
  h.name('a', 'claudia'); h.name('b', 'c');
  ['c', 'd', 'e', 'f'].forEach(id => h.name(id, 'b'));
  eq(h.f().stage, 'names', 'one of them did not');
  eq(h.f().wasted, 1, 'so that slate is thrown away');
  ok(!h.f().nameQueue.includes('a') && h.f().nameQueue.length === 5, 'and is not turned');
  while (h.f().stage === 'names') h.D('speakName');
  eq([h.f().stage, h.f().pending], ['reveal', 'b']);
  ok(h.S.canGag('table'), 'and she can still be banished another night');
});

test('a tie after a wasted slate says nothing about it twice, and she is not on the revote', () => {
  const g = start(['table', 'finale'], {}, 5);
  g.name('a', 'claudia'); g.name('b', 'c'); g.name('c', 'b'); g.name('d', 'b'); g.name('e', 'c');
  eq(g.f().wasted, 1);
  while (g.f().stage === 'names') g.D('speakName');
  eq([g.f().stage, g.f().nameRound], ['name', 1], 'tied');
  g.name('a', 'claudia');
  eq(g.f().names, {}, 'only the tied');
  ['a', 'c', 'd', 'e'].forEach(id => g.name(id, 'b')); g.name('b', 'c');
  eq(g.f().wasted, 0);
});

test('on a sealed day her name stays as secret as anybody\'s', () => {
  const g = start(['tasks', 'night', 'table', 'finale'], { twists: true, twistsEarly: true, forceTwist: 'sealed' });
  clock = g.S.state.chores.endsAt + 5; g.D('tasksTick');
  for (let i = 0; i < 40 && g.S.state.phase !== 'table'; i++) {
    const s = g.S.state;
    if (s.phase === 'night') { clock = s.night.endsAt + 9e4; g.D('nightTick'); }
    else if (s.phase === 'breakfast') g.D(s.breakfast.revealed ? 'advance' : 'breakfastNext');
  }
  eq(g.S.state.phase, 'table');
  g.name('a', 'claudia');
  eq(g.f().names, { a: 'sealed' });
  ok(!/claudia/.test(JSON.stringify(g.S.state)), 'not in the state');
  g.S.alive().slice(1).forEach(p => g.name(p.id, 'claudia'));
  eq(g.f().stage, 'claudia');
});

test('the tea: the poison is spent, nobody dies, and nobody knows until breakfast', () => {
  const g = start(['tasks', 'night', 'table', 'finale']);
  g.D('poison', { playerId: 'c', targetId: 'claudia' });
  eq(g.S._peek().poison, null, 'only the carrier');
  g.D('poison', { playerId: 'b', targetId: 'claudia' });
  eq(g.S._peek().poison.target, 'claudia');
  eq(g.S.state.gags, {}, 'nothing public');
  ok(!/claudia/i.test(JSON.stringify(g.S.state).replace('"ai":null', '')), 'nor a word of it in the state');
  g.D('poison', { playerId: 'b', targetId: 'c' });
  eq(g.S._peek().poison.target, 'claudia', 'there is only the one bottle');
  clock = g.S.state.chores.endsAt + 5; g.D('tasksTick');
  eq([g.S._peek().victim, g.S._peek().owed], [null, null], 'no victim, and the carrier did use it');
  eq(g.S.state.gags, {}, 'still nothing in the night');
  for (let i = 0; i < 20 && g.S.state.phase === 'night'; i++) { clock = g.S.state.night.endsAt + 9e4; g.D('nightTick'); }
  eq([g.S.state.phase, g.S.state.breakfast.claudia, g.S.state.breakfast.style], ['breakfast', true, 'walk']);
  for (let i = 0; i < 20 && !g.S.state.breakfast.revealed; i++) g.D('breakfastNext');
  eq([g.S.state.breakfast.victim, g.S.alive().length, g.S.state.murdered.length], [null, 6, 0]);
  ok(!g.S.canGag('poison'), 'once a game');
});

test('she has to be near enough to her tea', () => {
  const g = start(['tasks', 'night', 'table']);
  const T = g.ctx.Chores.TEA;
  let at = { x: 0, z: 15 };
  g.S.setEyes({ reach: () => 0, at: () => at, witnesses: () => [], presence: () => [] });
  g.D('poison', { playerId: 'b', targetId: 'claudia' });
  eq(g.S._peek().poison, null, 'from across the hall');
  at = { x: T.x + 1, z: T.z };
  g.D('poison', { playerId: 'b', targetId: 'claudia' });
  eq(g.S._peek().poison.target, 'claudia');
});

test('somebody leaving in the middle of it leaves the round able to start again', () => {
  const g = start(['finale']);
  g.ids.forEach(id => g.vote(id, id === 'a' ? 'claudia' : 'end'));
  g.D('leave', { playerId: 'e' });
  eq(g.f().stage, 'claudia');
  g.D('claudiaBack');
  eq(g.f().stage, 'decide');
  g.S.alive().forEach(p => g.vote(p.id, 'banish'));
  eq(g.f().stage, 'decisions');
});

test('the lobby keeps the secret, and passes it on', () => {
  const src = fs.readFileSync(path.join(H.ROOT, 'js/core/lobby.js'), 'utf8');
  ok(/post\('go', \{[^}]*mischief/.test(src) && /mischief: !!data\.mischief/.test(src), 'every guest starts the same game');
  const rules = src.match(/sharedRules[\s\S]{0,400}/g).join('');
  ok(!/mischief/.test(rules), 'the rules on the guests\' screens do not mention it');
});

/* ------------------------------------------------------------------
   claudia-lines.test.js — Claudia stays short.

   Every second she talks is a second nobody else is playing, so the
   line book has a length rule and this is where it lives: at most three
   sentences a take, ten words a sentence and sixteen a take, with the
   two rules sets allowed twenty-two. It also checks that she only uses
   the tokens the scenes fill, that a take is read in one breath, and
   that every set a scene asks for by name exists.

   The walks outside (`vista`) are the exception on length, and have
   rules of their own: the same words on every browser, nothing twice in
   a game, and never a word that a secret could have changed.
------------------------------------------------------------------ */
const fs = require('fs');
const path = require('path');
const H = require('./harness');
const { test, eq, ok } = H;

const ctx = H.load(['js/core/util.js', 'js/world/weather.js', 'js/scenes/claudia-lines.js']);
const C = ctx.ClaudiaLines;

const LONG = new Set(['theRules', 'fireRules']);
const TOKENS = new Set(['name', 'names', 'pot', 'count', 'time', 'Time']);
const isVista = (set) => /^vista/.test(set);
const words = (s) => s.replace(/\{\w+\}/g, 'X').split(/\s+/).filter(w => /\w/.test(w)).length;

test('no take runs long', () => {
  const bad = [];
  for (const [set, takes] of Object.entries(C.SETS)) {
    if (isVista(set)) continue;
    takes.forEach((take, i) => {
      const total = take.reduce((a, s) => a + words(s), 0);
      const cap = LONG.has(set) ? 22 : 16;
      if (take.length > 3) bad.push(set + '[' + i + '] has ' + take.length + ' sentences');
      if (total > cap) bad.push(set + '[' + i + '] is ' + total + ' words');
      take.join(' ').split(/(?<=[.?!])\s+/).forEach((s) => {
        if (words(s) > 10) bad.push(set + '[' + i + '] "' + s + '"');
      });
    });
  }
  eq(bad, [], 'long lines');
});

test('she only uses tokens the scenes fill', () => {
  const bad = [];
  for (const [set, takes] of Object.entries(C.SETS)) {
    for (const take of takes) for (const s of take) {
      for (const m of s.matchAll(/\{(\w+)\}/g)) if (!TOKENS.has(m[1])) bad.push(set + ': {' + m[1] + '}');
    }
  }
  eq(bad, [], 'unknown tokens');
});

test('a take is one read, unless the caller asks to split it', () => {
  const one = C.beats('banishName', { name: 'Isla' }, 7);
  eq(one.length, 1, 'one beat');
  ok(/Isla/.test(one[0].text), 'filled');
  const split = C.beats('banishName', { name: 'Isla' }, 7, { split: true });
  ok(split.length >= 2, 'split into sentences');
  eq(split.map(b => b.text).join(' '), one[0].text, 'same words');
  eq(C.line('banishName', { name: 'Isla' }, 7), one[0].text, 'line agrees');
});

test('the invitation and both sides of every answer stay private', () => {
  for (const set of ['conclaveRecruit', 'recruitOffer', 'recruitedYou', 'recruitDeclined',
                     'recruitExpired', 'recruitAccepted', 'recruitRefused', 'recruitSilence']) {
    ok(C.has(set) && !C.isPublic(set), set);
  }
});

test('every set a scene asks for exists', () => {
  const dir = path.join(H.ROOT, 'js', 'scenes');
  const names = new Set();
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((f) => {
    const p = path.join(d, f.name);
    if (f.isDirectory()) return walk(p);
    if (!f.name.endsWith('.js') || f.name === 'claudia-lines.js') return;
    const src = fs.readFileSync(p, 'utf8');
    for (const m of src.matchAll(/(?:_say|speak|beats|ClaudiaLines\.line)\(\s*'([A-Za-z]+)'/g)) names.add(m[1]);
  });
  walk(dir);
  ok(names.size > 20, 'found the callers (' + names.size + ')');
  const missing = [...names].filter(n => !C.has(n));
  eq(missing, [], 'missing sets');
});

/* ---------------- the walks outside ---------------- */

H.section('the walks outside');

const ROOMS = ['tasks', 'night', 'breakfast', 'table', 'finale'];
const vistaSets = Object.entries(C.SETS).filter(([n]) => isVista(n));
const said = (to, st, seed) => C.vista(to, st, seed).map(b => b.text).join(' ');
const copy = (o) => JSON.parse(JSON.stringify(o));

/* An eight-day game as the wire would carry it, room by room. Made up
   from its own numbers, not the seed the words are chosen by. */
function days(seed, visit, o = {}) {
  const r = ctx.U.makeRng(seed * 77 + 5);
  const names = ['Ana', 'Bo', 'Cy', 'Di', 'Ed', 'Flo', 'Gus', 'Hal'];
  const st = {
    seed, day: 0, phase: 'hill', pot: 0, hideRoles: !!o.hideRoles, dealt: r() < 0.5 ? 2 : null,
    players: names.map((name, seat) => ({ id: name.toLowerCase(), name, seat, alive: true, out: null })),
    murdered: [], banished: [], shield: null, breakfast: null, twist: null, twistsUsed: [],
  };
  const rich = 6 + r() * 130, grim = 0.25 + r() * 0.75;   // lazy games, busy ones; long ones, short ones
  const living = () => st.players.filter(p => p.alive);
  const lose = (p, out) => { p.alive = false; p.out = out; };
  for (let d = 0; d < 8; d++) {
    st.day = d; st.shield = null; st.twist = null;
    if (d && r() < 0.5) { st.twist = { day: d, id: 'heavy' }; st.twistsUsed.push({ day: d, id: 'heavy' }); }
    visit('tasks', st);
    st.pot += Math.floor(r() * rich) * 500;
    if (r() < 0.8) { const p = r.pick(living()); st.shield = { day: d, id: p.id, name: p.name, n: 5 }; }
    visit('night', st);
    st.breakfast = { day: d, arrived: [], revealed: false, victim: null, name: null, shielded: null, shieldName: null };
    visit('breakfast', st);
    st.breakfast.revealed = true;
    if (living().length > 3 && r() < 0.5 * grim) {
      const p = r.pick(living());
      lose(p, 'murdered');
      st.breakfast.victim = p.id; st.breakfast.name = p.name;
      st.murdered.push({ id: p.id, name: p.name, day: d });
    } else if (st.shield && r() < 0.4) { st.breakfast.shielded = st.shield.id; st.breakfast.shieldName = st.shield.name; }
    visit('table', st);
    if (living().length > 3 && r() < 0.8 * grim) {
      const p = r.pick(living()), x = r();
      lose(p, 'banished');
      const b = { id: p.id, name: p.name, day: d, role: x < 0.4 ? 'faithful' : 'traitor' };
      if (x > 0.85) b.exposed = true; else if (st.hideRoles) b.role = 'veiled';
      st.banished.push(b);
    }
  }
  visit('finale', st);
}

test('there is plenty of it', () => {
  const n = (set) => C.SETS[set].length;
  for (const s of ['vistaTasks', 'vistaNight', 'vistaBreakfast', 'vistaTable', 'vistaFinale']) ok(n(s) >= 16, s + ' has ' + n(s));
  for (const [set, takes] of vistaSets) ok(takes.length >= 6, set + ' has ' + takes.length);
  ok(vistaSets.reduce((a, [, t]) => a + t.length, 0) >= 150, 'takes in all');
  for (const k of ctx.Weather.KINDS) ok(C.has('vista' + k[0].toUpperCase() + k.slice(1)), 'something to say about ' + k);
});

test('a walk is 12 to 34 words, 2 to 4 sentences, 12 words at most in one', () => {
  const bad = [];
  for (const [set, takes] of vistaSets) takes.forEach((take, i) => {
    const at = set + '[' + i + ']', total = take.reduce((a, s) => a + words(s), 0);
    if (take.length < 2 || take.length > 4) bad.push(at + ' has ' + take.length + ' sentences');
    if (total < 12 || total > 34) bad.push(at + ' is ' + total + ' words');
    for (const s of take) {
      if (words(s) > 12) bad.push(at + ' "' + s + '" is ' + words(s));
      if (!/^[^.?!]+[.?!]$/.test(s)) bad.push(at + ' "' + s + '" is not one sentence');
      if (/[()[\]"*_\u2026\u2014;:&/]|\.\.|[^\x20-\x7e]/.test(s)) bad.push(at + ' "' + s + '" will not read aloud');
    }
  });
  eq(bad, [], 'walks');
});

test('no two walks are the same, and all of them are public', () => {
  const seen = new Set();
  for (const [set, takes] of vistaSets) {
    ok(C.isPublic(set), set + ' is public');
    for (const t of takes) { const k = t.join(' '); ok(!seen.has(k), 'twice: ' + k); seen.add(k); }
  }
});

test('the same words on every browser, and nothing left unfilled', () => {
  for (let seed = 1; seed <= 200; seed++) days(seed, (to, st) => {
    const before = JSON.stringify(st);
    const a = C.vista(to, st, seed);
    eq(C.vista(to, copy(st), seed), a, 'the same again');
    eq(JSON.stringify(st), before, 'and it touches nothing');
    ok(a.length >= 2 && a.length <= 4, to + ' has ' + a.length);
    for (const b of a) ok(b.text && !/[{}]|undefined|null|NaN/.test(b.text), b.text);
    // a filled blank would leave a double space, a stray full stop or a bare 's
    ok(!/ {2}| [.,']|^[.,']/.test(a.map(b => b.text).join(' ')), 'a name is missing: ' + a.map(b => b.text).join(' '));
  }, { hideRoles: seed % 3 === 0 });
});

test('nothing twice in an eight-day game', () => {
  let walks = 0;
  const heard = new Set(), sets = new Set();
  for (let seed = 1; seed <= 200; seed++) {
    const seen = new Map();
    days(seed, (to, st) => {
      const p = C.vistaPick(to, st, seed);
      // by the take as written, so a different name does not hide a repeat
      const i = C.SETS[p.set].findIndex(t => t.length === p.said.length && t.every((x, k) =>
        new RegExp('^' + x.replace(/[.?]/g, '\\$&').replace(/\{\w+\}/g, '.+') + '$').test(p.said[k])));
      const key = p.set + '[' + i + ']';
      ok(i >= 0, 'found the take: ' + p.said.join(' '));
      ok(!seen.has(key), 'seed ' + seed + ': ' + key + ' on the way to ' + to + ' day ' + st.day + ' and ' + seen.get(key));
      seen.set(key, to + ' day ' + st.day);
      heard.add(key); sets.add(p.set); walks++;
    }, { hideRoles: seed % 3 === 0 });
  }
  ok(walks === 200 * 33, 'every room of every game: ' + walks);
  const silent = vistaSets.map(([n]) => n).filter(n => !sets.has(n) && n !== 'vistaSnow');
  eq(silent, [], 'sets nobody ever hears');
  ok(heard.size > 270, 'most of the book gets used: ' + heard.size);
});

test('she reads the day she is given', () => {
  let faithful = 0, dead = 0, few = 0;
  for (let seed = 1; seed <= 200; seed++) days(seed, (to, st) => {
    const { set, said: w } = C.vistaPick(to, st, seed), text = w.join(' ');
    const out = st.banished.find(b => b.day === (to === 'tasks' ? st.day - 1 : st.day));
    if (st.day === 0 && to !== 'finale' && to !== 'table') ok(/First$/.test(set), 'the first of everything');
    if (/AfterFaithful|FinaleWrong/.test(set)) { eq(out.role, 'faithful'); ok(text.includes(out.name), text); faithful++; }
    if (/AfterTraitor|FinaleRight/.test(set)) { eq(out.role, 'traitor'); ok(text.includes(out.name), text); }
    if (set === 'vistaTableBody') { ok(text.includes(st.breakfast.name), text); dead++; }
    if (set === 'vistaTableQuiet') ok(!st.breakfast.victim && !st.breakfast.shielded);
    if (set === 'vistaNightFew') { ok(st.players.filter(p => p.alive).length <= 5); few++; }
  });
  ok(faithful > 20 && dead > 20 && few > 20, 'it comes up: ' + [faithful, dead, few]);
});

test('into breakfast, nothing she says could be news', () => {
  for (let seed = 1; seed <= 300; seed++) days(seed, (to, st) => {
    if (to !== 'breakfast') return;
    const want = said('breakfast', st, seed);
    /* Every way last night could have gone, including a snapshot that
       arrived a moment late with the answer already in it. */
    for (const p of st.players.filter(q => q.alive)) {
      const late = copy(st);
      const v = late.players.find(q => q.id === p.id);
      v.alive = false; v.out = 'murdered';
      late.murdered.push({ id: v.id, name: v.name, day: st.day });
      Object.assign(late.breakfast, { revealed: true, victim: v.id, name: v.name });
      eq(said('breakfast', late, seed), want, 'a murder');
      const held = copy(st);
      Object.assign(held.breakfast, { revealed: true, shielded: p.id, shieldName: p.name });
      eq(said('breakfast', held, seed), want, 'a shield that held');
    }
    const quiet = copy(st);
    quiet.breakfast.revealed = true;
    eq(said('breakfast', quiet, seed), want, 'and a quiet night');
    for (const p of st.players) ok(!new RegExp('\\b' + p.name + '\\b').test(want), 'she names nobody');
  });
});

test('it reads only what has been said aloud', () => {
  /* A state that complains when anything outside the public record is
     touched. `finale` holds the slates before they are turned, and
     `dealt` how many Traitors there are. */
  const MAY = {
    breakfast: ['day', 'seed'],
    rest: ['day', 'seed', 'players', 'banished', 'murdered', 'pot', 'hideRoles', 'twist', 'twistsUsed', 'shield', 'breakfast'],
  };
  for (let seed = 1; seed <= 60; seed++) days(seed, (to, st) => {
    const may = MAY[to] || MAY.rest;
    const watched = new Proxy(st, { get(t, k) {
      if (typeof k === 'string' && may.indexOf(k) < 0) throw new Error(to + ' read state.' + k);
      return t[k];
    } });
    ok(C.vista(to, watched, seed).length, 'and still has something to say');
  });
});

test('a role the room was not told is never told outside', () => {
  let walks = 0;
  for (let seed = 1; seed <= 200; seed++) days(seed, (to, st) => {
    const hidden = st.banished.filter(b => !b.exposed);
    if (!hidden.length) return;
    // even if a host's state were to carry the real role by mistake
    const as = (role) => { const c = copy(st); c.banished.forEach(b => { if (!b.exposed) b.role = role; }); return said(to, c, seed); };
    const want = as('veiled');
    eq(as('traitor'), want); eq(as('faithful'), want);
    ok(!/After(Faithful|Traitor)$/.test(C.vistaPick(to, st, seed).set));
    walks++;
  }, { hideRoles: true });
  ok(walks > 500, 'enough of them: ' + walks);
});

test('real games: who was poisoned, and who carries it, never changes a word before the room knows', () => {
  let now = 1.7e12;
  class FakeDate extends Date { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } }
  const g = H.load(['js/core/util.js', 'js/world/weather.js', 'js/core/state.js', 'js/core/chores.js', 'js/core/twists.js',
                    'js/core/session.js', 'js/scenes/claudia-lines.js'], { Date: FakeDate });
  g.GameState.load();
  const S = g.Session, V = g.ClaudiaLines;
  const roster = ['Ana', 'Bo', 'Cy', 'Di', 'Ed', 'Flo', 'Gus'].map((name, i) => ({ id: name.toLowerCase(), name, local: i === 0 }));
  /* One night, played to the breakfast door: `victim` is who is
     poisoned (an index among the Faithful, or null for nobody). */
  const night = (seed, victim) => {
    now = 1.7e12;
    S.startParty({ seed, players: roster, mode: 'host' });
    S.setEyes({ reach: () => 1, witnesses: () => ({ ids: [], room: null }), presence: () => ({}) });
    S.dispatch({ type: 'advance', authority: true });
    const worker = S.alive()[0], job = S.privateView(worker.id).jobs.find(j => j.kind === 'station');
    S.dispatch({ type: 'chore', playerId: worker.id, jobId: job.id });
    if (victim !== null) {
      const pk = S._peek(), faithful = S.alive().filter(p => pk.seats.indexOf(p.seat) < 0);
      S.dispatch({ type: 'poison', playerId: pk.carrier, targetId: faithful[victim % faithful.length].id });
      ok(S._peek().poison, 'the poison went in');
    }
    now = S.state.chores.endsAt + 50;
    S.dispatch({ type: 'tasksTick', authority: true });
    eq(S.state.phase, 'night');
    const out = [V.vista('night', S.state, seed)];
    for (let k = 0; k < 8 && S.state.phase === 'night'; k++) { now += 40000; S.dispatch({ type: 'nightTick', authority: true }); }
    eq(S.state.phase, 'breakfast');
    out.push(V.vista('breakfast', S.state, seed));
    return JSON.stringify(out);
  };
  for (let seed = 1; seed <= 25; seed++) {
    const want = night(seed, null);
    for (let v = 0; v < 5; v++) eq(night(seed, v), want, 'seed ' + seed + ', victim ' + v);
  }
});

test('it has something to say whatever it is handed', () => {
  for (const to of ROOMS) for (const st of [null, {}, { day: 3 }, { day: 40, seed: 9, players: [] }]) {
    ok(C.vista(to, st, 4).length >= 2, to + ' ' + JSON.stringify(st));
  }
  eq(C.vista('hill', {}, 4), [], 'and nothing for a room with no walk to it');
});

H.report();

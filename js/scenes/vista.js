/* ------------------------------------------------------------------
   vista.js — the film between two rooms.

   The programme never cuts from one room to the next. It goes outside:
   a drone comes in low over the loch and climbs the front wall, and
   Claudia walks up the lantern path in the last of the light and says
   something to the camera that you think about for the next ten
   minutes. This is that — the real estate, the real castle, two to
   four shots of it, cut together.

   Three parts, in this order:

     the edit    `plan()` is arithmetic, not pictures: from the night's
                 seed, the day and where the show is going it says which
                 film this is — the hour, the shots, who talks — and it
                 says the same thing in every browser in the room. It
                 deals from shuffled decks along the running order, so a
                 game does not see the same shot again until it has seen
                 them all.
     the place   `world()` stands the estate up with its shell on, or
                 borrows the one the castle keeps for its windows (see
                 `CastleInterior.takeGrounds`) and gives it back, so a
                 film costs a game almost no building and no memory.
     the shoot   `Vista` is a scene like any other, played with no ready
                 gate: nobody's clock starts until the room after it.

   A film never matters. If anything in it throws, `play` puts the
   lights out, says so in the console and resolves, and the show goes on
   to the painting (interlude.js) as if there had been no film at all.
   Everything said or shown in one is public.
------------------------------------------------------------------ */
const Vista = (() => {

  const D2R = Math.PI / 180;
  const FLOORED = 22;                       // the court, in estate metres

  /* ================= the drone =================
     Keys in estate coordinates (y is absolute; the court is at 22, the
     loch at 1). `pos` and `look` are splines run together at an even
     speed. `after` are shots that only make sense in the dark, `day`
     those that need to see for miles. `calm` is a move for anybody who
     asked for less motion. `test/vista.test.js` holds the library to its
     size; clearances were measured against every triangle on the estate. */
  const road = (from, to, n, up, sway = 0) => {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const s = EstateLayout.route.sample(from + (to - from) * i / n), k = Math.sin(i * 1.7) * sway;
      out.push([s.position.x + s.tangent.z * k, s.position.y + up, s.position.z - s.tangent.x * k]);
    }
    return out;
  };
  const steps = (from, to, n, up) => {
    const out = [];
    for (let i = 0; i <= n; i++) { const p = EstateLayout.footpath.sample(from + (to - from) * i / n); out.push([p.x, p.y + up, p.z]); }
    return out;
  };
  const round = (cx, cz, a0, a1, r0, r1, y0, y1, n = 10) => {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, a = (a0 + (a1 - a0) * t) * D2R, r = r0 + (r1 - r0) * t;
      out.push([cx + Math.sin(a) * r, y0 + (y1 - y0) * t, cz + Math.cos(a) * r]);
    }
    return out;
  };

  const DRONES = {
    // in off the loch, a wingspan over the water, up the valley to the tower
    'loch-run': { secs: 7.2, fov: 60, fly: true, oner: true,
      pos: () => [[196, 3.0, 158], [160, 2.7, 112], [126, 4.6, 72], [100, 11, 42], [78, 23, 22], [56, 34, 8]],
      look: [[90, 16, 22], [40, 30, -20], [14, 36, -34], [0, 38, -36]] },
    // across the gravel, straight up the front of the house and over the battlements
    'front-wall': { secs: 6.8, fov: 64, fly: true, oner: true,
      pos: () => [[2.6, 24.6, 27], [2.0, 25.8, 8], [0.6, 31, -10], [-1.4, 41.5, -20], [-6, 50, -24], [-13, 53, -32], [-19, 53, -44]],
      look: [[0, 31, -36], [0, 37, -36], [0, 46, -34], [2, 47, -36], [30, 38, -26], [110, 14, 20], [170, 4, 60]] },
    'tower-orbit': { secs: 6.4, fov: 46, calm: true,
      pos: () => round(0, -36, 62, -70, 27, 24, 44, 50), look: [[0, 41, -36], [0, 42.5, -36]] },
    // the drive through the pines, over the gatehouse, and there it is
    'forest-run': { secs: 8.2, fov: 66, fly: true, oner: true,
      pos: () => road(258, 112, 11, 3.6, 1.3).concat([[0, 30, 72], [0, 40, 52], [0, 45, 36], [0, 46, 20]]),
      look: 'ahead', aim: [0, 38, -36] },
    // under the arch of the gatehouse at speed, and out into the court
    'gate-thread': { secs: 6.2, fov: 66, fly: true,
      pos: () => [[-6, 27.6, 96], [-0.6, 26, 76], [0, 25.2, 54], [0, 25, 38], [0.3, 25.8, 22], [1.4, 29.5, 4], [2.6, 35, -7]],
      look: [[0, 25.6, 44], [0, 25.6, 30], [0, 27, -10], [0, 33, -34], [0, 41, -36], [0, 42, -36]] },
    // up out of the dead ground behind the hill
    'ridge-reveal': { secs: 6.6, fov: 48,
      pos: () => [[104, 22, 92], [92, 33, 84], [78, 45, 74], [64, 52, 64], [52, 54, 54]],
      look: [[40, 40, 30], [10, 36, -20], [2, 34, -36], [0, 32, -38]] },
    'window-push': { secs: 5.6, fov: 36, calm: true, after: true,
      pos: () => [[14.5, 27.2, -2], [16.6, 28.2, -10.5], [18.6, 29.2, -19]], look: [[18.2, 29.3, -28], [17.8, 29.4, -28]] },
    // straight up, turning, until the castle is a brooch on the hill
    'spiral': { secs: 6.8, fov: 54,
      pos: () => round(0, -20, 20, 190, 34, 15, 50, 112, 12), look: [[0, 24, -26], [0, 24, -24]] },
    // from the knocker back, and back, until you can see the whole glen
    'door-pullback': { secs: 6.8, fov: 52, calm: true,
      pos: () => [[0, 24.4, -15], [0, 26, 4], [0, 41, 30], [2, 52, 62], [5, 64, 104]],
      look: [[0, 25.4, -31], [0, 27.5, -32], [0, 31, -36], [0, 33, -44]] },
    // between the chimneys, round the back of the tower, and out to the loch
    'roof-skim': { secs: 7.2, fov: 62, fly: true, oner: true,
      pos: () => [[-70, 46, -24], [-46, 43.6, -38], [-22, 44.2, -48], [0, 45.6, -50], [22, 44.4, -45], [44, 41, -33], [66, 38, -16]],
      look: [[-22, 39, -44], [0, 43, -47], [28, 38, -42], [64, 32, -14], [120, 20, 40], [176, 18, 90]] },
    'clock-rise': { secs: 5.6, fov: 42, calm: true,
      pos: () => [[17.6, 25.2, -7], [18.6, 30, -10.5], [20.6, 35.6, -14.5], [22.6, 40.6, -18.5]],
      look: [[25, 31.5, -32], [27.4, 34.4, -32], [29, 35, -34], [36, 34, -46]] },
    // low through the west wood and out onto the lawn
    'wood-to-lawn': { secs: 6.4, fov: 64, fly: true, oner: true,
      pos: () => [[-76, 17.7, -1.4], [-60, 18.7, -1], [-47, 21.7, -1], [-38, 23.4, 0.2], [-30, 24.5, 3.7], [-22, 25.3, 4.2], [-13, 26.4, 2.4], [-7, 29, -2]],
      look: [[-52, 21, -1], [-36, 24.6, 0], [-20, 27, -4], [-4, 33, -26], [0, 38, -36], [0, 41, -36]] },
    // up the lantern path from the water, through the gateway, into the court
    'lantern-run': { secs: 7.0, fov: 62, fly: true, oner: true, after: true,
      pos: () => [[78, 14, 14], [62, 16.4, 2]].concat(steps(38, 12, 6, 2.5), [[11, 26.6, 6.5], [5, 31, -4]]),
      look: 'ahead', aim: [0, 38, -36] },
    'glen-wide': { secs: 6.4, fov: 26, calm: true, day: true,
      pos: () => [[-132, 72, 168], [-104, 68, 178]], look: [[6, 32, -40], [2, 33, -40]] },
    'loch-glide': { secs: 6.2, fov: 24, calm: true,
      pos: () => [[176, 4.4, 122], [160, 3.8, 120]], look: [[14, 30, -30], [8, 31, -32]] },
    // down over the roofs into the garden, and the lit windows round it
    'garden-drop': { secs: 6.0, fov: 54,
      pos: () => [[27, 55, -39.5], [25, 45, -44], [23.4, 35.5, -46.2], [22.4, 27, -46.5]],
      look: [[20.4, 24, -46.8], [18, 24, -46.6], [14, 25, -46.4], [7, 26, -46.4]] },
    // from behind the house, up the slates, and the court and the glen open below
    'back-rise': { secs: 6.6, fov: 58,
      pos: () => [[-30, 32, -116], [-22, 42, -98], [-11, 54, -80], [-3, 60, -64]],
      look: [[-4, 34, -62], [0, 40, -40], [2, 34, 4], [8, 27, 50]] },
    'gate-crane': { secs: 6.0, fov: 50, calm: true,
      pos: () => [[2.1, 23.9, 60], [2.0, 27.5, 57.5], [1.2, 37, 54], [0, 46, 51]],
      look: [[-0.6, 26, 38], [-0.4, 29, 20], [0, 31, -20], [0, 32, -36]] },
    // the hearth on the terrace, lit, and the loch black behind it
    'fire-descend': { secs: 6.6, fov: 48, calm: true, fire: true,
      pos: () => [[35, 33, -26], [37.4, 25.5, -21], [40, 19.4, -15.5], [42.6, 16.3, -12]],
      look: [[48, 15, -8], [48.6, 15, -8], [52, 14.8, -7], [60, 13.6, -4]] },
  };

  /* ================= Claudia, walking =================
     A walk is a place and a way through it; a take is one camera on it.
     `hours`: where the light works. `ends` says the take can hold her
     last line — she slows, stops and turns to it — and `opens` that a
     film can start on it. */
  const WALKS = {
    // out of the door, down the carpet between the braziers, the house behind her
    carpet:   { path: [[0, -11], [0, -4], [0, 6], [0, 18]], wet: true,
      takes: { lead: { cam: 'lead', side: 1 }, low: { cam: 'low', side: 1, at: 5.6, out: .8 },
               lens: { cam: 'lens', from: [-1.2, 1.9, 34], wide: 4.2, ends: true }, close: { cam: 'close', side: -1, ends: true } } },
    // out through the gatehouse and along the causeway
    causeway: { path: [[0, 41], [0, 50], [0, 60], [0, 68]], wet: true,
      takes: { lead: { cam: 'lead', side: -1 }, quarter: { cam: 'quarter', side: 1 },
               lens: { cam: 'lens', from: [0.9, 1.7, 84], wide: 3.6, ends: true }, crane: { cam: 'crane', side: 1, ends: true } } },
    // down the lantern path from the court, the glen beyond
    lanterns: { path: 'footpath', dark: true, wet: true,
      takes: { lead: { cam: 'lead', side: 1, d: 3.0 }, over: { cam: 'over', side: -1 }, close: { cam: 'close', side: 1, ends: true } } },
    // round the edge of the fire terrace, the loch behind her
    terrace:  { path: [[52.6, 1.2], [49.4, -2.6], [45, -7.4], [40.4, -13]],
      takes: { side: { cam: 'side', side: 1, d: 3.6 }, lead: { cam: 'lead', side: 1 }, close: { cam: 'close', side: 1, ends: true },
               crane: { cam: 'crane', side: 1, ends: true } } },
    // past the fire itself, and she stops with it burning behind her
    hearth:   { path: [[45.4, -0.6], [44.4, -4.6], [43.4, -8.4], [41.6, -12.6]], only: 'finale', mark: 9.4,
      takes: { side: { cam: 'side', side: 1, d: 2.9 }, quarter: { cam: 'quarter', side: 1 }, lens: { cam: 'lens', from: [39.2, 1.5, -12.9], wide: 2.9, ends: true } } },
    // over the grass in front of the west gable
    lawn:     { path: [[-17, -15.5], [-14.5, -8], [-11, 0], [-8, 9]],
      takes: { lead: { cam: 'lead', side: -1 }, side: { cam: 'side', side: -1, d: 3.4 },
               crane: { cam: 'crane', side: 1, ends: true }, close: { cam: 'close', side: 1, ends: true } } },
    // out from under the porch
    porch:    { path: [[0, -29.4], [0, -25], [0, -18], [0, -8]], wet: true, dark: true,
      takes: { through: { cam: 'fixed', from: [2.4, 1.5, -15.5], fov: 21 }, lead: { cam: 'lead', side: 1 }, crane: { cam: 'crane', side: -1, ends: true } } },
    // down through the glen to the water's edge, the castle up behind her
    shore:    { path: [[72, 29], [78, 35], [84, 41], [90, 46]], bright: true,
      takes: { side: { cam: 'side', side: -1, d: 3.8 }, lead: { cam: 'lead', side: -1 }, low: { cam: 'low', side: -1, at: 7 },
               close: { cam: 'close', side: -1, eye: .8, ends: true } } },
    // the drive, deep in the pines
    wood:     { path: 'drive',
      takes: { lead: { cam: 'lead', side: 1 }, low: { cam: 'low', side: -1, at: 7.5 }, crane: { cam: 'crane', side: 1, ends: true },
               away: { cam: 'away', side: 1, tail: true } } },
    // the walled garden between the two wings
    garden:   { path: [[30.1, -46.4], [28, -46.4], [26, -46.4], [23.4, -46.4]], slow: 0.58, wet: true,
      takes: { over: { cam: 'over', side: -1 }, lead: { cam: 'lead', side: 1, d: 2.7 }, close: { cam: 'close', side: -1, ends: true } } },
    // going home: up the causeway to the lit gate, away from us
    homeward: { path: [[0, 72], [0, 64], [0, 54], [0, 42]], wet: true,
      takes: { lead: { cam: 'lead', side: 1 }, close: { cam: 'close', side: -1, ends: true }, away: { cam: 'away', side: -1, tail: true } } },
  };

  /* ================= the edit ================= */

  /* What hour it is outside on the way into each room. The way into the
     night is filmed as it falls: the first shot at dusk, the rest dark. */
  const HOURS = { tasks: ['morning'], night: ['dusk', 'night'], breakfast: ['dawn'], table: ['day'], finale: ['night'] };
  const SLOTS = ['tasks', 'night', 'breakfast', 'table', 'finale'];
  const CAP = 18;                 // seconds a film may run, whoever is talking
  const SPEED = 1.02;             // her walk, metres a second

  // about how long she takes to say it, before anybody has said it
  const saying = (text) => 0.45 + String(text || '').length * 0.062;

  function mix(seed, n) {
    let h = Math.imul((seed ^ 0x5157a) >>> 0, 0x9e3779b1) ^ Math.imul(n + 11, 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    return ((h ^ (h >>> 15)) >>> 0) || 1;
  }
  /* A deck that is dealt until it is empty and then shuffled again. The
     card asked for may be fussy (`ok`): the first that will do is taken
     out of turn and the rest keep their places. */
  function deck(names, rng, gap) {
    let left = [];
    const shuffled = () => {
      const a = names.slice();
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    };
    const past = [];                       // a new shuffle must not open on what the last one closed with
    return (fits) => {
      const ok = (n) => past.indexOf(n) < 0 && fits(n);
      const take = (n) => { past.push(n); if (past.length > gap) past.shift(); return n; };
      for (let go = 0; go < 2; go++) {
        const i = left.findIndex(ok);
        if (i >= 0) return take(left.splice(i, 1)[0]);
        left = left.concat(shuffled().filter(n => left.indexOf(n) < 0));
      }
      return take(names.find(fits) || names[0]);
    };
  }

  /* Which film this is. Everything that varies is drawn by walking the
     running order from the first morning to here, whether or not this
     browser was in the room for all of it: a player who joined on day
     three gets the film everybody else gets. */
  function plan(to, o = {}) {
    if (!HOURS[to]) return null;
    const seed = (o.seed | 0) || 1, day = Math.max(0, Math.min(40, o.day | 0));
    const rng = U.makeRng(mix(seed, 1));
    const fly = deck(Object.keys(DRONES), rng, 4), walk = deck(Object.keys(WALKS), rng, 2);
    const last = {};                       // the takes a walk was last filmed with
    let mute = true, film = null;          // she always speaks in the first film of a game
    for (let d = 0; d <= day; d++) {
      for (const slot of SLOTS) {
        if (slot === 'finale' && !(to === 'finale' && d === day)) continue;
        const hours = HOURS[slot], dark = hours.indexOf('night') >= 0, opening = hours[0];
        const wx = typeof Weather !== 'undefined'
          ? (slot === 'finale' ? Weather.forFinale(seed, d) : Weather.forDay(seed, d)) : 'clear';
        const wet = wx === 'rain' || wx === 'storm';
        const usable = (hour, fire) => (n) => {
          const s = DRONES[n];
          if (s.fire) return !!fire && slot === 'finale';
          if (s.after && hour !== 'night' && hour !== 'dusk') return false;
          return !(s.day && (hour === 'night' || wx === 'fog'));
        };
        const quiet = !mute && slot !== 'finale' && rng() < 0.46;
        mute = quiet;
        const f = { to: slot, day: d, weather: wx, kind: quiet ? 'drone' : 'claudia', shots: [] };
        if (quiet) {
          const closing = hours[hours.length - 1];
          const a = fly(usable(opening));
          if (DRONES[a].oner) f.shots.push({ drone: a, hour: closing, secs: 8.4 });
          else {
            f.shots.push({ drone: a, hour: opening, secs: 4.5 });
            f.shots.push({ drone: fly(n => usable(closing)(n) && !DRONES[n].oner), hour: closing, secs: 4.6, join: opening === closing ? 'dissolve' : 'fade' });
          }
          f.secs = f.shots.reduce((n, s) => n + s.secs, 0);
        } else {
          const w = slot === 'finale' ? 'hearth'
            : walk(n => { const p = WALKS[n]; return !p.only && !(wet && !p.wet) && !(p.dark && !dark) && !(p.bright && dark); });
          const T = WALKS[w].takes, was = last[w] || [];
          const pick = (ok) => {
            const all = Object.keys(T).filter(k => ok(T[k]));
            const fresh = all.filter(k => was.indexOf(k) < 0);
            const from = fresh.length ? fresh : all;
            return from[Math.floor(rng() * from.length)];
          };
          const hour = hours[hours.length - 1];
          f.shots.push({ drone: fly(usable(opening, true)), hour: opening });
          const a = pick(t => !t.ends && !t.tail), b = pick(t => t.ends);
          f.shots.push({ walk: w, take: a, hour, join: opening === hour ? 'cut' : 'fade' });
          f.shots.push({ walk: w, take: b, hour });
          const tail = Object.keys(T).find(k => T[k].tail);
          if (tail && rng() < 0.7) f.shots.push({ walk: w, take: tail, hour, tail: true });
          last[w] = [a, b];
          f.prop = wet ? 'umbrella' : dark ? 'lantern' : null;
          f.secs = 13;
        }
        f.fire = slot === 'finale';
        if (slot === to && d === day) film = f;
      }
    }
    return film;
  }

  /* Her words, and how the film is cut round them. The drone gets three
     and a half seconds to itself; if she has a lot to say, the first of
     it is said over the drone. Everything but her last sentence belongs
     to the first camera, and the last to the one she stops for. */
  function script(film, lines) {
    if (film.kind !== 'claudia') return film;
    const said = (lines || []).map(l => String((l && l.text) || '').trim()).filter(Boolean).slice(0, 4);
    if (!said.length) said.push('');
    const total = said.reduce((n, t) => n + saying(t), 0);
    const tail = film.shots.find(s => s.tail);
    let over = said.length > 2 && total > 8.5 ? [said.shift()] : [];
    const final = said.pop(), body = said;
    const shots = film.shots.filter(s => !s.tail || total < 8.5);
    const [air, first, close] = shots;
    air.secs = over.length ? Math.max(3.4, 1.4 + saying(over[0])) : total > 8 ? 3.0 : 3.6;
    air.say = over.join(' '); air.wait = 1.1;
    first.say = body.join(' '); first.wait = 0.5;
    first.secs = body.length ? 0.5 + saying(first.say) + 0.3 : 1.8;
    close.say = final; close.wait = body.length ? 0.15 : 0.5;
    close.secs = close.wait + saying(final) + (tail && shots.includes(tail) ? 0.5 : 1.2);
    if (shots.includes(tail)) tail.secs = 2.8;
    return Object.assign({}, film, { shots, secs: Math.min(CAP, shots.reduce((n, s) => n + s.secs, 0)) });
  }

  // what she says if nobody has written her anything for this
  const SPARE = {
    tasks: ['A new day.', 'The castle is awake. So is somebody else.'],
    night: ['The light goes quickly up here.', 'Lock your doors.'],
    breakfast: ['Morning.', 'I wonder who will come down for it.'],
    table: ['They have had all day to think.', 'Now they have to say it.'],
    finale: ['One fire.', 'And nowhere left to hide.'],
  };
  function words(to, state, seed) {
    try {
      if (typeof ClaudiaLines !== 'undefined' && typeof ClaudiaLines.vista === 'function') {
        const l = ClaudiaLines.vista(to, state, seed);
        if (l && l.length) return l;
      }
    } catch (e) { console.warn('vista: no lines', e); }
    return SPARE[to].map(text => ({ text }));
  }

  /* ================= the light =================
     One rig for every hour — the same number of lamps, only different
     colours — so changing the hour at a cut never compiles a shader. */
  const LIGHT = {
    dawn: { night: false, windows: '#ffbe78', dim: '#8a6a55', lamps: .9, sky: { id: 'estate-dawn', zenith: '#3a5b94', middle: '#b99ab4', horizon: '#ffc99c',
        fog: '#d6b9b4', glow: '#ff9d58', sunDir: [.86, .2, .34], sunScale: 1500, sunInner: 'rgba(255,238,206,.95)', sunOuter: 'rgba(255,170,104,.34)',
        cloudLight: .82, bird: '#3a3140', starCount: 0 },
      fog: [120, 1500], sun: ['#ffc08a', 2.0], rim: ['#9db4ea', .55], hemi: ['#d9cbe4', '#6f6a5e', .72], amb: ['#c3a9b8', .3],
      fill: ['#ffd9b8', .5, [8, 10, 20]], sky2: ['#ffe2c6', '#7f8a5a', .32], ridge: '#f0cfd2', water: '#a37f8b', mist: ['#ffe3cf', 1.0] },
    morning: { night: false, lamps: .15, sky: { id: 'estate-morning', zenith: '#2f6cae', middle: '#86bfe2', horizon: '#ffe9cc', fog: '#cfdfe6', glow: '#ffdf9e',
        sunDir: [.62, .36, .62], sunScale: 1200, sunInner: 'rgba(255,251,236,.95)', sunOuter: 'rgba(255,238,196,.26)', cloudLight: 1, starCount: 0 },
      fog: [330, 2600], sun: ['#fff0d2', 2.0], rim: ['#b3d6f4', .5], hemi: ['#d7ecff', '#69795c', .95], amb: ['#cfe0ee', .3],
      fill: ['#fff4e0', .7, [8, 16, 20]], sky2: ['#fff9e6', '#8fc25e', .55], ridge: '#ffffff', water: '#5f8ca8', mist: ['#ffffff', .5] },
    day: { night: false, lamps: .15, sky: { id: 'estate-golden', zenith: '#2d6297', middle: '#77b0d9', horizon: '#ffe0bc', fog: '#c1d5de', glow: '#ffda96',
        sunDir: [-.78, .36, .5], sunScale: 1250, sunInner: 'rgba(255,251,236,.95)', sunOuter: 'rgba(255,238,196,.26)', cloudLight: 1, starCount: 0 },
      fog: [380, 2900], sun: ['#ffe2b0', 2.1], rim: ['#a9c8f0', .5], hemi: ['#cfe4fb', '#6b7a55', .92], amb: ['#c6d6e6', .3],
      fill: ['#fff1da', .7, [8, 16, 20]], sky2: ['#fff6df', '#8fc25e', .5], ridge: '#fff6ea', water: '#5f8ca8', mist: ['#ffffff', .25] },
    dusk: { night: true, lamps: 2.2, sky: { id: 'estate-dusk', zenith: '#1c2c58', middle: '#6c5f92', horizon: '#ff9f6a', fog: '#8d7690', glow: '#ff7a3c',
        sunDir: [-.9, .15, -.36], sunScale: 1500, sunInner: 'rgba(255,214,160,.95)', sunOuter: 'rgba(255,120,70,.34)', cloudLight: .5, bird: '#241d30', starCount: 260 },
      fog: [170, 1900], sun: ['#ff9a62', 1.05], rim: ['#6f86d6', .75], hemi: ['#7d86bd', '#3f3c48', .85], amb: ['#7a6f9a', .42],
      fill: ['#ffb27a', .5, [2, -3, 20]], sky2: ['#b08fae', '#3f4a4a', .32], ridge: '#a98fb4', water: '#5f5579', mist: ['#c9a6b8', .8] },
    night: { night: true, lamps: 2.6, sky: { id: 'estate-night', zenith: '#081228', middle: '#152848', horizon: '#33496b', fog: '#1d2c44', glow: '#6d8bc0',
        sunDir: [.52, .42, -.62], sunScale: 760, sunInner: 'rgba(232,242,255,1)', sunOuter: 'rgba(140,178,236,.24)', cloudLight: .13, starCount: 1700 },
      fog: [120, 1500], sun: ['#a9c4ff', .78], rim: ['#5878c4', .5], hemi: ['#5674b4', '#18222f', .74], amb: ['#6278ac', .4],
      fill: ['#ffd4a0', .5, [1, -2.6, 20]], sky2: ['#3c5890', '#131f30', .34], ridge: '#5f78a8', water: '#33507c', mist: ['#7f9ccc', .75] },
  };
  // the day's weather, over the hour
  const WEATHER = {
    clear: { sun: 1, sky: 0, fog: 1, mist: 1 }, overcast: { sun: .55, sky: .45, fog: .8, mist: 1 }, fog: { sun: .5, sky: .5, fog: .26, mist: 2.1 },
    rain: { sun: .42, sky: .8, fog: .5, mist: 1.5 }, storm: { sun: .3, sky: .92, fog: .42, mist: 1.6 },
  };

  /* ================= the place ================= */

  let shell = null;          // the outside of the ground floor: kept from film to film
  const still = () => { const s = GameState.data.settings; return !!s.reducedMotion; };
  const smooth = (t) => { t = U.clamp(t, 0, 1); return t * t * (3 - 2 * t); };

  function softTexture(draw, w = 128, h = 128) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const haloMap = () => softTexture((g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(.12, 'rgba(255,255,255,.42)');
    r.addColorStop(.4, 'rgba(255,255,255,.11)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  });
  const mistMap = () => softTexture((g, w, h) => {
    const rng = U.makeRng(5);
    for (let i = 0; i < 46; i++) {
      const x = w * (.16 + rng() * .68), y = h * (.36 + rng() * .3), r = h * (.13 + rng() * .2);
      const k = g.createRadialGradient(x, y, 0, x, y, r);
      k.addColorStop(0, 'rgba(255,255,255,.13)'); k.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = k; g.fillRect(0, 0, w, h);
    }
  }, 256, 128);
  const shadowMap = () => softTexture((g) => {
    const r = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    r.addColorStop(0, 'rgba(8,6,12,.8)'); r.addColorStop(.35, 'rgba(8,6,12,.42)'); r.addColorStop(1, 'rgba(8,6,12,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  });

  // the middle of every box in a merged mesh of boxes: 36 corners each
  function boxCentres(mesh, m = 1) {
    const p = mesh.geometry.attributes.position, out = [];
    for (let i = 0; i + 35 < p.count; i += 36 * m) {
      let x = 0, y = 0, z = 0;
      for (let k = 0; k < 36; k++) { x += p.getX(i + k); y += p.getY(i + k); z += p.getZ(i + k); }
      out.push([x / 36, y / 36, z / 36]);
    }
    return out;
  }

  /* The glasshouse roof is in with the window panes. Lit like a window
     it is a slab of orange, so it gets a mesh and a paint of its own. */
  function splitRoof(g) {
    const pane = g.getObjectByName('glass');
    if (!pane) return;
    const A = pane.geometry.attributes, wall = [], top = [];
    for (let i = 0; i < A.position.count; i += 3) (Math.abs(A.normal.getY(i)) > .12 ? top : wall).push(i, i + 1, i + 2);
    if (!top.length) return;
    const pick = (list) => {
      const out = new THREE.BufferGeometry();
      for (const k of ['position', 'normal', 'uv']) {
        const n = A[k].itemSize, a = new Float32Array(list.length * n);
        list.forEach((v, i) => { for (let c = 0; c < n; c++) a[i * n + c] = A[k].array[v * n + c]; });
        out.setAttribute(k, new THREE.BufferAttribute(a, n));
      }
      return out;
    };
    const roof = new THREE.Mesh(pick(top), pane.material.clone());
    roof.name = 'glass-roof'; pane.parent.add(roof);
    const old = pane.geometry; pane.geometry = pick(wall); old.dispose();
  }

  function world(o) {
    const low = GameState.data.settings.quality === 'low';
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(46, 1, 0.12, 24000);
    scene.add(camera);
    // the grounds: the castle's own if it has any to lend
    const lent = CastleInterior.takeGrounds ? CastleInterior.takeGrounds(o.seed) : null;
    const land = lent || Estate.build(scene, { seed: o.seed, rooms: true, night: false });
    if (lent) scene.add(land.group);
    land.group.position.set(0, 0, 0);
    const key = GameState.data.settings.quality;
    if (shell && shell.key !== key) forget();
    if (!shell) {
      const g = new THREE.Group();
      CastleInterior.build(g, { shell: true, hour: 'golden' });
      shell = { key, group: g };
      splitRoof(g);
    }
    land.group.add(shell.group);

    const mine = new THREE.Group();              // everything here that is the film's own
    mine.name = 'vista'; scene.add(mine);

    // what the hour repaints
    const named = {}, lamps = [];
    let lampMesh = null, terrain = null;
    land.group.traverse(n => {
      if (n.name) named[n.name] = n;
      if (n.isMesh && n.material && n.material.isMeshBasicMaterial && !n.name && n.material.color.getHexString() === 'ffd497') lampMesh = n;
    });
    land.group.children.forEach(n => { if (n.isPointLight) lamps.push(n); });
    terrain = named['estate-terrain'];
    const lampHome = lamps.map(l => ({ p: l.position.clone(), c: l.color.clone(), d: l.distance }));
    const pane = shell.group.getObjectByName('glass'), glassRoof = shell.group.getObjectByName('glass-roof');

    // glow round every lantern and lit window: one draw call each
    const halo = haloMap();
    const points = (list, size, colour) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([].concat(...list), 3));
      const m = new THREE.PointsMaterial({ map: halo, size, color: colour, transparent: true, depthWrite: false,
        blending: THREE.AdditiveBlending, fog: false });
      const p = new THREE.Points(g, m);
      p.frustumCulled = false; mine.add(p);
      return p;
    };
    const lampAt = lampMesh ? boxCentres(lampMesh) : [];
    const lampGlow = points(lampAt.length ? lampAt : [[0, -99, 0]], 4.6, '#ffb464');
    const glass = named['ardross-glass'] ? boxCentres(named['ardross-glass']) : [];
    const paneGlow = points(glass.length ? glass : [[0, -99, 0]], 4.4, '#ff9d45');

    // mist lying on the water, the drive and the grass
    const mist = [];
    if (!low) {
      const map = mistMap(), rng = U.makeRng(91);
      const spots = [[150, 4, 90, 90], [120, 4, 150, 80], [180, 5, 180, 110], [104, 5, 60, 60], [140, 4, 40, 80], [98, 6, 200, 70],
        [-70, 21, 170, 46], [-46, 22, 128, 40], [-84, 20, 140, 50], [-22, 23, 104, 34], [-60, 24, 20, 44], [-70, 23, -20, 50], [58, 34, 60, 46],
        [18, 24, 92, 40], [-20, 12, 220, 60], [86, 9, 10, 42], [30, 24.6, 60, 30], [-34, 25, 60, 34]];
      for (const [x, y, z, w] of spots) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, opacity: 0, depthWrite: false }));
        s.position.set(x, y, z); s.scale.set(w, w * .24, 1); s.material.rotation = (rng() - .5) * .06;
        s.userData = { x, w, k: .55 + rng() * .5, v: .25 + rng() * .5 };
        mine.add(s); mist.push(s);
      }
    }

    // her fire, when it is the last night
    let fire = null;
    if (o.fire) {
      fire = EstateFire.build({ light: 3 });
      if (fire.userData.light && fire.userData.light.parent) fire.userData.light.parent.remove(fire.userData.light);
      const T = EstateLayout.terrace;
      fire.position.set(T.x, T.y + .06, T.z); fire.scale.set(1.9, 2.3, 1.9); mine.add(fire);
      fire.userData.glow = points([[T.x, T.y + 1.4, T.z]], 13, '#ff7d2e');
    }

    // one lamp rig, whatever the hour
    const rig = { sun: new THREE.DirectionalLight(), rim: new THREE.DirectionalLight(), fill: new THREE.DirectionalLight(),
                  hemi: new THREE.HemisphereLight(), sky2: new THREE.HemisphereLight(), amb: new THREE.AmbientLight() };
    Object.values(rig).forEach(l => scene.add(l));
    scene.fog = new THREE.Fog('#ffffff', 100, 1000);

    const wetOut = o.weather === 'rain' || o.weather === 'storm';
    let rain = null, hour = null, L = LIGHT.day, W = WEATHER[o.weather] || WEATHER.clear, mistK = 0;
    const grey = new THREE.Color();
    // a colour with the day's weather washed through it
    const washed = (hex, k, dark) => grey.set(hex).lerp(new THREE.Color(dark ? '#232d3c' : '#98a4ad'), k).getStyle();

    function setHour(id) {
      if (hour === id) return;
      hour = id; L = LIGHT[id] || LIGHT.day;
      const dark = id === 'night', s = L.sky, k = W.sky;
      Sky.setPreset(Object.assign({}, s, { zenith: washed(s.zenith, k, dark || id === 'dusk'), middle: washed(s.middle, k * .9, dark), horizon: washed(s.horizon, k * .7, dark),
        fog: washed(s.fog, k * .6, dark), glow: washed(s.glow, k, dark), cloudLight: s.cloudLight * (1 - .45 * k),
        sunScale: s.sunScale * (1 - .7 * k), starCount: k > .2 ? 0 : s.starCount }));
      Sky.build(scene, U.makeRng(o.seed + 17), { birds: !dark && !wetOut });
      // the sun goes behind the hills and the towers here, not in front of them
      for (const n of scene.children) if (n.isSprite && n.renderOrder === -999) n.material.depthTest = true;
      scene.fog.color.set(Sky.PALETTE.fog);
      scene.fog.near = L.fog[0] * W.fog; scene.fog.far = L.fog[1] * (.35 + .65 * W.fog);
      const paint = (l, [c, i]) => { l.color.set(c); l.intensity = i; };
      paint(rig.sun, L.sun); rig.sun.intensity *= W.sun; rig.sun.position.copy(Sky.SUN_DIR).multiplyScalar(300);
      paint(rig.rim, L.rim); rig.rim.position.set(-Sky.SUN_DIR.x * 240, 120, -Sky.SUN_DIR.z * 240);
      paint(rig.fill, L.fill); rig.fill.position.set(...L.fill[2]);
      for (const [l, v] of [[rig.hemi, L.hemi], [rig.sky2, L.sky2]]) { l.color.set(v[0]); l.groundColor.set(v[1]); l.intensity = v[2]; }
      paint(rig.amb, L.amb);
      land.setNight(L.night);
      if (L.windows) { named['ardross-glass'].material.color.set(L.windows); named['ardross-dark'].material.color.set(L.dim); }
      for (let i = 0; i < 3; i++) if (named['glen-ridge-' + i]) named['glen-ridge-' + i].material.color.set(L.ridge);
      if (land.water) land.water.color.set(L.water);
      lamps.forEach(l => { l.intensity = L.lamps; });
      const lit = L.night || L.windows;
      if (pane) {
        pane.material.color.set(lit ? '#ffb765' : '#8fa3b4');
        pane.material.opacity = L.night ? .82 : lit ? .5 : .42;
      }
      if (glassRoof) { glassRoof.material.color.set(L.night ? '#a87a4c' : '#a9bac6'); glassRoof.material.opacity = L.night ? .2 : .34; }
      lampGlow.material.opacity = L.night ? .85 : lit ? .5 : 0;
      paneGlow.material.opacity = L.night ? .34 : lit ? .16 : 0;
      lampGlow.visible = paneGlow.visible = !!lit;
      mist.forEach(m => m.material.color.set(L.mist[0]));
      mistK = L.mist[1] * W.mist;
      if (rain) { mine.remove(rain.object); rain.object.geometry.dispose(); rain.object.material.dispose(); rain = null; }
      if (wetOut) {
        rain = Weather.rain(L.night ? { color: '#8e9cb4', opacity: .3 } : { color: '#c4cfdc', opacity: .32 });
        if (rain) mine.add(rain.object);
      }
    }

    /* The ground under her feet: the stone where there is stone (its
       heights are the ones in estate.js), the terrain mesh itself
       everywhere else — the smooth height it is made from can be off by
       a hand's breadth, and that is a hand's breadth of daylight under
       a shoe. */
    let sampler = null;
    if (terrain) {
      const p = terrain.geometry.attributes.position, xs = [], zs = [];
      for (let i = 0; i < p.count && (i === 0 || p.getX(i) > xs[xs.length - 1]); i++) xs.push(p.getX(i));
      for (let i = 0; i < p.count; i += xs.length) zs.push(p.getZ(i));
      sampler = Highlands.groundSampler(xs, zs, p.array);
    }
    const F = EstateLayout.footpath, T = EstateLayout.terrace;
    function floorAt(x, z) {
      if (Math.hypot(x - T.x, z - T.z) < T.radius) return T.y + .055;
      const onPath = F.nearest(x, z, 2.2);
      if (onPath.distance < 2.05 && x > F.gate.x - .6) return onPath.y + .03;
      if (Math.abs(x) < 22.6 && z > -31 && z < 30.6) {
        let y = FLOORED + .09;
        if (Math.abs(x) < 3.85 && z < -4) y = FLOORED + .115;
        if (Math.abs(x) < 1.4 && z < -3.2 && z > -18.2) y = FLOORED + .122;
        if (Math.hypot(x, z + 2.17) < 2.34) y = FLOORED + .131;
        if (x > -22.5 && x < -6 && ((z > -18 && z < 1) || z > 7)) y = FLOORED + .113;
        const r = EstateLayout.route.nearest(x, z);
        return r.distance < 2.4 ? Math.max(y, r.y + .13) : y;
      }
      if (x > 9 && x < 31 && z > -51.3 && z < -41.5) return FLOORED + .07;
      const r = EstateLayout.route.nearest(x, z);
      if (r.distance < 2.4) return r.y + .13;
      return sampler ? sampler(x, z) : EstateLayout.heightAt(x, z);
    }

    let t = 0;
    function update(dt) {
      t += dt;
      land.update(dt, camera.position, t);
      Sky.update(dt, camera.position, t);
      if (rain) rain.update(Math.min(dt, .1), camera.position);
      for (const m of mist) {
        const u = m.userData;
        m.position.x = u.x + Math.sin(t * .05 * u.v + u.x) * u.w * .12;
        const d = m.position.distanceTo(camera.position);
        // never a wall of it in the lens
        m.material.opacity = .34 * u.k * mistK * U.smoothstep(u.w * .22, u.w * .8, d);
        m.visible = m.material.opacity > .004;
      }
      if (fire) {
        EstateFire.update(fire, t, 1.5);
        fire.userData.glow.material.opacity = .5 + .06 * Math.sin(t * 9) + .05 * Math.sin(t * 13.7);
      }
    }

    function dispose() {
      lamps.forEach((l, i) => { l.position.copy(lampHome[i].p); l.color.copy(lampHome[i].c); l.distance = lampHome[i].d; });
      land.group.remove(shell.group);
      scene.remove(land.group);
      Engine.disposeObject(scene);
      land.setNight(false);
      if (CastleInterior.giveGrounds) CastleInterior.giveGrounds(land, o.seed); else land.dispose();
    }

    return { scene, camera, land, mine, lamps, rig, fire, floorAt, setHour, update, dispose, lent: !!lent,
             get hour() { return hour; }, get light() { return L; } };
  }

  function forget() {
    if (!shell) return;
    Engine.disposeObject(shell.group);
    shell = null;
  }

  /* ================= the drone's flight ================= */

  function spline(keys) { return new THREE.CatmullRomCurve3(keys.map(k => new THREE.Vector3(k[0], k[1], k[2])), false, 'centripetal'); }

  /* What a picture may do before it makes somebody ill: degrees turned a
     second, metres a second, and how many times its own height it may
     cover in one. And how far the horizon may tip, which is hardly. */
  const EASY = { turn: 14, speed: 17, flow: 3.2 }, LEAN = .03;

  function flight(id, secs) {
    const S = DRONES[id], pos = spline(S.pos());
    const ahead = S.look === 'ahead';
    const look = ahead ? null : spline(S.look);
    pos.arcLengthDivisions = 240;
    const len = pos.getLength();
    const aim = S.aim ? new THREE.Vector3(...S.aim) : null;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), v = new THREE.Vector3(), r = new THREE.Vector3();
    const P = (u, out) => pos.getPointAt(U.clamp(u, 0, 1), out);
    function place(u, out) {
      P(u, out.pos);
      if (ahead) {
        // eyes on where it is going, until there is a castle to look at
        P(Math.min(1, u + 20 / len), v);
        const w = smooth((u - .52) / .3);
        if (u + 20 / len > 1) v.addScaledVector(b.copy(v).sub(out.pos).normalize(), 6);
        out.look.copy(v).lerp(aim, w);
      } else look.getPoint(U.clamp(u, 0, 1), out.look);
      out.fov = S.fov;
      return out;
    }
    /* How long each part of the way takes. The pilot slows down for a
       turn and for anything close underneath, so nothing whips past and
       the picture never swings: the pace is whatever keeps both under
       what an eye can follow. Played shorter than that takes, it loses
       the start of the move, which is the half without the reveal in it;
       it is never flown faster. */
    const M = 200, cost = new Float64Array(M + 1), when = new Float64Array(M + 1);
    {
      const q = { pos: new THREE.Vector3(), look: new THREE.Vector3() }, was = new THREE.Vector3(), dir = new THREE.Vector3(), prev = new THREE.Vector3();
      for (let i = 0; i <= M; i++) {
        place(i / M, q); dir.copy(q.look).sub(q.pos).normalize();
        if (i) {
          const over = Math.max(1.5, q.pos.y - EstateLayout.heightAt(q.pos.x, q.pos.z));
          const pace = Math.min(EASY.speed, EASY.flow * over);
          cost[i] = Math.hypot(q.pos.distanceTo(was) / pace, dir.angleTo(prev) / D2R / EASY.turn);
        }
        was.copy(q.pos); prev.copy(dir);
      }
      cost[0] = cost[1];
      // slowing down is itself gradual
      for (let i = 1; i <= M; i++) {
        let sum = 0, n = 0;
        for (let k = -14; k <= 14; k++) { const w = 1 + Math.cos(Math.PI * k / 15), j = U.clamp(i + k, 1, M); sum += w * cost[j]; n += w; }
        when[i] = when[i - 1] + sum / n;
      }
    }
    const total = when[M], start = Math.max(0, total - secs), length = total - start;
    const at = (t) => {
      const u = U.clamp(t / secs, 0, 1), w = start + length * (u + (smooth(u) - u) * .3);
      let lo = 0, hi = M;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (when[m] <= w) lo = m; else hi = m; }
      return (lo + (w - when[lo]) / Math.max(1e-9, when[hi] - when[lo])) / M;
    };
    function raw(t, out) {
      const u = at(t);
      place(u, out);
      /* It leans into its turns, like anything that flies: from the
         sideways part of its real acceleration, looked at over half a
         second so that a key in the path is never a twitch. */
      out.roll = 0;
      if (S.fly) {
        const h = .4, dt2 = h * h;
        P(at(t - h), a); P(at(t + h), c); P(u, b);
        a.add(c).addScaledVector(b, -2).multiplyScalar(1 / dt2);
        v.copy(out.look).sub(out.pos).normalize();
        r.set(-v.z, 0, v.x).normalize();
        out.roll = U.clamp(a.dot(r) / 9.8 * .1, -LEAN, LEAN);
      }
      return out;
    }
    /* The keys are places, and a spline through them changes its mind at
       each one: small, but at this speed it reads as a twitch. So the
       flight is flown once here, thirty times a second, each sample
       averaged with a third of a second round it, and what is drawn is a
       curve through that. Off either end it carries straight on. */
    const HZ = 30, N = Math.max(2, Math.ceil(secs * HZ)), REACH = 10, F = 7;
    const line = new Float64Array((N + 1 + 2 * REACH) * F), p = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 0, roll: 0 };
    const row = (i) => (i + REACH) * F;
    for (let i = 0; i <= N; i++) {
      raw(i / N * secs, p);
      line.set([p.pos.x, p.pos.y, p.pos.z, p.look.x, p.look.y, p.look.z, p.roll], row(i));
    }
    for (let k = 1; k <= REACH; k++) for (let c2 = 0; c2 < F; c2++) {
      line[row(-k) + c2] = 2 * line[row(0) + c2] - line[row(Math.min(N, k)) + c2];
      line[row(N + k) + c2] = 2 * line[row(N) + c2] - line[row(Math.max(0, N - k)) + c2];
    }
    const flown = new Float64Array((N + 1) * F), W = 10;
    for (let i = 0; i <= N; i++) for (let c2 = 0; c2 < F; c2++) {
      let sum = 0, n = 0;
      for (let k = -W; k <= W; k++) { const w = 1 + Math.cos(Math.PI * k / (W + 1)); sum += w * line[row(i + k) + c2]; n += w; }
      flown[i * F + c2] = sum / n;
    }
    function pose(t, out) {
      const x = U.clamp(t / secs, 0, 1) * N, i = Math.min(N - 1, Math.floor(x)), f = x - i;
      const g = (c2) => {
        const y1 = flown[i * F + c2], y2 = flown[(i + 1) * F + c2];
        const y0 = i > 0 ? flown[(i - 1) * F + c2] : 2 * y1 - y2, y3 = i + 2 <= N ? flown[(i + 2) * F + c2] : 2 * y2 - y1;
        return y1 + .5 * f * (y2 - y0 + f * (2 * y0 - 5 * y1 + 4 * y2 - y3 + f * (3 * (y1 - y2) + y3 - y0)));
      };
      out.pos.set(g(0), g(1), g(2)); out.look.set(g(3), g(4), g(5));
      out.fov = S.fov; out.roll = S.fly ? g(6) : 0;
      return out;
    }
    return { pose, secs };
  }

  /* ================= her cameras ================= */

  const _v = () => new THREE.Vector3();

  /* The way through a place, by the metre. */
  function route(w, floorAt) {
    let pts;
    if (w.path === 'footpath') { pts = []; for (let s = 10.4; s <= 33; s += 1.9) { const p = EstateLayout.footpath.sample(s); pts.push([p.x, p.z]); } }
    else if (w.path === 'drive') { pts = []; for (let s = 214; s >= 186; s -= 3) { const p = EstateLayout.route.sample(s).position; pts.push([p.x, p.z]); } }
    else pts = w.path;
    const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal');
    const len = c.getLength(), end = _v(), dir = _v();
    /* Off either end it carries on in a straight line: a camera walking
       backwards in front of her may be off the path before she is. */
    const at = (s, out) => {
      const u = s / len;
      c.getPointAt(U.clamp(u, 0, 1), out);
      if (u < 0 || u > 1) { c.getTangentAt(u < 0 ? 0 : 1, dir); out.addScaledVector(dir, u < 0 ? s : s - len); }
      out.y = floorAt(out.x, out.z);
      return out;
    };
    /* The ground a camera rides on. Averaged over two metres either way
       and kept, because a step taken on a long lens is a jolt. */
    const G = .1, S0 = -8, M = Math.ceil((len + 24) / G), REACH = 20, ground = [], flat = [];
    for (let i = -REACH; i <= M + REACH; i++) ground.push(at(S0 + i * G, end).y);
    for (let i = 0; i <= M; i++) {
      let y = 0, n = 0;
      for (let k = -REACH; k <= REACH; k++) { const w = 1 + Math.cos(Math.PI * k / (REACH + 1)); y += w * ground[i + REACH + k]; n += w; }
      flat.push(y / n);
    }
    const level = (s) => { const x = U.clamp((s - S0) / G, 0, M - .001), i = Math.floor(x); return U.lerp(flat[i], flat[i + 1], x - i); };
    return { len, at, level, yaw: (s) => { at(s - .35, end); const x = end.x, z = end.z; at(s + .35, end); return Math.atan2(end.x - x, end.z - z); } };
  }

  /* Each camera is a function of her: where she is (`s` metres along),
     how far into the shot, and how nearly she has stopped (`stop`, 0 to
     1). It returns a pose. None of them moves on its own clock, so if
     she takes her time so do they. */
  const HEAD = 1.5;
  const CAMS = {
    // walking backwards in front of her
    lead(k, o, t, s, stop) {
      const d = (o.d || 3.1) - .5 * smooth(t / 7);
      k.at(s + d, k.pos); k.off(k.pos, s + d, .5 * o.side);
      k.pos.y = k.level(s + d) + 1.44;
      k.head(k.look, -.15, -.2 * o.side, s);
      return o.fov || 42;
    },
    // off her shoulder, a little ahead
    quarter(k, o, t, s) {
      k.at(s + 2.2, k.pos); k.off(k.pos, s + 2.2, 1.55 * o.side);
      k.pos.y = k.level(s + 2.2) + 1.5; k.head(k.look, -.12, -.24 * o.side, s);
      return 36;
    },
    // alongside, on a rail
    side(k, o, t, s) {
      const d = o.d || 3.2;
      k.at(s + 1.9, k.pos); k.off(k.pos, s + 1.9, d * o.side);
      k.pos.y = k.level(s) + 1.46; k.head(k.look, -.14, 0, s, .5);
      return 36;
    },
    // on the ground, as she comes past
    low(k, o, t, s) {
      const at = U.smoothMax(k.s0 + (o.at || 7), s + 2.2, 1.6);     // and never under her feet
      k.at(at, k.pos); k.off(k.pos, at, (o.out || 1.25) * o.side); k.pos.y = k.level(at) + .42 + .12 * smooth(t / 6);
      k.head(k.look, -.05, 0, s);
      return 42;
    },
    // a crane, high, letting her walk down into it
    over(k, o, t, s) {
      const e = smooth(t / 6.5);
      k.at(s + 4.9 - 1.5 * e, k.pos); k.off(k.pos, s + 4.9 - 1.5 * e, 1.5 * o.side);
      k.pos.y = k.level(s) + 4.3 - 2.3 * e; k.head(k.look, -.1, 0, s);
      return 40;
    },
    // a long way off on a long lens: she is small, the castle is not
    lens(k, o, t, s, stop) {
      const e = smooth(t / 9);
      k.pos.set(o.from[0] + .8 * e, k.floorAt(o.from[0], o.from[2]) + o.from[1], o.from[2]);
      k.head(k.look, -.12, 0, s);
      const d = k.pos.distanceTo(k.look);
      return 2 * Math.atan((o.wide * (1 - .3 * e)) / 2 / d) / D2R;
    },
    // a tripod where she will walk to
    fixed(k, o, t, s) {
      k.pos.set(o.from[0], k.floorAt(o.from[0], o.from[2]) + o.from[1], o.from[2]); k.pos.x -= .5 * smooth(t / 8);
      k.head(k.look, -.02, 0, s);
      return o.fov || 36;
    },
    // she stops and turns; it comes down and in until there is only her face
    crane(k, o, t, s, stop) {
      const e = smooth(t / 4.6);
      const d = 5.2 - 3.35 * e;
      k.at(k.mark + d * .8, k.pos); k.off(k.pos, k.mark + d * .8, (.75 + .5 * (1 - e)) * o.side);
      k.pos.y = k.level(k.mark) + U.lerp(3.7, 1.5, e); k.head(k.look, -.07, -.15 * o.side, s);
      return U.lerp(42, 33, e);
    },
    // close, and closer
    close(k, o, t, s, stop) {
      const e = smooth(t / 6);
      const d = 2.5 - .75 * e;
      k.at(k.mark + d * .88, k.pos); k.off(k.pos, k.mark + d * .88, d * .42 * o.side);
      k.pos.y = k.level(k.mark) + (o.eye || 1.48); k.head(k.look, -.08, -.17 * o.side, s);
      return 31;
    },
    // she has said it. She goes; we stay
    away(k, o, t, s) {
      const e = smooth(t / 5);
      k.at(k.s0 - 1.7, k.pos); k.off(k.pos, k.s0 - 1.7, .7 * o.side);
      k.pos.y += 1.5 + 1.5 * e; k.head(k.look, -.1 + .1 * e, 0, s, 1.5);
      return 40;
    },
  };

  /* ================= what she carries ================= */

  function lanternProp() {
    const g = new THREE.Group();
    const iron = new THREE.MeshStandardMaterial({ color: '#2b2723', roughness: .55, metalness: .5 });
    const lit = new THREE.MeshBasicMaterial({ color: '#ffd28a', fog: false });
    const add = (geo, m, y) => { const x = new THREE.Mesh(geo, m); x.position.y = y; g.add(x); return x; };
    add(new THREE.TorusGeometry(.055, .006, 6, 18, Math.PI), iron, -.055);
    add(new THREE.ConeGeometry(.075, .07, 6), iron, -.09);
    add(new THREE.CylinderGeometry(.044, .052, .15, 6), lit, -.2);
    add(new THREE.CylinderGeometry(.068, .072, .022, 6), iron, -.286);
    for (let i = 0; i < 6; i++) {
      const b = add(new THREE.BoxGeometry(.007, .17, .007), iron, -.2), a = i * Math.PI / 3;
      b.position.x = Math.cos(a) * .06; b.position.z = Math.sin(a) * .06;
    }
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloMap(), color: '#ffa24e', transparent: true, opacity: .8,
      depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    halo.scale.setScalar(1.15); halo.position.y = -.2; g.add(halo);
    return g;
  }
  function umbrellaProp() {
    const g = new THREE.Group();
    const cloth = new THREE.MeshStandardMaterial({ color: '#191a22', roughness: .7, side: THREE.DoubleSide });
    const wood = new THREE.MeshStandardMaterial({ color: '#5b3a22', roughness: .6 });
    const steel = new THREE.MeshStandardMaterial({ color: '#8b8f98', roughness: .35, metalness: .7 });
    // eight panels, each drawn in between its ribs
    const N = 48, M = 8, R = .56, pos = [], idx = [];
    for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
      const a = i / N * Math.PI * 2, v = j / M, rib = Math.abs(Math.cos(a * 4));
      const r = R * Math.sin(v * 1.32) / Math.sin(1.32) * (1 - .07 * (1 - rib) * v);
      pos.push(Math.cos(a) * r, .24 * Math.cos(v * 1.5) + .012 * (1 - rib) * v, Math.sin(a) * r);
      if (i && j) { const n = j * (N + 1) + i; idx.push(n - N - 2, n - 1, n - N - 1, n - N - 1, n - 1, n); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const top = new THREE.Mesh(geo, cloth); top.position.y = .62; g.add(top);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .96, 8), steel); shaft.position.y = .41; g.add(shaft);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(.013, .014, .16, 8), wood); grip.position.y = -.03; g.add(grip);
    return g;
  }

  /* ================= the scene ================= */

  class VistaScene {
    constructor(film, o = {}) {
      this.film = film; this.o = o;
      this.music = null; this.t = 0; this.shot = null; this.at = 0;
      this.pose = { pos: _v(), look: _v(), fov: 46, roll: 0 };
    }

    build() {
      const f = this.film;
      const w = this.w = world({ seed: this.o.seed, weather: f.weather, fire: f.fire });
      if (f.kind === 'claudia') this._cast();
      this._cut(0);
      this.update(0);
      return { scene: w.scene, camera: w.camera, after: (r) => this._after(r) };
    }

    _cast() {
      const f = this.film, w = this.w;
      const W = this.walk = WALKS[f.shots.find(s => s.walk).walk];
      const c = this.claudia = Figure.build({ palette: 'claudia', height: 1.74, hair: 'long' });
      EstateMaterials.fabric(c);
      w.mine.add(c);
      this.way = route(W, w.floorAt);
      this.s = .6; this.v = W.slow || SPEED; this.stopping = false; this.stop = 0; this.turn = 0;
      // the shadow she stands in: soft under her, and long away from a low sun
      const sh = this.shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ map: shadowMap(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      sh.scale.set(.85, 1, .85); w.mine.add(sh);
      if (f.prop) { this.prop = f.prop === 'umbrella' ? umbrellaProp() : lanternProp(); w.mine.add(this.prop); }
      if (f.prop === 'umbrella') { c.userData.holdWant = c.userData.holding = .74; }   // low enough to see her mouth
      const p = _v(), way = this.way;
      const kit = this.kit = {
        at: way.at, pos: this.pose.pos, look: this.pose.look, floorAt: w.floorAt, s0: 0, mark: 0,
        // sideways off the path, on her left (+1) or right
        off(v, s, d) { const y = way.yaw(s); v.x += Math.cos(y) * d; v.z -= Math.sin(y) * d; return v; },
        // the height of the ground, without its bumps or its steps
        level: way.level,
        // her face, and a little to one side of it, which is where a face goes in a frame
        head: (out, dy, dx, s, fwd = 0) => {
          way.at(s, p); const y = way.yaw(s);
          out.set(p.x + Math.sin(y) * fwd, kit.level(s) + HEAD + dy, p.z + Math.cos(y) * fwd);
          const ax = out.x - this.pose.pos.x, az = out.z - this.pose.pos.z, n = Math.hypot(ax, az) || 1;
          out.x += -az / n * dx; out.z += ax / n * dx;
        },
      };
      this._place(0);
    }

    // put her where the path says, and let the figure see how far it really went
    _place(dt) {
      const c = this.claudia, p = this.way.at(this.s, _v());
      c.position.copy(p);
      const ahead = this.way.yaw(this.s);
      let want = ahead;
      if (this.stopping && this.turn > 0) {
        const to = Math.atan2(this.pose.pos.x - p.x, this.pose.pos.z - p.z);
        want = ahead + U.wrapAngle(to - ahead) * .72 * this.turn;
      }
      c.rotation.y = dt ? U.angLerp(c.rotation.y, want, 1 - Math.exp(-3.4 * dt)) : want;
    }

    _cut(i) {
      const f = this.film, s = f.shots[i];
      if (!s) return;
      this.i = i; this.shot = s; this.at = 0;
      this.w.setHour(s.hour);
      this.fly = s.drone ? flight(s.drone, s.secs) : null;
      if (s.walk) {
        const T = this.walk.takes[s.take];
        this.take = T;
        if (T.ends) {
          // a stride or two more, and she is there
          this.stopping = true;
          this.kit.mark = Math.min(this.way.len - .1, this.s + (T.cam === 'lens' ? 2.6 : 1.15) * (this.walk.slow || 1));
        } else if (T.tail) {
          this.stopping = false; this.stop = 0; this.turn = 0;
          this.claudia.rotation.y = this.way.yaw(this.s);
          this.s += .9; this._place(0);
          this.claudia.userData.anim.lastPos = null;
        }
        // where she stops matters here: start her as far back as she has things to say
        if (this.walk.mark && !T.ends && !T.tail && !this.stopping) {
          this.s = U.clamp(this.walk.mark - 2.6 - s.secs * this.v, .6, this.walk.mark - 3); this._place(0);
          this.claudia.userData.anim.lastPos = null;
        }
        this.kit.s0 = this.s;
      }
      if (this.claudia) this.claudia.visible = this.shade.visible = !!s.walk;
      if (this.prop) this.prop.visible = !!s.walk;
      this._relight();
    }

    /* After dark she brings her own light: two of the estate's lamps are
       borrowed off their posts, one into the lantern in her hand and one
       held off camera for her face. No new lamps, so no new shaders. */
    _relight() {
      const w = this.w, l = w.lamps, dark = w.light.night && this.shot.walk;
      this.keyed = dark && l.length >= 3 ? { hand: l[l.length - 1], key: l[l.length - 2] } : null;
      if (this.film.fire && l.length >= 3) {
        const T = EstateLayout.terrace, h = l[0];
        h.position.set(T.x, T.y + 1.7, T.z); h.color.set('#ff9447'); h.distance = 26; h.userData.fire = true;
      }
    }

    setSpeaking(who) { if (this.claudia) Figure.setSpeaking(this.claudia, who === 'claudia'); }

    update(dt) {
      const w = this.w;
      if (!w) return;
      this.t += dt; this.at += dt;
      const pose = this.pose, s = this.shot;
      if (s.walk) this._walk(dt);
      pose.roll = 0;
      if (this.fly) this.fly.pose(Math.min(this.at, this.fly.secs), pose);
      else pose.fov = CAMS[this.take.cam](this.kit, this.take, this.at, this.s, this.stop);
      const calm = still();
      // a person is holding it, unless it is flying or on a tripod
      if (s.walk && !calm && !this.take.from) {
        const t = this.t;
        pose.pos.y += .006 * Math.sin(t * 1.3);
        pose.pos.x += .008 * Math.sin(t * .8 + 2); pose.pos.z += .008 * Math.sin(t * .7);
      }
      const cam = w.camera;
      cam.position.copy(pose.pos);
      cam.up.set(0, 1, 0);
      cam.lookAt(pose.look);
      if (pose.roll && !calm) cam.rotateZ(pose.roll);
      /* The frames are composed for a wide screen. On a phone held
         upright the lens opens until most of that width is still there. */
      const aspect = cam.aspect || 1.78;
      let v = pose.fov;
      if (aspect < 1.6) v = 2 * Math.atan(Math.tan(v * D2R / 2) * Math.pow(1.6 / aspect, .62)) / D2R;
      v = Math.min(88, v);
      if (Math.abs(cam.fov - v) > .001) { cam.fov = v; cam.updateProjectionMatrix(); }
      if (s.walk) this._dress(dt);
      if (this.film.fire && w.lamps.length >= 3) w.lamps[0].intensity = 34 + 4 * Math.sin(this.t * 9.1) + 3 * Math.sin(this.t * 14.3);
      w.update(dt);
    }

    _walk(dt) {
      const c = this.claudia, pace = this.walk.slow || SPEED;
      let want = pace;
      if (this.stopping) {
        // an even braking, all the way to nothing: a stop cut short shows in a close-up
        const left = Math.max(0, this.kit.mark - this.s), from = this.brake || (this.brake = Math.max(.3, left));
        want = left < .003 ? 0 : Math.min(pace, pace * Math.sqrt(left / from));
        this.v = Math.min(this.v, want);
      } else {
        this.brake = 0;
        // the end of the path is a place she comes to a halt at, not a wall
        want = Math.min(pace, pace * Math.sqrt(Math.max(0, this.way.len - .05 - this.s) / 1.1));
        this.v = Math.min(U.damp(this.v, want, 5, dt), want);
      }
      this.s += Math.min(this.v * dt, Math.max(0, (this.stopping ? this.kit.mark : this.way.len - .05) - this.s));
      if (this.stopping) { this.stop = 1 - this.v / pace; this.turn = Math.min(1, this.turn + dt * (this.stop > .3 ? .8 : 0)); }
      this._place(dt);
      Figure.setLocomotion(c, this.v, 0);
      // she talks to us, and between times she looks where she is going
      const A = c.userData.anim, said = this.shot.say || this.talking;
      if (this.take.tail || (!said && !this.stopping)) Figure.lookAt(c, this.way.at(this.s + 6, _v()));
      else Figure.lookAt(c, this.pose.pos, { pitch: true });
      A.talkNext = 9; A.fidgetNext = 9;             // still hands: the words are enough
      Figure.update(c, dt, this.t);
    }

    // what goes with her: detail, shadow, the thing in her hand, the light on her face
    _dress(dt) {
      const c = this.claudia, cam = this.w.camera, p = c.position;
      const d = cam.position.distanceTo(p) * Math.tan(cam.fov * D2R / 2) / Math.tan(23 * D2R);
      const eye = this._eye || (this._eye = { position: _v() });
      eye.position.copy(cam.position).sub(p).normalize().multiplyScalar(d).add(p);
      EstateMaterials.figureLOD(c, eye);
      const L = this.w.light, sun = Sky.SUN_DIR, flat = Math.hypot(sun.x, sun.z) || 1;
      const long = L.night ? 0 : U.clamp(flat / Math.max(.12, sun.y), 0, 4) * .42;
      this.shade.position.set(p.x - sun.x / flat * long * .8, p.y + .012, p.z - sun.z / flat * long * .8);
      this.shade.scale.set(.8, 1, .8 + long * 1.8);
      this.shade.rotation.y = Math.atan2(sun.x, sun.z);
      this.shade.material.opacity = L.night ? .8 : .72;
      if (this.prop) {
        const h = Figure.handAt(c, this._hand || (this._hand = _v()));
        const y = c.rotation.y;
        if (this.film.prop === 'umbrella') {
          this.prop.position.copy(h);
          this.prop.rotation.set(-.1, y, .16 + .02 * Math.sin(this.t * 1.3), 'YXZ');
        } else {
          this.prop.position.copy(h); this.prop.position.y -= .01;
          this.prop.rotation.set(.05 * Math.sin(this.t * 2.6), y, .05 * Math.sin(this.t * 1.9), 'YXZ');
        }
      }
      if (this.keyed) {
        const { hand, key } = this.keyed;
        if (this.prop && this.film.prop === 'lantern') hand.position.copy(this.prop.position).add(_v().set(Math.sin(c.rotation.y) * .1, -.1, Math.cos(c.rotation.y) * .1));
        else hand.position.set(p.x, p.y + 2.6, p.z);
        hand.color.set('#ffae5e'); hand.intensity = 1.5; hand.distance = 11;
        const to = _v().copy(cam.position).sub(p).setY(0).normalize();
        key.position.set(p.x + to.x * 1.7 + to.z * .8, p.y + 2.05, p.z + to.z * 1.7 - to.x * .8);
        key.color.set(this.film.fire ? '#ffb27a' : '#ffd0a0'); key.intensity = 2.1; key.distance = 7;
      }
    }

    /* ---- cutting ---- */

    /* A dissolve is the last frame of one shot, held over the first of
       the next as it fades: taken in the same breath as it was drawn, so
       the buffer is still there to copy. */
    _after(renderer) {
      if (!this.grab) return;
      const go = this.grab; this.grab = null;
      const el = stillFrame();
      if (el) {
        try {
          const c = renderer.domElement, k = Math.min(1, 1280 / c.width);
          el.width = Math.round(c.width * k); el.height = Math.round(c.height * k);
          el.getContext('2d').drawImage(c, 0, 0, el.width, el.height);
          el.style.transition = 'none'; el.style.opacity = '1'; void el.offsetWidth;
          el.style.transition = 'opacity .9s ease-in-out'; el.style.opacity = '0';
        } catch (e) { el.style.opacity = '0'; }
      }
      go();
    }

    async goTo(i) {
      const s = this.film.shots[i];
      if (!s || this.gone) return;
      if (s.join === 'fade') {
        black(true, 220); await Scenes.wait(.24);
        if (this.gone) return;
        this._cut(i); black(false, 360);
      } else if (s.join === 'dissolve') {
        await new Promise((resolve) => {
          // a tab in the background draws nothing: cut anyway
          const t = setTimeout(() => { this.grab = null; if (!this.gone) this._cut(i); resolve(); }, 250);
          this.grab = () => { clearTimeout(t); if (!this.gone) this._cut(i); resolve(); };
        });
      } else this._cut(i);
    }

    /* The film, as beats: every scripted word goes through `Scenes.run`,
       which is what keeps the AIs quiet until she has finished and what
       a teardown stops dead. */
    run() {
      const f = this.film, beats = [], t0 = Date.now();
      const say = f.shots.map(s => s.say).filter(Boolean);
      if (Voice.prefetch) say.slice(0, 2).forEach(t => Voice.prefetch(t));
      f.shots.forEach((s, i) => {
        if (i) beats.push({ then: () => this.goTo(i) });
        if (!s.say) { beats.push({ wait: s.secs }); return; }
        let from = 0;
        beats.push({ then: () => { from = Date.now(); }, wait: s.wait || .3 });
        beats.push({ line: { text: s.say, who: 'claudia', public: true }, hold: 0 });
        // a shot is as long as what is said in it, and never a flash
        beats.push({ then: () => Scenes.wait(Math.max(s.drone ? s.secs - (Date.now() - from) / 1000 : 0, i === f.shots.length - 1 ? 1.1 : .28)) });
      });
      return Promise.race([Scenes.run(beats, this),
        new Promise(r => { this._cap = setTimeout(() => r('cap'), Math.max(1000, CAP * 1000 - (Date.now() - t0))); })]);
    }

    dispose() {
      if (this.gone) return;
      this.gone = true;
      clearTimeout(this._cap);
      this.grab = null;
      if (this.music) { try { this.music.stop(); } catch (e) { console.warn(e); } this.music = null; }
      if (this.fx) { this.fx.stop(); this.fx = null; }
      if (typeof Input !== 'undefined') Input.setTouchMode('drive');
      if (this.claudia) { Figure.dispose(this.claudia); this.claudia = null; }
      if (this.w) { this.w.dispose(); this.w = null; }
      const el = stillFrame(true);
      if (el) el.style.opacity = '0';
      black(false, 0);
    }
  }

  /* ================= over the picture ================= */

  let root = null;
  function overlay() {
    if (root || typeof document === 'undefined') return root;
    root = document.getElementById('vista');
    if (root && !root.children.length) root.innerHTML = '<canvas class="vs-still"></canvas><div class="vs-lens"></div><div class="vs-black"></div>';
    return root;
  }
  const stillFrame = (only) => { const r = only ? root : overlay(); return r && r.querySelector ? r.querySelector('.vs-still') : null; };
  function black(on, ms) {
    const r = overlay(), el = r && r.querySelector ? r.querySelector('.vs-black') : null;
    if (!el || !el.style) return;
    el.style.transition = ms ? 'opacity ' + ms + 'ms ease' : 'none';
    el.style.opacity = on ? '1' : '0';
  }

  /* ================= playing one ================= */

  let slowest = 0, playing = null;

  const on = () => GameState.data.settings.films !== false;
  /* Worth it here? Only if it is wanted, there is an estate to stand on,
     and the last one did not take this machine half a minute to build. */
  function wanted(to) {
    if (!on() || !HOURS[to] || slowest > 6000) return false;
    if (typeof THREE === 'undefined' || typeof Estate === 'undefined' || typeof CastleInterior === 'undefined'
        || typeof document === 'undefined' || !document.getElementById('vista')) return false;
    if (document.hidden) return false;
    const mem = typeof navigator !== 'undefined' && navigator.deviceMemory;
    return !(mem && mem <= 2);
  }

  const sleep = (ms, signal) => new Promise((resolve) => {
    if (signal && signal.aborted) return resolve();
    const done = () => { clearTimeout(t); if (signal) signal.removeEventListener('abort', done); resolve(); };
    const t = setTimeout(done, ms);
    if (signal) signal.addEventListener('abort', done, { once: true });
  });

  /* Somebody who has asked for less motion gets the same film with the
     fast flying taken out of it: every client's running order is still
     the same, only this one's pictures are slower. */
  function gentle(film) {
    const calm = Object.keys(DRONES).filter(n => DRONES[n].calm && !DRONES[n].fire);
    const used = film.shots.map(s => s.drone).filter(Boolean);
    return Object.assign({}, film, { shots: film.shots.map((s, i) => {
      if (!s.drone || DRONES[s.drone].calm) return s;
      const ok = calm.filter(n => used.indexOf(n) < 0 && !(DRONES[n].after && s.hour !== 'night' && s.hour !== 'dusk')
        && !(DRONES[n].day && s.hour === 'night'));
      const pick = ok[(film.day * 5 + i + s.drone.length) % ok.length];
      used.push(pick);
      return Object.assign({}, s, { drone: pick });
    }) });
  }

  /* One film on the way into `to`. Resolves true when it has run and
     the last shot is still on the screen (whoever is next takes it down),
     false if it was not made or was called off. Never rejects. */
  async function play(o) {
    const { to, signal } = o, me = {};
    const state = o.state || (typeof Session !== 'undefined' ? Session.state : null) || {};
    const seed = (state.seed | 0) || 1, day = state.day | 0;
    const off = () => (signal && signal.aborted) || playing !== me;
    playing = me;
    let scene = null, ok = false;
    try {
      let film = script(plan(to, { seed, day }), words(to, state, seed));
      if (still()) film = gentle(film);
      if (!overlay()) return false;
      root.classList.add('on');
      black(true, 260);
      await sleep(280, signal);
      if (off()) return false;
      // the old room comes down in the dark
      Scenes.stop();
      Screens.hideAll();
      const t0 = Date.now();
      scene = new VistaScene(film, { seed });
      // no curtain that ever lifts: this room has no gate, so it never says it is ready
      Scenes.play(scene, { after: new Promise(() => {}) });
      slowest = Math.max(slowest * .5, Date.now() - t0);
      Input.setMouseAim(false); Input.setTouchMode('off');
      Scenes.Cine.on(true); Scenes.Cine.bars(true);
      await Promise.race([Engine.drawn ? Engine.drawn() : null, sleep(4500, signal)]);
      if (off()) return false;
      if (film.weather === 'rain' || film.weather === 'storm') scene.fx = Weather.fx(null, film.weather);
      try { scene.music = typeof Music !== 'undefined' && typeof Music.vista === 'function' ? Music.vista({ to, seed, day, secs: film.secs, talk: film.kind === 'claudia' }) : null; }
      catch (e) { console.warn('vista: no music', e); }
      scene.at = 0;
      black(false, 620);
      const gone = new Promise(r => { if (signal) signal.addEventListener('abort', r, { once: true }); });
      await Promise.race([scene.run(), gone]);
      ok = !off();
      return ok;
    } catch (e) {
      console.warn('vista: the film was not shown', e);
      if (scene && Scenes.active === scene) Scenes.stop();
      else if (scene) { try { scene.dispose(); } catch (e2) { console.warn(e2); } }
      return false;
    } finally {
      if (playing === me) {
        playing = null;
        if (!ok) { black(false, 200); if (scene && Scenes.active === scene) Scenes.stop(); }
        if (root) root.classList.remove('on');
      }
    }
  }

  // the show is over: nothing is kept that a menu has to pay for
  function end() { playing = null; if (root) root.classList.remove('on'); black(false, 0); forget(); }

  return { plan, script, gentle, words, wanted, play, end, forget, world, flight, EASY, LEAN, Scene: VistaScene,
           DRONES, WALKS, HOURS, LIGHT, CAP,
           get playing() { return !!playing; }, get slowest() { return slowest; } };
})();

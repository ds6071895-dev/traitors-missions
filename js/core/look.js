/* ------------------------------------------------------------------
   look.js — who you are before anybody has spoken.

   A look is a small plain object of enumerated choices. It is plain on
   purpose: it goes in localStorage, it goes down the wire to everybody
   else, and it goes into `Figure.build` — three consumers that would
   otherwise all need to agree about a class.

   Every field is an index into a list here, never a raw colour. That
   means a look saved by an older build cannot ever produce a figure
   with no coat: an index that has gone out of range clamps, and the
   worst case is somebody's jacket changing shade between versions.
------------------------------------------------------------------ */
const Look = (() => {

  const KEY  = 'traitors.look.v1';
  const NKEY = 'traitors.name.v1';

  /* Skin tones span the range properly rather than offering four
     shades of the same one. */
  const SKIN = ['#f1cfb5', '#e9c3a4', '#dcae86', '#c68e63', '#a56b45',
                '#7d4a2d', '#5b3520', '#3f2416'];

  const HAIR_COLOUR = ['#1b1410', '#3b2a1e', '#6d4a2a', '#a06a2c', '#c9a227',
                       '#8d3b20', '#b7b0a6', '#e8e4dc', '#5a2440', '#2c4a6b'];

  const HAIR = [
    { id: 'crop',   name: 'Crop' },
    { id: 'short',  name: 'Short' },
    { id: 'bob',    name: 'Bob' },
    { id: 'long',   name: 'Long' },
    { id: 'bun',    name: 'Bun' },
    { id: 'braids', name: 'Braids' },
    { id: 'tail',   name: 'Ponytail' },
    { id: 'bald',   name: 'Shaved' },
  ];

  /* Each coat is a cloth as well as a colour: the weave comes from the
     character atlas (`figure-materials.js`) and never changes the hue. */
  const COAT = [
    { name: 'Moss',    coat: '#2f5d4a', trim: '#8fc0a0', fabric: 'tweed' },
    { name: 'Rust',    coat: '#7a3b28', trim: '#d59a6a', fabric: 'waxed' },
    { name: 'Slate',   coat: '#3b4757', trim: '#9fb4c9', fabric: 'quilted' },
    { name: 'Plum',    coat: '#4c2a4e', trim: '#c095c4', fabric: 'fleece' },
    { name: 'Ochre',   coat: '#7d6524', trim: '#dcc06a', fabric: 'corduroy' },
    { name: 'Ink',     coat: '#1b2028', trim: '#5d6b7e', fabric: 'quilted' },
    { name: 'Bracken', coat: '#5a4326', trim: '#b79a6a', fabric: 'tweed' },
    { name: 'Heather', coat: '#54406b', trim: '#a794c4', fabric: 'fleece' },
    { name: 'Bone',    coat: '#cfc6b4', trim: '#7a6f5c', fabric: 'waxed' },
    { name: 'Loch',    coat: '#1f4a58', trim: '#79bccb', fabric: 'waxed' },
  ];

  const ACCENT = ['#f2c14e', '#d81e40', '#3fe0ff', '#7dfcd0', '#ef7d3a',
                  '#b06ad6', '#eef4fb', '#6a8f2f'];

  const HAT = [
    { id: 'none',  name: 'Bare-headed' },
    { id: 'beanie',name: 'Beanie' },
    { id: 'flat',  name: 'Flat cap' },
    { id: 'wide',  name: 'Wide brim' },
    { id: 'band',  name: 'Headband' },
  ];

  const SCARF = [
    { id: 'none',  name: 'None' },
    { id: 'scarf', name: 'Scarf' },
    { id: 'sash',  name: 'Tartan sash' },
    { id: 'cowl',  name: 'Cowl' },
  ];

  /* Heights and girths at real proportions now the figures are seven
     heads tall: girth widens the shoulders, hips and limbs, and only
     a little of it reaches the depth or the skull. */
  const BUILD = [
    { id: 'slight', name: 'Slight', height: 1.62, girth: 0.92 },
    { id: 'lean',   name: 'Lean',   height: 1.68, girth: 0.97 },
    { id: 'solid',  name: 'Solid',  height: 1.72, girth: 1.06 },
    { id: 'tall',   name: 'Tall',   height: 1.80, girth: 1.00 },
    { id: 'broad',  name: 'Broad',  height: 1.75, girth: 1.14 },
  ];

  /* The shape of the face. A look saved before this row existed gets
     one from a hash of its other choices, so it is the same face on
     every screen and the old crowd does not all share one. */
  const FACE = [
    { id: 'oval',   name: 'Oval' },
    { id: 'square', name: 'Square' },
    { id: 'heart',  name: 'Heart' },
    { id: 'round',  name: 'Round' },
    { id: 'long',   name: 'Long' },
  ];

  /* The rows the dressing room walks. Keeping them as data means the
     screen is a loop rather than a form, and adding a choice is adding
     a line here. */
  const ROWS = [
    { key: 'build',      label: 'Build',   list: BUILD,        show: (v) => BUILD[v].name },
    { key: 'skin',       label: 'Skin',    list: SKIN,         swatch: (v) => SKIN[v] },
    { key: 'face',       label: 'Face',    list: FACE,         show: (v) => FACE[v].name },
    { key: 'hair',       label: 'Hair',    list: HAIR,         show: (v) => HAIR[v].name },
    { key: 'hairColour', label: 'Hair colour',  list: HAIR_COLOUR,  swatch: (v) => HAIR_COLOUR[v] },
    { key: 'coat',       label: 'Coat',    list: COAT,         show: (v) => COAT[v].name,
      swatch: (v) => COAT[v].coat },
    { key: 'accent',     label: 'Accent colour', list: ACCENT,       swatch: (v) => ACCENT[v] },
    { key: 'hat',        label: 'Hat',     list: HAT,          show: (v) => HAT[v].name },
    { key: 'scarf',      label: 'Neck',    list: SCARF,        show: (v) => SCARF[v].name },
  ];

  /* Somebody to start from. Each is an ordinary look, so it can be worn
     as it is or taken apart row by row. */
  const wear = (build, skin, face, hair, hairColour, coat, accent, hat, scarf) =>
    ({ build, skin, face, hair, hairColour, coat, accent, hat, scarf });
  const PRESETS = [
    { name: 'The Ghillie',   look: wear(4, 1, 1, 1, 5, 6, 7, 2, 0) },
    { name: 'The Dowager',   look: wear(0, 0, 4, 4, 6, 3, 5, 0, 2) },
    { name: 'The Islander',  look: wear(2, 5, 3, 5, 0, 9, 6, 1, 1) },
    { name: 'The Professor', look: wear(3, 3, 4, 7, 0, 4, 1, 0, 1) },
    { name: 'The Piper',     look: wear(2, 0, 2, 6, 3, 0, 1, 2, 2) },
    { name: 'The Skier',     look: wear(1, 6, 0, 2, 0, 8, 2, 4, 3) },
    { name: 'The Actress',   look: wear(1, 4, 2, 3, 0, 7, 4, 3, 0) },
    { name: 'The Banker',    look: wear(3, 2, 1, 0, 1, 5, 1, 0, 1) },
  ];

  /* How the dressing room lays the rows out: a tab each for the parts of
     a person, what the camera looks at while it is open, and how each
     row is shown — `shot` is a picture of the figure, no shot is a dab
     of colour. */
  const TABS = [
    { id: 'cast',  name: 'Characters', focus: 'full', presets: true },
    { id: 'body',  name: 'Body',  focus: 'full',  rows: [{ key: 'build', shot: 'body' }, { key: 'skin' }] },
    { id: 'face',  name: 'Face',  focus: 'head',  rows: [{ key: 'face', shot: 'head' }, { key: 'skin' }] },
    { id: 'hair',  name: 'Hair',  focus: 'head',  rows: [{ key: 'hair', shot: 'head' }, { key: 'hairColour' }] },
    { id: 'coat',  name: 'Coat',  focus: 'torso', rows: [{ key: 'coat', shot: 'coat' }, { key: 'accent' }] },
    { id: 'extra', name: 'Extras', focus: 'bust', rows: [{ key: 'hat', shot: 'head' }, { key: 'scarf', shot: 'bust' }, { key: 'accent' }] },
  ];

  const LISTS = { SKIN, HAIR, HAIR_COLOUR, COAT, ACCENT, HAT, SCARF, BUILD, FACE };

  const clampIdx = (v, list) => {
    const i = Math.floor(Number(v));
    if (!isFinite(i) || i < 0) return 0;
    return i % list.length;
  };

  function fresh() {
    return { build: 1, skin: 1, face: 0, hair: 1, hairColour: 1, coat: 0, accent: 0,
             hat: 0, scarf: 0 };
  }

  function random() {
    const pick = (list) => Math.floor(Math.random() * list.length);
    return { build: pick(BUILD), skin: pick(SKIN), face: pick(FACE), hair: pick(HAIR),
             hairColour: pick(HAIR_COLOUR), coat: pick(COAT), accent: pick(ACCENT),
             hat: pick(HAT), scarf: pick(SCARF) };
  }

  function normalise(raw) {
    const hadFace = !!raw && raw.face !== undefined && raw.face !== null;
    const o = Object.assign(fresh(), raw || {});
    for (const row of ROWS) o[row.key] = clampIdx(o[row.key], row.list);
    if (!hadFace && raw) {
      let h = 7;
      for (const row of ROWS) if (row.key !== 'face') h = (h * 31 + o[row.key]) >>> 0;
      o.face = h % FACE.length;
    }
    return o;
  }

  /* What `Figure.build` actually wants: resolved colours and ids, so
     nothing downstream has to know these lists exist. */
  function resolve(raw) {
    const o = normalise(raw);
    const coat = COAT[o.coat];
    const build = BUILD[o.build];
    return {
      skin: SKIN[o.skin],
      hair: HAIR[o.hair].id,
      hairColour: HAIR_COLOUR[o.hairColour],
      coat: coat.coat,
      trim: coat.trim,
      fabric: coat.fabric,
      accent: ACCENT[o.accent],
      hat: HAT[o.hat].id,
      scarf: SCARF[o.scarf].id,
      face: FACE[o.face].id,
      height: build.height,
      girth: build.girth,
      boot: '#241f1a',
      glove: coat.trim,
    };
  }

  /* ---------------- storage ----------------
     Same discipline as the rest of the save layer: a corrupt or
     unavailable store is not an error, it is a fresh look. */

  let current = fresh();
  let name = '';

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) current = normalise(JSON.parse(raw));
    } catch (e) { current = fresh(); }
    try { name = String(localStorage.getItem(NKEY) || '').slice(0, 16); }
    catch (e) { name = ''; }
    return current;
  }

  function save(next) {
    if (next) current = normalise(next);
    try { localStorage.setItem(KEY, JSON.stringify(current)); } catch (e) {}
    return current;
  }

  function setName(v) {
    name = String(v || '').replace(/\s+/g, ' ').trim().slice(0, 16);
    try { localStorage.setItem(NKEY, name); } catch (e) {}
    return name;
  }

  const get = () => current;
  const getName = () => name;
  const profile = () => ({ name: name || 'Player', look: normalise(current) });

  return { load, save, get, setName, getName, profile, fresh, random,
           normalise, resolve, ROWS, LISTS, PRESETS, TABS, KEY, NKEY };
})();

/* ------------------------------------------------------------------
   music/track-map.js — which recorded track plays where.

   The score is now recorded (ACE-Step 1.5; see scripts/music-gen), and
   the scenes still talk to it in the synth's words: a cue, its section
   names, stinger names and build shapes. This file is the translation,
   as data. `music/tracks.js` plays it.

   sections[cue][name]
     { bed: [ids] }   a pool of beds; the score's variant picks one
     { keep: true }   whatever is playing carries on (the build or the
                      next section does the work)
     { keep: true, duck: k }  carries on, sitting at k of its level
     part: 'intro' | 'calm' | 'drive'   which part of the song suits the
                      moment: its quiet opening, a low phrase to talk
                      over, or its loudest stretch (ranked from the
                      manifest's energy curve). Left out: any phrase.
   stingers[name]
     'id'             a hit track, played from its impact
     'id@'            the impact of a build track, played as a hit
     [refs]           the first of these that has a track (a score made
                      by hand may not have every one)
     { duck: k }      no track: the bed takes a breath (k of its level)
   builds[shape]      a pool of build tracks, see `music/build.js`
   answers            stingers whose own hit answers a build, instead of
                      the build's own impact (`release` in tracks.js)

   Every name a scene can call is in here, mapped or deliberately
   quiet; test/music-tracks.test.js holds the scenes to that.
------------------------------------------------------------------ */
const MusicTrackMap = (() => {
  const KEEP = { keep: true };
  const BREATHE = { duck: 0.6 };
  const NONE = { duck: 1 };

  const NIGHT = ['night-2', 'night-1', 'night-3'];
  const WORK = ['work-1', 'work-2', 'work-3', 'work-4', 'work-5'];
  // the sad and the quiet: a lament if there is one, else the uneasy morning
  const LAMENT = ['walkout-1', 'breakfast-1'];
  const DANGER = ['danger-1', 'danger-2', 'debate-1'];
  const DEBATE = ['debate-2', 'debate-3', 'debate-1'];
  const FIRE = ['fire-1', 'fire-2'];

  const sections = {
    title: {
      gate: { bed: ['title-1', 'title-2', 'title-3'], part: 'intro' },
      gate2: { bed: ['title-2', 'title-3', 'title-1'], part: 'intro' },
      gate3: { bed: ['title-3', 'title-1', 'title-2'], part: 'intro' },
      anthem: KEEP, anthem2: KEEP, anthem3: KEEP,
    },
    ceremony: {
      title: { bed: ['title-3', 'title-1'], part: 'drive' },
      wiseCall: { bed: DANGER, part: 'calm' },
      wiseClock: KEEP,
      wiseRise: KEEP,
      wiseReveal: { bed: ['title-3', 'title-1'], part: 'drive' },
    },
    tasks: {
      work: { bed: WORK }, workHunt: { bed: WORK }, workReel: { bed: WORK },
      workHeist: { bed: WORK }, workPipes: { bed: WORK },
      bell: { bed: DANGER, part: 'drive' }, bellHunt: { bed: DANGER, part: 'drive' }, bellHeist: { bed: DANGER, part: 'drive' },
      bellPipes: { bed: DANGER, part: 'drive' }, bellReel: { bed: DANGER, part: 'drive' },
      twist: KEEP,
    },
    roundtable: {
      gather: { bed: ['debate-1', 'breakfast-2'], part: 'intro' },
      debate: { bed: DEBATE, part: 'calm' }, debateClock: { bed: DEBATE, part: 'calm' },
      slate: { bed: ['danger-2', 'danger-1', 'debate-1'], part: 'calm' },
      reveal: { bed: ['danger-1', 'danger-2', 'debate-1'], part: 'calm' },
      lastWords: { keep: true, duck: 0.45 },
      drumroll: KEEP,
      walkout: { bed: LAMENT, part: 'intro' },
      overruleRise: KEEP,
      overrule: { bed: ['title-3', 'title-1'], part: 'drive' },
      banishTraitor: { bed: ['title-1', 'title-3'], part: 'drive' },
      banishFaithful: { bed: LAMENT, part: 'intro' },
    },
    murder: {
      nightfall: { bed: NIGHT }, nightGlass: { bed: NIGHT }, nightBells: { bed: NIGHT },
      conclave: { bed: ['night-1', 'night-3', 'night-2'], part: 'calm' },
      deed: { bed: ['night-3', 'night-1'], part: 'drive' },
      dawn: { bed: ['breakfast-1', 'breakfast-2'], part: 'intro' },
      breakfast: { bed: ['breakfast-1', 'breakfast-2'], part: 'calm' },
      absence: { bed: LAMENT, part: 'intro' },
      saved: { bed: ['breakfast-2', 'breakfast-1'], part: 'drive' },
    },
    explore: {
      roam: { bed: ['explore-1', 'explore-2', 'work-2', 'work-1'] },
      turret: { bed: ['explore-2', 'explore-1', 'work-2', 'work-1'] },
      round: { bed: ['explore-1', 'explore-2', 'work-2', 'work-1'] },
    },
    finale: {
      arrival: { bed: FIRE, part: 'intro' },
      warn: KEEP, floor: KEEP, ballot: KEEP, names: KEEP,
      pouch: { keep: true, duck: 0.7 }, held: { keep: true, duck: 0.7 },
      afterTraitor: { bed: ['fire-2', 'fire-1'], part: 'drive' },
      afterFaithful: { bed: ['fire-1', 'fire-2'], part: 'calm' },
      lastPouches: KEEP, finalBurn: KEEP,
      verdictWin: { bed: ['win-faithful'], part: 'drive' }, verdictWin2: { bed: ['win-faithful'], part: 'drive' },
      verdictLoss: { bed: ['loss-1', ...LAMENT], part: 'intro' }, verdictLoss2: { bed: ['loss-1', ...LAMENT], part: 'intro' },
      verdictTraitor: { bed: ['win-traitor'], part: 'drive' }, verdictTraitor2: { bed: ['win-traitor'], part: 'drive' },
      creditsWin: { bed: ['credits-1', 'win-faithful'], part: 'intro' },
      creditsLoss: { bed: ['credits-2', 'credits-1', 'win-traitor'] },
      creditsTraitor: { bed: ['credits-2', 'credits-1', 'win-traitor'] },
    },
  };

  /* The stingers. Both colours of the hill's role card are the same hit:
     the music on your phone is heard by every open microphone in the
     room, and a different sound for a Traitor would tell them. */
  const stingers = {
    'reveal-traitor': 'reveal-traitor',
    'reveal-faithful': 'reveal-faithful',
    reveal: ['twist-1', 'slate-1@'],
    'murder-hit': ['deed-1', 'banish-1@'],
    'breakfast-absent': ['absence-1@', 'banish-1@'],
    'last-pouch': ['lastpouch-1@', 'pouch-1@', 'banish-1@'],
    win: ['ceremony-2@', 'lastpouch-1@', 'ceremony-1@'],
    'traitor-win': ['slate-2@', 'deed-1', 'banish-1@'],
    lose: ['absence-1@', 'reveal-faithful'],
    'role-traitor': ['ceremony-1@', 'ceremony-2@'],
    'role-faithful': ['ceremony-1@', 'ceremony-2@'],
    'wise-call': ['wise-1@', 'ceremony-1@'],
    'wise-rise': NONE,
    'wise-reveal': ['wise-1@', 'ceremony-1@'],
    overrule: ['overrule-1@', 'lastpouch-1@', 'ceremony-1@'],
    'overrule-warn': BREATHE,
    twist: ['twist-1', 'slate-1@'],
    'day-end': ['bell-1@', 'bell-2@', 'slate-1@'],
    'castle-open': ['bell-2@', 'bell-1@', 'slate-1@'],
    bell: ['bell-2@', 'bell-1@', 'slate-1@'],
    tie: ['tie-1@', 'slate-1@'],
    recruited: ['twist-1', 'deed-1', 'slate-1@'],
    banish: ['pouch-2@', 'pouch-1@', 'slate-1@'],
    title: ['ceremony-2@', 'ceremony-1@'],
    'slate-turn': BREATHE,
    vote: BREATHE,
    name: BREATHE,
    'floor-next': BREATHE,
    warn: BREATHE,
    arrive: NONE,
    'all-here': BREATHE,
    shield: NONE,
    'shield-held': BREATHE,
    'door-lock': BREATHE,
    walkout: NONE,
    'prefinale-arrive': BREATHE,
    'poison-done': NONE,
    // the old missions' punctuation: nothing in the castle calls these now
    phase: BREATHE, stagger: NONE, summon: NONE, boon: NONE, hurt: NONE, down: NONE,
    round: BREATHE, 'bonus-round': NONE, 'riser-end': NONE, chain: NONE, count: NONE,
    go: NONE, perfect: NONE, boost: NONE, finish: BREATHE, 'finish-low': NONE, fail: NONE,
  };

  const builds = {
    banish: ['banish-1', 'banish-2'],
    role: ['ceremony-1', 'ceremony-2'],
    pouch: ['pouch-1', 'pouch-2', 'slate-1'],
    slate: ['slate-1', 'slate-2'],
    count: ['slate-2', 'slate-1'],
    wise: ['wise-1', 'ceremony-1'],
    countdown: ['bell-1', 'bell-2', 'slate-1'],
    letter: ['absence-1', 'banish-1'],
    twist: ['tie-1', 'overrule-1', 'slate-1'],
  };

  // a build released with one of these lands on that hit, not its own
  const answers = new Set(['reveal-traitor', 'reveal-faithful', 'murder-hit', 'twist', 'last-pouch']);

  /* What each scene will want next, so it can be fetched while this one
     plays: the day goes tasks → night → breakfast → table → (fire). */
  const next = {
    title: ['ceremony'], ceremony: ['tasks'], tasks: ['murder'], murder: ['roundtable'],
    roundtable: ['tasks', 'finale'], finale: [], explore: [],
  };

  /* The beds of a cue the castle may move to on its own when the moment
     turns dangerous: role-blind flags only (see `music/mood.js`). */
  const danger = { tasks: DANGER };

  /* What a cue decodes as soon as it starts, so the build or hit is
     ready by the time a scene asks for it: build shapes, and stingers. */
  const warm = {
    ceremony: ['wise', 'role'], tasks: ['countdown', 'twist'], murder: ['letter'],
    roundtable: ['banish', 'slate', 'count', 'twist'], finale: ['pouch'],
  };
  const hits = {
    ceremony: ['role-traitor', 'wise-call', 'wise-reveal'],
    tasks: ['castle-open', 'bell', 'day-end', 'twist'],
    murder: ['murder-hit', 'recruited', 'breakfast-absent'],
    roundtable: ['reveal-traitor', 'reveal-faithful', 'banish', 'tie', 'overrule'],
    finale: ['reveal-traitor', 'reveal-faithful', 'last-pouch', 'win', 'traitor-win', 'lose'],
  };

  return { sections, stingers, builds, answers, next, danger, warm, hits };
})();

/* ------------------------------------------------------------------
   music/track-map.js — which piece of the film score plays where.

   The score is a library of pieces written for this castle (see
   scripts/score), and the scenes still talk to it in the synth's words:
   a cue, its section names, stinger names and build shapes. This file is
   the translation, as data. `music/tracks.js` plays it.

   sections[cue][name]
     { bed: [ids] }   a pool of beds; the score's variant picks one, and a
                      section that comes round again gets the next of them
     { keep: true }   whatever is playing carries on (the build or the
                      next section does the work)
     { keep: true, duck: k }  carries on, sitting at k of its level
     after: secs      the song before it is given this long first
     part: 'intro' | 'calm' | 'drive'   which part of the piece suits the
                      moment: its quiet opening, a low phrase to talk
                      over, or its loudest stretch (ranked from the
                      manifest's energy curve). Left out: any phrase.
   stingers[name]
     [refs]           a pool of hits, walked so no two run alike
     'id@'            the impact of a build track, played as a hit
     { duck: k }      no track: the bed takes a breath (k of its level)
   builds[shape]      a pool of build tracks, see `music/build.js`
   answers            stingers whose own hit answers a build, instead of
                      the build's own impact (`release` in tracks.js)
   manner[cue]        how the room is led into a scene: the kind of link
                      that carries it there from the last one's key

   Every name a scene can call is in here, mapped or deliberately
   quiet; test/music-tracks.test.js holds the scenes to that.
------------------------------------------------------------------ */
const MusicTrackMap = (() => {
  const KEEP = { keep: true };
  const BREATHE = { duck: 0.6 };
  const NONE = { duck: 1 };
  // 'work', 8 -> work-1 … work-8
  const N = (name, n) => Array.from({ length: n }, (_, i) => `${name}-${i + 1}`);

  const WORK = N('work', 8);
  const RUSH = N('rush', 3);
  const DANGER = N('danger', 3);
  const EXPLORE = N('explore', 3);
  const NIGHT = N('night', 6);
  const CONCLAVE = N('conclave', 4);
  const DEED = N('deed', 3);
  const DAWN = N('dawn', 4);
  const BREAKFAST = N('breakfast', 5);
  const ABSENCE = N('absence', 3);
  const WALKOUT = N('walkout', 3);
  const SAVED = N('saved', 2);
  const GATHER = N('gather', 3);
  const DEBATE = N('debate', 6);
  const SLATE = N('slate', 3);
  const VERDICTWAIT = N('verdictwait', 2);
  const CAUGHT = N('caught', 2);
  const TITLE = N('title', 3);
  const WELCOME = N('welcome', 2);
  const FIRE = N('fire', 4);
  const AFTER = N('after', 2);
  const LOCH = N('boats', 2);
  const turn = (pool, k) => pool.slice(k).concat(pool.slice(0, k));

  const work = { bed: WORK };
  const rush = { bed: RUSH, part: 'drive' };

  const sections = {
    title: {
      gate: { bed: TITLE, part: 'intro' },
      gate2: { bed: TITLE, part: 'intro' },
      gate3: { bed: TITLE, part: 'intro' },
      anthem: KEEP, anthem2: KEEP, anthem3: KEEP,
    },
    ceremony: {
      title: { bed: WELCOME, part: 'intro' },
      wiseCall: { bed: ['wise-1'], part: 'intro' },
      wiseClock: KEEP,
      wiseRise: KEEP,
      wiseReveal: { bed: turn(TITLE, 1), part: 'drive' },
    },
    tasks: {
      work, workHunt: work, workReel: work, workHeist: work, workPipes: work,
      bell: rush, bellHunt: rush, bellHeist: rush, bellPipes: rush, bellReel: rush,
      twist: KEEP,
    },
    roundtable: {
      gather: { bed: GATHER, part: 'intro' },
      debate: { bed: DEBATE, part: 'intro' }, debateClock: { bed: turn(DEBATE, 3), part: 'intro' },
      slate: { bed: SLATE, part: 'intro' },
      reveal: { bed: VERDICTWAIT, part: 'intro' },
      lastWords: { keep: true, duck: 0.6 },
      drumroll: KEEP,
      walkout: { bed: WALKOUT, part: 'intro' },
      overruleRise: KEEP,
      overrule: { bed: turn(CAUGHT, 1), part: 'drive' },
      banishTraitor: { bed: CAUGHT, part: 'drive' },
      banishFaithful: { bed: WALKOUT, part: 'intro' },
    },
    murder: {
      nightfall: { bed: NIGHT, part: 'intro' }, nightGlass: { bed: turn(NIGHT, 2), part: 'intro' }, nightBells: { bed: turn(NIGHT, 4), part: 'intro' },
      conclave: { bed: CONCLAVE, part: 'intro' },
      deed: { bed: DEED },
      dawn: { bed: DAWN, part: 'intro' },
      breakfast: { bed: BREAKFAST, part: 'intro' },
      absence: { bed: ABSENCE, part: 'intro' },
      saved: { bed: SAVED },
    },
    // the Last Boat: asking, the bell, the ropes off, and two people a long way out
    boats: {
      loch: { bed: LOCH, part: 'intro' },
      lastCall: { bed: ['lastcall-1'], part: 'intro' },
      away: { bed: ['away-1'], part: 'intro' },
      shoreTraitor: { bed: CAUGHT, part: 'drive' },
      shoreFaithful: { bed: ['away-1'], part: 'drive' },
      crossing: { bed: ['crossing-1'], part: 'intro' },
    },
    explore: {
      roam: { bed: EXPLORE },
      turret: { bed: turn(NIGHT, 1), part: 'intro' },
      round: { bed: turn(DEBATE, 1), part: 'intro' },
    },
    finale: {
      arrival: { bed: FIRE, part: 'intro' },
      warn: KEEP, floor: KEEP, ballot: KEEP, names: KEEP,
      pouch: { keep: true, duck: 0.7 }, held: { keep: true, duck: 0.7 },
      afterTraitor: { bed: AFTER, part: 'drive' },
      afterFaithful: { bed: turn(AFTER, 1), part: 'calm' },
      lastPouches: KEEP, finalBurn: KEEP,
      verdictWin: { bed: N('winfaithful', 2) }, verdictWin2: { bed: turn(N('winfaithful', 2), 1) },
      verdictLoss: { bed: N('loss', 2), part: 'intro' }, verdictLoss2: { bed: turn(N('loss', 2), 1), part: 'intro' },
      verdictTraitor: { bed: N('wintraitor', 2) }, verdictTraitor2: { bed: turn(N('wintraitor', 2), 1) },
      creditsWin: { bed: ['credits-1', 'credits-2'], part: 'intro', after: 30 },
      creditsLoss: { bed: ['credits-2', 'credits-1'], part: 'intro', after: 30 },
      creditsTraitor: { bed: ['credits-2', 'credits-1'], part: 'intro', after: 30 },
    },
    // the film between two rooms (scenes/vista.js), by the room it leads to
    vista: {
      night: { bed: N('vista-night', 4), part: 'intro' },
      breakfast: { bed: N('vista-breakfast', 4), part: 'intro' },
      table: { bed: N('vista-table', 3), part: 'intro' },
      tasks: { bed: N('vista-tasks', 4), part: 'intro' },
      finale: { bed: N('vista-finale', 3), part: 'intro' },
      // … and when Claudia is walking in it: the ones written to be talked over come first
      nightTalk: { bed: ['vista-night-2', 'vista-night-4', 'vista-night-3'], part: 'intro' },
      breakfastTalk: { bed: ['vista-breakfast-2', 'vista-breakfast-4', 'vista-breakfast-1'], part: 'intro' },
      tableTalk: { bed: ['vista-table-2', 'vista-table-3', 'vista-table-1'], part: 'intro' },
      tasksTalk: { bed: ['vista-tasks-2', 'vista-tasks-4', 'vista-tasks-1'], part: 'intro' },
      finaleTalk: { bed: ['vista-finale-2', 'vista-finale-1', 'vista-finale-3'], part: 'intro' },
    },
  };

  // going for the host (claudia-gag.js), in whichever room it happens
  for (const room of ['finale', 'roundtable', 'murder']) {
    sections[room].gagSneak = { bed: ['silly-1'], part: 'intro' };
    sections[room].gagMourn = { bed: ['mourn-1'], part: 'intro' };
    sections[room].gagGalop = { bed: ['galop-1'], part: 'intro' };
  }

  /* The stingers. Both colours of the hill's role card are the same hit:
     the music on your phone is heard by every open microphone in the
     room, and a different sound for a Traitor would tell them. */
  const ROLE = ['role-1@', 'role-2@'];
  const stingers = {
    'reveal-traitor': N('reveal-traitor', 3),
    'reveal-faithful': N('reveal-faithful', 3),
    reveal: ['twist-1', 'twist-2'],
    'murder-hit': N('murder', 3),
    'breakfast-absent': N('absent', 2),
    'last-pouch': N('lastpouch', 2),
    win: ['win-1'],
    'traitor-win': ['traitorwin-1'],
    lose: N('lose', 2),
    'role-traitor': ROLE,
    'role-faithful': ROLE,
    'wise-call': ['wisecall-1'],
    'wise-rise': NONE,
    'wise-reveal': ['wisebuild-1@'],
    overrule: ['overrule-1'],
    'overrule-warn': BREATHE,
    twist: ['twist-1', 'twist-2'],
    'day-end': ['countdown-1@', 'countdown-2@'],
    'castle-open': N('open', 2),
    bell: N('bell', 2),
    tie: N('tie', 2),
    recruited: N('recruited', 2),
    banish: ['banishhit-1'],
    title: ['open-1', 'open-2'],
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
    'cast-off': ['castoff-1'],
    'gag-wah': ['wah-1'],
    walkout: NONE,
    'prefinale-arrive': BREATHE,
    'poison-done': NONE,
    // the old missions' punctuation: nothing in the castle calls these now
    phase: BREATHE, stagger: NONE, summon: NONE, boon: NONE, hurt: NONE, down: NONE,
    round: BREATHE, 'bonus-round': NONE, 'riser-end': NONE, chain: NONE, count: NONE,
    go: NONE, perfect: NONE, boost: NONE, finish: BREATHE, 'finish-low': NONE, fail: NONE,
  };

  const builds = {
    banish: N('banish', 3),
    role: N('role', 2),
    pouch: N('pouch', 3),
    slate: N('slatebuild', 3),
    count: N('count', 2),
    wise: ['wisebuild-1'],
    countdown: N('countdown', 2),
    letter: N('letter', 2),
    twist: ['twistbuild-1'],
  };

  // how the room is led into each scene, from whatever key the last one was in
  const manner = {
    title: 'bright', ceremony: 'bright', explore: 'bright', tasks: 'bright',
    murder: 'dark', roundtable: 'grand', finale: 'grand', vista: 'quick', boats: 'dark',
  };
  // … except that one cue plays both the night and the morning after it
  const mannerOf = { 'murder:dawn': 'bright', 'murder:breakfast': 'bright' };
  // what each scene opens on, for the film that leads there: [cue, section, scene key]
  const opens = {
    night: ['murder', 'nightfall'], breakfast: ['murder', 'dawn'], table: ['roundtable', 'gather'],
    tasks: ['tasks', 'work'], finale: ['finale', 'arrival'], boats: ['boats', 'loch'],
  };

  const answers = new Set(['reveal-traitor', 'reveal-faithful', 'murder-hit', 'twist', 'last-pouch', 'breakfast-absent', 'overrule']);

  /* What each scene will want next, so it can be fetched while this one
     plays: the day goes tasks → night → breakfast → (the loch, once) → table → (fire). */
  const next = {
    title: ['ceremony'], ceremony: ['tasks'], tasks: ['murder'], murder: ['roundtable', 'boats'], boats: ['roundtable'],
    roundtable: ['tasks', 'finale'], finale: [], explore: [], vista: [],
  };

  /* The beds of a cue the castle may move to on its own when the moment
     turns dangerous: role-blind flags only (see `music/mood.js`). */
  const danger = { tasks: DANGER };

  /* What a cue decodes as soon as it starts, so the build or hit is
     ready by the time a scene asks for it: build shapes, and stingers. */
  const warm = {
    ceremony: ['wise', 'role'], tasks: ['countdown', 'twist'], murder: ['letter'], boats: ['banish'],
    roundtable: ['banish', 'slate', 'count', 'twist'], finale: ['pouch'],
  };
  const hits = {
    ceremony: ['role-traitor', 'wise-call', 'wise-reveal'],
    tasks: ['castle-open', 'bell', 'day-end', 'twist'],
    boats: ['bell', 'cast-off', 'reveal-traitor', 'reveal-faithful'],
    murder: ['murder-hit', 'recruited', 'breakfast-absent'],
    roundtable: ['reveal-traitor', 'reveal-faithful', 'banish', 'tie', 'overrule'],
    finale: ['reveal-traitor', 'reveal-faithful', 'last-pouch', 'win', 'traitor-win', 'lose'],
  };

  return { sections, stingers, builds, answers, next, danger, warm, hits, manner, mannerOf, opens };
})();

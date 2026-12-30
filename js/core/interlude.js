/* ------------------------------------------------------------------
   interlude.js — the castle between one room and the next.

   Every change of room used to be a quarter of a second of black. Now
   it is a painted shot of the castle over the loch while the hour turns
   — dusk falling into night, the night giving way to dawn — with the
   day's weather over it and, at the start of a day and at the fire, a
   card: which day it is, who is still here, who is not and how they
   left, and the pot.

   It is DOM and CSS, not a scene. The next room is built underneath it,
   and that build holds the main thread for most of a second, so every
   moving thing here is a CSS animation of `transform` or `opacity`: the
   compositor keeps those running while the page itself is busy.

   The sound comes first. A bell, a door, footsteps on the stair start
   with the painting, about a second before the room itself is seen —
   the oldest trick there is for making a cut feel meant.

   Everything on the card is public: names, how the gone left (and as
   what, when the room was told), the pot, the day's weather and twist.
   `test/interlude.test.js` holds it to that.
------------------------------------------------------------------ */
const Interlude = (() => {

  /* The hour the painting turns from and to, for each room it leads in. */
  const HOURS = {
    tasks:     ['morning', 'golden'],
    night:     ['dusk', 'night'],
    breakfast: ['night', 'morning'],   // all the way up: the hall it opens on is a morning
    boats:     ['golden', 'dusk'],
    table:     ['dawn', 'morning'],
    finale:    ['dusk', 'night'],
  };
  const MIN = 1.6;          // seconds, a plain cut
  const MIN_CARD = 2.8;     // seconds, with the day's card on it
  const SWAP_AT = 0.4;      // the room is built underneath at this share of the minimum
  const TURN_MS = 1700;     // the hour finishes turning (sky 1.3 s, sun 1.6 s) before it lifts
  const DRAWN_CAP = 4000;   // never hold for a lost GPU longer than this

  let el = null;
  let owner = null;

  /* ---------------- the painting ----------------
     A baronial castle on a rock in a Highland loch, drawn once as SVG in
     a 1600×900 frame and scaled to cover the screen from its middle, so
     a phone held upright still sees the keep and the great tower. Every
     colour is a CSS variable set by the hour, so one drawing serves
     dawn, noon, dusk and night; the windows light one by one as the
     dark comes on. Silhouettes, shading and stone are layered with
     <use>, so the castle itself is drawn exactly once. */

  const W = 1600, H = 900, SHORE = 600;

  // the same picture every time: a little LCG, not Math.random
  function rngOf(seed) {
    let s = seed >>> 0;
    return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }
  const f1 = (n) => Math.round(n * 10) / 10;

  // a jagged ridge: a few named peaks, and noise between them
  function ridge(seed, base, peaks, rough, step = 14) {
    const r = rngOf(seed);
    let d = `M-20 ${H} V${base}`;
    for (let x = -20; x <= W + 20; x += step) {
      let y = base;
      for (const [px, ph, pw] of peaks) {
        const t = Math.max(0, 1 - Math.abs(x - px) / pw);
        y -= ph * Math.pow(t, 1.35);
      }
      y += (r() - 0.5) * rough;
      d += ` L${x} ${f1(y)}`;
    }
    return { d: d + ` L${W + 20} ${H} Z`, at: (x) => {
      let y = base;
      for (const [px, ph, pw] of peaks) { const t = Math.max(0, 1 - Math.abs(x - px) / pw); y -= ph * Math.pow(t, 1.35); }
      return y;
    } };
  }

  // a Scots pine in silhouette: tiers of ragged boughs on a thin trunk
  function pine(x, base, h, w, r) {
    const tiers = h > 80 ? 22 : 6;
    let right = '', left = '';
    for (let i = 1; i <= tiers; i++) {
      const y = base - h + h * (i / tiers) * 0.9;
      const hw = (w / 2) * (0.35 + 0.65 * i / tiers) * (0.85 + r() * 0.3);
      const up = h * .64 / tiers;
      right += ` L${f1(x + hw)} ${f1(y)} L${f1(x + hw * 0.57)} ${f1(y - up)}`;
      left = ` L${f1(x - hw * 0.57)} ${f1(y - up)} L${f1(x - hw)} ${f1(y)}` + left;
    }
    const tw = Math.max(1.2, w * 0.025);
    return `M${f1(x)} ${f1(base - h)}${right} L${f1(x + tw)} ${f1(base - h * 0.1)} L${f1(x + tw)} ${base}`
      + ` L${f1(x - tw)} ${base} L${f1(x - tw)} ${f1(base - h * 0.1)}${left} Z`;
  }
  function forest(seed, x0, x1, groundAt, hMin, hMax, gap) {
    const r = rngOf(seed);
    let d = '';
    for (let x = x0; x < x1; x += gap * (0.6 + r() * 0.8)) {
      const h = hMin + r() * (hMax - hMin);
      d += pine(x, groundAt(x) + 4, h, h * (0.42 + r() * 0.16), r);
    }
    return d;
  }

  /* ---- the castle, in parts ---- */
  const rect = (x0, x1, top, base) => `M${x0} ${base} V${top} H${x1} V${base} Z`;
  // merlons standing on a parapet line
  function merlons(x0, x1, y, mw = 9, gap = 7, mh = 9) {
    let d = '';
    for (let x = x0; x + mw <= x1 + 0.5; x += mw + gap) d += `M${f1(x)} ${y} V${y - mh} H${f1(x + mw)} V${y} Z`;
    return d;
  }
  // a corbelled parapet: wider than the wall, on a row of brackets
  function parapet(x0, x1, y, out = 6, hgt = 14) {
    let d = rect(x0 - out, x1 + out, y - hgt, y) + merlons(x0 - out, x1 + out, y - hgt);
    for (let x = x0 - out + 3; x < x1 + out - 4; x += 9) d += `M${x} ${y} H${x + 5} L${x + 4} ${y + 7} H${x + 1} Z`;
    return d;
  }
  // a candle-snuffer roof, a little concave, with a finial
  function cone(cx, r, top, peak) {
    const k = (top - peak) * 0.32;
    return `M${cx - r - 3} ${top} Q${cx - r * 0.35} ${top - k} ${cx} ${peak} Q${cx + r * 0.35} ${top - k} ${cx + r + 3} ${top} Z`
      + `M${cx - 1.2} ${peak + 2} V${peak - 14} H${cx + 1.2} V${peak + 2} Z`
      + `M${cx} ${peak - 18} m-3 0 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0`;
  }
  // a crow-stepped gable between two eaves
  function crowGable(x0, x1, eave, peak, steps = 5) {
    const mid = (x0 + x1) / 2, sw = (mid - x0) / steps, sh = (eave - peak) / steps;
    let d = `M${x0} ${eave}`;
    for (let i = 1; i <= steps; i++) d += ` V${f1(eave - sh*i)} H${f1(x0 + sw*i)}`;
    for (let i = steps; i > 0; i--) d += ` H${f1(x1 - sw*(i-1))} V${f1(eave - sh*(i-1))}`;
    return d + ` V${eave} Z`;
  }
  const chimney = (x, w, top, base) => rect(x, x + w, top, base) + rect(x - 2, x + w + 2, top - 4, top)
    + rect(x + 2, x + 6, top - 10, top - 4) + rect(x + w - 6, x + w - 2, top - 10, top - 4);
  const roof = (x0, x1, eave, top) => `M${x0} ${eave} L${x0 + 14} ${top} H${x1 - 14} L${x1} ${eave} Z`;

  // the rock the house stands on: a ragged shelf out into the water
  const ROCK = `M337 ${SHORE + 3} L390 580 L418 557 L467 541 L1175 541`
    + ` L1199 550 L1228 562 L1248 570 L1270 578 L1320 588 L1340 ${SHORE + 3} Z`;

  // Build the illuminated elevation once. The water uses the same group
  // so the clock, window lights and entrance stay aligned with the house.
  function elevation() {
    let art = '', index = 0;
    const path = (d, fill, opacity = 1) => {
      art += `<path d="${d}" fill="${fill}" opacity="${opacity}"/>`;
    };
    const line = (d, stroke, width = 1, opacity = 1) => {
      art += `<path d="${d}" stroke="${stroke}" stroke-width="${width}" opacity="${opacity}" fill="none"/>`;
    };
    const stone = 'var(--castle)', rim = 'var(--rim)', slate = 'var(--roof)', ink = '#07131c';
    const wall = (d, curved = false) => {
      path(d, stone);
      path(d, 'url(#ilStone)', .55);
      path(d, curved ? 'url(#ilRound)' : 'url(#ilShade)');
      path(d, 'url(#ilFoot)', .7);
    };
    const cap = d => {
      path(d, slate);
      path(d, 'url(#ilSlates)');
      path(d, 'url(#ilRound)', .8);
    };
    const course = (x, end, y, h = 4) => {
      path(rect(x, end, y, y + h), stone);
      line(`M${x} ${y}H${end}`, rim, 2, .7);
      line(`M${x} ${y + h}H${end}`, ink, 3, .46);
    };
    const pane = (x, y, w = 16, h = 27) => {
      const d = rect(x - w / 2, x + w / 2, y, y + h);
      line(d, rim, 5, .45);
      path(d, 'var(--glass)');
      art += `<g class="il-win${index % 5 === 0 ? ' il-dim' : ''}" style="--i:${index++ * 11 % 31}"><ellipse cx="${x}" cy="${y+h/2}" rx="${w*2.1}" ry="${h*1.35}" fill="url(#ilGlow)"/><path d="${d}"/></g>`;
      line(`M${x} ${y}v${h}M${x-w/2} ${y+h*.38}h${w}M${x-w/2} ${y+h*.72}h${w}`, stone, 1.5);
      line(`M${x-w/2} ${y+h}v-${h}h${w}`, ink, 2, .62);
      line(`M${x-w/2-3} ${y+h+1}h${w+6}`, rim, 2, .68);
    };
    const turret = (x, y, r, h, bottom) => {
      const l = x-r, b = bottom;
      wall(`M${l} ${y}h${2*r}V${b}q-${r} ${r*1.6} -${r*2} 0Z`, true);
      cap(cone(x, r, y, y-h));
      course(l-2, x+r+2, y, 3);
      course(l, x+r, b-7, 3);
      path(rect(x-2,x+2,y+14,y+32), ink, .85);
      line(`M${x+3} ${y+14}v18`,rim,1,.6);
      if (b < 480) {
        course(l+3, x+r-3, b+1, 3);
        course(l+7, x+r-7, b+7, 2);
      }
    };
    // Chimney pots, long slate ridge and the two lower wings.
    for (const x of [518,615,853,934,1066]) wall(chimney(x, 22, 272 + x%21, 350));
    cap(roof(474, 1120, 358, 302));
    wall(rect(482, 1120, 358, 528));
    course(478, 1124, 357, 6);
    for (const y of [377,429,481]) {
      for (const x of [530,584,635,850,902,1048]) pane(x,y,24,32);
    }
    turret(487,335,15,46,523);
    turret(880,342,15,52,525);
    // Clock gable and the curved, glazed bay under its stepped gable.
    for (const [x, w, y] of [[1110,112,263],[980,120,290]]) {
      const gable = crowGable(x-w/2,x+w/2,352,y,8);
      wall(gable + rect(x-w/2,x+w/2,352,527));
      line(gable.split(' Z')[0],rim,2,.72);
      course(x-w/2-2,x+w/2+2,395);
      pane(x,y+27,12,18);
    }
    for (const y of [418,478]) pane(1110,y,19,32);
    art += `<circle cx="1110" cy="358" r="23" fill="${ink}" stroke="${rim}" stroke-width="3"/><circle cx="1110" cy="358" r="18" fill="none" stroke="${rim}" stroke-width="3" stroke-dasharray="1.5 7.925"/>`;
    line('M1099 351L1110 358L1121 348',rim,2);
    wall(rect(931,1029,388,524),true);
    cap('M926 387L964 354H996L1034 387Z');
    for (const y of [388,451]) {
      course(928,1032,y,5);
      for (const x of [943,967,993,1017]) pane(x,y+12,x===943||x===1017?15:21,40);
    }
    for (const x of [919,1041]) turret(x,374,10,33,525);
    // Four corner turrets, a tall central dormer and corbel table.
    for (const x of [699,803]) turret(x,216,15,59,261);
    cap(roof(672,830,238,180));
    wall(rect(678,824,236,530));
    wall(rect(732,770,177,237));
    course(728,774,175);
    pane(751,190,21,37);
    wall(parapet(678,824,259,4,11));
    course(672,830,242,6);
    for (const y of [274,333,392]) pane(751,y,22,39);
    for (const x of [681,821]) turret(x,204,20,71,272);
    // Recessed porch, fanlight, door panels and the split front steps.
    wall(rect(668,834,449,538));
    course(662,840,446,6);
    for (const x of [677,825]) turret(x,438,11,28,535);
    const arch = 'M707 536V501a44 44 0 0 1 88 0V536';
    line(arch, ink, 15,.36); line(arch, rim, 9,.65); path(arch,ink);
    path('M713 500a38 38 0 0 1 76 0Z','var(--win)',.73);
    for (let j=1;j<8;j++) line(`M751 500l${f1(38*Math.cos(j*Math.PI/8))} ${f1(-38*Math.sin(j*Math.PI/8))}`,slate,2);
    for (const x of [719,755]) line(rect(x,x+28,505,534),rim,1.3,.65);
    for (const [l,r] of [[473,698],[804,1172]]) {
      wall(rect(l,r,525,548));
      course(l,r,511,3);
      for (let x=l+3;x<r-12;x+=15) line(`M${x} 514l12 12m-12 0l12 -12`,stone,3);
    }
    for(let i=0;i<7;i++) course(703-i*10,799+i*10,537+i*4,2);
    for (const x of [470,599,695,807,946,1060,1172]) {
      wall(rect(x-6,x+6,505,548));
      course(x-9,x+9,503);
      art += `<circle cx="${x}" cy="497" r="28" fill="url(#ilGlow)"/><circle cx="${x}" cy="497" r="5" fill="var(--win)"/>`;
    }
    return art;
  }

  function svg() {
    const far = ridge(11, 452, [[180, 150, 260], [520, 110, 230], [1180, 190, 300], [1500, 130, 220]], 10);
    const far2 = ridge(23, 500, [[60, 70, 200], [380, 90, 200], [760, 60, 260], [1320, 110, 240], [1580, 60, 160]], 8, 12);
    const mid = ridge(37, 572, [[150, 66, 260], [420, 30, 180], [1260, 58, 260], [1520, 74, 220]], 4, 18);
    const bankL = ridge(41, 600, [[0, 70, 360], [300, 18, 180]], 3, 20);
    const bankR = ridge(43, 600, [[1600, 80, 380], [1330, 22, 200]], 3, 20);
    const midTrees = forest(5, -10, 470, mid.at, 18, 34, 13) + forest(6, 1160, 1620, mid.at, 18, 36, 13);
    const bankTrees = forest(7, -20, 360, bankL.at, 30, 70, 17) + forest(8, 1270, 1620, bankR.at, 30, 76, 17);
    // the frame: tall pines close to the lens, either side
    const rf = rngOf(91);
    let frame = '';
    for (const [x, h] of [[-30, 760], [40, 620], [118, 540], [1500, 600], [1575, 780], [1440, 470]]) {
      frame += pine(x, H + 10, h, h * 0.36, rf);
    }
    const fringe = forest(78, 360, 470, x => 584 - (x-360)*.29, 63, 140, 19)
      + forest(79, 1170, 1280, x => 549 + (x-1170)*.31, 61, 148, 18);
    const cloud = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-212 6Q-96 2 -80 -7Q-46 -23 -15 -17Q38 -54 104 -18Q129 -12 150 -13L219 -4L62 -3L104 3L-32 5L-68 11Z M-158 18L30 13L-80 21Z"/>`;
    const glints = (cx, n, seed) => {
      const r = rngOf(seed);
      let g = '';
      for (let i = 0; i < n; i++) {
        const y = SHORE + 8 + i * i * 1.15 + i * 6, w = 8 + i * 3.2 + r() * 10;
        g += `<rect x="${f1(cx - w / 2 + (r() - 0.5) * (8 + i * 3))}" y="${f1(y)}" width="${f1(w)}" height="${f1(1.6 + i * 0.12)}" rx="1"/>`;
      }
      return g;
    };
    const rw = rngOf(91);
    let wave = '';
    for (let i = 0; i < 190; i++) {
      const y = SHORE + rw()*220;
      wave += `M${f1(rw()*W)} ${f1(y)}h${f1(7 + rw()*(y-SHORE)*.7)}`;
    }
    const birds = [[0, 0, 1], [26, 10, 0.8], [-22, 14, 0.7], [48, 22, 0.6]]
      .map(([dx, dy, s]) => `<path d="M${dx - 9 * s} ${dy} Q${dx - 4 * s} ${dy - 5 * s} ${dx} ${dy} Q${dx + 4 * s} ${dy - 5 * s} ${dx + 9 * s} ${dy}"/>`).join('');
    const stop = (o, v, a = 1) => `<stop offset="${o}" style="stop-color:var(${v});stop-opacity:${a}"/>`;
    return `<svg class="il-land" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="ilFarG" x1="0" y1="0" x2="0" y2="1">${stop(0, '--far-top')}${stop(1, '--far')}</linearGradient>
        <linearGradient id="ilFar2G" x1="0" y1="0" x2="0" y2="1">${stop(0, '--far2-top')}${stop(1, '--far2')}</linearGradient>
        <linearGradient id="ilLochG" x1="0" y1="0" x2="0" y2="1">${stop(0, '--loch-a')}${stop(0.55, '--loch-b')}${stop(1, '--loch-c')}</linearGradient>
        <linearGradient id="ilShade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#000" stop-opacity=".42"/><stop offset=".55" stop-color="#000" stop-opacity=".05"/>
          <stop offset=".8" stop-color="#fff" stop-opacity=".0"/>${stop(1, '--rim', 0.55)}</linearGradient>
        <linearGradient id="ilFoot" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>
        <radialGradient id="ilGlow">${stop(0, '--win', 0.55)}${stop(1, '--win', 0)}</radialGradient>
        <radialGradient id="ilHalo">${stop(0, '--orb', 0.55)}${stop(0.35, '--orb', 0.16)}${stop(1, '--orb', 0)}</radialGradient>
        <pattern id="ilStone" width="36" height="14" patternUnits="userSpaceOnUse">
          <path d="M0 0.5H36M0 7.5H36M10 0.5V7.5M28 7.5V14" stroke="#000" stroke-opacity=".28" stroke-width=".9" fill="none"/>
          <path d="M0 1.5H36M0 8.5H36" stroke="#fff" stroke-opacity=".06" stroke-width=".8" fill="none"/></pattern>
        <pattern id="ilRipple" width="220" height="9" patternUnits="userSpaceOnUse">
          <path d="M0 2H90M120 6H200M60 8H110" stroke="var(--loch-a)" stroke-opacity=".5" stroke-width="1.2"/></pattern>
        <clipPath id="ilBelow"><rect x="0" y="${SHORE}" width="${W}" height="${H - SHORE}"/></clipPath>
        <linearGradient id="ilRound"><stop stop-color="#061322" stop-opacity=".62"/><stop offset=".48" stop-color="#061322" stop-opacity=".05"/>${stop(.83,'--rim',.44)}${stop(1,'--rim',.08)}</linearGradient>
        <pattern id="ilSlates" width="12" height="5" patternUnits="userSpaceOnUse"><path d="M0 .5H12" stroke="var(--rim)" opacity=".19"/></pattern>
        <g id="ilHills"><path class="il-far" d="${far.d}"/><path class="il-far2" d="${far2.d}"/>
          <path class="il-mid" d="${mid.d}"/><path class="il-mid" d="${midTrees}"/></g>
      </defs>
      <g class="il-push">
        <g class="il-clouds il-c1" fill="var(--cloud)">${cloud(260, 150, 1.4)}${cloud(980, 96, 1.1)}</g>
        <g class="il-sun"><circle cx="1210" cy="205" r="160" fill="url(#ilHalo)"/><circle cx="1210" cy="205" r="34" fill="var(--orb)"/></g>
        <g class="il-moon"><circle cx="380" cy="170" r="120" fill="url(#ilHalo)"/><circle cx="380" cy="170" r="27" fill="#f3efe2"/>
          <circle cx="371" cy="163" r="6" fill="#d8d2c2"/><circle cx="388" cy="179" r="4" fill="#dcd6c6"/><circle cx="392" cy="160" r="3" fill="#ddd8c8"/></g>
        <g class="il-clouds il-c2" fill="var(--cloud)">${cloud(620, 210, 1.0)}${cloud(1420, 180, 1.3)}${cloud(80, 260, 0.8)}</g>
        <g transform="translate(1010 310)"><g class="il-flock" fill="none" stroke="var(--fg)" stroke-width="2.2" stroke-linecap="round">${birds}</g></g>
        <use href="#ilHills"/>
        <path class="il-near" d="${bankL.d}"/><path class="il-near" d="${bankR.d}"/><path class="il-near" d="${bankTrees}"/>
        <g id="ilEstate">
          <path class="il-rock" d="${ROCK}"/><path d="${ROCK}" fill="url(#ilShade)"/>
          ${elevation()}
          <path class="il-near" d="${fringe}"/>
        </g>
        <path d="M751 178V94" stroke="var(--roof)" stroke-width="3"/>
        <g transform="translate(752 95)"><path class="il-flag" d="M0 0Q18 -6 38 2T80 2L64 16L80 30Q60 37 38 29T0 28Z"/></g>
        <rect class="il-loch" x="0" y="${SHORE}" width="${W}" height="${H - SHORE}" fill="url(#ilLochG)"/>
        <g clip-path="url(#ilBelow)"><g class="il-reflect" transform="translate(0 ${SHORE * 2}) scale(1 -1)">
          <use href="#ilHills"/><use href="#ilEstate"/></g></g>
        <path d="${wave}" stroke="var(--shore)" stroke-width="1.4" opacity=".29"/>
        <rect class="il-ripple" x="-220" y="${SHORE}" width="${W + 440}" height="${H - SHORE}" fill="url(#ilRipple)"/>
        <g class="il-glint il-glint-sun" fill="var(--orb)">${glints(1210, 18, 3)}</g>
        <g class="il-glint il-glint-moon" fill="var(--win)" opacity=".58">
          ${[530,584,635,751,850,970,1000,1110].map((x,i) => glints(x,8+i%4,x)).join('')}
        </g>
        <g class="il-glint il-glint-moon" fill="#e8eefc">${glints(380, 16, 4)}</g>
        <path class="il-shore" d="M0 ${SHORE + 1} H${W} V${SHORE + 3} H0Z"/>
        <path class="il-fg" d="${frame}"/>
      </g>
    </svg>`;
  }

  function ensure() {
    if (el) return el;
    if (typeof document === 'undefined') return null;
    el = document.getElementById('interlude');
    if (!el) return null;
    el.innerHTML = `
      <div class="il-sky il-sky-a"></div><div class="il-sky il-sky-b"></div>
      <div class="il-stars"></div>
      ${svg()}
      <div class="il-veil"></div>
      <div class="il-mist"><i></i><i></i><i></i></div>
      <div class="il-rain"></div>
      <div class="il-bolt"></div>
      <div class="il-vignette"></div>
      <div class="il-scrim"></div>
      <div class="il-card">
        <div class="il-kicker"></div>
        <div class="il-title"></div>
        <div class="il-rule" aria-hidden="true"><i></i><b></b><i></i></div>
        <div class="il-chips"></div>
        <div class="il-sub"></div>
      </div>`;
    return el;
  }

  /* ---------------- the card ---------------- */

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = (n) => '£' + Math.round(n || 0).toLocaleString('en-GB');

  /* How somebody left, in the words the room was told. A banishment
     whose role was kept back (a veiled day) says only that. */
  function gone(p, s) {
    if (p.alive) return null;
    if (p.out === 'murdered') return 'poisoned';
    if (p.out === 'left') return 'left';
    const b = (s.banished || []).find(x => x.id === p.id);
    if (p.out === 'ashore' && !(b && (b.role === 'traitor' || b.role === 'faithful'))) return 'left ashore';
    if (p.out === 'exposed' || (b && b.exposed)) return 'Traitor';
    if (b && (b.role === 'traitor' || b.role === 'faithful')) return b.role === 'traitor' ? 'Traitor' : 'Faithful';
    return 'banished';
  }

  // the round table on the night of the Last Boat comes after dark
  const afterBoats = (s) => !!(s && s.boats && s.boats.day === s.day && s.boats.stage === 'done');

  const ROMAN = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE'];

  /* What the card says on the way into `to`, from the public state
     alone. `chips` is only drawn at the start of a day and at the fire. */
  function cardFor(to, s, o = {}) {
    if (!s) return null;
    const day = (s.day | 0);
    const dayWord = 'Day ' + (day + 1);
    const weather = o.weather && typeof Weather !== 'undefined' ? Weather.word(o.weather) : '';
    const last = typeof Session !== 'undefined' && Session.finaleNext ? Session.finaleNext() : false;
    const chips = () => (s.players || []).slice().sort((a, b) => a.seat - b.seat)
      .map(p => ({ name: p.name, gone: gone(p, s), you: !!p.local }));
    if (to === 'tasks') {
      return { kicker: day === 0 ? 'The first day' : weather, title: 'DAY ' + (ROMAN[day] || day + 1),
               chips: chips(), pot: s.pot | 0, twist: o.twist || null, full: true };
    }
    if (to === 'finale') {
      return { kicker: 'The last night', title: 'THE FIRE OF TRUTH', chips: chips(), pot: s.pot | 0, full: true };
    }
    if (to === 'boats') return { kicker: dayWord + ' · Dusk', title: 'THE LAST BOAT' };
    if (to === 'night') return { kicker: dayWord, title: 'NIGHT FALLS' };
    if (to === 'breakfast') return { kicker: dayWord + (weather ? ' · ' + weather : ''), title: 'MORNING' };
    if (to === 'table') return { kicker: last ? 'The last table' : dayWord, title: 'THE ROUND TABLE' };
    return null;
  }

  function paintCard(card) {
    const c = el.querySelector('.il-card');
    if (!c) return;
    c.classList.toggle('full', !!(card && card.full));
    c.querySelector('.il-kicker').textContent = (card && card.kicker) || '';
    const title = (card && card.title) || '';
    c.querySelector('.il-title').textContent = title;
    // long titles ("THE FIRE OF TRUTH") are sized down to stay on one line
    if (c.style && c.style.setProperty) c.style.setProperty('--il-n', String(Math.max(8, title.length)));
    c.querySelector('.il-chips').innerHTML = card && card.chips
      ? card.chips.map(p => `<span class="il-chip${p.gone ? ' gone' : ''}${p.you ? ' you' : ''}">${esc(p.name)}`
          + (p.gone ? `<em>${esc(p.gone)}</em>` : '') + '</span>').join('')
      : '';
    const sub = [];
    if (card && card.full && card.pot !== undefined) sub.push('<b>' + money(card.pot) + '</b> in the pot');
    if (card && card.twist) sub.push('<span class="il-twist">' + esc(card.twist) + '</span>');
    c.querySelector('.il-sub').innerHTML = sub.join('');
  }

  /* The shade under the card grows to hold it: a card with a long
     title and two rows of names must never stand above its own shade. */
  function fitScrim(root) {
    const scrim = root.querySelector && root.querySelector('.il-scrim');
    const c = root.querySelector && root.querySelector('.il-card');
    if (!scrim || !c || !c.getBoundingClientRect || !root.getBoundingClientRect) return;
    scrim.style.height = '';
    const box = root.getBoundingClientRect(), r = c.getBoundingClientRect();
    if (!box.height) return;
    const need = box.bottom - r.top + 0.12 * box.height;
    if (need > scrim.getBoundingClientRect().height) scrim.style.height = Math.min(box.height, need) + 'px';
  }

  /* ---------------- sound ---------------- */

  /* What you hear before you see the room. */
  const SOUNDS = {
    tasks: ['il-bell', 'il-creak'],
    night: ['il-steps', 'key-turn'],
    breakfast: ['il-dawn'],
    boats: ['bl-lap', 'il-creak'],
    table: ['il-chairs'],
    finale: ['il-crackle'],
  };

  function sound(to, weather) {
    if (typeof AudioBus === 'undefined' || !AudioBus.ready) return;
    (SOUNDS[to] || []).forEach((n, i) => setTimeout(() => AudioBus.play(n), i * 650));
    if (weather === 'rain' || weather === 'storm') AudioBus.play('il-rain', { bus: 'ambience', storm: weather === 'storm' });
    if (weather === 'storm') setTimeout(() => AudioBus.play('il-thunder', { bus: 'ambience' }), 900);
  }

  const noiseBurst = (ctx, len, decay) => {
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * decay));
    const src = ctx.createBufferSource(); src.buffer = buf;
    return src;
  };
  const gainAt = (ctx, v) => { const g = ctx.createGain(); g.gain.value = v; return g; };

  if (typeof AudioBus !== 'undefined') {
    // a big bell, far off: a few inharmonic partials, a long ring
    AudioBus.define('il-bell', (ctx, dest) => {
      const t = ctx.currentTime;
      for (const [m, v, len] of [[1, 0.16, 3.6], [2.0, 0.08, 2.6], [2.76, 0.06, 2.0], [5.4, 0.03, 1.1], [0.5, 0.10, 4.0]]) {
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 196 * m;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(v, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + len);
        o.connect(g); g.connect(dest); o.start(t); o.stop(t + len + 0.1);
      }
    });
    // an old door on its hinges: noise through a sweeping narrow band
    AudioBus.define('il-creak', (ctx, dest) => {
      const t = ctx.currentTime;
      const src = noiseBurst(ctx, 1.2, 0.9);
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 18;
      bp.frequency.setValueAtTime(520, t); bp.frequency.linearRampToValueAtTime(880, t + 0.5);
      bp.frequency.linearRampToValueAtTime(610, t + 1.1);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.15);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);
      src.connect(bp); bp.connect(g); g.connect(dest); src.start(t);
    });
    // footsteps on a stone stair
    AudioBus.define('il-steps', (ctx, dest) => {
      const t = ctx.currentTime;
      for (let k = 0; k < 5; k++) {
        const src = noiseBurst(ctx, 0.12, 0.025);
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420 + (k % 2) * 90;
        const g = gainAt(ctx, 0.55 - k * 0.07);
        src.connect(lp); lp.connect(g); g.connect(dest); src.start(t + k * 0.42);
      }
    });
    // the first bird, and a cup set down
    AudioBus.define('il-dawn', (ctx, dest) => {
      const t = ctx.currentTime;
      for (const [at, f0, f1] of [[0, 2600, 3900], [0.18, 3100, 2500], [0.9, 2800, 4100], [1.05, 3300, 2700]]) {
        const o = ctx.createOscillator(); o.type = 'sine';
        o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(f1, t + at + 0.12);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t + at); g.gain.exponentialRampToValueAtTime(0.05, t + at + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + at + 0.14);
        o.connect(g); g.connect(dest); o.start(t + at); o.stop(t + at + 0.2);
      }
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = 2350;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t + 1.5); g.gain.exponentialRampToValueAtTime(0.07, t + 1.505);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.9);
      o.connect(g); g.connect(dest); o.start(t + 1.5); o.stop(t + 2);
    });
    // chairs drawn back on a stone floor
    AudioBus.define('il-chairs', (ctx, dest) => {
      const t = ctx.currentTime;
      for (const at of [0, 0.35, 0.8]) {
        const src = noiseBurst(ctx, 0.4, 0.2);
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3;
        bp.frequency.setValueAtTime(300, t + at); bp.frequency.linearRampToValueAtTime(700, t + at + 0.3);
        const g = gainAt(ctx, 0.32);
        src.connect(bp); bp.connect(g); g.connect(dest); src.start(t + at);
      }
    });
    // a fire catching: a low roar and a scatter of cracks
    AudioBus.define('il-crackle', (ctx, dest) => {
      const t = ctx.currentTime;
      const roar = noiseBurst(ctx, 2.4, 1.6);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + 0.8);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
      roar.connect(lp); lp.connect(g); g.connect(dest); roar.start(t);
      for (let k = 0; k < 9; k++) {
        const c = noiseBurst(ctx, 0.03, 0.004);
        const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800;
        const cg = gainAt(ctx, 0.12 + Math.random() * 0.14);
        c.connect(hp); hp.connect(cg); cg.connect(dest); c.start(t + 0.2 + Math.random() * 1.8);
      }
    });
    /* Rain against the windows: a soft, dark wash with a scatter of
       drops on the glass. Kept low and under 2 kHz — a bright hiss
       across the whole band is what made it grate. */
    AudioBus.define('il-rain', (ctx, dest, o = {}) => {
      const t = ctx.currentTime, len = 2.8;
      const peak = o.storm ? 0.05 : 0.035;
      const src = noiseBurst(ctx, len, 6);
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 220;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.storm ? 1700 : 1300; lp.Q.value = 0.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.9);
      g.gain.setValueAtTime(peak, t + 1.6);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(dest); src.start(t);
      // drops: short, soft, mid-pitched taps, thinning as the wash fades
      const drops = o.storm ? 22 : 14;
      for (let k = 0; k < drops; k++) {
        const at = 0.25 + Math.pow(Math.random(), 1.4) * 2.1;
        const d = noiseBurst(ctx, 0.02, 0.004);
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.5;
        bp.frequency.value = 900 + Math.random() * 1300;
        const dg = gainAt(ctx, 0.012 + Math.random() * 0.018);
        d.connect(bp); bp.connect(dg); dg.connect(dest); d.start(t + at);
      }
    });
    // thunder rolling round the glen
    AudioBus.define('il-thunder', (ctx, dest, o = {}) => {
      const t = ctx.currentTime;
      const len = 3.2;
      const src = noiseBurst(ctx, len, 1.3);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
      lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(120, t + len);
      const g = ctx.createGain();
      const v = o.gain === undefined ? 0.7 : o.gain;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.12);
      g.gain.exponentialRampToValueAtTime(v * 0.5, t + 0.9);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      src.connect(lp); lp.connect(g); g.connect(dest); src.start(t);
    });
  }

  /* ---------------- playing it ---------------- */

  const sleep = (ms, signal) => new Promise(resolve => {
    if (signal && signal.aborted) return resolve(false);
    const done = () => { clearTimeout(t); if (signal) signal.removeEventListener('abort', done); resolve(!(signal && signal.aborted)); };
    const t = setTimeout(done, ms);
    if (signal) signal.addEventListener('abort', done, { once: true });
  });

  /* The day's weather for the room being entered: the fire has its own. */
  function weatherFor(to, s) {
    if (!s || typeof Weather === 'undefined') return 'clear';
    return to === 'finale' ? Weather.forFinale(s.seed, s.day) : Weather.forDay(s.seed, s.day);
  }

  /* Paint the castle, run `work(lifted)` underneath it, hold until the
     new room has been drawn, then lift. `lifted` resolves as the
     painting starts to clear, which is when the new room may begin: a
     scene waits on it, so Claudia's first word is never said under the
     card. Returns false if it was cancelled. */
  async function play(o, work) {
    const signal = o.signal;
    const root = ensure();
    let lift;
    const lifted = new Promise(r => { lift = r; });
    if (!root) { await work(lifted); lift(); return true; }
    const me = {};
    owner = me;
    const s = typeof Session !== 'undefined' ? Session.state : null;
    const to = o.to;
    const [from, hour] = to === 'table' && afterBoats(s) ? ['dusk', 'night'] : HOURS[to] || ['golden', 'golden'];
    const weather = o.weather || weatherFor(to, s);
    const card = o.card !== undefined ? o.card : cardFor(to, s, { weather, twist: o.twist });
    const min = (card && card.full ? MIN_CARD : MIN) * 1000;
    /* The hour it turns from is painted at once, without transitions,
       so last time's colours never slide into this time's. */
    root.className = `il-reset h-${from} to-${hour} w-${weather} for-${to}${card && card.full ? ' full' : ''}`;
    paintCard(card);
    void root.offsetWidth;            // restart every animation from its first frame
    root.classList.remove('il-reset');
    void root.offsetWidth;
    root.classList.add('on');
    fitScrim(root);
    /* The band needs no help here: the old room's cue fades out over a
       second and a half as it is torn down underneath, and the new one
       fades in over as long when the room begins — a crossfade across
       the painting, with these sounds in the middle of it. */
    sound(to, weather);
    const t0 = Date.now();
    try {
      if (!await sleep(min * SWAP_AT, signal)) return false;
      root.classList.add('turn');     // the hour starts to change
      const turned = Date.now();
      await work(lifted);
      if (signal && signal.aborted) return false;
      const drawn = typeof Engine !== 'undefined' && Engine.drawn ? Engine.drawn() : Promise.resolve();
      await Promise.race([drawn, sleep(DRAWN_CAP)]);
      if (!await sleep(Math.max(0, min - (Date.now() - t0), TURN_MS - (Date.now() - turned)), signal)) return false;
      return true;
    } finally {
      lift();
      if (owner === me) { owner = null; root.classList.remove('on', 'turn'); }
    }
  }

  return { play, cardFor, weatherFor, HOURS, MIN, MIN_CARD,
           get showing() { return !!owner; } };
})();

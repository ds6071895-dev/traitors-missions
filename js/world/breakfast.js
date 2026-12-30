/* ------------------------------------------------------------------
   breakfast.js — what is on the breakfast table.

   A place laid for everybody (mat, plate, fork, knife, spoon, side
   plate, napkin in its ring, cup and saucer, a glass of juice) with a
   breakfast on it, and a crowded middle: bread, pastries, toast, tea,
   porridge, cheese, fruit, hot dishes and jam.

   Everything of one surface goes into one mesh with its colours on the
   vertices, so a table for twelve is nine meshes however much is on it.
   Nothing stands taller than a teapot: across the table is a face.
   Nothing lies in the same plane as what it lies on, either.
------------------------------------------------------------------ */
const Breakfast = (() => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const PI = Math.PI, TAU = PI * 2;
  const C = {
    china: '#f4f1ea', blue: '#2f4f7d', gilt: '#c79a3f', silver: '#d9dbdd', wood: '#5e3b20',
    crust: '#a9682c', crumb: '#f0dcb0', toast: '#c98c48', pastry: '#c9812f', scone: '#d9ab68',
    egg: '#fbf7ec', yolk: '#f2a516', bacon: '#a83a2c', fat: '#ecc4a4', sausage: '#8a4726', pudding: '#2a1a17',
    tomato: '#c8301c', mushroom: '#a5835f', gill: '#5b412c', bean: '#c4622a', parsley: '#3f7a2c', tattie: '#d9b36c',
    oat: '#e2d2ae', berry: '#33386b', rasp: '#b3203c', butter: '#f6df8c', jam: '#6d0f1e', marmalade: '#d8770f', honey: '#c98612',
    apple: '#a8241e', green: '#7f9f35', orange: '#e4871d', grape: '#4a1e45', pear: '#b9b040', stalk: '#5a4327',
    cheddar: '#e8b552', brie: '#f4ead0', salmon: '#ee8a63', tea: '#5b2a10', milk: '#fdfaf2', juice: '#f29a1f',
    mat: '#2f4638', napkin: '#7b1f2c',
  };

  function lay(g, seats, { top, z0, z1, keep = [] }) {
    const bins = {};
    const rng = U.makeRng(4127);
    const low = GameState.data.settings.quality === 'low';
    const seg = (n) => (low ? Math.max(6, Math.round(n * 0.6)) : n);
    const col = new THREE.Color();

    /* One piece, into the pile for its surface. `m` stands it where it
       goes; `tint(x, y, z)` darkens it by place, before it is moved. */
    function put(bin, colour, geo, m, tint) {
      const n = geo.index ? geo.toNonIndexed() : geo, p = n.attributes.position;
      if (n !== geo) geo.dispose();
      col.set(C[colour] || colour);
      const c = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        const k = tint ? tint(p.getX(i), p.getY(i), p.getZ(i)) : 1;
        c[i * 3] = col.r * k; c[i * 3 + 1] = col.g * k; c[i * 3 + 2] = col.b * k;
      }
      n.setAttribute('color', new THREE.BufferAttribute(c, 3));
      if (m) n.applyMatrix4(m);
      (bins[bin] = bins[bin] || []).push(n);
    }
    const at = (x, y, z, ry = 0, s = 1) => new THREE.Matrix4().makeRotationY(ry)
      .scale(Array.isArray(s) ? V(...s) : V(s, s, s)).setPosition(x, y, z);
    const on = (base, x, y, z, ry, s) => base.clone().multiply(at(x, y, z, ry, s));
    const ball = (r, w = 10, h = 7) => new THREE.SphereGeometry(r, seg(w), seg(h));
    const disc = (r, h, n = 14) => new THREE.CylinderGeometry(r, r, h, seg(n)).translate(0, h / 2, 0);
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
    const turn = (list, n = 20) => CastleProps.lathe(list, seg(n));
    const tube = (pts, r, n = 10, k = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), seg(n), r, k, false);
    // a flat shape of thickness h, lying down
    const flat = (pts, h) => {
      const s = new THREE.Shape(); pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
      return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 6 }).rotateX(-PI / 2);
    };
    // lumps and bumps, so that nothing baked is a perfect solid
    const rough = (geo, k, f = 40) => {
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const n = 1 + k * (Math.sin(x * f + 1) * Math.sin(z * f * 1.3 + 2) + Math.sin(y * f * 1.7 + x * f));
        p.setXYZ(i, x * n, y * n, z * n);
      }
      geo.computeVertexNormals(); return geo;
    };

    /* ---------------- crockery and cutlery ---------------- */
    const plate = (b, x, y, z, r, rim = 'blue') => {
      put('china', 'china', turn([[0, 0], [r * .58, 0], [r * .66, .004], [r * .97, .017], [r, .021], [r * .96, .0215], [r * .68, .009], [r * .6, .007], [0, .007]], 28), on(b, x, y, z));
      if (rim) put('china', rim, new THREE.TorusGeometry(r * .985, .0022, 4, seg(32)).rotateX(PI / 2), on(b, x, y + .021, z));
    };
    const outline = (rows) => rows.map(([w, z]) => [w, z]).concat(rows.slice().reverse().map(([w, z]) => [-w, z]));
    const handle = [[.0035, .02], [.004, .06], [.0065, .098], [.004, .104]];
    const fork = (b, x, y, z, ry = 0, s = 1) => {
      const m = on(b, x, y, z, ry, s);
      put('silver', 'silver', flat(outline([[.011, -.052], [.012, -.035], [.007, -.02], [.0035, -.008]].concat(handle)), .003), m);
      for (const k of [-1.5, -.5, .5, 1.5]) put('silver', 'silver', box(.0032, .003, .044), m.clone().multiply(at(k * .0062, 0, -.073)));
    };
    const knife = (b, x, y, z, ry = 0, s = 1) => put('silver', 'silver',
      flat([[-.002, -.105], [.004, -.1], [.0085, -.08], [.0085, .0], [.006, .008], [.007, .1], [.003, .108], [-.003, .108], [-.005, .1], [-.0045, .0], [-.004, -.09]], .0035), on(b, x, y, z, ry, s));
    const spoon = (b, x, y, z, ry = 0, s = 1) => {
      const m = on(b, x, y, z, ry, s);
      put('silver', 'silver', flat(outline([[.003, -.035]].concat(handle)), .003), m);
      put('silver', 'silver', ball(.02, 12, 8), m.clone().multiply(at(0, .004, -.062, 0, [.75, .2, 1.25])));
    };
    const cup = (b, x, y, z, ry = 0) => {
      plate(b, x, y, z, .073, 'blue');
      const m = on(b, x, y + .009, z, ry);
      put('china', 'china', turn([[.02, 0], [.024, .004], [.022, .008], [.034, .03], [.041, .06], [.038, .06], [.03, .03], [0, .02]], 20), m);
      put('china', 'china', new THREE.TorusGeometry(.017, .0035, 5, 12), m.clone().multiply(at(.05, .035, 0)));
      put('gloss', 'tea', disc(.036, .002), m.clone().multiply(at(0, .049, 0)));
      spoon(b, x - .05, y + .017, z + .012, .35, .55);
    };
    const juice = (b, x, y, z) => {
      put('glass', '#eaf6fb', turn([[0, 0], [.026, 0], [.034, .1], [.0325, .1], [.025, .006], [0, .006]], 16), on(b, x, y, z));
      put('gloss', 'juice', new THREE.CylinderGeometry(.0305, .0245, .07, seg(14)).translate(0, .043, 0), on(b, x, y, z));
    };

    /* ---------------- things to eat ---------------- */
    const slice = (b, x, y, z, ry = 0, tilt = 0, s = 1) => {
      const pts = [[-.045, .045], [-.048, -.02], [-.044, -.045], [-.02, -.053], [.02, -.053], [.044, -.045], [.048, -.02], [.045, .045]];
      const m = on(b, x, y, z, ry, s).multiply(new THREE.Matrix4().makeRotationX(tilt));
      put('bread', 'crust', flat(pts, .012), m);
      put('bread', 'crumb', flat(pts.map(p => [p[0] * .9, p[1] * .9]), .0144), m.clone().multiply(at(0, -.0012, 0)), (px, py, pz) => .8 + .2 * Math.min(1, Math.hypot(px, pz) * 20));
    };
    const croissant = (b, x, y, z, ry, s = 1) => {
      const m = on(b, x, y, z, ry, s);
      for (let i = -3; i <= 3; i++) {
        const a = i * .36, r = .024 - Math.abs(i) * .0042;
        put('bread', 'pastry', ball(r, 9, 7), m.clone().multiply(at(Math.sin(a) * .06, r * .85, .06 - Math.cos(a) * .06, -a, [1.05, .95, 1.15])),
          (px, py) => .72 + .38 * (.5 - py / r * .5) + .1 * (i & 1));
      }
    };
    const loaf = (b, x, y, z, ry) => {
      const m = on(b, x, y, z, ry);
      put('bread', 'crust', rough(ball(.08, 20, 12), .02).applyMatrix4(at(0, .05, 0, 0, [1.7, .75, 1])), m, (px, py) => .72 + py * 4);
      for (const k of [-.07, -.02, .03, .08]) put('bread', 'crumb', ball(.03, 8, 5), m.clone().multiply(at(k, .1 - Math.abs(k) * .16, 0, .5, [.28, .3, 1.3])));
    };
    const egg = (b, x, y, z, s = 1) => {
      const geo = turn([[0, 0], [.036, 0], [.04, .003], [.032, .006], [0, .007]], 16), p = geo.attributes.position, o = rng() * 6;
      for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + .13 * Math.sin(a * 3 + o) + .07 * Math.sin(a * 5 + o); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
      put('gloss', 'egg', geo, on(b, x, y, z, 0, s));
      put('gloss', 'yolk', ball(.0165, 12, 8), on(b, x + .003, y + .006, z, 0, [s, s * .6, s]));
    };
    const rasher = (b, x, y, z, ry, s = 1) => {
      for (const [w, off, c] of [[.013, 0, 'bacon'], [.0065, .0125, 'fat'], [.005, -.0105, 'fat']]) {
        const geo = new THREE.BoxGeometry(.1, .003, w, seg(14), 1, 1), p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) { p.setY(i, p.getY(i) + .004 + .0035 * Math.sin(p.getX(i) * 150)); p.setZ(i, p.getZ(i) + off + .004 * Math.sin(p.getX(i) * 60)); }
        geo.computeVertexNormals(); put('gloss', c, geo, on(b, x, y, z, ry, s));
      }
    };
    const banger = (b, x, y, z, ry, s = 1) => put('gloss', 'sausage', new THREE.CapsuleGeometry(.0125, .058, 4, seg(10)).rotateZ(PI / 2).translate(0, .0125, 0),
      on(b, x, y, z, ry, s), (px) => .82 + .3 * Math.abs(Math.sin(px * 90)));
    const tomato = (b, x, y, z, s = 1) => {
      put('gloss', 'tomato', new THREE.SphereGeometry(.022, seg(12), 5, 0, TAU, PI / 2, PI / 2).translate(0, .018, 0), on(b, x, y, z, 0, s));
      put('gloss', '#e0523a', disc(.0215, .002, 12), on(b, x, y + .0175 * s, z, 0, s), (px, py, pz) => (Math.hypot(px, pz) > .015 ? .8 : 1.1));
    };
    const mushroom = (b, x, y, z, s = 1) => put('gloss', 'mushroom', new THREE.SphereGeometry(.016, seg(10), 5, 0, TAU, 0, PI / 2), on(b, x, y, z, 0, [s, s * .8, s]), (px, py) => .7 + py * 22);
    const pudding = (b, x, y, z) => put('gloss', 'pudding', disc(.021, .011, 14), on(b, x, y, z));
    const beans = (b, x, y, z, r, n) => {
      put('gloss', '#b9531f', ball(r, 14, 6), on(b, x, y + .001, z, 0, [1, .1, .85]));
      for (let i = 0; i < n; i++) { const a = rng() * TAU, d = Math.sqrt(rng()) * r * .8; put('gloss', 'bean', ball(.0055, 6, 5), on(b, x + Math.cos(a) * d, y + .005, z + Math.sin(a) * d * .85, a, [1.5, 1, 1])); }
    };
    const sprig = (b, x, y, z) => { for (let i = 0; i < 4; i++) put('gloss', 'parsley', ball(.006, 6, 4), on(b, x + Math.cos(i * 1.7) * .006, y + .004 + i % 2 * .003, z + Math.sin(i * 1.7) * .006)); };
    const berries = (b, x, y, z, r, n) => { for (let i = 0; i < n; i++) { const a = i * 2.4, d = r * Math.sqrt((i + .3) / n); put('gloss', i % 3 ? 'berry' : 'rasp', ball(.0085, 7, 5), on(b, x + Math.cos(a) * d, y, z + Math.sin(a) * d)); } };

    // what somebody asked the kitchen for
    const MENUS = [
      (b, y) => {                                   // the full Scottish
        egg(b, -.045, y, -.045, 1.05); egg(b, .028, y, -.062, .95);
        rasher(b, .045, y, .012, .5); rasher(b, .058, y + .003, .034, .62);
        banger(b, -.03, y, .052, -.15); banger(b, -.026, y, .08, -.05);
        tomato(b, .083, y, -.03); mushroom(b, .078, y, .068); mushroom(b, .05, y, .075, .85); mushroom(b, .092, y, .042, .8);
        pudding(b, -.088, y, .012); beans(b, -.012, y, .008, .03, 14); sprig(b, -.082, y, .05);
      },
      (b, y) => {                                   // eggs on toast with salmon
        slice(b, -.03, y, -.01, .3); slice(b, .035, y + .004, .02, -.5);
        for (let i = 0; i < 12; i++) put('gloss', i % 3 ? '#f8d768' : '#fae79b', rough(ball(.014, 8, 6), .12, 160), on(b, -.045 + rng() * .075, y + .022 + rng() * .008, -.035 + rng() * .06, i));
        for (let i = 0; i < 4; i++) put('gloss', 'salmon', ball(.026, 10, 6), on(b, .055 + (i % 2) * .02, y + .02 + i * .003, .035 - i * .02, i, [1.1, .22, .6]), (px) => .9 + .14 * Math.sin(px * 420));
        tomato(b, -.08, y, .055); sprig(b, .02, y + .034, -.02); sprig(b, -.06, y, .08);
      },
      (b, y) => {                                   // porridge, and a scone beside it
        put('china', 'china', turn([[.03, 0], [.034, .006], [.06, .022], [.082, .05], [.078, .05], [.055, .024], [0, .014]], 24), on(b, 0, y, 0));
        put('china', 'blue', new THREE.TorusGeometry(.08, .0022, 4, seg(28)).rotateX(PI / 2), on(b, 0, y + .05, 0));
        put('bread', 'oat', rough(turn([[.071, 0], [.05, .006], [0, .008]], 20), .01, 200), on(b, 0, y + .036, 0));
        put('gloss', 'honey', ball(.022, 10, 6), on(b, -.018, y + .042, .012, 0, [1.2, .15, .9]));
        berries(b, .02, y + .046, -.014, .03, 9);
      },
      (b, y) => {                                   // sausage, tattie scones and eggs
        for (const [x, z, a] of [[-.055, -.03, .3], [-.03, -.05, 1.1]]) put('bread', 'tattie', flat([[-.045, .035], [.045, .035], [0, -.045]], .008), on(b, x, y + (a > 1 ? .0085 : 0), z, a), (px, py, pz) => .78 + .3 * Math.abs(Math.sin(px * 130) * Math.sin(pz * 110)));
        egg(b, .048, y, -.04, 1.1); banger(b, .04, y, .035, .5); banger(b, .062, y, .052, .55); banger(b, .018, y, .02, .45);
        pudding(b, -.04, y, .04); pudding(b, -.07, y, .058); mushroom(b, -.01, y, .08); mushroom(b, .014, y, .076, .8); tomato(b, -.088, y, .022, .9);
      },
    ];

    /* ---------------- a place at the table ---------------- */
    seats.forEach((s, i) => {
      const side = s.pos.x > 0 ? 1 : -1;
      // x is their right hand, z is toward them
      const b = new THREE.Matrix4().makeRotationY(side * PI / 2).setPosition(side * .5, top, s.pos.z);
      put('cloth', 'mat', box(.56, .004, .39), on(b, 0, 0, .02));
      for (const e of [-1, 1]) put('cloth', 'gilt', box(.56, .001, .004), on(b, 0, .004, .02 + e * .183));
      const y = .004;
      plate(b, 0, y, 0, .148, i % 2 ? 'gilt' : 'blue');
      fork(b, -.182, y, .01, .02); fork(b, -.218, y, .018, -.02, .86);
      knife(b, .182, y, .01, 0); spoon(b, .214, y, .02);
      MENUS[(i * 3 + (i >> 2)) % 4](b, y + .0085);
      // side plate, toast and butter
      plate(b, -.37, 0, -.05, .08, 'blue');
      slice(b, -.375, .009, -.05, .5 + i, 0, .85); put('gloss', 'butter', box(.026, .009, .02), on(b, -.375, .0205, -.05, i));
      knife(b, -.32, .021, -.045, .1, .7);
      // napkin, rolled through a silver ring
      put('cloth', 'napkin', new THREE.CylinderGeometry(.017, .013, .15, seg(10)).rotateX(PI / 2).translate(0, .016, 0), on(b, -.37, 0, .13, .12), (px, py) => .8 + 8 * py);
      put('silver', 'silver', new THREE.TorusGeometry(.0185, .004, 5, seg(14)).translate(0, .017, 0), on(b, -.37, 0, .13, .12));
      cup(b, .37, 0, -.03, -.5); juice(b, .285, 0, -.13);
      // and one boiled egg
      put('china', 'china', turn([[.017, 0], [.008, .01], [.009, .02], [.02, .035], [.018, .036], [0, .025]], 14), on(b, -.235, 0, -.135));
      put('gloss', '#d9a47c', ball(.019, 12, 9), on(b, -.235, .042, -.135, 0, [1, 1.25, 1]));
    });

    /* ---------------- down the middle ----------------
       Each of these is a set piece about 40 cm long, `z` its middle. */
    const base = (z, x = 0, ry = 0) => at(x, top + .008, z, ry);
    const board = (b, w, d) => put('wood', 'wood', box(w, .018, d), b);
    const pot = (b, x, z, colour) => {
      put('glass', '#eaf6fb', turn([[0, 0], [.027, 0], [.03, .006], [.03, .042], [.026, .048], [.024, .048], [.027, .04], [.027, .004], [0, .003]], 14), on(b, x, 0, z));
      put('gloss', colour, disc(.0255, .034, 14), on(b, x, .004, z)); spoon(b, x + .006, .044, z - .01, 1 + z * 9, .6);
    };
    const jug = (b, x, z, h, c, ry = 0) => {
      const k = h / .13, m = on(b, x, 0, z, ry, k);
      put('china', 'china', turn([[.03, 0], [.042, .03], [.04, .06], [.027, .1], [.033, .13], [.03, .13], [.024, .1], [0, .09]], 18), m);
      put('china', 'china', new THREE.TorusGeometry(.028, .0045, 5, 14, PI * 1.1).rotateZ(-PI / 2 - .1), m.clone().multiply(at(.034, .072, 0)));
      put('china', 'blue', new THREE.TorusGeometry(.0425, .002, 4, seg(22)).rotateX(PI / 2), m.clone().multiply(at(0, .035, 0)));
      if (c) put('gloss', c, disc(.0265, .002), m.clone().multiply(at(0, .112, 0)));
    };
    const teapot = (b, x, z, ry) => {
      const m = on(b, x, 0, z, ry);
      put('china', 'china', turn([[.04, 0], [.042, .008], [.072, .035], [.078, .065], [.06, .1], [.036, .112], [0, .113]], 24), m);
      put('china', 'blue', new THREE.TorusGeometry(.0785, .0022, 4, seg(28)).rotateX(PI / 2), m.clone().multiply(at(0, .064, 0)));
      put('china', 'china', turn([[.038, 0], [.03, .012], [.006, .02], [.011, .03], [0, .038]], 16), m.clone().multiply(at(0, .112, 0)));
      put('china', 'china', tube([[.06, .045, 0], [.1, .06, 0], [.115, .1, 0], [.135, .115, 0]], .0095, 10, 8), m);
      put('china', 'china', tube([[-.066, .085, 0], [-.115, .095, 0], [-.12, .05, 0], [-.074, .04, 0]], .0055, 12, 6), m);
    };
    const platter = (b, rx, rz) => {
      put('silver', 'silver', turn([[0, 0], [.7, 0], [.8, .006], [1, .016], [.99, .02], [.78, .01], [0, .009]], 32), b.clone().multiply(at(0, 0, 0, 0, [rx, 1, rz])));
    };
    const stand = (b, x, z, r, h) => put('china', 'china', turn([[.05, 0], [.048, .006], [.012, .016], [.011, h - .016], [.03, h - .008], [r, h - .004], [r + .004, h + .006], [r - .004, h + .005], [0, h]], 28), on(b, x, 0, z));

    const SETS = [
      // toast in its rack, butter, three jams
      (z) => {
        const b = base(z);
        put('silver', 'silver', box(.09, .005, .2), on(b, .1, .006, 0));
        for (let i = 0; i < 6; i++) {
          const k = -.085 + i * .034;
          put('silver', 'silver', new THREE.TorusGeometry(.042, .0018, 4, seg(14), PI), on(b, .1, .012, k));
          if (i < 5) slice(b, .1, .058, k + .024, 0, -PI / 2, .95);
        }
        plate(b, -.1, 0, -.1, .085, 'gilt');
        put('gloss', 'butter', box(.05, .032, .09), on(b, -.1, .009, -.1, .4)); put('gloss', 'butter', box(.05, .026, .01), on(b, -.068, .009, -.035, .7));
        knife(b, -.045, .019, -.1, .3, .75);
        pot(b, -.15, .06, 'jam'); pot(b, -.08, .08, 'marmalade'); pot(b, -.15, .135, 'honey');
      },
      // croissants and pastries, two tiers
      (z) => {
        const b = base(z);
        stand(b, 0, 0, .165, .055); stand(on(b, 0, .055, 0), 0, 0, .095, .085);
        for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; croissant(b, Math.cos(a) * .122, .06, Math.sin(a) * .122, -a + PI / 2, .82); }
        for (let i = 0; i < 5; i++) {
          const a = i / 5 * TAU + .3, m = on(b, Math.cos(a) * .056, .1405, Math.sin(a) * .056, a);
          put('bread', 'pastry', turn([[.028, 0], [.033, .008], [.03, .016], [.02, .013], [0, .012]], 14), m, (px, py) => .75 + py * 20);
          put('gloss', i % 2 ? 'jam' : '#f7d774', ball(.018, 10, 6), m.clone().multiply(at(0, .012, 0, 0, [1, .35, 1])));
        }
      },
      // the hot dish: sausages, bacon, eggs, tomatoes
      (z) => {
        const b = base(z), y = .0095; platter(b, .15, .215);
        for (let i = 0; i < 6; i++) banger(b, -.02 + (i % 2) * .008, y + (i > 3 ? .02 : 0), -.15 + (i % 4) * .027 + (i > 3 ? .014 : 0), .05 * i, 1.15);
        for (let i = 0; i < 7; i++) rasher(b, .01 - (i % 3) * .012, y + i * .0035, -.02 + (i % 4) * .017, .15 * (i % 3), 1.2);
        for (const [x, k] of [[-.055, .085], [.03, .075], [-.01, .135]]) egg(b, x, y, k, 1.05);
        for (const [x, k] of [[.085, -.09], [.1, -.045], [-.095, -.06], [.09, .03], [-.1, -.01]]) tomato(b, x, y, k);
        for (const [x, k] of [[.06, .14], [.085, .1], [-.075, .13]]) mushroom(b, x, y, k, 1.1);
        sprig(b, .1, y, .07); sprig(b, -.1, y, .05);
        fork(b, .19, .001, .02, 0, 1.15);
      },
      // tea
      (z) => {
        const b = base(z); teapot(b, .05, -.07, .7); jug(b, -.11, .04, .095, 'milk', 2.6);
        put('china', 'china', turn([[.026, 0], [.04, .02], [.042, .045], [.038, .045], [.034, .02], [0, .015]], 18), on(b, .03, 0, .13));
        for (let i = 0; i < 9; i++) put('china', '#ffffff', box(.012, .012, .012), on(b, .03 + Math.cos(i * 2.4) * .02, .03 + (i % 3) * .007, .13 + Math.sin(i * 2.4) * .02, i));
        cup(b, -.13, 0, -.12, 1.8); pot(b, .14, .1, 'honey');
      },
      // a loaf, cut
      (z) => {
        const b = base(z); board(b, .36, .36); const t = on(b, 0, .018, 0);
        loaf(t, -.07, 0, -.01, PI / 2 + .12); for (let i = 0; i < 5; i++) slice(t, .07 + (i % 2) * .008, .002 + i * .0135, -.05 + i * .022, .3 + i * .12, 0, 1.05);
        put('wood', '#3d2618', box(.018, .016, .1), on(t, .15, 0, .11, .06)); put('silver', 'silver', box(.0025, .022, .17), on(t, .142, .001, -.025, .06));
        for (let i = 0; i < 12; i++) put('bread', 'crumb', ball(.003, 5, 4), on(t, -.1 + rng() * .2, .002, .02 + rng() * .14));
      },
      // fruit
      (z) => {
        const b = base(z);
        put('silver', 'silver', turn([[.06, 0], [.058, .006], [.02, .018], [.022, .035], [.09, .055], [.16, .09], [.156, .093], [.085, .062], [0, .05]], 28), b);
        const F = ['apple', 'orange', 'green', 'apple', 'pear', 'orange', 'green'];
        F.forEach((c, i) => { const a = i / 7 * TAU; put(c === 'orange' ? 'bread' : 'gloss', c, ball(.037, 14, 10), on(b, Math.cos(a) * .1, .108, Math.sin(a) * .1, a, c === 'pear' ? [.92, 1.2, .92] : [1, .93, 1]), (px, py) => .85 + .2 * Math.sin(px * 60 + py * 30)); });
        for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; put(i ? 'gloss' : 'bread', i ? ['', 'green', 'apple'][i] : 'orange', ball(.036, 14, 10), on(b, Math.cos(a) * .043, .152, Math.sin(a) * .043, a)); put('wood', 'stalk', disc(.0016, .016, 5), on(b, Math.cos(a) * .043, .184, Math.sin(a) * .043)); }
        for (let i = 0; i < 26; i++) { const k = i / 26; put('gloss', 'grape', ball(.0125, 8, 6), on(b, .115 + k * .055 + (rng() - .5) * .03, .135 - k * .105, -.02 + (rng() - .5) * .055 * (1.3 - k)), () => .8 + rng() * .02); }
      },
      // cheese, and oatcakes to put it on
      (z) => {
        const b = base(z); board(b, .32, .34); const t = on(b, 0, .018, 0);
        put('bread', 'cheddar', flat([[-.06, .05], [.06, .05], [-.06, -.05]], .055), on(t, -.06, 0, -.09, .3));
        put('bread', 'brie', new THREE.CylinderGeometry(.062, .062, .032, seg(24), 1, false, .5, TAU - .9).translate(0, .016, 0), on(t, .08, 0, -.06));
        for (let i = 0; i < 6; i++) put('bread', 'scone', disc(.031, .005, 14), on(t, -.1 + i * .032, .001 + (i % 2) * .0055, .095 + (i % 3) * .008), (px, py, pz) => .8 + .2 * Math.sin(px * 300) * Math.sin(pz * 280));
        berries(t, .02, .009, .03, .035, 12); knife(t, -.03, .001, .035, 1.4, .9);
      },
      // scones and shortbread, cream and jam
      (z) => {
        const b = base(z); stand(b, .02, -.05, .125, .06);
        for (let i = 0; i < 8; i++) { const a = i / 6 * TAU, u = i > 5, r = u ? .035 * (i % 2 ? 1 : -1) : .078; const m = on(b, .02 + (u ? r : Math.cos(a) * r), .0655 + (u ? .036 : 0), -.05 + (u ? 0 : Math.sin(a) * r));
          put('bread', 'scone', turn([[0, 0], [.03, 0], [.034, .012], [.032, .028], [.024, .035], [0, .036]], 14), m, (px, py) => (py > .026 ? .82 : 1.12)); }
        pot(b, -.12, .11, 'jam'); pot(b, .12, .12, 'jam');
        put('china', 'china', turn([[.025, 0], [.045, .025], [.05, .045], [.046, .045], [.04, .025], [0, .012]], 18), on(b, 0, 0, .14));
        put('gloss', 'milk', rough(ball(.041, 14, 8), .05, 90), on(b, 0, .036, .14, 0, [1, .4, 1]));
      },
      // porridge in the tureen, cream beside it
      (z) => {
        const b = base(z);
        put('china', 'china', turn([[.06, 0], [.058, .012], [.09, .035], [.122, .075], [.12, .1], [.128, .106], [.118, .107], [.114, .075], [0, .04]], 28), on(b, .02, 0, -.05));
        put('china', 'gilt', new THREE.TorusGeometry(.1275, .0025, 4, seg(32)).rotateX(PI / 2), on(b, .02, .106, -.05));
        put('bread', 'oat', rough(turn([[.113, 0], [.07, .009], [0, .01]], 24), .01, 150), on(b, .02, .083, -.05)); berries(b, .02, .097, -.05, .04, 11);
        put('silver', 'silver', tube([[.06, .1, -.03], [.11, .13, .0], [.17, .165, .03]], .0045, 8, 6), b);
        jug(b, -.1, .13, .11, 'milk', 2.4); pot(b, .1, .15, 'honey');
      },
      // pancakes, and a jug of juice
      (z) => {
        const b = base(z); plate(b, -.05, 0, -.06, .125, 'gilt');
        for (let i = 0; i < 8; i++) put('bread', 'toast', turn([[0, 0], [.066, 0], [.073, .005], [.066, .0105], [0, .0112]], 20), on(b, -.05 + (rng() - .5) * .012, .009 + i * .0114, -.06 + (rng() - .5) * .012), (px, py, pz) => (Math.hypot(px, pz) > .064 ? 1.35 : .92));
        put('gloss', 'butter', box(.024, .012, .024), on(b, -.05, .1015, -.06, .4)); berries(b, .035, .018, -.115, .02, 5);
        put('gloss', 'honey', ball(.045, 14, 6), on(b, -.045, .1, -.055, 0, [1, .06, .8]));
        put('glass', '#eaf6fb', turn([[0, 0], [.045, 0], [.056, .05], [.05, .12], [.04, .16], [.046, .185], [.044, .185], [.037, .16], [.047, .12], [.053, .05], [.043, .005], [0, .005]], 20), on(b, .08, 0, .11));
        put('gloss', 'juice', turn([[0, .008], [.042, .008], [.051, .05], [.045, .12], [0, .12]], 18), on(b, .08, 0, .11));
        put('glass', '#eaf6fb', new THREE.TorusGeometry(.036, .005, 6, 14, PI * 1.1).rotateZ(-PI / 2), on(b, .125, .105, .11));
      },
    ];
    const step = .42, first = z0 + .42;
    let k = 0;
    for (let z = first; z <= z1 - .3; z += .02) {
      const c = keep.find(q => Math.abs(q - z) < .285);
      if (c !== undefined) { z = c + .285 - .02 + 1e-6; continue; }
      SETS[k++ % SETS.length](z);
      z += step - .02;
    }
    // salt and pepper between the places
    const rows = [...new Set(seats.map(s => s.pos.z))].sort((a, b) => a - b);
    for (let i = 1; i < rows.length; i++) for (const side of [-1, 1]) {
      const b = at(side * .4, top, (rows[i] + rows[i - 1]) / 2);
      for (const [dx, c] of [[-.022, '#f7f5ef'], [.022, '#40352e']]) {
        put('silver', 'silver', turn([[.016, 0], [.017, .006], [.011, .02], [.015, .04], [.012, .052], [0, .056]], 12), on(b, dx, 0, 0));
        put('china', c, disc(.0085, .002, 8), on(b, dx, .0555, 0));
      }
    }

    /* ---------------- into meshes ---------------- */
    const surf = (kind, o) => CastleSurfaces.material(kind, Object.assign({ vertexColors: true, color: '#ffffff' }, o));
    const MATS = {
      china: () => surf('china', { roughness: .25 }),
      silver: () => surf('metal', { roughness: .24, metalness: .55 }),
      cloth: () => surf('linen', { roughness: 1 }),
      wood: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 }),
      bread: () => surf('skin', { roughness: .85 }),
      gloss: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34 }),
      glass: () => new THREE.MeshStandardMaterial({ color: '#e6f4fa', roughness: .08, metalness: .1, transparent: true, opacity: .3, depthWrite: false }),
    };
    const out = new THREE.Group(); out.name = 'breakfast';
    for (const id in bins) {
      const list = bins[id], total = list.reduce((n, p) => n + p.attributes.position.count, 0);
      const geo = new THREE.BufferGeometry();
      for (const key of ['position', 'normal', 'color']) {
        const a = new Float32Array(total * 3); let i = 0;
        for (const p of list) { a.set(p.attributes[key].array, i); i += p.attributes[key].array.length; }
        geo.setAttribute(key, new THREE.BufferAttribute(a, 3));
      }
      list.forEach(p => p.dispose());
      EstateMaterials.uv(geo, .14); geo.computeBoundingSphere();
      out.add(new THREE.Mesh(geo, MATS[id]()));
    }
    g.add(out);
    return out;
  }

  return { lay };
})();

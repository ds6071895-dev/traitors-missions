/* ------------------------------------------------------------------
   shore.js — the landing, for the Last Boat.

   A timber quay on the near loch at last light: clinker boats moored
   stern-in, one short of enough, a coracle on its own at the end, a
   chest with the day's money open beside the presenter, lanterns, a
   beacon, and mist coming down off the water.

   Everything here is in the scene's own frame (see `Estate.build`, which
   turns the landing so the loch is always -z). `EstateLayout.landing`
   owns the ground it stands on. The set knows nothing about the game: it
   is told which boats there are and asked where a seat is.
------------------------------------------------------------------ */
const Shore = (() => {

  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const WATER = 1.0;
  const GAP = 2.75;                  // between moorings
  const MOORED = -4.35;              // the middle of a boat tied up at the quay
  const RIDE = 0.17;                 // how high a hull sits: the loch must never show through the bottom boards
  const FLOOR = -0.10;               // the bottom boards, in the boat's own frame
  const LEN = 4.7;

  // [hull, the strake along the top, the words on the stern]
  const PAINT = {
    Selkie:  ['#2c5876', '#e8dcc0', '#f4ead2'], Kelpie: ['#7d2f2c', '#ead9b4', '#f6e8c8'],
    Heron:   ['#2f5c4b', '#e4d3a4', '#f3e7c6'], Thistle: ['#55406f', '#e6d6c4', '#f3e6da'],
    Curlew:  ['#a86f2b', '#2b3a44', '#fff1d0'], Osprey: ['#39454f', '#d9b468', '#f6e2b4'],
  };

  /* ---------------- a clinker boat ----------------
     Lofted: a line for the keel, one for the gunwale and one for the
     half-breadth, all along the length, and seven planks a side between
     them, each lapped a little over the one below it. */

  const lerp = (a, b, t) => a + (b - a) * t;
  const beam = (u) => (u < 0.42 ? lerp(0.60, 0.80, Math.sin(u / 0.42 * Math.PI / 2))
    : 0.80 * (1 - Math.pow((u - 0.42) / 0.58, 2.3)) + 0.015);
  const keel = (u) => -0.27 + 0.10 * Math.pow(Math.max(0, 1 - u / 0.25), 2) + 0.62 * Math.pow(Math.max(0, (u - 0.72) / 0.28), 2.6);
  const sheer = (u) => 0.40 + 0.09 * Math.pow(1 - u, 2.2) + 0.34 * Math.pow(u, 3.2);
  const at = (u) => LEN / 2 - u * LEN;           // stern at +z, bow at -z

  function hull(o) {
    const N = o.low ? 12 : 22, J = 7;
    const pos = [], col = [], c = new THREE.Color();
    const push = (a, b, d, e, k) => { for (const p of [a, b, d, b, e, d]) { pos.push(p[0], p[1], p[2]); col.push(k.r, k.g, k.b); } };
    const rng = U.makeRng(o.seed || 1);
    const on = (u, v, out) => {
      const b = beam(u), k = keel(u), s = sheer(u);
      const n = Math.sqrt(Math.max(0, 1 - v));
      return [b * Math.pow(v, 0.52) + out * (0.5 + 0.5 * v), lerp(k, s, Math.pow(v, 1.42)) - out * n * 0.8, at(u)];
    };
    for (const side of [-1, 1]) {
      const flip = (p) => [p[0] * side, p[1], p[2]];
      const face = (a, b, d, e, k) => (side > 0 ? push(a, b, d, e, k) : push(b, a, e, d, k));
      for (let j = 0; j < J; j++) {
        const v0 = j / J, v1 = (j + 1) / J, top = j === J - 1;
        const plank = 0.90 + rng() * 0.18;
        for (let i = 0; i < N; i++) {
          const u0 = i / N, u1 = (i + 1) / N;
          c.set(top ? o.trim : o.paint).multiplyScalar(plank * (0.95 + rng() * 0.07) * (top ? 1 : 0.86 + 0.14 * v1));
          // below the water it is all weed and tar
          if (v1 < 0.42) c.lerp(new THREE.Color('#20221d'), 0.55);
          const lap = 0.022;
          const a = flip(on(u0, v0, lap)), b = flip(on(u1, v0, lap)), d = flip(on(u0, v1, 0.004)), e = flip(on(u1, v1, 0.004));
          face(a, b, d, e, c);
          if (j) {
            // the underside of the lap: a dark line the length of the boat
            c.multiplyScalar(0.35);
            face(flip(on(u0, v0, 0.004)), flip(on(u1, v0, 0.004)), a, b, c);
          }
        }
      }
    }
    // the transom
    const T = 10, stern = [];
    for (let j = 0; j <= T; j++) stern.push(on(0, j / T, 0.01));
    c.set(o.paint).multiplyScalar(0.96);
    for (let j = 0; j < T; j++) {
      const a = stern[j], b = stern[j + 1], z = at(0) + 0.004;
      push([-a[0], a[1], z], [a[0], a[1], z], [-b[0], b[1], z], [b[0], b[1], z], c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }

  // the inside: bare varnished boards, ribs, thwarts, gunwales, stem
  function inside(low) {
    const parts = [];
    const add = (g, x, y, z, ry = 0, rx = 0, rz = 0) => {
      if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry);
      g.translate(x, y, z); parts.push(EstateMaterials.uv(g, 1.1)); return g;
    };
    const N = low ? 10 : 18, J = 5, pos = [];
    const on = (u, v) => [Math.max(0, beam(u) * Math.pow(v, 0.52) - 0.03), lerp(keel(u), sheer(u), Math.pow(v, 1.42)) + 0.02 * (1 - v), at(u)];
    for (const side of [-1, 1]) for (let j = 0; j < J; j++) for (let i = 0; i < N; i++) {
      const u0 = i / N, u1 = (i + 1) / N, v0 = j / J, v1 = (j + 1) / J;
      const p = [on(u0, v0), on(u1, v0), on(u0, v1), on(u1, v1)].map(q => [q[0] * side, q[1], q[2]]);
      const order = side > 0 ? [1, 0, 3, 0, 2, 3] : [0, 1, 2, 1, 3, 2];
      for (const k of order) pos.push(...p[k]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    parts.push(EstateMaterials.uv(g, 1.1));
    add(new THREE.BoxGeometry(1.02, 0.6, 0.05), 0, 0.18, at(0) - 0.035);                                   // inside the transom
    for (const x of [-0.30, -0.1, 0.1, 0.30]) add(new THREE.BoxGeometry(0.17, 0.025, 2.9), x, FLOOR - 0.012, 0.35);
    // ribs, bent to the planking
    for (let i = 1; i < (low ? 6 : 12); i++) {
      const u = i / (low ? 6.6 : 12.6);
      for (const side of [-1, 1]) {
        const pts = [];
        for (let j = 0; j <= 5; j++) { const p = on(u, 0.14 + 0.84 * j / 5); pts.push(V(side * Math.max(0, p[0] - 0.012), p[1] + 0.004, p[2])); }
        parts.push(EstateMaterials.uv(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), low ? 5 : 9, 0.017, 4), 1.1));
      }
    }
    // a sole under the boards, right out to the planks
    {
      const wide = (u) => { let a = 0, b = 1; for (let k = 0; k < 14; k++) { const m = (a + b) / 2; if (on(u, m)[1] < FLOOR - 0.03) a = m; else b = m; } return keel(u) > FLOOR - 0.03 ? 0 : on(u, b)[0] - 0.02; };
      const p2 = [];
      for (let i = 0; i < 20; i++) {
        const u0 = i / 20, u1 = (i + 1) / 20, a = wide(u0), b = wide(u1), y = FLOOR - 0.03;
        p2.push(-a, y, at(u0), a, y, at(u0), -b, y, at(u1), a, y, at(u0), b, y, at(u1), -b, y, at(u1));
      }
      const q = new THREE.BufferGeometry();
      q.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3)); q.computeVertexNormals();
      parts.push(EstateMaterials.uv(q, 0.8));
    }
    add(new THREE.BoxGeometry(1.46, 0.045, 0.25), 0, 0.235, -0.12);                                        // the rower's thwart
    add(new THREE.BoxGeometry(1.0, 0.045, 0.22), 0, 0.26, -1.25);                                          // one forward
    add(new THREE.BoxGeometry(1.28, 0.05, 0.50), 0, 0.235, 1.72);                                          // the stern sheets
    // gunwales, bent round the sheer
    for (const side of [-1, 1]) {
      const pts = [];
      for (let i = 0; i <= 14; i++) { const u = i / 14 * 0.985; pts.push(V(side * beam(u), sheer(u) + 0.012, at(u))); }
      parts.push(EstateMaterials.uv(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), low ? 14 : 28, 0.043, 6), 1.1));
      add(new THREE.BoxGeometry(0.07, 0.07, 0.16), side * 0.775, sheer(0.46) + 0.05, 0.34);                // the rowlock's block
    }
    // stem, keel and a bench knee or two
    const stem = [];
    for (let i = 0; i <= 8; i++) { const u = 0.70 + 0.30 * i / 8; stem.push(V(0, keel(u) - 0.01, at(u) - 0.01)); }
    stem.push(V(0, sheer(1) + 0.16, at(1) - 0.05));
    parts.push(EstateMaterials.uv(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stem), low ? 10 : 20, 0.035, 5), 1.1));
    return EstateMaterials.merge(parts);
  }

  function nameplate(name, colour) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 512, 128);
    g.fillStyle = colour; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'italic 700 84px Georgia, "Times New Roman", serif';
    g.fillText(name, 256, 66);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
  }

  function oar(low) {
    const parts = [];
    const shaft = new THREE.CylinderGeometry(0.021, 0.026, 2.55, low ? 5 : 8); shaft.rotateZ(Math.PI / 2); shaft.translate(0.72, 0, 0);
    const blade = new THREE.BoxGeometry(0.62, 0.018, 0.13); blade.translate(2.22, 0, 0);
    const grip = new THREE.CylinderGeometry(0.018, 0.018, 0.16, 6); grip.rotateZ(Math.PI / 2); grip.translate(-0.60, 0, 0);
    parts.push(shaft, blade, grip);
    parts.forEach(p => EstateMaterials.uv(p, 1));
    return EstateMaterials.merge(parts);       // along +x from the rowlock, the handle inboard at -0.68
  }

  /* ---------------- light ---------------- */

  const GOLD = new THREE.Color('#ffc277'), RED = new THREE.Color('#ff4a2c'), DIM = new THREE.Color('#6d5a45');

  /* Where people stand when they first come down: a loose crowd on the
     quay and the shingle behind it, everybody with a clear view. */
  function homes(count) {
    const out = [], front = Math.min(count, 6), rows = [front, count - front];
    rows.forEach((k, row) => {
      for (let i = 0; i < k; i++) {
        const x = (i - (k - 1) / 2) * (row ? 1.9 : 1.75), z = 3.5 + row * 1.6 + Math.abs(x) * -0.10;
        out.push({ x, z });
      }
    });
    return out;
  }

  // the presenter's place, between two boats and never in front of one
  const spotFor = (n) => V(n % 2 ? GAP / 2 : 0, EstateLayout.landing.deck.y, -0.15);

  /* ---------------- the set ---------------- */

  function build(parent, o = {}) {
    const low = GameState.data.settings.quality === 'low';
    const medium = GameState.data.settings.quality === 'medium';
    const L = EstateLayout.landing, Y = L.deck.y;
    const g = new THREE.Group(); g.name = 'landing'; parent.add(g);
    const rng = U.makeRng((o.seed || 5) ^ 0x51e);
    const ground = o.ground || (() => Y);
    const list = (o.boats && o.boats.length ? o.boats : ['Selkie', 'Kelpie', 'Heron'].map((name, i) => ({ id: 'b' + i, name, cap: 2 })));

    const wood = EstateMaterials.material('timber', { color: '#9b8268', roughness: 0.92 });
    const dark = EstateMaterials.material('timber', { color: '#5f5042', roughness: 0.95 });
    const varnish = EstateMaterials.material('timber', { color: '#c89a68', roughness: 0.58 });
    varnish.side = THREE.DoubleSide;
    const iron = EstateMaterials.material('iron');
    const rope = new THREE.MeshStandardMaterial({ color: '#b59a6c', roughness: 1 });
    const batches = new Map();
    const put = (geo, mat, x = 0, y = 0, z = 0, ry = 0, scale = 1.6) => {
      if (ry) geo.rotateY(ry);
      geo.translate(x, y, z);
      EstateMaterials.uv(geo, scale);
      if (!batches.has(mat)) batches.set(mat, []);
      batches.get(mat).push(geo.index ? geo.toNonIndexed() : geo);
    };
    const box = (mat, w, h, d, x, y, z, ry) => put(new THREE.BoxGeometry(w, h, d), mat, x, y, z, ry);

    /* ---- the quay: boards across it, no two quite level ---- */
    const D = L.deck, half = D.half, depth = D.back - D.front, mid = (D.back + D.front) / 2;
    for (let x = -half + 0.1; x < half; x += 0.205) {
      const long = depth + (rng() - 0.5) * 0.10;
      const b = new THREE.BoxGeometry(0.187, 0.055, long);
      b.rotateZ((rng() - 0.5) * 0.012);
      put(b, rng() < 0.22 ? dark : wood, x, Y - 0.032 + rng() * 0.006, mid);
    }
    for (const z of [D.front + 0.12, mid, D.back - 0.14]) box(dark, half * 2, 0.16, 0.16, 0, Y - 0.145, z);
    box(dark, half * 2 + 0.1, 0.24, 0.10, 0, Y - 0.12, D.front - 0.055);
    for (let i = 0; i <= 8; i++) {
      const x = -half + 0.2 + i * (half * 2 - 0.4) / 8;
      put(new THREE.CylinderGeometry(0.10, 0.12, 2.9, 8), dark, x, Y - 1.55, D.front + 0.10);
      if (i % 2) put(new THREE.CylinderGeometry(0.09, 0.10, 1.4, 8), dark, x, Y - 0.85, D.back - 0.2);
    }

    /* ---- where everything is moored ---- */
    const n = list.length;
    const slot = (i) => (i - (n - 1) / 2) * GAP;
    const spot = spotFor(n);
    // the chest goes the other side of a boat from her, where a hand can be seen going to it
    const chestAt = V(spot.x + 1.02, Y, 0.0);

    /* ---- lanterns: posts along the quay and up the bank ---- */
    const lamps = [], glowMap = FXTex.dotTexture();
    const lampMat = new THREE.MeshBasicMaterial({ color: GOLD.clone() });
    function halo(x, y, z, size, opacity) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color: GOLD.clone(), transparent: true,
        opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      s.position.set(x, y, z); s.scale.set(size, size, 1); s.renderOrder = 4; s.raycast = () => {};
      return s;
    }
    function lantern(to, x, y, z, k = 1) {
      put(new THREE.CylinderGeometry(0.012, 0.012, 0.10, 5), iron, x, y + 0.24 * k, z);
      put(new THREE.ConeGeometry(0.11 * k, 0.09 * k, 6), iron, x, y + 0.175 * k, z);
      put(new THREE.CylinderGeometry(0.10 * k, 0.10 * k, 0.025, 6), iron, x, y - 0.125 * k, z);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; put(new THREE.CylinderGeometry(0.008, 0.008, 0.25 * k, 4), iron, x + Math.cos(a) * 0.085 * k, y, z + Math.sin(a) * 0.085 * k); }
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.055 * k, 0.07 * k, 0.2 * k, 8), lampMat);
      m.position.set(x, y, z); to.add(m);
      const h = halo(x, y, z, 1.5 * k, 0.55); to.add(h);
      const l = { mesh: m, halo: h, x, y, z, base: 0.55, size: 1.5 * k, seed: rng() * 9, light: null };
      lamps.push(l);
      return l;
    }
    // a post stands between every two boats; the rope of one on each side goes to it
    const posts = [];
    for (let i = 0; i <= n; i++) {
      const x = slot(i) - GAP / 2;
      if (Math.abs(x) > half - 0.3) continue;
      put(new THREE.CylinderGeometry(0.075, 0.09, 1.05, 9), dark, x, Y + 0.42, D.front + 0.16);
      put(new THREE.CylinderGeometry(0.092, 0.092, 0.05, 9), iron, x, Y + 0.93, D.front + 0.16);
      posts.push(x);
    }
    const tall = [-half + 0.45, half - 0.45, ...(n > 3 ? [posts[1], posts[posts.length - 2]] : [])];
    tall.forEach((x, i) => {
      const z = i < 2 ? D.front + 0.4 : D.back - 0.3, side = x < 0 ? 1 : -1;
      put(new THREE.CylinderGeometry(0.05, 0.065, 2.5, 8), dark, x, Y + 1.2, z);
      box(dark, 0.5, 0.05, 0.05, x + side * 0.2, Y + 2.36, z);
      lantern(g, x + side * 0.4, Y + 2.04, z);
    });
    // up the bank: sleepers for steps, and a lantern every few of them
    for (let i = 0; i < 9; i++) {
      const z = 11.2 + i * 1.35, x = -2.4 - i * 0.5;
      const w = o.toBank ? o.toBank(x, z) : ground(x, z);
      if (w > 9) break;
      box(dark, 1.9, 0.16, 0.34, x, w + 0.05, z, 0.35);
      if (i % 3 === 0) {
        const lx = x + 1.35, y = ground(lx, z);
        put(new THREE.CylinderGeometry(0.035, 0.05, 1.5, 7), dark, lx, y + 0.65, z);
        lantern(g, lx, y + 1.50, z, 0.95);
      }
    }
    const lights = [];
    const lightUp = (x, y, z, power, range) => {
      if (low && lights.length) return null;
      const l = new THREE.PointLight('#ffb466', power, range, 1.6); l.position.set(x, y, z); l.userData.base = power;
      g.add(l); lights.push(l); return l;
    };
    lightUp(spot.x, Y + 2.5, 1.5, 9, 13);
    if (!medium && !low) { lightUp(-6.6, Y + 2.0, 0.6, 6, 10); lightUp(6.6, Y + 2.0, 0.6, 6, 10); }

    /* ---- the shingle, a rough edge to it, and things left on it ---- */
    {
      const pos = [], uvs = [], step = 0.7;
      const h = (x, z) => ground(x, z) + 0.045;
      const edge = (x) => 9.7 + 1.1 * Math.sin(x * 0.7) + 0.6 * Math.sin(x * 1.9 + 2);
      for (let x = -12.6; x < 12.6; x += step) for (let z = -2.2; z < 11.5; z += step) {
        if (z + step > edge(x) || Math.abs(x) + step / 2 > 12.4 - 0.9 * Math.sin(z * 0.8) ** 2) continue;
        const q = [[x, z], [x, z + step], [x + step, z], [x + step, z], [x, z + step], [x + step, z + step]];
        for (const [a, b] of q) {
          const onQuay = b > D.front - 0.4 && b < D.back + 0.1 && Math.abs(a) < half + 0.1;
          pos.push(a, onQuay ? Math.min(Y - 0.35, h(a, b)) : h(a, b), b); uvs.push(a / 2.2, b / 2.2);
        }
      }
      const s = new THREE.BufferGeometry();
      s.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      s.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      s.computeVertexNormals();
      const shingle = new THREE.Mesh(s, EstateMaterials.material('gravel', { color: '#b3a893' }));
      shingle.name = 'shingle'; g.add(shingle);
      const stones = new THREE.InstancedMesh(EstateMaterials.uv(new THREE.IcosahedronGeometry(0.5, low ? 0 : 1), 1.2),
        EstateMaterials.material('rock'), low ? 60 : 170);
      const d = new THREE.Object3D();
      for (let i = 0; i < stones.count; i++) {
        const side = rng() < 0.5 ? -1 : 1, along = rng();
        const back = rng() < 0.55;
        const x = back ? (rng() * 2 - 1) * 12.5 : side * (10.9 + rng() * 2.8), z = back ? edge(x) - 0.7 + rng() * 1.8 : -3 + along * 13;
        const r = 0.12 + Math.pow(rng(), 3) * 0.85;
        d.position.set(x, ground(x, z) + r * 0.10, z);
        d.rotation.set(rng() * 3, rng() * 6, rng() * 3); d.scale.set(r * 1.3, r * 0.7, r);
        d.updateMatrix(); stones.setMatrixAt(i, d.matrix);
      }
      stones.computeBoundingSphere(); g.add(stones);
    }
    const blockers = [{ pos: chestAt.clone(), r: 0.55 }];
    // coils of rope, a barrel or two, creels
    for (const [x, z] of [[-9.6, 1.0], [9.3, 1.1]]) for (let i = 0; i < 3; i++) {
      const t = new THREE.TorusGeometry(0.24 - i * 0.012, 0.035, 6, 18); t.rotateX(Math.PI / 2); put(t, rope, x, Y + 0.035 + i * 0.062, z);
    }
    for (const [x, z, r] of [[-9.4, 3.4, 0.33], [-8.7, 3.0, 0.29], [9.5, 3.3, 0.32]]) {
      const b = ground(x, z);
      const pts = [0.82, 0.96, 1, 0.96, 0.82].map((k, i) => new THREE.Vector2(r * k, i * 0.21));
      put(new THREE.LatheGeometry(pts, 14), wood, x, b - 0.01, z); put(new THREE.CylinderGeometry(r * 0.80, r * 0.80, 0.02, 14), dark, x, b + 0.80, z);
      for (const y of [0.17, 0.62]) { const h = new THREE.TorusGeometry(r * 0.955, 0.013, 5, 20); h.rotateX(Math.PI / 2); put(h, iron, x, b + y, z); }
      blockers.push({ pos: V(x, 0, z), r: r + 0.3 });
    }

    /* ---- the money ---- */
    const chest = new THREE.Group(); chest.position.copy(chestAt); chest.rotation.y = -0.22; g.add(chest);
    {
      const parts = [], irons = [];
      const add = (geo, x, y, z, to = parts) => { geo.translate(x, y, z); to.push(EstateMaterials.uv(geo, 1)); };
      add(new THREE.BoxGeometry(0.74, 0.05, 0.46), 0, 0.03, 0);
      for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.74, 0.34, 0.035), 0, 0.2, s * 0.212); add(new THREE.BoxGeometry(0.035, 0.34, 0.40), s * 0.352, 0.2, 0); }
      const lid = new THREE.CylinderGeometry(0.235, 0.235, 0.74, 12, 1, false, 0, Math.PI); lid.rotateZ(Math.PI / 2); lid.rotateX(-1.15); add(lid, 0, 0.47, -0.31);
      for (const x of [-0.27, 0, 0.27]) for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.045, 0.36, 0.012), x, 0.2, s * 0.235, irons);
      add(new THREE.BoxGeometry(0.10, 0.12, 0.02), 0, 0.31, 0.24, irons);
      chest.add(new THREE.Mesh(EstateMaterials.merge(parts), dark));
      chest.add(new THREE.Mesh(EstateMaterials.merge(irons), iron));
      const gold = new THREE.MeshStandardMaterial({ color: '#ffcf62', metalness: 0.55, roughness: 0.3, emissive: '#8a4c08', emissiveIntensity: 0.55 });
      const coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.009, 10), gold, low ? 60 : 190);
      const d = new THREE.Object3D();
      for (let i = 0; i < coins.count; i++) {
        const x = (rng() - 0.5) * 0.64, z = (rng() - 0.5) * 0.36, k = Math.cos(x * 4) * Math.cos(z * 6);
        d.position.set(x, 0.20 + 0.17 * k * Math.sqrt(rng()), z); d.rotation.set((rng() - 0.5) * 1.3, rng() * 6, (rng() - 0.5) * 1.3);
        d.updateMatrix(); coins.setMatrixAt(i, d.matrix);
      }
      chest.add(coins);
      const h = halo(0, 0.5, 0.05, 1.5, 0.30); h.material.color.set('#ffc451'); chest.add(h);
      chest.userData.halo = h; chest.userData.coins = coins;
    }

    /* ---- the beacon: the fire that answers ---- */
    const bx = -half + 1.6, bz = 4.9, by = ground(bx, bz);
    const fire = EstateFire.build({ logs: 0, light: 1.6, range: 17, scale: 1 });
    const cresset = new THREE.Group(); cresset.position.set(bx, by + 1.02, bz); cresset.scale.setScalar(0.46); cresset.add(fire); g.add(cresset);
    for (const c of fire.children) if (c.isMesh && c.geometry.type !== 'PlaneGeometry') c.visible = false;
    for (let i = 0; i < 3; i++) { const a = i * 2.094; const leg = new THREE.CylinderGeometry(0.025, 0.03, 1.2, 6); leg.rotateZ(Math.cos(a) * 0.26); leg.rotateX(-Math.sin(a) * 0.26); put(leg, iron, bx + Math.cos(a) * 0.17 * -1, by + 0.55, bz + Math.sin(a) * 0.17 * -1); }
    for (const [y, r] of [[0.94, 0.27], [1.08, 0.33], [1.22, 0.37]]) { const t = new THREE.TorusGeometry(r, 0.017, 6, 24); t.rotateX(Math.PI / 2); put(t, iron, bx, by + y, bz); }
    for (let i = 0; i < 10; i++) { const a = i * 0.628; const b = new THREE.CylinderGeometry(0.012, 0.012, 0.34, 5); b.rotateZ(-0.28); b.rotateY(-a); put(b, iron, bx + Math.cos(a) * 0.32, by + 1.08, bz + Math.sin(a) * 0.32); }
    blockers.push({ pos: V(bx, 0, bz), r: 0.8 });

    /* ---- the boats ---- */
    const boats = new Map();
    const bare = inside(low), oarGeo = oar(low);
    const painted = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide });
    list.forEach((b, i) => {
      const root = new THREE.Group(); root.position.set(slot(i), WATER + RIDE, b.cap === 1 ? -2.95 : MOORED); g.add(root);
      const rec = { id: b.id, name: b.name, cap: b.cap, root, i, home: root.position.clone(), heading: 0, way: 0,
                    fan: 0, seed: rng() * 9, oars: [], rope: null, lamp: null, row: 0, seats: [], from: 0 };
      if (b.cap === 1) coracle(rec); else rowing(rec, PAINT[b.name] || PAINT.Selkie);
      boats.set(b.id, rec);
    });
    /* They part as they go: the outside ones swing further out, so from the
       quay every boat can still be told from the next. */
    for (const r of boats.values()) r.fan = U.clamp(r.home.x / 9, -1, 1) * 0.42;

    function rowing(r, paint) {
      const h = new THREE.Mesh(hull({ paint: paint[0], trim: paint[1], seed: r.i + 3, low }), painted);
      r.root.add(h, new THREE.Mesh(bare, varnish));
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.80, 0.20), nameplate(r.name, paint[2]));
      plate.position.set(0, 0.30, at(0) + 0.012); r.root.add(plate);
      for (const side of [1, -1]) {
        const pivot = new THREE.Group(); pivot.position.set(side * 0.775, sheer(0.46) + 0.115, 0.34);
        const o2 = new THREE.Mesh(oarGeo, varnish);
        if (side < 0) o2.rotation.y = Math.PI;
        const yaw = new THREE.Group(); yaw.add(o2); pivot.add(yaw); r.root.add(pivot);
        r.oars.push({ side, pivot: yaw });
      }
      const lampRoot = new THREE.Group(); r.root.add(lampRoot);
      r.lamp = boatLamp(lampRoot, 0, sheer(1) + 0.32, at(1) + 0.02);
      r.seats = [{ x: 0, y: FLOOR, z: -0.12, ry: 0 }, { x: 0, y: FLOOR, z: 1.60, ry: Math.PI }];
      r.rope = mooring(r, r.home.x - GAP / 2);
      r.reach = 1.75;
    }
    /* The coracle: a hide bowl for one, turning on its own rope. */
    function coracle(r) {
      const pts = [];
      for (let k = 0; k <= 10; k++) { const a = k / 10 * Math.PI / 2; pts.push(new THREE.Vector2(Math.sin(a) * 0.72 + 0.001, -0.20 + 0.52 * (1 - Math.cos(a)))); }
      const skin = new THREE.Mesh(new THREE.LatheGeometry(pts, low ? 14 : 26), new THREE.MeshStandardMaterial({ color: '#2f2620', roughness: 0.8, side: THREE.DoubleSide }));
      skin.scale.z = 1.18; r.root.add(skin);
      const parts = [];
      const rim = new THREE.TorusGeometry(0.72, 0.035, 6, low ? 16 : 30); rim.rotateX(Math.PI / 2); rim.scale(1, 1, 1.18); rim.translate(0, 0.32, 0); parts.push(rim);
      for (const x of [-0.42, -0.14, 0.14, 0.42]) {
        const c = Math.sqrt(1 - (x / 0.72) ** 2) * 0.70 * 1.18, arc = [];
        for (let k = 0; k <= 8; k++) { const a = -Math.PI / 2 + k / 8 * Math.PI; arc.push(V(x, 0.31 - Math.cos(a) * 0.46 * (1 - 0.35 * Math.abs(x)), Math.sin(a) * c)); }
        parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc), 12, 0.017, 4));
      }
      const sole = new THREE.CircleGeometry(0.60, 18); sole.rotateX(-Math.PI / 2); sole.scale(1, 1, 1.18); sole.translate(0, FLOOR - 0.01, 0); parts.push(sole.toNonIndexed());
      const seat = new THREE.BoxGeometry(1.36, 0.04, 0.26); seat.translate(0, 0.21, 0.08); parts.push(seat);
      const paddle = new THREE.CylinderGeometry(0.018, 0.02, 1.5, 6); paddle.rotateX(1.35); paddle.rotateY(0.5); paddle.translate(0.38, 0.36, -0.1); parts.push(paddle);
      parts.forEach(p => EstateMaterials.uv(p, 1));
      r.root.add(new THREE.Mesh(EstateMaterials.merge(parts), varnish));
      const lampRoot = new THREE.Group(); r.root.add(lampRoot);
      const pole = new THREE.CylinderGeometry(0.014, 0.014, 0.75, 5); pole.translate(0, 0.62, -0.80);
      r.root.add(new THREE.Mesh(EstateMaterials.uv(pole, 1), iron));
      r.lamp = boatLamp(lampRoot, 0, 1.06, -0.80, 0.8);
      r.seats = [{ x: 0, y: FLOOR + 0.02, z: 0.08, ry: Math.PI }];
      r.rope = mooring(r, r.home.x - GAP / 2, 0.6);
      r.reach = 1.35;
    }
    function boatLamp(to, x, y, z, k = 0.72) {
      const parts = [];
      const cap = new THREE.ConeGeometry(0.10 * k, 0.09 * k, 6); cap.translate(x, y + 0.17 * k, z); parts.push(cap);
      const foot = new THREE.CylinderGeometry(0.09 * k, 0.09 * k, 0.03, 6); foot.translate(x, y - 0.13 * k, z); parts.push(foot);
      parts.forEach(p => EstateMaterials.uv(p, 1));
      to.add(new THREE.Mesh(EstateMaterials.merge(parts), iron));
      const mat = new THREE.MeshBasicMaterial({ color: DIM.clone(), fog: false });
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.055 * k, 0.07 * k, 0.2 * k, 8), mat); m.position.set(x, y, z); to.add(m);
      const h = halo(x, y, z, 1.3 * k, 0.1); to.add(h);
      // and what the water makes of it: a broken streak running toward whoever is looking
      const s = new THREE.Mesh(streakGeo(), streakMat(rng() * 9)); s.renderOrder = 3; s.frustumCulled = false; g.add(s);
      return { mesh: m, halo: h, streak: s, k, on: 0, want: 0, colour: GOLD.clone(), local: V(x, y, z) };
    }
    function mooring(r, postX, stern) {
      const x = Math.abs(postX) > half - 0.3 ? r.home.x + GAP / 2 : postX;
      const a = V(x, Y + 0.62, D.front + 0.10), b = V(r.home.x + Math.sign(x - r.home.x) * 0.42, WATER + RIDE + 0.36, r.home.z + (stern || LEN / 2) - 0.05);
      const m = V((a.x + b.x) / 2, Math.min(a.y, b.y) - 0.10, (a.z + b.z) / 2);
      const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, m, b]), 12, 0.014, 5), rope);
      const w = new THREE.TorusGeometry(0.095, 0.017, 5, 14); w.rotateX(Math.PI / 2); put(w, rope, x, Y + 0.62, D.front + 0.16);
      g.add(t); return t;
    }
    function streakGeo() {
      const p = new THREE.PlaneGeometry(1, 1, 1, 1); p.rotateX(-Math.PI / 2); p.translate(0, 0, 0.5); return p;
    }
    function streakMat(seed) {
      return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { uT: { value: 0 }, uC: { value: GOLD.clone() }, uA: { value: 0 }, uS: { value: seed } },
        vertexShader: 'varying vec2 vP; void main(){ vP=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `uniform float uT,uA,uS; uniform vec3 uC; varying vec2 vP;
          void main(){
            float along=1.-vP.y, side=abs(vP.x-.5)*2.;
            float wob=sin(along*46.-uT*2.1+uS)*.5+sin(along*83.+uT*1.3+uS*2.)*.5;
            float w=(.30+.45*along)*(1.+.35*wob);
            float a=smoothstep(w,w*.2,side)*(.45+.55*smoothstep(-.35,.55,wob+.25))*pow(1.-along,1.5)*smoothstep(0.,.03,along);
            gl_FragColor=vec4(uC*a*uA,1.);
            #include <colorspace_fragment>
          }` });
    }

    /* ---- the mist: long flat sheets, far off, coming and going ---- */
    const mist = [];
    if (!low) for (let i = 0; i < 7; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color: '#d9b9b4', transparent: true, depthWrite: false, opacity: 0.12, fog: false }));
      const z = -26 - i * 17;
      s.position.set((rng() - 0.5) * 60, WATER + 1.1 + i * 0.35, z); s.scale.set(48 + i * 14, 3.4 + i * 1.1, 1);
      s.userData = { x: s.position.x, v: 0.12 + rng() * 0.2, a: 0.10 + rng() * 0.09, p: rng() * 6 }; s.raycast = () => {}; s.renderOrder = 2;
      g.add(s); mist.push(s);
    }

    for (const [mat, parts] of batches) g.add(new THREE.Mesh(EstateMaterials.merge(parts), mat));

    /* ---------------- what it does ---------------- */

    let mode = 'gold', lit = lamps.length, away = null, t0 = 0;
    const colour = new THREE.Color(), camAt = V(0, 0, 0), tmp = V(0, 0, 0);
    const STROKE = 3.2;                    // seconds a stroke: long and slow
    const TOP = 0.62;                      // metres a second, once they are under way

    // how far out a boat is, `s` seconds after the ropes came off
    const wayAt = (s) => (s <= 0 ? 0 : s < 6 ? TOP * s * s / 12 : TOP * (s - 3));

    function seatAt(id, k) {
      const r = boats.get(id), s = r && r.seats[k];
      if (!s) return null;
      const c = Math.cos(r.root.rotation.y), n2 = Math.sin(r.root.rotation.y);
      return { pos: V(r.root.position.x + s.x * c + s.z * n2, r.root.position.y + s.y, r.root.position.z - s.x * n2 + s.z * c),
               ry: s.ry + r.root.rotation.y, boat: r };
    }

    function update(dt, t, camera) {
      const calm = GameState.data.settings.reducedMotion;
      if (camera) camAt.copy(camera.position);
      const red = mode === 'red';
      lamps.forEach((l, i) => {
        const on = i < lit ? 1 : 0;
        l.on = U.damp(l.on === undefined ? on : l.on, on, 3, dt);
        const f = calm ? 1 : 0.93 + 0.05 * Math.sin(t * 7.3 + l.seed) + 0.04 * Math.sin(t * 13.1 + l.seed * 3);
        l.halo.material.opacity = l.base * l.on * f; l.halo.scale.setScalar(l.size * (0.85 + 0.15 * f)); l.halo.visible = l.on > 0.02;
        l.halo.material.color.lerp(red ? RED : GOLD, 1 - Math.exp(-3 * dt));
      });
      lampMat.color.lerp(red ? RED : GOLD, 1 - Math.exp(-3 * dt));
      const up = lamps.length ? lit / lamps.length : 1;
      lights.forEach((l) => { l.color.lerp(colour.set(red ? '#ff5a34' : '#ffb466'), 1 - Math.exp(-3 * dt)); l.intensity = U.damp(l.intensity, l.userData.base * up, 3, dt); });

      const s = away === null ? 0 : t - away;
      for (const r of boats.values()) {
        const go = away !== null && r.sails ? s - r.from : 0;
        const turn = r.fan * U.smoothstep(2, 16, go);
        const d = wayAt(go);
        if (go > 0 && r.lastD !== undefined) { const step = d - r.lastD; r.root.position.x += Math.sin(turn) * step; r.root.position.z -= Math.cos(turn) * step; }
        r.lastD = d; r.heading = -turn;
        r.root.rotation.y = -turn;
        const bob = calm ? 0 : Math.sin(t * 1.05 + r.seed) * 0.017 + Math.sin(t * 0.63 + r.seed * 2) * 0.012;
        r.root.position.y = WATER + RIDE + bob;
        r.root.rotation.z = calm ? 0 : Math.sin(t * 0.8 + r.seed * 3) * 0.013;
        r.root.rotation.x = calm ? 0 : Math.sin(t * 0.7 + r.seed) * 0.006;
        if (r.cap === 1 && go > 0) r.root.rotation.y = -turn + Math.sin(t * 0.5) * 0.10;
        if (r.rope) r.rope.visible = away === null;
        // the oars: shipped alongside at the quay, and pulled once they are off
        const pulling = go > 1.2;
        const u = pulling ? ((go - 1.2) % STROKE) / STROKE : 0;
        r.stroke = pulling ? u : -1;
        for (const oa of r.oars) {
          let yaw, dip;
          if (!pulling) { yaw = 1.50; dip = -0.03; }
          else { const drive = u < 0.48, k = drive ? U.smoothstep(0, 1, u / 0.48) : 1 - U.smoothstep(0, 1, (u - 0.48) / 0.52);
            yaw = lerp(0.46, -0.50, k); dip = drive ? 0.215 : 0.03 - 0.10 * Math.sin((u - 0.48) / 0.52 * Math.PI); }
          oa.yaw = U.damp(oa.yaw === undefined ? yaw : oa.yaw, yaw, 9, dt); oa.dip = U.damp(oa.dip === undefined ? dip : oa.dip, dip, 8, dt);
          // +yaw reaches the blade toward the bow: the catch
          oa.pivot.rotation.y = oa.side * oa.yaw; oa.pivot.children[0].rotation.z = -oa.dip;
        }
        const lamp = r.lamp;
        lamp.on = U.damp(lamp.on, lamp.want, 4, dt);
        lamp.colour.lerp(red && r.cap === 2 && lamp.want < 0.9 ? RED : GOLD, 1 - Math.exp(-3 * dt));
        const fl = calm ? 1 : 0.94 + 0.06 * Math.sin(t * 8.7 + r.seed * 5);
        lamp.mesh.material.color.copy(DIM).lerp(lamp.colour, lamp.on);
        lamp.halo.material.color.copy(lamp.colour); lamp.halo.material.opacity = (0.08 + 0.62 * lamp.on) * fl;
        const far = tmp.copy(lamp.local).applyMatrix4(r.root.matrixWorld).distanceTo(camAt);
        lamp.halo.scale.setScalar(1.3 * lamp.k * (1 + Math.min(1.6, far * 0.03)));
        // the streak lies on the water from under the lamp toward the lens
        const dx = camAt.x - tmp.x, dz = camAt.z - tmp.z, dd = Math.hypot(dx, dz) || 1;
        const len = Math.min(16, dd * 0.55);
        lamp.streak.position.set(tmp.x, WATER + 0.03, tmp.z); lamp.streak.rotation.y = Math.atan2(dx, dz);
        lamp.streak.scale.set(0.5 + dd * 0.012, 1, len);
        // moored, there is a boat and a quay where it would lie
        const open = U.smoothstep(3, 9, Math.max(0, -tmp.z - 6)) * (camAt.y > WATER ? 1 : 0);
        lamp.streak.material.uniforms.uT.value = calm ? 0 : t; lamp.streak.material.uniforms.uC.value.copy(lamp.colour);
        lamp.streak.material.uniforms.uA.value = lamp.on * open * 0.75; lamp.streak.visible = lamp.on * open > 0.01;
      }
      for (const m of mist) { const q = m.userData; m.position.x = q.x + Math.sin(t * 0.02 + q.p) * 9; m.material.opacity = q.a * (0.75 + 0.25 * Math.sin(t * 0.11 + q.p)); }
      const h = chest.userData.halo; h.material.opacity = (chest.userData.taken ? 0.05 : 0.26) + (calm ? 0 : 0.04 * Math.sin(t * 2.1));
    }

    return {
      group: g, boats, fire, blockers, chest, chestAt, spot, seatAt, update, lamps, waterY: WATER, deckY: Y,
      seatOpts: { hip: 0.42, hipZ: -0.03, footZ: 0.44, footX: 0.12, chair: false, table: false },
      // light them one at a time: how many are burning
      light(count) { lit = Math.max(0, count); },
      setMode(m) { mode = m; },
      setTaken(on) { chest.userData.taken = !!on; chest.userData.coins.visible = !on; },
      /* How full a boat is, on its own lamp: dark, half, burning. */
      setLoad(id, k) { const r = boats.get(id); if (r) r.lamp.want = k; },
      /* The ropes come off, at the scene clock's `t`. `ids` are the boats
         with somebody in them; an empty one is left at the quay. */
      castOff(t, ids) {
        if (away !== null) return;
        away = t;
        let k = 0;
        for (const r of boats.values()) { r.sails = ids.indexOf(r.id) >= 0; if (r.sails) r.from = 0.35 * k++; }
      },
      get away() { return away; },
      STROKE,
    };
  }

  return { build, homes, spotFor, WATER, GAP };
})();

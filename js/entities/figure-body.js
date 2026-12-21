/* ------------------------------------------------------------------
   figure-body.js — the surfaces a person is made of.

   The skinned surfaces share a single skeleton (figure-skeleton.js).
     skin      head, neck, hands, nose, ears
     coat      the jacket or long coat, with the shirt in its V
     legs      trousers and boots
     hair      cap, locks and braids
     features  eyes, brows and smile
     accent    hat, scarf / sash / cowl, a brooch
   At most six draw calls per person.

   Lofted surfaces follow a series of superellipse rings. UVs are in
   metres (so the weave in `figure-materials.js` is one size from collar
   to cuff), and every vertex knows where it is along the chain, which
   is what its skin weights are made of — a smooth crossfade across
   each joint, never more than four bones.

   Clothes are the surface. There is no body under the jacket to poke
   through it; the jacket is shaped like the body it covers, and the
   trousers are tucked inside its hem.

   Geometry depends only on build and choices, never on colour, so it
   is cached and shared: a table of eight in two builds is two sets of
   buffers. Colour arrives per figure as a vertex-colour attribute
   painted from each vertex's tag (coat, shirt, button…).
------------------------------------------------------------------ */
const FigureBody = (() => {

  const SK = () => FigureSkeleton;
  const TILE = 0.30;                 // metres per weave tile, as figure-materials
  const TAU = Math.PI * 2;
  const ss = (a, b, x) => U.smoothstep(a, b, x);
  const gauss = (d, s) => Math.exp(-(d / s) * (d / s));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------------- the builder ---------------- */

  class Builder {
    constructor() {
      this.p = []; this.n = []; this.uv = []; this.si = []; this.sw = [];
      this.tag = []; this.col = []; this.ix = [];
    }
    get count() { return this.p.length / 3; }

    add(P, u, v, w, tag, col) {
      this.p.push(P.x, P.y, P.z);
      this.n.push(0, 0, 0);
      this.uv.push(u, v);
      const W = norm4(w);
      this.si.push(W[0], W[1], W[2], W[3]);
      this.sw.push(W[4], W[5], W[6], W[7]);
      this.tag.push(tag || 0);
      const c = col || ONE;
      this.col.push(c[0], c[1], c[2]);
      return this.count - 1;
    }

    tri(a, b, c) { this.ix.push(a, b, c); }

    /* Area-weighted normals for one part: the triangles from `i0` and
       the vertices from `v0`. */
    normals(v0, i0) {
      const p = this.p, n = this.n, ix = this.ix;
      for (let i = i0; i < ix.length; i += 3) {
        const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3;
        const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
        const vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        for (const k of [a, b, c]) { n[k] += nx; n[k + 1] += ny; n[k + 2] += nz; }
      }
      for (let k = v0 * 3; k < n.length; k += 3) {
        const l = Math.hypot(n[k], n[k + 1], n[k + 2]) || 1;
        n[k] /= l; n[k + 1] /= l; n[k + 2] /= l;
      }
    }

    /* Flip a part inside out, when its winding came out backwards. */
    flip(v0, i0) {
      const ix = this.ix;
      for (let i = i0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
      for (let k = v0 * 3; k < this.n.length; k++) this.n[k] = -this.n[k];
    }

    averageNormals(list) {
      let x = 0, y = 0, z = 0;
      for (const i of list) { x += this.n[i * 3]; y += this.n[i * 3 + 1]; z += this.n[i * 3 + 2]; }
      const l = Math.hypot(x, y, z) || 1;
      for (const i of list) { this.n[i * 3] = x / l; this.n[i * 3 + 1] = y / l; this.n[i * 3 + 2] = z / l; }
    }

    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
      g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
      g.setIndex(this.count > 65535 ? new THREE.Uint32BufferAttribute(this.ix, 1)
                                    : new THREE.Uint16BufferAttribute(this.ix, 1));
      g.userData.tags = Uint8Array.from(this.tag);
      g.userData.shared = true;
      g.computeBoundingSphere();
      return g;
    }
  }

  const ONE = [1, 1, 1];

  /* Weights in, four out: duplicates merged, the strongest kept, and
     normalised to one. */
  function norm4(w) {
    const m = new Map();
    for (const [b, x] of w) if (x > 1e-4) m.set(b, (m.get(b) || 0) + x);
    const top = [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
    let s = 0;
    for (const t of top) s += t[1];
    if (s <= 0) return [0, 0, 0, 0, 1, 0, 0, 0];
    const out = [0, 0, 0, 0, 0, 0, 0, 0];
    top.forEach((t, i) => { out[i] = t[0]; out[4 + i] = t[1] / s; });
    return out;
  }

  /* Piecewise-linear weights along a chain of [bone, y] nodes, which is
     a smooth bend at every joint and a rigid stretch between repeated
     nodes. `y` is whatever coordinate the chain runs along. */
  function chain(y, nodes) {
    if (y >= nodes[0][1]) return [[nodes[0][0], 1]];
    for (let i = 1; i < nodes.length; i++) {
      const [b0, y0] = nodes[i - 1], [b1, y1] = nodes[i];
      if (y >= y1) {
        const t = (y0 - y) / (y0 - y1 || 1);
        return [[b0, 1 - t], [b1, t]];
      }
    }
    return [[nodes[nodes.length - 1][0], 1]];
  }

  /* Blend a weight list toward another by `k`. */
  function mixW(a, b, k) {
    if (k <= 0) return a;
    if (k >= 1) return b;
    return a.map(([i, w]) => [i, w * (1 - k)]).concat(b.map(([i, w]) => [i, w * k]));
  }

  /* ---------------- profiles ---------------- */

  /* Catmull-Rom through key rows, `sub` samples per interval. Every
     column interpolates, including the first (the height), so a key
     table is a smooth surface rather than a stack of frusta. */
  function sample(rows, sub) {
    if (sub <= 1) return rows.map(r => r.slice());
    const out = [];
    const get = (i) => rows[Math.max(0, Math.min(rows.length - 1, i))];
    for (let i = 0; i < rows.length - 1; i++) {
      const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
      for (let s = 0; s < sub; s++) {
        const t = s / sub, t2 = t * t, t3 = t2 * t;
        out.push(p1.map((_, c) => 0.5 * ((2 * p1[c]) + (-p0[c] + p2[c]) * t
          + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2
          + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3)));
      }
    }
    out.push(rows[rows.length - 1].slice());
    return out;
  }

  /* The same, leaving `a` rows at the start and `b` at the end alone:
     those are folds (a hem turned in, a collar folded to the neck) that
     double back, and a spline through a fold loops. */
  function sampleEnds(rows, sub, a, b) {
    const mid = sample(rows.slice(a, rows.length - b), sub);
    return rows.slice(0, a).map(r => r.slice()).concat(mid, rows.slice(rows.length - b).map(r => r.slice()));
  }

  /* Interpolate one row of a key table at height y (column 0), for the
     things that sit on a surface rather than being it. */
  function rowAt(rows, y) {
    const asc = rows[rows.length - 1][0] > rows[0][0];
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1], b = rows[i];
      if (asc ? y <= b[0] : y >= b[0]) {
        const t = U.clamp((y - a[0]) / ((b[0] - a[0]) || 1), 0, 1);
        return a.map((v, c) => lerp(v, b[c], t));
      }
    }
    return (asc ? y > rows[0][0] : y < rows[0][0]) ? rows[rows.length - 1].slice() : rows[0].slice();
  }

  /* A superellipse ring point: θ = 0 is +ax, θ = π/2 is +az (the
     front). `f` and `b` are the extents in front and behind, `tp`
     narrows the front half toward its tip (a jaw, a toe). */
  function ringPoint(c, ax, az, w, f, b, n, tp, th, out) {
    const cs = Math.cos(th), sn = Math.sin(th);
    const e = 2 / (n || 2);
    const ex = Math.sign(cs) * Math.pow(Math.abs(cs), e);
    const ez = Math.sign(sn) * Math.pow(Math.abs(sn), e);
    const x = w * ex * (1 - (tp || 0) * Math.max(0, ez) * Math.max(0, ez));
    const z = ez > 0 ? f * ez : b * ez;
    return (out || new THREE.Vector3()).set(
      c.x + ax.x * x + az.x * z, c.y + ax.y * x + az.y * z, c.z + ax.z * x + az.z * z);
  }

  const X = new THREE.Vector3(1, 0, 0), Yv = new THREE.Vector3(0, 1, 0),
        Z = new THREE.Vector3(0, 0, 1);

  /* A ring from a profile row, as S+1 points (the last repeats the
     first, for the UV seam). `arc` limits it to part of a turn. */
  function ring(c, ax, az, w, f, b, n, tp, S, disp, arc) {
    const pts = [];
    const a0 = arc ? arc[0] : 0, a1 = arc ? arc[1] : TAU;
    for (let k = 0; k <= S; k++) {
      const th = a0 + (a1 - a0) * (k / S);
      const P = ringPoint(c, ax, az, w, f, b, n, tp, th);
      if (disp) disp(P, th, k);
      pts.push(P);
    }
    return { pts, c: c.clone() };
  }

  /* ---------------- the loft ----------------
     rings: [{ pts:[V3 × S+1], c:V3 }], all the same length.
     o.wt(P, j, k) → weights, o.tag(P, j, k) → tag, o.col(P) → rgb,
     o.skip(j, k) → leave the quad between ring j and j+1 at k open,
     o.closed: the ring is a full turn (seam normals are averaged). */
  function loft(B, rings, o) {
    const v0 = B.count, i0 = B.ix.length;
    const S = rings[0].pts.length - 1;
    const base = [];
    let vAcc = 0;
    for (let j = 0; j < rings.length; j++) {
      const R = rings[j];
      if (j > 0) vAcc += R.c.distanceTo(rings[j - 1].c);
      base.push(B.count);
      let uAcc = 0;
      for (let k = 0; k <= S; k++) {
        const P = R.pts[k];
        if (k > 0) uAcc += P.distanceTo(R.pts[k - 1]);
        const tg = R.tags ? R.tags[k] : o.tag ? o.tag(P, j, k) : 0;
        B.add(P, uAcc / TILE, vAcc / TILE, o.wt(P, j, k), tg, o.col ? o.col(P, j, k) : null);
      }
    }
    for (let j = 0; j < rings.length - 1; j++) {
      for (let k = 0; k < S; k++) {
        if (o.skip && o.skip(j, k)) continue;
        const a = base[j] + k, b = a + 1, c = base[j + 1] + k, d = c + 1;
        B.tri(a, c, b);
        B.tri(b, c, d);
      }
    }
    B.normals(v0, i0);
    // inside out? the sum of normals against the ring centres says
    let dot = 0;
    for (let j = 0; j < rings.length; j++) {
      const c = rings[j].c;
      for (let k = 0; k < S; k += Math.max(1, S >> 3)) {
        const i = base[j] + k;
        dot += B.n[i * 3] * (B.p[i * 3] - c.x) + B.n[i * 3 + 1] * (B.p[i * 3 + 1] - c.y)
             + B.n[i * 3 + 2] * (B.p[i * 3 + 2] - c.z);
      }
    }
    if ((dot < 0) !== !!o.inward) B.flip(v0, i0);
    for (let j = 0; j < rings.length; j++) {
      const R = rings[j];
      // a ring shrunk to a point is a pole: one normal, along the axis
      let size = 0;
      for (const P of R.pts) size = Math.max(size, P.distanceTo(R.c));
      if (size < 1e-5) {
        const list = [];
        for (let k = 0; k <= S; k++) list.push(base[j] + k);
        const nb = rings[j === 0 ? 1 : j - 1].c;
        const ax = R.c.clone().sub(nb).normalize();
        if (o.inward) ax.negate();
        for (const i of list) { B.n[i * 3] = ax.x; B.n[i * 3 + 1] = ax.y; B.n[i * 3 + 2] = ax.z; }
      } else if (o.closed !== false) {
        B.averageNormals([base[j], base[j] + S]);
      }
    }
    return { v0, base, S };
  }

  /* A finished primitive, transformed into place and given weights. */
  function addGeom(B, geo, mat, wt, tag, col) {
    // Keep the primitive's shared vertices, especially on the nested
    // eye surfaces where duplicating each triangle is costly.
    const { position: p, normal: n } = geo.attributes;
    const nm = new THREE.Matrix3().getNormalMatrix(mat);
    const P = new THREE.Vector3(), N = new THREE.Vector3();
    const v0 = B.count;
    for (let i = 0; i < p.count; i++) {
      P.fromBufferAttribute(p, i).applyMatrix4(mat);
      N.fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
      const w = typeof wt === 'function' ? wt(P) : wt;
      B.add(P, (P.x + P.z) / TILE, P.y / TILE, w, typeof tag === 'function' ? tag(P) : tag,
            typeof col === 'function' ? col(P) : col);
      const k = (B.count - 1) * 3;
      B.n[k] = N.x; B.n[k + 1] = N.y; B.n[k + 2] = N.z;
    }
    if (geo.index) {
      for (const index of geo.index.array) B.ix.push(v0 + index);
    } else {
      for (let i = v0; i < B.count; i += 3) B.tri(i, i + 1, i + 2);
    }
    geo.dispose();
  }

  /* A tube along a path of points, with a ring per point. `rad(t)`
     returns [half-width across, half-depth along the normal]; `nrm(t,
     P, T)` the ring's outward reference direction. */
  function tube(B, path, S, rad, o) {
    const rings = [];
    const n = path.length;
    for (let i = 0; i < n; i++) {
      const P = path[i];
      const T = path[Math.min(n - 1, i + 1)].clone().sub(path[Math.max(0, i - 1)]).normalize();
      const t = i / (n - 1);
      let N = o.nrm ? o.nrm(t, P, T) : Yv.clone();
      N = N.clone().sub(T.clone().multiplyScalar(N.dot(T))).normalize();
      const Bn = new THREE.Vector3().crossVectors(T, N).normalize();
      const [rw, rd] = rad(t);
      rings.push(ring(P, Bn, N, rw, rd, rd, o.n || 2, 0, S));
    }
    return loft(B, rings, o);
  }

  /* ---------------- the head ---------------- */
  /* One continuous surface from chin to crown. Features follow the same
     superellipse as the skin, including when a different build is chosen.
     Each row gives height, half-width, front, back and exponent. */
  const HEAD_ALL = [
    [1.477, 0.000, 0.000, 0.000, 2.0],
    [1.480, 0.034, 0.049, 0.032, 2.0],
    [1.489, 0.055, 0.074, 0.054, 2.1],
    [1.506, 0.074, 0.090, 0.073, 2.2],
    [1.530, 0.088, 0.099, 0.087, 2.3],
    [1.552, 0.096, 0.104, 0.098, 2.35],
    [1.578, 0.098, 0.106, 0.105, 2.35],
    [1.605, 0.098, 0.107, 0.109, 2.3],
    [1.638, 0.097, 0.103, 0.108, 2.25],
    [1.663, 0.090, 0.092, 0.101, 2.15],
    [1.685, 0.075, 0.076, 0.087, 2.05],
    [1.702, 0.054, 0.054, 0.064, 2.0],
    [1.712, 0.030, 0.030, 0.035, 2.0],
    [1.716, 0.000, 0.000, 0.000, 2.0],
  ];
  const FACES = [
    { id: 'oval',   jaw: 1.00, cheek: 1.00, nose: 1.00, brow: 1.00 },
    { id: 'square', jaw: 1.16, cheek: 1.03, nose: 1.12, brow: 1.25 },
    { id: 'heart',  jaw: 0.85, cheek: 1.04, nose: 0.88, brow: 0.90 },
    { id: 'round',  jaw: 1.07, cheek: 1.10, nose: 0.97, brow: 0.85 },
    { id: 'long',   jaw: 0.94, cheek: 0.93, nose: 1.18, brow: 1.10 },
  ];

  function headRows(D, face) {
    return HEAD_ALL.map(([y, w, f, b, n]) => {
      const width = 1 + (face.jaw - 1) * ss(1.565, 1.495, y)
                      + (face.cheek - 1) * gauss(y - 1.56, 0.042);
      return [y, w * D.hg * width, f, b, 0, n];
    });
  }

  function headFrontZ(rows, x, y) {
    const [, w, f, , , n] = rowAt(rows, y);
    return f * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / w, n)), 1 / n);
  }

  function oval(B, centre, radii, bone, tag, tint, tilt = 0, yaw = 0, segments = 12) {
    const geo = new THREE.SphereGeometry(1, segments, Math.max(6, segments >> 1));
    geo.scale(...radii).rotateZ(tilt).rotateY(yaw);
    addGeom(B, geo, new THREE.Matrix4().makeTranslation(...centre), [[bone, 1]], tag, tint);
  }

  function buildFace(B, rows, face, I, L, D) {
    const { eye, brow, mouth } = SK().Y;
    const front = (x, y) => headFrontZ(rows, x, y);
    const rings = rows.map(([y, w, f, b, tp, n]) =>
      ring(new THREE.Vector3(0, y, 0), X, Z, w, f, b, n, tp, L.head));
    loft(B.skin, rings, {
      wt: () => [[I.head, 1]],
      col: P => {
        const cheek = gauss(Math.abs(P.x) - 0.063, 0.025) * gauss(P.y - 1.555, 0.016) * ss(0.035, 0.075, P.z);
        return [1 + 0.18 * cheek, 1 - 0.37 * cheek, 1 - 0.29 * cheek];
      },
    });

    const nose = face.nose;
    oval(B.skin, [0, 1.555, front(0, 1.555) - 0.003],
      [0.013 * nose, 0.010 * nose, 0.012 * nose], I.head, 0, [1.04, 0.81, 0.78], 0, 0, 18);

    const eyeX = SK().EYE_X * D.hg, eyeZ = front(eyeX, eye);
    for (const [k, s] of SK().SIDES) {
      const earX = s * rowAt(rows, 1.566)[1];
      oval(B.skin, [earX, 1.566, 0.002], [0.018, 0.025, 0.015], I.head, 0, [1, 0.87, 0.83], -s * 0.25);
      oval(B.skin, [earX + s * 0.006, 1.565, 0.012], [0.008, 0.014, 0.005], I.head, 0, [0.86, 0.58, 0.54], -s * 0.25);

      // Dark oval eyes with a coloured lower iris and a painted catchlight.
      // All layers blink together, so no whites show through the closed eye.
      const x = s * eyeX, yaw = s * 0.34, bone = I['eye_' + k];
      const layer = (dx, dy, dz, rx, ry, rz, tag) => {
        oval(B.features, [x + dx, eye + dy, eyeZ + dz - dx * Math.tan(yaw)],
          [rx, ry, rz], bone, tag, null, 0, yaw, L.eye);
      };
      layer(0, 0, 0.001, 0.0125, 0.0165, 0.005, 0);
      layer(0, -0.001, 0.002, 0.0108, 0.014, 0.005, 1);
      layer(0, 0.002, 0.0035, 0.0101, 0.0134, 0.0046, 0);
      layer(-0.003, 0.007, 0.008, 0.0033, 0.0036, 0.0014, 2);

      const path = [];
      for (let i = 0; i <= 10; i++) {
        const t = i / 10;
        const bx = s * lerp(0.021, 0.063, t) * D.hg;
        const y = brow + 0.006 * Math.sin(Math.PI * t) - 0.003 * t;
        path.push(new THREE.Vector3(bx, y, front(bx, y) + 0.001));
      }
      tube(B.features, path, 8, t => {
        const width = Math.pow(Math.sin(Math.PI * t), 0.4);
        return [width * (0.005 - t * 0.002) * face.brow, 0.003 * width];
      }, { nrm: () => Z, wt: () => [[I['brow_' + k], 1]], tag: () => 4 });
    }

    // A closed smile opens on the jaw bone. The two corners have separate
    // weights for asymmetric expressions. No cut through the cheeks.
    const lip = [];
    const steps = L.level ? 12 : 20;
    for (let i = 0; i <= steps; i++) {
      const u = 2 * i / steps - 1, x = 0.025 * u;
      const y = mouth + 0.005 * u * u, r = Math.sqrt(1 - u * u);
      lip.push(ring(new THREE.Vector3(x, y, front(x, y) + 0.001), Yv, Z,
                    0.0025 * r, 0.002 * r, 0.002 * r, 2, 0, 12));
    }
    loft(B.features, lip, {
      wt: (P, j, k) => {
        const u = 2 * j / steps - 1;
        const corner = Math.abs(u) ** 2;
        const lower = (1 - Math.cos(TAU * k / 12)) / 2;
        return [[I.head, (1 - lower) * (1 - corner)], [I.jaw, lower * (1 - corner)],
                [I[u < 0 ? 'mouth_l' : 'mouth_r'], corner]];
      },
      tag: () => 3,
      col: (P, j, k) => k === 5 || k === 6 ? [2.8, 2, 1.6] : ONE,
    });
    return eyeZ;
  }

  /* ---------------- torso ----------------
     Rows: [y, w, f, b, n]. The shoulders are part of the jacket — the
     sleeves come out of them below the seam, as a tailored sleeve does,
     so a raised arm never shows the end of a cylinder. */
  const TORSO = [
    [0.809, 0.161, 0.088, 0.096, 2.4],
    [0.806, 0.184, 0.115, 0.114, 2.4],
    [0.825, 0.196, 0.123, 0.121, 2.4],
    [0.900, 0.198, 0.126, 0.123, 2.4],
    [1.000, 0.187, 0.121, 0.114, 2.4],
    [1.090, 0.178, 0.120, 0.106, 2.4],
    [1.160, 0.176, 0.124, 0.104, 2.4],
    [1.250, 0.183, 0.129, 0.103, 2.4],
    [1.310, 0.194, 0.125, 0.104, 2.4],
    [1.350, 0.212, 0.117, 0.104, 2.4],
    [1.375, 0.216, 0.110, 0.102, 2.4],
    [1.395, 0.205, 0.104, 0.096, 2.4],
    [1.416, 0.182, 0.094, 0.090, 2.3],
    [1.434, 0.142, 0.080, 0.086, 2.3],
    [1.452, 0.100, 0.069, 0.078, 2.2],
    [1.476, 0.080, 0.063, 0.072, 2.1],
    [1.470, 0.047, 0.036, 0.055, 2.0],
  ];
  const COAT_SKIRT = [
    [0.490, 0.206, 0.112, 0.124, 2.4],   // turned in
    [0.480, 0.220, 0.122, 0.134, 2.4],   // a long coat's hem
    [0.580, 0.208, 0.116, 0.128, 2.4],
    [0.700, 0.196, 0.110, 0.122, 2.4],
  ];

  function torsoRows(long) {
    return long ? COAT_SKIRT.concat(TORSO.slice(2)) : TORSO;
  }

  /* ---------------- limbs ---------------- */

  const SLEEVE = [   // [y, rx, rz]
    [1.413, 0.000, 0.000],
    [1.402, 0.036, 0.044],
    [1.377, 0.058, 0.064],
    [1.340, 0.067, 0.073],
    [1.265, 0.066, 0.071],
    [1.160, 0.061, 0.064],
    [1.100, 0.058, 0.061],
    [1.030, 0.060, 0.063],
    [0.962, 0.057, 0.059],
    [0.924, 0.055, 0.057],
    [0.900, 0.046, 0.048],
  ];
  const SHIRT_CUFF = [
    [0.920, 0.048, 0.050],
    [0.912, 0.057, 0.060],
    [0.878, 0.055, 0.058],
    [0.868, 0.049, 0.051],
    [0.870, 0.021, 0.024],
  ];
  const PALM = [     // [y, half-thickness (x), half-width (z), z]
    [0.888, 0.023, 0.025, 0.000],
    [0.866, 0.020, 0.028, 0.002],
    [0.845, 0.018, 0.036, 0.004],
    [0.822, 0.0175, 0.042, 0.004],
    [0.805, 0.0165, 0.044, 0.002],
    [0.795, 0.012, 0.040, 0.000],
    [0.791, 0.000, 0.000, 0.000],
  ];
  const FINGERS = [  // [bone base, z, radius, length, knuckle y]
    ['index', 0.024, 0.0082, 0.082, 0.803],
    ['fing', 0.008, 0.0088, 0.090, 0.803],
    ['fing', -0.008, 0.0083, 0.085, 0.801],
    ['fing', -0.023, 0.0072, 0.068, 0.797],
  ];
  const LEG = [      // [y, rx, rz, z]
    [1.000, 0.066, 0.074, 0.000],
    [0.900, 0.074, 0.080, 0.002],
    [0.800, 0.080, 0.081, 0.004],
    [0.700, 0.072, 0.076, 0.008],
    [0.600, 0.062, 0.066, 0.008],
    [0.500, 0.056, 0.060, 0.010],
    [0.420, 0.057, 0.060, -0.003],
    [0.320, 0.054, 0.057, -0.004],
    [0.220, 0.051, 0.053, 0.000],
    [0.160, 0.042, 0.043, 0.003],
    [0.125, 0.037, 0.039, 0.005],
    [0.130, 0.030, 0.030, 0.005],
  ];
  const SEAT = [     // [y, w, f, b]
    [1.020, 0.150, 0.090, 0.088],
    [0.960, 0.160, 0.092, 0.096],
    [0.900, 0.163, 0.090, 0.103],
    [0.840, 0.158, 0.088, 0.102],
    [0.800, 0.148, 0.082, 0.095],
    [0.778, 0.120, 0.062, 0.074],
    [0.768, 0.070, 0.035, 0.045],
    [0.764, 0.000, 0.000, 0.000],
  ];
  const SHAFT = [    // [y, rx, rz, z]
    [0.210, 0.043, 0.047, 0.000],
    [0.208, 0.068, 0.070, 0.000],
    [0.175, 0.067, 0.070, 0.000],
    [0.170, 0.062, 0.066, 0.000],
    [0.108, 0.058, 0.067, 0.006],
    [0.062, 0.055, 0.070, 0.014],
  ];
  const FOOT = [     // [z, yc, w, up, down]
    [-0.075, 0.048, 0.000, 0.000, 0.000],
    [-0.071, 0.048, 0.028, 0.034, 0.040],
    [-0.055, 0.050, 0.040, 0.044, 0.045],
    [0.000, 0.052, 0.045, 0.046, 0.047],
    [0.060, 0.043, 0.048, 0.036, 0.038],
    [0.120, 0.034, 0.050, 0.028, 0.029],
    [0.170, 0.031, 0.046, 0.022, 0.026],
    [0.200, 0.029, 0.036, 0.018, 0.024],
    [0.214, 0.029, 0.018, 0.010, 0.016],
    [0.219, 0.029, 0.000, 0.000, 0.000],
  ];
  const NECK = [     // [y, w, f, b]
    [1.400, 0.056, 0.050, 0.060],
    [1.450, 0.052, 0.047, 0.058],
    [1.500, 0.049, 0.040, 0.060],
    [1.530, 0.047, 0.030, 0.062],
    [1.556, 0.044, 0.018, 0.058],
  ];

  /* ---------------- quality ---------------- */

  const LEVELS = [
    { level: 0, seg: 40, sub: 2, head: 44, headSub: 2, limb: 16, hand: 10, finger: 6, eye: 16 },
    { level: 1, seg: 18, sub: 1, head: 30, headSub: 2, limb: 10, hand: 8, finger: 5, eye: 10 },
  ];

  /* ---------------- building one figure's surfaces ---------------- */

  const cache = new Map();

  /* `spec`: { girth, long, cut, hair, hat, scarf, face, fringe, brooch }.
     Returns { parts: { skin, coat, legs, hair, features, accent }, eyeZ }
     for one level of detail, cached. */
  function surfaces(spec, level = 0) {
    const key = [level, spec.girth.toFixed(3), spec.long ? 1 : 0, spec.cut, spec.hair, spec.hat,
                 spec.scarf, spec.face || 'oval', spec.fringe ? 1 : 0, spec.brooch ? 1 : 0].join('|');
    if (cache.has(key)) return cache.get(key);
    const out = buildSurfaces(spec, LEVELS[level]);
    cache.set(key, out);
    return out;
  }

  function buildSurfaces(spec, L) {
    const I = SK().INDEX, D = SK().dims(spec.girth);
    const face = FACES.find(f => f.id === spec.face) || FACES[0];
    const g = D.g, gz = D.gz;
    const B = { skin: new Builder(), coat: new Builder(), legs: new Builder(),
                hair: new Builder(), features: new Builder(), accent: new Builder() };
    const side = (x) => (x < 0 ? 'l' : 'r');

    /* ----- torso ----- */
    const tRows = torsoRows(spec.long).map(([y, w, f, b, n]) => [y, w * g, f * gz, b * gz, n]);
    const tMain = tRows.slice(1, -1);
    const torsoAt = (th, y) => {
      const [, w, f, b, n] = rowAt(tMain, y);
      return ringPoint(new THREE.Vector3(0, y, 0), X, Z, w, f, b, n, 0, th);
    };
    const torsoFront = (x, y) => {
      const [, w, f, , n] = rowAt(tMain, y);
      const u = U.clamp(Math.abs(x) / w, 0, 0.999);
      return f * Math.pow(1 - Math.pow(u, n), 1 / n);
    };
    const spineW = (y) => chain(y, [[I.chest, 1.30], [I.spine2, 1.17], [I.spine1, 1.05], [I.pelvis, 0.94]]);
    const torsoWt = (P) => {
      let w = spineW(P.y);
      const ax = Math.abs(P.x), s = side(P.x);
      const arm = ss(0.125 * g, 0.205 * g, ax) * ss(1.27, 1.345, P.y) * (1 - ss(1.43, 1.46, P.y));
      const clav = ss(0.05, 0.14, ax) * ss(1.33, 1.40, P.y) * 0.5 * (1 - arm);
      const front = ss(-0.03, 0.05, P.z);
      let thigh = ss(0.93, 0.78, P.y) * front * (spec.long ? 0.55 : 0.40);
      if (spec.long) thigh = Math.max(thigh, ss(0.80, 0.50, P.y) * (0.35 + 0.4 * front));
      const keep = Math.max(0, 1 - arm * 0.85 - clav - thigh);
      w = w.map(([b, x]) => [b, x * keep]);
      w.push([I['arm_' + s], arm * 0.85], [I['clav_' + s], clav]);
      if (thigh > 0) {
        // the middle of the front goes with both legs
        const k = ss(-0.03, 0.03, P.x);
        w.push([I.thigh_l, thigh * (1 - k)], [I.thigh_r, thigh * k]);
      }
      return w;
    };
    // Keep the seams at the same vertex indices on every ring. A sorted
    // list of angles would move a seam between columns as the lapels widen.
    const zip = spec.cut === 'zip';
    const duffel = spec.cut === 'duffel';
    const closure = zip ? 1.36 : duffel ? 1.30 : 1.14;
    const torsoRing = ([y, w, f, b, n]) => {
      const c = new THREE.Vector3(0, y, 0), pts = [], tags = [];
      const open = U.clamp((y - closure) / (1.45 - closure), 0, 1);
      const inset = zip ? 0.005 : 0.002;
      const edge = lerp(inset, Math.min(0.064 * g, w * 0.7), open);
      // A folded edge on a field coat, a slim zip, or a broad lapel.
      const lapel = zip ? 0.009 : duffel ? 0.018 :
        0.009 + 0.046 * ss(1.14, 1.36, y) - 0.024 * ss(1.37, 1.395, y);
      const outer = Math.min(edge + lapel * g, w * 0.94);
      const angle = x => Math.acos((x / w) ** (n / 2));
      const panel = (a, z, count, tag, lift0, lift1) => {
        for (let i = 0; i <= count; i++) {
          const p = ringPoint(c, X, Z, w, f, b, n, 0, lerp(a, z, i / count));
          p.z += lerp(lift0, lift1, i / count);
          pts.push(p);
          tags.push(tag);
        }
      };
      const a = angle(outer), e = angle(edge), half = Math.ceil(L.seg / 4);
      const lapelTag = zip || duffel ? 2 : 3;
      panel(0, a, half, 0, 0, 0);
      panel(a, e, 3, lapelTag, 0.003, 0.009);
      panel(e, Math.PI - e, half, 1, 0, 0);
      panel(Math.PI - e, Math.PI - a, 3, lapelTag, 0.009, 0.003);
      panel(Math.PI - a, Math.PI, half, 0, 0, 0);
      panel(Math.PI, TAU, half * 2, 0, 0, 0);
      return { pts, c, tags };
    };
    loft(B.coat, sampleEnds(tRows, L.sub, 1, 1).map(torsoRing), { wt: torsoWt });

    // Rounded welts and toggle loops follow the chest through a seated pose.
    const welt = (x0, y0, x1, y1, width, tag) => {
      const path = [];
      for (let j = 0; j <= 8; j++) {
        const x = lerp(x0, x1, j / 8), y = lerp(y0, y1, j / 8);
        path.push(new THREE.Vector3(x, y, torsoFront(x, y) + 0.007));
      }
      tube(B.coat, path, 8, t => {
        const r = Math.min(1, t * 8, (1 - t) * 8);
        return [r * width, r * 0.007];
      }, { nrm: () => Z, wt: torsoWt, tag: () => tag });
    };
    for (const s of [-1, 1]) {
      welt(s * 0.065 * g, 0.935, s * 0.146 * g, zip ? 1.033 : 0.965, 0.012, 3);
    }
    const buttons = zip ? [1.326] : duffel ? [1.265, 1.115, 0.965] :
      spec.long ? [1.105, 0.99, 0.875, 0.76, 0.645] : [1.105, 0.99, 0.875];
    for (const y of buttons) {
      if (duffel) welt(-0.066, y, 0.066, y, 0.011, 2);
      const button = new THREE.SphereGeometry(1, 12, 8);
      button.scale(duffel ? 0.037 : 0.014, zip ? 0.025 : 0.014, 0.009);
      addGeom(B.coat, button, new THREE.Matrix4().makeTranslation(0, y, torsoFront(0, y) + 0.016), torsoWt, 4);
    }

    /* ----- sleeves and hands ----- */
    for (const [k, s] of SK().SIDES) {
      const cx = s * D.armX;
      const armW = (P) => {
        let w = chain(P.y, [[I['arm_' + k], 1.19], [I['fore_' + k], 1.02]]);
        const top = ss(1.345, 1.39, P.y);
        if (top > 0) w = mixW(w, [[I['clav_' + k], 0.4], [I.chest, 0.6]], top * 0.25);
        return w;
      };
      const sl = sample(SLEEVE, L.sub).map(([y, rx, rz]) =>
        ring(new THREE.Vector3(cx, y, -0.008), X, Z, rx, rz, rz, 2.1, 0, L.limb));
      loft(B.coat, sl, { wt: armW, tag: () => 0 });
      const cuff = SHIRT_CUFF.map(([y, rx, rz]) =>
        ring(new THREE.Vector3(cx, y, -0.008), X, Z, rx, rz, rz, 2.0, 0, L.limb));
      loft(B.coat, cuff, { wt: armW, tag: () => 1 });

      // the palm: thickness across x (it faces the thigh), width along z
      const handW = (P) => chain(P.y, [[I['fore_' + k], 0.885], [I['hand_' + k], 0.855]]);
      const palm = sample(PALM, L.sub > 1 ? 2 : 1).map(([y, hx, hz, z]) =>
        ring(new THREE.Vector3(cx, y, z), X, Z, hx * 1.22, hz, hz, 2.3, 0, L.hand));
      loft(B.skin, palm, { wt: handW });

      for (const [bone, z, r, len, ky] of FINGERS) {
        const fx = cx - s * 0.003;
        const tip = ky - len * 0.86, mid = ky - len * 0.43;
        const rows = [[ky + 0.006, r], [ky - 0.004, r], [mid, r * 0.93], [tip + r * 0.9, r * 0.84],
                      [tip + r * 0.35, r * 0.6], [tip, 0]];
        const fr = rows.map(([y, rr]) =>
          ring(new THREE.Vector3(fx, y, z), X, Z, rr * 1.25, rr * 1.08, rr * 1.08, 2.0, 0, L.finger));
        const b1 = I[bone + '1_' + k], b2 = I[bone + '2_' + k];
        loft(B.skin, fr, { wt: (P) => chain(P.y, [[I['hand_' + k], ky + 0.002], [b1, ky - 0.010],
                                                  [b1, mid + 0.006], [b2, mid - 0.006]]) });
      }
      // the thumb, angled down and forward off the heel of the palm
      {
        const a = new THREE.Vector3(cx - s * 0.006, 0.866, 0.016);
        const b = new THREE.Vector3(cx - s * 0.016, 0.786, 0.046);
        const path = [];
        for (let i = 0; i <= 5; i++) path.push(a.clone().lerp(b, i / 5));
        const T = b.clone().sub(a).normalize();
        const along = (P) => P.clone().sub(a).dot(T) / b.distanceTo(a);
        tube(B.skin, path, L.finger, (t) => {
          const r = t > 0.97 ? 0 : t > 0.88 ? 0.0105 * Math.sqrt((0.97 - t) / 0.09) : lerp(0.0135, 0.0105, t);
          return [r, r * 0.9];
        }, {
          nrm: () => new THREE.Vector3(-s, 0, 0),
          wt: (P) => chain(-along(P), [[I['hand_' + k], -0.15], [I['thumb1_' + k], -0.32],
                                       [I['thumb1_' + k], -0.50], [I['thumb2_' + k], -0.62]]),
        });
      }
    }

    /* ----- trousers and boots ----- */
    {
      const rows = sample(SEAT, L.sub).map(([y, w, f, b]) =>
        ring(new THREE.Vector3(0, y, 0), X, Z, w * g, f * gz, b * gz, 2.4, 0, L.seg));
      loft(B.legs, rows, { wt: (P) => {
        const t = ss(0.92, 0.79, P.y) * 0.55 * ss(0.01, 0.06, Math.abs(P.x));
        return [[I.pelvis, 1 - t], [I['thigh_' + side(P.x)], t]];
      } });
    }
    for (const [k, s] of SK().SIDES) {
      const xAt = (y) => s * lerp(D.hipX, D.ankleX, U.clamp((SK().Y.hip - y) / (SK().Y.hip - SK().Y.ankle), 0, 1));
      const wt = (P) => chain(P.y, [[I.pelvis, 0.97], [I['thigh_' + k], 0.83], [I['thigh_' + k], 0.54],
                                    [I['shin_' + k], 0.43], [I['shin_' + k], 0.15], [I['foot_' + k], 0.085]]);
      const lr = sampleEnds(LEG, L.sub, 0, 1).map(([y, rx, rz, z]) =>
        ring(new THREE.Vector3(xAt(y), y, z), X, Z, rx * g * 1.09, rz * gz * 1.09, rz * gz * 1.09, 2.1, 0, L.limb));
      loft(B.legs, lr, { wt });
      const sh = SHAFT.map(([y, rx, rz, z]) =>
        ring(new THREE.Vector3(xAt(y), y, z), X, Z, rx * g, rz, rz, 2.2, 0, L.limb));
      loft(B.legs, sh, { wt, tag: P => P.y >= 0.175 ? 2 : 1 });
      const fx = s * D.ankleX;
      const fr = sample(FOOT, L.sub > 1 ? 2 : 1).map(([z, yc, w, up, down]) =>
        ring(new THREE.Vector3(fx + s * 0.06 * Math.max(0, z) * 0.15, yc, z), X, Yv,
             w * (1.12 + 0.06 * g), up * 1.28, down, 2.8, 0, L.limb));
      loft(B.legs, fr, {
        wt: (P) => { const t = ss(0.09, 0.15, P.z); return [[I['foot_' + k], 1 - t], [I['toe_' + k], t]]; },
        tag: (P) => (P.y < 0.019 ? 2 : 1),
      });
    }

    /* ----- neck and head ----- */
    {
      const rows = sample(NECK, L.sub).map(([y, w, f, b]) =>
        ring(new THREE.Vector3(0, y, -0.012), X, Z, w * (1 + (g - 1) * 0.5), f, b, 2.1, 0, L.limb + 4));
      loft(B.skin, rows, { wt: (P) => chain(P.y, [[I.head, 1.545], [I.neck, 1.49], [I.chest, 1.43]]) });
    }
    const hAll = sample(headRows(D, face), L.headSub);
    const eyeZ = buildFace(B, hAll, face, I, L, D);

    /* ----- hair ----- */
    const headRing = (y, off) => {
      const [, w, f, b, tp, n] = rowAt(hAll, y);
      return { w: w + off, f: f + off, b: b + off, tp, n };
    };
    buildHair(B.hair, spec, hAll, headRing, I, L, D);
    /* ----- hats, scarves, a brooch ----- */
    buildHat(B.accent, spec, hAll, headRing, I, L);
    buildNeckwear(B.accent, spec, { tRows, torsoAt, torsoFront, torsoWt, I, L, g, gz });
    if (spec.brooch) {
      const x = -0.078 * g, y = 1.345, z = torsoFront(x, y);
      const geo = new THREE.SphereGeometry(0.011, 10, 8);
      geo.scale(1, 1, 0.45);
      addGeom(B.accent, geo, new THREE.Matrix4().makeTranslation(x, y, z + 0.004),
              torsoWt(new THREE.Vector3(x, y, z)), 0);
    }

    const parts = {};
    for (const k in B) parts[k] = B[k].count ? B[k].geometry() : null;
    return { parts, eyeZ };
  }

  /* ---------------- hair ----------------
     A shell over the head that thins to nothing at the hairline and
     sinks under the skin past it, so there is never an edge to see. The
     hairline is a height per angle round the head, measured from the
     front: forehead, temples, the sideburn, over the ear, the nape. */
  const HAIRLINE = [
    [0.00, 1.668], [0.55, 1.655], [0.95, 1.632], [1.18, 1.604], [1.34, 1.603],
    [1.45, 1.630], [1.80, 1.628], [2.10, 1.578], [2.60, 1.546], [Math.PI, 1.536],
  ];
  function hairlineAt(a, fringe) {
    let y = HAIRLINE[HAIRLINE.length - 1][1];
    for (let i = 1; i < HAIRLINE.length; i++) {
      if (a <= HAIRLINE[i][0]) {
        const [a0, y0] = HAIRLINE[i - 1], [a1, y1] = HAIRLINE[i];
        y = lerp(y0, y1, (a - a0) / (a1 - a0));
        break;
      }
    }
    if (fringe) y -= 0.03 * gauss(a, 0.75);
    return y;
  }

  /* A point on the bare head at (θ, y), pushed out from the head's
     centre by `off`. */
  const HEAD_C = new THREE.Vector3(0, 1.612, -0.004);
  function shellOf(rows) {
    return (th, y, off) => {
      const [, w, f, b, tp, n] = rowAt(rows, y);
      const P = ringPoint(new THREE.Vector3(0, y, 0), X, Z, w, f, b, n, tp, th);
      const d = P.clone().sub(HEAD_C);
      const l = d.length() || 1;
      return P.addScaledVector(d, off / l);
    };
  }

  /* The angle from the front of the face, 0..π, for a ring angle θ. */
  const fromFront = (th) => {
    const d = Math.atan2(Math.sin(th - Math.PI / 2), Math.cos(th - Math.PI / 2));
    return Math.abs(d);
  };

  function buildHair(B, spec, rows, headRing, I, L, D) {
    const headShell = shellOf(rows);
    const style = spec.hair;
    if (style === 'bald') return;
    const S = L.head;
    const thick = {
      crop: 0.008, short: 0.013, bob: 0.017, long: 0.016,
      bun: 0.007, tail: 0.006, braids: 0.0065,
    }[style] || 0.008;
    /* The shell is the bare head pushed out from its centre — along
       the surface's normal near enough on an egg. Its rings are laid
       from the hairline up, the first exactly on it and a lip tucked
       under the skin just below, so the hairline is a clean curve at
       any ring count rather than a staircase where a mask crossed the
       grid. Over the crown the push is straight up and the top of a
       head of hair is round. */
    const crownY = rows[rows.length - 1][0];
    const hlAt = (th) => hairlineAt(fromFront(th), spec.fringe);
    const offAt = (th, y, edge) => {
      const a = fromFront(th);
      let t = thick;
      if (style === 'short') t += 0.005 * ss(1.64, 1.71, y) + 0.004 * gauss(a, 0.6) * gauss(y - 1.68, 0.016);
      if (style === 'crop') t += 0.0015 * ss(1.65, 1.71, y);
      if (spec.hat !== 'none' && spec.hat !== 'band') t = Math.min(t, 0.006);
      return t * (0.45 + 0.55 * ss(0, 0.012, edge));
    };
    const N = L.level === 1 ? 10 : 22;
    const us = [-1];
    for (let i = 0; i <= N; i++) us.push(Math.pow(i / N, 1.35));
    const rings = [];
    for (const u of us) {
      const pts = [];
      for (let k = 0; k <= S; k++) {
        const th = TAU * (k / S);
        const hl = hlAt(th);
        if (u < 0) { pts.push(headShell(th, hl - 0.004, -0.0025)); continue; }
        const y = u >= 1 ? crownY : lerp(hl, crownY, u);
        pts.push(headShell(th, y, offAt(th, y, y - hl)));
      }
      rings.push({ pts, c: new THREE.Vector3(0, pts[0].y, 0) });
    }
    const hairWt = (P) => {
      const k = ss(1.52, 1.45, P.y);
      return k > 0 ? [[I.head, 1 - k], [I.chest, k]] : [[I.head, 1]];
    };
    loft(B, rings, { wt: hairWt });

    // Tapered locks give the hairstyles different silhouettes from the
    // front as well as behind. Keep the volume under the brim of a hat.
    const uncovered = spec.hat === 'none';
    const lock = (points, width, depth, tint = 1) => {
      const path = sample(points, L.level ? 2 : 4).map(p => new THREE.Vector3(...p));
      tube(B, path, L.level ? 7 : 10, t => {
        const scale = Math.sin(Math.PI * t) ** 0.6 * (1.15 - 0.3 * t);
        return [width * scale, depth * scale];
      }, {
        nrm: () => Z, wt: hairWt, col: () => [tint, tint, tint],
      });
    };
    if (uncovered && !spec.fringe) {
      if (style === 'crop') {
        // A short, softly curled top.
        for (let i = -4; i <= 4; i++) {
          const x = 0.019 * i, y = 1.680 - 0.002 * i * i + 0.006 * Math.cos(i * 3);
          oval(B, [x, y, headFrontZ(rows, x, y) - 0.011], [0.030, 0.031, 0.028], I.head, 0, null, 0.4, 0, 16);
        }
      } else if (style === 'short' || style === 'bun' || style === 'tail') {
        const dir = style === 'tail' ? -1 : 1;
        const sweep = points => points.map(([x, y, z]) => [dir * x, y, z]);
        lock(sweep([[0.046, 1.680, 0.049], [0.018, 1.687, 0.080], [-0.038, 1.664, 0.096],
                    [-0.072, 1.648, 0.074], [-0.091, 1.628, 0.042]]), 0.031, 0.020, 1.09);
        lock(sweep([[0.042, 1.683, 0.060], [0.068, 1.664, 0.071], [0.090, 1.633, 0.042],
                    [0.094, 1.605, 0.035]]), 0.021, 0.018);
        if (style === 'short') {
          lock([[0.044, 1.688, 0.043], [0.006, 1.710, 0.066], [-0.046, 1.703, 0.064],
                [-0.083, 1.682, 0.043]], 0.025, 0.022, 1.16);
        }
      } else if (style === 'bob' || style === 'long' || style === 'braids') {
        for (const s of [-1, 1]) {
          lock([[0, 1.687, 0.061], [s * 0.027, 1.673, 0.094], [s * 0.070, 1.647, 0.084],
                [s * 0.094, 1.605, 0.045]], style === 'bob' ? 0.027 : 0.021, 0.017, 1.12);
        }
      }
    }
    if (style === 'bob' || style === 'long') {
      const bob = style === 'bob';
      for (const s of [-1, 1]) {
        const x = s * rowAt(rows, 1.56)[1];
        lock([[x * 0.81, 1.653, 0.043], [x * 0.98, 1.605, 0.049], [x * 1.04, 1.545, 0.049],
              [x, bob ? 1.514 : 1.474, 0.061], [x * 0.84, bob ? 1.496 : 1.412, 0.080]],
              0.020, 0.022, 1.08);
      }
    }

    /* Hair that hangs: a curtain round the back and sides, closed as a
       thin crescent so it has an inside and an outside. */
    const drape = (yTop, yEnd, a0Top, a0End, outFn, t = 0.010) => {
      const N = L.level === 1 ? 8 : 20;
      const cs = [];
      for (let i = 0; i <= N; i++) {
        const y = lerp(yTop, yEnd, i / N);
        const a0 = lerp(a0Top, a0End, i / N);
        const SA = Math.max(8, S >> 1);
        const outer = [], inner = [];
        for (let k = 0; k <= SA; k++) {
          // from one side's front edge, round the back, to the other's
          const th = Math.PI / 2 + a0 + (TAU - 2 * a0) * (k / SA);
          const [w0, f, b0, tp, nn] = outFn(y);
          const top = ss(1.59, 1.657, y);
          const wave = 0.003 * Math.cos(11 * th + i / N * 3) - 0.035 * top;
          const w = w0 + wave, b = b0 + wave;
          const curl = ss(0.86, 1, i / N);
          const c = new THREE.Vector3(0, y + 0.004 * curl * Math.cos(9 * th), -0.004);
          const outerInset = 0.008 * curl;
          const innerInset = lerp(t, outerInset, curl);
          outer.push(ringPoint(c, X, Z, w - outerInset, f - outerInset, b - outerInset, nn, tp, th));
          inner.push(ringPoint(c, X, Z, w - innerInset, f - innerInset, b - innerInset, nn, tp, th));
        }
        const pts = outer.concat(inner.reverse());
        pts.push(pts[0].clone());
        cs.push({ pts, c: new THREE.Vector3(0, y, -0.004) });
      }
      loft(B, cs, { wt: hairWt });
    };
    const widest = headRing(1.56, 0);
    if (style === 'bob') {
      drape(1.657, 1.503, 1.05, 1.10, (y) => {
        const r = headRing(Math.max(y, 1.60), 0), fl = 0.006 * ss(1.58, 1.53, y);
        return [Math.max(r.w, widest.w) + 0.025 + fl, r.f + 0.012, Math.max(r.b, widest.b) + 0.021 + fl, 0, 2.2];
      }, 0.011);
    }
    if (style === 'long') {
      drape(1.657, 1.320, 1.10, 1.75, (y) => {
        const r = headRing(Math.max(y, 1.60), 0);
        const below = ss(1.52, 1.42, y);
        const w = lerp(Math.max(r.w, widest.w) + 0.025, 0.105, below);
        const b = Math.max(lerp(Math.max(r.b, widest.b) + 0.021, 0.112, below),
                           0.104 + 0.02 * ss(1.40, 1.33, y));
        return [w, r.f + 0.012, b, 0, 2.2];
      }, 0.012);
    }
    if (spec.fringe) {
      const N = L.level === 1 ? 4 : 8, SA = Math.max(8, S >> 2);
      const cs = [];
      for (let i = 0; i <= N; i++) {
        const y = lerp(1.692, 1.636, i / N);
        const r = headRing(y, 0);
        const outer = [], inner = [];
        for (let k = 0; k <= SA; k++) {
          const th = Math.PI / 2 - 1.05 + 2.1 * (k / SA);
          const fall = gauss(th - Math.PI / 2, 0.9);
          const yy = y - 0.004 * (1 - fall);
          outer.push(ringPoint(new THREE.Vector3(0, yy, 0), X, Z, r.w + 0.012, r.f + 0.013, r.b, r.n, r.tp, th));
          inner.push(ringPoint(new THREE.Vector3(0, yy, 0), X, Z, r.w + 0.003, r.f + 0.004, r.b, r.n, r.tp, th));
        }
        const pts = outer.concat(inner.reverse());
        pts.push(pts[0].clone());
        cs.push({ pts, c: new THREE.Vector3(0, y, 0) });
      }
      loft(B, cs, { wt: () => [[I.head, 1]] });
    }
    if (style === 'bun') {
      const geo = new THREE.SphereGeometry(1, 16, 12);
      geo.scale(0.060, 0.052, 0.052);
      addGeom(B, geo, new THREE.Matrix4().makeTranslation(0, uncovered ? 1.719 : 1.647, -0.105), [[I.head, 1]], 0);
    }
    if (style === 'tail') {
      const path = [[0, 1.652, -0.090], [0, 1.632, -0.118], [0, 1.590, -0.128], [0, 1.540, -0.126],
                    [0, 1.490, -0.116], [0, 1.455, -0.106]].map(p => new THREE.Vector3(...p));
      tube(B, path, 10, (t) => {
        const r = t > 0.94 ? 0.012 * Math.sqrt(Math.max(0, 1 - t) / 0.06) : t < 0.12 ? lerp(0.023, 0.035, t / 0.12)
                : lerp(0.037, 0.019, (t - 0.12) / 0.82);
        return [r, r * 0.85];
      }, { nrm: () => new THREE.Vector3(0, 0, -1),
           wt: (P) => { const k = ss(1.56, 1.47, P.y) * 0.6; return [[I.head, 1 - k], [I.neck, k]]; } });
    }
    if (style === 'braids') {
      for (const s of [-1, 1]) {
        const path = [[0.082, 1.598, -0.059], [0.107, 1.525, -0.035], [0.119, 1.458, 0.054],
                      [0.108, 1.400, 0.098], [0.101, 1.340, 0.122], [0.095, 1.285, 0.128]]
          .map(([x, y, z]) => new THREE.Vector3(s * x * D.hg, y, z));
        const smooth = sample(path.map(v => [v.x, v.y, v.z]), 4).map(r => new THREE.Vector3(...r));
        tube(B, smooth, 9, (t) => {
          const r = (t > 0.96 ? 0.6 : 1) * lerp(0.022, 0.014, t) * (1 + 0.14 * Math.cos(t * 22 * Math.PI));
          return [r, r];
        }, { nrm: () => new THREE.Vector3(s, 0, 0),
             wt: (P) => { const k = ss(1.52, 1.45, P.y); return [[I.head, 1 - k], [I.chest, k]]; } });
      }
    }
  }

  /* ---------------- hats ---------------- */
  function buildHat(B, spec, rows, headRing, I, L) {
    const style = spec.hat;
    if (!style || style === 'none') return;
    const S = L.head;
    const crownY = rows[rows.length - 1][0];
    const head = [[I.head, 1]];
    /* A shell over the head from a cut line, with offsets by height
       above the cut: [dy, offset, tag]. */
    const headShell = shellOf(rows);
    const shell = (cutFn, layers, topOff, shape) => {
      const rings = [];
      for (const [dy, off, tag] of layers) {
        const pts = [];
        for (let k = 0; k <= S; k++) {
          const th = TAU * (k / S);
          const y0 = cutFn(fromFront(th));
          const P = headShell(th, Math.min(crownY - 0.003, y0 + dy), off);
          if (shape) shape(P, y0, dy);
          pts.push(P);
        }
        rings.push({ pts, c: new THREE.Vector3(0, pts[0].y, 0), tag });
      }
      // up over the crown, at the top layer's offset, to the pole
      const lastDy = layers[layers.length - 1][0];
      const N = L.level === 1 ? 6 : 14;
      for (let i = 1; i <= N; i++) {
        const t = Math.sin((i / N) * Math.PI / 2);
        const pts = [];
        for (let k = 0; k <= S; k++) {
          const th = TAU * (k / S);
          const y0 = cutFn(fromFront(th)) + lastDy;
          const y = i === N ? crownY : lerp(y0, crownY, t);
          const P = headShell(th, y, topOff);
          if (shape) shape(P, y0, y - y0 + lastDy);
          pts.push(P);
        }
        rings.push({ pts, c: new THREE.Vector3(0, pts[0].y, 0), tag: 0 });
      }
      loft(B, rings, { wt: () => head, tag: (P, j) => rings[j].tag || 0 });
      return rings[rings.length - 1].pts[0].y;
    };

    if (style === 'beanie') {
      const cut = (a) => lerp(1.652, 1.598, ss(0.4, 2.2, a));
      const top = shell(cut, [[-0.002, 0.008, 1], [0.0, 0.021, 1], [0.032, 0.023, 1], [0.036, 0.017, 0]], 0.017,
        (P, y0, dy) => { P.y += 0.006 * ss(0.05, 0.12, dy); });
      const pom = new THREE.SphereGeometry(0.03, 12, 9);
      addGeom(B, pom, new THREE.Matrix4().makeTranslation(0, top + 0.028, -0.012), head, 1);
    } else if (style === 'flat') {
      const cut = a => lerp(1.648, 1.611, ss(0.3, 2.6, a));
      shell(cut, [[-0.004, 0.010, 1], [0, 0.026, 1], [0.014, 0.028, 1],
                  [0.018, 0.036, 0]], 0.035, P => {
        // Keep the back high enough to cover the crown.
        P.z += 0.015 * ss(1.655, 1.735, P.y);
        if (P.y > 1.705) P.y -= (P.y - 1.705) * 0.30;
      });
      const peak = new THREE.CylinderGeometry(0.108, 0.108, 0.008, 24, 1, false, -Math.PI / 2, Math.PI);
      peak.scale(1, 1, 0.64);
      const m = new THREE.Matrix4().makeRotationX(0.18)
        .premultiply(new THREE.Matrix4().makeTranslation(0, 1.659, 0.086));
      addGeom(B, peak, m, head, 0);
    } else if (style === 'wide') {
      const crown = [[1.660, 0.120, 0.118], [1.665, 0.120, 0.118], [1.681, 0.116, 0.116], [1.687, 0.114, 0.114], [1.700, 0.111, 0.111], [1.762, 0.095, 0.096],
                     [1.776, 0.068, 0.082], [1.781, 0.035, 0.042], [1.782, 0, 0]];
      const rings = crown.map(([y, rx, rz]) => {
        const R = ring(new THREE.Vector3(0, y, -0.006), X, Z, rx, rz, rz, 2.3, 0, S);
        return R;
      });
      loft(B, rings, { wt: () => head, tag: (P) => (P.y < 1.684 && P.y > 1.660 ? 1 : 0) });
      const prof = [[0.086, 1.664], [0.140, 1.661], [0.190, 1.671], [0.193, 1.665],
                    [0.140, 1.655], [0.088, 1.657], [0.086, 1.664]];
      const br = prof.map(([r, y]) => ring(new THREE.Vector3(0, y, -0.006), X, Z, r, r * 1.08, r * 1.08, 2, 0, S));
      loft(B, br, { wt: () => head });
    } else if (style === 'band') {
      const layers = [[1.638, 0.004], [1.642, 0.021], [1.667, 0.022], [1.670, 0.004]];
      const rings = layers.map(([y, off]) => {
        const r = headRing(y, off);
        return ring(new THREE.Vector3(0, y, 0), X, Z, r.w, r.f, r.b, r.n, r.tp, S);
      });
      loft(B, rings, { wt: () => head });
    }
  }

  /* ---------------- scarves ---------------- */
  function buildNeckwear(B, spec, T) {
    const { torsoAt, torsoFront, torsoWt, I, L, g } = T;
    const style = spec.scarf;
    if (!style || style === 'none') return;
    const neckW = (P) => {
      const k = ss(1.50, 1.44, P.y);
      return [[I.neck, 1 - k], [I.chest, k]];
    };
    if (style === 'scarf') {
      const path = [];
      const N = L.level === 1 ? 16 : 32;
      for (let i = 0; i <= N; i++) {
        const th = TAU * (i / N);
        path.push(ringPoint(new THREE.Vector3(0, 1.478, -0.008), X, Z, 0.090 * g, 0.076, 0.082, 2, 0, th));
      }
      tube(B, path, 10, () => [0.026, 0.020], {
        nrm: (t, P) => new THREE.Vector3(P.x, 0, P.z + 0.008).normalize(), wt: neckW,
      });
      const tail = [];
      for (const y of [1.468, 1.43, 1.37, 1.31, 1.25, 1.19]) {
        const x = 0.040 + 0.008 * (1.468 - y);
        tail.push(new THREE.Vector3(x, y, torsoFront(x, y) + 0.020 + 0.012 * ss(1.40, 1.468, y)));
      }
      tube(B, tail, 8, (t) => [0.024, t > 0.96 ? 0.003 : 0.007], {
        nrm: () => Z.clone(), wt: (P) => torsoWt(P), n: 3,
      });
    } else if (style === 'sash') {
      const N = L.level === 1 ? 24 : 56;
      const path = [];
      for (let i = 0; i <= N; i++) {
        const th = TAU * (i / N);
        let y = 1.16;
        for (let it = 0; it < 4; it++) y = 1.16 + 0.55 * torsoAt(th, y).x;
        const P = torsoAt(th, y);
        const r = Math.hypot(P.x, P.z) || 1;
        P.x += (P.x / r) * 0.008; P.z += (P.z / r) * 0.008;
        path.push(P);
      }
      tube(B, path, 8, () => [0.036, 0.004], {
        n: 6, nrm: (t, P) => new THREE.Vector3(P.x, 0, P.z).normalize(), wt: (P) => torsoWt(P),
      });
    } else if (style === 'cowl') {
      const prof = [[0.115, 1.425], [0.108, 1.455], [0.098, 1.476], [0.086, 1.485],
                    [0.071, 1.477], [0.071, 1.450], [0.090, 1.423], [0.115, 1.425]];
      const rings = prof.map(([r, y]) =>
        ring(new THREE.Vector3(0, y, -0.008), X, Z, r * g, r * 0.88, r * 0.95, 2, 0, L.seg));
      loft(B, rings, { wt: neckW });
    }
  }

  /* ---------------- colour ----------------
     A figure's own colour attribute, painted from the shared geometry's
     tags, so the buffers stay shared and only the paint is per person. */
  function painted(geo, colours) {
    if (!geo) return null;
    const tags = geo.userData.tags;
    const out = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) {
      out.setAttribute(name, geo.attributes[name]);
    }
    out.setIndex(geo.index);
    const base = geo.attributes.color.array;
    const col = new Float32Array(tags.length * 3);
    for (let i = 0; i < tags.length; i++) {
      const c = colours[tags[i]] || colours[0];
      col[i * 3] = c.r * base[i * 3];
      col[i * 3 + 1] = c.g * base[i * 3 + 1];
      col[i * 3 + 2] = c.b * base[i * 3 + 2];
    }
    out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.boundingSphere = geo.boundingSphere;
    out.userData.painted = true;
    return out;
  }

  return { surfaces, painted, FACES, LEVELS, cache, TILE,
           _test: { chain, norm4, sample, rowAt, HEAD_ALL, TORSO } };
})();

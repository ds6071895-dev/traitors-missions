/* ------------------------------------------------------------------
   castle-props.js — what the castle is dressed in.

   The look of the place on the programme, rather than the shape of it:
   tartan, the marquetry on the round table, oil portraits in gilt, red
   and green damask, and the weather beyond the windows.

   Everything here is painted once on a canvas and cached for the life
   of the page (marked shared, so `Engine.disposeObject` leaves it be),
   which is why the house can be torn down and rebuilt between scenes
   without repainting a single thread.

   The other half is the furniture that more than one file needs: the
   high-backed chair everybody sits in, built once per material and
   handed out as merged geometry, and a turned leg or candlestick.
------------------------------------------------------------------ */
const CastleProps = (() => {

  const TAU = Math.PI * 2;
  const low = () => GameState.data.settings.quality === 'low';
  const cache = new Map();

  function canvasTexture(key, w, h, paint, opts = {}) {
    const k = key + (low() ? '-low' : '');
    if (cache.has(k)) return cache.get(k);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    paint(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = opts.clampS ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    t.wrapT = opts.repeatT === false ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    t.anisotropy = low() ? 2 : 8;
    t.userData.estateShared = true;
    cache.set(k, t);
    return t;
  }

  const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

  /* ---------------- tartan ----------------
     A sett is a list of stripes, mirrored about its last one the way a
     real tartan pivots. Warp first, then the weft over it at half
     strength, which is what makes the checks; then a twill hatch. */
  const SETTS = {
    stewart: [['#9a1b24', 26], ['#15204a', 8], ['#9a1b24', 3], ['#121212', 2], ['#9a1b24', 3],
              ['#1f4d33', 10], ['#e3c75e', 1.4], ['#1f4d33', 10], ['#9a1b24', 3], ['#f3ead6', 1.2]],
    watch:   [['#1e4230', 18], ['#121c3b', 12], ['#0c0c0d', 3], ['#121c3b', 3], ['#0c0c0d', 3],
              ['#121c3b', 12], ['#1e4230', 18], ['#0c0c0d', 8]],
    hunting: [['#35512f', 20], ['#6b2a1f', 6], ['#35512f', 4], ['#cfae52', 1.2], ['#35512f', 4],
              ['#18264a', 10]],
  };
  function tartan(kind = 'stewart') {
    const S = low() ? 128 : 256;
    return canvasTexture('tartan-' + kind, S, S, (g) => {
      const sett = SETTS[kind] || SETTS.stewart;
      const full = sett.concat(sett.slice(1, -1).reverse());
      const total = full.reduce((n, s) => n + s[1], 0);
      const k = S / total;
      let at = 0;
      for (const [c, w] of full) { g.fillStyle = c; g.fillRect(at * k, 0, w * k + 0.6, S); at += w; }
      g.globalAlpha = 0.52;
      at = 0;
      for (const [c, w] of full) { g.fillStyle = c; g.fillRect(0, at * k, S, w * k + 0.6); at += w; }
      g.globalAlpha = 1;
      g.strokeStyle = 'rgba(0,0,0,0.13)';
      g.lineWidth = 1;
      for (let i = -S; i < S; i += 3) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + S, S); g.stroke(); }
      g.strokeStyle = 'rgba(255,255,255,0.05)';
      for (let i = -S + 1; i < S; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + S, S); g.stroke(); }
    });
  }

  /* ---------------- damask ----------------
     Wallpaper: a ground colour and a paler, flatter version of it in a
     half-drop of stylised leaves. */
  function damask(kind = 'red') {
    const S = low() ? 128 : 256;
    const pal = kind === 'green' ? ['#29483a', '#3b604d'] : ['#6a1a22', '#86303a'];
    return canvasTexture('damask-' + kind, S, S, (g) => {
      g.fillStyle = pal[0]; g.fillRect(0, 0, S, S);
      g.fillStyle = pal[1];
      const motif = (cx, cy, s) => {
        g.beginPath();
        g.moveTo(cx, cy - s);
        g.bezierCurveTo(cx + s * 0.7, cy - s * 0.5, cx + s * 0.55, cy + s * 0.3, cx, cy + s);
        g.bezierCurveTo(cx - s * 0.55, cy + s * 0.3, cx - s * 0.7, cy - s * 0.5, cx, cy - s);
        g.fill();
        g.beginPath(); g.arc(cx, cy - s * 1.15, s * 0.14, 0, TAU); g.fill();
        for (const sx of [-1, 1]) {
          g.beginPath();
          g.ellipse(cx + sx * s * 0.62, cy + s * 0.55, s * 0.28, s * 0.12, sx * 0.6, 0, TAU);
          g.fill();
        }
      };
      const s = S * 0.17;
      for (const [x, y] of [[0.25, 0.25], [0.75, 0.75], [-0.25, 0.75], [1.25, 0.25], [0.25, 1.25], [0.75, -0.25]]) {
        motif(x * S, y * S, s);
      }
      g.fillStyle = 'rgba(0,0,0,0.06)';
      for (let y = 0; y < S; y += 2) g.fillRect(0, y, S, 1);
    });
  }

  /* ---------------- wood, painted ---------------- */
  function grain(g, rng, S, base, angle, n, cx = S / 2, cy = S / 2) {
    g.fillStyle = base;
    g.fillRect(-S, -S, S * 3, S * 3);
    g.save();
    g.translate(cx, cy); g.rotate(angle); g.translate(-cx, -cy);
    for (let i = 0; i < n; i++) {
      const y = -S * 0.5 + rng() * S * 2;
      const dark = rng() < 0.6;
      g.strokeStyle = dark ? 'rgba(25,12,4,' + (0.06 + rng() * 0.12) + ')'
                           : 'rgba(255,220,170,' + (0.04 + rng() * 0.07) + ')';
      g.lineWidth = 0.6 + rng() * 2.2;
      const f = 0.004 + rng() * 0.01, ph = rng() * TAU, amp = 1 + rng() * 5;
      g.beginPath();
      for (let x = -S * 0.5; x <= S * 1.5; x += 16) {
        const yy = y + Math.sin(x * f + ph) * amp;
        if (x === -S * 0.5) g.moveTo(x, yy); else g.lineTo(x, yy);
      }
      g.stroke();
    }
    g.restore();
  }

  function tiles() {
    return canvasTexture('tiles',256,256,g=>{
      g.fillStyle='#bb9479';g.fillRect(0,0,256,256);
      for(let x=0;x<2;x++)for(let y=0;y<2;y++){
        g.fillStyle=x===y?'#edddba':'#994633';
        g.fillRect(128*x+1,128*y+1,126,126);
      }
    });
  }

  /* Radial oak veneer, compass points and a lunar calendar in brass. */
  function marquetry() {
    const S = low() ? 512 : 1024;
    return canvasTexture('marquetry', S, S, (g) => {
      const rng = U.makeRng(4242);
      const c = S / 2;
      const clipDisc = (r0, r1, a0 = 0, a1 = TAU) => {
        g.beginPath();
        g.arc(c, c, r1, a0, a1, false);
        if (r0 > 0) g.arc(c, c, r0, a1, a0, true); else g.lineTo(c, c);
        g.closePath();
      };
      grain(g, rng, S, '#b07142', 0, 320);
      for (let i=0;i<24;i++) {
        const a=i*TAU/24;
        g.save();
        clipDisc(0,c*.765,a,a+TAU/24);
        g.clip();
        grain(g,rng,S,i%2?'#ae6430':'#b96f34',a+TAU/48,70);
        g.restore();
      }
      clipDisc(c*.77,c*.942);
      g.fillStyle='#171920';g.fill();
      g.save();
      g.translate(c,c);
      for(let k=0;k<24;k++) {
        g.rotate(TAU/24);
        g.strokeStyle='#bf9a56';g.lineWidth=.003*S;
        g.beginPath();g.ellipse(c*.85,0,c*.08,c*.205,0,0,TAU);g.stroke();
        const phase=Math.cos(k*TAU/24);
        g.fillStyle='#f1c677';
        g.beginPath();
        g.arc(c*.85,0,c*.049,-Math.PI/2,Math.PI/2);
        g.ellipse(c*.85,0,c*.049*Math.abs(phase),c*.049,0,Math.PI/2,-Math.PI/2,phase>0);
        g.fill();
      }
      g.restore();
      // the star
      for (let k = 0; k < 8; k++) {
        const a = k / 8 * TAU - Math.PI / 2;
        const tip = k % 2 ? .61 : .724;
        for (const side of [-1, 1]) {
          g.beginPath();
          g.moveTo(c + Math.cos(a) * c * tip, c + Math.sin(a) * c * tip);
          g.lineTo(c + Math.cos(a + side * Math.PI / 8) * c * 0.15, c + Math.sin(a + side * Math.PI / 8) * c * 0.15);
          g.lineTo(c, c);
          g.closePath();
          g.fillStyle = side > 0 ? '#f7e5bd' : '#17151a';
          g.fill();
        }
      }
      // brass
      const ring = (r, w, col) => {
        g.strokeStyle = col; g.lineWidth = w;
        g.beginPath(); g.arc(c, c, r, 0, TAU); g.stroke();
      };
      ring(c * 0.948, S * 0.009, '#d0a752');
      ring(c * 0.765, S * 0.008, '#d0a752');
      ring(c * 0.16, S * 0.006, '#d0a752');
      ring(c * 0.737, S * 0.002, 'rgba(20,10,4,0.6)');
      g.fillStyle = '#2b170c';
      g.beginPath(); g.arc(c, c, c * 0.155, 0, TAU); g.fill();
      g.fillStyle = '#d0a752';
      g.beginPath(); g.arc(c, c, c * 0.05, 0, TAU); g.fill();
      // the edge band
      g.save(); clipDisc(c * 0.955, c * 1.01); g.clip();
      grain(g, rng, S, '#2e1a0e', 0, 80);
      g.restore();
    }, { clampS: true, repeatT: false });
  }

  // Lighting inside the house. The sky and landscape come from Estate.
  const SKIES = {
    golden:  { light: '#ffd29c', lightI: 1.8, hemi: 3.2 },
    morning: { light: '#fff4e2', lightI: 2.2, hemi: 3.6 },
    night:   { light: '#9fb4ff', lightI: 0.6, hemi: 2.0 },
  };
  const skyFor = hour => SKIES[hour] || SKIES.golden;

  /* ---------------- portraits ----------------
     An atlas of eight canvases, four across and two down: six sitters
     in the dark of an old varnish, and two views of the glen. */
  function portraits() {
    const T = low() ? 128 : 256;
    return canvasTexture('portraits', T * 4, T * 2, (g) => {
      const rng = U.makeRng(808);
      const coats = ['#1b2433', '#4a1a1c', '#1e3326', '#2b2b2b', '#4b3a20', '#2f2036'];
      const hairs = ['#3a2516', '#1a1410', '#8a8580', '#5a3a1e', '#2a1c12', '#bfb7aa'];
      for (let i = 0; i < 8; i++) {
        const x0 = (i % 4) * T, y0 = Math.floor(i / 4) * T;
        g.save();
        g.beginPath(); g.rect(x0, y0, T, T); g.clip();
        if (i < 6) {
          const bg = g.createRadialGradient(x0 + T * 0.45, y0 + T * 0.35, 0, x0 + T / 2, y0 + T / 2, T * 0.8);
          bg.addColorStop(0, ['#5d4a2c', '#4a3f2a', '#3d3a2c'][i % 3]); bg.addColorStop(1, '#130e09');
          g.fillStyle = bg; g.fillRect(x0, y0, T, T);
          const cx = x0 + T * (0.47 + (rng() - 0.5) * 0.06), fy = y0 + T * 0.36;
          // shoulders and coat
          g.fillStyle = coats[i];
          g.beginPath(); g.ellipse(cx, y0 + T * 1.02, T * 0.42, T * 0.38, 0, 0, TAU); g.fill();
          g.fillStyle = 'rgba(255,255,255,0.08)';
          g.beginPath(); g.ellipse(cx - T * 0.14, y0 + T * 0.86, T * 0.12, T * 0.2, 0.3, 0, TAU); g.fill();
          // collar
          g.fillStyle = i % 2 ? '#e8e0cc' : '#c9b78f';
          g.beginPath(); g.moveTo(cx - T * 0.09, y0 + T * 0.6); g.lineTo(cx, y0 + T * 0.74);
          g.lineTo(cx + T * 0.09, y0 + T * 0.6); g.closePath(); g.fill();
          // neck and face
          const skin = ['#d8ae8a', '#c99a76', '#e2bf9f', '#b88763', '#d6a986', '#e6c4a6'][i];
          g.fillStyle = mix(skin, '#000000', 0.25);
          g.fillRect(cx - T * 0.05, fy + T * 0.12, T * 0.1, T * 0.14);
          const face = g.createRadialGradient(cx - T * 0.03, fy - T * 0.03, 0, cx, fy, T * 0.15);
          face.addColorStop(0, skin); face.addColorStop(1, mix(skin, '#2a1408', 0.45));
          g.fillStyle = face;
          g.beginPath(); g.ellipse(cx, fy, T * 0.1, T * 0.135, 0, 0, TAU); g.fill();
          // hair
          g.fillStyle = hairs[i];
          g.beginPath(); g.ellipse(cx, fy - T * 0.07, T * 0.115, T * 0.08, 0, Math.PI, TAU); g.fill();
          if (i % 3 === 1) { g.beginPath(); g.ellipse(cx, fy + T * 0.02, T * 0.13, T * 0.17, 0, Math.PI * 0.95, Math.PI * 2.05); g.fill(); }
          // eyes, nose, mouth, barely
          g.fillStyle = 'rgba(30,15,8,0.7)';
          g.fillRect(cx - T * 0.045, fy - T * 0.01, T * 0.022, T * 0.01);
          g.fillRect(cx + T * 0.022, fy - T * 0.01, T * 0.022, T * 0.01);
          g.fillStyle = 'rgba(110,40,30,0.55)';
          g.fillRect(cx - T * 0.025, fy + T * 0.07, T * 0.05, T * 0.008);
        } else {
          // the glen: sky, hills, water, a stag on the near bank
          const sk = g.createLinearGradient(0, y0, 0, y0 + T * 0.55);
          sk.addColorStop(0, i === 6 ? '#6f7f86' : '#8c7a5a'); sk.addColorStop(1, i === 6 ? '#c9b88e' : '#d7b072');
          g.fillStyle = sk; g.fillRect(x0, y0, T, T);
          const hill = (base, amp, col, seed) => {
            const r = U.makeRng(seed);
            const a = [r(), r(), r()];
            g.fillStyle = col; g.beginPath(); g.moveTo(x0, y0 + T);
            for (let x = 0; x <= T; x += 4) {
              const u = x / T;
              g.lineTo(x0 + x, y0 + T * (base - amp * (0.5 + 0.3 * Math.sin(u * 5 + a[0] * 6) + 0.2 * Math.sin(u * 13 + a[1] * 6))));
            }
            g.lineTo(x0 + T, y0 + T); g.closePath(); g.fill();
          };
          hill(0.62, 0.3, '#5c5a5e', i * 3 + 1);
          hill(0.68, 0.18, '#4b4a3a', i * 3 + 2);
          g.fillStyle = '#9aa8a6'; g.fillRect(x0, y0 + T * 0.68, T, T * 0.08);
          hill(0.98, 0.22, '#2f3420', i * 3 + 3);
          g.fillStyle = '#1a140e';
          const sx = x0 + T * 0.62, sy = y0 + T * 0.8;
          g.fillRect(sx, sy, T * 0.12, T * 0.05);
          g.fillRect(sx + T * 0.1, sy - T * 0.06, T * 0.025, T * 0.08);
          for (const lx of [0.005, 0.03, 0.085, 0.105]) g.fillRect(sx + T * lx, sy + T * 0.05, T * 0.012, T * 0.07);
          g.strokeStyle = '#1a140e'; g.lineWidth = Math.max(1, T / 128);
          g.beginPath(); g.moveTo(sx + T * 0.11, sy - T * 0.06); g.lineTo(sx + T * 0.08, sy - T * 0.14);
          g.moveTo(sx + T * 0.12, sy - T * 0.06); g.lineTo(sx + T * 0.16, sy - T * 0.14); g.stroke();
        }
        // varnish and craquelure
        g.fillStyle = 'rgba(150,110,40,0.13)'; g.fillRect(x0, y0, T, T);
        const vg = g.createRadialGradient(x0 + T / 2, y0 + T / 2, T * 0.3, x0 + T / 2, y0 + T / 2, T * 0.75);
        vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.45)');
        g.fillStyle = vg; g.fillRect(x0, y0, T, T);
        g.restore();
      }
    }, { clampS: true, repeatT: false });
  }

  /* Plane UVs onto tile `i` of the portrait atlas. */
  function portraitUV(geometry, i) {
    const uv = geometry.attributes.uv;
    const col = i % 4, row = Math.floor(i / 4);
    const inset = 0.01;
    for (let k = 0; k < uv.count; k++) {
      const u = uv.getX(k), v = uv.getY(k);
      uv.setXY(k, (col + inset + u * (1 - 2 * inset)) / 4, 1 - (row + 1) / 2 + (inset + v * (1 - 2 * inset)) / 2);
    }
    return geometry;
  }

  /* ---------------- turned and carved pieces ---------------- */

  function lathe(profile, seg = 12) {
    return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(0.0005, r), y)), seg);
  }

  /* A turned leg, `h` tall, standing on y = 0. */
  function turnedLeg(h, r = 0.032, seg = 10) {
    return lathe([
      [r * 0.8, 0], [r, h * 0.04], [r * 0.9, h * 0.1], [r * 0.75, h * 0.3], [r * 1.25, h * 0.42],
      [r * 1.3, h * 0.48], [r * 0.85, h * 0.56], [r * 0.95, h * 0.8], [r * 1.15, h * 0.86],
      [r * 1.15, h], [0, h],
    ], seg);
  }

  /* A cylinder from `a` to `b`. */
  function stick(a, b, r0, r1 = r0, seg = 6) {
    const d = new THREE.Vector3().subVectors(b, a);
    const g = new THREE.CylinderGeometry(r1, r0, d.length(), seg);
    g.translate(0, d.length() / 2, 0);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    g.applyQuaternion(q);
    g.translate(a.x, a.y, a.z);
    return g;
  }

  function merged(list, uvScale) {
    const parts = list.map(g => {
      const n = g.index ? g.toNonIndexed() : g;
      if (n !== g) g.dispose();
      if (uvScale) EstateMaterials.uv(n, uvScale);
      else if (!n.attributes.uv) EstateMaterials.uv(n, 1);
      return n;
    });
    const out = EstateMaterials.merge(parts);
    parts.forEach(p => p.dispose());
    return out;
  }

  /* The high-backed chair: turned front legs, a padded seat, an
     upholstered back between two posts with finials, and a carved crest
     on top. Built facing -z (the table), its back at +z. Returns merged
     geometry per surface, so a ring of eight chairs is three draw calls
     each, sharing one set of buffers. `back` is the height of the top
     rail; a carver at the head of a table gets a taller one. */
  const chairCache = new Map();
  function chair(opts = {}) {
    const back = opts.back || 1.32, arms = !!opts.arms;
    const key = back + ':' + arms;
    if (chairCache.has(key)) return chairCache.get(key);
    const wood = [], cloth = [], brass = [];
    const box = (list, w, h, d, x, y, z) => list.push(new THREE.BoxGeometry(w, h, d).translate(x, y, z));
    // seat frame and cushion
    box(wood, 0.54, 0.07, 0.5, 0, 0.385, 0);
    box(cloth, 0.5, 0.06, 0.46, 0, 0.45, -0.01);
    box(wood, 0.56, 0.035, 0.035, 0, 0.36, -0.25);
    // front legs, turned
    for (const sx of [-1, 1]) {
      const leg = turnedLeg(0.35, 0.03).translate(sx * 0.235, 0, -0.215);
      wood.push(leg);
    }
    // back posts, the full height, with finials
    for (const sx of [-1, 1]) {
      box(wood, 0.055, back + 0.02, 0.055, sx * 0.235, (back + 0.02) / 2, 0.225);
      wood.push(lathe([[0.04, 0], [0.042, 0.02], [0.022, 0.035], [0.045, 0.075], [0.03, 0.11], [0.0, 0.13]], 10)
        .translate(sx * 0.235, back + 0.02, 0.225));
      brass.push(new THREE.SphereGeometry(0.014, 6, 4).translate(sx * 0.235, back + 0.15, 0.225));
    }
    // stretchers
    box(wood, 0.47, 0.03, 0.03, 0, 0.12, -0.215);
    box(wood, 0.47, 0.03, 0.03, 0, 0.12, 0.225);
    for (const sx of [-1, 1]) box(wood, 0.03, 0.03, 0.44, sx * 0.235, 0.16, 0.005);
    // the back: rails, an upholstered panel, brass nails round it
    box(wood, 0.44, 0.06, 0.05, 0, 0.6, 0.225);
    box(wood, 0.5, 0.09, 0.06, 0, back - 0.03, 0.225);
    const ph = back - 0.75;
    box(cloth, 0.4, ph, 0.04, 0, 0.63 + ph / 2 + 0.005, 0.215);
    for (let i = 0; i < 7; i++) {
      const y = 0.66 + i * (ph - 0.06) / 6;
      for (const sx of [-1, 1]) brass.push(new THREE.SphereGeometry(0.009, 5, 3).translate(sx * 0.2, y, 0.192));
    }
    // the crest: a half-round with a scroll each side
    wood.push(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 18, 1, false, Math.PI / 2, Math.PI)
      .rotateX(Math.PI / 2).translate(0, back + 0.015, 0.225));
    for (const sx of [-1, 1]) {
      wood.push(new THREE.TorusGeometry(0.04, 0.014, 5, 10).translate(sx * 0.17, back + 0.05, 0.225));
    }
    brass.push(new THREE.SphereGeometry(0.02, 8, 6).translate(0, back + 0.09, 0.2));
    if (arms) {
      for (const sx of [-1, 1]) {
        box(wood, 0.055, 0.045, 0.48, sx * 0.25, 0.66, 0.0);
        wood.push(turnedLeg(0.24, 0.022).translate(sx * 0.25, 0.42, -0.2));
        box(cloth, 0.06, 0.02, 0.3, sx * 0.25, 0.69, 0.02);
      }
    }
    const out = { wood: merged(wood, 0.6), cloth: merged(cloth, 0.45), brass: merged(brass, 0.3) };
    chairCache.set(key, out);
    return out;
  }

  /* Meshes for one chair from the cached geometry. The geometry is
     shared, so the meshes are marked to leave it alone on dispose. */
  function chairMeshes(mats, opts) {
    const geo = chair(opts);
    const g = new THREE.Group();
    for (const k of ['wood', 'cloth', 'brass']) {
      const m = new THREE.Mesh(geo[k], mats[k]);
      g.add(m);
    }
    return g;
  }

  /* A church candle, with its flame: wax and glow geometry, in place. */
  function pillar(x, y, z, h = 0.3, r = 0.05) {
    return {
      wax: new THREE.CylinderGeometry(r, r * 1.04, h, 12).translate(x, y + h / 2, z),
      wick: new THREE.CylinderGeometry(0.004, 0.004, 0.025, 4).translate(x, y + h + 0.012, z),
      flame: new THREE.ConeGeometry(r * 0.38, r * 1.6, 7).translate(x, y + h + r * 0.95, z),
      core: new THREE.SphereGeometry(r * 0.22, 6, 4).translate(x, y + h + r * 0.5, z),
    };
  }

  /* ---------------- the weather outside ----------------
     Layers between the house (never more than ~52 m from the middle)
     and the distant ridges, so the windows show the day: a low
     grey cloud deck over the hills on a grey or wet day, mist lying on
     the loch in fog (and a little in rain), and rain in two rings that
     slide down for ever. `step(dt)` from the room's update. */
  const RADIUS = 120, Y_TOP = 64, Y_BOT = -14;
  function rainTexture() {
    return canvasTexture('rain-streaks', 256, 256, (g, W, H) => {
      const rng = U.makeRng(71);
      g.clearRect(0, 0, W, H);
      g.lineCap = 'round';
      for (let i = 0; i < 140; i++) {
        const x = rng() * W, y = rng() * H, l = 14 + rng() * 28;
        g.strokeStyle = 'rgba(225,235,248,' + (0.22 + rng() * 0.45).toFixed(2) + ')';
        g.lineWidth = 0.9 + rng() * 1.1;
        // drawn once each side of both seams, so it tiles
        for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) {
          g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox - l * 0.1, y + oy + l); g.stroke();
        }
      }
    });
  }
  /* A copy of the streaks with its own repeat and its own slide, on the
     same picture. Not marked shared, so the room's dispose frees it. */
  function rainMap(tileU, tileV) {
    const t = rainTexture().clone();
    t.userData = {};
    t.repeat.set(tileU, tileV);
    t.needsUpdate = true;
    return t;
  }
  function weatherSky(kind, hour) {
    const key = (hour === 'night' ? 'night' : hour === 'morning' ? 'morning' : 'golden') + '-' + kind;
    const W = low() ? 1024 : 2048, H = low() ? 128 : 256;
    return canvasTexture('wx-' + key, W, H, (g) => {
      const rng = U.makeRng(kind.length * 131 + hour.length * 7);
      const Y = (y) => (Y_TOP - y) / (Y_TOP - Y_BOT) * H;
      const night = hour === 'night';
      const deck = kind === 'storm' ? (night ? '20,24,32' : '74,80,90') : (night ? '30,36,48' : '128,134,142');
      const mist = night ? '120,132,150' : '214,220,226';
      g.clearRect(0, 0, W, H);
      if (kind !== 'clear' && kind !== 'fog') {
        // the cloud deck: thick at the top, its ragged base over the far hills
        const base = kind === 'overcast' ? 20 : 14;
        const top = kind === 'storm' ? 0.92 : kind === 'rain' ? 0.82 : 0.66;
        const gr = g.createLinearGradient(0, 0, 0, Y(base));
        gr.addColorStop(0, 'rgba(' + deck + ',' + top + ')');
        gr.addColorStop(0.7, 'rgba(' + deck + ',' + (top * 0.8).toFixed(2) + ')');
        gr.addColorStop(1, 'rgba(' + deck + ',0)');
        g.fillStyle = gr; g.fillRect(0, 0, W, Y(base));
        for (let i = 0; i < 70; i++) {
          const cx = rng() * W, cy = Y(base + 2 + rng() * 26), rx = W * (0.02 + rng() * 0.05), ry = H * (0.03 + rng() * 0.05);
          for (const o of [-W, 0, W]) {
            const gg = g.createRadialGradient(cx + o, cy, 0, cx + o, cy, rx);
            gg.addColorStop(0, 'rgba(' + deck + ',' + (0.35 + rng() * 0.3).toFixed(2) + ')');
            gg.addColorStop(1, 'rgba(' + deck + ',0)');
            g.fillStyle = gg;
            g.save(); g.translate(cx + o, cy); g.scale(1, ry / rx); g.translate(-(cx + o), -cy);
            g.beginPath(); g.arc(cx + o, cy, rx, 0, TAU); g.fill(); g.restore();
          }
        }
      }
      if (kind === 'fog' || kind === 'rain' || kind === 'storm') {
        // mist on the water, thinning up the hills; fog all but hides them
        const thick = kind === 'fog' ? 0.9 : 0.4;
        const hi = kind === 'fog' ? 30 : 12;
        const gr = g.createLinearGradient(0, Y(hi), 0, Y(-2));
        gr.addColorStop(0, 'rgba(' + mist + ',0)');
        gr.addColorStop(0.55, 'rgba(' + mist + ',' + (thick * 0.75).toFixed(2) + ')');
        gr.addColorStop(1, 'rgba(' + mist + ',' + thick + ')');
        g.fillStyle = gr; g.fillRect(0, Y(hi), W, Y(-14) - Y(hi));
        if (kind === 'fog') {
          g.fillStyle = 'rgba(' + mist + ',0.28)';
          g.fillRect(0, 0, W, Y(hi));
        }
      }
    }, { repeatT: false });
  }
  function weatherView(kind, hour, cx, cz) {
    const group = new THREE.Group();
    group.name = 'castle-weather';
    const wet = kind === 'rain' || kind === 'storm';
    const slides = [];
    const H = Y_TOP - Y_BOT;
    // drawn far to near, and all before the window glass (2) and the rain on it (1)
    const ring = (r, map, opacity, order, y0 = Y_BOT, y1 = Y_TOP) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, y1 - y0, low() ? 40 : 96, 1, true),
        new THREE.MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false, side: THREE.BackSide, fog: false }));
      m.position.set(cx, y0 + (y1 - y0) / 2, cz);
      m.renderOrder = order;
      group.add(m);
      return m;
    };
    if (kind !== 'clear') {
      const sky = weatherSky(kind, hour);
      const m = ring(RADIUS - 4, sky, 1, -4);
      m.name = 'weather-sky';
      // the deck drifts, slowly
      slides.push({ t: m.material.map, u: 0.0012 * (kind === 'storm' ? 2.5 : 1), v: 0 });
      if (kind === 'fog') {
        // a second, nearer bank, so the lawn's edge goes soft too
        ring(78, sky, 0.55, -1);
      }
    }
    if (wet) {
      const fast = kind === 'storm' ? 1.35 : 1;
      const night = hour === 'night';
      const tone = night ? 0.45 : 0.8;
      const near = rainMap(Math.round(TAU * 74 / 5), Math.round(60 / 5));
      const far = rainMap(Math.round(TAU * 98 / 8), Math.round(60 / 8));
      ring(98, far, tone * 0.8, -3, -6, 54).name = 'rain-far';
      ring(74, near, tone, -2, -6, 54).name = 'rain-near';
      slides.push({ t: near, u: kind === 'storm' ? 0.08 : 0.02, v: 7 / 5 * fast });
      slides.push({ t: far, u: kind === 'storm' ? 0.05 : 0.012, v: 7 / 8 * fast });
    }
    return {
      group,
      step(dt) {
        for (const s of slides) {
          s.t.offset.x = (s.t.offset.x + s.u * dt) % 1;
          s.t.offset.y = (s.t.offset.y + s.v * dt) % 1;
        }
      },
    };
  }

  return {
    tartan, damask, tiles, marquetry, portraits, portraitUV,
    lathe, turnedLeg, stick, merged, chair, chairMeshes, pillar,
    skyFor, SKIES, RADIUS, weatherView, rainMap,
  };
})();

/* ------------------------------------------------------------------
   dressing.js — the room where you decide who you are.

   A curtained room, a dais with a tartan rug, and the figure itself:
   standing about, walking, waving or talking, whichever you ask for —
   what you are choosing is a person who moves. The camera comes in to
   whatever the open tab is about, so a face is chosen from a face and a
   coat from a coat.

   Every choice is a picture of *your* figure with that one thing
   changed (`portrait.js`), or a dab of colour; the lists and the tabs
   are data in `look.js`. Everything is a button, so arrow keys, thumbs
   and a mouse all work without a line of input code here.

   It opens from the front door and from the lobby, room or no room. In
   a room the others see each change as it is made. Done keeps it;
   Cancel puts back whoever you were when you came in.
------------------------------------------------------------------ */
const Dressing = (() => {

  const el = (id) => document.getElementById(id);

  let view = null, scene = null, camera = null;
  let fig = null, turntable = null, flames = [];
  let draft = null, before = null, past = [], bare = false;
  let back = 'play', tab = 'cast', pose = 'idle', poseFor = 0;
  let clock = 0, sendT = null, open_ = false;
  let spin = 0, dragId = null, dragX = 0, dragT = 0;
  const lens = { y: 0.95, tall: 2.3, vy: { v: 0 }, vt: { v: 0 }, x: 0, down: 0, squeeze: 1 };

  /* ---------------- the room ---------------- */

  // a drape: a tall strip of cloth bent round an arc, gathered into folds
  function drape(r, from, to, h, folds, depth) {
    const g = new THREE.PlaneGeometry(1, h, folds * 6, 8).translate(0, h / 2, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) + 0.5, v = p.getY(i) / h, a = from + (to - from) * u;
      const rr = r + Math.sin(u * folds * Math.PI * 2) * depth * (1.15 - 0.4 * v) + Math.sin(u * folds * 2.3 + 1) * depth * 0.4;
      p.setXYZ(i, Math.sin(a) * rr, p.getY(i), -Math.cos(a) * rr);
    }
    g.computeVertexNormals();
    return g;
  }

  function build() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color('#120d12');
    scene.fog = new THREE.Fog('#120d12', 9, 24);
    camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);

    /* Three lights, and the rim is the one doing the work: a figure
       against a dark ground has no silhouette without something behind
       it. The key is warm and high on the right, which gives the face
       its shadow side. */
    const key = new THREE.DirectionalLight('#fff0d4', 2.1);
    key.position.set(2.2, 3.4, 3.2);
    const fill = new THREE.DirectionalLight('#a9c8ea', 0.7);
    fill.position.set(-3.0, 1.8, 1.8);
    const rim = new THREE.DirectionalLight('#ffcf86', 1.7);
    rim.position.set(-1.5, 2.6, -3.2);
    scene.add(key, fill, rim, new THREE.HemisphereLight('#6d7f9b', '#2a1c18', 0.8));

    const S = CastleSurfaces.material, add = (geo, mat, x = 0, y = 0, z = 0, to = scene) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); to.add(m); return m;
    };
    const cloth = S('velvet', { color: '#7a1c2c', roughness: 0.9, side: THREE.DoubleSide });
    const dark = S('velvet', { color: '#16382f', roughness: 0.9, side: THREE.DoubleSide });
    const gold = S('metal', { color: '#d9ad55', roughness: 0.32, metalness: 0.45 });
    const oak = EstateMaterials.material('timber', { color: '#7a5034', roughness: 0.92 });

    // the floor, polished, and the curtains round it: red over green, gold along the pelmet
    const floor = new THREE.CircleGeometry(9, 48).rotateX(-Math.PI / 2);
    EstateMaterials.uv(floor, 1.6);
    add(floor, oak, 0, -0.16, 0);
    add(drape(3.7, -2.3, 2.3, 6, 26, 0.13).translate(0, -0.16, 0), dark);
    for (const s of [-1, 1]) add(drape(3.35, s * 0.62, s * 2.35, 6, 12, 0.15).translate(0, -0.16, 0), cloth);
    add(drape(3.2, -2.3, 2.3, 0.75, 22, 0.07), cloth, 0, 3.05, 0);
    add(new THREE.TorusGeometry(3.24, 0.03, 8, 80, 4.6).rotateX(Math.PI / 2).rotateY(Math.PI / 2 + 2.3), gold, 0, 3.05, 0);

    // a standing mirror behind them, tilted a little, and a branch of candles either side
    const mirror = new THREE.Group(); mirror.position.set(-1.15, -0.16, -2.15); mirror.rotation.y = 0.42; scene.add(mirror);
    const oval = (r, hole) => { const q = new THREE.Shape(); q.absellipse(0, 0, 0.42 * r, 0.86 * r, 0, Math.PI * 2);
      if (hole) { const o = new THREE.Path(); o.absellipse(0, 0, 0.42 * hole, 0.86 * hole, 0, Math.PI * 2, true); q.holes.push(o); } return q; };
    const glass = new THREE.Group(); glass.position.y = 1.22; glass.rotation.x = -0.07; mirror.add(glass);
    add(new THREE.ExtrudeGeometry(oval(1.13, 0.98), { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, curveSegments: 40 }), gold, 0, 0, 0, glass);
    add(new THREE.ShapeGeometry(oval(1), 40), new THREE.MeshBasicMaterial({ map: sheen() }), 0, 0, 0.012, glass);
    for (const s of [-1, 1]) {
      add(CastleProps.lathe([[0.05, 0], [0.045, 0.05], [0.022, 0.1], [0.03, 0.6], [0.02, 0.9], [0.032, 1.22], [0.018, 1.5], [0.035, 1.62], [0, 1.68]], 14), gold, s * 0.52, 0, 0, mirror);
      add(new THREE.BoxGeometry(0.06, 0.05, 0.5), gold, s * 0.52, 0.03, 0, mirror);
    }
    add(new THREE.CylinderGeometry(0.018, 0.018, 1.04, 8).rotateZ(Math.PI / 2), gold, 0, 0.3, 0, mirror);

    const wax = S('wax', { color: '#f2ead6', roughness: 0.6 });
    const flame = new THREE.MeshBasicMaterial({ color: '#ffd07a' });
    const halo = new THREE.SpriteMaterial({ map: glow(), color: '#ffb25a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5 });
    flames = [];
    for (const [x, z, n] of [[1.75, -1.9, 3], [-2.35, -0.95, 3], [2.55, -0.6, 1]]) {
      const g = new THREE.Group(); g.position.set(x, -0.16, z); scene.add(g);
      add(CastleProps.lathe([[0.17, 0], [0.16, 0.03], [0.05, 0.07], [0.022, 0.16], [0.02, 1.3], [0.05, 1.36], [0, 1.38]], 16), gold, 0, 0, 0, g);
      for (let i = 0; i < n; i++) {
        const cx = (i - (n - 1) / 2) * 0.2, cy = 1.38 + (i === (n - 1) / 2 ? 0.08 : 0);
        add(new THREE.CylinderGeometry(0.045, 0.03, 0.03, 12), gold, cx, cy, 0, g);
        add(new THREE.CylinderGeometry(0.018, 0.02, 0.2, 10), wax, cx, cy + 0.11, 0, g);
        const f = add(new THREE.SphereGeometry(0.017, 8, 8).scale(1, 2.1, 1), flame, cx, cy + 0.245, 0, g);
        const h = new THREE.Sprite(halo); h.scale.setScalar(0.55); h.position.copy(f.position); g.add(h);
        flames.push({ f, h, at: flames.length * 1.7 });
      }
      if (n > 1) add(new THREE.CylinderGeometry(0.012, 0.012, 0.2 * (n - 1), 8).rotateZ(Math.PI / 2), gold, 0, 1.36, 0, g);
    }

    /* The dais: two steps of oak, a brass edge, and a rug that turns
       with whoever is standing on it. */
    turntable = new THREE.Group();
    scene.add(turntable);
    add(new THREE.CylinderGeometry(1.32, 1.36, 0.08, 64), oak, 0, -0.12, 0, turntable);
    add(new THREE.CylinderGeometry(1.06, 1.09, 0.08, 64), oak, 0, -0.045, 0, turntable);
    add(new THREE.TorusGeometry(1.07, 0.02, 8, 72).rotateX(Math.PI / 2), gold, 0, -0.008, 0, turntable);
    add(new THREE.TorusGeometry(1.34, 0.016, 8, 72).rotateX(Math.PI / 2), gold, 0, -0.082, 0, turntable);
    const rug = new THREE.CircleGeometry(0.86, 56).rotateX(-Math.PI / 2);
    EstateMaterials.uv(rug, 1.4);
    add(rug, new THREE.MeshStandardMaterial({ map: CastleProps.tartan('stewart'), color: '#b98c86', roughness: 0.95 }), 0, 0.001, 0, turntable);
    add(new THREE.CircleGeometry(0.42, 32).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ map: glow(), color: '#000', transparent: true, opacity: 0.6, depthWrite: false }), 0, 0.004, 0, turntable);

    view = { scene, camera };
    return view;
  }

  function picture(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  let glowMap = null;
  const glow = () => glowMap || (glowMap = picture(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 1, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  }));
  // what an old looking-glass holds in a dim room; ShapeGeometry's uv is its own metres
  function sheen() {
    const t = picture(64, 128, (g, w, h) => {
      const r = g.createLinearGradient(0, 0, w, h);
      r.addColorStop(0, '#56697a'); r.addColorStop(0.42, '#2c3946'); r.addColorStop(0.5, '#7f8f9a'); r.addColorStop(0.56, '#2b3642'); r.addColorStop(1, '#141a22');
      g.fillStyle = r; g.fillRect(0, 0, w, h);
    });
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(1 / 0.84, 1 / 1.72); t.offset.set(0.5, 0.5);
    return t;
  }

  function dressFigure() {
    const old = fig;
    // hair is chosen with the hat off
    const worn = tab === 'hair' ? Object.assign({}, draft, { hat: 0 }) : draft;
    fig = Figure.build({ look: worn, long: false });
    bare = worn !== draft;
    turntable.add(fig);
    // the new one is up before the old one goes, so its shaders are never let go of
    if (old) { turntable.remove(old); Figure.dispose(old); }
    if (pose === 'wave') Figure.act(fig, 'wave');
  }

  /* ---------------- the loop ---------------- */

  /* Where the camera looks for each tab: the middle of the picture as a
     share of their height, and how many metres it holds top to bottom. */
  const FOCUS = { full: [0.47, 2.35], torso: [0.68, 1.3], bust: [0.83, 0.92], head: [0.92, 0.74] };

  function setPose(name) {
    pose = name; poseFor = 0;
    if (name === 'wave' && fig) Figure.act(fig, 'wave');
    document.querySelectorAll('#dress-poses [data-pose]').forEach(b => {
      const on = b.dataset.pose === name;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function measure() {
    const inner = document.querySelector('.dress-inner');
    const W = window.innerWidth || 1, H = window.innerHeight || 1;
    if (!inner || !inner.getBoundingClientRect) return;
    const r = inner.getBoundingClientRect();
    // beside them on a wide screen, under them on a tall one
    if (r.width < W * 0.75) { lens.x = (W - r.left) / W / 2; lens.down = 0; lens.squeeze = 1; }
    else { const free = U.clamp(r.top / H, 0.25, 1); lens.x = 0; lens.down = (1 - free) / 2; lens.squeeze = free * 0.96; }
  }

  function frame(dt) {
    clock += dt; poseFor += dt;
    if (pose === 'wave' && poseFor > 2.6) setPose('idle');
    if (fig) {
      Figure.setLocomotion(fig, pose === 'walk' ? 1.4 : 0, 0);
      Figure.setSpeaking(fig, pose === 'talk');
      Figure.setMood(fig, pose === 'idle' ? 'calm' : 'happy');
      // the dais only turns when you turn it, and a flick carries on a little and settles
      if (dragId === null) {
        turntable.rotation.y += spin * dt;
        spin = U.damp(spin, 0, 4, dt);
      }
      Figure.lookAt(fig, camera.position, { pitch: true });
      Figure.update(fig, dt, clock);
    }
    for (const c of flames) {
      const k = 1 + 0.09 * Math.sin(clock * 7.3 + c.at) + 0.06 * Math.sin(clock * 12.7 + c.at * 2);
      c.f.scale.y = k; c.h.scale.setScalar(0.52 + 0.06 * k);
    }

    // in to what is being chosen, and out again when they need the floor
    const t = Look.TABS.find(x => x.id === tab) || Look.TABS[0];
    const [mid, tall] = FOCUS[pose === 'walk' ? 'full' : t.focus];
    const h = Look.resolve(draft).height;
    lens.y = U.damp(lens.y, mid * h, 3, dt);
    lens.tall = U.damp(lens.tall, tall, 3, dt);
    const dist = lens.tall / 2 / Math.tan(camera.fov * Math.PI / 360) / lens.squeeze;
    camera.position.set(0.11 * dist, lens.y + 0.05 * dist, dist);
    camera.lookAt(0, lens.y, 0);
    /* The picture is slid across, not the camera: the figure stands in
       the middle of whatever the panel leaves free and is still seen
       square on. */
    const a = Engine.size.w / Engine.size.h;
    camera.setViewOffset(a, 1, lens.x * a, lens.down, a, 1);
    Input.endFrame();
  }

  /* ---------------- dragging the dais ----------------
     Anywhere on the screen that is not a control is a handle. A
     horizontal drag is all we take: `touch-action: pan-y` leaves the
     vertical to the page. */

  const DRAG_RATE = 0.012;   // radians per pixel

  function onDown(e) {
    if (dragId !== null || !turntable) return;
    if (e.button !== undefined && e.button !== 0) return;
    if (e.target.closest && e.target.closest('.dress-inner, .dress-poses')) return;
    dragId = e.pointerId;
    dragX = e.clientX;
    dragT = performance.now();
    spin = 0;
  }

  function onMove(e) {
    if (e.pointerId !== dragId) return;
    const dx = e.clientX - dragX;
    const now = performance.now();
    const dts = Math.max(0.001, (now - dragT) / 1000);
    turntable.rotation.y += dx * DRAG_RATE;
    spin = U.lerp(spin, (dx * DRAG_RATE) / dts, 0.5);
    dragX = e.clientX;
    dragT = now;
  }

  function onUp(e) {
    if (e.pointerId !== dragId) return;
    dragId = null;
    // a drag that stopped before letting go should not fling
    if (performance.now() - dragT > 90) spin = 0;
    spin = U.clamp(spin, -12, 12);
  }

  /* ---------------- the controls ---------------- */

  const rowOf = (key) => Look.ROWS.find(r => r.key === key);
  const same = (a, b) => Look.ROWS.every(r => a[r.key] === b[r.key]);

  function change(next) {
    next = Look.normalise(next);
    if (same(next, draft)) return;
    past.push(draft);
    if (past.length > 40) past.shift();
    wearIt(next);
  }
  function wearIt(next) {
    draft = next;
    dressFigure();
    paint();
    tell();
  }

  function tile(name, look, shot, on, pick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'dr-tile dr-' + shot;
    b.setAttribute('data-nav', '');
    const c = document.createElement('canvas');
    c.setAttribute('aria-hidden', 'true');
    const s = document.createElement('span');
    s.textContent = name;
    b.append(c, s);
    b.onclick = pick;
    b._paint = () => { const o = on(); b.classList.toggle('on', o); b.setAttribute('aria-pressed', o ? 'true' : 'false'); Portrait.into(c, look(), shot); };
    return b;
  }

  function dab(row, i) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'dr-dab';
    b.setAttribute('data-nav', '');
    b.setAttribute('aria-label', row.label + ' ' + (i + 1) + ' of ' + row.list.length);
    b.style.setProperty('--dab', row.swatch(i));
    b.onclick = () => change(Object.assign({}, draft, { [row.key]: i }));
    b._paint = () => { const o = draft[row.key] === i; b.classList.toggle('on', o); b.setAttribute('aria-pressed', o ? 'true' : 'false'); };
    return b;
  }

  function group(title, kind, items) {
    const box = document.createElement('div');
    box.className = 'dr-group';
    const h = document.createElement('div');
    h.className = 'dr-label';
    h.textContent = title;
    const g = document.createElement('div');
    g.className = kind;
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', title);
    g.append(...items);
    box.append(h, g);
    return box;
  }

  function buildTabs() {
    const wrap = el('dress-tabs');
    wrap.innerHTML = '';
    for (const t of Look.TABS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'dress-tab';
      b.dataset.tab = t.id;
      b.setAttribute('role', 'tab');
      b.setAttribute('data-nav', '');
      b.textContent = t.name;
      b.onclick = () => { if (tab === t.id) return; tab = t.id; AudioBus.play('ui-click'); if (bare !== (tab === 'hair')) dressFigure(); buildRows(); };
      wrap.appendChild(b);
    }
  }

  function buildRows() {
    const wrap = el('dress-rows');
    const t = Look.TABS.find(x => x.id === tab) || Look.TABS[0];
    wrap.innerHTML = '';
    wrap.scrollTop = 0;
    if (t.presets) {
      wrap.appendChild(group('Start from somebody', 'dr-tiles', Look.PRESETS.map(p =>
        tile(p.name, () => p.look, 'bust', () => same(Look.normalise(p.look), draft), () => change(p.look)))));
    } else {
      for (const r of t.rows) {
        const row = rowOf(r.key);
        wrap.appendChild(r.shot
          ? group(row.label, 'dr-tiles', row.list.map((_, i) => tile(row.show(i), () => Object.assign({}, draft, t.id === 'hair' ? { hat: 0 } : null, { [row.key]: i }), r.shot,
              () => draft[row.key] === i, () => change(Object.assign({}, draft, { [row.key]: i })))))
          : group(row.label, 'dr-dabs', row.list.map((_, i) => dab(row, i))));
      }
    }
    document.querySelectorAll('#dress-tabs [data-tab]').forEach(b => {
      const on = b.dataset.tab === t.id;
      b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    paint();
    measure();
    UINav.scan();
  }

  function paint() {
    el('dress-rows').querySelectorAll('button').forEach(b => { if (b._paint) b._paint(); });
    el('dress-undo').disabled = !past.length;
    const r = (k) => rowOf(k).show(draft[k]);
    const preset = Look.PRESETS.find(p => same(Look.normalise(p.look), draft));
    el('dress-line').textContent = preset ? preset.name : r('coat') + ' coat · ' + r('hair').toLowerCase() + ' hair';
    paintName();
  }
  function paintName() {
    el('dress-plate').textContent = el('dress-name').value.replace(/\s+/g, ' ').trim() || 'Player';
  }

  /* The room may be open behind this, and everybody in it is looking at
     whatever we last told them. */
  function tell() {
    clearTimeout(sendT);
    if (!Party.connected) return;
    sendT = setTimeout(() => { if (open_) keep(); }, 350);
  }
  function keep() {
    clearTimeout(sendT);
    Look.setName(el('dress-name').value);
    Look.save(draft);
    if (Party.connected) Party.setProfile(Look.profile());
  }

  /* ---------------- lifecycle ---------------- */

  function enter(data) {
    back = (data && data.from) || 'play';
    draft = Look.normalise(Look.get());
    before = { look: draft, name: Look.getName() };
    past = []; open_ = true;
    clock = 0; spin = 0; dragId = null;
    // somebody who has never been in here meets the characters first
    tab = 'cast';
    if (!view) build();
    turntable.rotation.y = 0;
    /* The figure goes on the dais before the view goes to the engine:
       the warm-up compiles whatever is in the scene when it is handed
       over, and a figure added after it compiled its skinned shaders in
       the middle of the first frame. */
    setPose('idle');
    dressFigure();
    el('dress-name').value = before.name;
    const room = Party.connected;
    el('dress-note').textContent = room
      ? 'Room ' + (Party.code || '') + ' is still open. Everybody in it sees each change as you make it.'
      : 'Saved on this machine. The others see exactly this.';
    el('dress-save').textContent = room ? 'Back to the room' : 'Done';
    buildTabs();
    buildRows();
    const h = Look.resolve(draft).height;
    lens.y = FOCUS.full[0] * h; lens.tall = FOCUS.full[1];
    Engine.setView(view, frame);
  }

  function exit() {
    if (!open_) return;
    keep();
    open_ = false;
  }

  /* The way in from any menu. The fade stays down until the studio
     has drawn its first frame, figure and all, rather than lifting on
     a timer over whatever picture the warm-up is still holding. */
  function open(from) {
    Screens.cover(async () => {
      Screens.show('dressing', { from });
      await Engine.drawn();
    }, null, 320);
  }

  function init() {
    el('dress-save').onclick = () => Screens.show(back);
    el('dress-back').onclick = () => {
      draft = before.look;
      el('dress-name').value = before.name;
      Screens.show(back);
    };
    el('dress-random').onclick = () => change(Look.random());
    el('dress-undo').onclick = () => { if (past.length) wearIt(past.pop()); };
    const name = el('dress-name');
    name.addEventListener('input', () => { paintName(); tell(); });
    name.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); name.blur(); } });
    document.querySelectorAll('#dress-poses [data-pose]').forEach(b => { b.onclick = () => setPose(b.dataset.pose); });
    Engine.onResize(() => { if (open_) measure(); });

    const room = document.querySelector('[data-screen="dressing"]');
    room.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    Screens.register('dressing', { enter, exit });
  }

  function dispose() {
    if (fig) { Figure.dispose(fig); fig = null; }
    if (scene) Engine.disposeObject(scene);
    scene = null; camera = null; view = null; turntable = null; glowMap = null; flames = [];
  }

  // `_studio` is for looking at the room without the page round it
  return { init, open, dispose, _studio(look) { draft = Look.normalise(look); if (!view) build(); dressFigure(); return { view, get fig() { return fig; } }; } };
})();

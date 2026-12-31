/* ------------------------------------------------------------------
   cameo.js — your host, in the frame beside the lobby's status line.

   Not a picture of her: the figure herself, from the lapels up, drawn
   with the game's own renderer through a corner of its canvas (see
   `Engine.snap`) and copied into the frame. She watches the pointer, and
   she does not like being tapped. `cross(level)` is how much she has had
   to put up with, 0 to 6; left alone she comes down a step at a time.

   The drawn portrait in index.html stays underneath, and is what you see
   until she is ready, or where there is no renderer at all.
------------------------------------------------------------------ */
const Cameo = (() => {

  const W = 152, H = 152;          // twice the size it is on the page: a round frame
  const TOP = 6;
  // what is on her face after each tap
  const FACE = ['calm', 'smug', 'peeved', 'cross', 'livid', 'livid', 'furious'];
  const COOL = 0.55;               // seconds for each step back down
  const ASLEEP = 4;                // seconds out of sight before she is put away

  let host = null, out = null, set = null, off = null, failed = false;
  let level = 0, cooling = false, coolIn = 0, delight = 0, jolt = 0;
  let heat = 0, since = 0, unseen = 0, t = 0;
  const mouse = { x: 0, y: 0, at: -99 };

  const calmly = () => { try { return !!GameState.settings.reducedMotion; } catch (e) { return false; } };

  /* ---------------- her, her light and the wall behind ---------------- */
  function build() {
    const scene = new THREE.Scene();
    const wall = new THREE.Color('#47222b'), hot = new THREE.Color('#8c1420');
    scene.background = wall.clone();
    // the same lights, in number and kind, as the other portraits: one set of shaders
    const key = new THREE.DirectionalLight('#fff2dc', 2.2); key.position.set(2.2, 3.4, 3.2);
    const fill = new THREE.DirectionalLight('#a9c8ea', 0.8); fill.position.set(-3, 1.8, 1.8);
    const rim = new THREE.DirectionalLight('#ffcf86', 1.9); rim.position.set(-1.5, 2.6, -3.2);
    scene.add(key, fill, rim, new THREE.HemisphereLight('#6d8bab', '#241c18', 1));
    const fig = Figure.build({ palette: 'claudia', height: 1.74, hair: 'long' });
    scene.add(fig);
    const skin = fig.userData.mats && fig.userData.mats.skin;
    // steam, for later: a few puffs out of each ear
    const puffs = [];
    const ball = new THREE.SphereGeometry(1, 12, 9);
    for (let i = 0; i < 10; i++) {
      const p = new THREE.Mesh(ball, new THREE.MeshBasicMaterial({ color: '#f4ece4', transparent: true, opacity: 0, depthWrite: false }));
      p.visible = false; p.userData.k = i / 10; p.userData.side = i % 2 ? 1 : -1;
      scene.add(p); puffs.push(p);
    }
    return { scene, camera: new THREE.PerspectiveCamera(24, W / H, 0.1, 30), fig, skin, puffs, wall, hot,
             skinWas: skin ? skin.color.clone() : null, red: new THREE.Color('#ff3d28'), look: new THREE.Vector3(), head: new THREE.Vector3() };
  }

  /* One step of her. Everything here follows `level`, so a tap only has
     to change a number. */
  function step(s, dt) {
    t += dt;
    if (cooling && level > 0 && (coolIn -= dt) <= 0) { level--; coolIn = COOL; if (!level) cooling = false; }
    delight = Math.max(0, delight - dt);
    jolt = Math.max(0, jolt - dt * 3.2);
    const angry = delight > 0 ? 0 : level / TOP;
    heat += (Math.pow(angry, 1.6) - heat) * (1 - Math.exp(-5 * dt));

    const { fig, camera } = s;
    Figure.setMood(fig, delight > 0 ? 'happy' : FACE[Math.min(TOP, level)]);
    // she leans in at you the crosser she gets, and trembles at the very end
    const h = 1.56, tall = 0.59 - 0.06 * heat;
    const dist = tall / 2 / Math.tan(camera.fov * Math.PI / 360);
    camera.position.set(0.3 * (1 - heat * 0.7), h + 0.07 - 0.05 * heat, dist);
    camera.lookAt(0, h - 0.012, 0);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const still = calmly();
    fig.position.x = !still && level >= 5 && delight <= 0 ? Math.sin(t * 61) * 0.0035 * (level - 4) : 0;
    fig.rotation.z = still ? 0 : Math.sin(jolt * 9) * 0.05 * jolt;

    // idly she follows the pointer; once she is cross she looks at you and nobody else
    const near = t - mouse.at < 4 && level < 2;
    s.look.copy(camera.position);
    if (near) { s.look.x += mouse.x * 1.6; s.look.y -= mouse.y * 0.7; }
    else if (level < 2) s.look.x += Math.sin(t * 0.37) * 0.7;
    Figure.lookAt(fig, s.look, { pitch: true });
    Figure.update(fig, dt, t);

    s.scene.background.copy(s.wall).lerp(s.hot, heat);
    if (s.skin) s.skin.color.copy(s.skinWas).lerp(s.red, heat * 0.62);

    const steaming = level >= 5 && delight <= 0;
    Figure.headAt(fig, s.head);
    for (const p of s.puffs) {
      const u = p.userData;
      u.k += dt * 1.25;
      if (u.k >= 1) { u.k %= 1; p.visible = steaming; }
      if (!p.visible) continue;
      const k = u.k;
      p.position.set(s.head.x + u.side * (0.15 + 0.12 * k), s.head.y + 0.085 + 0.17 * k * k, s.head.z);
      p.scale.setScalar(0.012 + 0.036 * k);
      p.material.opacity = 0.85 * (1 - k) * Math.min(1, k * 8);
    }
  }

  /* ---------------- on the page ---------------- */

  function putAway() {
    if (off) { off(); off = null; }
    if (set) {
      Figure.dispose(set.fig);
      set.puffs.forEach(p => p.material.dispose());
      set.puffs[0].geometry.dispose();
      set = null;
    }
    level = 0; heat = 0; cooling = false; delight = 0;
  }

  function tick(dt) {
    try {
      if (!host || !host.isConnected || !host.getClientRects().length) {
        if ((unseen += dt) > ASLEEP) putAway();
        return;
      }
      unseen = 0;
      if (!set) {
        const s = set = build();
        const r = Engine.renderer;
        s.ready = !r.compileAsync;
        if (!s.ready) r.compileAsync(s.scene, s.camera).then(() => { s.ready = true; }, () => { s.ready = true; });
        return;
      }
      since += dt;
      // thirty pictures a second when something is going on, half that when she is only breathing
      if (!set.ready || since < (level || delight || jolt || t - mouse.at < 1 ? 1 / 31 : 1 / 16)) return;
      const d = Math.min(0.1, since);
      since = 0;
      step(set, d);
      if (Engine.canSnap && Engine.snap(set.scene, set.camera, out)) host.classList.add('live');
    } catch (e) {
      // the drawn one is still there
      console.warn('cameo', e);
      failed = true;
      if (host) host.classList.remove('live');
      putAway();
    }
  }

  // asked for every time the lobby is painted
  function mount(el) {
    if (!el || failed || typeof Engine === 'undefined' || !Engine.renderer || typeof Figure === 'undefined') return;
    if (host !== el) {
      host = el;
      out = el.querySelector('canvas');
      if (!out) { out = document.createElement('canvas'); el.appendChild(out); }
      out.width = W; out.height = H;
      window.addEventListener('pointermove', (e) => {
        if (!off || !host) return;
        const r = host.getBoundingClientRect();
        mouse.x = U.clamp((e.clientX - r.left - r.width / 2) / 320, -1, 1);
        mouse.y = U.clamp((e.clientY - r.top - r.height / 2) / 320, -1, 1);
        mouse.at = t;
      }, { passive: true });
    }
    if (!off) { unseen = 0; off = Engine.addUpdater(tick); }
  }

  /* Tapped, for the `n`th time. */
  function cross(n) {
    level = Math.max(0, Math.min(TOP, n | 0));
    cooling = false; delight = 0; jolt = 1;
    if (!set) return;
    const act = { 1: 'flinch', 3: 'shake', 5: 'shake' }[level];
    if (act) Figure.act(set.fig, act);
  }
  // left alone: she gets over it, but not all at once
  function calm() { if (level > 0) { cooling = true; coolIn = COOL; } }
  // the seventh tap: whatever that was, it has pleased her
  function pleased() {
    level = 0; cooling = false; delight = 3; jolt = 1;
    if (set) Figure.act(set.fig, 'laugh');
  }

  return { mount, cross, calm, pleased, build, step, W, H, TOP, FACE, get level() { return level; } };
})();

/* ------------------------------------------------------------------
   portrait.js — a photograph of somebody.

   The real figure, in the clothes they chose, taken with the game's own
   renderer and put on an ordinary 2D canvas: the tiles in the dressing
   room, and the faces round the lobby table. A picture of the figure
   itself can never disagree with the person who turns up.

     Portrait.into(canvas, look, 'head' | 'bust' | 'coat' | 'body')

   One is taken at a time, between frames, and kept: asking twice for the
   same look is a copy. Until it is ready (or where there is no renderer
   at all) the canvas holds a plain silhouette in the right colours.

   The camera is a corner of the game's own canvas, read back in the same
   task and drawn over by the frame that follows, so it needs no second
   WebGL context and no render target with a colour space of its own.
------------------------------------------------------------------ */
const Portrait = (() => {

  const KEEP = 160;
  const SIZE = { head: [184, 184], bust: [184, 184], coat: [184, 184], body: [168, 224] };
  const BACK = '#1b2433';

  const cache = new Map();         // key -> canvas, oldest first
  const jobs = new Map();          // key -> { look, kind, wants: Set<canvas>, stage }
  let studio = null, last = null, off = null, failed = 0;

  const keyOf = (look, kind) => kind + ':' + Look.ROWS.map(r => look[r.key]).join('.');

  /* ---------------- the studio ----------------
     The same lights, in number and kind, as the dressing room, so both
     rooms share one set of shaders. */
  function build() {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(BACK);
    const key = new THREE.DirectionalLight('#fff2dc', 2.1); key.position.set(2.2, 3.4, 3.2);
    const fill = new THREE.DirectionalLight('#a9c8ea', 0.75); fill.position.set(-3, 1.8, 1.8);
    const rim = new THREE.DirectionalLight('#ffcf86', 1.7); rim.position.set(-1.5, 2.6, -3.2);
    scene.add(key, fill, rim, new THREE.HemisphereLight('#6d8bab', '#241c18', 0.95));
    return { scene, camera: new THREE.PerspectiveCamera(24, 1, 0.1, 30) };
  }

  // the figure for a look, standing easy, and the lens where that picture is taken from
  function compose(look, kind) {
    if (!studio) studio = build();
    const { scene, camera } = studio;
    const fig = Figure.build({ look, long: false });
    scene.add(fig);
    const tall = Look.resolve(look).height;
    const [w, h] = SIZE[kind] || SIZE.head;
    // [aim height as a share of theirs, metres from top to bottom of the picture, side step]
    const shot = { head: [0.935, 0.6, 0.34], bust: [0.85, 0.82, 0.3], coat: [0.7, 1.02, 0.32], body: [0.505, 1.98, 0.22] }[kind];
    camera.aspect = w / h;
    const dist = shot[1] / 2 / Math.tan(camera.fov * Math.PI / 360);
    const y = tall * shot[0];
    camera.position.set(Math.sin(shot[2]) * dist, y + dist * 0.05, Math.cos(shot[2]) * dist);
    camera.lookAt(0, y, 0);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    Figure.setMood(fig, 'happy');
    Figure.lookAt(fig, camera.position, { pitch: true });
    for (let i = 0; i < 24; i++) Figure.update(fig, 1 / 24, 1 + i / 24);
    fig.updateMatrixWorld(true);
    return { scene, camera, fig, w, h };
  }

  /* The one before stays until the next has been drawn: its materials
     hold the shaders, and thrown away with it they would be compiled
     again for every single picture. */
  function swap(fig) {
    if (last) { if (last.parent) last.parent.remove(last); Figure.dispose(last); }
    last = fig;
    if (fig && fig.parent) fig.parent.remove(fig);
  }

  function take(key, job) {
    const p = job.shot;
    const c = document.createElement('canvas');
    c.width = p.w; c.height = p.h;
    p.scene.add(p.fig);
    const ok = Engine.snap(p.scene, p.camera, c);
    swap(p.fig);
    if (!ok) return false;
    cache.set(key, c);
    while (cache.size > KEEP) cache.delete(cache.keys().next().value);
    job.wants.forEach(el => copy(c, el));
    return true;
  }

  function copy(from, to) {
    const g = to.getContext && to.getContext('2d');
    if (!g) return;
    if (to.width !== from.width) to.width = from.width;
    if (to.height !== from.height) to.height = from.height;
    g.drawImage(from, 0, 0);
    if (to.dataset) to.dataset.ready = '1';
  }

  function silhouette(el, look, kind) {
    const g = el.getContext && el.getContext('2d');
    if (!g) return;
    const [w, h] = SIZE[kind] || SIZE.head, r = Look.resolve(look);
    el.width = w; el.height = h;
    g.fillStyle = BACK; g.fillRect(0, 0, w, h);
    const s = kind === 'head' ? 1 : kind === 'body' ? 0.3 : 0.62, cx = w / 2, cy = kind === 'body' ? h * 0.18 : h * 0.44 * (0.5 + s / 2);
    g.globalAlpha = 0.55;
    g.fillStyle = r.coat; g.beginPath(); g.ellipse(cx, cy + 105 * s, 74 * s, 58 * s, 0, 0, 7); g.fill();
    if (kind === 'body') g.fillRect(cx - 20, cy + 28, 40, h * 0.62);
    g.fillStyle = r.hairColour; g.beginPath(); g.ellipse(cx, cy - 6 * s, 43 * s, 50 * s, 0, 0, 7); g.fill();
    g.fillStyle = r.skin; g.beginPath(); g.ellipse(cx, cy + 6 * s, 35 * s, 43 * s, 0, 0, 7); g.fill();
    g.globalAlpha = 1;
  }

  /* One step a frame: build somebody, wait for their shaders without
     holding the page up, then take the picture. */
  function tick() {
    if (!jobs.size) { if (off) { off(); off = null; } return; }
    const [key, job] = jobs.entries().next().value;
    // nobody is looking at this one any more
    job.wants.forEach(el => { if (el.isConnected === false) job.wants.delete(el); });
    if (!job.wants.size) { jobs.delete(key); if (job.shot) swap(job.shot.fig); return; }
    try {
      if (!job.shot) {
        job.shot = compose(job.look, job.kind);
        const r = Engine.renderer;
        job.ready = !r || !r.compileAsync;
        if (!job.ready) r.compileAsync(job.shot.scene, job.shot.camera).then(() => { job.ready = true; }, () => { job.ready = true; });
        job.shot.fig.parent.remove(job.shot.fig);
        return;
      }
      if (!job.ready || !Engine.canSnap) return;
      jobs.delete(key);
      take(key, job);
    } catch (e) {
      // no pictures is no loss: the silhouettes stay
      console.warn('portrait', e);
      jobs.delete(key);
      if (++failed > 3) jobs.clear();
    }
  }

  function into(el, raw, kind = 'head') {
    if (!el) return;
    const look = Look.normalise(raw), key = keyOf(look, kind);
    jobs.forEach(j => j.wants.delete(el));     // whoever it was waiting for before
    const have = cache.get(key);
    if (have) { cache.delete(key); cache.set(key, have); copy(have, el); return; }
    if (!(el.dataset && el.dataset.ready)) silhouette(el, look, kind);
    if (failed > 3 || typeof Engine === 'undefined' || !Engine.renderer || typeof Figure === 'undefined') return;
    const job = jobs.get(key) || { look, kind, wants: new Set() };
    job.wants.add(el);
    jobs.set(key, job);
    if (!off) off = Engine.addUpdater(tick);
  }

  return { into, compose, SIZE, get waiting() { return jobs.size; } };
})();

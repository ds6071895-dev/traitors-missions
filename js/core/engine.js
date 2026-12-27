/* ------------------------------------------------------------------
   engine.js — renderer, main loop and the "view" a scene plugs into.

   The engine owns nothing about gameplay. A scene hands it a
   { scene, camera } view and an update function; the engine renders it.
------------------------------------------------------------------ */
const Engine = (() => {

  let renderer, canvas;
  let view = null;                 // { scene, camera }
  let running = false, paused = false;
  let last = 0, elapsed = 0, wallLast = null;
  const updaters = new Set();      // global updaters (run every frame)
  let onFrame = null;              // the active view's update fn
  let resolutionScale = 1, frameSeconds = 0, frameCount = 0;
  let quick = 0, raisedAt = -1e9, holdUntil = 0;   // when the picture may be sharpened again

  const size = { w: 1, h: 1, dpr: 1 };
  const listeners = { resize: new Set() };

  function init(canvasEl) {
    canvas = canvasEl;
    renderer = new THREE.WebGLRenderer({
      canvas, antialias: true, powerPreference: 'high-performance', stencil: false,
    });
    renderer.setClearColor('#c8ebff', 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    // flat, saturated colour beats filmic roll-off for this art style
    renderer.toneMapping = THREE.NoToneMapping;
    resize();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { last = 0; wallLast = null; frameSeconds = frameCount = 0; }
    });
    return renderer;
  }

  function resize() {
    const quality = GameState.settings.quality;
    const ceiling = quality === 'low' ? 1 : quality === 'medium' ? 1.25 : 1.5;
    const pixels = quality === 'low' ? 1000000 : quality === 'medium' ? 1600000 : 2400000;
    const dpr = Math.min(window.devicePixelRatio || 1, ceiling,
      Math.sqrt(pixels / Math.max(1, window.innerWidth * window.innerHeight))) * resolutionScale;
    size.w = window.innerWidth; size.h = window.innerHeight; size.dpr = dpr;
    renderer.setPixelRatio(dpr);
    renderer.setSize(size.w, size.h, false);
    if (view && view.camera) {
      view.camera.aspect = size.w / size.h;
      view.camera.updateProjectionMatrix();
    }
    listeners.resize.forEach(fn => fn(size));
  }

  function adaptResolution(seconds) {
    if (!view || paused || document.hidden || seconds <= 0 || seconds > 2) return;
    frameSeconds += seconds; frameCount++;
    if (frameSeconds < 2) return;
    const average = frameSeconds / frameCount;
    frameSeconds = frameCount = 0;
    // Reduce GPU work after sustained slow frames; keep DOM text full resolution.
    /* Every change makes the browser allocate a new picture, which is a
       hitch of its own. A machine that is quick at .8 and slow at 1 used
       to swap between them every two seconds for ever, so the way back up
       is asked for three times running, and a rise that had to be taken
       back is not tried again for a minute. */
    if (average > 1 / 28 && resolutionScale > .5) {
      quick = 0;
      if (last - raisedAt < 12) holdUntil = last + 60;
      resolutionScale = Math.max(.5, resolutionScale * .8); resize();
    } else if (average < 1 / 50 && resolutionScale < 1) {
      // and give it back once the stall has passed, or one shader
      // compile leaves every mission after it at half resolution
      if (++quick < 3 || last < holdUntil) return;
      quick = 0; raisedAt = last;
      resolutionScale = Math.min(1, resolutionScale * 1.25); resize();
    } else quick = 0;
  }

  function setView(v, frameFn) {
    view = v;
    onFrame = frameFn || null;
    if (view && view.camera) {
      view.camera.aspect = size.w / size.h;
      view.camera.updateProjectionMatrix();
    }
    warm(v);
    // the old shaders are released once this view is warm: see `retire`
    if (!warmUp && retired.size) setTimeout(releaseRetired, 1500);
  }

  function clearView() { view = null; onFrame = null; warmUp = null; }

  /* A new view goes up to the GPU before it is drawn. Its shaders
     compile in parallel off the main thread and its textures upload a
     few at a time, while the last picture stays on screen. Drawn
     straight away, the castle's seventy textures and dozen shaders all
     land in one frame: a stall of seconds that stutters the whole
     machine, not just the tab. The scene itself keeps running, and the
     picture is held for four seconds at most. */
  let warmUp = null;
  function warm(v) {
    warmUp = null;
    if (!v || !v.scene || !v.camera || !renderer || typeof renderer.compileAsync !== 'function') return;
    const w = { view: v, textures: [], ready: false, until: performance.now() + 4000 };
    const seen = new Set();
    const scenes = v.exterior ? [v.exterior, v.scene] : [v.scene];
    for (const scene of scenes) scene.traverse(o => {
      const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of ms) {
        for (const k in m) {
          const t = m[k];
          if (t && t.isTexture && !seen.has(t)) { seen.add(t); w.textures.push(t); }
        }
      }
    });
    try {
      Promise.allSettled(scenes.map(scene => renderer.compileAsync(scene, v.camera)))
        .then(() => { w.ready = true; });
    } catch (e) { w.ready = true; }
    warmUp = w;
  }
  // true while the view is still warming and should not be drawn yet
  function warming() {
    const w = warmUp;
    if (!w || w.view !== view) return false;
    const now = performance.now(), stop = now + 8;
    while (w.textures.length && performance.now() < stop) {
      const t = w.textures.pop();
      if (t.version > 0 && renderer.properties.get(t).__version !== t.version) renderer.initTexture(t);
    }
    if ((w.ready && !w.textures.length) || now > w.until) { warmUp = null; releaseRetired(); return false; }
    return true;
  }

  function addUpdater(fn) { updaters.add(fn); return () => updaters.delete(fn); }
  function onResize(fn) { listeners.resize.add(fn); return () => listeners.resize.delete(fn); }

  function start() {
    if (running) return;
    running = true; last = 0;
    requestAnimationFrame(loop);
  }

  function setPaused(p) { paused = p; if (!p) { last = 0; wallLast = null; } }
  function isPaused() { return paused; }

  function loop(now) {
    if (!running) return;
    requestAnimationFrame(loop);
    now *= 0.001;
    if (!last) last = now;
    // clamp so an alt-tab or a stall never teleports the physics
    const wallDt = wallLast === null ? 0 : Math.max(0, now - wallLast);
    wallLast = now;
    adaptResolution(wallDt);
    const dt = Math.min(now - last, .2);
    last = now;
    // Catch up through bounded physics steps. One 10fps frame must cover the
    // same distance as six 60fps frames, while an alt-tab still stays bounded.
    const steps = Math.max(1, Math.ceil(dt / .05));
    const d = paused ? 0 : dt / steps;
    for (let i = 0; i < steps; i++) {
      elapsed += d;
      updaters.forEach(fn => fn(d, elapsed));
      if (onFrame) onFrame(d, elapsed, paused ? 0 : wallDt / steps);
    }
    if (view && !warming()) {
      renderView(view);
      if (drawnWaiters.length) drawnWaiters.splice(0).forEach(fn => fn());
    }
  }

  // Keep outdoor and indoor lights separate, but use the same camera
  // and depth buffer. Opaque walls cover the estate and glass blends
  // over it. Ordinary scenes still draw in one pass.
  function renderView(v) {
    if (v.exterior) {
      // The camera belongs to the room scene, which updates second.
      v.camera.updateWorldMatrix(true, false);
      renderer.render(v.exterior, v.camera);
      const clear = renderer.autoClear;
      renderer.autoClear = false;
      try { renderer.render(v.scene, v.camera); }
      finally { renderer.autoClear = clear; }
    } else renderer.render(v.scene, v.camera);
    if (v.after) v.after(renderer);
  }

  /* A small picture for the page: drawn into a corner of the game's own
     canvas and copied out in the same task. The frame that follows draws
     over it, so it may only be asked for from an updater, and never while
     a new view is warming up and the old picture is being held. */
  function snap(scene, camera, to) {
    if (!renderer || !view || warmUp) return false;
    const w = to.width, h = to.height, dpr = renderer.getPixelRatio();
    if (w > canvas.width || h > canvas.height) return false;
    renderer.setViewport(0, 0, w / dpr, h / dpr);
    renderer.setScissor(0, 0, w / dpr, h / dpr);
    renderer.setScissorTest(true);
    try {
      renderer.render(scene, camera);
      to.getContext('2d').drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, w, h);
    } finally {
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, size.w, size.h);
      renderer.setScissor(0, 0, size.w, size.h);
    }
    return true;
  }

  /* Resolves once the current view has really been drawn, warm-up and
     all, so a cover can stay up over the old picture until there is a
     new one to show. Capped, so a lost context never strands a fade. */
  const drawnWaiters = [];
  function drawn() {
    return new Promise(resolve => {
      const t = setTimeout(resolve, 5000);
      drawnWaiters.push(() => { clearTimeout(t); resolve(); });
    });
  }

  // dispose an entire subtree's GPU resources
  function disposeObject(root) {
    if (!root) return;
    root.traverse(o => {
      // a castle kit's geometry is shared by every castle scene: see castle-interior.js
      if (o.geometry && !(o.geometry.userData && o.geometry.userData.keep)) o.geometry.dispose();
      const m = o.material;
      if (!m) return;
      const mats = Array.isArray(m) ? m : [m];
      for (const mm of mats) {
        for (const k in mm) {
          const v = mm[k];
          if (v && v.isTexture && !(v.userData && v.userData.estateShared)) v.dispose();
        }
        retire(mm);
      }
    });
    if (root.parent) root.parent.remove(root);
  }

  /* A material's shader is freed with the last material that uses it.
     Disposed with the old scene, before the new one is built, every
     castle shader was thrown away and compiled again from nothing at
     each change of scene — a second of hitching on a laptop. So a
     disposed material is held until the next view has warmed up (its
     own materials have taken over the same programs by then) and only
     then let go; five seconds at most, if no view follows. */
  const retired = new Set();
  let retireT = null;
  function retire(m) {
    retired.add(m);
    if (!retireT && typeof setTimeout !== 'undefined') retireT = setTimeout(releaseRetired, 5000);
  }
  function releaseRetired() {
    if (retireT) { clearTimeout(retireT); retireT = null; }
    retired.forEach(m => { try { m.dispose(); } catch (e) {} });
    retired.clear();
  }

  return {
    init, start, setView, clearView, renderView, addUpdater, onResize, resize,
    setPaused, isPaused, disposeObject, retire, drawn, snap,
    get canSnap() { return !!renderer && !!view && !warmUp; },
    get renderer() { return renderer; },
    get hasView() { return !!view; },
    get size() { return size; },
    get time() { return elapsed; },
  };
})();

/* ------------------------------------------------------------------
   claudia-gag.js — what happens if you go for the host.

   Nobody is told this exists. There is a cameo of Claudia in the lobby,
   and a host who will not stop tapping it turns on `state.mischief`
   (see lobby.js). From then on, once a game each:

     the fire    one pouch says THROW CLAUDIA IN, and she has to go. She
                 jumps, she is ashes, the room is told what she really
                 was, everybody is very sad and the game cannot continue.
                 Then she comes back out of a rainbow, furious, and the
                 vote is held again.
     the table   every person at it writes Claudia. She reads her own
                 name off every slate, gives her last words, storms out,
                 and is replaced by a butler until she storms back in.
     breakfast   the poison went into her tea. Everybody comes down, and
                 it is her chair that is empty. For a bit.

   The rules (session.js) only ever make a round start again or a poison
   go to waste. Everything in here is staging, and every screen plays the
   same thing from the same public seed.
------------------------------------------------------------------ */
const ClaudiaGag = (() => {

  const PIBBLE = 'Mr Pibble';

  // everything he has to say, but for her card
  const SAYS = {
    fire: {
      hello: 'Um. Hello. I am Pibble. I do the towels.',
      card: 'There is a card. It says\u2026 Claudia was.',
      host: 'She was a good host. She was so rude to me.',
      without: 'Without her, the game cannot continue.',
      pause: 'Nobody else knows how to pause before a name.',
      alight: 'Madam. You are still slightly on fire.',
    },
    table: {
      evening: 'Good evening. I am, um. Claudia.',
      here: 'It says here: pause for effect.',
      effect: 'Effect.',
      look: 'It says: look at them as if you know something.',
      not: 'I do not.',
      towel: 'Would anybody like a towel?',
    },
    down: {
      morning: 'Good morning. I am Pibble. I do the towels.',
      late: 'Claudia is, um. Late. She is never late.',
    },
    breakfast: {
      all: 'Everybody is here! Then nobody is\u2026',
      where: 'Oh no. Where is Claudia?',
      glare: 'She has been poisoned. I shall have to learn to glare.',
      roll: 'Um. The game cannot continue. Take a roll.',
    },
  };
  // read ahead, so that he is ready to be nervous the moment he is looked at
  const rehearse = (lines) => { if (Voice.prefetch) lines.forEach(t => Voice.prefetch(t, 'pibble')); };

  // what she turned out to have been: [on the card, under it, how the butler reads it]
  const WAS = [
    ['THREE BADGERS IN A COAT', 'They had worked very hard.', 'Three badgers. In a coat.'],
    ['TWO MEN CALLED IAN', 'One of them did the voice.', 'Two men. Both called Ian.'],
    ['WELL DONE', 'Slightly crispy at the edges.', 'Well done. Oh. That is how she is cooked.'],
    ['MOSTLY HAIRSPRAY', 'This explains the noise.', 'Mostly hairspray.'],
    ['A LAMP', 'She was always very well lit.', 'A lamp. I have been dusting her for years.'],
    ['A SMALL DRAGON', 'Fireproof, apparently not.', 'A small dragon. Not a fireproof one.'],
    ['A SCENTED CANDLE', 'Notes of tweed and menace.', 'A scented candle.'],
    ['OVERDUE AT THE LIBRARY', 'Nobody knows what this means.', 'Overdue. At the library. This is the wrong card.'],
  ];
  const wasFor = (seed) => WAS[(Math.floor(Number(seed)) || 0) % WAS.length];

  const NM = (p) => (!p ? 'SOMEBODY' : p.local ? 'YOU' : p.name.toUpperCase());
  const whose = (p, thing) => (!p ? 'A ' + thing : p.local ? 'Your ' + thing : p.name + '\u2019s ' + thing);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const sound = (name, o) => { if (typeof AudioBus !== 'undefined') AudioBus.play(name, o); };
  const reduced = () => { try { return !!GameState.data.settings.reducedMotion; } catch (e) { return false; } };

  /* ---------------- things that move ----------------
     A scene with a gag on it has a rig, stepped after its stage each
     frame: tweens and walks run here, on the engine's clock. */
  function rig(scene) {
    if (scene._gag) return scene._gag;
    const jobs = new Set();
    const g = {
      t: 0, props: [], butler: null, flame: null, rainbow: 0, stage: scene.stage,
      step(dt) {
        g.t += dt;
        for (const j of [...jobs]) if (j(dt) === false) jobs.delete(j);
        headroom(g, dt);
        if (g.butler) {
          Figure.update(g.butler, dt, g.t);
          Figure.lookAt(g.butler, g.butlerLook || g.stage.camera.position);
        }
        if (g.flame) {
          g.flame.children.forEach((c, i) => {
            const w = Math.sin(g.t * (9 + i * 3) + i * 2);
            c.scale.set(1 + w * 0.12, 1 + w * 0.22, 1 + w * 0.12);
            c.rotation.z = w * 0.14;
          });
        }
        const fire = g.stage.fire;
        if (g.rainbow > 0 && fire) {
          fire.userData.light.color.setHSL((g.t * 0.35) % 1, 0.95, 0.56);
          g.rainbow -= dt;
          if (g.rainbow <= 0) fire.userData.light.color.copy(fire.userData.base.colour);
        }
        if (g.ash && g.ash.visible) {
          const blink = (g.t % 2.7) < 0.12 ? 0.08 : 1;
          g.ash.userData.eyes.forEach((e) => { e.scale.y = blink * g.ash.userData.wide; });
          const s = g.ash.userData.shake;
          g.ash.position.x = s ? Math.sin(g.t * 47) * 0.03 * s : 0;
          g.ash.rotation.z = s ? Math.sin(g.t * 39) * 0.07 * s : 0;
        }
      },
      // `fn(k)` with k from 0 to 1 over `secs`; settles when it is done or the scene is gone
      tween(secs, fn) {
        return new Promise((resolve) => {
          let t = 0;
          const job = (dt) => {
            t += dt;
            const k = Math.min(1, t / Math.max(0.01, secs));
            fn(k);
            if (k < 1) return true;
            end();
            return false;
          };
          const end = () => { clearTimeout(late); jobs.delete(job); ends.delete(end); resolve(); };
          // a tab nobody is looking at draws no frames, and the room must not wait for it
          const late = setTimeout(() => { if (jobs.has(job)) { fn(1); end(); } }, secs * 1000 + 1200);
          jobs.add(job);
          ends.add(end);
        });
      },
      add(o) { g.stage.scene.add(o); g.props.push(o); return o; },
      dispose() {
        jobs.clear();
        [...ends].forEach(f => f()); ends.clear();
        g.props.forEach((o) => {
          if (o.parent) o.parent.remove(o);
          if (o.userData && o.userData.rig) Figure.dispose(o);
          else o.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); });
        });
        g.props.length = 0;
        g.shift = 0;
        if (g.stage.camera.clearViewOffset) g.stage.camera.clearViewOffset();
        g.butler = null; g.ash = null; g.flame = null;
      },
    };
    const ends = new Set();
    scene._gag = g;
    return g;
  }

  /* ---------------- nobody behind a card ----------------
     The cards in here hang from the top of the picture, and nobody's face
     may be under one. Whoever is in the shot, wherever they have walked
     to and whatever the shape of the screen, the picture is slid down
     (the lens is shifted, not turned, so the framing is the same one)
     until the highest head under the card is clear of it. */
  const MARGIN = 0.02, MOST = 0.3;                 // shares of the height of the picture
  let fresh = false;                               // a card has just gone up

  /* How far down the picture has to go, as a share of its height. `card`
     is { bottom, half }: its lower edge, and half its width as a share of
     the picture's. `heads` are { top, chin }, in the world. */
  function room(camera, heads, card) {
    let need = 0;
    const _p = new THREE.Vector3(), _q = new THREE.Vector3();
    for (const h of heads) {
      _p.copy(h.top).applyMatrix4(camera.matrixWorldInverse);
      if (_p.z > -1.1) continue;                    // behind the lens, or brushing past it
      const tan = Math.tan(camera.fov * Math.PI / 360);
      const x = _p.x / (-_p.z * tan * camera.aspect) / 2, top = 0.5 - _p.y / (-_p.z * tan) / 2;
      _q.copy(h.chin).applyMatrix4(camera.matrixWorldInverse);
      const chin = 0.5 - _q.y / (-_q.z * tan) / 2, wide = (chin - top) * 0.5 / camera.aspect;
      if (Math.abs(x) - wide > card.half || chin < -0.05 || top > 1) continue;
      need = Math.max(need, card.bottom + MARGIN - top);
    }
    return Math.min(MOST, need);
  }

  // everybody who has a face and is facing us
  function headsIn(g) {
    const st = g.stage, eye = st.camera.position, out = [];
    const add = (fig) => {
      if (!fig || !fig.visible || (fig.userData && fig.userData.hidden) || !fig.userData.rig) return;
      const at = Figure.headAt(fig), k = (fig.userData.h || 1.72) / 1.72;
      const y = fig.rotation.y + U.clamp(fig.userData.yawWant || 0, -1.2, 1.2);
      if (Math.sin(y) * (eye.x - at.x) + Math.cos(y) * (eye.z - at.z) < 0) return;     // the back of a head
      const crown = g.flame && fig === st.claudia ? 0.44 : 0.27;       // a hat, or a small fire
      out.push({ top: V(at.x, at.y + crown * k, at.z), chin: V(at.x, at.y - 0.08 * k, at.z) });
    };
    st.figures.forEach(add); add(st.claudia); add(g.butler);
    if (g.ash && g.ash.visible) out.push({ top: V(0, g.ash.position.y + 0.87, g.ash.position.z), chin: V(0, g.ash.position.y + 0.28, g.ash.position.z) });
    return out;
  }

  function cardNow(g) {
    const c = document.getElementById('cine-card');
    if (!c || !c.classList || !c.classList.contains('on') || !c.classList.contains('gag')) return null;
    const box = c.offsetParent || document.documentElement;
    if (!c.offsetHeight || !box.clientHeight) return null;
    return { bottom: (c.offsetTop + c.offsetHeight) / box.clientHeight, half: c.offsetWidth / box.clientWidth / 2 };
  }

  function headroom(g, dt) {
    const cam = g.stage.camera, on = g.stage.cinematic !== false;
    if ((g.look = (g.look || 0) - dt) <= 0 || fresh) { fresh = false; g.look = 0.2; g.card = on ? cardNow(g) : null; }
    let want = 0;
    if (g.card) { cam.updateMatrixWorld(true); want = room(cam, headsIn(g), g.card); }
    if (!g.eye) g.eye = cam.position.clone();
    const cut = cam.position.distanceTo(g.eye) > 0.8;    // a new shot starts where it means to stay
    g.eye.copy(cam.position);
    const at = g.shift || 0;
    g.shift = cut ? want : at + (want - at) * (1 - Math.exp(-5 * dt));
    if (g.shift < 0.0005 && !want) g.shift = 0;
    if (g.shift) cam.setViewOffset(cam.aspect, 1, 0, -g.shift, cam.aspect, 1);
    else if (at) cam.clearViewOffset();
  }

  // a figure along a line of points, on the ground, at a walk (or a scuttle)
  async function walk(g, fig, pts, speed, face) {
    const land = g.stage.land;
    for (const p of pts) {
      const from = fig.position.clone(), d = Math.hypot(p.x - from.x, p.z - from.z);
      if (d < 0.05) continue;
      const want = Math.atan2(p.x - from.x, p.z - from.z);
      await g.tween(d / speed, (k) => {
        const x = from.x + (p.x - from.x) * k, z = from.z + (p.z - from.z) * k;
        fig.position.set(x, land.heightAt(x, z), z);
        fig.rotation.y = U.angLerp(fig.rotation.y, want, 0.2);
        Figure.setLocomotion(fig, speed, 0);
      });
    }
    Figure.setLocomotion(fig, 0, 0);
    if (face) {
      const want = Math.atan2(face.x - fig.position.x, face.z - fig.position.z), was = fig.rotation.y;
      await g.tween(0.4, (k) => { fig.rotation.y = U.angLerp(was, want, k); });
    }
  }

  /* ---------------- the butler ----------------
     Nobody has ever asked him to speak before, and he sounds like it
     (pibble.js). Where nothing can be heard at all he is a mumble. */
  function hire(g, at) {
    if (g.butler) return g.butler;
    const L = Look.LISTS;
    const find = (list, re, or) => { const i = list.findIndex(x => re.test(x.name || '')); return i >= 0 ? i : or; };
    const look = Look.normalise({ build: find(L.BUILD, /^tall/i, 0), skin: 0, face: find(L.FACE, /long/i, 1),
      hair: find(L.HAIR, /shaved/i, 0), hairColour: L.HAIR_COLOUR.length - 1,
      coat: find(L.COAT, /^ink/i, 0), accent: 0, hat: 0, scarf: 0 });
    const b = Figure.build({ look });
    if (typeof EstateMaterials !== 'undefined' && EstateMaterials.fabric) EstateMaterials.fabric(b);
    b.position.set(at.x, g.stage.land.heightAt(at.x, at.z), at.z);
    Figure.setMood(b, 'nervous');
    g.butler = g.add(b);
    return b;
  }

  function mutter(scene, text) {
    return Scenes.run([{ then: () => {
      const g = scene._gag;
      if (g && g.butler) { Figure.setSpeaking(g.butler, true); Figure.act(g.butler, ['neckRub', 'open', 'shrug', 'self'][text.length % 4]); }
      const heard = !Voice.audible || Voice.audible();
      if (!heard) sound('gag-mumble', { n: Math.min(16, Math.max(3, Math.round(text.length / 5))) });
      if (typeof AIDirector !== 'undefined' && AIDirector.pibbleLine) AIDirector.pibbleLine(text);
      return Voice.say(text, { speaker: PIBBLE, as: 'pibble', silent: !heard, rate: 1.12 }).then(() => {
        if (g && g.butler) Figure.setSpeaking(g.butler, false);
        Voice.clear();
      });
    }, hold: 0.15 }], scene);
  }

  const card = (kicker, title, sub, tone, cls) => {
    fresh = true;
    Scenes.Cine.card({ kicker, title, sub: sub || '', tone: tone || 'slate', cls: 'gag ' + (cls || '') });
  };

  // the band, from wherever it was: cut dead, then the next silly thing
  const cut = (m) => { sound('gag-scratch'); if (m && m.silence) m.silence(true, 0.05); };
  const play = (m, name, o) => { if (!m) return; if (m.silence) m.silence(false); m.section(name, Object.assign({ at: 'now' }, o)); };

  const others = (scene) => Session.alive().filter(p => !p.local && scene.stage.figureOf(p.id)).map(p => p.id);
  function moods(scene, mood) { for (const id of others(scene)) scene.stage.setMood(id, mood); }
  function everybody(scene, acts) {
    others(scene).forEach((id, i) => {
      const go = () => { if (scene._alive && scene.stage) scene.stage.act(id, acts[i % acts.length], { speed: 0.85 + (i % 4) * 0.08 }); };
      setTimeout(go, 90 + (i * 137) % 700);
    });
  }

  /* ---------------- the ashes ----------------
     A small grey heap with her hair on it. The eyes are the joke. */
  function ashes(g) {
    const heap = new THREE.Group();
    const grey = new THREE.MeshStandardMaterial({ color: '#77726c', roughness: 1 });
    const pile = new THREE.LatheGeometry([[0, 0.42], [0.1, 0.4], [0.18, 0.34], [0.215, 0.25], [0.3, 0.17], [0.42, 0.1], [0.55, 0.04], [0.62, 0]]
      .map(p => new THREE.Vector2(p[0], p[1])).reverse(), 26);
    const at = pile.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i), z = at.getZ(i), a = Math.atan2(z, x);
      const k = 1 + 0.07 * Math.sin(a * 3 + 1) + 0.045 * Math.sin(a * 7 + at.getY(i) * 9);
      at.setX(i, x * k); at.setZ(i, z * k);
    }
    pile.computeVertexNormals();
    grey.side = THREE.DoubleSide;
    heap.add(new THREE.Mesh(pile, grey));
    // lumps, and a few bits that were a coat
    const lump = new THREE.IcosahedronGeometry(1, 0), burnt = new THREE.MeshStandardMaterial({ color: '#2e2a29', roughness: 1, flatShading: true });
    const pale = new THREE.MeshStandardMaterial({ color: '#97918a', roughness: 1, flatShading: true });
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4, q = 0.3 + 0.27 * ((i * 7) % 11) / 10, k = 0.022 + 0.024 * ((i * 5) % 7) / 6;
      if (Math.sin(a) > 0.75 && q < 0.45) continue;        // not over her brooch
      const m = new THREE.Mesh(lump, i % 4 ? pale : burnt);
      m.position.set(Math.cos(a) * q, 0.19 * Math.pow(1 - (q - 0.3) / 0.33, 1.3) + 0.01, Math.sin(a) * q);
      m.rotation.set(a, a * 2, 0); m.scale.set(k * 1.5, k, k * 1.2); heap.add(m);
    }
    // her hair, which has survived, and still has the fringe
    const dark = new THREE.MeshStandardMaterial({ color: '#241a16', roughness: 0.6, side: THREE.DoubleSide });
    const bob = new THREE.Mesh(new THREE.SphereGeometry(0.27, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), dark);
    bob.scale.set(1, 0.9, 0.92); bob.position.y = 0.44; heap.add(bob);
    // the sides and back hang straight; the front is open below the fringe
    const drop = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.31, 0.27, 28, 1, true, Math.PI * 0.26, Math.PI * 1.48), dark);
    drop.scale.z = 0.92; drop.position.y = 0.31; heap.add(drop);
    const fringe = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.278, 0.085, 20, 1, true, -Math.PI * 0.27, Math.PI * 0.54), dark);
    fringe.scale.z = 0.92; fringe.position.y = 0.4; heap.add(fringe);
    const eyes = [];
    for (const s of [-1, 1]) {
      const e = new THREE.Group();
      const white = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 12), new THREE.MeshBasicMaterial({ color: '#fbf6ea' }));
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), new THREE.MeshBasicMaterial({ color: '#15100f' }));
      pupil.position.set(-s * 0.012, 0.004, 0.042);
      e.add(white, pupil);
      e.position.set(s * 0.085, 0.305, 0.215);
      heap.add(e); eyes.push(e);
    }
    const brooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.045), new THREE.MeshStandardMaterial({ color: '#e6b663', metalness: 0.4, roughness: 0.3, emissive: '#5a3a10' }));
    brooch.position.set(0.03, 0.19, 0.31); heap.add(brooch);
    heap.userData.eyes = eyes;
    heap.userData.wide = 1;
    heap.userData.shake = 0;
    heap.scale.setScalar(1.25);
    g.ash = g.add(heap);
    return heap;
  }

  // the small flame nobody mentions
  function flameOn(g) {
    const head = g.stage.claudia.userData.rig && g.stage.claudia.userData.rig.head;
    if (!head || g.flame) return;
    const f = new THREE.Group();
    // a teardrop with a bent tip, three of them, one inside the other
    [['#ff6a1c', 0.085, 0.3, 0.75], ['#ffab3d', 0.06, 0.21, 0.85], ['#fff0b0', 0.034, 0.12, 0.95]].forEach(([c, r, h, a]) => {
      const pts = [[0, 0], [0.62, 0.05], [0.95, 0.17], [1, 0.27], [0.8, 0.45], [0.47, 0.64], [0.2, 0.83], [0, 1]].map(p => new THREE.Vector2(p[0] * r, p[1] * h));
      const geo = new THREE.LatheGeometry(pts, 14), at = geo.attributes.position;
      for (let i = 0; i < at.count; i++) { const y = at.getY(i) / h; at.setX(i, at.getX(i) + 0.05 * y * y * Math.sin(y * 5)); }
      f.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: a, side: THREE.DoubleSide, depthWrite: false })));
    });
    f.position.set(0.01, 0.145, 0);
    head.add(f);
    g.props.push(f);
    g.flame = f;
  }

  /* Head over heels through the air: `c` is where the middle of her is,
     and she turns about it, not about her shoes. */
  function tumble(fig, x, y, z, turn) {
    const h = 0.87;
    fig.position.set(x, y - h * Math.cos(turn), z - h * Math.sin(turn));
    fig.rotation.x = turn;
  }

  /* ---------------- the fire ---------------- */

  async function fire(scene) {
    const st = scene.stage, m = scene.music, D = Scenes.Drama;
    const f = Session.state.finale, info = f.gag || {}, me = st.claudia, home = st.claudiaPos;
    const g = rig(scene), run = f.again | 0;
    const ok = () => scene._alive && !!scene.stage && Session.state.phase === 'finale';
    const nap = (s) => Scenes.wait(s);
    const by = Session.playerById(info.by);
    const y0 = st.land.heightAt(0, 0);
    rehearse([...Object.values(SAYS.fire), wasFor(info.seed)[2]]);
    if (RoomUI.hideBoard) RoomUI.hideBoard();
    try {
      // a pouch like any other
      if (scene._cue) scene._cue('names', { at: 'beat', glide: 0.6 });
      await D.hush(st, null, 'on:' + info.by, { hold: 0.5, silent: false, cut: true, push: 0.12, speed: 0.5 });
      if (!ok()) return;
      card(whose(by, 'pouch'), '\u00b7 \u00b7 \u00b7', 'The first pouch.', 'slate', 'heat-2');
      await nap(1.7);
      if (!ok()) return;
      cut(m);
      card(whose(by, 'pouch'), 'CLAUDIA', 'Nobody has ever done this before.', 'traitor', 'last heat-3');
      D.hit(st, null, null, { shake: 0.4, haptic: 60 });
      everybody(scene, ['gasp', 'handsFace', 'gasp']);
      await nap(1.8);
      if (!ok()) return;
      D.shot(st, 'claudiaTight', { cut: true });
      sound('gag-crickets');
      await nap(2.0);
      if (!ok()) return;
      await scene._say('gagFireRead', {}, null);
      if (!ok()) return;
      if (by) await scene._say(by.local ? 'gagFireThrewYou' : 'gagFireThrew', { name: by.local ? 'You' : by.name }, null);
      if (!ok()) return;
      play(m, 'gagSneak');
      st.act('claudia', 'handsHips');
      await scene._say('gagFireRules', {}, 'claudia');
      if (!ok()) return;
      await scene._say('gagFireLast', {}, null);
      if (!ok()) return;
      if (Figure.stopAct) Figure.stopAct(me);

      // four steps back, and a run-up nobody asked for
      D.shot(st, 'claudiaSide', { cut: true });
      if (scene._settle) scene._settle = null;
      await walk(g, me, [V(0, 0, home.z - 1.5)], 1.1, V(0, 0, 0));
      if (!ok()) return;
      st.act('claudia', 'cheer', { speed: 1.2 });
      await nap(0.9);
      if (Figure.stopAct) Figure.stopAct(me);
      if (!ok()) return;
      if (m && m.silence) m.silence(true, 0.2);
      sound('gag-drumroll', { secs: 1.0 });
      await walk(g, me, [V(0, 0, -2.35)], 3.2);
      if (!ok()) return;
      // and in
      sound('gag-slide', { secs: 0.95 });
      Figure.setLocomotion(me, 0, 0);
      st.act('claudia', 'cheer', { speed: 1.5 });
      const from = me.position.clone();
      let lit = false;
      await g.tween(0.95, (k) => {
        tumble(me, 0, from.y + 0.87 + (y0 - from.y) * k + Math.sin(k * Math.PI) * 1.75, from.z * (1 - k), k * Math.PI * 2.15);
        if (k > 0.72 && !lit) { lit = true; st.flare(3.6); }
      });
      if (!ok()) return;
      me.visible = false;
      me.rotation.x = 0;
      sound('fire-whoosh', { big: true });
      sound('gag-poof');
      if (scene._burstEmbers) scene._burstEmbers('#ffb347', 1.3);
      D.hit(st, null, null, { shake: 0.8, flash: 'rgba(255,190,90,.75)', haptic: 140 });
      everybody(scene, ['gasp', 'handsFace', 'flinch']);
      await nap(1.5);
      if (!ok()) return;
      st.flare(0.16);
      const heap = ashes(g);
      heap.position.set(0, y0 + 0.5, 0.35);
      D.shot(st, 'fireTight', { cut: true, push: 0.1, speed: 0.4 });
      await nap(2.6);
      if (!ok()) return;

      // somebody has to say it, and there is only the butler
      const b = hire(g, V(-3.4, 0, -6.4));
      D.shot(st, 'claudia', { cut: true });
      sound('gag-steps');
      await walk(g, b, [V(-0.9, 0, -4.2), V(home.x, 0, home.z)], 1.9, V(0, 0, 3));
      if (!ok()) return;
      await mutter(scene, SAYS.fire.hello);
      if (!ok()) return;
      await mutter(scene, SAYS.fire.card);
      if (!ok()) return;
      const was = wasFor(info.seed);
      card('Claudia was\u2026', '\u00b7 \u00b7 \u00b7', '', 'slate', 'heat-3');
      sound('gag-drumroll', { secs: 2.2 });
      D.shot(st, 'fireTight', { cut: true, push: 0.18, speed: 0.4 });
      await nap(2.4);
      if (!ok()) return;
      if (m && m.strike) m.strike('gag-wah', { breath: 0 });
      card('Claudia was\u2026', was[0], was[1], 'wise', 'last');
      D.hit(st, null, null, { shake: 0.3, flash: 'rgba(255,220,120,.4)', haptic: 60 });
      await nap(3.0);
      if (!ok()) return;
      D.shot(st, 'claudiaTight', { cut: true });
      await mutter(scene, was[2]);
      if (!ok()) return;
      Scenes.Cine.card(null);

      // everybody is very sad about this
      play(m, 'gagMourn');
      moods(scene, 'sad');
      everybody(scene, ['headDown', 'handsFace', 'comfort']);
      await D.faces(st, others(scene).slice(0, 4), { each: 1.9, push: 0.14, speed: 0.3, acts: ['handsFace', 'headDown', 'shake', 'handsFace'], alive: ok });
      if (!ok()) return;
      D.shot(st, 'claudia', { cut: true });
      await mutter(scene, SAYS.fire.host);
      if (!ok()) return;
      card('In loving memory', 'CLAUDIA', 'Host. Icon. Slightly flammable.', 'ceremony', 'ceremony');
      D.shot(st, 'fireTight', { cut: true, push: 0.1, speed: 0.3 });
      await nap(3.6);
      if (!ok()) return;
      Scenes.Cine.card(null);
      D.shot(st, 'claudiaTight', { cut: true });
      await mutter(scene, SAYS.fire.without);
      if (!ok()) return;
      await mutter(scene, SAYS.fire.pause);
      if (!ok()) return;
      card('We regret to announce', 'THE GAME CANNOT CONTINUE', 'Please collect your coats. Mind the ashes.', 'traitor', 'last');
      D.shot(st, 'wide', { cut: true });
      everybody(scene, ['headDown', 'handsFace', 'shake']);
      await nap(4.2);
      if (!ok()) return;
      card('The end', 'STARRING CLAUDIA AS CLAUDIA', 'Fire by: the fire. Towels by: Mr Pibble.', 'ceremony', 'ceremony');
      await nap(3.4);
      if (!ok()) return;

      // the end credits are interrupted by the ashes
      cut(m);
      Scenes.Cine.card(null);
      D.shot(st, 'fireTight', { cut: true, push: 0.12, speed: 0.4 });
      heap.userData.wide = 1.35;
      await nap(1.3);
      if (!ok()) return;
      sound('gag-rumble', { secs: 2.6 });
      await g.tween(2.6, (k) => { heap.userData.shake = 0.2 + k * 1.3; heap.userData.wide = 1.35 + k * 0.4; });
      if (!ok()) return;
      everybody(scene, ['gasp', 'glance', 'gasp']);
      heap.visible = false;
      g.rainbow = 9;
      st.flare(3.4);
      sound('fire-whoosh', { big: true });
      sound('gag-kazoo');
      if (scene._burstEmbers) scene._burstEmbers('#7cf5ff', 1.4);
      D.hit(st, null, null, { shake: 0.8, flash: 'rgba(255,120,240,.6)', haptic: 140 });
      D.shot(st, 'claudiaSide', { cut: true });
      // the butler had better not be standing there
      const flee = walk(g, b, [V(home.x - 1.6, 0, home.z - 0.6)], 3.4, V(0, 0, 0));
      flameOn(g);
      me.visible = true;
      st.act('claudia', 'cheer', { speed: 1.2 });
      sound('gag-slide', { secs: 1.1, up: true });
      await g.tween(1.1, (k) => {
        tumble(me, home.x * k, y0 + 0.87 + (home.y - y0) * k + Math.sin(k * Math.PI) * 2.3, home.z * k, -(1 - k) * Math.PI * 2);
        me.rotation.y = 0;
      });
      me.rotation.x = 0;
      me.position.copy(home);
      sound('gag-boing');
      await flee;
      if (!ok()) return;
      play(m, 'gagGalop');
      moods(scene, 'happy');
      everybody(scene, ['cheer', 'clap', 'laugh', 'cheer']);
      card('Claudia is\u2026', 'BACK', 'Do not ask how.', 'wise', 'last');
      await nap(2.6);
      if (!ok()) return;
      if (Figure.stopAct) Figure.stopAct(me);
      Scenes.Cine.card(null);
      everybody(scene, ['laugh', 'clap', 'relief']);
      await scene._say('gagFireBack', {}, 'claudia');
      if (!ok()) return;
      await scene._say('gagFireHell', {}, null);
      if (!ok()) return;
      await mutter(scene, SAYS.fire.alight);
      if (!ok()) return;
      await scene._say('gagFireKnow', {}, 'claudiaTight');
      if (!ok()) return;
      sound('gag-steps');
      walk(g, b, [V(-3.4, 0, -6.4), V(-6, 0, -12)], 3.6).then(() => { if (g.butler === b) b.visible = false; });
      st.act('claudia', 'handsHips');
      await scene._say('gagFireAgain', {}, 'claudia');
      if (!ok()) return;
    } finally {
      if (scene._gag) {
        g.rainbow = Math.min(g.rainbow, 0.01);
        if (scene.stage && scene._alive) {
          me.visible = true; me.rotation.x = 0; me.position.copy(home);
          Figure.setLocomotion(me, 0, 0);
          if (Figure.stopAct) Figure.stopAct(me);
          if (g.ash) g.ash.visible = false;
          moods(scene, 'calm');
          st.flare(1);
        }
      }
      if (scene._alive) { Scenes.Cine.card(null); D.end(scene.stage, m); }
    }
    await over(scene, 'gag-fire-' + run);
  }

  // every screen has seen it, and only then does the round start again
  async function over(scene, key) {
    if (!scene._alive || (Session.state.finale || {}).stage !== 'claudia') return;
    await Scenes.barrier(key);
    if (!scene._alive) return;
    if (Session.isHost) Net.send({ type: 'claudiaBack' });
    await scene._waitFor(() => !Session.state.finale || Session.state.finale.stage !== 'claudia'
      || (Session.state.phase !== 'finale' && Session.state.phase !== 'table'));
  }

  /* ---------------- the round table ---------------- */

  const DOOR = () => V(-0.7, 0, 7.6);
  // out from her place, round the ring behind the chairs, to the door
  const wayOut = (home) => {
    const r = Math.hypot(home.x, home.z) + 0.25;
    return [V(-r * 0.72, 0, -r * 0.7), V(-r, 0, 0), V(-r * 0.72, 0, r * 0.7), DOOR()];
  };

  function doorShot(st) {
    const h = st.claudiaPos;
    st.aim(V(0.35, h.y + 2.45, h.z - 1.9), V(-0.5, h.y + 1.0, 3.6), { fov: 50, speed: 0.5, cut: true });
  }

  async function table(scene) {
    const st = scene.stage, m = scene.music, D = Scenes.Drama;
    const f = Session.state.finale, info = f.gag || {}, me = st.claudia, home = st.claudiaPos;
    const g = rig(scene), run = f.again | 0;
    const ok = () => scene._alive && !!scene.stage && Session.state.phase === 'table';
    const nap = (s) => Scenes.wait(s);
    const middle = V(0, 0, 0);
    const names = (info.names || []).map(id => Session.playerById(id)).filter(Boolean);
    const last = names[names.length - 1];
    rehearse(Object.values(SAYS.table));
    try {
      if (st.claudiaCircle) st.claudiaCircle(false);
      Scenes.Drama.hush(st, null, 'claudia', { hold: 0, silent: false, cut: true });
      if (m) m.section('reveal', { at: 'bar', glide: 1.5 });
      // she reads them out. All of them say the same thing
      for (let i = 0; i < names.length; i++) {
        const p = names[i], end = p === last && i > 0;
        if (i < 4 || end) {
          D.shot(st, 'on:' + p.id, { cut: true, push: 0.14, speed: 0.5 });
          card(whose(p, 'slate'), '\u00b7 \u00b7 \u00b7', (i + 1) + ' of ' + names.length, 'slate', 'heat-1');
          await nap(end ? 1.6 : i ? 0.7 : 1.1);
          if (!ok()) return;
        }
        if (i === 0) cut(m);
        else if (m) m.stinger('slate-turn', { n: i });
        card(whose(p, 'slate'), 'CLAUDIA', (i + 1) + ' of ' + names.length, 'slate', 'heat-' + Math.min(3, i));
        D.hit(st, null, null, { shake: 0.1 + 0.06 * Math.min(6, i), haptic: 30 });
        if (end) {
          await nap(0.9);
          if (!ok()) return;
          await scene._say('gagSlateLast', { name: p.local ? 'You' : p.name }, 'claudiaTight');
        } else if (i < 4) {
          await nap(0.7);
          if (!ok()) return;
          await scene._say(['gagSlateOne', 'gagSlateTwo', 'gagSlateThree', 'gagSlateFour'][i], {}, 'claudiaTight');
          if (i === 0) play(m, 'gagSneak');
        } else {
          D.shot(st, i % 2 ? 'claudiaTight' : 'on:' + p.id, { cut: true });
          await nap(0.62);
        }
        if (!ok()) return;
      }
      if (m && m.strike) m.strike('gag-wah', { breath: 0.7 });
      await nap(0.7);
      if (!ok()) return;
      card('The table has banished', 'CLAUDIA', names.length + ' votes to nil', 'traitor', 'last');
      D.hit(st, null, null, { shake: 0.4, flash: 'rgba(210,16,30,.5)', haptic: 90 });
      everybody(scene, ['gasp', 'smirk', 'handsFace', 'laugh']);
      await nap(2.8);
      if (!ok()) return;
      Scenes.Cine.card(null);
      st.act('claudia', 'handsHips');
      await scene._say('gagTableVerdict', {}, 'claudiaTight');
      if (!ok()) return;
      play(m, 'gagMourn');
      moods(scene, 'sad');
      await scene._say('gagTableWords', {}, 'claudia');
      if (!ok()) return;
      card('Claudia, you are\u2026', '\u00b7 \u00b7 \u00b7', '', 'slate', 'heat-3');
      st.act('claudia', 'handChest');
      await nap(1.6);
      if (!ok()) return;
      await scene._say('gagTableLeave', {}, 'claudiaTight');
      if (!ok()) return;
      card('Claudia was\u2026', 'EXTREMELY UPSET', 'She has taken the good biscuits.', 'wise', 'last');
      doorShot(st);
      st.setGaze(V(-0.4, 1.4, 7.6));
      await walk(g, me, wayOut(home), 2.3);
      if (!ok()) return;
      me.visible = false;
      sound('gag-slam');
      D.hit(st, null, null, { shake: 0.4, haptic: 60 });
      everybody(scene, ['flinch']);
      Scenes.Cine.card(null);
      if (m && m.silence) m.silence(true, 0.6);
      sound('gag-crickets');
      await nap(2.4);
      if (!ok()) return;

      // the show must go on, and he has the cards
      const b = hire(g, DOOR());
      sound('gag-steps');
      await walk(g, b, wayOut(home).reverse().slice(1).concat([V(home.x, 0, home.z)]), 2.4, middle);
      if (!ok()) return;
      st.setGaze(V(home.x, home.y + 1.5, home.z));
      play(m, 'gagSneak');
      D.shot(st, 'claudia', { cut: true });
      await mutter(scene, SAYS.table.evening);
      if (!ok()) return;
      await mutter(scene, SAYS.table.here);
      if (!ok()) return;
      sound('gag-crickets');
      await nap(1.9);
      if (!ok()) return;
      D.shot(st, 'claudiaTight', { cut: true });
      await mutter(scene, SAYS.table.effect);
      if (!ok()) return;
      await mutter(scene, SAYS.table.look);
      if (!ok()) return;
      await D.faces(st, others(scene).slice(0, 2), { each: 1.1, acts: ['shrug', 'glance'], alive: ok });
      if (!ok()) return;
      D.shot(st, 'claudiaTight', { cut: true });
      await mutter(scene, SAYS.table.not);
      if (!ok()) return;
      everybody(scene, ['laugh', 'smirk', 'laugh']);
      await mutter(scene, SAYS.table.towel);
      if (!ok()) return;

      // that is quite enough of that
      cut(m);
      sound('gag-slam');
      st.setGaze(V(-0.4, 1.4, 7.6));
      everybody(scene, ['flinch', 'gasp']);
      doorShot(st);
      me.position.copy(DOOR());
      me.visible = true;
      const flee = walk(g, b, [V(home.x + 1.5, 0, home.z + 0.2)], 3, middle);
      await nap(0.5);
      if (!ok()) return;
      play(m, 'gagGalop');
      await walk(g, me, wayOut(home).reverse().slice(1).concat([V(home.x, 0, home.z)]), 3, middle);
      await flee;
      if (!ok()) return;
      me.position.copy(home);
      st.setGaze(null);
      moods(scene, 'happy');
      st.act('claudia', 'handsHips');
      D.shot(st, 'claudiaTight', { cut: true });
      card('Claudia is\u2026', 'THE HOST', 'Nobody else applied.', 'wise', 'last');
      D.hit(st, null, null, { shake: 0.4, flash: 'rgba(255,220,120,.5)', haptic: 90 });
      everybody(scene, ['clap', 'laugh', 'cheer']);
      await scene._say('gagTableBack', {}, null);
      if (!ok()) return;
      Scenes.Cine.card(null);
      await scene._say('gagTableOut', {}, 'claudia');
      if (!ok()) return;
      sound('gag-steps');
      const r = Math.hypot(home.x, home.z) + 0.25;
      walk(g, b, [V(r * 0.72, 0, -r * 0.7), V(r, 0, 0), V(r * 0.72, 0, r * 0.7), DOOR()], 3.8)
        .then(() => { if (g.butler === b) b.visible = false; });
      await scene._say('gagTableAgain', {}, 'claudia');
    } finally {
      if (scene._alive && scene.stage) {
        me.visible = true; me.position.copy(home);
        me.rotation.y = Math.atan2(-home.x, -home.z);
        Figure.setLocomotion(me, 0, 0);
        if (Figure.stopAct) Figure.stopAct(me);
        st.setGaze(null);
        moods(scene, 'calm');
        Scenes.Cine.card(null);
        D.end(st, m);
      }
    }
    await over(scene, 'gag-table-' + Session.state.day + '-' + run);
  }

  /* ---------------- breakfast ---------------- */

  // her place at the head of the table, with the butler in it
  async function breakfastOpen(scene) {
    const g = rig(scene), home = scene.stage.claudiaPos;
    scene.stage.claudia.visible = false;
    hire(g, home).rotation.y = 0;
    rehearse([...Object.values(SAYS.down), ...Object.values(SAYS.breakfast)]);
    await mutter(scene, SAYS.down.morning);
    if (!scene._alive) return;
    await mutter(scene, SAYS.down.late);
  }

  // her end of the long table, from over the food: between the two rows, so no hat is in the way
  function headOfTable(st, close) {
    const h = st.claudiaPos;
    Scenes.Cine.bars(true);
    st.aim(V(close ? 0.3 : 0.45, h.y + 1.78, h.z + (close ? 2.3 : 3.3)), V(h.x, h.y + (close ? 1.5 : 1.32), h.z), { fov: 40, speed: 0.5, cut: true, push: 0.06 });
  }

  // everybody has come down. Everybody
  async function breakfast(scene) {
    const st = scene.stage, m = scene.music, D = Scenes.Drama, g = rig(scene);
    const me = st.claudia, home = st.claudiaPos, door = scene._door();
    const ok = () => scene._alive && !!scene.stage && Session.state.phase === 'breakfast';
    const nap = (s) => Scenes.wait(s);
    me.visible = false;
    const b = hire(g, home);
    try {
      everybody(scene, ['relief', 'clap', 'relief']);
      await D.hush(st, null, null, { hold: 0, silent: false });
      headOfTable(st, false);
      await nap(0.3);
      if (!ok()) return;
      await mutter(scene, SAYS.breakfast.all);
      if (!ok()) return;
      cut(m);
      await nap(0.9);
      await mutter(scene, SAYS.breakfast.where);
      if (!ok()) return;
      everybody(scene, ['gasp', 'handsFace', 'gasp']);
      if (m && m.strike) m.strike('gag-wah', { breath: 0.4, then: 'gagMourn' });
      card('The empty place is', 'CLAUDIA\u2019S', 'Her tea has gone green. It is waving.', 'traitor', 'last');
      D.hit(st, null, null, { shake: 0.3, flash: 'rgba(150,10,20,.5)' });
      await nap(3.2);
      if (!ok()) return;
      Scenes.Cine.card(null);
      moods(scene, 'sad');
      everybody(scene, ['headDown', 'handsFace', 'comfort']);
      await D.faces(st, others(scene).slice(0, 3), { each: 1.9, push: 0.14, speed: 0.3, acts: ['handsFace', 'headDown', 'shake'], alive: ok });
      if (!ok()) return;
      headOfTable(st, true);
      await mutter(scene, SAYS.breakfast.glare);
      if (!ok()) return;
      await mutter(scene, SAYS.breakfast.roll);
      if (!ok()) return;
      // a silence much longer than anybody is comfortable with
      if (m && m.silence) m.silence(true, 1.2);
      D.shot(st, 'longTable', { cut: true });
      await D.still(3.4);
      if (!ok()) return;
      sound('bf-knock');
      st.setGaze(V(6.2, 1.5, 3.5));
      everybody(scene, ['gasp', 'flinch']);
      await nap(1.4);
      if (!ok()) return;
      if (scene._openDoor) scene._openDoor(4.5);
      D.shot(st, 'door', { cut: true });
      me.position.set(door.x, st.land.heightAt(door.x, door.z), door.z);
      me.rotation.y = -Math.PI / 2;
      me.visible = true;
      const cup = teacup(0.85);
      g.add(cup);
      await nap(0.9);
      play(m, 'gagSneak');
      const flee = walk(g, b, [V(home.x - 1.7, 0, home.z)], 2.4, V(0, 0, 0));
      let carrying = true;
      const hold = () => { if (carrying && scene.stage) { Figure.handAt(me, cup.position); cup.position.y += 0.03; } };
      g.tween(60, hold);
      const end = Math.max(-2.9, home.z);
      await walk(g, me, [V(2.6, 0, 3.4), V(2.6, 0, end), V(home.x, 0, home.z)], 2.1, V(0, 0, 0));
      await flee;
      if (!ok()) return;
      me.position.copy(home);
      st.setGaze(null);
      moods(scene, 'happy');
      headOfTable(st, true);
      await scene._say('gagTeaIn', {}, null);
      if (!ok()) return;
      card('Poisoned last night', 'A PLANT', 'It is survived by two smaller plants.', 'wise', 'last');
      D.hit(st, null, null, { shake: 0.2, flash: 'rgba(120,255,140,.35)' });
      everybody(scene, ['laugh', 'clap', 'laugh', 'relief']);
      await scene._say('gagTeaPlant', {}, null);
      if (!ok()) return;
      play(m, 'gagGalop');
      await nap(1.2);
      Scenes.Cine.card(null);
      headOfTable(st, false);
      await scene._say('gagTeaWaste', {}, null);
      if (!ok()) return;
      await scene._say('gagTeaOut', {}, null);
      if (!ok()) return;
      sound('gag-steps');
      walk(g, b, [V(-2.6, 0, home.z), V(-2.6, 0, 6)], 3.6).then(() => { if (g.butler === b) b.visible = false; });
      carrying = false;
      cup.visible = false;
    } finally {
      if (scene._alive && scene.stage) {
        me.visible = true; me.position.copy(home); me.rotation.y = 0;
        Figure.setLocomotion(me, 0, 0);
        st.setGaze(null);
        moods(scene, 'calm');
        Scenes.Cine.card(null);
        D.end(st, m);
      }
    }
  }

  /* ---------------- her tea ----------------
     On a table of its own in the hall, all day, with a card on it. */
  function teacup(s = 1) {
    const g = new THREE.Group();
    const china = new THREE.MeshStandardMaterial({ color: '#f6f1e6', roughness: 0.3, side: THREE.DoubleSide });
    const pts = (l) => l.map(p => new THREE.Vector2(p[0], p[1]));
    g.add(new THREE.Mesh(new THREE.LatheGeometry(pts([[0, 0], [0.045, 0.004], [0.1, 0.014], [0.115, 0.024]]), 24), china));
    const cup = new THREE.Mesh(new THREE.LatheGeometry(pts([[0, 0.014], [0.03, 0.016], [0.042, 0.03], [0.062, 0.085], [0.066, 0.11]]), 24), china);
    g.add(cup);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.007, 8, 16), china);
    handle.position.set(0.078, 0.07, 0); g.add(handle);
    const tea = new THREE.Mesh(new THREE.CircleGeometry(0.057, 20), new THREE.MeshStandardMaterial({ color: '#7a4a22', roughness: 0.25 }));
    tea.rotation.x = -Math.PI / 2; tea.position.y = 0.092; g.add(tea);
    g.scale.setScalar(s);
    return g;
  }

  const offered = () => {
    const s = typeof Session !== 'undefined' && Session.state;
    return !!(s && s.mischief && !(s.gags || {}).poison);
  };

  function teaTable(stage, at) {
    const land = stage.land, w = land.toWorld(at.x, at.z);
    const g = new THREE.Group();
    g.position.set(w.x, land.heightAt(w.x, w.z), w.z);
    g.rotation.y = Math.PI / 2;        // the card faces the room
    const wood = EstateMaterials.material('timber', { color: '#6e4c36', roughness: 0.45 });
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.035, 36), wood); top.position.y = 0.72; g.add(top);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.7, 12), wood); stem.position.y = 0.35; g.add(stem);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 0.04, 24), wood); foot.position.y = 0.02; g.add(foot);
    const cup = teacup(1.35); cup.position.set(0.04, 0.738, 0); g.add(cup);
    // the card, on both sides, because people come from both sides
    const c = document.createElement('canvas'); c.width = 256; c.height = 160;
    const x = c.getContext('2d');
    if (x) {
      x.fillStyle = '#f3ead2'; x.fillRect(0, 0, 256, 160);
      x.strokeStyle = '#8d1230'; x.lineWidth = 6; x.strokeRect(9, 9, 238, 142);
      x.fillStyle = '#2a1a16'; x.textAlign = 'center';
      x.font = '700 34px Georgia, serif'; x.fillText('CLAUDIA\u2019S TEA', 128, 68, 212);
      x.font = 'italic 25px Georgia, serif'; x.fillText('Do not even look at it', 128, 112, 212);
    }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const paper = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 });
    for (const s of [0, 1]) {
      const side = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.17), paper);
      const holder = new THREE.Group();
      holder.rotation.y = s * Math.PI;
      side.position.set(0, 0.82, 0.21); side.rotation.x = -0.22;
      holder.add(side); g.add(holder);
    }
    stage.scene.add(g);
    return g;
  }

  /* ---------------- the noises ---------------- */

  if (typeof AudioBus !== 'undefined' && AudioBus.define) {
    const env = (ctx, dest, t, peak, atk, len) => {
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + atk);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      g.connect(dest);
      return g;
    };
    const osc = (ctx, type, f, t, len, to) => {
      const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
      o.start(t); o.stop(t + len + 0.05); o.connect(to); return o;
    };
    const noise = (ctx, len, to, t, shape) => {
      const buf = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * len)), ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (shape ? shape(i / d.length) : 1);
      const s = ctx.createBufferSource(); s.buffer = buf; s.connect(to); s.start(t); return s;
    };
    const filt = (ctx, type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
    // a needle dragged off a record
    AudioBus.define('gag-scratch', (ctx, dest) => {
      const t = ctx.currentTime, g = env(ctx, dest, t, 0.5, 0.01, 0.5), bp = filt(ctx, 'bandpass', 900, 3, g);
      bp.frequency.setValueAtTime(500, t); bp.frequency.exponentialRampToValueAtTime(3600, t + 0.16); bp.frequency.exponentialRampToValueAtTime(320, t + 0.45);
      noise(ctx, 0.5, bp, t);
      const g2 = env(ctx, dest, t, 0.12, 0.01, 0.42), o = osc(ctx, 'sawtooth', 240, t, 0.42, g2);
      o.frequency.exponentialRampToValueAtTime(1300, t + 0.15); o.frequency.exponentialRampToValueAtTime(90, t + 0.42);
    });
    // a slide whistle, down into the fire or up out of it
    AudioBus.define('gag-slide', (ctx, dest, o = {}) => {
      const t = ctx.currentTime, len = o.secs || 1, g = env(ctx, dest, t, 0.24, 0.05, len + 0.08), w = osc(ctx, 'sine', o.up ? 420 : 900, t, len, g);
      if (o.up) w.frequency.exponentialRampToValueAtTime(1900, t + len);
      else { w.frequency.exponentialRampToValueAtTime(1700, t + len * 0.4); w.frequency.exponentialRampToValueAtTime(260, t + len); }
      const v = ctx.createOscillator(), vg = ctx.createGain(); v.frequency.value = 6.5; vg.gain.value = 26; v.connect(vg); vg.connect(w.frequency); v.start(t); v.stop(t + len);
      noise(ctx, len, filt(ctx, 'bandpass', 2400, 1, env(ctx, dest, t, 0.03, 0.05, len)), t);
    });
    AudioBus.define('gag-boing', (ctx, dest) => {
      const t = ctx.currentTime, g = env(ctx, dest, t, 0.32, 0.008, 0.8), o = osc(ctx, 'triangle', 170, t, 0.8, g);
      const v = ctx.createOscillator(), vg = ctx.createGain(); v.frequency.setValueAtTime(24, t); v.frequency.linearRampToValueAtTime(9, t + 0.8);
      vg.gain.setValueAtTime(110, t); vg.gain.exponentialRampToValueAtTime(4, t + 0.8); v.connect(vg); vg.connect(o.frequency); v.start(t); v.stop(t + 0.8);
    });
    AudioBus.define('gag-poof', (ctx, dest) => {
      const t = ctx.currentTime, lp = filt(ctx, 'lowpass', 1800, 0.7, env(ctx, dest, t, 0.7, 0.01, 0.9));
      lp.frequency.exponentialRampToValueAtTime(160, t + 0.8); noise(ctx, 0.9, lp, t);
    });
    AudioBus.define('gag-crickets', (ctx, dest) => {
      const t = ctx.currentTime;
      for (let c = 0; c < 3; c++) for (let i = 0; i < 4; i++) {
        const at = t + 0.15 + c * 0.62 + i * 0.055; osc(ctx, 'sine', 4300 + (c % 2) * 160, at, 0.04, env(ctx, dest, at, 0.075, 0.008, 0.045));
      }
    });
    AudioBus.define('gag-drumroll', (ctx, dest, o = {}) => {
      const t = ctx.currentTime, len = o.secs || 2;
      noise(ctx, len, filt(ctx, 'bandpass', 1700, 0.6, dest), t, (k) => (0.08 + 0.3 * k) * Math.pow(1 - ((k * len * 22) % 1), 1.6));
      const at = t + len, hit = filt(ctx, 'highpass', 900, 0.5, env(ctx, dest, at, 0.5, 0.004, 0.7)); noise(ctx, 0.7, hit, at);
    });
    AudioBus.define('gag-rumble', (ctx, dest, o = {}) => {
      const t = ctx.currentTime, len = o.secs || 2.5; noise(ctx, len, filt(ctx, 'lowpass', 120, 1, dest), t, (k) => 1.6 * k * k * (0.7 + 0.3 * Math.sin(k * len * 60)));
    });
    // a fanfare, on the only instrument available
    AudioBus.define('gag-kazoo', (ctx, dest) => {
      const t = ctx.currentTime, bp = filt(ctx, 'bandpass', 1250, 1.1, dest);
      [[392, 0, 0.13], [392, 0.15, 0.13], [392, 0.3, 0.13], [523, 0.45, 0.32], [466, 0.8, 0.13], [523, 0.95, 0.75]].forEach(([f, at, len]) => {
        for (const d of [1, 1.012]) {
          const s = osc(ctx, 'sawtooth', f * d * 0.985, t + at, len, env(ctx, bp, t + at, 0.3, 0.02, len));
          s.frequency.linearRampToValueAtTime(f * d, t + at + 0.05);
        }
      });
    });
    // what a butler sounds like if you are not really listening
    AudioBus.define('gag-mumble', (ctx, dest, o = {}) => {
      const t = ctx.currentTime, n = Math.max(1, o.n | 0);
      for (let i = 0; i < n; i++) {
        const at = t + 0.1 + i * 0.135 + Math.random() * 0.02, f = 150 + Math.random() * 65 - (i === n - 1 ? 35 : 0);
        const bp = filt(ctx, 'bandpass', 420 + Math.random() * 900, 3.5, env(ctx, dest, at, 0.5, 0.015, 0.11));
        osc(ctx, 'sawtooth', f, at, 0.11, bp).frequency.linearRampToValueAtTime(f * (0.9 + Math.random() * 0.22), at + 0.1);
      }
    });
    AudioBus.define('gag-steps', (ctx, dest) => {
      const t = ctx.currentTime;
      for (let i = 0; i < 9; i++) noise(ctx, 0.05, filt(ctx, 'bandpass', i % 2 ? 850 : 700, 2, env(ctx, dest, t + i * 0.17, 0.3, 0.004, 0.05)), t + i * 0.17);
    });
    AudioBus.define('gag-slam', (ctx, dest) => {
      const t = ctx.currentTime; noise(ctx, 0.5, filt(ctx, 'lowpass', 420, 0.8, env(ctx, dest, t, 1, 0.004, 0.5)), t);
      osc(ctx, 'sine', 74, t, 0.45, env(ctx, dest, t, 0.7, 0.004, 0.45)).frequency.exponentialRampToValueAtTime(36, t + 0.4);
    });
  }

  return { fire, table, breakfast, breakfastOpen, teaTable, offered, wasFor, rig, hire, room, headsIn, WAS, SAYS, PIBBLE };
})();

/* ------------------------------------------------------------------
   truth.js — "What really happened", filmed where it happened.

   The end of the show is the truth, told the way it would be told in the
   pub: only the good bits, and fast. In through the front door at a run
   and up to the table the Traitors sat at; then the moments the game
   turned on, one hard cut after another — the first poisoning, whoever
   changed sides, the Traitor who was caught, the worst mistake — and
   out, to whoever got closest to the truth, and up and away over the loch.

   It is as long for twelve people as it is for five: about half a minute.
   What does not fit is left out, and what matters least goes first.

     plan(h, o)   the edit. Pure: from the outcome's history (see
                  Session `historyOut`) to a list of shots, each with
                  how long it runs, what is written over it and what
                  Claudia says over the cuts. `test/truth.test.js` holds it to the facts.
     Inside       the castle, dressed, with everybody in it
     Outside      the estate at night (`Vista.world`), with the fire lit
     play(h, o)   the film. `o.ui` is history-replay.js: the words, the
                  dark between two places, and Skip.

   Nothing here is known before the verdict, and nothing waits on it: a
   film that cannot be made returns false and the truth is told as cards
   (history-replay.js) as it always was. When it ends the last shot stays
   up, drifting, behind the verdict panel.
------------------------------------------------------------------ */
const Truth = (() => {

  /* ================= the edit ================= */

  const CAP = 38;                 // seconds, however many people played and however long for
  const list = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);

  const COUNT = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven'];

  function plan(h, o = {}) {
    if (!h) return [];
    const you = o.you || null;
    const isYou = (n) => !!(n && you && n === you);
    const who = (n) => (isYou(n) ? 'You' : n || 'somebody');
    const traitors = h.traitors || [], nights = h.nights || [];
    const role = {};
    for (const r of o.roles || []) role[r.name] = r;
    /* A recruit is a Traitor from the night they said yes, not before:
       a slate with their name on it the day before was simply wrong. */
    const since = {};
    for (const n of nights) if (n.offer && n.offer.accepted) since[n.offer.name] = (n.day | 0) + 1;
    const wasTraitor = (name, day) => traitors.indexOf(name) >= 0 && (since[name] || 0) <= day;
    const shot = (kind, secs, x) => Object.assign({ kind, secs, set: 'in' }, x);

    const open = [shot('flight', 3.6, { traitors, card: { kicker: 'The castle knows', title: 'WHAT REALLY HAPPENED', tone: 'open' }, say: ['historyOpen', {}] })];
    if (traitors.length) {
      traitors.forEach((name, i) => open.push(shot('traitor', traitors.length > 3 ? 1.0 : 1.3, { name, traitors, i,
        card: { kicker: traitors.length > 1 ? 'Traitor' : 'The Traitor', title: who(name).toUpperCase(), tone: 'traitor',
                lines: since[name] ? ['From night ' + since[name] + '.'] : [] },
        say: i ? null : ['truthTraitors', { names: list(traitors) }] })));
    } else open.push(shot('nobody', 2.8, { card: { kicker: 'The Traitors were', title: 'NOBODY', tone: 'faithful', lines: ['There was never a Traitor in the castle.'] }, say: ['truthNobody', {}] }));

    const close = (h.closest || []), first = close.map(c => c.by).filter((x, i, a) => x && a.indexOf(x) === i);
    const end = shot('closest', 5.6, { set: 'out', names: first.slice(0, 3), card: first.length
      ? { kicker: 'Closest to the truth', title: first.map(n => who(n).toUpperCase()).join(' & '), tone: 'faithful',
          lines: close.slice(0, 2).map(c => who(c.by) + ' wrote ' + who(c.traitor) + ' on day ' + ((c.day | 0) + 1) + '.') }
      : { kicker: 'Closest to the truth', title: 'NOBODY', tone: 'bad', lines: traitors.length ? ['Not one Faithful ever wrote a Traitor’s name.'] : [] },
      say: first.length ? ['closest', { name: list(first) }] : traitors.length ? ['closestNone', {}] : null });

    /* Everything that happened, each with how much it matters. `at` is
       where in the day it goes: the poison, the table, the night, and the
       last fire after all of them. What happened to you matters to you. */
    const moments = [];
    const moment = (day, at, worth, names, shots) => moments.push({ day, at, shots, n: moments.length,
      worth: worth + (names.some(isYou) ? 25 : 0), secs: length(shots) });

    let kills = 0;
    for (const p of h.poisonings || []) {
      if (!p.by) continue;
      const d = p.day | 0, room = p.spot && p.spot.room;
      const kicker = 'Day ' + (d + 1) + ' · ' + (room && typeof Chores !== 'undefined' ? Chores.roomName(room) : 'in the castle');
      if (!p.target) {
        moment(d, 0, 45, [p.by], [shot('unused', 2.3, { day: d, name: p.by, card: { kicker, title: 'LOST THEIR NERVE', tone: 'traitor',
          lines: [who(p.by) + ' had the poison all day, and never used it.'] }, say: ['truthUnused', { name: p.by }] })]);
        continue;
      }
      const opener = !p.shield && !kills;
      if (!p.shield) kills++;
      const hit = shot('poison', p.shield ? 2.5 : 2.1, { day: d, by: p.by, to: p.target, spot: p.spot || null, shield: !!p.shield,
        card: { kicker, title: who(p.by).toUpperCase() + ' → ' + who(p.target).toUpperCase(), tone: p.shield ? 'wise' : 'traitor',
          lines: [p.shield ? 'Poisoned. The shield held!'
            : (isYou(p.target) ? 'Goodnight.' : 'Goodnight, ' + p.target + '.') + (kills > 1 ? ' That’s ' + (COUNT[kills] || String(kills)).toLowerCase() + '.' : '')] },
        say: [p.shield ? 'truthShield' : 'truthPoison', { name: p.target }] });
      // only the first one is crept up on: after that, everybody knows how it goes
      moment(d, 0, opener ? 100 : p.shield ? 55 : 70 - kills, [p.by, p.target], opener
        ? [shot('stalk', 1.8, { day: d, by: p.by, to: p.target, spot: p.spot || null, card: { kicker, title: '', tone: 'traitor', lines: [] } }), Object.assign(hit, { crept: true })] : [hit]);
    }

    for (const n of nights) {
      if (!n.offer || !n.offer.name) continue;
      const d = n.day | 0, yes = !!n.offer.accepted, name = n.offer.name;
      moment(d, 2, yes ? 95 : 50, [name], [shot('offer', 2.7, { day: d, name, yes, card: {
        kicker: 'Night ' + (d + 1) + ' · a knock at the door', title: yes ? 'CHANGED SIDES' : 'SHUT THE DOOR', tone: yes ? 'traitor' : 'faithful',
        lines: [who(name) + (yes ? ' took the seat.' : ' said no.')] }, say: [yes ? 'truthOfferYes' : 'truthOfferNo', { name }] })]);
    }

    // who went, ballot by ballot: a ballot is over when the next one is not its revote
    const slates = (h.slates || []).filter(s => (s.votes || []).length);
    const left = (o.banished || []).filter(b => !b.exposed);
    const went = [];
    slates.forEach((s, i) => {
      const next = slates[i + 1];
      if (next && next.day === s.day && next.kind === s.kind && (next.round | 0) > (s.round | 0)) return;
      const k = left.findIndex(b => (b.day | 0) === (s.day | 0));
      if (k < 0) return;
      const name = left.splice(k, 1)[0].name, day = s.day | 0;
      went.push({ s, name, day, guilty: role[name] ? role[name].role === 'traitor' : wasTraitor(name, day), against: s.votes.filter(v => v.target === name).length });
    });
    // the worst mistake: the Faithful the most people were sure about
    const worst = went.filter(w => !w.guilty).reduce((a, b) => (a && a.against >= b.against ? a : b), null);
    const caught = went.find(w => w.guilty);        // the votes are counted for the first catch, and for that
    for (const w of went) {
      const { s, name, day, guilty } = w, fire = s.kind !== 'table', set = fire ? 'out' : 'in', big = w === caught || w === worst;
      const votes = s.votes.map(v => ({ by: v.voter, to: v.target, hit: wasTraitor(v.target, day) }));
      const kicker = 'Day ' + (day + 1) + ' · ' + (fire ? 'the fire' : 'the round table');
      const shots = [shot('banished', big ? 1.7 : 1.4, { set, day, name, guilty, votes,
        card: { kicker, title: guilty ? 'GOT ONE!' : w === worst ? 'WORST MISTAKE' : 'WRONG!', tone: guilty ? 'traitor' : 'faithful',
          lines: [who(name) + (isYou(name) ? ' were ' : ' was ') + (guilty ? 'a Traitor.' : 'Faithful.')] },
        say: [guilty ? 'truthRight' : 'truthWrong', { name }] })];
      if (big) shots.unshift(shot('slates', 1.9, { set, day, votes, card: { kicker, tone: 'slate',
        title: w.against + (w.against === 1 ? ' VOTE' : ' VOTES') + ' FOR ' + who(name).toUpperCase(), lines: [] } }));
      moment(day, fire ? 9 : 1, guilty ? 90 : w === worst ? 80 : 40, [name], shots);
    }

    // the best of it, for as long as there is; and then back in the order it happened
    let room = CAP - length(open) - end.secs;
    const kept = [];
    for (const m of moments.slice().sort((a, b) => b.worth - a.worth || a.n - b.n)) if (m.secs <= room) { kept.push(m); room -= m.secs; }
    const fires = (m) => (m.at === 9 ? 1 : 0);
    kept.sort((a, b) => fires(a) - fires(b) || a.day - b.day || a.at - b.at || a.n - b.n);
    return open.concat(...kept.map(m => m.shots), end);
  }

  const length = (shots) => shots.reduce((n, s) => n + s.secs, 0);

  /* ================= the kit both places share ================= */

  const D2R = Math.PI / 180, TAU = Math.PI * 2;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
  const ease = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
  const out3 = (t) => 1 - Math.pow(1 - clamp01(t), 3);
  const mix = (a, b, t) => a + (b - a) * t;
  const still = () => !!GameState.data.settings.reducedMotion;
  const curve = (keys) => { const c = new THREE.CatmullRomCurve3(keys.map(k => V(k[0], k[1], k[2])), false, 'centripetal'); c.arcLengthDivisions = 240; return c; };

  let glowTex = null;
  function glowMap() {
    if (glowTex) return glowTex;
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    glowTex = new THREE.CanvasTexture(c);
    glowTex.userData.estateShared = true;            // the engine's word for "not yours to throw away"
    return glowTex;
  }
  const additive = (o) => Object.assign({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }, o);
  const GOLD = '#ffc648', BLOOD = '#ff2b3f', VENOM = '#46ff84';

  /* What the two places have in common: a cast that is all there and
     mostly out of sight, a camera, light thrown between people, and a
     clock that can be slowed. A place says where the floor is and hangs
     its shots on `SHOTS`. */
  class Place {
    constructor(o) {
      this.o = o; this.t = 0; this.at = 0; this.scale = 1; this.shot = null;
      this.pose = { pos: V(), look: V(), fov: 46, roll: 0 };
      this.cast = new Map(); this.beams = []; this.frame = null;
    }

    _kit(root) {
      this.root = root;
      for (const p of this.o.players) {
        const f = p.look ? Figure.build({ look: p.look, long: false })
          : Figure.build({ palette: Figure.paletteFor(p.seat | 0), height: 1.70 + ((p.seat | 0) % 3) * 0.04, hair: p.seat % 2 ? 'short' : 'bun', long: false });
        EstateMaterials.fabric(f);
        f.visible = false; root.add(f);
        const accent = p.look && typeof Look !== 'undefined' ? Look.resolve(p.look).accent : '#f2c14e';
        const tag = Nametag.make(p.name || 'Player', { accent, near: 30, far: 60, traitor: false });
        root.add(tag); Nametag.hide(tag);
        this.cast.set(p.name, { f, tag, p });
      }
      // the bottle, and what comes off it
      const glass = new THREE.MeshStandardMaterial({ color: '#1f7a38', emissive: '#18c04a', emissiveIntensity: .9, roughness: .12, transparent: true, opacity: .92 });
      this.vial = new THREE.Mesh(CastleProps.lathe([[0, 0], [.02, 0], [.022, .008], [.022, .045], [.009, .062], [.008, .078], [.011, .082], [0, .083]], 14), glass);
      this.vial.visible = false; root.add(this.vial);
      const n = 46, at = new Float32Array(n * 3), rng = U.makeRng(77);
      this.motes = [];
      for (let i = 0; i < n; i++) this.motes.push({ a: rng() * TAU, r: .05 + rng() * rng() * .5, y: (rng() - .35) * .62, v: .2 + rng() * .8 });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3));
      this.vapour = new THREE.Points(g, new THREE.PointsMaterial(additive({ map: glowMap(), color: VENOM, size: .055, opacity: 0 })));
      this.vapour.frustumCulled = false; root.add(this.vapour);
      this.halo = new THREE.Sprite(new THREE.SpriteMaterial(additive({ map: glowMap(), color: VENOM, opacity: 0 })));
      root.add(this.halo);
      this.ward = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshBasicMaterial(additive({ color: GOLD, wireframe: true, opacity: 0 })));
      root.add(this.ward);
    }

    fig(name) { const c = this.cast.get(name); return c ? c.f : null; }

    // everybody off, everything dark: how each shot starts
    clear() {
      for (const { f, tag } of this.cast.values()) {
        f.visible = false; Nametag.hide(tag);
        f.userData.tagged = false; f.userData.gaze = null; f.userData.eye = false;
        for (const a of Object.keys(FigureClips.ACTS)) Figure.stopAct(f, a);
        Figure.setMood(f, 'calm'); Figure.setHolding(f, false); Figure.setLocomotion(f, 0, 0);
      }
      this.beams.forEach(b => { this.root.remove(b.group); b.group.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); }); });
      this.beams = [];
      this.vial.visible = false; this.halo.material.opacity = 0; this.vapour.material.opacity = 0; this.ward.material.opacity = 0;
      this.scale = 1; this.frame = null;
    }

    // `at` is a place in the world; `to` is what they face
    put(name, at, to, o = {}) {
      const f = this.fig(name);
      if (!f) return null;
      f.visible = true;
      f.position.copy(at);
      if (to) f.rotation.y = Math.atan2(to.x - at.x, to.z - at.z);
      f.userData.seatOpts = { table: !!o.table };
      Figure.setSeated(f, !!o.seated, { instant: true });
      f.userData.anim.lastPos = null;
      Figure.setMood(f, o.mood || 'calm');
      f.userData.gaze = o.gaze || null;
      f.userData.eye = !!o.eye;                    // looks down the lens
      f.userData.tagged = !!o.tag;
      return f;
    }

    /* A vote, as light: it leaves one person and arrives at another.
       Gold if it found a Traitor. */
    beam(from, to, colour, delay) {
      const mid = from.clone().add(to).multiplyScalar(.5);
      mid.y += .55 + from.distanceTo(to) * .22;
      const c = new THREE.QuadraticBezierCurve3(from, mid, to), group = new THREE.Group();
      const tube = (r, opacity, col) => { const m = new THREE.Mesh(new THREE.TubeGeometry(c, 40, r, 6, false), new THREE.MeshBasicMaterial(additive({ color: col, opacity }))); m.geometry.setDrawRange(0, 0); group.add(m); return m; };
      const parts = [tube(.011, 1, '#ffffff'), tube(.03, .55, colour), tube(.085, .16, colour)];
      const tip = new THREE.Sprite(new THREE.SpriteMaterial(additive({ map: glowMap(), color: colour, opacity: 0 })));
      tip.scale.setScalar(.6); group.add(tip); this.root.add(group);
      this.beams.push({ group, parts, tip, c, delay, n: 40 * 6 * 6, rung: false });
    }
    _beams() {
      for (const b of this.beams) {
        const u = clamp01((this.at - b.delay) / .42), e = out3(u);
        const n = Math.floor(e * 40) * 36;
        b.parts.forEach(m => m.geometry.setDrawRange(0, n));
        b.c.getPoint(e, b.tip.position);
        b.tip.material.opacity = u <= 0 ? 0 : .95 - .4 * clamp01((this.at - b.delay - .42) * 1.6);
        if (u > 0 && !b.rung) { b.rung = true; if (this.o.onBeam) this.o.onBeam(this.beams.indexOf(b)); }
      }
    }

    // the poison: in a hand, glowing, with what comes off it hanging in the air
    venom(at, k, spin = 0) {
      this.vial.visible = k > 0;
      this.vial.position.copy(at); this.vial.position.y -= .02; this.vial.rotation.set(.18, spin, .12);
      this.halo.position.copy(at); this.halo.position.y += .02;
      this.halo.scale.setScalar(.34 + .3 * k); this.halo.material.opacity = .75 * k;
      this.vapour.material.opacity = .85 * k;
      const p = this.vapour.geometry.attributes.position;
      this.motes.forEach((m, i) => {
        const a = m.a + spin * .4 * m.v, r = m.r * (.5 + .5 * k);
        p.setXYZ(i, at.x + Math.cos(a) * r, at.y + m.y * (.4 + .6 * k) + Math.sin(this.t * m.v + m.a) * .02, at.z + Math.sin(a) * r);
      });
      p.needsUpdate = true;
    }

    cut(shot) {
      this.clear();
      this.shot = shot; this.at = 0;
      this.pose.heads = null;                      // a new shot has nobody to follow yet
      const make = this.SHOTS[shot.kind] || this.SHOTS.rest;
      this.frame = make.call(this, shot);
      this.step(0);
    }

    step(dt) {
      this.t += dt; this.at += dt;
      const p = this.pose;
      p.roll = 0; p.t = this.t;
      if (this.frame) this.frame(this.at, clamp01(this.at / Math.max(.1, this.shot.secs)), dt);
      this._beams();
      const cam = this.camera, calm = still();
      cam.position.copy(p.pos);
      // a person is holding it
      if (!calm) { cam.position.y += .006 * Math.sin(this.t * 1.7) + .003 * Math.sin(this.t * 3.1 + 1); cam.position.x += .006 * Math.sin(this.t * 1.1 + 2); }
      cam.up.set(0, 1, 0);
      if (p.up) cam.up.copy(p.up);
      cam.lookAt(p.look);
      if (p.roll && !calm) cam.rotateZ(p.roll);
      // composed for a wide screen; on a phone held upright the lens opens
      const aspect = cam.aspect || 1.78;
      let v = p.fov;
      if (aspect < 1.6) v = 2 * Math.atan(Math.tan(v * D2R / 2) * Math.pow(1.6 / aspect, .62)) / D2R;
      v = Math.min(92, v);
      if (Math.abs(cam.fov - v) > .001) { cam.fov = v; cam.updateProjectionMatrix(); }
      const fdt = dt * this.scale;
      for (const { f, tag } of this.cast.values()) {
        if (!f.visible) continue;
        const d = f.userData, A = d.anim;
        if (d.eye) Figure.lookAt(f, cam.position, { pitch: true });
        else if (d.gaze) Figure.lookAt(f, d.gaze, { pitch: true });
        A.fidgetNext = 9; A.talkNext = 9;           // they are in a story: nobody scratches
        Figure.update(f, fdt, this.t * this.scale);
        EstateMaterials.figureLOD(f, cam);
        if (d.tagged) Nametag.show(tag, f.position.x, f.position.y + (d.h || 1.74) + .26 - (d.seated || 0) * (d.seatDrop || 0), f.position.z, cam);
      }
      this.surround(dt);
    }

    update(dt) { if (this.camera && this.shot) this.step(dt); }
    setSpeaking() {}

    dispose() {
      if (this.gone) return;
      this.gone = true; this.frame = null;
      if (this.music) { this.music.stop(1.2); this.music = null; }
      this.clear();
      for (const { f, tag } of this.cast.values()) { Engine.disposeObject(tag); Figure.dispose(f); }
      this.cast.clear();
      this.unbuild();
      this.camera = null;
      if (typeof Input !== 'undefined') Input.setTouchMode('drive');
    }
  }

  /* ================= inside ================= */

  const TABLE = { x: 0, z: -6 }, TURRET = { x: 0, z: -22, y: 3 };

  class Inside extends Place {
    build() {
      const o = this.o;
      const scene = this.scene = new THREE.Scene();
      const camera = this.camera = new THREE.PerspectiveCamera(46, 1, .06, 12000);
      scene.add(camera);
      const land = this.land = CastleInterior.build(scene, { seed: o.seed, room: 'hall', hour: 'night' });
      const w = land.toWorld(0, 0);
      this.off = V(w.x, 0, w.z);                    // castle metres to the world's
      // the furniture each room is known by, where it stands
      const props = this.props = new THREE.Group(); scene.add(props);
      const flat = { heightAt: () => 0 }, K = Stage.furniture;
      const dress = (make, layout, n, at, half) => {
        const lay = Stage.seatLayout(layout, n, V(0, 0, -3.4), true);
        const seats = Array.from({ length: n }, (_, i) => { const s = lay.at(i); return { pos: V(s.x, 0, s.z), face: s.face, angle: s.a }; });
        const g = make(flat, props, seats, true);
        g.position.set(at.x + this.off.x, at.y || 0, at.z + this.off.z);
        if (half) land.solid.push({ x0: at.x - half[0], x1: at.x + half[0], z0: at.z + (half[2] || 0) - half[1], z1: at.z + (half[2] || 0) + half[1] });
        return seats.map(s => ({ at: this.P(at.x + s.pos.x, at.y || 0, at.z + s.pos.z), a: s.angle }));
      };
      this.table = dress(K.table, 'table', Math.max(1, o.players.length), TABLE, [2.9, 2.9]);
      this.plot = dress(K.conclave, 'conclave', Math.max(1, Math.min(6, o.traitors)), TURRET, [1.6, 1.6]);
      dress(K.breakfast, 'breakfast', 8, { x: -16, z: 7 }, [1.45, 4.3, .85]);
      this._kit(scene);
      /* Two lamps of the film's own, always burning and mostly at
         nothing: a lamp that came and went would compile every shader in
         the house again at the cut. */
      this.key = new THREE.PointLight('#ffd2a0', 0, 6, 1.6);
      this.gleam = new THREE.PointLight(VENOM, 0, 5, 1.8);
      scene.add(this.key, this.gleam);
      // it is night: the doors are shut until somebody opens one
      for (let k = 0; k < 8; k++) land.setDoor('bed' + k, true, false);
      land.setDoor('turret', true, false);
      land.update(4, V(0, 1.6, 0), 0);
      this.cut({ kind: 'rest', secs: 1 });
      return { scene, camera, exterior: land.exterior };
    }
    unbuild() {
      Engine.disposeObject(this.props);
      this.land.dispose(); Engine.disposeObject(this.scene);
    }
    surround(dt) { this.land.update(dt, this.camera.position, this.t); }

    clear() {
      super.clear();
      if (this.key) { this.key.intensity = 0; this.gleam.intensity = 0; this.gleam.color.set(VENOM); }
      if (this.land) this.land.setLevel(1);
      this.pose.up = null;
    }

    // castle metres to the world's; `y` is the castle's own height
    P(x, y, z) { return V(x + this.off.x, y, z + this.off.z); }
    floor(x, z) { return this.P(x, CastleLayout.heightAt(x, z), z); }

    /* ---- finding room to film in ---- */

    open(x, z) {
      if (!CastleLayout.walkable(x, z)) return false;
      for (const b of this.land.solid) if (x > b.x0 - .14 && x < b.x1 + .14 && z > b.z0 - .14 && z < b.z1 + .14) return false;
      return true;
    }
    // how far you can go from a point before something is in the way
    reach(x, z, a, max) {
      const dx = Math.sin(a), dz = Math.cos(a);
      let d = 0;
      while (d < max && this.open(x + dx * (d + .1), z + dz * (d + .1))) d += .1;
      return d;
    }
    /* Where it happened, or as near to it as there is room for two
       people and a camera; and the line one of them comes in along. */
    stand(spot, salt) {
      const key = JSON.stringify([spot, salt]);
      if (this._stood && this._stood.key === key) return this._stood;
      const SPARE = [[-15, -5.4], [-36, -2.6], [22, -4.6], [18, 13.5], [-25, -7.2], [3.6, 11.5], [34, -5], [-3.8, 14]];
      let [x, z] = spot && spot.to ? spot.to : SPARE[(salt >>> 0) % SPARE.length];
      const room = CastleLayout.roomAt(x, z);
      let best = null;
      for (let r = 0; r <= 2.4; r += .3) for (let i = 0; i < (r ? 14 : 1); i++) {
        const px = x + Math.sin(i / 14 * TAU) * r, pz = z + Math.cos(i / 14 * TAU) * r;
        if (!this.open(px, pz) || (room && CastleLayout.roomAt(px, pz) !== room)) continue;
        let space = 0, line = null;
        const D = Array.from({ length: 24 }, (_, k) => this.reach(px, pz, k / 24 * TAU, 3.6));
        D.forEach(d => { space += Math.min(d, 1.9); });
        for (let k = 0; k < 24; k++) {
          const back = D[k], front = D[(k + 12) % 24], s = Math.min(back, 3.4) + 1.6 * Math.min(front, 1.7);
          if (!line || s > line.s) line = { s, back, front, a: k / 24 * TAU };
        }
        const score = space / 24 * 2 + line.s * .5 - r * .55;
        if (!best || score > best.score) best = { score, x: px, z: pz, line };
      }
      if (!best) best = { x: 0, z: 13, line: { back: 3, front: 1.7, a: 0 } };
      best.key = key;
      return (this._stood = best);
    }
    /* A track to walk a camera round two people on: as wide as the room
       lets it be at every bearing, and never through a wall. `axis` is the
       line they stand on, or null if they are to be stood to suit it. */
    ring(x, z, most, axis = 0, way = 1) {
      const N = 60, d = [];
      for (let i = 0; i < N; i++) d.push(Math.max(.75, Math.min(most, this.reach(x, z, i / N * TAU, most + .2) - .05)));
      const win = (a, f) => a.map((_, i) => f([-3, -2, -1, 0, 1, 2, 3].map(k => a[(i + k + N) % N])));
      const low = win(d, v => Math.min(...v)), r = win(low, v => v.reduce((p, q) => p + q, 0) / v.length);
      // a curve through them, not a polygon: the camera feels the corners
      const at = (a) => {
        const u = ((a / TAU % 1) + 1) % 1 * N, i = Math.floor(u), f = u - i, q = (k) => r[(i + k + N) % N];
        return q(0) + .5 * f * (q(1) - q(-1) + f * (2 * q(-1) - 5 * q(0) + 4 * q(1) - q(2) + f * (3 * (q(0) - q(1)) + q(2) - q(-1))));
      };
      // the widest stretch of it
      let best = null;
      for (const span of [100, 70, 45]) {
        for (let i = 0; i < N; i++) {
          let min = 9, sum = 0, side = 0;
          for (let k = 0; k <= 8; k++) { const v = at(i / N * TAU + k / 8 * span * D2R); min = Math.min(min, v); sum += v / 9;
            side += Math.abs(Math.sin(i / N * TAU + k / 8 * span * D2R - axis)) / 9; }
          // side-on to them the whole way, so that neither hides the other
          const s = min + sum * .3 + span / 400 + (axis === null ? 0 : 2.4 * side);
          if (!best || s > best.s) best = { s, from: i / N * TAU, span: span * D2R, min };
        }
        if (best.min > 1.25) break;
      }
      return Object.assign(best, { at });
    }

    bedroom(name) {
      const c = this.cast.get(name), r = CastleLayout.byId('bed' + ((c ? c.p.seat | 0 : 0) % 8)), north = r.z0 < 12;
      return { id: r.id, r, cx: (r.x0 + r.x1) / 2, dir: north ? 1 : -1, door: north ? r.z1 : r.z0 };
    }
  }

  /* Where somebody's head is, for a lens. The bone itself breathes, nods
     and bobs with every step, and a camera nailed to it does the same;
     this follows it the way an operator does. Their feet move smoothly
     already, so only the head's place over the feet is steadied, and a
     walker is never lagged behind. A cut forgets it. */
  function steadyHead(pose, f, out) {
    Figure.headAt(f, out).sub(f.position);
    const seen = pose.heads || (pose.heads = new Map());
    let h = seen.get(f);
    if (!h) seen.set(f, h = { p: out.clone(), v: V(), at: pose.t });
    const dt = Math.min(.2, Math.max(0, pose.t - h.at)); h.at = pose.t;
    if (dt) for (const k of ['x', 'y', 'z']) { const s = U.spring(h.p[k], h.v[k], out[k], 1.6, dt, {}); h.p[k] = s.x; h.v[k] = s.v; }
    return out.copy(h.p).add(f.position);
  }
  /* A walk of `far` metres that is over at `secs`: an even pace, and then
     slowing to a stand over the last part of it. Gives how far, how fast. */
  function stroll(t, far, secs) {
    const slow = Math.min(.9, secs * .5), v = far / (secs - slow / 2), k = t - (secs - slow);
    if (k <= 0) return { d: v * Math.max(0, t), v };
    if (k >= slow) return { d: far, v: 0 };
    return { d: v * (secs - slow) + v * k * (1 - k / slow / 2), v: v * (1 - k / slow) };
  }
  // somebody's face, and a little to one side of it, which is where a face goes in a frame
  function face(pose, f, side, dy = 0) {
    steadyHead(pose, f, pose.look); pose.look.y += .06 + dy;
    const ax = pose.look.x - pose.pos.x, az = pose.look.z - pose.pos.z, n = Math.hypot(ax, az) || 1;
    pose.look.x += -az / n * side; pose.look.z += ax / n * side;
  }

  Inside.prototype.SHOTS = {
    /* In at the front door and through the house in one breath: the
       hall, the round table, up the stair, and the turret door opens. */
    flight(s) {
      const path = curve([[0, 2.7, 17.2], [0, 2.3, 12], [0, 1.95, 6], [0, 1.9, 2.2], [.3, 2.15, -1.5], [.5, 2.35, -6], [.1, 2.0, -11.2],
                          [0, 2.5, -14.2], [0, 4.6, -16.6], [0, 5.0, -18.2], [.25, 5.15, -19.3]]);
      const aim = V(0, TURRET.y + 1.0, TURRET.z), a = V();
      s.traitors.slice(0, this.plot.length).forEach((n, i) => this.sitPlot(n, i, { mood: 'smug' }));
      let opened = false;
      return (t, u) => {
        // for whoever would rather not be run through a house: only the last few steps
        // (nor is anybody else run through the whole of it: it picks up at the stair)
        const e = still() ? mix(.88, 1, ease(u)) : mix(.6, 1, mix(u, ease(u), .6));
        path.getPointAt(e, a);
        this.pose.pos.copy(this.P(a.x, a.y, a.z));
        // one thing to look at the whole way, the room it ends in, so the view never swings
        this.pose.look.copy(this.P(aim.x, aim.y, aim.z - 2.5));
        this.pose.fov = mix(60, 50, ease((e - .6) / .4));
        if (!opened && e > .72) { opened = true; this.land.setDoor('turret', false); if (this.o.sound) this.o.sound('door-open'); }
      };
    },
    traitor(s) {
      s.traitors.slice(0, this.plot.length).forEach((n, i) => this.sitPlot(n, i, { mood: 'smug', eye: n === s.name }));
      return this.acrossPlot(s.name, s.i % 2 ? -1 : 1, () => 'smirk');
    },
    // a table laid for people who never came
    nobody() {
      return (t, u) => {
        const a = .9 + u * .5;
        this.pose.pos.copy(this.P(TURRET.x + Math.sin(a) * 2.7, TURRET.y + 2.5 - u * .7, TURRET.z + Math.cos(a) * 2.7));
        this.pose.look.copy(this.P(TURRET.x, TURRET.y + .8, TURRET.z)); this.pose.fov = 46;
      };
    },
    /* They have their back to it. It comes up the room behind them, out
       of the dark, and it is somebody they had breakfast with. */
    stalk(s) {
      const S = this.stand(s.spot, s.day * 7 + 3), dx = Math.sin(S.line.a), dz = Math.cos(S.line.a);
      const from = Math.max(1.6, Math.min(S.line.back, 2.6)), cam = Math.max(.95, Math.min(S.line.front, 1.55));
      const T = this.floor(S.x, S.z);
      const to = this.put(s.to, T, V(T.x - dx, 0, T.z - dz), { mood: 'happy', gaze: V(T.x - dx * 2 - dz * .8, .9, T.z - dz * 2 + dx * .8) });
      const by = this.put(s.by, V(T.x + dx * from, T.y, T.z + dz * from), T, { gaze: V(T.x, 1.5, T.z), mood: 'smug' });
      const pace = Math.min(1.5, (from - .8) / Math.max(.8, s.secs - .3));
      return (t, u, dt) => {
        const w = stroll(t, from - .8, (from - .8) / pace), d = from - w.d;
        if (by) { by.position.set(T.x + dx * d + dz * .28, T.y, T.z + dz * d - dx * .28); Figure.setLocomotion(by, w.v, 0); }
        const side = mix(.62, .4, u);
        this.pose.pos.set(T.x - dx * cam + dz * side, 1.48, T.z - dz * cam - dx * side);
        // the lens finds the victim first, then what is behind them
        if (to) face(this.pose, to, -.12);
        if (by) { const b = steadyHead(this.pose, by, V()); this.pose.look.lerp(b, .5 * ease((t - .25) / .9)); }
        this.pose.fov = mix(47, 41, u);
        this.land.setLevel(mix(.85, .55, u));
        this.key.position.copy(this.pose.pos); this.key.position.y += .5; this.key.intensity = 1.5;
      };
    },
    /* Hand to hand, and then time stops, and the camera goes for a walk
       round the moment nobody in the castle saw. */
    poison(s) {
      const S = this.stand(s.spot, s.day * 7 + 3), way = s.day % 2 ? -1 : 1;
      // crept up on, they are standing how they were; if not, how they are best seen
      const ring = this.ring(S.x, S.z, 2.0, s.crept ? S.line.a : null, way);
      const line = s.crept ? S.line.a : ring.from + ring.span / 2 + way * Math.PI / 2;
      const dx = Math.sin(line), dz = Math.cos(line), T = this.floor(S.x, S.z);
      const A = V(T.x + dx * .43, T.y, T.z + dz * .43), B = V(T.x - dx * .43, T.y, T.z - dz * .43), M = V(T.x, T.y + 1.12, T.z);
      const by = this.put(s.by, A, B, { mood: 'smug', gaze: V(B.x, 1.55, B.z) });
      const to = this.put(s.to, B, A, { mood: 'happy', gaze: V(A.x, 1.55, A.z) });
      const hand = V();
      let handed = false, stopped = false;
      return (t, u) => {
        if (!handed && t > .05) { handed = true; if (by) Figure.act(by, 'handover', { target: M }); if (to) Figure.act(to, 'handover', { target: M }); }
        const f = ease((t - .72) / .22), end = ease((t - (s.secs - .3)) / .25);
        this.scale = still() ? 1 - .97 * f : Math.max(.012, 1 - f + end * .6);
        if (!stopped && t > .74) { stopped = true; if (this.o.onFreeze) this.o.onFreeze(s); }
        const w = ease(t / s.secs);
        // a slow walk, no faster than ten degrees a second or so, in the middle of the clear stretch
        const arc = Math.min(ring.span, (still() ? 3 : 9) * D2R * s.secs), a = ring.from + ring.span / 2 + way * arc * (w - .5);
        const r = ring.at(a) * mix(1, .82, w);
        this.pose.pos.set(T.x + Math.sin(a) * r, T.y + mix(1.5, 1.22, ease(w * 1.3)), T.z + Math.cos(a) * r);
        this.pose.look.set(M.x, M.y + mix(.2, .12, w), M.z); this.pose.fov = mix(52, 44, w) + Math.max(0, 1.5 - r) * 14;
        if (by) Figure.handAt(by, hand);
        if (hand.lengthSq() === 0) hand.copy(M);
        this.venom(hand, .25 + .75 * f, w * 5);
        this.land.setLevel(mix(.8, .34, f));
        this.gleam.position.set(hand.x, hand.y + .05, hand.z); this.gleam.intensity = .5 + 3.2 * f;
        this.key.position.copy(this.pose.pos); this.key.position.y += .45; this.key.intensity = mix(1.4, 1.0, f);
        if (s.shield) {
          const k = ease((t - 1.0) / .4);
          this.ward.position.set(B.x, 1.0, B.z); this.ward.scale.setScalar(mix(.2, .9, out3((t - 1.0) / .5))); this.ward.rotation.y = this.t * .5;
          this.ward.material.opacity = .16 * k;
          this.gleam.color.set(VENOM).lerp(new THREE.Color(GOLD), k);
          this.gleam.position.lerp(V(B.x, 1.5, B.z), k * .7);
        }
      };
    },
    // all day with it in their pocket
    unused(s) {
      const from = 25.5, f = this.put(s.name, this.floor(from, 13.5), this.floor(8, 13.5), { mood: 'nervous' }), hand = V();
      return (t, u) => {
        const w = stroll(t, .95, 1.1), x = from - w.d;
        if (f) { f.position.copy(this.floor(x, 13.5)); Figure.setLocomotion(f, w.v, 0); Figure.setHolding(f, t > .5); if (t > .6) { Figure.handAt(f, hand); f.userData.gaze = hand; } }
        const d = mix(2.7, 1.45, ease(u));
        this.pose.pos.copy(this.P(x - d, 1.5, 13.5 + .5)); if (f) face(this.pose, f, .12); this.pose.fov = 40;
        this.land.setLevel(.55);
        if (f) { Figure.handAt(f, hand); this.venom(hand, ease((t - .5) / .5), t); this.gleam.position.copy(hand); this.gleam.intensity = .5 * ease((t - .5) / .5); }
        this.key.position.copy(this.pose.pos); this.key.position.y += .4; this.key.intensity = 1.1;
      };
    },
    /* From up among the candles, looking straight down on it: every
       slate a line of light, all in a volley, and the table turning. */
    slates(s) {
      const sat = this.sitTable(s.votes);
      const up = (n) => { const f = this.fig(n); return f && V(f.position.x * 1, 1.28, f.position.z); };
      s.votes.forEach((v, i) => { const a = up(v.by), b = up(v.to); if (a && b) this.beam(a, b, v.hit ? GOLD : BLOOD, .25 + i * .8 / s.votes.length); });
      const spin = still() ? .05 : .2, a0 = s.day * 1.3;
      // everybody in it, however far back a bigger table sits them
      const back = Math.max(...this.table.map(c => Math.hypot(c.at.x - this.P(TABLE.x, 0, TABLE.z).x, c.at.z - this.P(TABLE.x, 0, TABLE.z).z))) + .45;
      return (t, u) => {
        const e = ease(u), a = a0 + spin * u, r = mix(.3, 1.1, e), y = mix(5.6, 5.3, e);
        this.pose.pos.copy(this.P(TABLE.x + Math.sin(a) * r, y, TABLE.z + Math.cos(a) * r));
        this.pose.look.copy(this.P(TABLE.x, .85, TABLE.z)); this.pose.fov = 2 * Math.atan((back + r * .55) / (y - .9)) / D2R;
        this.land.setLevel(mix(.8, .5, ease(t / .9)));
        void sat;
      };
    },
    banished(s) {
      this.sitTable(s.votes, s.name);
      const f = this.fig(s.name), i = this.o.players.findIndex(p => p.name === s.name), seat = this.table[Math.max(0, i)];
      let acted = false;
      return (t, u) => {
        const a = seat.a + .5 * (i % 2 ? 1 : -1), r = mix(.95, 1.15, ease(u));
        this.pose.pos.copy(this.P(TABLE.x + Math.cos(a) * r, 1.36, TABLE.z + Math.sin(a) * r)); if (f) face(this.pose, f, .06, -.03);
        this.pose.fov = 34;
        if (!acted && t > .15 && f) { acted = true; Figure.act(f, s.guilty ? 'smirk' : 'headDown'); }
        this.land.setLevel(mix(.85, .55, ease(t / .8)));
        this.key.color.set(s.guilty ? '#ff9a8c' : '#ffd9ae'); this.key.position.copy(this.pose.pos); this.key.position.y += .35; this.key.intensity = 2.4;
      };
    },
    /* From the corridor, which is where the Traitors were standing. */
    offer(s) {
      const B = this.bedroom(s.name), at = this.floor(B.cx + .1, B.door - B.dir * 1.55), hall = this.floor(B.cx, 13.5);
      const f = this.put(s.name, at, hall, { mood: 'nervous', eye: true });
      let opened = false, answered = false;
      if (this.o.sound) this.o.sound('bf-knock');
      this.land.setDoor(B.id, true, false);
      return (t, u) => {
        if (!opened && t > .4) { opened = true; this.land.setDoor(B.id, false); if (this.o.sound) this.o.sound('door-open'); }
        if (!answered && t > 1.2 && f) { answered = true; Figure.act(f, s.yes ? 'nod' : 'shake'); if (s.yes) Figure.setMood(f, 'smug'); }
        const e = ease((t - .5) / (s.secs - .7));
        this.pose.pos.set(hall.x - .25 + .2 * e, 1.52, mix(B.door + this.off.z + B.dir * 2.05, B.door + this.off.z - B.dir * .1, e));
        this.pose.look.set(at.x, 1.45, at.z); if (f) face(this.pose, f, 0); this.pose.fov = mix(48, 42, e);
        this.land.setLevel(.6);
        const k = ease((t - 1.3) / .4);
        this.key.position.set(this.pose.pos.x, 1.9, this.pose.pos.z); this.key.intensity = 1.3 * ease((t - .45) / .4);
        this.gleam.color.set(s.yes ? BLOOD : GOLD); this.gleam.position.set(at.x + .8, 1.7, at.z + B.dir * .5); this.gleam.intensity = 2.2 * k;
      };
    },
    // and when it is over, or skipped: the empty table, turning
    rest() {
      return (t) => {
        const a = .4 + t * (still() ? .01 : .045);
        this.pose.pos.copy(this.P(TABLE.x + Math.sin(a) * 5.2, 2.9, TABLE.z + Math.cos(a) * 5.2));
        this.pose.look.copy(this.P(TABLE.x, 1.0, TABLE.z)); this.pose.fov = 50; this.land.setLevel(.7);
      };
    },
  };
  Object.assign(Inside.prototype, {
    sitPlot(name, i, o) {
      const s = this.plot[i];
      return s && this.put(name, s.at, this.P(TURRET.x, TURRET.y, TURRET.z), Object.assign({ seated: true, table: true, gaze: this.P(TURRET.x, TURRET.y + 1.05, TURRET.z) }, o));
    },
    // everybody who had a vote or a name on one, in the chair they always had
    sitTable(votes, eye) {
      const in_ = new Set(); votes.forEach(v => { in_.add(v.by); in_.add(v.to); });
      if (eye) in_.add(eye);
      const mid = this.P(TABLE.x, 1.0, TABLE.z), looked = eye && this.fig(eye);
      this.o.players.forEach((p, i) => { if (in_.has(p.name)) this.put(p.name, this.table[i].at, mid, { seated: true, table: true, tag: !eye, gaze: mid }); });
      if (looked) this.o.players.forEach(p => { const f = this.fig(p.name); if (f !== looked && f.visible) f.userData.gaze = V(looked.position.x, 1.15, looked.position.z); });
      return in_;
    },
    acrossPlot(name, side, act) {
      const f = this.fig(name), i = Math.max(0, this.plot.findIndex(s => f && s.at.distanceTo(f.position) < .3)), a0 = this.plot[i].a;
      let acted = false;
      return (t, u) => {
        const a = a0 + Math.PI - side * mix(.95, .7, ease(u)), r = mix(1.12, .82, ease(u));
        this.pose.pos.copy(this.P(TURRET.x + Math.cos(a) * r, TURRET.y + 1.34, TURRET.z + Math.sin(a) * r));
        if (f) face(this.pose, f, .08 * side, -.02);
        this.pose.fov = 34; this.land.setLevel(.5);
        this.key.color.set('#ffb98a'); this.key.position.copy(this.pose.pos); this.key.position.y += .25; this.key.intensity = 1.1;
        this.gleam.color.set(BLOOD); this.gleam.position.copy(this.P(TURRET.x + Math.cos(a0) * 2.5, TURRET.y + 1.9, TURRET.z + Math.sin(a0) * 2.5)); this.gleam.intensity = 3;
        if (!acted && t > .1 && f) { acted = true; Figure.act(f, act()); }
      };
    },
  });

  /* ================= outside ================= */

  class Outside extends Place {
    build() {
      const w = this.w = Vista.world({ seed: this.o.seed, weather: 'clear', fire: true });
      this.scene = w.scene; this.camera = w.camera;
      w.setHour('night');
      this._kit(w.mine);
      this.cut({ kind: 'rest', secs: 1 });
      return { scene: w.scene, camera: w.camera };
    }
    unbuild() { this.w.dispose(); this.w = null; }
    surround(dt) {
      const l = this.w.lamps, T = EstateLayout.terrace;
      if (l.length >= 3) {                          // the fire's own light, off one of the lamp posts
        l[0].position.set(T.x, T.y + 1.7, T.z); l[0].color.set('#ff9447'); l[0].distance = 26;
        l[0].intensity = 34 + 4 * Math.sin(this.t * 9.1) + 3 * Math.sin(this.t * 14.3);
        const k = l[l.length - 1];
        if (this.lit) { k.position.copy(this.lit); k.color.set('#ffc08a'); k.distance = 7; k.intensity = 2.2; }
        else k.intensity = 0;
      }
      this.w.update(dt);
    }
    clear() { super.clear(); this.lit = null; }
    // round the fire, `a` from the side away from the castle
    by(a, r) {
      const T = EstateLayout.terrace, x = T.x + Math.sin(a) * r, z = T.z + Math.cos(a) * r;
      return V(x, this.w.floorAt(x, z), z);
    }
  }
  const HOME = Math.atan2(48, 28);                  // from the castle to the fire, and on to the loch

  Outside.prototype.SHOTS = {
    slates(s) {
      const names = this.round(s.votes);
      const up = (n) => { const f = this.fig(n); return f && V(f.position.x, f.position.y + 1.42, f.position.z); };
      s.votes.forEach((v, i) => { const a = up(v.by), b = up(v.to); if (a && b) this.beam(a, b, v.hit ? GOLD : BLOOD, .25 + i * .8 / s.votes.length); });
      const T = EstateLayout.terrace; void names;
      return (t, u) => {
        const a = HOME + mix(-.3, still() ? -.2 : .1, ease(u)), r = mix(7.9, 6.9, ease(u));
        this.pose.pos.set(T.x + Math.sin(a) * r, T.y + mix(5.9, 5.0, ease(u)), T.z + Math.cos(a) * r);
        this.pose.look.set(T.x, T.y + 1.1, T.z); this.pose.fov = 46;
      };
    },
    banished(s) {
      const at = this.round(s.votes, s.name), T = EstateLayout.terrace, f = this.fig(s.name), a0 = at[s.name] || 0;
      if (f) f.userData.eye = true;
      let acted = false;
      return (t, u) => {
        const a = a0 + mix(.62, .5, u), r = mix(1.9, 1.5, ease(u));
        // the lens is on the fire's side of them, well round from the flames
        const p = this.by(a0, 3.1), dx = Math.sin(a + Math.PI), dz = Math.cos(a + Math.PI);
        this.pose.pos.set(p.x + dx * r, p.y + 1.5, p.z + dz * r); if (f) face(this.pose, f, .08); this.pose.fov = 36;
        this.lit = V(this.pose.pos.x, p.y + 2.1, this.pose.pos.z);
        if (!acted && t > .15 && f) { acted = true; Figure.act(f, s.guilty ? 'smirk' : 'headDown'); }
        void T;
      };
    },
    /* Their face, by the light of it; and then up, and back, and out,
       until the castle and everything that was done in it is small. */
    closest(s) {
      const T = EstateLayout.terrace, hx = Math.sin(HOME), hz = Math.cos(HOME), n = s.names.length;
      const at = V(T.x + hz * 3.0 - hx * .3, 0, T.z - hx * 3.0 - hz * .3);
      s.names.forEach((name, i) => {
        const k = (i - (n - 1) / 2) * .72, p = V(at.x + hz * k, 0, at.z - hx * k);
        p.y = this.w.floorAt(p.x, p.z);
        this.put(name, p, V(p.x + hx, 0, p.z + hz), { eye: true, mood: 'happy' });
      });
      const y = T.y, d = (f, up, side = 0) => [at.x + hx * f + hz * side, y + up, at.z + hz * f - hx * side];
      const near = n ? 1.75 + n * .4 : 7;
      const path = curve([d(near, 1.52, .25), d(near + 1.1, 1.66, .3), d(near + 4.5, 2.6, .3), d(near + 12, 6.5, 0), d(near + 28, 14.5, -2), d(near + 46, 21, -5)]);
      const castle = V(0, 36, -36), face_ = V(at.x, y + (n ? 1.52 : 1.2), at.z);
      this.end = { path, castle };
      const hold = n ? .26 : .05;
      return (t, u) => {
        const e = still() ? ease((u - hold) / (1 - hold)) * .8 : ease((u - hold) / (1 - hold));
        path.getPointAt(clamp01(.012 * clamp01(u / hold) + .988 * Math.pow(e, 1.35)), this.pose.pos);
        this.pose.look.copy(face_).lerp(castle, .5 * ease(e / .9) * ease(e / .9)); this.pose.fov = mix(36, 46, ease(e * 1.6));
        this.lit = n && e < .5 ? V(this.pose.pos.x, y + 2.1, this.pose.pos.z) : null;
        // it does not stop: it drifts, for as long as anybody sits with it
        if (t > s.secs) { const k = Math.sin((t - s.secs) * .035) * 16; this.pose.pos.x += hz * k; this.pose.pos.z -= hx * k; }
      };
    },
    rest() {
      const hx = Math.sin(HOME), hz = Math.cos(HOME), T = EstateLayout.terrace;
      return (t) => {
        const k = Math.sin(t * .035) * 16;
        this.pose.pos.set(T.x + hx * 60 + hz * k, T.y + 26, T.z + hz * 60 - hx * k); this.pose.look.set(0, 36, -36); this.pose.fov = 46;
      };
    },
  };
  Outside.prototype.round = function (votes, only) {
    const names = this.o.players.map(p => p.name).filter(n => votes.some(v => v.by === n || v.to === n) || n === only);
    const T = EstateLayout.terrace, fire = V(T.x, T.y + 1.3, T.z), at = {};
    names.forEach((n, i) => {
      // open on the loch side, where the camera is
      const a = HOME + Math.PI + (i - (names.length - 1) / 2) * Math.min(1.05, 5.0 / Math.max(1, names.length));
      at[n] = a;
      this.put(n, this.by(a, 3.1), fire, { tag: !only, gaze: fire });
    });
    return at;
  };

  /* ================= the sound of it ================= */

  if (typeof AudioBus !== 'undefined' && AudioBus.define) {
    const noise = (ctx, len) => {
      const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const s = ctx.createBufferSource(); s.buffer = b; return s;
    };
    // the camera going past
    AudioBus.define('truth-whoosh', (ctx, dest, o = {}) => {
      const t = ctx.currentTime, len = o.secs || .7, s = noise(ctx, len), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'bandpass'; f.Q.value = .9;
      f.frequency.setValueAtTime(180, t); f.frequency.exponentialRampToValueAtTime(1500, t + len * .55); f.frequency.exponentialRampToValueAtTime(220, t + len);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.2, t + len * .5); g.gain.exponentialRampToValueAtTime(.0001, t + len);
      s.connect(f); f.connect(g); g.connect(dest); s.start(t);
    });
    // time stopping: everything falls an octave, and a glass rings in it
    AudioBus.define('truth-freeze', (ctx, dest) => {
      const t = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(34, t + .9);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.55, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + 1.7);
      o.connect(g); g.connect(dest); o.start(t); o.stop(t + 1.8);
      for (const [hz, v] of [[1318.5, .035], [1975.5, .022], [2793.8, .014]]) {
        const p = ctx.createOscillator(), q = ctx.createGain(); p.frequency.value = hz;
        q.gain.setValueAtTime(.0001, t); q.gain.exponentialRampToValueAtTime(v, t + .25); q.gain.exponentialRampToValueAtTime(.0001, t + 3.2);
        p.connect(q); q.connect(dest); p.start(t); p.stop(t + 3.3);
      }
    });
  }

  /* ================= playing it ================= */

  const sound = (name, o) => { try { if (typeof AudioBus !== 'undefined') AudioBus.play(name, o); } catch (e) { console.warn(e); } };
  // the same machines the films between rooms are worth showing on
  const wanted = () => typeof Vista !== 'undefined' && Vista.wanted('finale') && typeof Stage !== 'undefined' && typeof Figure !== 'undefined';

  let running = null;
  async function play(h, o) {
    const ui = o.ui, me = {}, seed = (o.seed | 0) || 1;
    const film = plan(h, o);
    if (film.length < 3) return false;
    running = me;
    let place = null, music = null, mine = false;
    // called off: the show has been left, or something else has the screen
    const off = () => running !== me || (mine && Scenes.active !== place);
    const over = () => off() || ui.skipped();
    // by the clock, not by counting ticks: a busy page's timers all run late, and they add up
    const until = async (t) => { for (let k; (k = t - Date.now()) > 0 && !over();) await new Promise(r => setTimeout(r, Math.min(50, k))); };
    const nap = (s) => until(Date.now() + s * 1000);
    const band = (fn) => { try { fn(); } catch (e) { console.warn('truth: music', e); } };
    try {
      const opts = { seed, players: o.players, traitors: Math.max(1, (h.traitors || []).length), sound,
        onBeam: (i) => { if (i % 3 === 0) sound('chalk'); if (!i) band(() => music && music.stinger('name', { at: 'now' })); },
        onFreeze: (s) => { sound('truth-freeze'); sound('held-breath', { secs: 1.2 }); band(() => music && music.stinger(s.shield ? 'shield-held' : 'murder-hit', { at: 'now' })); } };
      const lines = film.map((s, i) => (s.say && typeof ClaudiaLines !== 'undefined' ? ClaudiaLines.line(s.say[0], s.say[1], seed + i * 101) : ''));
      const ahead = (i) => { for (let k = i, n = 0; k < lines.length && n < 2; k++) if (lines[k]) { n++; if (Voice.prefetch) Voice.prefetch(lines[k]); } };
      ahead(0);
      let said = null;                              // what she is in the middle of, if anything
      ui.black(true, 300); await nap(.3);
      for (let i = 0; i < film.length && !over(); i++) {
        const s = film[i];
        if (!place || place.kind !== s.set) {
          if (place) { ui.black(true, 200); await nap(.22); if (over()) break; }
          const next = new (s.set === 'in' ? Inside : Outside)(opts);
          next.kind = s.set;
          mine = false;
          if (place) place.music = null;            // the band plays on across the cut
          place = next;
          Scenes.stop(); Screens.hideAll();
          Scenes.play(next, { after: new Promise(() => {}) });      // no gate: nobody else is waiting for it
          mine = true;
          Input.setMouseAim(false); Input.setTouchMode('off');
          Scenes.Cine.on(true); Scenes.Cine.bars(true);
          await Promise.race([Engine.drawn(), new Promise(r => setTimeout(r, 6000))]);
          if (over()) break;
          band(() => {
            const last = film.slice(i).every(x => x.set === 'out'), first = !music;
            if (first) music = Music.murder('deed', Music.sceneMusic('night', seed, o.day | 0));
            else if (last) { music.stop(2.4); music = Music.play('finale', { section: o.credits || 'creditsWin' }); }
          });
          place.music = music;
        }
        const t0 = Date.now();
        place.cut(s);
        ui.black(false, i ? 120 : 400);
        ui.card(s.card, s);
        if (i && s.kind !== 'traitor') sound('truth-whoosh', { secs: .4 });
        ahead(i + 1);
        /* She talks over the cuts and never holds one up: a line that would
           tread on the last one is not said. The end is worth waiting for. */
        const last = i === film.length - 1;
        if (last && said) await Promise.race([said, nap(1.5)]);
        if (lines[i] && !said && !over()) {
          const mine_ = said = Promise.resolve(Voice.say(lines[i], { speaker: 'Claudia', public: true })).catch(() => {}).then(() => { if (said === mine_) said = null; });
        }
        await until(t0 + (s.secs - .12) * 1000);
        if (last && said) await Promise.race([said, nap(3)]);
        if (over()) break;
        ui.card(null);
        await until(Math.max(t0 + s.secs * 1000, Date.now() + 60));
      }
      if (off()) return true;
      ui.card(null);
      if (ui.skipped()) {
        Voice.stop();
        if (place && mine && !(place.shot && place.shot.kind === 'closest')) place.cut({ kind: 'rest', secs: 1 });
        band(() => { if (music) music.stop(1.6); music = Music.play('finale', { section: o.credits || 'creditsWin' }); if (place) place.music = music; });
      }
      Voice.clear();
      Scenes.Cine.bars(false);
      return !!place;
    } catch (e) {
      console.warn('truth: the film could not be shown', e);
      if (running === me) { band(() => { if (music) music.stop(.8); }); try { Scenes.stop(); } catch (e2) { console.warn(e2); }
        // the cards that follow still have the band under them
        band(() => { Music.play('finale', { section: o.credits || 'creditsWin' }); }); }
      return false;
    } finally {
      if (running === me) running = null;
      ui.black(false, 300);
    }
  }

  return { plan, wanted, play, length, Inside, Outside, CAP, get playing() { return !!running; } };
})();

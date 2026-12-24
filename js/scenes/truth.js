/* ------------------------------------------------------------------
   truth.js — "What really happened", filmed where it happened.

   The end of the show is the truth, and this is it as pictures: the real
   castle, the real cast in the coats they chose, and a camera that was
   there all along. In through the front door in one take, up the turret
   stair and round the table the Traitors sat at; then day by day, the
   poison changing hands in the room it changed hands in, with time
   stopped and the camera walking round it; the slates as light thrown
   across the round table; the thought somebody took to bed; the door
   that was knocked on. Then the last fire, whoever got closest to the
   truth, and up and away over the loch.

     plan(h, o)   the edit. Pure: from the outcome's history (see
                  Session `historyOut`) to a list of shots, each with
                  how long it runs, what is written over it and what
                  Claudia says. `test/truth.test.js` holds it to the facts.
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

  const CAP = 112;                // seconds, before anybody has to talk slower
  const list = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);

  function plan(h, o = {}) {
    if (!h) return [];
    const you = o.you || null;
    const who = (n) => (n && you && n === you ? 'You' : n || 'somebody');
    const traitors = h.traitors || [], nights = h.nights || [];
    const role = {};
    for (const r of o.roles || []) role[r.name] = r;
    /* A recruit is a Traitor from the night they said yes, not before:
       a slate with their name on it the day before was simply wrong. */
    const since = {};
    for (const n of nights) if (n.offer && n.offer.accepted) since[n.offer.name] = (n.day | 0) + 1;
    const wasTraitor = (name, day) => traitors.indexOf(name) >= 0 && (since[name] || 0) <= day;
    const shots = [];
    const add = (kind, secs, x) => shots.push(Object.assign({ kind, secs, set: 'in' }, x));

    add('door', 5.4, { set: 'out', card: { kicker: 'The castle knows', title: 'WHAT REALLY HAPPENED', tone: 'open' }, say: ['historyOpen', {}] });
    add('flight', 7.4, { traitors });
    if (traitors.length) {
      traitors.forEach((name, i) => add('traitor', traitors.length > 2 ? 1.9 : 2.3, { name, traitors, i,
        card: { kicker: traitors.length > 1 ? 'A Traitor' : 'The Traitor', title: who(name).toUpperCase(), tone: 'traitor',
                lines: since[name] ? [(who(name) === 'You' ? 'You' : 'They') + ' said yes on night ' + since[name] + '.'] : [] },
        say: i ? null : ['truthTraitors', { names: list(traitors) }] }));
    } else add('nobody', 4.4, { card: { kicker: 'The Traitors were', title: 'NOBODY', tone: 'faithful', lines: ['There was never a Traitor in the castle.'] }, say: ['truthNobody', {}] });
    if (h.wise && h.wise.name) add('wise', 3.4, { name: h.wise.name, card: { kicker: 'Chosen on the hill', title: 'THE WISE ONE', tone: 'wise',
      lines: [who(h.wise.name) + ', chosen by ' + (h.wise.by ? who(h.wise.by) : 'the Traitors') + '.'] } });

    // who went, ballot by ballot: a ballot is over when the next one is not its revote
    const slates = (h.slates || []).filter(s => (s.votes || []).length);
    const gone = (o.banished || []).filter(b => !b.exposed);
    const left = gone.slice();
    const out = slates.map((s, i) => {
      const next = slates[i + 1];
      if (next && next.day === s.day && next.kind === s.kind && (next.round | 0) > (s.round | 0)) return null;
      const k = left.findIndex(b => (b.day | 0) === (s.day | 0));
      return k >= 0 ? left.splice(k, 1)[0].name : null;
    });
    const ballot = (s, i) => {
      const day = s.day | 0, fire = s.kind !== 'table', set = fire ? 'out' : 'in';
      const votes = s.votes.map(v => ({ by: v.voter, to: v.target, hit: wasTraitor(v.target, day) }));
      add('slates', 1.7 + 0.32 * votes.length + 0.9, { set, day, votes, card: {
        kicker: 'Day ' + (day + 1) + ' · ' + (fire ? 'the fire' : 'the round table') + (s.round ? ' · the revote' : ''),
        title: 'WHO WROTE WHO', tone: 'slate', chalk: true,
        lines: votes.map(v => ({ text: who(v.by) + ' → ' + who(v.to), hit: v.hit })) } });
      const name = out[i];
      if (!name) return;
      const guilty = role[name] ? role[name].role === 'traitor' : wasTraitor(name, day);
      add('banished', 2.9, { set, day, name, guilty, votes, card: { kicker: 'Banished', title: who(name).toUpperCase(),
        tone: guilty ? 'traitor' : 'faithful', lines: [guilty ? 'A Traitor.' : 'Faithful.'] },
        say: [guilty ? 'truthRight' : 'truthWrong', { name }] });
    };

    const days = new Set();
    for (const k of ['poisonings', 'slates', 'nights', 'thoughts']) for (const x of h[k] || []) days.add(x.day | 0);
    for (const d of [...days].sort((a, b) => a - b)) {
      const on = (x) => (x.day | 0) === d;
      for (const p of (h.poisonings || []).filter(on)) {
        if (!p.by) continue;
        const room = p.spot && p.spot.room, inRoom = room && typeof Chores !== 'undefined' ? ' in ' + Chores.roomName(room) : '';
        if (!p.target) {
          add('unused', 4.2, { day: d, name: p.by, card: { kicker: 'Day ' + (d + 1) + ' · in the castle', title: who(p.by).toUpperCase(), tone: 'traitor',
            lines: [who(p.by) + ' carried the poison, and never used it.'] }, say: ['truthUnused', { name: p.by }] });
          continue;
        }
        add('stalk', 2.5, { day: d, by: p.by, to: p.target, spot: p.spot || null,
          card: { kicker: 'Day ' + (d + 1) + (room ? ' · ' + inRoom.slice(4) : ' · in the castle'), title: '', tone: 'traitor', lines: [] } });
        add('poison', 5.0, { day: d, by: p.by, to: p.target, spot: p.spot || null, shield: !!p.shield,
          card: { kicker: 'The poison', title: who(p.by).toUpperCase() + ' → ' + who(p.target).toUpperCase(), tone: 'traitor',
            lines: [who(p.by) + ' slipped the poison to ' + (who(p.target) === 'You' ? 'you' : who(p.target)) + (p.shield ? '. The shield held.' : '.')] },
          say: [p.shield ? 'truthShield' : 'truthPoison', { name: p.target }] });
      }
      slates.forEach((s, i) => { if (on(s) && s.kind === 'table') ballot(s, i); });
      for (const t of (h.thoughts || []).filter(x => on(x) && x.name && x.text).slice(0, 2)) {
        add('thought', Math.min(6, 2.8 + t.text.length / 42), { day: d, name: t.name, card: {
          kicker: 'Night ' + (d + 1) + ' · what ' + (who(t.name) === 'You' ? 'you were' : t.name + ' was') + ' really thinking',
          title: '', tone: 'thought', lines: ['“' + t.text + '”'] } });
      }
      for (const n of nights.filter(on)) {
        const lines = [];
        if (n.carrier) lines.push(who(n.carrier) + ' would carry the poison next.');
        if (n.split) lines.push('They could not agree. The clock decided.');
        const by = (n.by || []).length ? n.by : traitors.filter(t => wasTraitor(t, d));
        if (lines.length && by.length) add('turret', 3.6, { day: d, by, alone: !!n.alone || by.length < 2, name: n.carrier || by[0], card: {
          kicker: 'Night ' + (d + 1) + (n.alone || by.length < 2 ? ' · alone, in the dark' : ' · the turret'), title: 'THE TRAITORS CHOSE', tone: 'traitor', lines } });
        if (n.offer && n.offer.name) add('offer', 4.4, { day: d, name: n.offer.name, yes: !!n.offer.accepted, card: {
          kicker: 'Night ' + (d + 1) + ' · a knock at the door', title: who(n.offer.name).toUpperCase(), tone: n.offer.accepted ? 'traitor' : 'faithful',
          lines: [n.offer.accepted ? 'Offered a seat, and took it.' : 'Offered a seat, and refused.'] },
          say: [n.offer.accepted ? 'truthOfferYes' : 'truthOfferNo', { name: n.offer.name }] });
      }
    }
    slates.forEach((s, i) => { if (s.kind !== 'table') ballot(s, i); });

    const close = (h.closest || []), first = close.map(c => c.by).filter((x, i, a) => x && a.indexOf(x) === i);
    add('closest', 8.4, { set: 'out', names: first.slice(0, 3), card: first.length
      ? { kicker: 'Closest to the truth', title: first.map(n => who(n).toUpperCase()).join(' & '), tone: 'faithful',
          lines: close.map(c => who(c.by) + ' wrote ' + who(c.traitor) + ' on day ' + ((c.day | 0) + 1) + '.') }
      : { kicker: 'Closest to the truth', title: 'NOBODY', tone: 'bad', lines: traitors.length ? ['Not one Faithful ever wrote a Traitor’s name.'] : [] },
      say: first.length ? ['closest', { name: list(first) }] : traitors.length ? ['closestNone', {}] : null });
    return trim(shots);
  }

  const length = (shots) => shots.reduce((n, s) => n + s.secs, 0);
  /* A long game is not a long film. What goes first is what matters
     least: second thoughts, then a night with nothing in it but a name,
     then every thought; and then everything runs a little quicker. The
     poison, the slates and the doors that were knocked on always stay. */
  function trim(shots) {
    const drop = (test) => {
      for (let i = shots.length - 1; i >= 0 && length(shots) > CAP; i--) if (test(shots[i], i)) shots.splice(i, 1);
    };
    drop((s, i) => s.kind === 'thought' && shots[i - 1] && shots[i - 1].kind === 'thought');
    drop(s => s.kind === 'turret');
    drop(s => s.kind === 'thought');
    const k = Math.max(0.72, Math.min(1, CAP / length(shots)));
    if (k < 1) for (const s of shots) s.secs *= k;
    return shots;
  }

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
        if (u > 0 && !b.rung) { b.rung = true; if (this.o.onBeam) this.o.onBeam(); }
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
      const make = this.SHOTS[shot.kind] || this.SHOTS.rest;
      this.frame = make.call(this, shot);
      this.step(0);
    }

    step(dt) {
      this.t += dt; this.at += dt;
      const p = this.pose;
      p.roll = 0;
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
       lets it be at every bearing, and never through a wall. */
    ring(x, z, most, axis = 0, way = 1) {
      const N = 60, d = [];
      for (let i = 0; i < N; i++) d.push(Math.max(.75, Math.min(most, this.reach(x, z, i / N * TAU, most + .2) - .05)));
      const win = (a, f) => a.map((_, i) => f([-3, -2, -1, 0, 1, 2, 3].map(k => a[(i + k + N) % N])));
      const low = win(d, v => Math.min(...v)), r = win(low, v => v.reduce((p, q) => p + q, 0) / v.length);
      const at = (a) => { const u = ((a / TAU % 1) + 1) % 1 * N, i = Math.floor(u); return mix(r[i % N], r[(i + 1) % N], u - i); };
      // the widest stretch of it
      let best = null;
      for (const span of [170, 120, 80, 45]) {
        for (let i = 0; i < N; i++) {
          let min = 9, sum = 0;
          for (let k = 0; k <= 8; k++) { const v = at(i / N * TAU + k / 8 * span * D2R); min = Math.min(min, v); sum += v / 9; }
          // it comes to rest side-on to them, so that neither hides the other
          const rest = i / N * TAU + (way > 0 ? span * D2R : 0);
          const s = min + sum * .3 + span / 400 + .9 * Math.abs(Math.sin(rest - axis));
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

  // somebody's face, and a little to one side of it, which is where a face goes in a frame
  function face(pose, f, side, dy = 0) {
    Figure.headAt(f, pose.look); pose.look.y += .06 + dy;
    const ax = pose.look.x - pose.pos.x, az = pose.look.z - pose.pos.z, n = Math.hypot(ax, az) || 1;
    pose.look.x += -az / n * side; pose.look.z += ax / n * side;
  }

  Inside.prototype.SHOTS = {
    /* In at the front door and through the house in one breath: the
       hall, the round table, up the stair, and the turret door opens. */
    flight(s) {
      const path = curve([[0, 2.7, 17.2], [0, 2.3, 12], [0, 1.95, 6], [0, 1.9, 2.2], [.3, 2.15, -1.5], [.5, 2.35, -6], [.1, 2.0, -11.2],
                          [0, 2.5, -14.2], [0, 4.6, -16.6], [0, 5.0, -18.2], [.25, 5.15, -19.3]]);
      const aim = V(0, TURRET.y + 1.0, TURRET.z), a = V(), b = V();
      s.traitors.slice(0, this.plot.length).forEach((n, i) => this.sitPlot(n, i, { mood: 'smug' }));
      let opened = false;
      return (t, u) => {
        const e = mix(u, ease(u), .55);
        path.getPointAt(e, a); path.getPointAt(Math.min(1, e + .1), b);
        this.pose.pos.copy(this.P(a.x, a.y, a.z));
        if (e > .9) b.lerp(aim, ease((e - .9) / .1));
        b.lerp(aim, ease((e - .68) / .3));
        this.pose.look.copy(this.P(b.x, b.y, b.z));
        this.pose.fov = mix(74, 52, ease((e - .75) / .25));
        this.pose.roll = .05 * Math.sin(e * 9);
        if (!opened && e > .6) { opened = true; this.land.setDoor('turret', false); if (this.o.sound) this.o.sound('door-open'); }
      };
    },
    traitor(s) {
      s.traitors.slice(0, this.plot.length).forEach((n, i) => this.sitPlot(n, i, { mood: 'smug', eye: n === s.name }));
      return this.acrossPlot(s.name, s.i % 2 ? -1 : 1, () => 'smirk');
    },
    // a table laid for people who never came
    nobody() {
      return (t, u) => {
        const a = .6 + u * 1.1;
        this.pose.pos.copy(this.P(TURRET.x + Math.sin(a) * 2.7, TURRET.y + 2.5 - u * .7, TURRET.z + Math.cos(a) * 2.7));
        this.pose.look.copy(this.P(TURRET.x, TURRET.y + .8, TURRET.z)); this.pose.fov = 46;
      };
    },
    wise(s) {
      const at = this.floor(0, 11.4), f = this.put(s.name, at, this.floor(0, 16), { eye: true, mood: 'calm' });
      this.gleam.color.set(GOLD);
      return (t, u) => {
        const a = mix(-.5, .55, ease(u)), r = mix(3.3, 2.0, ease(u));
        this.pose.pos.set(at.x + Math.sin(a) * r, mix(.55, 1.35, ease(u)), at.z + Math.cos(a) * r);
        if (f) face(this.pose, f, 0, mix(-.15, -.05, u)); this.pose.fov = 40;
        this.land.setLevel(.62);
        this.gleam.position.set(at.x + .5, 2.5, at.z + 1.1); this.gleam.intensity = 5 * ease(t / .7);
      };
    },
    /* They have their back to it. It comes up the room behind them, out
       of the dark, and it is somebody they had breakfast with. */
    stalk(s) {
      const S = this.stand(s.spot, s.day * 7 + 3), dx = Math.sin(S.line.a), dz = Math.cos(S.line.a);
      const from = Math.max(1.6, Math.min(S.line.back, 3.4)), cam = Math.max(.95, Math.min(S.line.front, 1.55));
      const T = this.floor(S.x, S.z);
      const to = this.put(s.to, T, V(T.x - dx, 0, T.z - dz), { mood: 'happy', gaze: V(T.x - dx * 2 - dz * .8, .9, T.z - dz * 2 + dx * .8) });
      const by = this.put(s.by, V(T.x + dx * from, T.y, T.z + dz * from), T, { gaze: V(T.x, 1.5, T.z), mood: 'smug' });
      const pace = Math.min(1.25, (from - .8) / Math.max(.8, s.secs - .3));
      return (t, u, dt) => {
        const d = Math.max(.8, from - pace * t);
        if (by) { by.position.set(T.x + dx * d + dz * .28, T.y, T.z + dz * d - dx * .28); Figure.setLocomotion(by, d > .81 ? pace : 0, 0); }
        const side = mix(.62, .4, u);
        this.pose.pos.set(T.x - dx * cam + dz * side, 1.48, T.z - dz * cam - dx * side);
        // the lens finds the victim first, then what is behind them
        if (to) face(this.pose, to, -.12);
        if (by) { const b = V(); Figure.headAt(by, b); this.pose.look.lerp(b, .5 * ease((t - .5) / 1.2)); }
        this.pose.fov = mix(47, 41, u);
        this.land.setLevel(mix(.85, .55, u));
        this.key.position.copy(this.pose.pos); this.key.position.y += .5; this.key.intensity = 1.5;
      };
    },
    /* Hand to hand, and then time stops, and the camera goes for a walk
       round the moment nobody in the castle saw. */
    poison(s) {
      const S = this.stand(s.spot, s.day * 7 + 3), dx = Math.sin(S.line.a), dz = Math.cos(S.line.a), T = this.floor(S.x, S.z);
      const A = V(T.x + dx * .43, T.y, T.z + dz * .43), B = V(T.x - dx * .43, T.y, T.z - dz * .43), M = V(T.x, T.y + 1.12, T.z);
      const by = this.put(s.by, A, B, { mood: 'smug', gaze: V(B.x, 1.55, B.z) });
      const to = this.put(s.to, B, A, { mood: 'happy', gaze: V(A.x, 1.55, A.z) });
      const way = s.day % 2 ? -1 : 1, ring = this.ring(S.x, S.z, 2.0, S.line.a, way), hand = V();
      let handed = false, stopped = false;
      return (t, u) => {
        if (!handed && t > .05) { handed = true; if (by) Figure.act(by, 'handover', { target: M }); if (to) Figure.act(to, 'handover', { target: M }); }
        const f = ease((t - .72) / .22), end = ease((t - (s.secs - .5)) / .3);
        this.scale = still() ? 1 - .97 * f : Math.max(.012, 1 - f + end * .6);
        if (!stopped && t > .74) { stopped = true; if (this.o.onFreeze) this.o.onFreeze(s); }
        const turn = still() ? .25 : 1, w = ease((t - .35) / (s.secs - .6)) * turn;
        const a = way > 0 ? ring.from + ring.span * w : ring.from + ring.span * (1 - w);
        const r = ring.at(a) * mix(1, .82, w);
        this.pose.pos.set(T.x + Math.sin(a) * r, T.y + mix(1.5, 1.22, ease(w * 1.3)), T.z + Math.cos(a) * r);
        this.pose.look.set(M.x, M.y + mix(.2, .12, w), M.z); this.pose.fov = mix(52, 44, w) + Math.max(0, 1.5 - r) * 14;
        this.pose.roll = .04 * Math.sin(w * Math.PI) * way;
        if (by) Figure.handAt(by, hand);
        if (hand.lengthSq() === 0) hand.copy(M);
        this.venom(hand, .25 + .75 * f, w * 5);
        this.land.setLevel(mix(.8, .34, f));
        this.gleam.position.set(hand.x, hand.y + .05, hand.z); this.gleam.intensity = .5 + 3.2 * f;
        this.key.position.copy(this.pose.pos); this.key.position.y += .45; this.key.intensity = mix(1.4, 1.0, f);
        if (s.shield) {
          const k = ease((t - 1.5) / .5);
          this.ward.position.set(B.x, 1.0, B.z); this.ward.scale.setScalar(mix(.2, .9, out3((t - 1.5) / .6))); this.ward.rotation.y = this.t * .5;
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
        const go = Math.min(t, 2.3), x = from - .95 * go + .1 * go * go * .5;
        if (f) { f.position.copy(this.floor(x, 13.5)); Figure.setLocomotion(f, t < 2.3 ? .85 : 0, 0); Figure.setHolding(f, t > 1.5); if (t > 1.6) { Figure.handAt(f, hand); f.userData.gaze = hand; } }
        const d = mix(2.7, 1.45, ease(u));
        this.pose.pos.copy(this.P(x - d, 1.5, 13.5 + .5)); if (f) face(this.pose, f, .12); this.pose.fov = 40;
        this.land.setLevel(.55);
        if (f) { Figure.handAt(f, hand); this.venom(hand, ease((t - 1.4) / .7), t); this.gleam.position.copy(hand); this.gleam.intensity = .5 * ease((t - 1.4) / .7); }
        this.key.position.copy(this.pose.pos); this.key.position.y += .4; this.key.intensity = 1.1;
      };
    },
    /* From up among the candles, looking straight down on it: every
       slate a line of light, one after another, and the table turning. */
    slates(s) {
      const sat = this.sitTable(s.votes);
      const up = (n) => { const f = this.fig(n); return f && V(f.position.x * 1, 1.28, f.position.z); };
      s.votes.forEach((v, i) => { const a = up(v.by), b = up(v.to); if (a && b) this.beam(a, b, v.hit ? GOLD : BLOOD, 1.0 + i * .32); });
      const spin = still() ? .1 : .62, a0 = s.day * 1.3;
      return (t, u) => {
        const e = ease(u), a = a0 + spin * u, r = mix(.7, 3.1, ease((u - .15) / .85)), y = mix(5.5, 4.3, e);
        this.pose.pos.copy(this.P(TABLE.x + Math.sin(a) * r, y, TABLE.z + Math.cos(a) * r));
        this.pose.look.copy(this.P(TABLE.x, .85, TABLE.z)); this.pose.fov = mix(74, 66, e);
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
        if (!acted && t > .35 && f) { acted = true; Figure.act(f, s.guilty ? 'smirk' : 'headDown'); }
        this.land.setLevel(mix(.85, .55, ease(t / .8)));
        this.key.color.set(s.guilty ? '#ff9a8c' : '#ffd9ae'); this.key.position.copy(this.pose.pos); this.key.position.y += .35; this.key.intensity = 2.4;
      };
    },
    // in bed, or should be
    thought(s) {
      const B = this.bedroom(s.name), at = this.floor(B.cx + .25, (B.r.z0 + B.r.z1) / 2 + B.dir * .1), door = this.floor(B.cx, B.door);
      const f = this.put(s.name, at, door, { mood: 'nervous', gaze: V(at.x + 1.6, .7, at.z + B.dir * 1.6) });
      return (t, u) => {
        const r = mix(1.42, .98, ease(u));
        this.pose.pos.set(at.x + mix(-.42, -.18, u), 1.5, at.z + B.dir * r); if (f) face(this.pose, f, -.1); this.pose.fov = 40;
        if (f && t > s.secs * .55) f.userData.eye = true;
        this.land.setLevel(.5);
        this.key.position.set(at.x + .7, 1.75, at.z + B.dir * .95); this.key.intensity = 1.2;
      };
    },
    /* The turret, from table height, past the bottle. */
    turret(s) {
      if (s.alone) {
        const B = this.bedroom(s.name), at = this.floor(B.cx + .25, (B.r.z0 + B.r.z1) / 2 + B.dir * .1), hand = V();
        const f = this.put(s.name, at, this.floor(B.cx, B.door), { mood: 'smug' });
        if (f) Figure.setHolding(f, true);
        return (t, u) => {
          this.pose.pos.set(at.x + mix(.85, .5, ease(u)), mix(1.25, 1.42, u), at.z + B.dir * 1.3); if (f) face(this.pose, f, .08, -.12); this.pose.fov = 46;
          if (f) { Figure.handAt(f, hand); f.userData.gaze = hand; this.venom(hand, ease(t / .8), t); this.gleam.position.copy(hand); this.gleam.intensity = .5 * ease(t / .8); }
          this.land.setLevel(.42); this.key.position.copy(this.pose.pos); this.key.intensity = .7;
        };
      }
      s.by.slice(0, this.plot.length).forEach((n, i) => this.sitPlot(n, i, { gaze: this.P(TURRET.x, TURRET.y + 1.0, TURRET.z) }));
      const f = this.fig(s.name), bottle = this.P(TURRET.x + .3, TURRET.y + .86, TURRET.z - .18);
      if (f) Figure.act(f, 'leanIn');
      const base = f && f.visible ? Math.atan2(f.position.x - bottle.x, f.position.z - bottle.z) + Math.PI : 0;
      return (t, u) => {
        const a = base + mix(-.55, .4, ease(u)), r = mix(.62, .8, u);
        this.pose.pos.set(bottle.x + Math.sin(a) * r, TURRET.y + mix(1.02, 1.3, ease(u)), bottle.z + Math.cos(a) * r);
        this.pose.look.copy(bottle);
        if (f && f.visible) { const h = Figure.headAt(f, V()); h.y -= .1; this.pose.look.lerp(h, mix(.25, .85, ease((t - .4) / 1.6))); }
        this.pose.fov = 50;
        this.halo.position.copy(bottle); this.halo.scale.setScalar(.4); this.halo.material.opacity = .5;
        this.gleam.position.copy(bottle); this.gleam.position.y += .1; this.gleam.intensity = .4;
        this.land.setLevel(.55);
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
        if (!opened && t > .75) { opened = true; this.land.setDoor(B.id, false); if (this.o.sound) this.o.sound('door-open'); }
        if (!answered && t > 2.2 && f) { answered = true; Figure.act(f, s.yes ? 'nod' : 'shake'); if (s.yes) Figure.setMood(f, 'smug'); }
        const e = ease((t - .9) / (s.secs - 1.2));
        this.pose.pos.set(hall.x - .25 + .2 * e, 1.52, mix(B.door + this.off.z + B.dir * 2.05, B.door + this.off.z - B.dir * .1, e));
        this.pose.look.set(at.x, 1.45, at.z); if (f) face(this.pose, f, 0); this.pose.fov = mix(48, 42, e);
        this.land.setLevel(.6);
        const k = ease((t - 2.3) / .6);
        this.key.position.set(this.pose.pos.x, 1.9, this.pose.pos.z); this.key.intensity = 1.3 * ease((t - .8) / .6);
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
        if (!acted && t > .3 && f) { acted = true; Figure.act(f, act()); }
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
    // up the drive at a run, and the door does not open so much as give way
    door(s) {
      const path = curve([[3.2, 31, 19], [2.2, 28.4, 12], [1, 25.6, 3], [0, 24.3, -8], [0, 24.1, -21]]), look = curve([[0, 33, -36], [0, 31, -34], [0, 27, -32], [0, 25.4, -32]]);
      return (t, u) => {
        const e = still() ? u * .5 : mix(u, u * u, .7);
        path.getPointAt(clamp01(e), this.pose.pos); look.getPoint(clamp01(e), this.pose.look); this.pose.fov = mix(52, 62, e);
      };
    },
    slates(s) {
      const names = this.round(s.votes);
      const up = (n) => { const f = this.fig(n); return f && V(f.position.x, f.position.y + 1.42, f.position.z); };
      s.votes.forEach((v, i) => { const a = up(v.by), b = up(v.to); if (a && b) this.beam(a, b, v.hit ? GOLD : BLOOD, 1.0 + i * .32); });
      const T = EstateLayout.terrace; void names;
      return (t, u) => {
        const a = HOME + mix(-.5, still() ? -.3 : .75, ease(u)), r = mix(8.2, 6.4, ease(u));
        this.pose.pos.set(T.x + Math.sin(a) * r, T.y + mix(6.6, 4.7, ease(u)), T.z + Math.cos(a) * r);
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
        if (!acted && t > .35 && f) { acted = true; Figure.act(f, s.guilty ? 'smirk' : 'headDown'); }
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
      const path = curve([d(near, 1.52, .25), d(near + 1.1, 1.9, .3), d(near + 4.5, 7, .4), d(near + 13, 17, 0), d(near + 36, 25, -4), d(near + 66, 29, -10)]);
      const castle = V(0, 36, -36), face_ = V(at.x, y + (n ? 1.52 : 1.2), at.z);
      this.end = { path, castle };
      const hold = n ? .26 : .05;
      return (t, u) => {
        const e = still() ? ease((u - hold) / (1 - hold)) * .8 : ease((u - hold) / (1 - hold));
        path.getPointAt(clamp01(.012 * clamp01(u / hold) + .988 * Math.pow(e, 1.35)), this.pose.pos);
        this.pose.look.copy(face_).lerp(castle, ease((e - .2) / .6)); this.pose.fov = mix(36, 46, ease(e * 1.6));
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
    const nap = async (s) => { for (let k = s; k > 0 && !over(); k -= .05) await new Promise(r => setTimeout(r, Math.min(.05, k) * 1000)); };
    const band = (fn) => { try { fn(); } catch (e) { console.warn('truth: music', e); } };
    try {
      const opts = { seed, players: o.players, traitors: Math.max(1, (h.traitors || []).length), sound,
        onBeam: () => { sound('chalk'); band(() => music && music.stinger('name', { at: 'now' })); },
        onFreeze: (s) => { sound('truth-freeze'); sound('held-breath', { secs: 3 }); band(() => music && music.stinger(s.shield ? 'shield-held' : 'murder-hit', { at: 'now' })); } };
      const lines = film.map((s, i) => (s.say && typeof ClaudiaLines !== 'undefined' ? ClaudiaLines.line(s.say[0], s.say[1], seed + i * 101) : ''));
      const ahead = (i) => { for (let k = i, n = 0; k < lines.length && n < 2; k++) if (lines[k]) { n++; if (Voice.prefetch) Voice.prefetch(lines[k]); } };
      ahead(0);
      ui.black(true, 450); await nap(.5);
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
            if (first) music = Music.murder('conclave', Music.sceneMusic('night', seed, o.day | 0));
            else if (last) { music.stop(2.4); music = Music.play('finale', { section: o.credits || 'creditsWin' }); }
          });
          place.music = music;
        }
        place.cut(s);
        ui.black(false, i ? 160 : 700);
        ui.card(s.card, s);
        if (i && s.kind !== 'traitor') sound('truth-whoosh', { secs: s.kind === 'flight' ? 1.4 : .6 });
        ahead(i + 1);
        const t0 = Date.now();
        let said = Promise.resolve();
        if (lines[i]) said = nap(.45).then(() => (over() ? null : Voice.say(lines[i], { speaker: 'Claudia', public: true })));
        await nap(Math.max(.2, s.secs - .28));
        // she is not cut off, and she does not hold the film up for long
        await Promise.race([said.catch(() => {}), nap(3.2)]);
        if (over()) break;
        ui.card(null);
        await nap(Math.max(.12, Math.min(.28, s.secs - (Date.now() - t0) / 1000)));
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

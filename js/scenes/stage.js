/* ------------------------------------------------------------------
   stage.js — the estate and the castle, dressed for each scene.

   The welcome and the fire happen outside on the estate; the round
   table, breakfast, the turret and the bedrooms happen inside the
   castle (`room`). Either way a scene gets the same thing: a world with
   its focus at the origin, Claudia standing 3.4 m to the north of it,
   the contestants seated or standing round it, and a camera.

   Dressings: `none` (standing in an arc), `fire`, `boats` (the landing on
   the loch, see shore.js), `table` (the round
   table, a full ring of chairs), `breakfast` (the long table),
   `conclave` (the Traitors' small table in the turret), `bedroom`.

   It also owns the first-person controller shared by all three scenes.
   The player owns the view throughout dialogue. The one exception is
   the pouch throw at the fire, where the finale explicitly hands the
   camera to this stage for a short scripted shot and then gives it back.
------------------------------------------------------------------ */
const Stage = (() => {

  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  /* The three times of day the show uses, and what each one does to the
     hill. `sea` is forced calm everywhere: this is a loch. */
  const HOURS = {
    // a bright Highland afternoon: the welcome, and every day after it
    golden: { time: 'noon',  wind: 0.42, moteColour: '#fff6d0' },
    dusk:   { time: 'dusk',  wind: 0.30, moteColour: '#ffd9a0' },
    night:  { time: 'night', wind: 0.22, moteColour: '#9fc6ff' },
  };

  function build(opts = {}) {
    const o = Object.assign({
      seed: 1, hour: 'golden', dress: 'none', players: [],
    }, opts);

    const hour = HOURS[o.hour] || HOURS.golden;
    const rng = U.makeRng(((o.seed ^ 0x1d0c) >>> 0) || 1);
    const indoors = !!o.room && typeof CastleInterior !== 'undefined';

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(46, 1, 0.3, 24000);
    scene.add(camera);

    let land;
    if (indoors) {
      // The house positions the estate and sky relative to the selected room.
      // Scene seeds change each day, while the trees and grounds stay put.
      land = CastleInterior.build(scene, { seed: Session.state?.seed || o.seed, room: o.room, hour: o.hour,
                                           weather: o.weather, late: o.late });
      // Keep the windowsills close and the ridges and stars in range.
      camera.near = 0.1; camera.far = 12000; camera.updateProjectionMatrix();
    } else {
      // weather before sky, always: the haze on the far peaks is baked
      // into vertex colours against the fog colour of the hour
      // 'glass' is the calmest the sea kit has, which for a loch in the
      // evening is still slightly too much water; the highland kit dials
      // it down again after Water.build
      const cond = { time: hour.time, sea: 'glass', wind: rng() * 6.283 };
      const applied = Conditions.apply(cond);
      Estate.light(scene, hour.time, o.weather, o.seed);

      land = Estate.build(scene, {
        seed: o.seed, location: o.location || (o.dress === 'fire' ? 'fire' : o.dress === 'boats' ? 'boats' : 'welcome'),
        moteColor: hour.moteColour,
        /* The castle over the water lights its windows at the same hour
           the hill puts its fire out, which is the one thing that makes
           three dressings of one place read as one evening passing. */
        night: o.hour === 'night',
        evening: o.hour === 'dusk',
      });
      /* Order matters twice here. `Water.build` inside the highland kit
         resets the sea to its defaults, so the hour's palette has to be
         reapplied after it — and `apply` brings the *sea state* back with
         the palette, so the loch has to be calmed again after that. */
      Water.setSeaState({ swell: 0.17, chop: 0.12, wind: cond.wind });
      land.setWind(Math.cos(cond.wind), Math.sin(cond.wind), hour.wind);
      const wFog = applied.time.waterFog;
      Water.setFog(wFog.near * 1.3, wFog.far * 1.6, Sky.PALETTE.fog);
    }

    const wetOut = !indoors && (o.weather === 'rain' || o.weather === 'storm') && typeof Weather !== 'undefined' && Weather.rain;
    const rainFx = wetOut ? Weather.rain(o.hour === 'night'
      ? { color: '#8e9cb4', opacity: 0.3 } : { color: '#c4cfdc', opacity: 0.34 }) : null;
    if (rainFx) scene.add(rainFx.object);

    if (o.ceremony) {
      // The gravel and stone paving sit just above the landscape mesh.
      const ground = land.heightAt;
      land.heightAt = (x,z) => ground(x,z) + 0.13 * (1-U.smoothstep(6,8,Math.hypot(x,z+3.4)));
    }
    const summitY = land.heightAt(0, 0);
    // no car: the show starts with everybody already on the hill (only a scene that asks for one gets it)
    const parkedCar = !indoors && o.dress === 'none' && o.car ? EstateCar.build(o.players) : null;
    if (parkedCar) { parkedCar.pose(land.road.sample(0)); scene.add(parkedCar.group); }
    const seatedDress = o.dress === 'table' || o.dress === 'breakfast' || o.dress === 'conclave';

    /* ---------------- the cast ---------------- */

    /* Claudia stands slightly off the summit and downhill of the others,
       so the camera looking at her also looks out over the glen behind
       her. Every framing in every scene depends on that. */
    const claudia = Figure.build({ palette: 'claudia', height: 1.74, hair: 'long' });
    const cPos = o.ceremony ? Ceremony.centre() : o.dress === 'boats' ? Shore.spotFor((o.boats || []).length) : V(0, 0, -3.4);
    // For a private visit, her usual entrance ends just inside this door.
    const entrance = o.claudiaAtDoor && land.doorAt(o.room);
    if (entrance) cPos.copy(entrance).setLength(entrance.length() - 0.85);
    cPos.y = land.heightAt(cPos.x, cPos.z);
    claudia.position.copy(cPos);
    claudia.rotation.y = 0;
    claudia.visible = o.claudia !== false;
    EstateMaterials.fabric(claudia);
    scene.add(claudia);

    /* Is this one of your fellow Traitors? Only ever true on a Traitor's
       own screen, and not on the hill before Claudia has said it. */
    const fellowTraitor = (id) => {
      try {
        if (typeof Session === 'undefined' || !Session.state || Session.state.phase === 'hill') return false;
        if (!Session.myRole || Session.myRole() !== 'traitor') return false;
        const mine = Session.myPrivate && Session.myPrivate();
        return !!(mine && (mine.partners || []).indexOf(id) >= 0);
      } catch (e) { return false; }
    };
    // the players: in an arc facing her, or round whatever table this is
    const figures = [];
    const seats = [];
    let mySeat = null;
    const n = Math.max(1, o.players.length);
    const layout = seatLayout(o.ceremony ? 'welcome' : o.dress, n, cPos, indoors);
    // close enough to reach the table, far enough back from a fire
    const ring = layout.ring;
    for (let i = 0; i < o.players.length; i++) {
      const p = o.players[i];
      const spot = layout.at(i);
      const x = spot.x, z = spot.z, a = spot.a;
      const y = land.heightAt(x, z);
      const seat = { id: p.id, pos: V(x, y, z), angle: a, local: !!p.local,
                     home: V(x, y, z), face: spot.face };
      seats.push(seat);
      // The local contestant is the camera. Claudia and everybody else
      // are the people visible in first person.
      if (p.local) {
        mySeat = seat;
        // At the table the camera leaves our seat during the slates
        // and the walk out. Only those shots need our own figure.
        if (o.dress !== 'table' && o.dress !== 'boats') { figures.push(null); continue; }
      }
      /* How they dressed, which everybody agreed on in the lobby. A
         player who somehow arrived without a look still has to be
         somebody, so the old seat-derived palette is the fallback. */
      const fig = p.look
        ? Figure.build({ look: p.look, long: false })
        : Figure.build({ palette: Figure.paletteFor(p.seat),
                         height: 1.70 + (p.seat % 3) * 0.04,
                         hair: p.seat % 2 ? 'short' : 'bun', long: false });
      EstateMaterials.fabric(fig);
      fig.position.set(x, y, z);
      const facing = spot.face || cPos;
      fig.rotation.y = Math.atan2(facing.x - x, facing.z - z);
      fig.userData.playerId = p.id;
      fig.userData.local = !!p.local;
      // at a table the hands rest on it; anywhere else, in the lap
      fig.userData.seatOpts = { table: o.dress === 'table' || o.dress === 'breakfast' };
      if (o.seated && seatedDress) Figure.setSeated(fig, true, { instant: true });
      scene.add(fig);
      /* Two other people, arranged in an arc, in the coats they chose
         in a dressing room half an hour ago. The whole of the round
         table is an argument about which of them did something, and it
         is not worth having if you cannot tell them apart — so the
         name goes over the head here as well.
         Close range, because nobody in this scene is more than five
         metres away and a label at forty would be a label on the loch. */
      const look = p.look ? Look.resolve(p.look) : null;
      const tag = Nametag.make(p.name || 'Player',
        { accent: look ? look.accent : '#f2c14e', near: 14, far: 40, traitor: fellowTraitor(p.id) });
      scene.add(tag);
      fig.userData.tag = tag;
      figures.push(fig);
    }

    /* ---------------- dressing ---------------- */

    const props = new THREE.Group();
    scene.add(props);
    const tableEnd = longTableEnd(o.dress === 'breakfast' ? seats : []);
    const ceremony = o.ceremony ? Ceremony.build(props, cPos, seats) : null;
    let fire = null, table = null;

    if (o.dress === 'table') table = buildTable(land, props, seats, indoors);
    if (o.dress === 'breakfast') table = buildLongTable(land, props, seats);
    if (o.dress === 'conclave') table = buildConclave(land, props, seats);
    if (o.dress === 'fire') fire = buildFirePit(land, props);
    // the landing brings its own fire: the beacon answers a role as the pit does
    const shore = o.dress === 'boats' ? Shore.build(props, { boats: o.boats, seed: o.seed, ground: land.heightAt }) : null;
    if (shore) { fire = shore.fire; fire.userData.want = 1; }

    /* A free walk round the house wants the house furnished: the round
       table in its chamber and the long table in the great hall, each
       in its own room and solid to walk into. */
    if (o.furnish && indoors && typeof CastleLayout !== 'undefined') {
      const kit = [['round', 'table', buildTable, 2.7, 2.7], ['great', 'breakfast', buildLongTable, 1.45, 4.3]];
      for (const [room, dress, make, hx, hz] of kit) {
        if (room === o.room) continue;
        const lay = seatLayout(dress, 8, V(0, 0, -3.4), true);
        const fake = Array.from({ length: 8 }, (_, i) => {
          const sp = lay.at(i);
          return { pos: V(sp.x, 0, sp.z), face: sp.face };
        });
        const g = make(land, props, fake, true);
        const f = CastleLayout.FOCUS[room];
        const w = land.toWorld(f.x, f.z);
        g.position.x += w.x; g.position.z += w.z;
        const cz = room === 'great' ? 0.85 : 0;
        if (land.solid) land.solid.push({ x0: f.x - hx, x1: f.x + hx, z0: f.z + cz - hz, z1: f.z + cz + hz });
      }
    }

    /* ---------------- first-person camera ---------------- */

    const spawn = mySeat ? mySeat.pos.clone()
      : (indoors && land.roomAnchor ? land.roomAnchor(o.room).setY(land.heightAt(0, 0)) : V(0, summitY, 4.2));
    const toClaudiaX = cPos.x - spawn.x, toClaudiaZ = cPos.z - spawn.z;
    const lookAtFirst = mySeat && mySeat.face && seatedDress
      ? Math.atan2(-(mySeat.face.x - spawn.x), -(mySeat.face.z - spawn.z))
      : Math.atan2(-toClaudiaX, -toClaudiaZ);
    const firstPerson = {
      pos: spawn,
      vel: V(0, 0, 0),
      yaw: lookAtFirst,
      pitch: ceremony ? -0.085 : 0,
      bob: 0,
      controls: true,
      // seated at a table you can look round, but you cannot walk off
      walk: !(o.seated && seatedDress),
      eye: o.seated && seatedDress ? 1.22 : 1.62,
    };
    camera.fov = 64;
    camera.rotation.order = 'YXZ';
    Input.setMouseAim(true);
    Input.setTouchMode('walk');
    const controlHint = document.getElementById('stage-hint');
    const paintHint = () => {
      if (controlHint) controlHint.classList.toggle('on',
        firstPerson.controls && !Input.aimReady);
    };
    const offLock = Input.onLockChange(paintHint);
    paintHint();

    /* Eye height, and how far out the props reach. At the table
       everybody is sitting down, so a camera at standing height is
       looking at the scene from where nobody is; and a lens closer to
       the middle than `PROP_R` is inside the candles or inside the
       fire, which is the difference between an intimate shot and a
       wall of wax. Every framing below is checked against both. */
    const EYE = seatedDress ? 1.22 : 1.60;
    const PROP_R = shore ? 0 : o.dress === 'fire' ? 2.05 : o.dress === 'conclave' ? 1.0
                 : o.dress === 'table' && table ? table.userData.radius + 0.3 : 1.85;

    /* Named shots are staging references during ordinary dialogue. They
       only move the camera while the finale has explicitly entered its
       pouch-to-fire cinematic. */
    function overYou(look, fov, out = 1.25, side = 0.55) {
      if (!mySeat) {
        return { pos: V(0.2, summitY + EYE + 0.34, ring + 2.4), look, fov, speed: 1.3 };
      }
      const len = Math.hypot(mySeat.pos.x, mySeat.pos.z) || 1;
      const ox = mySeat.pos.x / len, oz = mySeat.pos.z / len;
      return {
        pos: V(mySeat.pos.x + ox * out - oz * side,
               mySeat.pos.y + EYE + 0.34,
               mySeat.pos.z + oz * out + ox * side),
        look, fov, speed: 1.3,
      };
    }

    // where the other players are, averaged, at head height
    function othersAt() {
      const others = seats.filter(st => !st.local);
      if (!others.length) return V(0, summitY + EYE, 0);
      const v = V(0, 0, 0);
      others.forEach(st => v.add(st.pos));
      v.multiplyScalar(1 / others.length);
      v.y += o.dress === 'table' ? 1.02 : 1.42;
      return v;
    }

    // a big welcome stands further out from her, and the lens stays behind it
    const stepBack = o.ceremony ? Math.max(0, ring - 3.75) : 0;
    const SHOTS = {
      // low in the grass, looking up the hill at her
      handover: () => ({pos: firstPerson.pos.clone().add(V(0, firstPerson.eye, 0)), look: cPos.clone().add(V(0,1.52,0)), fov:64, speed:2}),
      estate: () => ({pos: V(65,64,95),look: V(8,24,0),fov:55,speed:.45}),
      castle: () => ({pos: V(16,34,24),look:land.landmark.clone().add(V(0,-10,0)),fov:58,speed:.65}),
      grass: () => ({ pos: V(2.1, land.heightAt(2.1, 7.4) + 0.28, 7.4),
                      look: V(0, summitY + 1.05, -3.0), fov: 52, speed: 0.42 }),
      // rising over the crest, the glen opening behind
      rise: () => ({ pos: V(-1.2, summitY + 3.4, 9.2),
                     look: V(0, summitY + 1.35, -3.4), fov: 50, speed: 0.34 }),
      // the wide one: the whole hill and the hills beyond it
      wide: () => ({ pos: V(9.5, summitY + 4.2, 12.5),
                     look: V(0, summitY + 1.2, -2.0), fov: 54, speed: 0.36 }),
      /* Out over the rim at the castle, with nobody in the frame. It is
         the one shot in the show that is about the place rather than
         the people in it, so it is long, slow and empty — and it is
         aimed at whatever the hill says its landmark is rather than at
         a hand-written point, so moving the castle does not silently
         re-aim the establishing shot at open water. */
      loch: () => {
        const mark = land.landmark || V(-132, 54, -378);
        /* Off to the west of the summit, so the line out to the castle
           passes nowhere near where Claudia is standing: this is the
           empty shot, and a presenter in the corner of it would make it
           a shot of a presenter. Aimed a little over the keep so the
           castle sits under the middle of the frame with sky above it. */
        const px = -9.0, pz = 2.0;
        /* A long lens, because it is four hundred metres away: at the
           46mm the rest of the show is shot on it is a smudge on the
           waterline, and at 28 it is a castle. Aimed fourteen metres
           over the keep, which puts the island in the lower third with
           the far hills and the sky above it. */
        return { pos: V(px, land.heightAt(px, pz) + 2.6, pz),
                 look: V(mark.x, mark.y + 14, mark.z),
                 fov: 28, speed: 0.75 };
      },
      /* Her, close, the way the show shoots her — but off to one side,
         so the sightline goes *past* the table or the fire rather than
         through it. Straight down the middle put a candle, or a metre
         of flame, in the middle of her face. */
      claudia: () => ({ pos: fire ? V(2.45, summitY + EYE + 0.30, .95) : V(1.55, summitY + EYE + 0.30, 1.45 + stepBack),
                        look: V(cPos.x, cPos.y + 1.52, cPos.z), fov: 38, speed: 1.5 }),
      claudiaTight: () => ({ pos: V(1.85, summitY + EYE + 0.34, 0.45 + stepBack),
                             look: V(cPos.x, cPos.y + 1.55, cPos.z), fov: 30, speed: 1.9 }),
      /* Side on, from off to her left and back past the circle, so the
         handover has somewhere to happen: she is on one side of the
         frame and whoever is giving her the pouch is on the other, and
         the thing itself crosses between them. */
      claudiaSide: () => ({ pos: V(5.0, summitY + EYE + 0.28, 2.2),
                            look: V(0.35, cPos.y + 1.30, 0.15), fov: 52, speed: 1.0 }),
      // over your shoulder at the other two
      players: () => overYou(othersAt(), 46),
      // Stay inside the ring of players, including the two nearest seats.
      fire: () => ({ pos: V(1.05, summitY + 1.45, 2.8),
                     look: V(0, summitY + 1.8, 0), fov: 68, speed: 1.3 }),
      fireTight: () => ({ pos: V(0.15, summitY + 1.35, 2.94),
                          look: V(0, summitY + 1.04, 0.1), fov: 44, speed: 2.1 }),
      /* Down in the grass looking up the flame. The reveal is a colour
         that goes twenty feet in the air, and it is worth nothing shot
         from standing height. */
      fireHero: () => ({ pos: V(1.0, summitY + 0.94, 2.8),
                         look: V(0, summitY + 2.38, 0), fov: 84, speed: 0.55 }),
      table: () => overYou(V(0, summitY + 0.95, 0), 46, 1.05, 0.45),
      /* Breakfast: from the head of the long table, down the room to the
         door everybody has to come through. */
      door: () => ({ pos: V(-1.9, summitY + 1.75, -3.0), look: V(4.6, summitY + 1.35, 3.4), fov: 44, speed: 2.2 }),
      // and the whole table, from the far end, once they are sitting down
      longTable: () => ({ pos: V(3.6, summitY + 2.3, 6.6), look: V(0, summitY + 0.9, 0.2), fov: 50, speed: 1.4 }),
    };

    /* Whoever is speaking gets looked at, which is most of the edit —
       and looked at in the face. This used to put the camera two metres
       *behind* their chair, outside the ring, which at a table of
       high-backed chairs is a shot of a chair back and the back of a
       head. Now it is the shot the programme uses: from across the
       table (or from in front, standing), a little off the line so the
       candles and the fire are not in the way, on a long lens.
       Your own seat has no face to look at: you get the table instead. */
    function shotOn(playerId) {
      const seat = seats.find(s => s.id === playerId);
      if (!seat) return SHOTS.players();
      if (seat.local && o.dress !== 'table') return SHOTS.table();
      const seated = !!(o.seated && seatedDress);
      const head = V(seat.pos.x, seat.pos.y + (seated ? 1.12 : 1.45), seat.pos.z);
      const face = seat.face || cPos;
      let fx = face.x - seat.pos.x, fz = face.z - seat.pos.z;
      const fl = Math.hypot(fx, fz) || 1;
      fx /= fl; fz /= fl;
      const clear = (p) => Math.hypot(p.x, p.z) >= PROP_R + 0.12
        && seats.every(t => t === seat || Math.hypot(t.pos.x - p.x, t.pos.z - p.z) > 0.7);
      if (o.dress === 'table') {
        /* Across the table, from just inside the far rim and swung 0.7
           rad round, so the sightline passes the candles by most of a
           metre. The side is the one with the most room. */
        const a = Math.atan2(seat.pos.z, seat.pos.x);
        const r = PROP_R + 0.18;
        const gap = (p) => Math.min(...seats.filter(t => t !== seat).map(t => Math.hypot(t.pos.x - p.x, t.pos.z - p.z)), 9);
        let best = null, room = -1;
        for (const side of [1, -1]) {
          const ca = a + Math.PI + side * 0.7;
          const p = V(Math.cos(ca) * r, summitY + 1.42, Math.sin(ca) * r);
          const g = gap(p);
          if (g > room) { room = g; best = p; }
        }
        // whoever sits behind the lens is behind it: only the far side is in the frame
        return { pos: best, look: head, fov: 23, speed: 1.6 };
      }
      // standing, or a long table: in front of them, off to one side
      for (const [ang, dist] of [[0.55, 2.1], [-0.55, 2.1], [0.9, 1.7], [-0.9, 1.7]]) {
        const c = Math.cos(ang), sn = Math.sin(ang);
        const dx = fx * c - fz * sn, dz = fx * sn + fz * c;
        const p = V(seat.pos.x + dx * dist, head.y + 0.06, seat.pos.z + dz * dist);
        if (clear(p)) return { pos: p, look: head, fov: 36, speed: 1.6 };
      }
      const p = V(seat.pos.x + fx * 2.1, head.y + 0.06, seat.pos.z + fz * 2.1);
      return { pos: p, look: head, fov: 36, speed: 1.6 };
    }

    /* The one rule every framing has to obey. A lens inside `PROP_R` is
       inside the candles or inside the fire, and the shot it takes is a
       wall of wax or a sheet of flame rather than whatever it was aimed
       at. Rather than trust eleven hand-written positions to stay
       outside it while the dressing changes underneath them, push any
       that drift in back out along their own bearing: the framing is
       preserved, the obstruction is not. */
    function clearOfProps(p) {
      const r = Math.hypot(p.x, p.z);
      if (r >= PROP_R || r < 1e-4) return p;
      const k = PROP_R / r;
      p.x *= k; p.z *= k;
      return p;
    }

    const scripted = {
      active: false,
      pos: camera.position.clone(),
      look: V(0, summitY + 1.2, 0),
      targetPos: camera.position.clone(),
      targetLook: V(0, summitY + 1.2, 0),
      targetFov: camera.fov,
      speed: 1,
      shake: 0,
      // how fast each is moving: a new shot sets off from here, never from a standing jerk
      vPos: V(0, 0, 0), vLook: V(0, 0, 0), vFov: 0,
    };
    const cameraDir = V(0, 0, -1);
    const settle = () => { scripted.vPos.set(0, 0, 0); scripted.vLook.set(0, 0, 0); scripted.vFov = 0; };
    const sprung = { x: 0, v: 0 };
    function ease3(p, v, to, dt) {
      for (const k of ['x', 'y', 'z']) {
        U.spring(p[k], v[k], to[k], scripted.speed, dt, sprung);
        p[k] = sprung.x; v[k] = sprung.v;
      }
    }
    const knock = V(0, 0, 0), aimAt = V(0, 0, 0);

    function setShot(name, opts = {}) {
      if (!scripted.active) return;
      const make = typeof name === 'string' && name.startsWith('on:')
        ? () => shotOn(name.slice(3)) : SHOTS[name];
      if (!make) return;
      const shot = make();
      const tight = o.dress === 'table' && typeof name === 'string' && name.startsWith('on:') && opts.push >= 0.18;
      frameTo(clearOfProps(shot.pos.clone()), shot.look, tight ? 17 : shot.fov || 46,
              Object.assign({}, opts, { speed: opts.speed || shot.speed || 1 }));
    }

    /* The one way the scripted camera gets anywhere. A lens that swings
       across a room makes people ill, however smoothly it does it, so a
       new framing far from this one is a cut, as it is on television;
       only a small change is a move, and it is held to a pace the eye can
       follow. A cut nobody asked for still creeps in a little. */
    const CUT = { turn: 28, dist: 2.2, zoom: 1.7 };       // degrees, metres, times
    const PACE = { turn: 12, dist: 0.9, zoom: 0.16 };     // the most of each a second
    const from = V(0, 0, 0), to = V(0, 0, 0);
    function frameTo(pos, look, fov, opts) {
      const calm = GameState.data.settings.reducedMotion;
      from.copy(scripted.look).sub(scripted.pos); to.copy(look).sub(pos);
      const len = Math.sqrt(from.lengthSq() * to.lengthSq()) || 1;
      const turn = Math.acos(U.clamp((from.x * to.x + from.y * to.y + from.z * to.z) / len, -1, 1)) * 180 / Math.PI;
      const dist = scripted.pos.distanceTo(pos), zoom = Math.abs(Math.log(fov / camera.fov));
      const far = turn > CUT.turn || dist > CUT.dist || zoom > Math.log(CUT.zoom);
      const cut = opts.cut || far || calm;
      scripted.targetPos.copy(pos);
      scripted.targetLook.copy(look);
      scripted.targetFov = fov;
      // a spring's fastest moment is 2/e of its rate, times how far it has to go
      const most = (d, v) => (d > 1e-3 ? v * Math.E / 2 / d : 9);
      if (!cut) {
        scripted.speed = Math.min(opts.speed, most(turn, PACE.turn), most(dist, PACE.dist), most(zoom, PACE.zoom));
        return;
      }
      scripted.pos.copy(pos);
      scripted.look.copy(look);
      settle();
      camera.fov = fov;
      camera.updateProjectionMatrix();
      /* A cut that then creeps in: start a little further out and drift
         to the frame slowly. The lens does not zoom as well: the two
         together are what makes a push feel like falling. */
      const k = Math.min(0.16, opts.push === true ? 0.1 : opts.push || (opts.cut ? 0 : 0.05));
      scripted.speed = Math.min(opts.speed, 0.6);
      if (k && !calm) {
        scripted.pos.sub(look).multiplyScalar(1 + k).add(look);
        clearOfProps(scripted.pos);
      }
    }

    function setCinematic(on, shot, opts = {}) {
      const next = !!on;
      if (next === scripted.active) {
        if (next && shot) setShot(shot, opts);
        return;
      }
      scripted.active = next;
      if (next) {
        scripted.pos.copy(camera.position);
        camera.getWorldDirection(cameraDir);
        scripted.look.copy(camera.position).addScaledVector(cameraDir, 8);
        scripted.targetPos.copy(scripted.pos);
        scripted.targetLook.copy(scripted.look);
        scripted.targetFov = camera.fov;
        settle();
        setControls(false);
        if (shot) setShot(shot, opts);
      } else {
        scripted.shake = 0;
        setControls(true);
      }
    }

    function setControls(on) {
      firstPerson.controls = !!on;
      Input.setMouseAim(!!on);
      Input.setTouchMode(on ? 'walk' : 'off');
      paintHint();
      if (!on) firstPerson.vel.set(0, 0, 0);
    }

    let tracking = null;               // a figure the scripted camera keeps its eye on
    let speakingId = null;
    let voiceId = null;                // whoever is audibly talking, floor or no floor
    let claudiaFocus = null;           // overrides who she is looking at
    let gaze = null;                   // overrides who everybody is looking at
    /* Somebody new has the floor. Everybody turns to them anyway (the
       gaze below); a few of the listeners also react, a beat later and
       not all at once — a nod, a glance, a lean in — which is most of
       what makes a table of people look like it is listening. */
    const reactions = [];
    function setSpeaking(who) {
      const changed = who !== speakingId;
      speakingId = who;
      Figure.setSpeaking(claudia, who === 'claudia');
      // a player's mouth is their own voice's business: see the frame loop
      if (!changed || !who) return;
      for (const f of figures) {
        if (!f || f.userData.playerId === who || Math.random() > 0.12) continue;
        const pool = who === 'claudia' ? ['nod', 'leanIn', 'glance'] : ['nod', 'glance', 'leanIn', 'leanBack', 'think'];
        reactions.push({ f, at: 0.8 + Math.random() * 2.5, name: pool[Math.floor(Math.random() * pool.length)] });
      }
    }

    /* ---- where everybody else is looking ----
       On the hill, at breakfast, at the round table and at the fire each
       browser says where its own person is standing and looking, and
       everybody else's head (and feet, where people can walk) follows.
       By day castle-net.js does this. It rides the same live channel and
       is never kept: a glance from a second ago is worth nothing.
       Never from the turret or a bedroom: who is up at night is a secret. */
    const shared = !o.free && (o.dress === 'table' || o.dress === 'breakfast' || o.dress === 'fire' || o.dress === 'boats' || !!o.ceremony)
      && typeof Party !== 'undefined' && !!Party.on;
    const looks = new Map();             // playerId -> { x, z, h, v, t }
    const LOOK_MS = 80, LOOK_IDLE = 1000, LOOK_STALE = 3500;
    let sharing = true, lookSent = null, lookAtMs = 0;
    const lookKey = () => (typeof Session !== 'undefined' && Session.state ? Session.state.phase + ':' + (Session.state.day | 0) : '');
    const offLooks = shared ? Party.on('sync', (msg, who) => {
      if (!msg || msg.k !== 'look' || !who || msg.d !== lookKey()) return;
      const p = msg.p;
      if (!Array.isArray(p)) { looks.delete(who); return; }
      if (p.length < 4 || !p.slice(0, 4).every(Number.isFinite) || Math.abs(p[0]) > 200 || Math.abs(p[1]) > 200) return;
      looks.set(who, { x: p[0], z: p[1], h: p[2], v: U.clamp(p[3], -1.3, 1.3), t: Date.now() });
    }) : null;
    function sendLook() {
      if (!shared || !mySeat || !Party.connected || !Party.post) return;
      const me = Session.playerById(mySeat.id);
      if (!me || !me.alive) return;
      const r = (v) => Math.round(v * 100) / 100;
      // eyes on a panel or a film are not looking at anybody
      const p = sharing && firstPerson.controls
        ? [r(firstPerson.pos.x), r(firstPerson.pos.z), r(U.wrapAngle(firstPerson.yaw + Math.PI)), r(firstPerson.pitch)] : 0;
      const same = p === lookSent || (p && lookSent && p.every((v, i) => Math.abs(v - lookSent[i]) < 0.015));
      const now = Date.now();
      if (now - lookAtMs < (same ? LOOK_IDLE : LOOK_MS)) return;
      lookAtMs = now; lookSent = p;
      Party.post('sync', { k: 'look', d: lookKey(), p });
    }
    /* Draw somebody the way they really are. True if there was anything
       live to draw; otherwise the stage decides where they look. */
    function followLook(f, dt) {
      const l = looks.get(f.userData.playerId);
      if (!l || Date.now() - l.t > LOOK_STALE) {
        if (f.userData.live) { f.userData.live = false; if (!seatedDress) Figure.setLocomotion(f, 0, 0); }
        return false;
      }
      f.userData.live = true;
      let moving = false;
      if (!seatedDress) {
        const bx = f.position.x, bz = f.position.z, k = 1 - Math.exp(-9 * dt);
        if (Math.hypot(l.x - bx, l.z - bz) > 6) f.position.set(l.x, f.position.y, l.z);
        else { f.position.x += (l.x - bx) * k; f.position.z += (l.z - bz) * k; }
        f.position.y = land.heightAt(f.position.x, f.position.z);
        const v = dt > 0 ? Math.min(6, Math.hypot(f.position.x - bx, f.position.z - bz) / dt) : 0;
        f.userData.pace = U.damp(f.userData.pace || 0, v, 8, dt);
        moving = f.userData.pace > 0.3;
        Figure.setLocomotion(f, moving ? f.userData.pace : 0, 0);
        const seat = seats.find(x => x.id === f.userData.playerId);
        if (seat) seat.pos.copy(f.position);
      }
      if (scripted.active) {
        // a shot of them is a shot of their face: turned back to the room, eyes where the scene wants
        if (!seatedDress && !moving) {
          const c = (seats.find(x => x.id === f.userData.playerId) || {}).face || cPos;
          f.rotation.y = U.angLerp(f.rotation.y, Math.atan2(c.x - f.position.x, c.z - f.position.z), 1 - Math.exp(-5 * dt));
        }
        f.userData.live = false;
        return false;
      }
      Figure.faceAs(f, l.h, l.v, { moving, seated: seatedDress }, dt);
      return true;
    }

    /* Elimination belongs to the stage, whatever scene is using it.
       Remove the whole rig as soon as the public state changes; hiding
       a label or waiting for an exit animation can leave a frozen body. */
    /* The one exception: somebody just banished, who is let walk out of
       the door before they go. Only for as long as the scene asks, and
       never past that — the deadline is the guarantee against a frozen
       body, not the walk. */
    const leaving = new Map();             // playerId -> Date.now() deadline
    function removeEliminated() {
      if (typeof Session === 'undefined') return;
      figures.forEach((f, i) => {
        if (!f) return;
        const player = Session.playerById(f.userData.playerId);
        if (!player || player.alive !== false) return;
        const until = leaving.get(f.userData.playerId);
        if (until && Date.now() < until) return;
        leaving.delete(f.userData.playerId);
        figures[i] = null;                 // late arrivals cannot bring them back
        f.visible = false;
        f.userData.walk = null;
        if (tracking === f) tracking = null;
        if (f.userData.envelope) f.userData.envelope.visible = false;
        Nametag.hide(f.userData.tag);
        Engine.disposeObject(f.userData.tag);
        Figure.dispose(f);
      });
    }

    /* ---------------- the frame ---------------- */

    let t = 0;
    let fireBoost = 1;
    /* Two hooks for a scene whose people are somewhere the stage did not
       put them. `driver(f, dt)` places one figure for the frame and says
       'seat' (it is sitting in something that moves), 'walk' (it is on its
       way somewhere) or nothing. `mount()` is the same for the camera:
       { pos, ry, eye } of the seat you are in, or null on your feet. */
    let driver = null, mount = null, mounted = null;

    function update(dt) {
      removeEliminated();
      t += dt;

      if (firstPerson.controls) {
        const d = Input.aimDelta();
        const stick = Input.aimStick();
        firstPerson.yaw -= d.x * 0.0022 + stick.x * 2.15 * dt;
        firstPerson.pitch -= d.y * 0.0022 + stick.y * 1.75 * dt;
        firstPerson.pitch = U.clamp(firstPerson.pitch, -1.25, 1.25);

        const mv = firstPerson.walk ? Input.moveAxes() : { x: 0, y: 0 };
        const cy = Math.cos(firstPerson.yaw), sy = Math.sin(firstPerson.yaw);
        const wishX = -sy * mv.y + cy * mv.x;
        const wishZ = -cy * mv.y - sy * mv.x;
        const pace = (o.walkSpeed || 4.2) * (Input.held('run') ? 1.45 : 1);
        firstPerson.vel.x = U.damp(firstPerson.vel.x, wishX * pace, 10, dt);
        firstPerson.vel.z = U.damp(firstPerson.vel.z, wishZ * pace, 10, dt);
      } else {
        firstPerson.vel.x = U.damp(firstPerson.vel.x, 0, 12, dt);
        firstPerson.vel.z = U.damp(firstPerson.vel.z, 0, 12, dt);
      }

      const seatOf = mount ? mount() : null;
      const previous = firstPerson.pos.clone();
      if (seatOf) {
        /* Down into it in half a second, and after that wherever it goes.
           The boat turning turns you with it, or whoever is opposite would
           slide out of the frame. */
        if (!mounted) mounted = { ry: seatOf.ry, k: GameState.data.settings.reducedMotion ? 1 : 0, from: firstPerson.pos.clone() };
        mounted.k = Math.min(1, mounted.k + dt / 0.55);
        firstPerson.yaw += U.wrapAngle(seatOf.ry - mounted.ry); mounted.ry = seatOf.ry;
        firstPerson.pos.lerpVectors(mounted.from, seatOf.pos, U.smoothstep(0, 1, mounted.k));
        firstPerson.vel.set(0, 0, 0);
      } else {
      mounted = null;
      firstPerson.pos.x += firstPerson.vel.x * dt;
      firstPerson.pos.z += firstPerson.vel.z * dt;
      /* Keep the table/fire and every visible person solid enough that
         first person cannot walk through them. People push first and the
         walls get the last word: a person shoving you after the walls
         had their say could put you inside one, and from inside a wall
         every step is refused, which is being stuck in it. */
      const blockers = (o.dress === 'none' || o.dress === 'bedroom' ? []
        : shore ? shore.blockers
        : o.dress === 'breakfast' ? [-1.7, -0.6, 0.5, 1.6, 2.7, 3.4].concat(tableEnd > 4.2 ? [tableEnd - 0.75] : []).map(z => ({ pos: V(0, 0, z), r: 0.95 }))
        : [{ pos: V(0, 0, 0), r: PROP_R + 0.35 }])
        .concat(ceremony ? ceremony.blockers : [])
        .concat(claudia.visible ? [{ pos: claudia.position, r: 0.62 }] : [])
        /* In a free scene people move, so it is where they are standing
           that is solid, not the chair they were given. */
        .concat(o.free
          ? figures.filter(f => f && f.visible && !f.userData.hidden).map(f => ({ pos: f.position, r: 0.45 }))
          : seats.filter(s => {
            if (s.local || s.aboard) return false;
            const p = typeof Session !== 'undefined' ? Session.playerById(s.id) : null;
            return !p || p.alive;
          }).map(s => ({ pos: s.pos, r: 0.58 })));
      blockers.forEach(b => {
        const dx = firstPerson.pos.x - b.pos.x, dz = firstPerson.pos.z - b.pos.z;
        const d2 = dx * dx + dz * dz;
        if (d2 > 1e-6 && d2 < b.r * b.r) {
          const len = Math.sqrt(d2);
          firstPerson.pos.x = b.pos.x + dx / len * b.r;
          firstPerson.pos.z = b.pos.z + dz / len * b.r;
        }
      });
      land.constrain(firstPerson.pos, previous);
      if (parkedCar && Math.abs(firstPerson.pos.x-parkedCar.group.position.x)<1.6 && Math.abs(firstPerson.pos.z-parkedCar.group.position.z)<2.8) firstPerson.pos.copy(previous);
      firstPerson.pos.y = land.heightAt(firstPerson.pos.x, firstPerson.pos.z);
      }
      const speed = Math.hypot(firstPerson.vel.x, firstPerson.vel.z);
      firstPerson.bob += dt * (3.2 + speed * 1.3);
      const bob = !GameState.data.settings.reducedMotion && speed > 0.15 ? Math.sin(firstPerson.bob) * 0.025 : 0;
      firstPerson.eye = U.damp(firstPerson.eye, seatOf ? seatOf.eye : firstPerson.walk || !seatedDress ? 1.62 : 1.22, 5, dt);
      if (scripted.active) {
        if (tracking) scripted.targetLook.set(tracking.position.x, tracking.position.y + 1.45, tracking.position.z);
        ease3(scripted.pos, scripted.vPos, scripted.targetPos, dt);
        ease3(scripted.look, scripted.vLook, scripted.targetLook, dt);
        U.spring(camera.fov, scripted.vFov, scripted.targetFov, scripted.speed, dt, sprung);
        camera.fov = sprung.x; scripted.vFov = sprung.v;
        camera.updateProjectionMatrix();
        camera.position.copy(scripted.pos);
        aimAt.copy(scripted.look);
        /* A knock is a swing that dies away, not a new random place each
           frame. It carries the aim with it, and a long lens gets less of
           it, or a close-up would jump about the screen. */
        if (!GameState.data.settings.reducedMotion && scripted.shake > 0.001) {
          const a = Math.min(1, scripted.shake) * 0.011 * Math.min(1, camera.fov / 46);
          knock.set(a * (Math.sin(t * 29) * 0.6 + Math.sin(t * 41 + 1.3) * 0.4),
                    a * (Math.sin(t * 34 + 0.7) * 0.6 + Math.sin(t * 23) * 0.4), 0).applyQuaternion(camera.quaternion);
          camera.position.add(knock); aimAt.add(knock);
          scripted.shake = U.damp(scripted.shake, 0, 7, dt);
        }
        camera.lookAt(aimAt);
      } else {
        camera.fov = 64;
        camera.updateProjectionMatrix();
        camera.position.set(firstPerson.pos.x, firstPerson.pos.y + firstPerson.eye + bob,
                            firstPerson.pos.z);
        camera.rotation.set(firstPerson.pitch, firstPerson.yaw, 0, 'YXZ');
      }
      if (mySeat) mySeat.pos.copy(firstPerson.pos);
      sendLook();

      if (parkedCar && !o.vehicleDirected) parkedCar.update(dt,t,[],false,null,camera);
      land.update(dt, camera.position, t);
      if (!indoors) Sky.update(dt, camera.position, t);
      if (rainFx) rainFx.update(Math.min(dt, 0.1), camera.position);

      /* Who you can hear, whether or not anybody gave them the floor.
         At the open table, on the hill and round the castle the AIs
         just talk, and three voices with no face moving are three
         voices you cannot tell apart. The one with the most recent
         claim keeps the room until they stop, so two people talking
         at once does not whip every head between them. */
      const hearing = typeof VoiceChat !== 'undefined' && VoiceChat.talking;
      if (!hearing || !VoiceChat.talking(voiceId)) {
        voiceId = null;
        if (hearing) for (const id of VoiceChat.talkers()) {
          if (seats.some(s => s.id === id && !s.local)) { voiceId = id; break; }
        }
      }
      const focusId = speakingId || voiceId;

      stepClaudia(dt);
      Figure.update(claudia, dt, t);
      EstateMaterials.figureLOD(claudia,camera);
      Figure.lookAt(claudia, claudiaFocus
        || (focusId && focusId !== 'claudia'
          ? (seats.find(s => s.id === focusId) || { pos: camera.position }).pos
          : camera.position));
      for (let i = reactions.length - 1; i >= 0; i--) {
        const r = reactions[i];
        r.at -= dt;
        if (r.at > 0) continue;
        reactions.splice(i, 1);
        if (figures.includes(r.f) && !r.f.userData.walk) Figure.act(r.f, r.name);
      }
      for (const f of figures) {
        if (!f) continue;
        stepWalk(f, dt);
        const held = driver && !f.userData.walk ? driver(f, dt, t) : null;
        const pid = f.userData.playerId;
        const heard = !!hearing && VoiceChat.talking(pid);
        Nametag.setLit(f.userData.tag, heard);
        f.visible = !f.userData.hidden && ((o.dress !== 'table' && !shore) || !f.userData.local || scripted.active)
          && f.position.distanceTo(camera.position)<65;
        /* Not over a scripted shot. The pouch going into the fire is
           the one minute of this game that is direction rather than
           play, and a floating label in the middle of it would be a
           caption over a close-up. */
        if (f.visible && !scripted.active) {
          const h = f.userData.h || 1.74;
          const drop = (f.userData.seated || 0) * (f.userData.seatDrop || 0);
          Nametag.show(f.userData.tag, f.position.x,
                       f.position.y + h + 0.30 - drop, f.position.z, camera);
        } else Nametag.hide(f.userData.tag);
        if (!f.visible) continue;
        /* A mouth moves only while that person's voice is actually coming
           out — not because they hold the floor, or a line is about them.
           Yours is your own microphone, live and above the talking line. */
        const me = !!f.userData.local || (Session.state && Session.state.players.some(p => p.id === pid && p.local));
        const own = me && typeof VoiceChat !== 'undefined' && !VoiceChat.gagged && VoiceChat.voiced(pid);
        const lv = heard ? VoiceChat.level(pid) : own ? VoiceChat.selfLevel : 0;   // 0: an offline bot, no meter
        Figure.setSpeaking(f, heard || own, lv > 0 ? lv : undefined);
        Figure.update(f, dt, t);
        EstateMaterials.figureLOD(f,camera);
        if (f.userData.walk || o.free) continue;
        if (held) {
          const l = held === 'seat' && !scripted.active && looks.get(pid);
          if (l && Date.now() - l.t < LOOK_STALE) { Figure.faceAs(f, l.h, l.v, { seated: true }, dt); continue; }
          f.userData.live = false;
          if (f.userData.lookTo) { Figure.lookAt(f, f.userData.lookTo); continue; }
        } else if (followLook(f, dt)) continue;
        const restFocus = claudia.visible ? cPos : V(0, f.position.y + 1.2, 0);
        if (gaze) { Figure.lookAt(f, gaze); continue; }
        Figure.lookAt(f, focusId === 'claudia' || !focusId || focusId === pid
          ? restFocus
          : (seats.find(s => s.id === focusId) || { pos: restFocus }).pos);
      }

      if (ceremony) ceremony.update(dt,t);
      if (shore) shore.update(dt, t, camera);
      if (fire) {
        // Keep the sightline to faces clear during first-person discussion.
        const target = scripted.active ? fire.userData.want : Math.min(.52, fire.userData.want);
        fireBoost = U.damp(fireBoost, target, target > 1.5 && !GameState.data.settings.reducedMotion ? 9 : 3.4, dt);
        EstateFire.update(fire, t, fireBoost);
      }
      if (table && table.userData.candles) {
        table.userData.candles.forEach((c, i) => {
          c.intensity = (c.userData.base || 1) * (0.9 + Math.sin(t * (6.1 + i * 1.7) + i) * 0.1);
        });
      }
    }

    function dispose() {
      if (offEliminated) offEliminated();
      if (offLooks) offLooks();
      Input.setMouseAim(false);
      Input.setTouchMode('drive');
      offLock();
      if (controlHint) controlHint.classList.remove('on');
      Figure.dispose(claudia);
      figures.forEach(f => f && Figure.dispose(f));
      Engine.disposeObject(props);
      land.dispose();
      Engine.disposeObject(scene);
    }

    /* Somebody walking in from a door to their seat — breakfast is a
       room people arrive at one at a time. The figure is put at the
       first point and walks the rest at a walking pace, round the
       table rather than through it; at the end it turns to the table,
       stands a beat, and then sits, the way a person does. */
    function walkIn(playerId, from, opts2 = {}) {
      const i = seats.findIndex(s => s.id === playerId);
      if (i < 0) return 0;
      return walkPath(playerId, [from].concat(opts2.via || []).concat([seats[i].home]), opts2);
    }
    function walkPath(playerId, points, opts2 = {}) {
      const i = seats.findIndex(s => s.id === playerId);
      if (i < 0 || points.length < 2) return 0;
      const seat = seats[i], f = figures[i];
      if (!f) return 0;
      const pts = points.map(p => { const q = p.clone(); q.y = land.heightAt(q.x, q.z); return q; });
      const speed = opts2.speed || 1.25;
      const sit = opts2.sit === undefined ? o.seated && seatedDress : !!opts2.sit;
      const face = opts2.face || seat.face || cPos;
      /* Somebody who is going to sit walks to the front of the chair,
         not into it; arriving, the figure's root moves back to the seat
         and its body is held where it stood, so nothing jumps. */
      const chair = sit && opts2.pullChair && seat.chair;
      const side = Math.sign(seat.home.x);
      let home = null;
      if (sit && pts.length >= 2) {
        home = pts[pts.length - 1].clone();
        const fwd = face.clone().sub(home).setY(0);
        if (fwd.lengthSq() > 1e-6) {
          const s = f.scale.y || 1;
          pts[pts.length - 1] = home.clone().addScaledVector(fwd.normalize(), 0.30 * s);
          if (chair) pts[pts.length - 1].x += side * 0.22;
        }
      }
      let dist = 0;
      for (let k = 1; k < pts.length; k++) dist += pts[k].distanceTo(pts[k - 1]);
      // getting out of a chair takes a moment before the first step
      const rise = Math.min(1.1, (f.userData.seated || 0) * 1.1);
      f.userData.hidden = false;
      Figure.setSeated(f, false);
      f.position.copy(pts[0]);
      const first = pts[1].clone().sub(pts[0]);
      if (!rise) f.rotation.y = Math.atan2(first.x, first.z);
      f.userData.walk = { pts, k: 1, speed, pause: (opts2.pause || 0) + rise, sit, home,
                          chair, side, chairX: chair && chair.position.x, onPull: opts2.onPull,
                          face, settle: 0, onArrive: opts2.onArrive || null };
      return dist / speed + (opts2.pause || 0) + rise + 0.8;
    }
    function stepWalk(f, dt) {
      const w = f.userData.walk;
      if (!w) return;
      if (w.pause > 0) { w.pause -= dt; Figure.setLocomotion(f, 0, 0); return; }
      if (!w.cleared) { w.cleared = true; Figure.leaveChair(f); }
      // Make room before the guest steps between the table and the seat.
      if (w.chair && w.k >= w.pts.length - 2 && !w.sitting) {
        if (!w.pull && w.onPull) w.onPull();
        w.pull = Math.min(1, (w.pull || 0) + dt / 0.65);
        w.chair.position.x = w.chairX + w.side * 0.4 * U.smoothstep(0, 1, w.pull);
      }
      if (w.sitting) {
        // The rig spends 1.05 seconds lowering onto the cushion. Bring the
        // seat under it, then slide the seated guest and chair in together.
        w.sitting += dt;
        const shift = 0.22 * (1 - U.smoothstep(0.92, 1.55, w.sitting));
        f.position.x = w.home.x + w.side * shift;
        w.chair.position.x = w.chairX + w.side * (shift + 0.18 * (1 - U.smoothstep(0, 0.55, w.sitting)));
        if (w.sitting >= 1.55) {
          f.userData.walk = null;
          if (w.onArrive) w.onArrive(f);
        }
        return;
      }
      if (w.k < w.pts.length) {
        const to = w.pts[w.k];
        const dx = to.x - f.position.x, dz = to.z - f.position.z;
        const d = Math.hypot(dx, dz);
        const speed = w.chair && w.k === w.pts.length - 1 ? 0.85 : w.speed;
        const mv = speed * dt;
        if (d <= mv) { f.position.copy(to); w.k++; }
        else { f.position.x += dx / d * mv; f.position.z += dz / d * mv; }
        f.position.y = land.heightAt(f.position.x, f.position.z);
        if (d > 1e-4) f.rotation.y = U.angLerp(f.rotation.y, Math.atan2(dx, dz), 1 - Math.exp(-8 * dt));
        Figure.setLocomotion(f, speed, 0);
        return;
      }
      // there: turn to the table, a breath, and sit
      Figure.setLocomotion(f, 0, 0);
      const want = Math.atan2(w.face.x - f.position.x, w.face.z - f.position.z);
      f.rotation.y = U.angLerp(f.rotation.y, want, 1 - Math.exp(-7 * dt));
      w.settle += dt;
      if (w.settle > 0.55) {
        f.rotation.y = want;
        if (w.sit) {
          if (w.home) f.position.copy(w.home);
          if (w.chair) f.position.x += w.side * 0.22;
          Figure.setSeated(f, true, { fromFront: !!w.home });
          if (w.chair) { w.sitting = dt || 0.001; return; }
        }
        f.userData.walk = null;
        if (w.onArrive) w.onArrive(f);
      }
    }
    /* Claudia on the move, the way the programme does it: once the floor
       is open she leaves her place at the head and walks slowly round
       behind the chairs, on the ring she stands on, listening, for as
       long as the argument lasts; when it ends she walks back the short
       way to the head of the table and turns to face it. */
    const C_R = Math.hypot(cPos.x, cPos.z) || 3.4;
    const C_HOME = Math.atan2(cPos.z, cPos.x);
    const C_SLOW = 0.42, C_BACK = 1.3;          // metres a second
    let cWalk = null;                            // { a, dir, mode: 'circle' | 'home', v }
    function claudiaCircle(on) {
      if (!claudia.visible) return;
      if (on) {
        const a = cWalk ? cWalk.a : C_HOME;
        cWalk = { a, dir: cWalk ? cWalk.dir : 1, mode: 'circle', v: cWalk ? cWalk.v : 0 };
        return;
      }
      if (!cWalk) return;
      const TAU = Math.PI * 2;
      let d = ((C_HOME - cWalk.a) % TAU + TAU) % TAU;       // forward distance home
      cWalk.dir = d <= Math.PI ? 1 : -1;
      cWalk.mode = 'home';
    }
    /* Her entrance: in at a door (`from`), straight to the ring of the
       table, and round it to her place, at a walk that means business.
       Returns about how long it will take. */
    function claudiaEnter(from, speed = 1.6) {
      if (!claudia.visible || !from) return 0;
      const a = Math.atan2(from.z, from.x);
      const to = new THREE.Vector3(Math.cos(a) * C_R, 0, Math.sin(a) * C_R);
      claudia.position.set(from.x, land.heightAt(from.x, from.z), from.z);
      claudia.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
      cWalk = { a, dir: 1, mode: 'approach', to, speed, v: speed * 0.7 };
      const TAU = Math.PI * 2;
      const round = Math.min(((C_HOME - a) % TAU + TAU) % TAU, ((a - C_HOME) % TAU + TAU) % TAU) * C_R;
      return (Math.hypot(to.x - from.x, to.z - from.z) + round) / speed + 0.8;
    }
    function stepClaudia(dt) {
      const w = cWalk;
      if (!w) return;
      const TAU = Math.PI * 2;
      if (w.mode === 'approach') {
        const dx = w.to.x - claudia.position.x, dz = w.to.z - claudia.position.z, d = Math.hypot(dx, dz);
        const step = Math.min(d, w.speed * dt);
        if (d < 0.05) {
          const fwd = ((C_HOME - w.a) % TAU + TAU) % TAU;
          w.dir = fwd <= Math.PI ? 1 : -1;
          w.mode = 'home';
          return;
        }
        const x = claudia.position.x + dx / d * step, z = claudia.position.z + dz / d * step;
        claudia.position.set(x, land.heightAt(x, z), z);
        claudia.rotation.y = U.angLerp(claudia.rotation.y, Math.atan2(dx, dz), 1 - Math.exp(-8 * dt));
        Figure.setLocomotion(claudia, w.speed, 0);
        return;
      }
      if (w.mode === 'home') {
        const left = w.dir > 0 ? ((C_HOME - w.a) % TAU + TAU) % TAU : ((w.a - C_HOME) % TAU + TAU) % TAU;
        const pace = w.speed || C_BACK;
        const step = Math.min(left, (pace / C_R) * dt);
        w.v = U.damp(w.v, pace, 4, dt);
        w.a += w.dir * step;
        if (left - step < 1e-3) {
          // there: back on her mark, turning to the table
          w.a = C_HOME;
          claudia.position.set(cPos.x, cPos.y, cPos.z);
          Figure.setLocomotion(claudia, 0, 0);
          const want = Math.atan2(-cPos.x, -cPos.z);
          claudia.rotation.y = U.angLerp(claudia.rotation.y, want, 1 - Math.exp(-6 * dt));
          const off = Math.atan2(Math.sin(claudia.rotation.y - want), Math.cos(claudia.rotation.y - want));
          if (Math.abs(off) < 0.02) { claudia.rotation.y = want; cWalk = null; }
          return;
        }
      } else {
        w.v = U.damp(w.v, C_SLOW, 1.5, dt);           // she sets off gently
        w.a += w.dir * (w.v / C_R) * dt;
      }
      const x = Math.cos(w.a) * C_R, z = Math.sin(w.a) * C_R;
      claudia.position.set(x, land.heightAt(x, z), z);
      const vx = -Math.sin(w.a) * w.dir, vz = Math.cos(w.a) * w.dir;
      claudia.rotation.y = U.angLerp(claudia.rotation.y, Math.atan2(vx, vz), 1 - Math.exp(-6 * dt));
      Figure.setLocomotion(claudia, w.v, 0);
    }

    function hideFigure(playerId, on) {
      const i = seats.findIndex(s => s.id === playerId);
      if (i >= 0 && figures[i]) figures[i].userData.hidden = !!on;
    }
    function setSeatedAll(on) {
      figures.forEach(f => f && Figure.setSeated(f, !!on && seatedDress));
      firstPerson.walk = !(on && seatedDress);
    }
    function setWalk(on) { firstPerson.walk = !!on; }

    removeEliminated();
    const offEliminated = typeof Net !== 'undefined' ? Net.on(removeEliminated) : null;

    return {
      view: { scene, camera, exterior: land.exterior }, scene, camera,
      land, claudia, figures, seats, props, fire, table, parkedCar, ceremony,
      summitY, claudiaPos: cPos, indoors, tableEnd,
      mySeat,
      setShot, setSpeaking, setControls, setCinematic, shotOn, update, dispose,
      walkIn, walkPath, hideFigure, setSeated: setSeatedAll, setWalk, claudiaCircle, claudiaEnter,
      get claudiaWalking() { return !!cWalk; },
      shore,
      get time() { return t; },
      setDriver(fn) { driver = fn || null; },
      setMount(fn) { mount = fn || null; },
      // put the person at the keyboard somewhere, looking at something
      placeMe(pos, look) {
        firstPerson.pos.set(pos.x, land.heightAt(pos.x, pos.z), pos.z); firstPerson.vel.set(0, 0, 0); mounted = null;
        if (look) firstPerson.yaw = Math.atan2(-(look.x - pos.x), -(look.z - pos.z));
      },
      // stop or start telling the room where you are looking
      setSharing(on) { sharing = !!on; },
      // point everybody's eyes at something: a door, a chair, a name
      setGaze(v) { gaze = v || null; },
      // the scripted camera: put it somewhere, and keep it on somebody
      aim(pos, look, opts3 = {}) {
        if (!scripted.active) setCinematic(true);
        frameTo(pos, look || scripted.targetLook.clone(), opts3.fov || scripted.targetFov,
                Object.assign({}, opts3, { speed: opts3.speed || 1.2 }));
      },
      track(fig) { tracking = fig || null; },
      letLeave(id, ms = 30000) { if (id) leaving.set(id, Date.now() + Math.max(0, Math.min(45000, ms))); },
      leaveNow(id) { if (leaving.has(id)) { leaving.set(id, 1); removeEliminated(); } },
      figureOf(id) { const i = seats.findIndex(x => x.id === id); return i >= 0 ? figures[i] : null; },
      // acting: an act from figure-clips.js, a mood, a pointed finger
      act(id, name, opts3) {
        const f = id === 'claudia' ? claudia : this.figureOf(id);
        return f ? Figure.act(f, name, opts3) : 0;
      },
      actAll(name, filter) {
        figures.forEach(f => { if (f && (!filter || filter(f.userData.playerId))) Figure.act(f, name, { speed: 0.85 + Math.random() * 0.3 }); });
      },
      setMood(id, mood) { const f = this.figureOf(id); if (f) Figure.setMood(f, mood); },
      pointAt(id, target) {
        const f = id === 'claudia' ? claudia : this.figureOf(id);
        if (f) Figure.pointAt(f, target);
      },
      // for a scene that wants to flare the fire on a reveal
      flare(v) { if (fire) fire.userData.want = v; },
      // knock the camera about: 1 is the pouch answering
      shake(v = 1) { if (scripted.active) scripted.shake = Math.max(scripted.shake, v); },
      // point Claudia at something that is not the camera or a speaker
      lookAt(v) { claudiaFocus = v || null; },
      get rig() { return firstPerson; },
      get cinematic() { return scripted.active; },
    };
  }

  /* ---------------- where everybody sits ----------------
     Every layout answers `at(i)` with a position, a bearing and what
     that person faces. Every one of them has to hold twelve. */
  function seatLayout(dress, n, cPos, indoors) {
    const TAU = Math.PI * 2;
    if (dress === 'welcome') {
      // Everyone faces the host with the castle behind her. Past eight the
      // arc steps back and opens out, so nobody stands on anybody's feet.
      const more = Math.max(0, n - 8), ring = 3.75 + more * .15;
      return { ring, at(i) {
        const a = Math.PI/2 + (i - (n-1)/2) * Math.min(.42,(1.78 + more * .105)/Math.max(1,n-1));
        return { x: Math.cos(a)*ring, z: cPos.z+Math.sin(a)*ring, a };
      } };
    }
    if (dress === 'table') {
      /* A full ring, open only where Claudia stands at its head. */
      const radius = n > 6 ? 1.85 : n > 4 ? 1.65 : 1.5;
      const ring = radius + 0.72;
      const gap = 1.1;
      const step = (TAU - gap) / Math.max(1, n);
      return { ring, radius, at(i) {
        const a = -Math.PI / 2 + gap / 2 + step * (i + 0.5);
        return { x: Math.cos(a) * ring, z: Math.sin(a) * ring, a, face: V(0, 0, 0) };
      } };
    }
    if (dress === 'breakfast') {
      /* Two rows down the long table, filled from the head. A sixth row
         gets a longer table (`longTableEnd`). */
      return { ring: 2.0, at(i) {
        const row = Math.floor(i / 2), side = i % 2 ? 1 : -1;
        const z = -1.35 + row * 1.2;
        return { x: side * 1.18, z, a: side > 0 ? 0 : Math.PI, face: V(0, 0, z) };
      } };
    }
    if (dress === 'conclave') {
      return { ring: 1.35, at(i) {
        const a = -Math.PI / 2 + (i + 0.5) / Math.max(1, n) * TAU;
        return { x: Math.cos(a) * 1.35, z: Math.sin(a) * 1.35, a, face: V(0, 0, 0) };
      } };
    }
    if (dress === 'boats') {
      // a loose crowd at the back of the quay, facing her and the water
      const at = Shore.homes(n);
      return { ring: 4, at(i) { return { x: at[i].x, z: at[i].z, a: 0, face: null }; } };
    }
    if (dress === 'bedroom') {
      return { ring: 1, at() { return { x: 0.6, z: 0.4, a: 0, face: V(0, 1, -2) }; } };
    }
    // standing: a shallow arc facing her, closing up as the room fills
    const ring = dress === 'fire' ? 2.9 + Math.max(0, n - 5) * 0.12 : 2.9;
    const spread = Math.min(0.62, (TAU - 1.7) / Math.max(1, n - 1));
    return { ring, at(i) {
      const a = Math.PI * 0.5 + (i - (n - 1) / 2) * (n > 1 ? spread : 0);
      const z = Math.sin(a) * ring + (dress === 'none' ? cPos.z + (indoors ? 6.4 : 0) : 0.6);
      return { x: Math.cos(a) * ring, z, a, face: null };
    } };
  }

  // where the breakfast table stops: past the last pair of chairs
  const longTableEnd = (seats) => Math.max(4.15, ...seats.map(s => s.pos.z + 0.75));

  /* ---------------- props ---------------- */

  /* What the furniture inside is made of: polished oak, tartan or
     velvet upholstery, brass. One set per table, shared by every chair. */
  function furnitureMats(cloth) {
    return {
      wood: EstateMaterials.material('timber', { color: '#9a6e50', roughness: 0.42 }),
      cloth: cloth === 'velvet'
        ? CastleSurfaces.material('velvet', { color: '#741521', roughness: 0.82 })
        : new THREE.MeshStandardMaterial({ map: CastleProps.tartan(cloth || 'stewart'), roughness: 0.9 }),
      brass: CastleSurfaces.material('metal', { color: '#d4ab55', roughness: 0.35, metalness: 0.45 }),
    };
  }

  /* A chair at a seat, turned to face `face` (the table's centre, or
     straight across a long table). */
  function seatChair(g, mats, s, groundY, opts, offset) {
    const chair = CastleProps.chairMeshes(mats, opts);
    const f = s.face || V(0, 0, 0);
    const dx = f.x - s.pos.x, dz = f.z - s.pos.z;
    const ox = offset ? offset.x : 0, oz = offset ? offset.z : 0;
    chair.position.set(s.pos.x + ox, s.pos.y - groundY, s.pos.z + oz);
    chair.rotation.y = Math.atan2(-dx, -dz);
    g.add(chair);
    return chair;
  }

  /* Candles with a real light among them. The light's resting intensity
     is kept on it, so the flicker in `update` is a multiple of it. */
  function candleLight(g, x, y, z, intensity, range) {
    const L = new THREE.PointLight('#ffb85e', intensity, range, 2);
    L.position.set(x, y, z);
    L.userData.base = intensity;
    g.add(L);
    return L;
  }
  function pillarCandles(g, list, waxMat, flameMat, coreMat) {
    for (const [x, y, z, h, r] of list) {
      const c = CastleProps.pillar(x, y, z, h, r);
      g.add(new THREE.Mesh(c.wax, waxMat));
      g.add(new THREE.Mesh(c.flame, flameMat));
      g.add(new THREE.Mesh(c.core, coreMat));
    }
  }
  const flameMats = () => [
    CastleSurfaces.material('wax', { color: '#f2ead6', roughness: 0.6 }),
    new THREE.MeshBasicMaterial({ color: '#ffb54d' }),
    new THREE.MeshBasicMaterial({ color: '#fff3c4' }),
  ];

  /* The round table. A marquetry top — walnut, a band of oak and burr
     segments, brass rings and a star — on a moulded edge and an apron,
     carried on one great turned pedestal with four carved feet. A ring
     of high-backed chairs in velvet around a low central drum. The
     inlay is the top's own texture, not a disc laid on it, so there is
     nothing for it to flicker against. */
  function buildTable(land, props, seats, indoors) {
    const g = new THREE.Group();
    const y = land.heightAt(0, 0);
    g.position.set(0, y, 0);
    const n = seats.length;
    const R = n > 6 ? 1.85 : n > 4 ? 1.65 : 1.5;
    g.userData.radius = R;
    const m = furnitureMats('velvet');
    const dark = EstateMaterials.material('timber', { color: '#6e4c36', roughness: 0.45 });
    m.cloth.color.set('#af913b');
    const topMat = new THREE.MeshStandardMaterial({ map: CastleProps.marquetry(), roughness: 0.53, metalness: 0.04 });

    const TOP = 0.8, TH = 0.075;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(R, R, TH, 96), [m.wood, topMat, m.wood]);
    top.position.y = TOP - TH / 2;
    g.add(top);
    // a rounded edge under the inlaid face, well clear of its plane
    const lip = new THREE.Mesh(new THREE.TorusGeometry(R, 0.042, 10, 120), m.wood);
    lip.rotation.x = Math.PI / 2; lip.position.y = TOP - 0.05;
    g.add(lip);
    const apron = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.12, R - 0.12, 0.15, 72, 1, true), dark);
    apron.position.y = TOP - TH - 0.075; g.add(apron);
    const bead = new THREE.Mesh(new THREE.TorusGeometry(R - 0.12, 0.018, 6, 96), m.brass);
    bead.rotation.x = Math.PI / 2; bead.position.y = TOP - TH - 0.15; g.add(bead);
    const under = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.13, R - 0.13, 0.03, 48), dark);
    under.position.y = TOP - TH - 0.015; g.add(under);
    const ped = new THREE.Mesh(CastleProps.lathe([
      [0.5, 0], [0.52, 0.05], [0.46, 0.09], [0.3, 0.13], [0.21, 0.2], [0.25, 0.27], [0.3, 0.36],
      [0.27, 0.43], [0.18, 0.5], [0.15, 0.56], [0.2, 0.6], [0.34, 0.64], [0.5, 0.67], [0.0, 0.69],
    ], 32), dark);
    g.add(ped);
    for (let k = 0; k < 4; k++) {
      const a = k / 4 * Math.PI * 2 + Math.PI / 4;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.62), dark);
      foot.position.set(Math.cos(a) * 0.62, 0.075, Math.sin(a) * 0.62);
      foot.rotation.y = -a + Math.PI / 2;
      g.add(foot);
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 10), dark);
      toe.scale.set(1, 0.75, 1.2);
      toe.position.set(Math.cos(a) * 0.92, 0.07, Math.sin(a) * 0.92);
      g.add(toe);
    }

    for (const s of seats) seatChair(g, m, s, y, { back: 1.36 });

    // A low central drum keeps the sightline between seated players clear.
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(R*.231,R*.231,.125,48),dark);
    drum.position.y=TOP+.063;g.add(drum);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(R*.255,R*.255,.044,48),m.wood);
    EstateMaterials.uv(lid.geometry,1.15);
    lid.position.y=TOP+.147;g.add(lid);
    const goblet = CastleProps.lathe([[.05,0],[.052,.008],[.008,.018],[.008,.083],
      [.037,.1],[.064,.168],[.055,.21],[.05,.21],[.052,.17],[0,.115]],14);
    const glasses=[], slates=[];
    for(const s of seats) {
      const angle=Math.atan2(s.pos.x,s.pos.z);
      glasses.push(goblet.clone().translate(.185,TOP,R*.785).rotateY(angle));
      slates.push(new THREE.BoxGeometry(.235,.012,.14).translate(-.075,TOP+.006,R*.882).rotateY(angle));
    }
    if (seats.length) {
      const crystal = new THREE.MeshStandardMaterial({color:'#d8f1ff',roughness:.13,metalness:.15,
        transparent:true,opacity:.56,side:THREE.DoubleSide});
      g.add(new THREE.Mesh(EstateMaterials.merge(glasses),crystal));
      g.add(new THREE.Mesh(EstateMaterials.merge(slates),EstateMaterials.material('slate')));
    }
    goblet.dispose();
    for (const part of [...glasses,...slates]) part.dispose();
    g.userData.keyLight = candleLight(g,0,TOP+1.7,0,indoors?6:4,8);
    props.add(g);
    return g;
  }

  /* Breakfast: one long table down the middle of the great hall, a
     chair for everybody at the start of the game whether or not they
     come down, the table laid and loaded (see breakfast.js), and
     candelabra lit because it is that kind of house. */
  function buildLongTable(land, props, seats) {
    const g = new THREE.Group();
    const y = land.heightAt(0, 0);
    g.position.set(0, y, 0);
    const m = furnitureMats('velvet');
    const dark = EstateMaterials.material('timber', { color: '#6e4c36', roughness: 0.45 });
    const head = -2.45, len = longTableEnd(seats) - head, width = 1.5, cz = head + len / 2, TOP = 0.8;
    const top = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, len), m.wood);
    EstateMaterials.uv(top.geometry, 1.4);
    top.position.set(0, TOP - 0.04, cz); g.add(top);
    const apron = new THREE.Mesh(new THREE.BoxGeometry(width - 0.16, 0.14, len - 0.3), dark);
    apron.position.set(0, TOP - 0.15, cz); g.add(apron);
    const runner = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.008, len - 0.5),
      CastleSurfaces.material('linen', { color: '#e4c69b', roughness: .9 }));
    EstateMaterials.uv(runner.geometry, 0.5);
    runner.position.set(0, TOP + 0.004, cz); g.add(runner);
    for (const sz of [-1, 0, 1]) for (const sx of [-1, 1]) {
      const leg = new THREE.Mesh(CastleProps.turnedLeg(TOP - 0.08, 0.055, 14), dark);
      leg.position.set(sx * (width / 2 - 0.12), 0, cz + sz * (len / 2 - 0.25));
      g.add(leg);
    }
    const silver = CastleSurfaces.material('metal', { color: '#d6d8da', metalness: 0.5, roughness: 0.25 });
    for (const s of seats) s.chair = seatChair(g, m, s, y, { back: 1.2 }, V((s.pos.x > 0 ? 1 : -1) * 0.05, 0, 0));
    const [wax, flame, core] = flameMats();
    const candles = [];
    const lights = [1, 2].map(i => cz - len / 2 + 0.95 + i * ((len - 1.9) / 3));
    for (const z of lights) {
      const stem = new THREE.Mesh(CastleProps.lathe([[0.1, 0], [0.09, 0.03], [0.03, 0.06], [0.022, 0.36], [0.045, 0.38], [0, 0.39]], 16), silver);
      stem.position.set(0, TOP, z); g.add(stem);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.44), silver);
      arm.position.set(0, TOP + 0.33, z); g.add(arm);
      const pts = [];
      for (const dz of [-0.22, 0, 0.22]) {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.022, 0.04, 10), silver);
        const cy = TOP + (dz ? 0.34 : 0.39);
        cup.position.set(0, cy + 0.02, z + dz); g.add(cup);
        pts.push([0, cy + 0.04, z + dz, 0.22, 0.024]);
      }
      pillarCandles(g, pts, wax, flame, core);
      candles.push(candleLight(g, 0, TOP + 0.75, z, 2.6, 6.5));
    }
    Breakfast.lay(g, seats, { top: TOP, z0: head, z1: head + len, keep: lights });
    g.userData.candles = candles;
    props.add(g);
    return g;
  }

  /* The turret: a round oak table under red velvet, and on it what the
     Traitors decide with — the map of the house with its pieces, a
     dagger, a green poison bottle, a letter under black wax, a goblet of
     wine at each place, and a low tray of candles in the middle.
     Everything on the table stays under a hand's height: across it is
     the face of the other Traitor, and nothing stands in the way of it
     (the old five-armed candelabrum stood exactly at eye level). The
     light is low and warm, from the tray, so faces are lit from below. */
  function buildConclave(land, props, seats) {
    const g = new THREE.Group();
    const y = land.heightAt(0, 0);
    g.position.set(0, y, 0);
    const m = furnitureMats('velvet');
    const dark = EstateMaterials.material('timber', { color: '#5a3c2a', roughness: 0.45 });
    const darker = EstateMaterials.material('timber', { color: '#3c271b', roughness: 0.5 });
    const gold = CastleSurfaces.material('metal', { color: '#c9a24c', metalness: 0.5, roughness: 0.32 });
    const iron = CastleSurfaces.material('iron', { color: '#2d2b2a', metalness: 0.4, roughness: 0.55 });
    const pewter = CastleSurfaces.material('metal', { color: '#8d8f8e', metalness: 0.55, roughness: 0.38 });
    const parchment = CastleSurfaces.material('parchment', { roughness: 1 });
    const add = (geo, mat, x = 0, yy = 0, z = 0, ry = 0) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, yy, z); mesh.rotation.y = ry; g.add(mesh); return mesh;
    };
    const TOP = 0.8, R = 0.82;
    // the table: a thick top with a moulded edge, an apron, one carved pedestal on four feet
    add(new THREE.CylinderGeometry(R, R, 0.06, 64), dark, 0, TOP - 0.03, 0);
    const edge = add(new THREE.TorusGeometry(R, 0.03, 8, 64), darker, 0, TOP - 0.035, 0); edge.rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(R - 0.08, R - 0.08, 0.12, 48, 1, true), darker, 0, TOP - 0.12, 0);
    add(CastleProps.lathe([[0.2, 0], [0.18, 0.06], [0.1, 0.12], [0.08, 0.3], [0.12, 0.42], [0.075, 0.6],
                           [0.2, 0.7], [0.24, 0.74], [0, 0.74]], 24), dark);
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * Math.PI * 2 + Math.PI / 4;
      add(new THREE.BoxGeometry(0.5, 0.07, 0.09), darker, Math.cos(a) * 0.22, 0.035, Math.sin(a) * 0.22, -a);
    }
    // the cloth, with a gold braid round it
    add(new THREE.CylinderGeometry(R - 0.1, R - 0.1, 0.006, 64), CastleSurfaces.material('velvet', { color: '#661220', roughness: 0.85 }), 0, TOP + 0.003, 0);
    const braid = add(new THREE.TorusGeometry(R - 0.1, 0.008, 6, 64), gold, 0, TOP + 0.006, 0); braid.rotation.x = Math.PI / 2;

    // the map of the house, its corners held flat by rolled ends, and the pieces on it
    const map = add(new THREE.PlaneGeometry(0.5, 0.36), parchment, -0.2, TOP + 0.008, 0.18);
    map.rotation.x = -Math.PI / 2; map.rotation.z = 0.35;
    for (const e of [-1, 1]) {
      const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.38, 10), parchment);
      roll.position.set(e * 0.25, 0, 0.018);
      map.add(roll);
    }
    const pawn = CastleProps.lathe([[0.014, 0], [0.012, 0.006], [0.006, 0.012], [0.005, 0.026], [0.009, 0.032], [0, 0.04]], 10);
    const red = new THREE.MeshStandardMaterial({ color: '#8a1426', roughness: 0.4 });
    const ebony = new THREE.MeshStandardMaterial({ color: '#141010', roughness: 0.35 });
    [[-0.3, 0.12, red], [-0.16, 0.26, ebony], [-0.1, 0.1, ebony], [-0.26, 0.24, ebony], [-0.06, 0.2, red]].forEach(([x, z, mat]) =>
      add(pawn, mat, x, TOP + 0.009, z));
    // a dagger laid across the cloth
    const blade = add(new THREE.BoxGeometry(0.2, 0.004, 0.022), CastleSurfaces.material('metal', { color: '#c9ccd0', metalness: 0.7, roughness: 0.22 }),
      0.22, TOP + 0.01, 0.2, 0.6);
    blade.geometry.translate(0.1, 0, 0);
    add(new THREE.BoxGeometry(0.012, 0.012, 0.08), gold, 0.22, TOP + 0.012, 0.2, 0.6);
    const hilt = add(new THREE.CylinderGeometry(0.009, 0.01, 0.09, 8), ebony, 0.22, TOP + 0.012, 0.2, 0.6);
    hilt.rotation.z = Math.PI / 2; hilt.geometry.translate(0, 0.045, 0);
    // the poison: a small green bottle with a cork, and its stopper beside it
    const glass = new THREE.MeshStandardMaterial({ color: '#1f5a2a', roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.85 });
    add(CastleProps.lathe([[0.032, 0], [0.034, 0.01], [0.034, 0.06], [0.014, 0.085], [0.011, 0.105], [0.014, 0.11], [0, 0.11]], 14), glass, 0.3, TOP + 0.006, -0.18);
    add(new THREE.CylinderGeometry(0.009, 0.008, 0.02, 8), CastleSurfaces.material('leather', { color: '#8a6338' }), 0.36, TOP + 0.016, -0.14);
    // a letter, sealed in black wax
    add(new THREE.BoxGeometry(0.16, 0.003, 0.11), parchment, -0.12, TOP + 0.008, -0.3, 0.25);
    add(new THREE.CylinderGeometry(0.018, 0.018, 0.006, 14), ebony, -0.12, TOP + 0.012, -0.3);
    // the middle: a pewter tray of low candles, the only light in the room that matters
    add(new THREE.CylinderGeometry(0.2, 0.18, 0.018, 32), pewter, 0, TOP + 0.009, 0);
    const rim = add(new THREE.TorusGeometry(0.2, 0.008, 6, 32), pewter, 0, TOP + 0.018, 0); rim.rotation.x = Math.PI / 2;
    const [wax, flame, core] = flameMats();
    const pts = [[0, 0, 0.13, 0.034], [0.1, 0.05, 0.08, 0.028], [-0.09, 0.07, 0.1, 0.03], [-0.06, -0.1, 0.07, 0.026], [0.08, -0.08, 0.11, 0.03]]
      .map(([x, z, h, r]) => [x, TOP + 0.018, z, h, r]);
    pillarCandles(g, pts, wax, flame, core);
    // a goblet of wine at every place
    const gobletG = CastleProps.lathe([[0.04, 0], [0.035, 0.008], [0.008, 0.02], [0.008, 0.09], [0.035, 0.11], [0.045, 0.17], [0.041, 0.17], [0.03, 0.115], [0, 0.11]], 14);
    const wine = new THREE.MeshStandardMaterial({ color: '#3d0610', roughness: 0.1, metalness: 0.2 });
    for (const s of seats) {
      seatChair(g, m, s, y, { back: 1.55, arms: true });
      const d = Math.hypot(s.pos.x, s.pos.z) || 1;
      const gx = s.pos.x / d * 0.58 + (-s.pos.z / d) * 0.16, gz = s.pos.z / d * 0.58 + (s.pos.x / d) * 0.16;
      add(gobletG, gold, gx, TOP + 0.006, gz);
      add(new THREE.CylinderGeometry(0.037, 0.037, 0.003, 14), wine, gx, TOP + 0.006 + 0.155, gz);
    }
    g.userData.candles = [candleLight(g, 0, TOP + 0.42, 0, 5.2, 7)];
    props.add(g);
    return g;
  }

  function buildFirePit(land, props) {
    const y = land.heightAt(0, 0);
    const fire = EstateFire.build({ scale: 1.45, light: 14, range: 34, logs: 6 });
    fire.position.set(0, y, 0);
    fire.userData.want = 1;
    props.add(fire);

    const apron = new THREE.Mesh(new THREE.CylinderGeometry(2.3,2.35,.12,36),EstateMaterials.material('rock',{color:'#34312d'}));
    apron.position.set(0,y+.03,0);props.add(apron);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.65,.09,8,40),EstateMaterials.material('iron'));
    rim.rotation.x=Math.PI/2;rim.position.set(0,y+.38,0);props.add(rim);
    // stones to sit on, and something for the light to fall on
    const mat = EstateMaterials.material('rock', { color: '#aaa9a0', flatShading: true });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.2;
      const r = 2.5 + (i % 3) * 0.18;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34 + (i % 4) * 0.05, 0), mat);
      EstateMaterials.uv(s.geometry,.7);s.position.set(x, land.heightAt(x, z) + 0.15, z);
      s.scale.set(1.2, 0.72, 1.0);
      s.rotation.y = a;
      props.add(s);
    }
    return fire;
  }

  return { build, HOURS, seatLayout };
})();

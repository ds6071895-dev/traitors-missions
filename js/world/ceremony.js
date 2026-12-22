/* The welcome court. The brass eye on the standards is repeated on the
   sealed cards. Only the common musical cues affect the public set. */
const Ceremony = (() => {
  function standard() {
    const canvas = document.createElement('canvas');
    canvas.width = 384; canvas.height = 768;
    const c = canvas.getContext('2d');
    const cloth = c.createLinearGradient(0, 0, 384, 0);
    for (let i = 0; i <= 12; i++) cloth.addColorStop(i / 12, i % 2 ? '#174138' : '#09211f');
    c.fillStyle = cloth;
    c.fillRect(0, 0, 384, 768);
    c.strokeStyle = c.fillStyle = '#edc579';
    for (const d of [14, 25]) {
      c.lineWidth = d === 14 ? 6 : 2;
      c.beginPath(); c.moveTo(d,d); c.lineTo(384-d,d); c.lineTo(384-d,655-d);
      c.lineTo(192,763-d); c.lineTo(d,655-d); c.closePath(); c.stroke();
    }
    c.translate(192,335);
    for (let i=0; i<48; i++) {
      c.rotate(Math.PI/24);
      c.fillRect(-1,106,2,i%6===0 ? 47 : i%2 ? 12 : 25);
    }
    const ring = (r,w) => {
      c.beginPath(); c.arc(0,0,r,0,2*Math.PI); c.lineWidth=w; c.stroke();
    };
    ring(96,3); ring(89,1); ring(26,7); ring(8,6);
    c.beginPath(); c.moveTo(-78,0); c.quadraticCurveTo(0,-84,78,0);
    c.quadraticCurveTo(0,84,-78,0); c.closePath(); c.stroke();
    for(const side of [-1,1]) {
      c.save(); c.scale(1,side);
      c.fillRect(-1,159,2,118);
      for (const y of [180,208,276]) {
        c.save(); c.translate(0,y); c.rotate(Math.PI/4); c.fillRect(-7,-7,14,14); c.restore();
      }
      c.restore();
    }
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    return new THREE.MeshStandardMaterial({map, side:THREE.DoubleSide, roughness: .95});
  }

  // The compass is just above the stone paving. Both the welcome and
  // the view from the house use this point in estate coordinates.
  const centre = () => new THREE.Vector3(0, EstateLayout.anchors.welcome[1] + .13, -3.4);

  function build(parent, centre, seats) {
    const g = new THREE.Group();
    g.name = 'Welcome court';
    g.position.copy(centre); parent.add(g);
    const brass = new THREE.MeshStandardMaterial({color:'#e6b764', metalness:.48, roughness:.33});
    const iron = EstateMaterials.material('iron');
    const velvet = CastleSurfaces.material('velvet', {color:'#193b34'});
    const cloth = standard();
    const fires = [], banners = [], blockers = [];
    const mesh = (geo, mat, x,y,z) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x,y,z); g.add(m);
      return m;
    };
    // Contact shadows sit on the gravel, paving or compass, whichever is
    // uppermost. They are only for the stationary welcome positions.
    const disc = document.createElement('canvas');
    disc.width = disc.height = 96;
    const ctx = disc.getContext('2d'), fade = ctx.createRadialGradient(48,48,5,48,48,48);
    fade.addColorStop(0,'rgba(20,10,8,.68)'); fade.addColorStop(1,'rgba(20,10,8,0)');
    ctx.fillStyle = fade; ctx.fillRect(0,0,96,96);
    const shade = new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(disc),transparent:true,depthWrite:false});
    function shadow(x,z,w) {
      const y = Math.hypot(x,z-1.23) <= 2.33 ? .008 : z < -.6 ? -.017 : -.035;
      mesh(new THREE.PlaneGeometry(w,w*.73),shade,x,y,z).rotation.x = -Math.PI/2;
    }
    if (seats) shadow(0,0,1.2);
    for (const seat of seats || []) if (!seat.local) shadow(seat.home.x,seat.home.z-centre.z,1.08);
    const turned = (x,z,profile,mat) => mesh(CastleProps.lathe(profile,24),mat,x,0,z);
    const block = (x,z,r) => blockers.push({pos:new THREE.Vector3(x,0,z).add(centre),r});
    // A carpet from the stairs, ending in a compass at the gathering.
    mesh(new THREE.BoxGeometry(2.75,.012,15),velvet,0,-.014,-7.3);
    for (const side of [-1,1]) {
      for (const x of [1.24,1.32]) mesh(new THREE.BoxGeometry(.025,.013,15),brass,x*side,-.012,-7.3);
    }
    mesh(new THREE.CylinderGeometry(2.32,2.34,.04,96), brass,0,-.022,1.23);
    const compass = new THREE.MeshStandardMaterial({map:CastleProps.marquetry(),roughness:.56});
    mesh(new THREE.CircleGeometry(2.28,96),compass,0,.001,1.23).rotation.x = -Math.PI/2;
    for (const side of [-1,1]) {
      const x = side*2.68, z = -2.12;
      block(x,z,.67); shadow(x,z,1.5);
      turned(x,z,[[.32,0],[.32,.1],[.2,.15],[.17,.3],[.08,.38],[.04,.52],[.032,3.85]],iron);
      turned(x,z,[[.085,3.68],[.1,3.74],[.05,3.8],[.12,3.92],[0,4.2]],brass);
      mesh(new THREE.CylinderGeometry(.027,.027,1.78,12),brass,x,3.59,z).rotation.z=Math.PI/2;
      const geo = new THREE.PlaneGeometry(1.44,2.85,32,14);
      const p = geo.attributes.position;
      for (let i=0; i<p.count; i++) {
        const u = Math.abs(p.getX(i))/.72, v = geo.attributes.uv.getY(i);
        p.setY(i,p.getY(i)+.42*u*(1-v));
        geo.attributes.uv.setY(i,v+.15*u*(1-v));
      }
      const banner = mesh(geo,cloth,x,2.15,z+.18);
      banner.rotation.y = -side*.18;
      banners.push(banner);

      const bx = side*1.64, bz = -.48;
      block(bx,bz,.6); shadow(bx,bz,1.45);
      turned(bx,bz,[[.31,0],[.31,.07],[.24,.13],[.21,.19],[.12,.27],[.09,.64],[.16,.72],
        [.12,.83],[.26,.89],[.36,1.07],[.36,1.12],[0,1.12]],iron);
      for (const [y,r] of [[.08,.3],[.28,.135],[.7,.17],[.88,.26],[1.1,.38]]) {
        turned(bx,bz,[[r-.02,y-.035],[r,y-.02],[r,y+.018],[r-.02,y+.03]],brass);
      }
      const fire = EstateFire.build({stones:false, logs:0, light:3.2, range:5, scale:.45});
      fire.position.set(bx,1.03,bz); g.add(fire); fires.push(fire);
    }
    let rise = 0, duration = 0;
    return {
      blockers,
      swell(seconds) { duration = seconds; rise = seconds; },
      update(dt,t) {
        const reduced = GameState.data.settings.reducedMotion;
        rise = Math.max(0,rise-dt);
        const beat = rise && !reduced ? Math.sin(Math.PI * (1-rise/duration)**2) : 0;
        for (let i=0;i<2;i++) {
          const time = reduced ? i : t+i;
          ForestKit.animateFire(fires[i],time,1+beat*1.7);
          EstateFire.update(fires[i],time);
          const geo = banners[i].geometry;
          if (reduced && geo.userData.still) continue;
          geo.userData.still = reduced;
          const p = geo.attributes.position;
          for (let j=0; j<p.count; j++) {
            const x = p.getX(j), drop = (1.43-p.getY(j))/2.86;
            p.setZ(j,.032*Math.sin(19*x+drop*2)+drop*(.18+.14*Math.sin(6*x+drop*3+time*2.1)));
          }
          p.needsUpdate = true; geo.computeVertexNormals();
        }
      },
    };
  }
  return { build, centre };
})();

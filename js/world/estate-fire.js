/* A central plume and smaller fires around the fuel. Each stands upright
   in the world, turning only about the vertical so the feet stay planted
   even when the camera is down at the lip of the pit. */
const EstateFire = (() => {
  function flameMaterial(low) {
    return new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, premultipliedAlpha: true,
      uniforms: { time: { value: 0 }, tint: { value: new THREE.Color() } },
      defines: low ? { LOW_FIRE: 1 } : {},
      vertexShader: `
        varying vec2 vUv;
        varying float seed;
        void main() {
          vUv = uv;
          seed = dot(modelMatrix[3].xz, vec2(7.31, 4.83));
          vec4 p = modelViewMatrix * vec4(0., position.y, 0., 1.);
          p.x += position.x * length(modelMatrix[0].xyz);
          gl_Position = projectionMatrix * p;
        }`,
      fragmentShader: `
        uniform float time;
        uniform vec3 tint;
        varying vec2 vUv;
        varying float seed;

        float hash(vec2 p) {
          vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973));
          q += dot(q, q.yzx + 33.33);
          return fract((q.x + q.y) * q.z);
        }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f*f*(3. - 2.*f);
          return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),
                     mix(hash(i+vec2(0,1)), hash(i+1.), f.x), f.y);
        }
        void main() {
          float x = vUv.x * 2. - 1., y = vUv.y;
          // Carry broad eddies upward, then fold finer strands through them.
          vec2 p = vec2(x * 3.2 + seed, y * 5.5 - time * 3.);
          float bend = noise(p * .72 + vec2(time * .45, 0.)) - .5;
          float axis = x + bend * (.18 + .64*y) + .09*y*sin(7.*y - time*2. + seed);
          p.x += bend * 1.6;
          float n = noise(p) * .56 + noise(p * vec2(2.8,1.7) - time * .6) * .31;
          #ifdef LOW_FIRE
            n += .065;
          #else
            n += noise(p * vec2(6.7,4.3) + time) * .13;
            n += (noise(p * vec2(14.,9.) - time) - .5) * .09;
          #endif
          float fuel = .86 - y - abs(axis) * (1.14 - .46*y);
          float heat = fuel + (n - .5) * 1.12;
          float edge = smoothstep(0., .10, y) * (1. - smoothstep(.83, 1., y))
                     * (1. - smoothstep(.73, 1., abs(x)));
          float body = smoothstep(.065, .19, heat) * edge;
          float glow = max(0., 1. - length(vec2(x, (y-.24)*1.34)));
          // A saturated rim, an incandescent heart and a soft additive halo.
          vec3 rim = tint*tint * .78;
          vec3 colour = mix(rim, tint, smoothstep(.1,.38,heat));
          colour = mix(colour, vec3(1.,.98,.85), smoothstep(.31,.82,heat));
          gl_FragColor = vec4(colour * body + rim * glow * glow * .42 * edge, body * .91);
        }`,
    });
  }

  function build(opts = {}) {
    const fire = ForestKit.buildFire({ ...opts, flames: false });
    const low = GameState.data.settings.quality === 'low';
    const data = fire.userData;
    data.base.range = data.light.distance;
    for (const child of fire.children) {
      if (!child.isMesh) continue;
      const log = child.geometry.type === 'CylinderGeometry';
      child.material.dispose();
      child.material = log ? EstateMaterials.material('timber', { color: '#794532' })
                           : EstateMaterials.material('rock', { color: '#aaa49b' });
      EstateMaterials.uv(child.geometry, log ? .7 : 2);
      if (log) {
        // Lean the split ends together over the coals.
        const a = Math.atan2(child.position.z, child.position.x);
        child.position.y = .38;
        child.scale.y = .82;
        child.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0),
          new THREE.Vector3(-Math.cos(a + .45), .56, -Math.sin(a + .45)).normalize());
      }
    }
    if (opts.logs !== 0) {
      const coal = new THREE.IcosahedronGeometry(1, 0);
      // Dark crust on top, hot seams between the pieces.
      const shades = [];
      for (let i = 0; i < coal.attributes.position.count; i++) {
        const h = 1 - U.smoothstep(-.5, .85, coal.attributes.position.getY(i));
        shades.push(.04 + h, h * h, h * h);
      }
      coal.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
      const coals = data.coals = new THREE.InstancedMesh(coal,
        new THREE.MeshBasicMaterial({ vertexColors: true }), low ? 64 : 128);
      coal.addEventListener('dispose', () => coals.dispose());
      const stone = new THREE.Object3D();
      const colour = new THREE.Color();
      for (let i = 0; i < coals.count; i++) {
        const a = i * 2.4, r = .9 * Math.sqrt(i / coals.count);
        stone.position.set(Math.cos(a) * r, .13 + .05 * Math.sin(i * 7), Math.sin(a) * r);
        stone.rotation.set(.2, a, .4);
        stone.scale.set(.17, .085, .12);
        stone.updateMatrix();
        coals.setMatrixAt(i, stone.matrix);
        coals.setColorAt(i, colour.setScalar(.025 + .97 * Math.pow(.5 + .5 * Math.sin(i * 17), 3)));
      }
      fire.add(coals);
    }
    const material = flameMaterial(low);
    const plane = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0);
    const plumes = data.plumes = [];
    const count = low ? 3 : 5;
    for (let i = 0; i <= count; i++) {
      const plume = new THREE.Mesh(plane, material);
      const a = (i - 1) * Math.PI * 2 / count;
      if (i) plume.position.set(.52 * Math.cos(a), .08, .52 * Math.sin(a));
      plumes.push(plume);
      fire.add(plume);
    }
    const halo = data.halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: FXTex.dotTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    // The estate casts camera-independent rays for solid obstructions.
    halo.raycast = () => {};
    halo.renderOrder = 2;
    fire.add(halo);
    const n = low ? 38 : 104;
    const geo = new THREE.BufferGeometry();
    for (const key of ['position', 'color']) {
      geo.setAttribute(key, new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    }
    const sparks = data.sparks = new THREE.Points(geo, new THREE.PointsMaterial({
      map: FXTex.dotTexture(), size: .07, transparent: true, vertexColors: true,
      depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    sparks.frustumCulled = false;
    sparks.renderOrder = 3;
    fire.add(sparks);
    update(fire, 0);
    return fire;
  }

  function update(fire, t, boost = 1) {
    const { plumes, sparks, light, coals, halo } = fire.userData;
    if (GameState.data.settings.reducedMotion) t = 0;
    ForestKit.animateFire(fire, t, boost);
    const surge = Math.max(0, boost - 1);
    const width = Math.min(1, boost) ** .4 + surge * .075;
    const height = Math.min(1, boost) + surge * .34;
    const uniforms = plumes[0].material.uniforms;
    uniforms.time.value = t;
    uniforms.tint.value.copy(light.color).convertLinearToSRGB();
    halo.position.y = .8 * height;
    halo.scale.set(4.2 * width, 4 * height, 1);
    halo.material.color.copy(light.color);
    halo.material.opacity = .21 + .02 * surge + .025 * Math.sin(t * 7);
    for (let i = 0; i < plumes.length; i++) {
      const pulse = 1 + .08 * Math.sin(5.1 * t + i) + .06 * Math.sin(8.3 * t + 4 * i);
      plumes[i].scale.set((i ? 1.08 : 2.15) * width, (i ? 1.44 : 2.55) * height * pulse, 1);
    }
    if (coals) coals.material.color.copy(light.color).multiply(light.color).multiplyScalar(1.7 + .3 * Math.sin(6 * t));
    const { position, color } = sparks.geometry.attributes;
    sparks.material.color.copy(light.color);
    for (let i = 0; i < position.count; i++) {
      const a = i * 2.4;
      const u = (i * .618 + t * (.4 + .12 * Math.sin(i * 31))) % 1;
      const r = .2 + .38 * Math.abs(Math.sin(i * 13)) + u * (.38 + surge * .11);
      const drift = a + 1.6 * u + .28 * Math.sin(7 * u + a);
      const y = .15 + u * (3.1 + 1.25 * Math.sin(i * 9)) * height;
      position.setXYZ(i, r * Math.cos(drift) + .12 * u * Math.sin(t + a), y, r * Math.sin(drift));
      const heat = Math.sin(Math.PI * u) ** 2 * (.7 + .3 * Math.sin(12 * t + i));
      color.setXYZ(i, heat, heat * heat, heat * heat);
    }
    position.needsUpdate = color.needsUpdate = true;
  }

  return { build, update };
})();

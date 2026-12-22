/* WebGL review: THREE_TEST_ASSET can point to a local copy of Three r160.
   Set ESTATE_REVIEW_DIR to keep the rendered window views. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { createServer } = require('../server');

(async () => {
  const app = createServer();
  await new Promise(resolve => app.server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH,
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (/WebGLProgram|shader error/i.test(m.text())) errors.push(m.text()); });
    await page.route('https://fonts.googleapis.com/**', r => r.fulfill({ contentType: 'text/css', body: '' }));
    if (process.env.THREE_TEST_ASSET) await page.route('https://cdn.jsdelivr.net/npm/three@*/**',
      r => r.fulfill({ path: process.env.THREE_TEST_ASSET, contentType: 'text/javascript' }));
    await page.goto('http://127.0.0.1:' + app.server.address().port);
    await page.evaluate(() => { Game.enterShow(); Engine.clearView(); });
    for (const quality of ['low', 'high']) {
      await page.evaluate(async q => {
        GameState.data.settings.quality = q;
        await EstateMaterials.preload();
        // Take the outdoor approach as the reference for this quality level.
        const approach = Stage.build({ seed: 42, hour: 'golden' });
        Engine.renderer.render(approach.scene, approach.camera);
        const road = approach.land.group.getObjectByName('estate-road');
        window.approachRoad = road.geometry.attributes.position.array.slice();
        approach.dispose(); Engine.clearView();
      }, quality);
      for (const [room, hour, eye, target] of [
        ['great', 'morning', [-12.85, 1.65, 19.22], [0, 2.3, 87.4]],
        ['gallery', 'golden', [23.3, 1.7, -2.78], [19, 3.5, 8]],
        ['bed2', 'night', [18.6, 1.65, 8.9], [20, 2.25, -2]],
      ]) {
        const image = await page.evaluate(({room, hour, eye, target}) => {
          const stage = Stage.build({ seed: 42, room, hour, weather: hour === 'night' ? 'rain' : 'clear' });
          const { land, camera, scene } = stage;
          stage.claudia.visible = false;
          const point = ([x,y,z]) => land.toWorld(x,z).setY(y);
          camera.position.copy(point(eye));
          camera.lookAt(point(target));
          camera.fov = 69; camera.aspect = 1.5; camera.updateProjectionMatrix();
          land.update(.016, camera.position, 1);
          Engine.renderer.render(scene, camera);
          const estate = land.group.getObjectByName('highland-estate');
          for (const name of ['estate-road', 'estate-terrain', 'glen-ridge-2', 'ardross-stone', 'ardross-slate']) {
            if (!estate?.getObjectByName(name)) throw Error('Missing ' + name);
          }
          const road = estate.getObjectByName('estate-road').geometry.attributes.position.array;
          if (road.length !== approachRoad.length || !road.every((v,i) => v === approachRoad[i]))
            throw Error('The drive seen through the windows differs from the arrival');
          // Changing the stage origin must never move the porch relative to the hall.
          const hall = CastleLayout.byId('hall');
          if (estate.localToWorld(new THREE.Vector3(0,23.1,-31.4)).distanceTo(land.toWorld(0,hall.z1)) > .001)
            throw Error('Hall and porch diverged in ' + room);
          if (room === 'great') {
            // A gable end, corbel or upper sash can project through an
            // adjoining room even when all of the window centres are clear.
            const p = new THREE.Vector3();
            for (const mesh of estate.children.filter(o => o.name.startsWith('ardross-'))) {
              const pos = mesh.geometry.attributes.position;
              for (let i = 0; i < pos.count; i++) {
                p.fromBufferAttribute(pos,i).add(estate.position);
                const r = CastleLayout.roomAt(p.x,p.z);
                if (r && CastleLayout.insideRoom(r,p.x,p.z,.26) && p.y > (r.y || 0) && p.y < (r.y || 0) + r.h)
                  throw Error(mesh.name + ' inside ' + r.id + ' at ' + p.toArray());
              }
            }
            const ray = new THREE.Raycaster();
            for (const r of CastleLayout.ROOMS) for (const w of CastleInterior.windowsFor(r)) {
              const s = w.span && (w.span[0]+w.span[1])/2;
              const [x,z,dx,dz] = w.side ? {
                n:[s,r.z0,0,-1], s:[s,r.z1,0,1], w:[r.x0,s,-1,0], e:[r.x1,s,1,0],
              }[w.side] : [r.cx+r.r*Math.cos(w.a),r.cz+r.r*Math.sin(w.a),Math.cos(w.a),Math.sin(w.a)];
              ray.set(land.toWorld(x,z).setY((r.y || 0)+w.y[0]+.64), new THREE.Vector3(dx,0,dz));
              const hit = ray.intersectObject(estate)[0];
              if (hit && hit.distance < 4) throw Error('Obstruction at ' + r.id + ' window ' + w.side);
            }
          }
          const image = Engine.renderer.domElement.toDataURL();
          stage.dispose(); Engine.clearView();
          return image;
        }, {room, hour, eye, target});
        if (process.env.ESTATE_REVIEW_DIR) {
          fs.mkdirSync(process.env.ESTATE_REVIEW_DIR, {recursive:true});
          fs.writeFileSync(path.join(process.env.ESTATE_REVIEW_DIR, quality+'-'+room+'.png'), Buffer.from(image.split(',')[1], 'base64'));
        }
        console.log('Checked', quality, room, hour);
      }
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); await app.close(); }
})().catch(e => { console.error(e); process.exit(1); });

/* Nobody's face is behind a card when somebody goes for Claudia, and her
   portrait in the lobby really does get crosser. Needs the real three.js:
   see figure.test.js for how to point THREE_CJS at one. */
const H = require('./harness');
const { test, eq, ok, report } = H;
let THREE = null;
try { THREE = require(process.env.THREE_CJS || 'three'); } catch (e) { THREE = null; }
if (!THREE) { console.log('\ncards — skipped: set THREE_CJS to a three.cjs to run it'); report(); return; }

const ctx = H.load(['js/core/util.js', 'js/core/look.js', 'js/entities/figure-skeleton.js', 'js/entities/figure-body.js',
  'js/entities/figure-clips.js', 'js/entities/figure-anim.js', 'js/entities/figure.js', 'js/core/cameo.js', 'js/scenes/claudia-gag.js'], {
  THREE, GameState: { settings: {}, data: { settings: { quality: 'medium' } } }, Engine: { disposeObject() {} }, document: { getElementById: () => null },
});
const V = (x, y, z) => new THREE.Vector3(x, y, z);

test('the picture goes down exactly as far as the face needs, on any screen', () => {
  const G = ctx.ClaudiaGag;
  for (const aspect of [16 / 9, 844 / 390, 390 / 844]) {
    const cam = new THREE.PerspectiveCamera(36, aspect, 0.1, 100);
    cam.position.set(0, 1.5, 2.6); cam.lookAt(0, 1.5, 0); cam.updateMatrixWorld(true); cam.updateProjectionMatrix();
    const head = { top: V(0, 1.8, 0), chin: V(0, 1.45, 0) }, card = { bottom: 0.4, half: 0.4 };
    const s = G.room(cam, [head], card);
    ok(s > 0, 'it was under the card');
    cam.setViewOffset(aspect, 1, 0, -s, aspect, 1);
    const top = (1 - head.top.clone().project(cam).y) / 2;
    ok(Math.abs(top - 0.42) < 1e-6, 'and now it is just clear of it: ' + top);
    eq(G.room(cam, [{ top: V(0, 1.2, 0), chin: V(0, 0.9, 0) }], card), 0, 'nobody up there, nothing moves');
    eq(G.room(cam, [{ top: V(0, 1.8, 4), chin: V(0, 1.45, 4) }], card), 0, 'nor for somebody behind the lens');
  }
});

test('tap by tap her brows come down, and then she gets over it', () => {
  const C = ctx.Cameo, s = C.build(), brow = s.fig.userData.rig.by.brow_l, run = (n) => { for (let i = 0; i < n; i++) C.step(s, 1 / 30); };
  run(40);
  const tilt = [Math.abs(brow.rotation.z)], reach = [s.camera.position.z];
  for (let n = 1; n <= C.TOP; n++) { C.cross(n); run(40); tilt.push(Math.abs(brow.rotation.z)); reach.push(s.camera.position.z); }
  ok(tilt[6] > tilt[4] && tilt[4] > tilt[3] && tilt[3] > tilt[2] && tilt[2] > tilt[0], tilt.map(x => x.toFixed(3)).join(' '));
  ok(reach.every((z, i) => !i || z < reach[i - 1]), 'leaning in all the while');
  ok(s.puffs.some(p => p.visible), 'and steaming');
  C.calm(); run(150);
  eq([C.level, s.puffs.some(p => p.visible)], [0, false]);
});
report();

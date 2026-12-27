/* WebGL review: THREE_TEST_ASSET can point to a local copy of Three r160.
   Set ESTATE_REVIEW_DIR to keep the rendered fire views. */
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
    const page = await browser.newPage({ viewport: { width: 864, height: 486 } });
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
        GameState.data.settings.reducedMotion = false;
        await EstateMaterials.preload();
        const finale = window.finale = new FinaleScene();
        const players = [0, 1, 2, 3].map(seat => ({ seat, id: String(seat), local: seat === 1, name: 'Player ' + seat }));
        const stage = finale.stage = Stage.build({ seed: 42, hour: 'night', dress: 'fire', players });
        stage.camera.aspect = 16 / 9;
        stage.setCinematic(true, 'wide', { cut: true });
      }, quality);
      for (const shot of ['wide', 'fireTight', 'traitor', 'faithful', 'settled', 'decision', 'claudia', 'firstPerson', 'reduced']) {
        const image = await page.evaluate(shot => {
          const stage = finale.stage;
          const fire = stage.fire.userData;
          const tick = seconds => {
            for (let i = 0; i < seconds * 20; i++) finale.update(.05);
          };
          if (shot === 'traitor' || shot === 'faithful') {
            stage.setShot('fireHero', { cut: true });
            finale._flare(shot);
            tick(.8);
            if (fire.light.intensity < fire.base.light * 4 || !finale._embers) throw Error('Missing reveal flare');
          } else if (shot === 'settled') {
            tick(7);
            stage.setShot('fire', { cut: true });
            tick(.05);
            if (finale._settle || finale._embers || fire.want !== 1 || fire.light.distance !== fire.base.range ||
                fire.light.color.getHex() !== fire.base.colour.getHex()) throw Error('Fire did not cool down');
          } else if (shot === 'decision') {
            finale._settle = Reveal.ignite(stage.fire, '#ffcf6a', 3.4, true);
            tick(.35);
          } else if (shot === 'firstPerson') {
            tick(1.5);
            if (finale._settle || fire.want !== 1) throw Error('Decision colour still active');
            stage.setCinematic(false);
            tick(2);
          } else if (shot === 'reduced') {
            GameState.data.settings.reducedMotion = true;
            stage.setCinematic(true, 'fireHero', { cut: true });
            finale._flare('traitor');
            tick(.8);
            if (finale._embers || fire.plumes[0].material.uniforms.time.value !== 0) throw Error('Motion still active');
          } else {
            stage.setShot(shot, { cut: true });
            if (shot === 'fireTight') stage.flare(.38);
            tick(1);
          }
          Engine.renderView(stage.view);
          if (shot === 'traitor' || shot === 'faithful' || shot === 'settled') {
            // Sample a patch above the logs. Check the rendered colour, including
            // the shader and its return to firelight, independently of the light.
            const gl = Engine.renderer.getContext();
            const pixels = new Uint8Array(80 * 60 * 4);
            gl.readPixels(gl.drawingBufferWidth / 2 - 40, gl.drawingBufferHeight / 2 - 55,
              80, 60, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
            let r = 0, g = 0, b = 0;
            for (let i = 0; i < pixels.length; i += 4) {
              r += pixels[i]; g += pixels[i + 1]; b += pixels[i + 2];
            }
            const correct = shot === 'traitor' ? r > g * 1.2 : shot === 'faithful' ? g > r * 1.2 : r > g && g > b;
            if (!correct) throw Error('Unexpected ' + shot + ' colour ' + [r, g, b]);
          }
          return Engine.renderer.domElement.toDataURL();
        }, shot);
        if (process.env.ESTATE_REVIEW_DIR) {
          fs.mkdirSync(process.env.ESTATE_REVIEW_DIR, {recursive:true});
          fs.writeFileSync(path.join(process.env.ESTATE_REVIEW_DIR, quality+'-'+shot+'.png'), Buffer.from(image.split(',')[1], 'base64'));
        }
        console.log('Checked', quality, shot);
      }
      await page.evaluate(() => { finale.stage.dispose(); Engine.clearView(); });
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); await app.close(); }
})().catch(e => { console.error(e); process.exit(1); });

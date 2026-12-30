const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

module.exports = async function roundtableBrowser(browser, origin) {
  const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
  const overlays = html.slice(html.indexOf('<div id="slate-count"'), html.indexOf('<!-- Voice chat has'));
  const page = await browser.newPage({ hasTouch: true, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    await page.goto(origin + '/health');
    await page.setContent('<!doctype html><link rel="stylesheet" href="/css/style.css">' + overlays);
    for (const name of ['util', 'state', 'chores', 'session', 'net', 'transports', 'roomui']) {
      await page.addScriptTag({ url: origin + '/js/core/' + name + '.js' });
    }
    await page.evaluate(() => {
      window.VoiceChat = { openFloor() {}, available: true };
      GameState.load();
      Session.startParty({ seed: 23, rehearsal: true, parts: ['table'],
        players: Array.from({ length: 12 }, (_, i) => ({ id: 'p' + i, local: !i, name: 'Contestant No ' + i })) });
      Net.connect(Transports.SoloTransport);
    });
    const fits = async selector => {
      const box = await page.locator(selector).boundingBox();
      assert.ok(box && box.x >= 0 && box.y >= 0 && box.x + box.width <= page.viewportSize().width + 1
        && box.y + box.height <= page.viewportSize().height + 1, selector + ' fits ' + JSON.stringify(box));
    };
    await page.evaluate(() => {
      RoomUI.hideAll();
      RoomUI.slateCount(Session.state.players.map(p => [p.id, 1]), 'p0', '12 / 12');
    });
    await page.setViewportSize({ width: 320, height: 568 });
    await fits('#slate-count');
    assert.equal(await page.locator('#slate-count span').count(), 12);
    assert.equal(await page.locator('#slate-count .scored').evaluate(e => getComputedStyle(e).animationName), 'none');
    assert.deepEqual(errors, []);
    console.log('PASS: twelve-name tally fits a phone, with reduced motion');
  } finally { await page.close(); }
};

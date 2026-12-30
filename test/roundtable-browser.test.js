const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

module.exports = async function roundtableBrowser(browser, origin) {
  const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
  const overlays = html.slice(html.indexOf('<div id="table-call"'), html.indexOf('<!-- Voice chat has'));
  const page = await browser.newPage({ hasTouch: true, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    await page.goto(origin + '/health');
    await page.setContent('<!doctype html><link rel="stylesheet" href="/css/style.css">' + overlays);
    for (const name of ['util', 'state', 'chores', 'session', 'net', 'transports', 'roomui', 'notebook']) {
      await page.addScriptTag({ url: origin + '/js/core/' + name + '.js' });
    }
    await page.evaluate(() => {
      window.VoiceChat = { openFloor() {}, available: true };
      GameState.load();
      Session.startParty({ seed: 23, rehearsal: true, parts: ['table'],
        players: Array.from({ length: 12 }, (_, i) => ({ id: 'p' + i, local: !i, name: 'Contestant No ' + i })) });
      Net.connect(Transports.SoloTransport);
      Session.dispatch({ type: 'openFloor', all: true, seconds: 60 });
      RoomUI.showFloor(Session.state.floor);
      RoomUI.tableCall(Session.state, Date.now());
    });
    const fits = async selector => {
      const box = await page.locator(selector).boundingBox();
      assert.ok(box && box.x >= 0 && box.y >= 0 && box.x + box.width <= page.viewportSize().width + 1
        && box.y + box.height <= page.viewportSize().height + 1, selector + ' fits ' + JSON.stringify(box));
    };
    await page.setViewportSize({ width: 320, height: 568 });
    assert.equal(await page.locator('#call-target option').count(), 12);
    assert.equal(await page.locator('#call-target option[value=p0]').count(), 0);
    await page.selectOption('#call-target', 'p11');
    for (const id of ['#floor-bar', '#floor-done', '#call-target', '#call-submit']) await fits(id);
    await page.tap('#call-submit');
    await page.waitForFunction(() => Session.state.finale.challenges.length === 1);
    await page.evaluate(() => RoomUI.tableCall(Session.state, Date.now()));
    assert.equal(await page.locator('#call-submit').isDisabled(), true);
    assert.match(await page.locator('#call-news').innerText(), /Contestant No 0 calls out Contestant No 11/);
    await page.evaluate(() => {
      Session.state.players[0].local = false;
      Session.state.players[11].local = true;
      RoomUI.tableCall(Session.state, Date.now());
    });
    assert.match(await page.locator('#call-news').innerText(), /How do you respond/);
    await page.evaluate(() => Notebook.toggle(true));
    assert.match(await page.locator('#nb-panel').innerText(), /Contestant No 0 called out you/i);
    await page.evaluate(() => Notebook.toggle(false));
    assert.equal(await page.locator('#call-submit').isDisabled(), true);
    for (const [width, height] of [[320, 568], [390, 844], [667, 320], [1280, 720]]) {
      await page.setViewportSize({ width, height });
      for (const id of ['#call-news', '#call-target', '#call-submit', '#floor-bar']) await fits(id);
    }
    await page.evaluate(() => {
      Session.state.players[11].alive = false;
      RoomUI.tableCall(Session.state, Date.now());
    });
    assert.equal(await page.locator('#table-call').isVisible(), false);
    assert.equal(await page.locator('#call-news').isVisible(), true);
    await page.evaluate(() => {
      RoomUI.hideAll();
      RoomUI.slateCount(Session.state.players.map(p => [p.id, 1]), 'p0', '12 / 12');
    });
    await page.setViewportSize({ width: 320, height: 568 });
    await fits('#slate-count');
    assert.equal(await page.locator('#slate-count span').count(), 12);
    assert.equal(await page.locator('#slate-count .scored').evaluate(e => getComputedStyle(e).animationName), 'none');
    assert.deepEqual(errors, []);
    console.log('PASS: mobile call-outs, shared prompts, spectator view and reduced-motion tally');
  } finally { await page.close(); }
};

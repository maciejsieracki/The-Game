'use strict';

const assert = require('node:assert/strict');
const driver = require('./founding-click-driver.cjs');

function makePage({ before = 0, after = 1, overlays = 0, hit = true } = {}) {
  let clicked = false;
  return {
    mouse: { click: async () => { clicked = true; } },
    evaluate: async () => ({ targetIsCanvas: hit, targetTag: hit ? 'CANVAS' : 'DIV', canvasFound: true }),
    waitForTimeout: async () => {},
    locator(selector) {
      if (selector === 'canvas:visible') return { count: async () => 1, first: () => ({ boundingBox: async () => ({ x: 10, y: 20, width: 500, height: 300 }) }) };
      if (selector === '[role="dialog"]:visible, .civ-sl:visible, .modal:visible') return { count: async () => overlays };
      if (selector === '#visible-city-count') return {
        count: async () => 1,
        isVisible: async () => true,
        innerText: async () => `Miasta gracza: ${clicked ? after : before}`,
      };
      if (selector === '#missing') return { count: async () => 0, isVisible: async () => false, innerText: async () => '' };
      throw new Error(`unexpected selector ${selector}`);
    },
  };
}

async function main() {
  const producer = driver.loadPinnedProducer();
  const pins = driver.verifyPins();
  assert.equal(pins.producer.bytes, 2740);
  assert.equal(pins.producer.sha256, driver.PRODUCER_SHA256);
  assert.equal(driver.parseVisibleCityCount('Miasta gracza: 0'), 0);
  assert.equal(driver.parseVisibleCityCount('Mieszkańcy miasta: dużo'), null);
  const result = await driver.runFoundingClick({ page: makePage(), x: 40, y: 60, cityCountSelector: '#visible-city-count', producer });
  assert.equal(result.verdict, 'FIRST_CITY_CONFIRMED');
  assert.equal(result.before.count, 0);
  assert.equal(result.after.count, 1);
  assert.equal(result.canvasHitTest.targetIsCanvas, true);
  assert.equal(result.producer.verdict, 'INCREASE_CONFIRMED');

  await assert.rejects(() => driver.runFoundingClick({ page: makePage({ before: 2 }), x: 40, y: 60, cityCountSelector: '#visible-city-count', producer }), /requires visible count 0/);
  await assert.rejects(() => driver.runFoundingClick({ page: makePage(), x: 40, y: 60, cityCountSelector: '#missing', producer }), /one visible element/);
  await assert.rejects(() => driver.runFoundingClick({ page: makePage({ overlays: 1 }), x: 40, y: 60, cityCountSelector: '#visible-city-count', producer }), /visible overlay remains/);
  await assert.rejects(() => driver.runFoundingClick({ page: makePage({ hit: false }), x: 40, y: 60, cityCountSelector: '#visible-city-count', producer }), /canvas hit-test failed/);
  const noIncrement = await driver.runFoundingClick({ page: makePage({ after: 0 }), x: 40, y: 60, cityCountSelector: '#visible-city-count', producer, timeoutMs: 1 });
  assert.equal(noIncrement.verdict, 'NO_COUNT_INCREASE');
  const unexpectedIncrement = await driver.runFoundingClick({ page: makePage({ after: 2 }), x: 40, y: 60, cityCountSelector: '#visible-city-count', producer, timeoutMs: 1 });
  assert.equal(unexpectedIncrement.verdict, 'NO_COUNT_INCREASE');
  assert.equal(driver.validateFirstCityTransition(1, 2, producer).verdict, 'BLOCK');
  assert.equal(driver.validateFirstCityTransition(0, 0, producer).verdict, 'NO_COUNT_INCREASE');
  process.stdout.write('OFFLINE_NEGATIVE_TESTS_OK: first-city increment, missing count UI, overlay block, canvas-hit block, nonzero baseline, absent increment, unexpected increment\n');
}
main().catch((error) => {
  process.stderr.write(`${error.stack || error}\n`);
  process.exitCode = 1;
});


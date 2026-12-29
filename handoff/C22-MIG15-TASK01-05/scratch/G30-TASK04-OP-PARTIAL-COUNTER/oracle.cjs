'use strict';

// Deterministic arithmetic oracle for the scenario definition only.
// This does not load the game or claim UI/product behavior.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const scenario = JSON.parse(fs.readFileSync(path.join(__dirname, 'scenario.json'), 'utf8').replace(/^\uFEFF/, ''));

for (const c of scenario.cases) {
  const unitGold = 37;
  const beforePartial = c.firstAccepted * unitGold;
  const afterPartial = 0;
  const beforeRetry = c.retryAccepted * unitGold;
  const afterRetry = 0;
  const firstDebit = beforePartial - afterPartial;
  const retryDebit = beforeRetry - afterRetry;
  const firstQueue = Array.from({ length: c.firstAccepted }, (_, i) => `city-${i + 1}`);
  const finalQueue = [...firstQueue, `city-${c.cityCount}`];
  const publicCounterPartial = firstQueue.length;
  const publicCounterFinal = finalQueue.length;

  assert.equal(publicCounterPartial, c.expectedCounterAfterPartial);
  assert.equal(publicCounterFinal, c.expectedCounterAfterRetry);
  assert.equal(new Set(firstQueue).size, c.firstAccepted);
  assert.equal(new Set(finalQueue).size, c.cityCount);
  assert.equal(finalQueue.filter(id => firstQueue.includes(id)).length, c.firstAccepted);
  assert.equal(retryDebit, (c.cityCount - publicCounterPartial) * unitGold);
  assert.equal(firstDebit + retryDebit, c.cityCount * unitGold);
  process.stdout.write(`ORACLE_ONLY PASS N=${c.cityCount} counter=${publicCounterPartial}->${publicCounterFinal} retryDebit=${retryDebit} total=${firstDebit + retryDebit}\n`);
}
process.stdout.write('PRODUCT_RUNTIME NOT_RUN\n');



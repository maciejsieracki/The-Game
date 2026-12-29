'use strict';
const assert = require('node:assert/strict');
const reader = require('./public-expiry-input.cjs');

function element(text = '', children = []) {
  return {
    isConnected: true,
    innerText: text,
    getClientRects: () => [{}],
    querySelectorAll: selector => selector === '.da-meta' ? children : [],
    getAttribute: name => name === 'data-negot-id' ? 'offer-7' : null
  };
}

function runPublicRead(turnText, offerRows) {
  const audience = element();
  audience.querySelectorAll = selector => selector === '.da-col-negot .da-negot.incoming[data-negot-id]' ? offerRows : [];
  const savedDocument = global.document;
  global.document = {
    body: { innerText: turnText },
    querySelector: selector => selector === '.civ-diplo-aud' ? audience : null
  };
  try {
    // Evaluate the serialized function body to catch accidental closure dependencies.
    const serialized = Function('return (' + reader.readPublicExpiryInput.toString() + ')')();
    return serialized();
  } finally {
    if (savedDocument === undefined) delete global.document;
    else global.document = savedDocument;
  }
}

const check = (name, fn) => {
  try { fn(); process.stdout.write(`PASS ${name}\n`); }
  catch (error) { process.stderr.write(`FAIL ${name}: ${error.message}\n`); process.exitCode = 1; }
};

check('public reader resolves the rendered turn-minus-one label', () => {
  const result = runPublicRead('Tura 7', [element('wygasa za 1 turę', [element('wygasa za 1 turę')])]);
  assert.equal(result.status, 'READY');
  assert.equal(result.offers[0].expiresAtTurn, 8);
});
check('public reader resolves the on-boundary label', () => {
  const result = runPublicRead('Tura 8', [element('wygasa w tej turze', [element('wygasa w tej turze')])]);
  assert.equal(result.status, 'READY');
  assert.equal(result.offers[0].remainingTurns, 0);
  assert.equal(result.offers[0].expiresAtTurn, 8);
});
check('public reader observes an empty list after the source expiry boundary', () => {
  const result = runPublicRead('Tura 9', []);
  assert.equal(result.status, 'READY');
  assert.deepEqual(result.offers, []);
});
check('conflicting visible expiry labels block', () => {
  const row = element('wygasa za 1 turę', [element('wygasa za 1 turę'), element('wygasa za 2 tur')]);
  assert.equal(runPublicRead('Tura 7', [row]).status, 'BLOCK');
});
check('contradictory public turn markers block', () => {
  assert.equal(runPublicRead('Tura 7 · Tura 8', []).status, 'BLOCK');
});
check('serialized page function has no module closure dependency', () => {
  const result = runPublicRead('Tura 7', [element('runda 2/5 · wygasa za 3 tur', [element('runda 2/5 · wygasa za 3 tur')])]);
  assert.equal(result.status, 'READY');
  assert.equal(result.offers[0].expiresAtTurn, 10);
});

if (process.exitCode) process.stderr.write('PUBLIC_EXPIRY_INPUT_TESTS_FAIL\n');
else process.stdout.write('PUBLIC_EXPIRY_INPUT_TESTS_PASS\n');

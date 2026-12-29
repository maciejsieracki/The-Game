'use strict';
const assert = require('node:assert/strict');
const { validateSetup, requireRecipient, bindOffers, KEY } = require('./offer-setup.cjs');

assert.equal(KEY, 'C22/MIG15/TASK03/G35/OP/OFFER-SETUP/01');
assert.throws(() => validateSetup({ sender: 'A', recipient: 'B', offers: [] }), /REJECTED: empty offer set/);
assert.throws(() => requireRecipient({ inboxVisible: true, headings: ['Złóż nową propozycję do Civ C'] }, 'Civ B'), /REJECTED: wrong recipient/);
assert.throws(() => validateSetup({ sender: 'A', recipient: 'B', offers: [{ id: 'x', kind: 'pact', recipient: 'C' }] }), /REJECTED: wrong recipient/);
const bound = bindOffers([
  { id: 'offer-p', kind: 'zaproponuj_pakt', sender: 'A', detail: 'tag-123 pact' },
  { id: 'offer-a', kind: 'zaproponuj_audiencje', sender: 'A', detail: 'tag-123 audience' },
], 'A', 'B', 'tag-123');
assert.deepEqual(bound.offers.map(offer => offer.id), ['offer-p', 'offer-a']);
assert.throws(() => bindOffers([], 'A', 'B', 'tag-123'), /expected exactly one/);
process.stdout.write('PASS: offline negative cases reject empty offer and wrong recipient; positive synthetic pair preserves distinct public offer IDs for CITY-TO-SEATS.\n');

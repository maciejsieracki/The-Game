'use strict';

// Tests inspect the actual frozen emitted templates. No synthetic DOM is used.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');
const reader = require('./public-receipt-reader.cjs');

const buildPath = path.resolve(__dirname, '..', 'host-task14-cfbe3ae0-02', 'index.html');
const build = fs.readFileSync(buildPath);
const html = build.toString('utf8');
assert.equal(build.length, 21656369);
assert.equal(crypto.createHash('sha256').update(build).digest('hex'),
  '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26');

// The event template is keyed to U.id, calls its stream "events this turn",
// and doesn't emit a negotiation/player binding alongside that ID.
assert.ok(html.includes('Brak wydarze\\u0144 w tej turze.'));
assert.ok(html.includes('<div class="sp-event sp-blocking sp-expanded" data-id="\'+U.id'));
assert.ok(html.includes('data-sp-open="\'+U.id'));
const eventStart = html.indexOf('<div class="sp-event sp-blocking sp-expanded" data-id="\'+U.id');
const eventEnd = html.indexOf('function ', eventStart + 80);
const eventTemplateWindow = html.slice(eventStart, eventEnd > eventStart ? eventEnd : eventStart + 1800);
assert.ok(!eventTemplateWindow.includes('data-negot-id'));
assert.ok(!eventTemplateWindow.includes('data-player-id'));
assert.ok(!eventTemplateWindow.includes('data-recipient-id'));

// Diplomacy templates interpolate offer ID and linked side, with rendered
// deal text; they emit no player identity IDs and no settled marker.
assert.ok(html.includes('data-negot-id="\'+Oa(n.id)+\'" data-negot-linked="we"'));
assert.ok(html.includes('data-negot-id="\'+Oa(n.id)+\'" data-negot-linked="they"'));
assert.ok(html.includes('n.dealPayload?pre(n,"they",!0)'));
assert.ok(html.includes('class="da-deal-detail"'));
assert.ok(!html.includes('data-player-id'));
assert.ok(!html.includes('data-recipient-id'));
assert.ok(!html.includes('data-settled'));
assert.ok(!html.includes('settlementReceipt'));

// False-match controls: exact offer ID is not enough; the actual event
// template's data-id belongs to U.id, and context rows cannot prove settlement.
assert.match(html.slice(eventStart, eventStart + 140), /data-id="'\+U\.id/);
assert.doesNotMatch(html.slice(eventStart, eventStart + 140), /data-negot-id|data-negot-linked/);
assert.doesNotMatch(html, /data-negot-id="[^\"]*"[^>]*data-player-id=/);
assert.doesNotMatch(html, /data-negot-id="[^\"]*"[^>]*data-recipient-id=/);

// Invalid identity tuples must be refused before touching a document.
assert.equal(reader.readPublicReceipt(null, {}).status, 'BLOCK');
assert.equal(reader.readPublicReceipt(null, { offerId: 'o1', playerId: 'p1', recipientId: 'p1' }).status, 'BLOCK');

console.log(JSON.stringify({ result: 'G41_TASK02_PUBLIC_RECEIPT_READER_BLOCK_CONFIRMED',
  buildBytes: build.length,
  buildSha256: crypto.createHash('sha256').update(build).digest('hex'),
  checks: ['event template is current-turn U.id context', 'offer rows interpolate n.id and linked side',
    'no public stable player IDs', 'no public settled marker', 'false-match controls',
    'invalid identity tuple refused'] }, null, 2));

'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const opDir = path.resolve(__dirname, '../G43-TASK02-OP-TWO-HUMAN-BOOT-HOST-01');
const op = require(path.join(opDir, 'entry.cjs'));
const expected = new Map([
  ['entry.cjs', [19587, 'b710f5f0e87263a814f347b48ea3fb9ba46dde2108d167cda246d9714f79ae2d']],
  ['launcher.cjs', [711, 'c4a346d6d204854a2be80b77b4777e396db72b609a5958669c34deb4ebec1afb']],
  ['flow.test.cjs', [4608, 'acd900b9e01a70efa8fb48359271b6d2832c68393ba75a2db568582f885c9b9d']],
  ['README.md', [4102, 'b1d0fb681377a87627cd2f00261d99b63fb313acf0b7d31d88f03799d0c2b84f']],
  ['RESULT.md', [1959, '177940fe78f239914fba1f6ce2ebde645358ef10e87e221526c3dfe406697e0b']],
  ['artifact-pins.json', [780, '9a4d30cf5d118aaeb0e259c904bd9729305041f95b23df78c90b07b23d6d780d']],
]);
for (const [file, [bytes, sha]] of expected) {
  const data = fs.readFileSync(path.join(opDir, file));
  assert.equal(data.length, bytes, `pinned OP size ${file}`);
  assert.equal(crypto.createHash('sha256').update(data).digest('hex'), sha, `pinned OP hash ${file}`);
}
assert.equal(op.KEY, 'C22/MIG15/TASK02/G43/OP/TWO-HUMAN-BOOT-HOST/01');
assert.deepEqual(op.verifyBuild().map(x => [x.name, x.bytes, x.sha256]), op.PINS);

class Label {
  constructor(text) { this.text = text; }
  async count() { return this.text === undefined ? 0 : 1; }
  async innerText() { return this.text; }
}
class Card {
  constructor(name, { visible = true, disabled = false } = {}) { this.name = name; this.visible = visible; this.disabled = disabled; }
  locator(sel) { assert.equal(sel, '.cn'); return new Label(this.name); }
  async isVisible() { return this.visible; }
  async evaluate() { return this.disabled; }
  async click() { throw new Error('test must not click a card'); }
}
function cardPage(cards) {
  return { locator(sel) { assert.match(sel, /^\.civ-newgame \.civ-grid:not\(\.ai-civ-grid\) > \.card$/); return { async count() { return cards.length; }, nth(i) { return cards[i]; } }; }, async waitForTimeout() {} };
}
(async () => {
  const oneGreek = await op.namedCivCard(cardPage([new Card('Grecy')]), 'greek-positive', 'Grecy', { timeoutMs: 1 });
  assert.equal(oneGreek.name, 'Grecy');
  const oneRoman = await op.namedCivCard(cardPage([new Card('Rzymianie')]), 'roman-positive', 'Rzymianie', { timeoutMs: 1 });
  assert.equal(oneRoman.name, 'Rzymianie');
  await assert.rejects(() => op.namedCivCard(cardPage([new Card('Grecy'), new Card('Grecy')]), 'greek-duplicate', 'Grecy', { timeoutMs: 1 }), /duplicate civilization label/);
  await assert.rejects(() => op.namedCivCard(cardPage([new Card('Grecy', { disabled: true })]), 'greek-disabled', 'Grecy', { timeoutMs: 1 }), /civilization card is disabled/);
  await assert.rejects(() => op.namedCivCard(cardPage([new Card('Rzymianie')]), 'greek-missing', 'Grecy', { timeoutMs: 1 }), /bounded wait expired/);

  const noClickPage = { state: { clicks: 0 }, locator() { return { async count() { return 1; }, async isVisible() { return true; }, async isDisabled() { return false; }, async click() { noClickPage.state.clicks++; } }; }, async waitForTimeout() {} };
  const readiness = await op.inspectStartControl({
    locator(sel) { assert.equal(sel, 'button'); return { async count() { return 1; }, nth() { return { async isVisible() { return true; }, async innerText() { return 'Rozpocznij grę'; }, async isDisabled() { return false; } }; } }; },
    async waitForTimeout() {}, state: noClickPage.state,
  });
  assert.equal(readiness.visible, true);

  const report = { actions: [] };
  for (const selector of ['canvas', '#map-canvas', '.map-click', 'button.end', '[data-act="end"]', '[data-act=end]', '.end-turn', '.endturn']) {
    assert.equal(op.forbiddenActionSelector(selector), true, `map/end selector must be guarded: ${selector}`);
    await assert.rejects(() => op.safeClick(noClickPage, report, 'negative', selector), /NEGATIVE_ACTION_GUARD/);
  }
  assert.equal(noClickPage.state.clicks, 0, 'all guarded actions stopped before click');
  assert.equal(report.actions.length, 0);

  const source = fs.readFileSync(path.resolve(__dirname, '../../The-Game/gra/src/ui/newGameFlow.ts'), 'utf8');
  const hud = fs.readFileSync(path.resolve(__dirname, '../../The-Game/gra/src/ui/hud.ts'), 'utf8');
  const menu = fs.readFileSync(path.resolve(__dirname, '../../The-Game/gra/src/ui/mainMenu.ts'), 'utf8');
  for (const selector of ['cta-hero', "'nb next'", 'seat2-toggle-btn', 'seat2-dist-opt', 'Fotel 2 &mdash; Drugi Gracz', 'Rozpocznij gr']) assert.ok(source.includes(selector), `source selector/label exists: ${selector}`);
  assert.ok(menu.includes('Rozpocznij gr'), 'frozen main menu start label exists');
  assert.ok(hud.includes('button class="end"') && hud.includes('data-act="end"'), 'frozen HUD end-turn control exists');
  process.stdout.write(JSON.stringify({ result: 'PASS_INDEPENDENT_OFFLINE_CHECKS', checks: ['seq9144-9149-byte-pins', 'build-pins', 'named-greek-and-roman-cards-unique-visible', 'duplicate-card-block', 'disabled-card-block', 'missing-card-block', 'start-readiness-no-click', 'map-end-selector-blocks', 'frozen-main-menu-wizard-hud-selector-presence'], uiOrProductQualified: false, hostTransportUsed: false, browserLaunched: false }, null, 2) + '\n');
})().catch(error => { process.stderr.write((error.stack || String(error)) + '\n'); process.exitCode = 1; });


// i18n-resztki-46.test.mjs — tests for the leftovers after finding 46 (R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225, criteria R2, R3, R5).
// Pure node: the real locales/ (through testTranslator) and the sources of the modules are read as text. Composition is checked
// on the keys in the same order as the code composes them (the lines named in the assertions); restoring the old composition
// (`${n} hex`, `t('cac-garrison-count') + ... + t('cac-garrison-units')`, `Era` + era name) makes these tests fail.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { createI18n } from '../../src/i18n/core.ts';
import { localeSources } from '../../src/i18n/testTranslator.mjs';
import { k4DomText } from './k4-dom-expand.mjs';

const sources = localeSources();
const translatorFor = (lang) => {
  const i18n = createI18n(sources, lang);
  return (key, args) => i18n.t(key, args);
};
const en = translatorFor('en');
const pl = translatorFor('pl');
const source = (rel) => readFileSync(new URL(`../../${rel}`, import.meta.url), 'utf8');
const srcFiles = (rel) => readdirSync(new URL(`../../${rel}`, import.meta.url), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? srcFiles(`${rel}/${e.name}`) : e.name.endsWith('.ts') ? [`${rel}/${e.name}`] : []));

// T1: era name in EN (R4): field label "Era: X", standalone name "X Age". PL unchanged (see the PL test below).
test('T1: era label in the tech tree zone composes as "Era: Bronze" (techTreeView.ts:615)', () => {
  assert.equal(en('ttvw-epoka') + ' ' + en('ttvw-brazu'), 'Era: Bronze');
  assert.equal(en('ttvw-epoka') + ' ' + en('ttvw-kamienia'), 'Era: Stone');
  assert.equal(en('ttvw-epoka') + ' ' + en('ttvw-zelaza'), 'Era: Iron');
  assert.match(source('src/ui/techTreeView.ts'), /i18nT\('ttvw-epoka'\)\} \$\{esc\(/, 'label still composed as ttvw-epoka + era name');
});

test('T1: standalone era name in EN is "X Age" and matches the ui-cards and newgame keys', () => {
  assert.equal(en('ttvw-braz'), 'Bronze Age');
  assert.equal(en('ttvw-braz'), en('spr-epoka-br-x0105-zu'));
  assert.equal(en('ttvw-kamien'), en('spr-epoka-kamienia'));
  assert.equal(en('ttvw-awans-do-brazu'), 'advances to ' + en('spr-epoka-br-x0105-zu'));
  assert.equal(en('ttvw-awans-do-zelaza'), 'advances to ' + en('spr-epoka-x17b-elaza'));
  assert.equal(en('ttvw-konczy') + ' ' + en('ttvw-kamien'), 'ends Stone Age');
});

test('T1: PL era label is unchanged (as on the web)', () => {
  assert.equal(pl('ttvw-epoka') + ' ' + pl('ttvw-brazu'), 'Epoka Brązu'); // i18n-allow: PL locale value under test (web parity, techTreeView.ts:599)
});

// T2: "hex" with inflection and translation in one key (hex-liczba: number and form together).
test('T2: hex count in EN: 1 hex, 2 hexes, 5 hexes, 22 hexes', () => {
  const hex = (n) => en('hex-liczba', { count: String(n), countNum: n });
  assert.equal(hex(1), '1 hex');
  assert.equal(hex(2), '2 hexes');
  assert.equal(hex(5), '5 hexes');
  assert.equal(hex(22), '22 hexes');
});

test('T2: hex count in PL is inflected by number (not the literal "hex")', () => {
  const hex = (n) => pl('hex-liczba', { count: String(n), countNum: n });
  assert.equal(hex(1), '1 heks'); // i18n-allow: PL locale value under test (T2 inflection)
  assert.equal(hex(2), '2 heksy'); // i18n-allow: PL locale value under test (T2 inflection)
  assert.equal(hex(5), '5 heksów'); // i18n-allow: PL locale value under test (T2 inflection)
  assert.equal(hex(22), '22 heksy'); // i18n-allow: PL locale value under test (T2 inflection)
});

test('T2: k05b-jednostki.ts does not concatenate "hex" outside the key', () => {
  const text = source('src/ui/cityPanel/k05b-jednostki.ts');
  assert.doesNotMatch(text, /\$\{n\} hex`/, 'old template literal "${n} hex" is back');
  assert.match(text, /t\('hex-liczba'/, 'the hex-liczba key is called');
});

test('T2: empireOverlayHud.ts city range column goes through hex-liczba, no " hex" outside the key', () => {
  const text = source('src/ui/empireOverlayHud.ts');
  assert.doesNotMatch(text, /borderRadius \+ ' hex/, 'old concatenation "borderRadius + \' hex\'" is back');
  assert.match(text, /t\('hex-liczba', \{ count: String\(c\.borderRadius\), countNum: c\.borderRadius \}\)/, 'the hex-liczba key with the number is called');
});

test('T2: city range row composes as "1 hex" / "2 hexes" (EN) and "1 heks" / "2 heksy" (PL)', () => {
  const row = (tr, n) => tr('hex-liczba', { count: String(n), countNum: n });
  assert.equal(row(en, 1), '1 hex');
  assert.equal(row(en, 2), '2 hexes');
  assert.equal(row(pl, 1), '1 heks'); // i18n-allow: PL locale value under test (T2 inflection, empireOverlayHud.ts:98)
  assert.equal(row(pl, 2), '2 heksy'); // i18n-allow: PL locale value under test (T2 inflection, empireOverlayHud.ts:98)
});

// T3: garrison count in one key with a number selector (no "unit(s)" and no number concatenated outside the key).
test('T3: garrison in EN: 1 unit, 2 units, 5 units (no "unit(s)")', () => {
  const g = (n) => en('cac-garrison-units-count', { count: String(n), countNum: n });
  assert.equal(g(1), 'Garrison: 1 unit');
  assert.equal(g(2), 'Garrison: 2 units');
  assert.equal(g(5), 'Garrison: 5 units');
});

test('T3: garrison in PL: "Garnizon: 5 oddz."', () => {
  assert.equal(pl('cac-garrison-units-count', { count: '5', countNum: 5 }), 'Garnizon: 5 oddz.'); // i18n-allow: PL locale value under test (web parity, cityAttackChoice.ts:180)
});

test('T3: cityAttackChoice.ts composes the garrison with one key holding the number', () => {
  const text = source('src/ui/cityAttackChoice.ts');
  assert.doesNotMatch(text, /cac-garrison-count|cac-garrison-units'/, 'old split keys are back');
  assert.match(text, /t\('cac-garrison-units-count', \{ count: String\(city\.garnizon\), countNum: city\.garnizon \}\)/);
});

// T4: correct Polish diacritics; difficulty label as on the web (gra/data/ui-params.json:88).
test('T4: PL difficulty label and tree-refresh error use Polish diacritics', () => {
  assert.equal(pl('ng-sum-easy'), 'Łatwy'); // i18n-allow: PL locale value under test (web ui-params.json:88, owner decision R2)
  assert.equal(pl('spr-nie-udalo-sie-odswiezyc'), 'Nie udało się odświeżyć drzewka. Zamknij i otwórz ponownie.'); // i18n-allow: PL locale value under test (owner decision R2, diacritics)
});

// T4 in the harness DOM (R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225, runda 3): the replacement of ng-sum-easy is not applied to the DOM,
// so the difficulty selector keeps the easy-level label as the web does (run-repin-ui3b: 16 false differences before this change).
test('T4 (harness DOM): the difficulty selector label is not replaced by K4; the entry is marked domK4 false with the reason', () => {
  const selector = '<div class="sctl"><button class="arr">‹</button><div class="sv">Łatwy</div><button class="arr">›</button></div>'; // i18n-allow: PL selector label under test (web ui-params.json:88)
  assert.equal(k4DomText(selector), selector);
  const entry = JSON.parse(source('tools/i18n-web-divergence.json')).entries.find((e) => e.key === 'ng-sum-easy');
  assert.equal(entry.domK4, false);
  assert.match(entry.reason, /domK4 false/);
  assert.match(entry.reason, /newGameFlow\.ts:2250/);
  assert.match(entry.reason, /selektora trudności/); // i18n-allow: regex matches the Polish selector name in the entry reason text
});

// run-repin-ui2e.mjs is a DOM harness too: it must skip domK4 false entries the same way as k4-dom-expand.mjs.
test('T4 (harness DOM): run-repin-ui2e.mjs applies the same domK4 filter as k4-dom-expand.mjs', () => {
  assert.match(source('tools/dom-harness/k4-dom-expand.mjs'), /e\.domK4 !== false/);
  assert.match(source('tools/dom-harness/run-repin-ui2e.mjs'), /e\.lang === 'pl' && e\.domK4 !== false/);
});

// T5: seven EN texts, each judged on the composed result (R3).
test('T5: advance-to-era texts compose with the era name ("Advance to era: Bronze")', () => {
  assert.equal(en('tdne-awans-do-epoki') + ' ' + en('tdne-braz'), 'Advance to era: Bronze');
  assert.equal(en('tdne-kamien-milowy-awans-do') + ' ' + en('tdne-braz'), 'Milestone — advance to era: Bronze');
  assert.equal(en('shhd-awans-do-epoki') + ' ' + en('tdne-braz') + ' — ' + en('shhd-zablokowany'), 'Advance to era: Bronze — locked');
});

test('T5: era technologies line has exactly one colon ("Technologies of the era, Stone: all discovered")', () => {
  const composed = en('shhd-technologie-epoki') + ' ' + en('tdne-kamien') + en('shhd-wszystkie-odkryte');
  assert.equal(composed, 'Technologies of the era, Stone: all discovered');
  assert.equal((composed.match(/:/g) ?? []).length, 1, 'exactly one colon');
});

test('T5: dae-na-stole-przyjmij-w (EN) uses the PW term that the game explains (dabe-exchange-tooltip); PL stays as on the web', () => {
  assert.equal(en('dae-na-stole-przyjmij-w'), 'on the table — Accept at the PW panel');
  assert.match(en('dabe-exchange-tooltip'), /Exchange points \(PW\)/, 'the game explains PW');
  assert.equal(pl('dae-na-stole-przyjmij-w'), 'na stole — Przyjmij w PN'); // i18n-allow: PL locale value under test (web parity, diplomacy-audience-actions.ts:101)
});

test('T5: militia-at-storm label and breach hint keep their wording ("Storm" term)', () => {
  assert.equal(en('smpl-milicja-przy-szturmie') + ' 3', 'Militia if stormed: 3');
  assert.equal(en('bpan-breach-hint'), 'Storming through the breach ignores the wall bonus.');
});

// R4 (round 4; final control r3 finding 1; evaluator r4 findings 1, 2, 3, 5): one EN era form for every site where the code
// composes an era NAME after the era label. Label form "Era: X" (colon); the standalone name stays "X Age" (ttvw-braz).
// SITES lists the template-literal compositions `tx(<epoka key>)} ${name}` that the guard below scans for. The concatenation
// forms and the full inventory of name and numeric sites are in NAME_SITES and NUMERIC_SITES at the end of this file.
const SITES = [
  { file: 'src/ui/entityCards/technologyAdapter.ts', key: 'tar-epoka-podtytul', re: /subtitle: tech\['Epoka'\] \? `\$\{tx\('tar-epoka-podtytul'\)\} \$\{valueLabel\(tech\['Epoka'\]\)\}`/, en: 'Era: Bronze', pl: 'Epoka Brąz' }, // i18n-allow: PL value under test (composed era label, see SITES)
  { file: 'src/ui/entityCards/improvementAdapter.ts', key: 'iar-epoka', re: /`\$\{tx\('iar-epoka'\)\} \$\{valueLabel\(text\(improvement\.epoka\)\)\}`/, en: 'Era: Bronze', pl: 'Epoka Brąz' }, // i18n-allow: PL value under test (composed era label, see SITES)
  { file: 'src/ui/entityCards/wonderAdapter.ts', key: 'war-epoka', re: /`\$\{tx\('war-epoka'\)\} \$\{valueLabel\(text\(wonder\.epokaWejscia\)\)\}`/, en: 'Era: Bronze', pl: 'Epoka Brąz' }, // i18n-allow: PL value under test (composed era label, see SITES)
  { file: 'src/ui/entityCards/buildingAdapter.ts', key: 'bar-epoka', re: /`\$\{tx\('bar-epoka'\)\} \$\{epochLabelNum\(n\)\}`/, en: 'Era: Bronze', pl: 'Epoka Brąz' }, // i18n-allow: PL value under test (composed era label, see SITES)
  { file: 'src/ui/cityPanel/k04b-stock.ts', key: 'k04b-stock-epoka', re: /t\('k04b-stock-epoka'\)\} \$\{valueLabel\(eraName\)\}/, en: 'Era: Bronze', pl: 'Epoka Brąz' }, // i18n-allow: PL value under test (composed era label, see SITES)
  // k05b-karty.ts:176 keeps .toLowerCase() (decision of the department, round 4 addendum 2026-12-30; web parity: gra/src/ui/cityPanel.ts:7305
  // at pin 07d2fbd72, or :7201 at the repin harness pin 9b019a7d8). The card CSS uppercases the line (port k02-styles.ts:801; web
  // cityPanel.ts:2891 at 07d2fbd72, :2808 at 9b019a7d8), so the player sees
  // shown uppercase (CSS), so the player reads the era label and name in capitals. The DOM text keeps the code's case: "Era: bronze".
  { file: 'src/ui/cityPanel/k05b-karty.ts', key: 'k05b-karty-epoka', re: /\$\{tx\('k05b-karty-epoka'\)\} \$\{epochLabelNum\(def\.epokaWejscia\)\.toLowerCase\(\)\}/, en: 'Era: bronze', pl: 'Epoka brąz', lower: true }, // i18n-allow: PL value under test (lower-case composed label, see SITES)
];
const TDNE = { file: 'src/ui/techDiscoveryNotice.ts', key: 'tdne-epoka', count: 3 };
// Name compositions that are deliberately not "Era: X": spr-epoka is an uppercase SVG header in sciencePicker.ts:938 (ERA BRONZE).
const GUARD_EXCEPTIONS = new Map([['spr-epoka', 'sciencePicker.ts:938 SVG header, uppercase by design (evaluator r4: kosmetyka)']]);

test('R4: every listed era-name site composes its source text (source pins)', () => {
  assert.equal((source(TDNE.file).match(/\btx\('tdne-epoka'\)\} \$\{/g) ?? []).length, TDNE.count, 'techDiscoveryNotice.ts: three tdne-epoka sites');
  for (const s of SITES) assert.match(source(s.file), s.re, `${s.file}: composition with ${s.key}`);
});

test('R4: every listed era-name site composes as the code does: "Era: Bronze" in EN, the PL value pinned in SITES', () => {
  const bronze = (tr) => tr('val-bronze');
  for (const s of SITES) {
    const name = (tr) => (s.lower ? bronze(tr).toLowerCase() : bronze(tr));
    assert.equal(en(s.key) + ' ' + name(en), s.en, `EN ${s.file} (${s.key})`);
    assert.equal(pl(s.key) + ' ' + name(pl), s.pl, `PL ${s.file} (${s.key})`);
  }
  assert.equal(en('tdne-epoka') + ' ' + en('tdne-kamienia'), 'Era: Stone', 'techDiscoveryNotice Stone branch');
  assert.equal(pl('tdne-epoka') + ' ' + pl('tdne-kamienia'), 'Epoka Kamienia'); // i18n-allow: PL locale value under test (web parity, techDiscoveryNotice.ts:377)
});

test('R4: the k05b-karty era line is uppercase on screen (k02-styles.ts:801), so the on-screen EN text is "ERA: BRONZE"', () => {
  assert.match(source('src/ui/cityPanel/k02-styles.ts'), /\.civ-cs \.bld-infocard-era\{[^}]*text-transform:uppercase/);
  assert.equal((en('k05b-karty-epoka') + ' ' + en('val-bronze').toLowerCase()).toUpperCase(), 'ERA: BRONZE');
});

// Two keys by design (department addendum 2026-12-30, item 1): the grid row label is "Era" (its siblings have no colon), the
// technology subtitle is "Era:" + name. technologyAdapter.ts is on the allowlist for this round.
test('R4: tech grid label (tar-epoka, "Era") and tech subtitle (tar-epoka-podtytul, "Era:") are separate keys', () => {
  assert.equal(en('tar-epoka'), 'Era');
  assert.equal(en('tar-epoka-podtytul'), 'Era:');
  assert.equal(pl('tar-epoka'), 'Epoka'); // i18n-allow: PL locale value under test (unchanged)
  assert.equal(pl('tar-epoka-podtytul'), 'Epoka'); // i18n-allow: PL locale value under test (unchanged)
  assert.match(source('src/ui/entityCards/technologyAdapter.ts'), /label: tx\('tar-epoka'\)/);
  assert.match(source('src/ui/entityCards/technologyAdapter.ts'), /subtitle: tech\['Epoka'\] \? `\$\{tx\('tar-epoka-podtytul'\)\}/);
});

test('R4 guard: every name composition "tx(epoka-key)} ${name}" in src/ui is listed, and its EN label ends with a colon', () => {
  const found = new Map();
  const COMP = /\b(?:tx|t|i18nT)\('([^']*epoka[^']*)'\)\} \$\{([^}]*)\}/g;
  const NAME = /valueLabel|epochLabelNum|tech\.Epoka|eraName|esc\(/;
  for (const file of srcFiles('src/ui')) {
    for (const m of source(file).matchAll(COMP)) {
      if (NAME.test(m[2])) found.set(m[1], [...(found.get(m[1]) ?? []), file]);
    }
  }
  const expected = new Set([...SITES.map((s) => s.key), 'tdne-epoka', 'ttvw-epoka', ...GUARD_EXCEPTIONS.keys()]); // ttvw-epoka: techTreeView.ts:615 (T1 tests)
  assert.deepEqual([...found.keys()].sort(), [...expected].sort(), 'name compositions in src/ui (a new one must be listed in SITES or GUARD_EXCEPTIONS)');
  for (const key of found.keys()) {
    if (GUARD_EXCEPTIONS.has(key)) continue;
    assert.ok(en(key).endsWith(':'), `${key} EN "${en(key)}" must end with a colon before the era name`);
  }
  for (const file of srcFiles('src/ui')) {
    assert.doesNotMatch(source(file), /['"`]Era [$']/, `${file}: no literal "Era " before a name`);
  }
});

test('R4: standalone era names are "X Age" (ttvw-braz); the short name tdne-braz is only used after a label', () => {
  assert.equal(en('ttvw-braz'), 'Bronze Age');
  assert.equal(en('tdne-braz'), 'Bronze');
  assert.equal(en('spr-epoka-br-x0105-zu'), 'Bronze Age');
});

// R4 inventory (round 5, final control r4 finding 2). The era-name sites that the guard above does not match, because they use the
// concatenation form (tx(key) + valueLabel(name)) or a milestone/gate helper. Each is pinned by its source text (count) and its
// composed result is asserted with the keys the code uses. Not in the inventory: sciencePicker.ts:938 (uppercase SVG header,
// GUARD_EXCEPTIONS); buildModeHud.ts:557 is a numeric form (epokaWejscia is a number), see NUMERIC_SITES.
const count = (text, re) => (text.match(new RegExp(re.source, 'g')) ?? []).length;
const NAME_SITES = [
  { file: 'src/ui/hud.ts', key: 'hd-epoka', count: 1, re: /tx\('hd-epoka'\)\} <b style="color:var\(--gold\)">\x60 \+ valueLabel\(s\.epoka\)/ },
  { file: 'src/ui/techDiscoveryNotice.ts', key: 'tdne-awans-do-epoki', count: 2, re: /tx\('tdne-awans-do-epoki'\)\} \$\{/ },
  { file: 'src/ui/techDiscoveryNotice.ts', key: 'tdne-kamien-milowy-awans-do', count: 2, re: /tx\('tdne-kamien-milowy-awans-do'\)\} \$\{(esc\()?milestoneEpoch\)?\}/ },
  { file: 'src/ui/scienceHubHud.ts', key: 'shhd-awans-do-epoki', count: 1, re: /tx\('shhd-awans-do-epoki'\)\} \x60 \+ valueLabel\(info\.nextEraLabel\)/ },
  { file: 'src/ui/scienceHubHud.ts', key: 'shhd-technologie-epoki', count: 2, re: /tx\('shhd-technologie-epoki'\)\} \x60\s+\+ esc\(valueLabel\(info\.eraLabel\)\)/ },
];

test('R4 inventory: every concatenation-form name site is in the source with the expected count', () => {
  for (const s of NAME_SITES) assert.equal(count(source(s.file), s.re), s.count, `${s.file}: ${s.key} sites`);
});

test('R4 inventory: composed EN results of the name sites read "Era: Bronze" / "Advance to era: Bronze"', () => {
  assert.equal(en('hd-epoka') + ' ' + en('val-bronze'), 'Era: Bronze', 'hud.ts:1639 (hd-epoka)');
  assert.equal(en('tdne-awans-do-epoki') + ' ' + en('tdne-braz'), 'Advance to era: Bronze', 'techDiscoveryNotice.ts:535 / :893');
  assert.equal(en('tdne-kamien-milowy-awans-do') + ' ' + en('tdne-braz'), 'Milestone — advance to era: Bronze', 'techDiscoveryNotice.ts:554 / :901');
  assert.equal(en('shhd-awans-do-epoki') + ' ' + en('val-bronze'), 'Advance to era: Bronze', 'scienceHubHud.ts:364');
  assert.equal(en('shhd-technologie-epoki') + ' ' + en('val-stone') + en('shhd-wszystkie-odkryte'), 'Technologies of the era, Stone: all discovered', 'scienceHubHud.ts:371 (form with a comma, not a second colon)');
});

test('R4 inventory: composed PL results of the name sites keep the PL labels', () => {
  assert.equal(pl('hd-epoka') + ' ' + pl('val-bronze'), 'Epoka: Brąz', 'hud.ts:1639 (web parity: gra/src/ui/hud.ts:1611 at 07d2fbd72)'); // i18n-allow: PL value under test (web parity)
  assert.equal(pl('shhd-awans-do-epoki') + ' ' + pl('val-bronze'), 'Awans do epoki Brąz', 'scienceHubHud.ts:364'); // i18n-allow: PL value under test (composed label)
});

// Numeric forms: a label followed by an epoch NUMBER, not by a name. They are not inventory items; each is pinned here so that an
// edit which turns one of them into a name composition fails. The web writes the numeric fallback as 'Epoka ' + era (no colon):
// gra/src/game/era-gate-ui.ts:30 at 07d2fbd72. The pin fixes the FORM (label + number, no name composition); the EN text of the label
// is whatever the locale says. Decision of D5-100 (R-CLAUDE-D5-I18N-ERA-FORMA-20261230): every number-only epoch reads "Era N" in EN and
// "Epoka N" in PL, through k01a-fundament-epoka (no colon). The colon keys (k04b-stock-epoka, bar-epoka, k05b-karty-epoka) stay for the named form only.
const NUMERIC_SITES = [
  { file: 'src/ui/cityPanel/k01a-fundament.ts', key: 'k01a-fundament-epoka', count: 1, re: /\$\{tx\('k01a-fundament-epoka'\)\} \$\{n\}/ },
  { file: 'src/ui/cityPanel/k04b-stock.ts', key: 'k01a-fundament-epoka', count: 1, re: /\$\{t\('k01a-fundament-epoka'\)\} \$\{input\.epoch\}/ },
  { file: 'src/ui/cityPanel/k06b-kolejki.ts', key: 'k06b-kolejki-epoka', count: 1, re: /\$\{t\('k06b-kolejki-epoka'\)\} \$\{epoch\}/ },
  { file: 'src/ui/cityPanel/k07a-fundament.ts', key: 'k07a-fundament-epoka', count: 1, re: /\$\{t\('k07a-fundament-epoka'\)\} \$\{epoch\}/ },
  { file: 'src/ui/entityCards/buildingAdapter.ts', key: 'k01a-fundament-epoka', count: 1, re: /\$\{tx\('k01a-fundament-epoka'\)\} \$\{n\}/ },
  { file: 'src/ui/cityPanel/k03-cards.ts', key: 'kcs-epoka', count: 1, re: /\$\{tx\('kcs-epoka'\)\} \$\{mp\.epoka\}/ },
  { file: 'src/ui/cityPanel/k08e-karty-a.ts', key: 'k08e-karty-a-epoka', count: 1, re: /\$\{t\('k08e-karty-a-epoka'\)\} \$\{mp\.epoka\}/ },
  { file: 'src/ui/buildModeHud.ts', key: 'bmhd-epoka', count: 1, re: /tx\('bmhd-epoka'\)\} \x60 \+ w\.epokaWejscia\)/ },
  { file: 'src/ui/cityPanel/k05b-jednostki.ts', key: 'k05b-jednostki-epoka-2', count: 2, re: /\$\{t\('k05b-jednostki-epoka-2'\)\} \$\{(mpSnap\.epoka|epoch)\}/ },
];

test('R4 inventory: numeric forms are pinned as numbers (not names) and read "Era 3" in EN', () => {
  for (const s of NUMERIC_SITES) assert.equal(count(source(s.file), s.re), s.count, `${s.file}: ${s.key} numeric sites`);
  assert.equal(en('k07a-fundament-epoka') + ' ' + 3, 'Era 3', 'k07a-fundament.ts:254 (numeric, no colon)');
  assert.match(source('src/ui/cityPanel/k03-cards.ts'), /ludki: number; epoka: number;/, 'mp.epoka is a number');
});

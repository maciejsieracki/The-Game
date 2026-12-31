// D4 wizard limits end to end: the real main.ts and the real wizard (src/ui/newGameFlow.ts); only the Rust answers are
// replaced (newGameWizard.fixture.mjs mirrors the engine's bridge rule and reads the generated limit table).
// The expected values come from data/new-game-limits.json (`table`), not from the fixture code.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { translator } from './i18n/testTranslator.mjs';
import { bootMain, waitStartScreen } from './viewRefresh.fixture.mjs';

const repo = new URL('../../../', import.meta.url);
const readData = (name) => JSON.parse(readFileSync(new URL(`rust-port/engine/data/${name}.json`, repo), 'utf8'));
const uiParams = readData('ui-params');
const limitsTable = readData('new-game-limits').table;
const pl = translator('pl');
const PREFS_KEY = 'civ-new-game-prefs-v1';

const settingLabel = (key) => uiParams.nowa_gra.ustawienia.find((s) => s.key === key).label;
const tableCap = (size, world, land, civ) => {
  const row = limitsTable.find((r) => r.size === size && r.world_type === world && r.land === land);
  return civ === undefined ? row.civ_max : row.city_states_max[String(civ)];
};

/** Preferences written before the wizard opens: labels for the map and world, indices for the counts, the land share. */
function seedPrefs(app, { size, world, landPercent, customLand = true, civIndex = 0, cityStatesIndex = 0 }) {
  app.W.localStorage.setItem(PREFS_KEY, JSON.stringify({
    v: 1,
    settingLabels: { map_size: size, world_type: world },
    settings: { civ_types_count: civIndex, city_states_count: cityStatesIndex },
    advanced: { landFractionPercent: landPercent, landFractionCustom: customLand },
  }));
}

const wizardOpen = (app) => app.$('.civ-newgame') !== null && app.$('.civ-newgame').style.display !== 'none';
const wizardButton = (app, text) => app.$$('.civ-newgame button').find((b) => b.textContent.includes(text));
const nextButton = (app) => app.$('.civ-newgame .nav .nb.next');
const rowFor = (app, label) => app.$$('.civ-newgame .srow').find((row) => row.textContent.includes(label));
const valueOf = (app, label) => rowFor(app, label)?.querySelector('.sv')?.textContent ?? null;
const arrowOf = (app, label, direction) => rowFor(app, label).querySelectorAll('.arr')[direction === 'right' ? 1 : 0];
const sentParams = (app) => app.requests
  .filter(([, args]) => args?.request?.command?.kind === 'create_session')
  .map(([, args]) => args.request.command.params);

async function press(app, find, what) {
  await app.until(what, () => find() && !find().disabled);
  find().click();
}

/** Opens the wizard and walks to the settings step (the main grid with the counts and the land share). */
async function openSettings(app) {
  await waitStartScreen(app);
  app.buttonByText('Nowa gra').click();
  await app.until('wizard opened', () => wizardOpen(app));
  await press(app, () => app.$('.civ-newgame .cta-hero'), 'step 1');
  await press(app, () => nextButton(app), 'epoch step');
  await press(app, () => nextButton(app), 'settings step');
  await app.until('settings', () => rowFor(app, settingLabel('civ_types_count')));
}

/** Waits until the settings grid is drawn again after a change (a change redraws the step). */
async function settled(app) {
  await app.until('settings drawn again', () => rowFor(app, settingLabel('civ_types_count')) && !app.$('.v2-new-game-loading'));
}

/** Goes on to the last step and clicks create; returns the parameters the wizard sent. */
async function startGame(app) {
  await press(app, () => nextButton(app), 'generation step');
  await app.until('create button', () => wizardButton(app, pl('ng-create-session')));
  const button = wizardButton(app, pl('ng-create-session'));
  app.W.localStorage.clear();
  button.click();
  await app.until('create_session sent', () => sentParams(app).length > 0);
  return sentParams(app)[0];
}

test('preferences over the limit are lowered on the settings step and in the parameters sent', async () => {
  const app = await bootMain({ realWizard: true });
  test.after(() => app.cleanup());
  // Maly (small map), continents, 20%: civ cap 6 keeps the stone menu 3, 4, 6; 6 civs cap city-states at 4 (menu 4, 5, 6 -> 4).
  // The preferences hold the first option of the static menus ('7' civs, '6' city-states); the menus are then synced.
  seedPrefs(app, { size: 'Mały', world: 'Kontynenty', landPercent: 20 }); // i18n-allow: game data label of the map-size menu
  await openSettings(app);
  assert.equal(valueOf(app, settingLabel('civ_types_count')), '6', 'civ 7 from prefs is lowered to the highest allowed 6');
  assert.equal(valueOf(app, settingLabel('city_states_count')), '4', 'city-states follow the cap of 6 civs');
  const sent = await startGame(app);
  assert.equal(sent.civTypesCount, 6);
  assert.equal(sent.cityStatesCount, 4);
  assert.equal(tableCap('Mały', 'kontynenty', 20, 6), 4); // i18n-allow: game data label of the map-size menu
});

test('a land-share change re-queries the limits on the settings step and lowers the choice', async () => {
  const app = await bootMain({ realWizard: true });
  test.after(() => app.cleanup());
  // Malenki, kontynenty, 30%: no civ cap, so 7 from the preferences becomes the highest menu value 5.
  seedPrefs(app, { size: 'Malenki', world: 'Kontynenty', landPercent: 30 });
  await openSettings(app);
  assert.equal(valueOf(app, settingLabel('civ_types_count')), '5');
  assert.equal(valueOf(app, settingLabel('city_states_count')), '4', 'cap of 5 civs at 30% is 4');
  // 20%: the civ cap is 3, so the choice of 5 is lowered to 3 and the city-states cap for 3 civs is 3.
  arrowOf(app, pl('ng-land-share'), 'left').click(); // the stand-in lists land shares ascending: left = 20%
  await settled(app);
  assert.ok(valueOf(app, pl('ng-land-share')).includes('20'), 'land share now 20%');
  assert.equal(valueOf(app, settingLabel('civ_types_count')), '3', 'civ choice lowered on the settings step, before Dalej');
  assert.equal(valueOf(app, settingLabel('city_states_count')), '3');
  const sent = await startGame(app);
  assert.equal(sent.civTypesCount, 3);
  assert.equal(sent.cityStatesCount, 3);
});

test('a world-type change takes the land share of the new type into the limits', async () => {
  const app = await bootMain({ realWizard: true });
  test.after(() => app.cleanup());
  // Malenki kontynenty: default land 30%, no civ cap, so 7 from the preferences becomes 5.
  seedPrefs(app, { size: 'Malenki', world: 'Kontynenty', landPercent: 30, customLand: false });
  await openSettings(app);
  assert.equal(valueOf(app, settingLabel('civ_types_count')), '5');
  // Wyspy: default land 20%, civ cap 4. Two arrows: Kontynenty -> Pangea -> Wyspy.
  arrowOf(app, settingLabel('world_type'), 'right').click();
  await settled(app);
  arrowOf(app, settingLabel('world_type'), 'right').click();
  await settled(app);
  assert.equal(valueOf(app, settingLabel('world_type')), 'Wyspy');
  assert.ok(valueOf(app, pl('ng-land-share')).includes('20'), 'the new type brings its own default land share');
  assert.equal(valueOf(app, settingLabel('civ_types_count')), '3', 'the limit uses the land share of the new type');
  const sent = await startGame(app);
  assert.equal(sent.civTypesCount, 3);
});

test('a start that failed and returns to the wizard sends the same limited pair again', async () => {
  let rejected = false;
  const app = await bootMain({
    realWizard: true,
    answer: (command, args, next) => {
      if (args?.request?.command?.kind === 'create_session' && !rejected) {
        rejected = true;
        throw new Error('harness: create_session nieudany');
      }
      return next();
    },
  });
  test.after(() => app.cleanup());
  seedPrefs(app, { size: 'Mały', world: 'Kontynenty', landPercent: 20 }); // i18n-allow: game data label of the map-size menu
  await openSettings(app);
  await press(app, () => nextButton(app), 'generation step');
  await app.until('create button', () => wizardButton(app, pl('ng-create-session')));
  wizardButton(app, pl('ng-create-session')).click();
  await app.until('error screen', () => app.$('#app > .civ-newgame-error'));
  app.buttonByText('Wróć do kreatora').click(); // i18n-allow: UI text of the error screen (pl locale), the test drives it
  await app.until('wizard reopened on the last step', () => wizardOpen(app) && wizardButton(app, pl('ng-create-session')));
  wizardButton(app, pl('ng-create-session')).click();
  await app.until('second create_session sent', () => sentParams(app).length === 2);
  const [first, second] = sentParams(app);
  assert.equal(second.civTypesCount, first.civTypesCount);
  assert.equal(second.cityStatesCount, first.cityStatesCount);
  assert.equal(second.civTypesCount, 6);
  assert.equal(second.cityStatesCount, 4);
});

test('a map-size change lowers the civilization choice to the limit; a manual choice below the limit is kept', async () => {
  const app = await bootMain({ realWizard: true });
  test.after(() => app.cleanup());
  // Standard map (no limit) with 20% land: the first answer has no cap; then the map becomes Malenki (two arrows left).
  seedPrefs(app, { size: 'Standardowy', world: 'Kontynenty', landPercent: 20 }); // i18n-allow: game data labels (map size, world type)
  await openSettings(app);
  arrowOf(app, settingLabel('map_size'), 'left').click();
  await settled(app);
  arrowOf(app, settingLabel('map_size'), 'left').click();
  await settled(app);
  assert.equal(valueOf(app, settingLabel('map_size')), 'Malenki'); // i18n-allow: game data label of the map-size menu
  // Malenki, continents, 20%: civilizations capped at 3 (menu 2, 3), city-states at 3 for 3 civilizations.
  assert.equal(valueOf(app, settingLabel('civ_types_count')), '3', 'map change lowers the civilization choice');
  assert.equal(valueOf(app, settingLabel('city_states_count')), '3');
  // A manual choice of 2 civilizations is taken as chosen (no cap reached); the city-states menu follows it.
  arrowOf(app, settingLabel('civ_types_count'), 'left').click();
  await settled(app);
  assert.equal(valueOf(app, settingLabel('civ_types_count')), '2');
  const sent = await startGame(app);
  assert.equal(sent.civTypesCount, 2);
  assert.equal(sent.cityStatesCount, 3);
});

test('a fast Dalej empties the step before the limits reload, so no stale control is left to send a pair over the limit', async () => {
  const app = await bootMain({ realWizard: true });
  test.after(() => app.cleanup());
  // Maly, kontynenty, 20%: the limit is civ 6 / city-states 4 (the first test shows the same values from the preferences).
  seedPrefs(app, { size: 'Mały', world: 'Kontynenty', landPercent: 20 }); // i18n-allow: game data label of the map-size menu
  await openSettings(app);
  // The settings step's own button starts the reload. render() empties the step synchronously, before the async
  // prepare, so right after the click no settings row and no button of the previous step is in the DOM.
  nextButton(app).click();
  assert.ok(app.$('.v2-new-game-loading'), 'the reload is shown at once');
  assert.equal(app.$$('.civ-newgame .srow').length, 0, 'no settings row of the old step remains');
  assert.equal(nextButton(app), null, 'no Dalej of the old step remains');
  await app.until('generation step after the reload', () => wizardButton(app, pl('ng-create-session')));
  wizardButton(app, pl('ng-create-session')).click();
  await app.until('create_session sent', () => sentParams(app).length > 0);
  const [sent] = sentParams(app);
  assert.equal(sent.civTypesCount, 6);
  assert.equal(sent.cityStatesCount, 4);
});

test('a rise in the civilization choice lowers the city-states choice to the cap of the new count', async () => {
  const app = await bootMain({ realWizard: true });
  test.after(() => app.cleanup());
  // Malenki, kontynenty, 20%: 2 civilizations have no city-states cap (menu 3, 4, 5); 3 civilizations cap them at 3.
  seedPrefs(app, { size: 'Malenki', world: 'Kontynenty', landPercent: 20 }); // i18n-allow: game data labels (map size, world type)
  await openSettings(app);
  const civLabel = settingLabel('civ_types_count');
  const cityLabel = settingLabel('city_states_count');
  assert.equal(tableCap('Malenki', 'kontynenty', 20, 2), null); // i18n-allow: game data labels (measurement keys)
  assert.equal(tableCap('Malenki', 'kontynenty', 20, 3), 3); // i18n-allow: game data labels (measurement keys)
  for (let i = 0; i < 4 && valueOf(app, civLabel) !== '2'; i += 1) {
    arrowOf(app, civLabel, 'left').click();
    await settled(app);
  }
  assert.equal(valueOf(app, civLabel), '2', 'two civilizations are chosen');
  for (let i = 0; i < 4 && valueOf(app, cityLabel) !== '4'; i += 1) {
    arrowOf(app, cityLabel, 'right').click();
    await settled(app);
  }
  assert.equal(valueOf(app, cityLabel), '4', 'with two civilizations 4 city-states are allowed');
  arrowOf(app, civLabel, 'right').click();
  await settled(app);
  assert.equal(valueOf(app, civLabel), '3');
  assert.equal(valueOf(app, cityLabel), '3', 'the rise to three civilizations lowers the city-states choice to the cap of 3');
  const sent = await startGame(app);
  assert.equal(sent.civTypesCount, 3);
  assert.equal(sent.cityStatesCount, 3);
});

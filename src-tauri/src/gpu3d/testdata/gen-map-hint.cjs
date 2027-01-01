// Regenerates map-hint.json: the messages of a refused click on the map, as the web pin 07d2fbd72 says them.
//   cd src-tauri && node src/gpu3d/testdata/gen-map-hint.cjs > src/gpu3d/testdata/map-hint.json
// For each case it takes the `showHintMessage(...)` call of gra/src/main.ts (`git show`), evaluates its arguments with
// the values of the case and keeps the text and the time. Reasons and details come from the same pin and must be there.
// `key` / `args` are what gpu3d/hint.rs sends for the case; the Rust test `map_click` compares them with the messages of
// real clicks, the node test `page.hint.test.mjs` draws them with the real page.
const { execFileSync } = require('child_process');

const web = (file) => execFileSync('git', ['show', `07d2fbd72:gra/src/${file}`], { cwd: __dirname, encoding: 'utf8', maxBuffer: 1 << 28 });
const main = web('main.ts');
const limitText = web('game/army-stack-limit.ts');

/** The argument lists of every call of `showHintMessage`. */
function calls(source) {
  const found = [];
  const name = 'showHintMessage(';
  for (let at = source.indexOf(name); at >= 0; at = source.indexOf(name, at + 1)) {
    let depth = 1;
    let i = at + name.length;
    let quote = null;
    for (; i < source.length && depth > 0; i += 1) {
      const c = source[i];
      if (quote) {
        if (c === '\\') i += 1;
        else if (c === quote) quote = null;
      } else if (c === "'" || c === '"' || c === '`') quote = c;
      else if (c === '/' && source[i + 1] === '/') i = source.indexOf('\n', i);
      else if (c === '(') depth += 1;
      else if (c === ')') depth -= 1;
    }
    found.push(source.slice(at + name.length, i - 1));
  }
  return found;
}

/** A string literal of the pin file, which must still be there. */
function literal(source, text) {
  if (!source.includes(`'${text}'`)) throw new Error(`not in the pin: ${text}`);
  return text;
}

const limitMessage = limitText.match(/export function stackLimitBlockMessage\(limit: number\): string \{\s*return ([^;]+);/);
if (!limitMessage) throw new Error('not in the pin: stackLimitBlockMessage');
const stackLimitBlockMessage = new Function('limit', `return ${limitMessage[1]};`);
const perSide = web('battle/battleScene.ts').match(/const MAX_PER_SIDE = (\d+);/);
if (!perSide) throw new Error('not in the pin: MAX_PER_SIDE');
const limit = Number(perSide[1]);

const cities = web('game/cities.ts');
const firstCity = web('game/first-player-city.ts');
const march = web('game/planned-march.ts');
const all = calls(main);
const city = 'Rzym';

/** The one call whose arguments hold `needle` (or begin with it), with the values `values`. */
function said(needle, values = {}, begins = false) {
  const names = ['clickedCity', 'action', 'sc', 'fc', 'result', 'stackLimitBlockMessage', 'armyStackLimit'];
  const given = {
    clickedCity: { name: city }, action: { cityName: city }, sc: { name: city }, fc: { reason: '' }, result: { stopDetail: '' },
    stackLimitBlockMessage, armyStackLimit: () => limit, ...values,
  };
  const wanted = (args) => (begins ? args.trim().startsWith(needle) : args.includes(needle));
  const results = all.filter(wanted)
    .map((args) => new Function(...names, `return [${args}];`)(...names.map((n) => given[n])));
  if (results.length === 0) throw new Error(`no call in the pin: ${needle}`);
  if (results.some((r) => JSON.stringify(r) !== JSON.stringify(results[0]))) throw new Error(`calls differ: ${needle}`);
  return { web: results[0][0], ms: results[0][1] };
}

const one = (name, key, args, found) => ({ name, key, args, ms: found.ms, web: found.web });
const reason = (name, key, text) => one(name, key, {}, said("'Nie można założyć: ' + fc.reason, 2500", { fc: { reason: text } })); // i18n-allow: text of the web pin
const stopped = (name, key, text) => one(name, key, {}, said("'Marsz przerwany: ' + (result.stopDetail", { result: { stopDetail: literal(march, text) } })); // i18n-allow: text of the web pin

const cases = [
  one('off the map', 'mh-found-off-map', {}, said('Kliknij w heks lądu (podświetlony obszar startu)')), // i18n-allow: text of the web pin
  reason('out of map', 'mh-found-out-of-map', literal(cities, 'poza mapa')), // i18n-allow: text of the web pin
  reason('sea', 'mh-found-sea', literal(cities, 'morze')), // i18n-allow: text of the web pin
  reason('mountains', 'mh-found-mountains', literal(cities, 'gory')), // i18n-allow: text of the web pin
  reason('too close', 'mh-found-too-close', literal(cities, 'za blisko innego miasta')), // i18n-allow: text of the web pin
  reason('outside the start circle', 'mh-found-outside-start', literal(firstCity, 'poza oświetlonym obszarem startu')), // i18n-allow: text of the web pin
  one('no route', 'mh-march-no-route', {}, said("'Marsz przerwany: brak trasy do celu'")), // i18n-allow: text of the web pin
  one('a foreign city', 'mh-march-foreign-city', {}, said('Obce miasto — stój na sąsiednim heksie')), // i18n-allow: text of the web pin
  one('stack limit', 'mh-stack-limit', { limit }, said('stackLimitBlockMessage(armyStackLimit()), 3800', {}, true)),
  one('stopped, stack limit', 'mh-march-stopped-stack-limit', { limit }, said("'Marsz przerwany: ' + stackLimitBlockMessage")), // i18n-allow: text of the web pin
  stopped('stopped, no movement', 'mh-march-stopped-no-movement', 'brak punktów ruchu'), // i18n-allow: text of the web pin
  stopped('stopped, a foreign city', 'mh-march-stopped-foreign-city', 'obce miasto na trasie'),
  stopped('stopped, an own unit', 'mh-march-stopped-own-unit', 'własna jednostka na trasie — brak wolnego heksu w zasięgu'), // i18n-allow: text of the web pin
  one('the unit besieges', 'mh-unit-besieges', { city }, said('jednostka oblega — Odwrót')), // i18n-allow: text of the web pin
  one('the unit besieges, no name', 'mh-unit-besieges-unnamed', {}, said('jednostka oblega — Odwrót', { sc: undefined })), // i18n-allow: text of the web pin
  one('target in the fog', 'mh-target-hidden', {}, said("'Cel niewidoczny (mgła).'")), // i18n-allow: text of the web pin
  one('city in the fog', 'mh-city-hidden', { city }, said("' — cel niewidoczny (mgła).'")), // i18n-allow: text of the web pin
  one('no route to the city', 'mh-city-no-route', { city }, said("' — brak trasy do miasta.'")),
  one('no movement', 'mh-no-movement', {}, said('Brak ruchu — zakończ turę')), // i18n-allow: text of the web pin
  one('no route to the enemy', 'mh-enemy-no-route', {}, said('Brak trasy do wroga — cel zablokowany.')), // i18n-allow: text of the web pin
];

process.stdout.write(`${JSON.stringify({ limit, city, cases }, null, 1)}\n`);

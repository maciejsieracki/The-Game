// R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223 (K3): generator wektorow kolejki budowy gracza WYKONUJE kod z pinu
// (nie transkrypcja reki). Zrodla (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75, tylko odczyt, poza repo):
//   * gra/src/game/production.ts -> forfeitedProgressForIndex, bankRemovedBuildingProgress,
//       withdrawBankedBuildingProgress, enqueue, dropFrontItem, dequeue, promoteToFront, setPaused,
//       buildingTypeQueued, isWallTierBlockedByStrongerWall (bramka dozwolonych pozycji, `availableProduction`
//       :1032; sama `enqueue` jej nie sprawdza, wiec generator wybiera tylko pozycje dozwolone w webie)
//       (wyciete po nazwie, wykonane bez atrap).
// Akcje (sekwencja deterministyczna, LCG z ustalonym ziarnem) to: enqueue (budynek, bez duplikatow w kolejce),
// dequeue(index), promoteToFront(index), setPaused(bool), ustawienie postepu frontu (scenariusz testowy: web
// nie ma tu akcji, Rust ma `set_city_production_front_progress_for_scenario`), oraz indeksy poza kolejka.
// Oczekiwania = wynik wykonania kodu weba po kazdej akcji: kolejka (id w kolejnosci), postep frontu, wstrzymana
// (null = pole nieobecne), zbankowany postep budynkow (`postepBudynkowUsuniete`) i to, czy akcja jest przyjeta.
// Koszt pozycji (`koszt`) nie jest porownywany: liczy go `available_production` (osobne wektory p6_8b).
//
// Uzycie (WEB_ROOT = wynik `git archive <pin> gra/src | tar -x -C <katalog>`, poza repo; Node 22):
//   node rust-port/engine/tests/p6_produkcja_kolejka_vectors/gen.mjs <WEB_ROOT> <PIN_SHA> > rust-port/engine/tests/p6_produkcja_kolejka_vectors/vectors.json

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { stripTypeScriptTypes } from 'node:module';

const [WEB_ROOT, PIN] = process.argv.slice(2);
if (!WEB_ROOT || !PIN) throw new Error('uzycie: gen.mjs <WEB_ROOT> <PIN_SHA>');
const SRC = path.join(WEB_ROOT, 'gra', 'src');

// Wycinek funkcji po nazwie: od deklaracji do domykajacego nawiasu o tym samym wcieciu.
function extractFn(lines, name) {
  const re = new RegExp(`^\\s*(export )?function ${name}\\(`);
  const start = lines.findIndex(l => re.test(l));
  if (start < 0) throw new Error(`brak funkcji ${name}`);
  const indent = lines[start].match(/^\s*/)[0];
  let end = start + 1;
  while (lines[end] !== indent + '}') end++;
  return lines.slice(start, end + 1).join('\n').replace(/^(\s*)export /, '$1');
}

const productionLines = readFileSync(path.join(SRC, 'game', 'production.ts'), 'utf8').split('\n');
const QUEUE_FNS = [
  'forfeitedProgressForIndex', 'bankRemovedBuildingProgress', 'withdrawBankedBuildingProgress',
  'enqueue', 'dropFrontItem', 'dequeue', 'promoteToFront', 'setPaused',
  'buildingTypeQueued', 'isWallTierBlockedByStrongerWall',
];
const code = stripTypeScriptTypes(
  `function __mkWeb() {\n${QUEUE_FNS.map(n => extractFn(productionLines, n)).join('\n')}\n`
  + `return { ${QUEUE_FNS.join(', ')} };\n}`,
  { mode: 'strip' },
);
// Funkcje z pinu wykonywane bez zadnych atrap: brak zmiennych spoza wycinkow -> ReferenceError.
const web = new Function(`${code}\nreturn __mkWeb();`)();

// Deterministyczny generator (LCG) - wejscia wektorow.
let seed = 0x5eed2026;
const rnd = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
const pick = arr => arr[Math.floor(rnd() * arr.length)];

// Pula budynkow dla gracza (Rust sprawdza w tescie, ze kazdy id jest w `available_production` miasta).
const POOL = ['palac', 'stolarnia', 'targowisko', 'palisada', 'kamienne_kregi', 'studnia', 'stela', 'mury_kamienne'];
const FRONT_PROGRESS = [0, 3, 17.5, 40, 120, 999.25];
const TECHS = ['Obróbka drewna', 'Wymiana', 'Murarstwo', 'Gospodarka wodna', 'Mistycyzm', 'Garncarstwo'];
const STOCK = [['drewno', 1000], ['kamien', 1000], ['cegla', 1000]];

// Stan weba: CityProduction (jak `cityProd`) + miasto z mapa `postepBudynkowUsuniete` (jak `City`).
function snapshot(prod, city) {
  return {
    kolejka: prod.kolejka.map(it => it.id),
    postep: prod.postep,
    wstrzymana: prod.wstrzymana === undefined ? null : prod.wstrzymana,
    banked: Object.fromEntries(Object.entries(city.postepBudynkowUsuniete ?? {})),
  };
}

const scenarios = [];
const SCENARIOS = 10;
const STEPS = 40;
for (let s = 0; s < SCENARIOS; s++) {
  const city = { postepBudynkowUsuniete: {} };
  let prod = { kolejka: [], postep: 0 };
  const steps = [];
  for (let i = 0; i < STEPS; i++) {
    const roll = rnd();
    let op;
    if (roll < 0.36) {
      // Dozwolone w webie: nie w kolejce i nie zablokowane przez silniejszy mur (zbudowanych brak w scenariuszu).
      const free = POOL.filter(id => !web.buildingTypeQueued(id, prod.kolejka)
        && !web.isWallTierBlockedByStrongerWall(id, [], prod.kolejka));
      if (free.length === 0) continue;
      const id = pick(free);
      op = { op: 'enqueue', id };
      prod = web.enqueue(prod, { kind: 'budynek', id, nazwa: id, koszt: 1 }, city);
    } else if (roll < 0.56) {
      const len = prod.kolejka.length;
      // 1 na 6: indeks poza kolejka (web: no-op), inaczej pozycja z kolejki.
      const outOfRange = len === 0 || rnd() < 1 / 6;
      const index = outOfRange ? len + Math.floor(rnd() * 2) : Math.floor(rnd() * len);
      op = { op: 'remove', index, accepted: !outOfRange };
      if (!outOfRange) prod = web.dequeue(prod, index, city);
    } else if (roll < 0.74) {
      const len = prod.kolejka.length;
      const outOfRange = len === 0 || rnd() < 1 / 6;
      const index = outOfRange ? len : Math.floor(rnd() * len);
      op = { op: 'promote', index, accepted: !outOfRange };
      if (!outOfRange) prod = web.promoteToFront(prod, index);
    } else if (roll < 0.84) {
      const paused = rnd() < 0.5;
      op = { op: 'pause', paused, accepted: true };
      prod = web.setPaused(prod, paused);
    } else {
      // Postep frontu ustawiany tylko przy niepustej kolejce (pusta kolejka nie ma frontu).
      if (prod.kolejka.length === 0) continue;
      const value = pick(FRONT_PROGRESS);
      op = { op: 'front_progress', value, accepted: true };
      prod = { ...prod, postep: value };
    }
    steps.push({ ...op, expect: snapshot(prod, city) });
  }
  scenarios.push({
    name: `scenariusz-${s + 1}`,
    setup: {
      techs: TECHS,
      stock: STOCK,
      pool: POOL,
    },
    steps,
  });
}

const out = {
  _pin: PIN,
  _zrodla: 'gra/src/game/production.ts: ' + QUEUE_FNS.join(', '),
  _uwagi: 'koszt pozycji nie jest porownywany; postep i zbankowana Prace co do bitu (JSON f64 round-trip)',
  scenarios,
};
process.stdout.write(JSON.stringify(out, null, 1) + '\n');

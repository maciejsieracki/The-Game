#!/usr/bin/env node
/**
 * mutate-k06a-wiring.mjs — mutacje podłączenia K06A (`src/controller/k06aWiring.ts`), R-CLAUDE-D5-HARNESS-CZERWONE-K-B
 * (runda 2). Dla każdej mutacji: podmiana JEDNEGO fragmentu w pliku, uruchomienie `run-k06a-wiring.mjs`.
 * ZABITA = harness EXIT 1; EXIT 0 = PRZEŻYŁA (błąd mutacji); EXIT 2 / brak wzorca = NIE_ZMIERZONO.
 * Plik jest przywracany bajt w bajt po każdej mutacji.
 *
 * Użycie (z katalogu `src-tauri/frontend-v2/`): node tools/dom-harness/mutate-k06a-wiring.mjs
 * EXIT 0 ⇔ wszystkie mutacje zabite; 1 ⇔ przeżyła albo nie zmierzono.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const FRONT = resolve(HERE, '../..');
const TARGET = join(FRONT, 'src/controller/k06aWiring.ts');
// Klucze tekstu K06A czytane przez ścieżkę harnessu (headerOrderBadge -> tx): pl, locales/pl/ui-city2.ftl.
const FTL = resolve(FRONT, '../../locales/pl/ui-city2.ftl');

/** [id, opis, stary fragment (dokładnie raz), nowy fragment] */
const MUTANTS = [
  ['order-state-undef', 'mapper cfg: getOrderState zwraca undefined (W4)', 'getOrderState: (cityId) => q.getOrderState(cityId),', 'getOrderState: (cityId) => undefined,'],
  ['cities-empty', 'mapper cfg: getCities pusta lista (W5)', 'getCities: () => q.getCities(),', 'getCities: () => [],'],
  ['chip-wrap-plain', 'mapper deps: chip bez opakowania (W2)', 'cityPanelChipIconWrap: (name, px) => u.cityPanelChipIconWrap(name, px),', 'cityPanelChipIconWrap: (name, px) => `${name}`,'],
  ['tabs-empty', 'mapper deps: zakładki puste (W3)', 'cityTabs: () => u.cityTabs(),', 'cityTabs: () => [],'],
  ['drawer-tab-const', 'mapper deps: aktywna zakładka stała (W3)', 'activeDrawerTab: () => u.activeDrawerTab(),', "activeDrawerTab: () => 'x',"],
  ['tab-icon-const', 'mapper deps: ikona zakładki stała (W3)', 'cityTabIconHtml: (tabId) => u.cityTabIconHtml(tabId),', "cityTabIconHtml: (tabId) => '',"],
  ['install-cfg-skip', 'installK06aWiring pomija cfg (W1/W4)', 'setK06aCfg(mapK06aCfg(q));', ''],
  ['install-deps-chip-stub', 'installK06aWiring podstawia atrapę chipa za usługi UI (W2)', 'setK06aDeps(mapK06aDeps(u));', "setK06aDeps(mapK06aDeps({ ...u, cityPanelChipIconWrap: () => 'X' }));"],
  // Klucze tekstu (ftl): każdy klucz używany przez harness K06A-wiring musi czerwienić po zmianie wartości.
  ['ftl-porzadek', 'klucz k06a-fundament-porzadek: etykieta „Porządek:” zmieniona (headerOrderBadge)', 'k06a-fundament-porzadek = Porządek:', 'k06a-fundament-porzadek = Porządku:'],
  ['ftl-porzadek-szczegoly', 'klucz k06a-fundament-porzadek-szczegoly-ponizej: tekst bez stanu zmieniony', 'k06a-fundament-porzadek-szczegoly-ponizej = Porządek — szczegóły poniżej', 'k06a-fundament-porzadek-szczegoly-ponizej = Porządek — szczegóły wyżej'],
];

const FILE_OF = { 'ftl-porzadek': FTL, 'ftl-porzadek-szczegoly': FTL };
const src0 = readFileSync(TARGET);
const text0 = src0.toString('utf8');
const ftl0 = readFileSync(FTL);
const ftlText0 = ftl0.toString('utf8');
const results = [];
try {
  for (const [id, desc, from, to] of MUTANTS) {
    const isFtl = FILE_OF[id] === FTL;
    const base = isFtl ? ftlText0 : text0;
    const target = isFtl ? FTL : TARGET;
    const count = base.split(from).length - 1;
    if (count !== 1) {
      results.push({ id, desc, status: 'NIE_ZMIERZONO', reason: `wzorzec wystąpił ${count} razy` });
      continue;
    }
    writeFileSync(target, base.replace(from, to));
    const r = spawnSync(process.execPath, [join(HERE, 'run-k06a-wiring.mjs')], { cwd: FRONT, encoding: 'utf8' });
    writeFileSync(target, isFtl ? ftl0 : src0);
    const status = r.status === 1 ? 'ZABITA' : r.status === 0 ? 'PRZEZYLA' : 'NIE_ZMIERZONO';
    results.push({ id, desc, status, exit: r.status });
  }
} finally {
  writeFileSync(TARGET, src0);
  writeFileSync(FTL, ftl0);
}
const count = (s) => results.filter((r) => r.status === s).length;
console.log(JSON.stringify({ mutacji: MUTANTS.length, zabite: count('ZABITA'), przezyly: count('PRZEZYLA'), nieZmierzone: count('NIE_ZMIERZONO'), wyniki: results }, null, 2));
process.exit(count('ZABITA') === MUTANTS.length ? 0 : 1);

#!/usr/bin/env node
/**
 * mutate-k08b-rail.mjs — mutacje partii `rail` K08B (P5-8, R-RUSTPORT-P5-8-CITYPANEL-K08B-Q1, runda 1).
 *
 * Każda mutacja = jedna zamiana tekstu (dokładnie raz) w kopii `k08b-rail.ts` obok oryginału (importy względne),
 * uruchomienie `run-k08b-rail.mjs --v2 <kopia>`; ZABITA <=> harness EXIT 1 (różnica). EXIT 2 (błąd harnessu)
 * NIE liczy się jako zabicie. Kopia jest usuwana po każdej mutacji.
 *
 * Użycie (z katalogu `src-tauri/frontend-v2/`):
 *   node tools/dom-harness/mutate-k08b-rail.mjs --pin-dir <PIN_DIR> [--tmp-dir <katalog poza repo>]
 * EXIT 0 <=> wszystkie mutacje zabite lub równoważne (oznaczone EQUIV); 1 <=> przeżyła nierównoważna mutacja.
 */
import { readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pinnedBytes } from '../i18n-overlay.mjs';

// The patterns quote the pinned text; when a module now reads it through `t()`, mutate its overlay-reversed source.
const asPinned = (text, pattern) => (text.includes(pattern) ? text : pinnedBytes(Buffer.from(text)).toString('utf8'));

const args = process.argv.slice(2);
const argOf = (k) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : undefined;
};
const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = resolve(HERE, '../../src/ui/cityPanel/k08b-rail.ts');
const MUT = resolve(dirname(SRC), '__mut_k08b_rail.ts');
const TMP = argOf('--tmp-dir') ?? tmpdir();
const PIN_DIR = argOf('--pin-dir');
if (!PIN_DIR) {
  console.error('Użycie: node tools/dom-harness/mutate-k08b-rail.mjs --pin-dir <PIN_DIR> [--tmp-dir <katalog>]');
  process.exit(2);
}
const original = readFileSync(SRC, 'utf8');

/** [id, opis, stary, nowy, równoważna?] */
const MUTANTS = [
  ['on-class-inverted', 'klasa "on" odwrócona', "? ' on' : ''", "? '' : ' on'", false],
  ['pressed-inverted', 'aria-pressed odwrócone', "? 'true' : 'false'", "? 'false' : 'true'", false],
  ['click-no-rerender', 'klik bez rerender', '        requireK08aDeps().rerender();', '', false],
  ['click-no-clear', 'klik bez clearGarrisonPanel', 'requireK08aDeps().clearGarrisonPanel();\n        setK08aActiveCityPanelTab', 'setK08aActiveCityPanelTab', false],
  ['click-set-const', 'klik ustawia stałą zakładkę', 'setK08aActiveCityPanelTab(item.id);', "setK08aActiveCityPanelTab('budowa');", false],
  ['click-guard-dropped', 'brak strażnika aktywnej zakładki', "if (getK08aActiveCityPanelTab() !== item.id) {", 'if (true) {', false],
  ['footer-hint', 'tekst podpowiedzi stopki', 'Esc — szybkie zamknięcie', 'Esc', false],
  ['footer-no-close', 'stopka bez closeCityView', "wrap.querySelector('[data-city-exit]')?.addEventListener('click', () => closeCityView(onClose));", '', false],
  ['chrome-not-hidden', 'okolica-aux bez hidden', '<div id="cs-okolica-aux" hidden aria-hidden="true">', '<div id="cs-okolica-aux" aria-hidden="true">', false],
  ['w4-scroll-swap', 'klasy karty W4 zamienione', "'civ-w4-tab-card civ-w4-tab-card--scroll' : 'civ-w4-tab-card'", "'civ-w4-tab-card' : 'civ-w4-tab-card civ-w4-tab-card--scroll'", false],
  ['w4-id-dropped', 'id karty W4 pominięte', '  if (id) card.id = id;', '', false],
  ['owned-count-default', 'liczba budynków domyślnie 1', 'built?.length ?? 0', 'built?.length ?? 1', false],
  ['owned-label', 'etykieta paska zmieniona', 'Budynki w mieście (${count}) — pokaż szczegóły', 'Budynki (${count}) — pokaż szczegóły', false],
  ['rail-vert-w3-swap', 'klasa w3 przy vertical zamieniona', "'civ-v-icon-rail civ-v-icon-rail-vert civ-v-icon-rail-w3' : 'civ-v-icon-rail civ-v-icon-rail-vert'", "'civ-v-icon-rail civ-v-icon-rail-vert' : 'civ-v-icon-rail civ-v-icon-rail-vert civ-v-icon-rail-w3'", false],
  ['scale-const', 'scalePx replaced by zero (iconPx branch dead in pin: pin :11952 (iconPx) + :11969 else-if)', 'Math.round(getK07aScalePx() * ', 'Math.round(0 * ', true],
  // r2: click/hover path of the "Budynki" bar (pin :9607-9611) and its arguments
  ['owned-no-stop', 'klik bez stopPropagation', '    e.stopPropagation();\n', '', false],
  ['owned-click-side', 'klik: dok prawy zamiast lewego', "data), 'left');", "data), 'right');", false],
  ['owned-click-data', 'klik: data→null (karta bez danych)', 'showHoverDetailNow(bar, () => buildOwnedBuildingsDetailCard(city, data),', 'showHoverDetailNow(bar, () => buildOwnedBuildingsDetailCard(city, null),', false],
  ['owned-no-click-show', 'klik bez showHoverDetailNow', "    showHoverDetailNow(bar, () => buildOwnedBuildingsDetailCard(city, data), 'left');\n", '', false],
  ['owned-hover-side', 'hover: dok prawy zamiast lewego', "280, 'left');", "280, 'right');", false],
  ['owned-hover-delay', 'hover: opóźnienie 100 ms zamiast 280', "280, 'left');", "100, 'left');", false],
  ['owned-hover-data', 'hover: data→null (karta bez danych)', 'attachHoverDetail(bar, () => buildOwnedBuildingsDetailCard(city, data),', 'attachHoverDetail(bar, () => buildOwnedBuildingsDetailCard(city, null),', false],
  ['owned-no-hover', 'brak attachHoverDetail', "  attachHoverDetail(bar, () => buildOwnedBuildingsDetailCard(city, data), 280, 'left');\n", '', false],
];

const rows = [];
let survivors = 0;
try {
  for (const [id, desc, from, to, equiv] of MUTANTS) {
    const n = asPinned(original, from).split(from).length - 1;
    if (n !== 1) {
      rows.push({ id, desc, status: `BŁĄD-MUTACJI (wystąpień=${n})` });
      survivors++;
      continue;
    }
    writeFileSync(MUT, asPinned(original, from).replace(from, to));
    let status;
    try {
      execFileSync(process.execPath, [join(HERE, 'run-k08b-rail.mjs'), '--pin-dir', PIN_DIR, '--v2', MUT, '--tmp-dir', TMP], { stdio: 'pipe' });
      status = 'PRZEŻYŁA';
    } catch (e) {
      status = e.status === 1 ? 'ZABITA' : `HARNESS-EXIT-${e.status}`;
    }
    if (status === 'PRZEŻYŁA' && equiv) status = 'EQUIV (przeżyła; równoważna wg pinu)';
    else if (status !== 'ZABITA' && !(equiv && status.startsWith('EQUIV'))) survivors++;
    rows.push({ id, desc, status });
  }
} finally {
  if (existsSync(MUT)) rmSync(MUT, { force: true });
}
const killed = rows.filter((r) => r.status === 'ZABITA').length;
const equiv = rows.filter((r) => r.status.startsWith('EQUIV')).length;
for (const r of rows) console.log(`${r.status.padEnd(12)} ${r.id} — ${r.desc}`);
console.log(`mutate-k08b-rail: ${MUTANTS.length} mutacji, ${killed} zabitych, ${equiv} równoważnych, ${survivors} nieoczekiwanych`);
process.exit(survivors === 0 ? 0 : 1);

#!/usr/bin/env node
/**
 * mutate-k01b-k02-styles.mjs — mutacje behawioralne portu K01B (`src/ui/cityPanel/k01b-*.ts`) i K02
 * (`src/ui/cityPanel/k02-styles.ts`) dla harnessów `run-k01b.mjs` i `run-k02-styles.mjs` (R-CLAUDE-D5-HARNESS-CZERWONE-K-A,
 * runda 2). Każda mutacja podmienia jeden unikalny fragment pliku portu; plik jest kopiowany do katalogu tymczasowego
 * (poza repo), zmieniany, harness uruchamiany, a oryginał przywracany z kopii (bez git checkout). Mutacja musi być
 * wykryta (EXIT 1 harnessu). Mutacja przeżyta = brak wykrycia = raport.
 *
 * Użycie (z katalogu `src-tauri/frontend-v2/`):
 *   node tools/dom-harness/mutate-k01b-k02-styles.mjs --pin-dir <PIN_DIR>
 *   <PIN_DIR> = katalog poza repo z `git archive 9b019a7d8 gra/src gra/data` (pin repin-ui3-9b019a7d, jak w CI).
 * EXIT 0 <=> wszystkie mutacje zabite; 1 <=> przeżyta >=1 mutacja; 2 <=> błąd (wzorzec nieunikalny, brak pliku).
 */
import { copyFileSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const args = process.argv.slice(2);
const argOf = (k) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : undefined;
};
const PIN_DIR = argOf('--pin-dir');
if (!PIN_DIR) {
  console.error('Użycie: node tools/dom-harness/mutate-k01b-k02-styles.mjs --pin-dir <katalog z gra/src i gra/data z 9b019a7d8>');
  process.exit(2);
}
const HERE = dirname(fileURLToPath(import.meta.url));
const V2_ROOT = resolve(HERE, '../../');
const CP = join(V2_ROOT, 'src/ui/cityPanel');
const PIN = resolve(PIN_DIR);

/** [plik względem src/ui/cityPanel, harness, id, zamiennik(from), na(to)] — `from` musi występować dokładnie raz. */
const K01B = 'run-k01b.mjs';
const K02 = 'run-k02-styles.mjs';
const MUTANTS = [
  // K01B — F (podział handlu, estymacje chipów)
  ['k01b-f.ts', K01B, 'k01b-f-skarb-dzielnik', 'Math.floor(netto * split.procentPieniadz / 100)', 'Math.floor(netto * split.procentPieniadz / 101)'],
  ['k01b-f.ts', K01B, 'k01b-f-brutto-znak', 'Math.round(nettoEst / (1 - k))', 'Math.round(nettoEst / (1 + k))'],
  ['k01b-f.ts', K01B, 'k01b-f-nauka-ceil', 'nauka: Math.floor(netto * split.procentNauka / 100),', 'nauka: Math.ceil(netto * split.procentNauka / 100),'],
  ['k01b-f.ts', K01B, 'k01b-f-zam-zrodlo', 'zam: Math.floor(netto * split.procentLuksus / 100),', 'zam: Math.floor(netto * split.procentNauka / 100),'],
  ['k01b-f.ts', K01B, 'k01b-f-gold-prog', 'if (display.gold > 0) {\n    parts.push(`${display.gold}', 'if (display.gold >= 0) {\n    parts.push(`${display.gold}'],
  ['k01b-f.ts', K01B, 'k01b-f-separator', "return parts.join(' + ');", "return parts.join(' | ');"],
  // K01B — R (wzory, teksty, reguły)
  ['k01b-r.ts', K01B, 'k01b-r-przyrost-prog', 'if (przyrost !== 0 && level > 1) {', 'if (przyrost !== 0 && level > 0) {'],
  ['k01b-r.ts', K01B, 'k01b-r-grow-znak', 'const growTxt = grow > 0 ? `+${grow}` : String(grow);', 'const growTxt = grow >= 0 ? `+${grow}` : String(grow);'],
  ['k01b-r.ts', K01B, 'k01b-r-mult-koszt', 'const cost = reguly().rationFoodCostPerPop(level, params) * mult;', 'const cost = reguly().rationFoodCostPerPop(level, params) * 1;'],
  ['k01b-r.ts', K01B, 'k01b-r-sign-zero', "if (effect === 0 && baza === 0 && przyrost === 0) return '—';\n  const sign = effect >= 0 ? '+' : '';", "if (effect === 0 && baza === 0 && przyrost === 0) return '—';\n  const sign = effect > 0 ? '+' : '';"],
  ['k01b-r.ts', K01B, 'k01b-r-eta-arg', 'return reguly().etaTurns(koszt, 0, pracaPerTurn);', 'return reguly().etaTurns(koszt, 1, pracaPerTurn);'],
  // K02 — CSS ensureCityPanelStyles (porównanie pełnego tekstu CSS)
  ['k02-styles.ts', K02, 'k02-drawer-width', 'flex:0 0 45%;width:45%;max-width:720px;', 'flex:0 0 46%;width:45%;max-width:720px;'],
  ['k02-styles.ts', K02, 'k02-drawer-shadow', 'box-shadow:-16px 0 48px rgba(0,0,0,0.65)', 'box-shadow:-16px 0 49px rgba(0,0,0,0.65)'],
  ['k02-styles.ts', K02, 'k02-chip-display', '.civ-cs .chip{display:inline-flex', '.civ-cs .chip{display:flex'],
  ['k02-styles.ts', K02, 'k02-bfill-height', '.civ-cs .bfill{height:100%;', '.civ-cs .bfill{height:99%;'],
  ['k02-styles.ts', K02, 'k02-closeb-kolor', '.civ-cs .closeb{background:linear-gradient(180deg,#a83828', '.civ-cs .closeb{background:linear-gradient(180deg,#a83829'],
  ['k02-styles.ts', K02, 'k02-tab-on', '.civ-cs-tab.on{color:var(--gold);', '.civ-cs-tab.on{color:var(--civ-gold-dim);'],
  ['k02-styles.ts', K02, 'k02-handle-z', 'cursor:ew-resize;z-index:2;', 'cursor:ew-resize;z-index:3;'],
];

const tmp = mkdtempSync(join(tmpdir(), 'k01b-k02-mutate-'));
const killed = [];
const survived = [];
let exitCode = 0;
try {
  for (const [file, harness, id, from, to] of MUTANTS) {
    const path = join(CP, file);
    const orig = join(tmp, `orig-${file}`);
    copyFileSync(path, orig); // kopia oryginału (nie git checkout)
    try {
      const src = readFileSync(path, 'utf8');
      const n = src.split(from).length - 1;
      if (n !== 1) {
        console.error(`mutant ${id}: wzorzec wystąpił ${n} razy (wymagane 1)`);
        exitCode = 2;
        break;
      }
      writeFileSync(path, src.replace(from, to));
      const r = spawnSync(process.execPath, [join(HERE, harness), '--pin-dir', PIN], {
        encoding: 'utf8',
        env: { ...process.env, TMPDIR: tmp },
      });
      if (r.status === 1) killed.push(id);
      else {
        survived.push(id);
        console.log(`PRZEZYTA ${id} (exit=${r.status}) ${r.stderr ? r.stderr.trim().slice(0, 200) : ''}`);
      }
    } finally {
      copyFileSync(orig, path); // przywrócenie z kopii
      if (Buffer.compare(readFileSync(orig), readFileSync(path)) !== 0) throw new Error(`przywrócenie nieudane: ${file}`);
    }
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
if (exitCode === 0) {
  console.log(`mutate-k01b-k02-styles: mutacji=${MUTANTS.length} zabitych=${killed.length} przezytych=${survived.length}`);
  exitCode = survived.length === 0 ? 0 : 1;
}
process.exit(exitCode);

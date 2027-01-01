STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K06B-OKOLICA-20261231
GOAL: Karta okolicy (buildOkolicaDetailCard) w run-k06b-units porównywana w całości z pinem, bez TypeError "trim"; mutacja tekstu w dalszej części karty czerwieni; testy narzędzi i CI zielone.
ZMIANY/COMMIT: a37a73123fa8ee0197f91c564ed7ed0eebe1d200 (gałąź claude-wip/d5-okol), baza 5a6e10c489 jest przodkiem. Zakres zmian (git diff --name-only 5a6e10c489..a37a731): wyłącznie src-tauri/frontend-v2/tools/dom-harness/{run-k06b-units.mjs,k-odstepstwa.mjs} oraz katalog runu. Allowlista zachowana, brak zmian w gra/, brak zmian w src/ (port). git diff --check: czysto.
TESTY: szczegóły w tabeli K1 poniżej. Zarzut 1 zweryfikowany na pinie 9b019a7d8 (pin CI: web-pins.sh sha repin-ui3-9b019a7d) i równolegle na 07d2fbd72 oraz edb8fb56.
BLOKADY: brak. Pięć testów `node --test` oznaczonych jako skipped (227 testów: 222 pass, 0 fail, 5 skipped) nie zostało zbadanych pod kątem przyczyny pominięcia; nie blokuje to werdyktu, bo nie dotyczą okolicy i nie są wynikiem tego tematu.
RUNDY: 1/10
NASTĘPNY KROK: integracja decyzją orkiestratora (Final Control nie integruje). Przed integracją brak poprawek wymaganych.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty i odpowiedzi

1. Fixture city2 w run-k06b-units.mjs (clickHint i tilesInRange).
   - Część clickHint ("~8 pól"): NAPRAW (już naprawione w a37a731). Zweryfikowane: pin cityPanel.ts:10378 (oraz :10462) liczy `1 + 3*Rwork*(Rwork+1) + ringsTiles(Rwork,borderR)`; dla Rwork=1, borderR=1 daje 7+12=19, a `ringsTiles` (pin :9867) = sum 6*(R+k) dla k=1..rings. Obecny fixture: `clickHint: \`Pełny zasięg (~${1 + 3*1*(1+1) + 6*(1+1)} pól)...\`` (run-k06b-units.mjs:214), czyli 19. Fixture dla city (Rwork=2, borderR=0) ma 19 = 1+3*2*3, spójnie. Fixture dostał też liczbową kopię ringsTiles (run-k06b-units.mjs:139), zamiast napisu.
   - Część tilesInRange=7: ODDAL. Produkcja (pin :10365 i :10582 w 9b019a7d8, :10042 w 07d2fbd72) liczy `tilesInRange = 1 + 3*Rwork*(Rwork+1)` = 7 dla Rwork=1. Pierścienie kultury wchodzą do `total` (:10378, :10462), nie do `tilesInRange`. Wartość 7 jest więc zgodna z produkcją.
   - Uwaga: fixture nie jest pełną kopią produkcji (brak clickHint-prefiksu z onOkolicaTileAdjust, brak pól z dependencji), ale zarzut dotyczy zgodności wartości z formułą, a ta jest zachowana.

## Pomiary K1 (dispatch, kryterium: kod karty porównany w całości, brak TypeError, różnice tylko przez rejestr)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| Przyczyna z plik:linia | `k06b-garnizon.ts:273` `setNoteHtml(note, clickHint.trim()...)`; w wersji przed poprawką fixture nie podawał clickHint (typ string), więc `undefined.trim()` rzucał TypeError po obu stronach. | spełnione (diagnoza i poprawka w diffie 4453797899 / a37a731) |
| Brak TypeError "trim" po poprawce | `node tools/dom-harness/run-k06b-units.mjs --pin-dir <archiwum 9b019a7d8 gra/src gra/data>` → EXIT 0, `comparisons 28, diffs 0, units 20`; `grep -c "trim\|TypeError"` na logu → 0 | spełnione |
| Pełny HTML karty porównany | harness porównuje `innerHTML` punktu montażu i `log` (run-k06b-units.mjs:400, :444); case okolicy dla city i city2 w buildCases (:213-214) | spełnione |
| Różnice tylko przez rejestr odstępstw | diffs 0 z wpisem. Bez wpisu `k06b-garnizon-borderr-pierscien-e-poza` (usunięty lokalnie i przywrócony, cmp OK): EXIT 1, `diffs 1` (pin „+1 pierścień(e) poza zasięgiem” vs port „+1 pierścień poza zasięgiem”). Wpis jest więc potrzebny i żywy. | spełnione |
| Wpis rejestru zgodny z tabelą | `tools/i18n-web-divergence.json:705` zawiera klucz; `node --test tools/k-odstepstwa.test.mjs` w zestawie testów → pass | spełnione |

## Pomiary K2 (mutacja tekstu w dalszej części karty czerwieni; pokaż PRZED i PO)

| kryterium | pomiar | wynik |
|---|---|---|
| PRZED | run-k06b-units z pinem, bez mutacji: EXIT 0, diffs 0 | — |
| Mutacja | w port `src/ui/cityPanel/k06b-garnizon.ts:226` (sekcja „Profile i tryb”, wiersz „Tryb”, gałąź automatyczna) dopisano ` + ' MUT_K2'` (sed, potwierdzone `MUT_APPLIED=1`) | — |
| PO | run-k06b-units z pinem, z mutacją: EXIT 1, `diffs 1` | spełnione |
| Przywrócenie | kopia z bak, `cmp` OK, `git status` czyste | spełnione |

## Pomiary K3 (testy, npm run check, check-dom-harness-ci, K-series z CI)

| kryterium | pomiar | wynik |
|---|---|---|
| tools/*.test.mjs | `node --test tools/*.test.mjs` (zestaw z nazwami plików): tests 227, pass 222, fail 0, skipped 5 | spełnione |
| npm run check | `npm run check` (worktree frontend-v2 po `npm ci`): EXIT 0 | spełnione |
| check-dom-harness-ci | `node tools/check-dom-harness-ci.mjs`: EXIT 0 | spełnione |
| K-series z bloku CI (frontend-v2.yml:229-262) | run-k08a-units, run-k08c-wiring (pin), run-k08c-podzial-pin (pin), run-k08d-wiring, run-k08e-wiring, run-k09a-deps, run-k09a-wiring, run-k09b-wiring, run-k06a-units (pin), run-k08b-rail (pin), run-k08b-title (pin), run-k08b-title-pin (pin), run-k08d-religia-pin (pin), run-k06a-wiring, run-k07a-units (pin), run-k06b-units (pin), run-k07b-units (pin), run-k08d-handel-pin (pin), run-k08e-pin (pin), run-k08d-wealth-pin (pin), run-k09a-pin (pin), run-k08c-praca-pin (pin), run-k08c-owned-purchase-pin (pin): wszystkie EXIT 0 | spełnione |

Kryteria niemierzalne: brak. Nie uruchamiano natywnej aplikacji Tauri ani cargo (brak prywatnego CARGO_TARGET_DIR do usunięcia). Nie czytano katalogu raportów (10-operator-r1.md, 12-obrona-r1.md) zgodnie z poleceniem; ocena opiera się na kodzie, diffie i pomiarach.

## Orzeczenie

- Zarzut 1: NAPRAW (część clickHint, już naprawiona w a37a731 i zweryfikowana) oraz ODDAL (część tilesInRange=7 zgodna z produkcją).
- Brak wad pozostających w kodzie. Uwaga nie wymaga poprawki przed integracją: nieczytane pięć pominiętych testów `node --test`.
- Werdykt: PASS-WITH-NOTES, defenseNeeded=false.

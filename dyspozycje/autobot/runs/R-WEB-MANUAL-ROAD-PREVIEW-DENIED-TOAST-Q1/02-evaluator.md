# Evaluator — R-WEB-MANUAL-ROAD-PREVIEW-DENIED-TOAST-Q1

**STATUS: PASS-WITH-NOTES**  
**DOMAIN:** GAME  
**MODEL + EFFORT:** Evaluator Codex `gpt-6-luna` / `high`  
**RUNDA:** 1  
**DATA:** 2026-12-01

## Stan Git i pochodzenie

- Kandydat: `R-WEB-MANUAL-ROAD-DRAG-TOOLTIP-Q1`, commit `3b5573a1ce0820aee2f9eb9918b7dae6adb2eb20`.
- `origin/main` po `git fetch origin --prune`: `b6e86da1de42c81195bbaddede6d403653ea1f42`; kandydat jest bezpośrednim dzieckiem tego `main`.
- Dokładny commit WIP został wypchnięty bez force na `origin/R-WEB-MANUAL-ROAD-DRAG-TOOLTIP-Q1`. Readback `git ls-remote` potwierdził identyczne SHA gałęzi i lokalnego HEAD.
- W obecnym checkout nie znalazłem dispatchu ani runu dla ID kolejki `R-WEB-MANUAL-ROAD-PREVIEW-DENIED-TOAST-Q1`. Zgodnie z przekazaniem koordynatora wpis ma źródło w osobnej gałęzi intake przy commitcie `b2c844e3`; tej skróconej referencji nie dało się pobrać w tym checkout (`git fetch origin b2c844e3` zwrócił `couldn't find remote ref`). Nie tworzę duplikatu dispatchu/rejestru. Przed integracją orkiestrator powinien odczytać kanoniczny wpis z właściwej gałęzi intake i powiązać go z gałęzią kodową.

## Niezależny przegląd zakresu

Diff zawiera wyłącznie `gra/src/main.ts` i `gra/tools/manual-road-city-drag-test.cjs`. Podczas aktywnego przeciągania drogi z własnego miasta kod nadal aktualizuje `updateManualRoadDragPreview`, a następnie usuwa jednopólkowy ghost, ustawia `ghostChipHex = null`, chowa chip i kończy hover handler. To usuwa mylące „Niedozwolone” podczas podglądu trasy. W gałęzi zwolnienia, sprawdzeniu celu, `createBuildRequest`/`applyBuildRequest`, walidacji właściciela, kosztu i obsłudze zwykłego kliknięcia nie ma zmian.

- LPM i własność miasta początkowego pozostają warunkami uzbrojenia trasy w `mousedown`.
- Podgląd celu wymaga aktualnie własnego miasta; invalid / foreign endpoint czyści podgląd trasy.
- `clearManualRoadDrag()` usuwa route preview po zwolnieniu poza canvasem albo po obsłużeniu kliknięcia. Ukryty chip ma też wyzerowaną pozycję (`ghostChipHex`), więc pętla renderująca nie przywróci go, zanim normalny hover handler nie ustawi następnej pozycji.
- Nie widzę naruszenia parytetu gracz/AI ani wpływu na zapis/odczyt: zmiana jest tylko w stanie widoczności DOM/UI.

**Obiekcje blokujące:** brak.  
**Uwagi:** `roadDragStartCity` jest uzbrajane już na `mousedown`, przed osiągnięciem progu ruchu rozpoznającego drag; chip może więc zniknąć przy niewielkim ruchu w trakcie kliknięcia na własnym mieście. To krótkie zachowanie UI, nie zmienia zwykłej ścieżki budowania. Test nie rozróżnia ruchu przed/po progu. Final Control może zdecydować, czy chce potwierdzić ten przypadek w przeglądarce.

## Testy i dowody

Uruchomione niezależnie na kandydacie:

- `node tools/manual-road-city-drag-test.cjs` — PASS; geometria trasy, sąsiednie miasta, blokada wody i luki terytorium, miasto źródłowe/docelowe oraz asercja ukrywania jednopólkowego ostrzeżenia.
- `node tools/road-build-player-parity-test.cjs` — 17 OK, 0 FAIL.
- `node tools/roads-city-links-only-test.cjs` — 57 OK, 0 FAIL; symulacje nie wykazały zmian w planie dróg AI.
- `npm run typecheck -- --pretty false` — PASS (`tsc --noEmit`).
- `git diff --check origin/main...HEAD` — PASS.

Test `manual-road-city-drag-test.cjs` weryfikuje zachowanie UI asercją źródłową, a nie odtworzeniem zdarzeń wskaźnika. Poprzedni realny render w `R-WEB-MANUAL-ROAD-CITY-DRAG-Q1/evidence/03-road-drag-preview.png` pokazuje trasę podglądu i błędny chip na celu; w tej rundzie nie odtworzyłem tego scenariusza live na kandydacie. Zbudowałem kandydata zgodnie z dozwoloną komendą Vite, ale nie udało się podpiąć istniejącego zapisu/harnessu do świeżej przeglądarki. Nie twierdzę więc, że nowy live screenshot potwierdza poprawkę.

## Decyzja dla kolejnego etapu

Brak zarzutów wymagających Obrony. Final Control może kontynuować na dokładnym commicie `3b5573a1c` po odczytaniu dispatchu z właściwej gałęzi intake; zalecane jest potwierdzenie podglądu trasy w przeglądarce, bo aktualny regresyjny test UI jest źródłowy, nie interaktywny.

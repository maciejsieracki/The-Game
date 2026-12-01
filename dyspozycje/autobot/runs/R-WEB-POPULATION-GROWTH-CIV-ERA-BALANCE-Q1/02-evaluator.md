# R-WEB-POPULATION-GROWTH-CIV-ERA-BALANCE-Q1 — raport Evaluatora

STATUS: PASS-WITH-NOTES  
ROLE: independent Evaluator  
CANDIDATE: `c2b90a28abcc0f186e6aa6cdc7f12a4ef274f2df` (`codex/pop-growth-civ-era-balance`)  
BASE: `9c67e2e7037861cf6b953dc3c83bf0a2bb45b9bc` (`origin/main`)

## Werdykt

Zatwierdzona tabela i rozdzielenie bonusu cywilizacyjnego od premii trudności są wdrożone zgodnie z dispatch. Nie znalazłem odchylenia wymagającego poprawki. Przeprowadziłem niezależny odczyt kandydata oraz testy selektywne; zakres obejmuje bonusy wszystkich cywilizacji, AI, hotseat, bramkę nakarmienia, integrację prognozy/panelu i typecheck. Kandydat pozostaje WIP; nie integrowałem go ani nie publikowałem.

## Ustalenia

- Dane zawierają wszystkie 15 cywilizacji: 11 ma +1/+2/+3 p.p. w Kamieniu/Brązie/Żelazie; Egipt, Chiny, Harappa i Sumer mają +2/+3/+4 p.p. Wartości są stałe, addytywne i niezależne od trudności.
- Bonus Łatwa/Normalna/Trudna wynosi +2/+1/0 p.p. i jest dodawany tylko ludzkim właścicielom. Centralny tick przyjmuje `humanOwnerIds`; ścieżki prognozy i panelu miasta także przekazują identyfikatory ludzkich foteli, w tym hotseat. AI otrzymuje premię cywilizacja/epoka bez premii trudności.
- Nieujęci właściciele nie dostają premii cywilizacyjnej. Faktyczne przyrosty nadal przechodzą przez istniejący `fed` gate. Zmiany nie ruszają kodu limitów ludności; dostępne testy sprawdzają dotychczasową drabinkę capu.
- Przegląd obejmował wyzerowanie dawnych wartości `lud_wzrost_proc`, aby ujemne/nieaktualne profile nie wpływały na rozgrywkę, oraz zmianę etykiet statusu na UI-only. Ostatni commit usuwa pozostały opis dawnego skalowania trudnością.

## Weryfikacja wykonana

- `node tools/civ-matrix-difficulty-test.cjs`: 66 PASS, 0 FAIL; obejmuje 45 komórek cywilizacja×epoka, niezależność trudności, bonusy ludzkie, AI, hotseat i niedokarmione miasto.
- `node tools/population-growth-v85-bonus-test.cjs`: 71 PASS, 0 FAIL; w tym zachowana drabinka capu i zgodność rozbicia składników.
- `node tools/pr141-population-behavior-test.cjs`: 20 PASS, 0 FAIL.
- `node tools/pr141-population-main-happiness-hookup-test.cjs`: 7 PASS, 0 FAIL.
- `node tools/population-civ-matrix-wiring-test.cjs`: 122 PASS, 0 FAIL.
- `node tools/civ-matrix-semantic-labels-test.cjs`: 489 PASS, 0 FAIL.
- `npx tsc --noEmit -p tsconfig.json` w `gra/`: exit 0.

## Uwagi

`git diff --check` wykrywa dwa końcowe białe znaki w nagłówku zatwierdzonej notatki decyzji (`docs/decyzje/R-WEB-POPULATION-GROWTH-CIV-ERA-BALANCE-Q1.md`, linie 3–4). To wyłącznie formatowanie i nie wpływa na działanie. Nie przeprowadzono ręcznego testu wizualnego w przeglądarce. Przed Final Control zalecany jest readback finalnego SHA WIP oraz — jeśli zakres bramki tego wymaga — szybki odczyt panelu miasta w grze.

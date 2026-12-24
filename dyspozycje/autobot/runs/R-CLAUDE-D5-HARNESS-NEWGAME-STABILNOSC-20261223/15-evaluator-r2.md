# 15-evaluator-r2 — R-CLAUDE-D5-HARNESS-NEWGAME-STABILNOSC-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-NEWGAME-STABILNOSC-20261223
GOAL: Harness nowej gry daje ten sam wynik przy każdym uruchomieniu tego samego kodu, bez osłabienia porównania pikselowego.
ZMIANY/COMMIT: ocenianie SHA d315d8a985d68dcc08cfec2843ce76b508036d08 (gałąź claude-wip/d5-newgame-stab). Świeży worktree ewaluatora na tym SHA (usunięty po ocenie). Zakres względem bazy z dispatchu (285d3634) i względem gałęzi (1f3686a84) — zgodny z allowlistą R2:
- `.github/workflows/frontend-v2.yml`: wyłącznie nowy krok artefaktu na końcu joba (`if: failure()`, `path: src-tauri/frontend-v2/newgame-diag/`, retencja 7 dni). Krok harnessu i poz. 28 nietknięte.
- `src-tauri/frontend-v2/.gitignore`: `newgame-diag/` (R2-4).
- `src-tauri/frontend-v2/README.md`: opis stabilności (patrz finding 1 i 2).
- `tools/dom-harness/capture-settle.mjs` (+ `.test.mjs`), `png-diff-map.mjs` (+ `.test.mjs`), `run-repin-ui2f.mjs`: zakres zgodny z allowlistą.
- `dyspozycje/autobot/runs/<ID>/`: raporty 00/10/14.
- Brak zmian w `src/`, `gra/`, `expected-newgame-diffs.json` (0 linii względem 1f3686a84). Commity gałęzi nie dotykają ZADANIA-DZIALOW.md ani DZIALY.md. Brak zmian w Rust.
TESTY:
- Świeży worktree na d315d8a98, `npm ci` rc 0.
- `node --test tools/*.test.mjs tools/dom-harness/*.test.mjs tools/native-harness/*.test.mjs`: 90/90 pass.
- `npm run typecheck:harness`: rc 0.
- `npm run harness:i18n`: rc 0, WYNIK: PASS.
- `actionlint .github/workflows/frontend-v2.yml`: rc 0.
- `git diff --check` 1f3686a84..HEAD: czysto.
- `npm run harness:newgame` (pełny): rc 0; oczekiwane 124, known_bug 6, nieoczekiwane 0, nieaktualne 0 (zgodnie z raportem operatora).
- `npm run harness:newgame -- --only k2-epoka` ×5 lokalnie: rc 0 ×5. Lokalnie awaria nie odtwarza się, zgodnie z raportem operatora.
- Mutacja M35 (`src/ui/newGameFlow.ts:996`, `.ec.sel` rgba 28→29, 1 jednostka R): rc 1, 1 NIEOCZEKIWANA różnica (DOM). Bez zapisu PIX. Plik przywrócony z kopii.
- Mutacja M36 (`src/ui/newGameFlow.ts:1096`, `.ec` padding góra 18→19 px): rc 1, 3 NIEOCZEKIWANE, PIX-DOWOD zapisany (`newgame-diag/k2-epoka-{1280x720,360x640}-{web,port,diff}.png` oraz `-diff.json` z kluczami `repaint` i `settle`). Plik przywrócony z kopii.
- Dowód CI (gałąź diag `rust-port-wip/claude-d5-newgame-stab-diag`, SHA 44b0f593a, run 51401537708, 4 ramiona × 4 shardy × 25 prób = 100 na ramię; policzone z logów): base rc>0 = 43/100; nopartial 29/100; noanim 41/100; repaint 0/100 (100/100 zrzutów 6cf80d2a po obu stronach). Zgodne z dopiskiem dispatchu.
- Nie wykonano: `npm run typecheck` (pełny), `harness:mapa-duza`, pętle 60 i 100 powtórzeń lokalnie (lokalnie nie ma awarii do złapania).
BLOKADY:
- K7 (CI na gałęzi po pushu przez dział): NIE WYKONANO, zgodnie z dispatchem. Nie jest blokadą oceny, ale jest warunkiem READY (patrz finding 2).
- K1 częściowy: element DOM dający różnicę nieustalony (finding 1).
- K5 na dokładnym SHA niepotwierdzony: pomiar CI dotyczy wariantu z gałęzi diag, nie d315 (finding 2).
RUNDY: 2/5. Ostatni werdykt Evaluatora (r2): PASS-WITH-NOTES. Obrona: naprawa findingów 1 i 2 (wyłącznie słownictwo w komentarzach i README). Decyzja właściciela nie jest potrzebna.
NASTĘPNY KROK: Obrona poprawia findingi 1–2 na tym samym ID i gałęzi; następnie Final Control. Dział: push gałęzi i przebiegi CI harness:newgame (K7) z pomiarem częstości na dokładnym SHA. Bez tego nie wystawiać READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia (plik:linia, oczekiwana poprawka)

1. Kryterium K1 nie jest spełnione, a komentarz podaje hipotezę jako ustalony fakt. `src-tauri/frontend-v2/tools/dom-harness/capture-settle.mjs:4-12` („Przyczyna niestabilności … Chromium zostawia w górnym pasku wynik zależny od historii rysowania poprzednich kroków”) oraz akapit „Cause (measured in CI, not reproduced locally)” w `src-tauri/frontend-v2/README.md` (sekcja Screenshot stability) przedstawiają mechanizm jako potwierdzony. Zmierzone są: obszar różnicy (górny pasek, bbox x 35–733, y 1–73), dwa stałe obrazy oraz skutek przerysowania (0/100). Element DOM dający różnicę nie jest zidentyfikowany, a raport operatora sam ocenia K1 jako „częściowo”. Oczekiwana poprawka: przeformułować na „obszar i skutek przerysowania zmierzone w CI; mechanizm (historia rysowania) jest hipotezą zgodną z pomiarem; element nieustalony, do uzupełnienia z artefaktu K4”, w obu miejscach. Bez zmiany kodu i bez zmiany baz.

2. Dowód stabilności (K5) dotyczy innego wariantu kodu niż commit d315. Liczby 43/100 i 0/100 pochodzą z ramienia `repaint` na gałęzi diag (44b0f593a, `run-repin-ui2f.mjs`, linie 397–399). To wariant tylko dla k2-epoka, bez zapisu i przywracania przewinięć oraz fokusu. Kod d315 (`capture-settle.mjs:30-70`, wywołanie w `run-repin-ui2f.mjs` przed każdym zrzutem PNG, wszystkie scenariusze) nie był mierzony w warunkach awarii. Tymczasem `src-tauri/frontend-v2/README.md` („0/100 failures versus 43/100 without it”) i `capture-settle.mjs:14-18` przypisują te liczby kodowi d315. Oczekiwana poprawka: w README i komentarzu podać, że liczby dotyczą wariantu `repaint` z gałęzi diag (44b0f593a), a kod d315 wymaga pomiaru po pushu (K7). Alternatywnie dział mierzy d315 w gałęzi diag przed READY_FOR_DEPLOY.

3. (nit, bez wymogu Obrony) Gałąź jest oparta na 1f3686a84, a origin ma nowszy tip 7ca13db73. R2-3 wymaga najnowszego z origin w chwili pracy, a minimum (0bd2ba4f) jest spełnione. Commity gałęzi nie zmieniają ZADANIA-DZIALOW.md ani DZIALY.md, więc merge nie cofnie cudzych zmian. Przebazowanie przed pushem jest zalecane dla porządku.

4. (nit) Testy helperów `capture-settle.test.mjs` i `png-diff-map.test.mjs` nie są w kroku CI `node --test`. Wejdą dopiero po pozycji 28 (blokada 4 operatora, zaakceptowana w R2-4). Do tego czasu bramki CI nie obejmują tych pomocników. Bez zmiany w tej rundzie.

5. (nit) Raport operatora podaje dla M35 „2 NIEOCZEKIWANE (DOM + PIX)”. Lokalnie M35 dała 1 różnicę DOM i brak zapisu PIX. M36 potwierdza ścieżkę PIX (K4). K6 spełnione (obie mutacje czerwone). Dokładniejszy opis w raporcie operatora przy następnej rundzie.

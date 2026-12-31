# DISPATCH R-CLAUDE-D1-RENDER3-SCOPE-20261231 (dział D1 RENDERER, zadanie od orkiestratora z D5-129)
## WYZWALACZ
src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs jest czerwony (C3/L3 ODLOZONA, komentarze w rust-port/renderer gpu/part_lod.rs i token_signs.rs trafiają w absentPatterns), więc nie jest wpięty w CI. Szczegóły: origin/rust-port-wip/claude-d5-repinb-fc @ 9c5d783fa (raporty).

## MODEL
Operator / Evaluator / Obrona / Final Control: HAIKU, effort MEDIUM (praca nie-3D); od rundy 6 SONNET medium. ŚCIEŻKA: A (Workflow). DOMAIN: PROCESS. RUNDA: 1/10.
## GOAL
Strażnik verify-repin-render3-scope jest zielony, a nadal wykrywa to, co ma wykrywać.
## KRYTERIA KOŃCA
1. Raport mówi z dowodem (plik:linia), czy błąd jest w strażniku, czy w komentarzach; poprawiona właściwa strona.
2. `node tools/verify-repin-render3-scope.mjs` (z katalogu, którego wymaga) kończy się kodem 0.
3. Kontrola nie została wyłączona ani osłabiona: negatyw (wprowadzenie tego, czego strażnik pilnuje) daje czerwony wynik; pokaż go.
4. Jeżeli zmieniasz komentarze w rendererze: żadnej zmiany kodu; cargo fmt i clippy zielone.

## REGUŁA WEB ROZSTRZYGA (dyspozycja właściciela 2026-12-24, zasada 13 w CLAUDE.md na claude/rust-sivvrn)
Jeśli masz pytanie, najpierw sprawdź w kodzie gry webowej (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75, git show i git grep w gra/src), czy nie ma rozwiązania i konkretnego sposobu działania. Jeśli jest, przyjmij je tak jak w wersji webowej, bez pytania, i zapisz w raporcie z plik:linia. Pytanie (DECISION_REQUIRED) zgłoś dopiero, gdy widzisz konflikt, nierozwiązany problem albo coś w webie nie jest przedstawione, lub gdy sprawa jest spoza gry (allowlista, limit rund, uprawnienia, środowisko). Dotyczy to też uwag Final Control oznaczonych jako decyzja człowieka.

## REGUŁA KOD-EN (od wip 25752064e, blokuje CI: code-language.yml)
Komentarze i nazwy testów w kodzie po angielsku, bez polskich znaków. Dane gry w kodzie oznacz `i18n-allow: <powód>` albo wpisem w tools/i18n/kod-en-dopuszczenia.tsv (wpis tylko, gdy plik jest na allowliście). Sprawdź krokiem i18n-kod-en w node tools/bramki-przed-push.mjs. Raporty i commity zostają po polsku.
Piny weba (od wip 36fc9e5e6): używaj wyłącznie pinu z dispatchu. Nowy pin wymaga wiersza w .github/scripts/web-pins.tsv, a dla frontend-v2 także wpisu w tools/bramki-przed-push.map.json i FRONTEND_CI_PINS w jego teście; to pliki poza zwykłą allowlistą, więc zgłoś BLOCK.
CI (od wip 3a3faac48): każdy NOWY krok cargo test po fmt/Clippy w tym samym jobie ma ten sam warunek `if:` co pozostałe (strażnik tools/rust-testy-po-lint.mjs).
CI (od wip efeaf1f8a): po zmianie w rust-port/client uruchom node tools/bramki-przed-push.mjs --pelne; nowy crate z testami wymaga kroku cargo test w CI.
Sceny (od wip 8cc05aa95): każda scena z SCENES musi być w kroku high w rust-renderer.yml albo w tools/web_compare/high-exceptions.txt z powodem; nazwy scen tylko [a-z_-]. Sprawdź: node tools/check-web-compare-high.mjs (rc 0; plik jest dopiero na wip).
## ALLOWLISTA
src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs i pliki jego konfiguracji, rust-port/renderer/src/gpu/part_lod.rs, rust-port/renderer/src/**/token_signs.rs (tylko komentarze), dyspozycje/autobot/runs/R-CLAUDE-D1-RENDER3-SCOPE-20261231/.
Wpięcia w CI nie zmieniaj (należy do D5); w raporcie podaj, co trzeba wpiąć.
## IZOLACJA
Jeden worktree tematu, gałąź claude-wip/d1-render3-scope, baza c519f10448675be0ef6efc1eb8738c4c7de50f7f. Przed pracą git log -1 i git status --short; rozbieżność = BLOCK. Mutacje cofaj przez kopię pliku.
## BRAMKI
kryteria 2-4; node tools/bramki-przed-push.mjs (szybkie; czerwone porównaj z samą bazą); git diff --check.
## GRANICE
R-PROC-AUTOBOT.md §9; bez gra/; bez push, merge, PR, deployu.
## ŚRODOWISKO
4 rdzenie i dysk dzielone: pliki robocze w /tmp/claude-0/s/218333677448/scratchpad/tmp-r3s, duże katalogi usuń po użyciu.

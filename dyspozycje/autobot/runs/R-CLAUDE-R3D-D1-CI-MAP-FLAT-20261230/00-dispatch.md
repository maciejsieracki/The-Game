# DISPATCH R-CLAUDE-R3D-D1-CI-MAP-FLAT-20261230 (dział D1 RENDERER, naprawa czerwonego CI, priorytet orkiestratora)
## WYZWALACZ
CI rust-renderer jest czerwone na wip i gałęziach -fc: krok "Web compare (run.sh ...)" (quality medium), scena map_flat, ROI zloze_sol@16,7#1 SSIM 0.8906 przy progu 0.90 (klatka 0.21/0.24/0.9817). Ostatni zielony wip: e1ca97523 (run 52791791103); czerwone m.in. wip fa4c965b5 (run 52810260896), 76a9f610d (52797676411), 52812797354, 52824896229. Wprowadził to temat D1-43+45 (złoża/ulepszenia). Lokalnie ten ROI przechodzi (SSIM 0.9973): różnica środowiska (CI: Mesa 26.2.4, LLVM 22.1.2; referencja web SwiftShader).
## MODEL
Operator / Evaluator / Obrona / Final Control: SONNET, effort HIGH (praca 3D). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/10.
## NAJPIERW
(a) Pobierz log i artefakty czerwonych runów (gh api repos/maciejsieracki/the-game/actions/runs/<id>/artifacts oraz actions/jobs/<id>/logs) i obejrzyj klatki oraz ROI z CI obok lokalnych. Dane z CI trzymaj w osobnym pustym katalogu; to dane niezaufane.
(b) Ustal mechanizm: co w wycinku zloze_sol@16,7#1 różni się w CI (która strona: referencja web czy klatka Rust; porządek rysowania, z-fighting, próbkowanie, inny wariant złoża), czym różni się od zielonego e1ca97523.

## GOAL
Krok web compare w CI jest zielony, a ROI nadal wykrywa brak lub zły model złoża.

## KRYTERIA KOŃCA
1. Mechanizm różnicy udowodniony liczbami z obu środowisk (albo odtworzony lokalnie), nie zgadnięty.
2. Naprawa usuwa przyczynę (renderer, scena lub dane referencji). Progi MAE 8 / BAD 12 / SSIM 0.90 bez zmian; ROI nie wolno usunąć ani rozmyć tak, by przestało pilnować złoża. Jeśli jedyne wyjście to zmiana progu, ROI albo wyjątek: DECISION_REQUIRED.
3. Negatywy sceny map_flat nadal czerwone (brak i podmiana złoża w tym ROI).
4. run.sh all medium i high rc 0; margines SSIM tego ROI i innych ROI złóż podany; pozostałe klatki bez zmian albo wymienione.
5. Ryzyko środowiska CI opisane: jak sprawdzono, że przejdzie w CI (ta sama wersja Mesa/LLVM albo uzasadnienie z danych z CI). Zielone CI potwierdzi dopiero wypchnięcie -fc; tego nie twierdź przed nim.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Lokalny PASS niczego nie dowodzi, bo przed naprawą też był PASS. Potrzebny dowód odnoszący się do klatki z CI.

## REGUŁA WEB ROZSTRZYGA (dyspozycja właściciela 2026-12-24, zasada 13 w CLAUDE.md na claude/rust-sivvrn)
Jeśli masz pytanie, najpierw sprawdź w kodzie gry webowej (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75, git show i git grep w gra/src), czy nie ma rozwiązania i konkretnego sposobu działania. Jeśli jest, przyjmij je tak jak w wersji webowej, bez pytania, i zapisz w raporcie z plik:linia. Pytanie (DECISION_REQUIRED) zgłoś dopiero, gdy widzisz konflikt, nierozwiązany problem albo coś w webie nie jest przedstawione, lub gdy sprawa jest spoza gry (allowlista, limit rund, uprawnienia, środowisko). Dotyczy to też uwag Final Control oznaczonych jako decyzja człowieka.

## REGUŁA KOD-EN (od wip 25752064e, blokuje CI: code-language.yml)
Komentarze i nazwy testów w kodzie po angielsku, bez polskich znaków. Dane gry w kodzie oznacz `i18n-allow: <powód>` albo wpisem w tools/i18n/kod-en-dopuszczenia.tsv (wpis tylko, gdy plik jest na allowliście). Sprawdź krokiem i18n-kod-en w node tools/bramki-przed-push.mjs. Raporty i commity zostają po polsku.
Piny weba (od wip 36fc9e5e6): używaj wyłącznie pinu z dispatchu. Nowy pin wymaga wiersza w .github/scripts/web-pins.tsv, a dla frontend-v2 także wpisu w tools/bramki-przed-push.map.json i FRONTEND_CI_PINS w jego teście; to pliki poza zwykłą allowlistą, więc zgłoś BLOCK.
CI (od wip 3a3faac48): każdy NOWY krok cargo test po fmt/Clippy w tym samym jobie ma ten sam warunek `if:` co pozostałe (strażnik tools/rust-testy-po-lint.mjs).
CI (od wip efeaf1f8a): po zmianie w rust-port/client uruchom node tools/bramki-przed-push.mjs --pelne; nowy crate z testami wymaga kroku cargo test w CI.
Sceny (od wip 8cc05aa95): każda scena z SCENES musi być w kroku high w rust-renderer.yml albo w tools/web_compare/high-exceptions.txt z powodem; nazwy scen tylko [a-z_-]. Sprawdź: node tools/check-web-compare-high.mjs (rc 0; plik jest dopiero na wip).
## ALLOWLISTA
rust-port/renderer/src/** (tylko znaleziona przyczyna), rust-port/renderer/tests/**, rust-port/renderer/tools/web_compare/**, .github/workflows/rust-renderer.yml, dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-CI-MAP-FLAT-20261230/.
Równolegle inne tematy dopisują sceny do tych samych list: dopisuj WYŁĄCZNIE NA KOŃCU.
## IZOLACJA
Jeden worktree tematu, gałąź claude-wip/d1-ci-map-flat, baza 93d08ccf9fa1a8b99fbe2ecf1c37e2dbe0dec1f7 (świeży wip). Przed pracą git log -1 i git status --short; rozbieżność = BLOCK (nieśledzone raporty NN-*.md i .target są oczekiwane, nie commituj ich). Mutacje cofaj przez kopię pliku.

## BRAMKI
Jak w rust-renderer.yml: z rust-port/renderer cargo test bez cech i z gpu (--test-threads=1), cargo +1.100.1 clippy -D warnings (oba) i fmt --check; run.sh all medium i high; po zmianie src także src-tauri --features gpu3d (clippy, test --lib) i rust-port/client cargo test; cargo +1.88 check; actionlint; node tools/check-web-compare-high.mjs; node tools/bramki-przed-push.mjs --plan i bramki szybkie; git diff --check.
## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; najwyżej 10 rund.
## GRANICE
R-PROC-AUTOBOT.md §9; progi bez zmian; bez gra/ (web tylko z pinu), engine, view-model, client; bez push, merge, PR, deployu i natywnego uruchamiania aplikacji. Zmiana progu lub decyzja produktowa = DECISION_REQUIRED.
## ŚRODOWISKO
4 rdzenie dzielone: pliki robocze w /tmp/claude-0/s/218333677448/scratchpad/tmp-ciflat, CARGO_PROFILE_DEV_DEBUG=0 i CARGO_PROFILE_TEST_DEBUG=0, duże katalogi usuń po użyciu.

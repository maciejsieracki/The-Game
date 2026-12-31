# DISPATCH R-CLAUDE-R3D-D1-SCENA-CUDA-RUINA-20261230 (dział D1 RENDERER, poz. 57 SCENA-CUDA-RUINA)
## WYZWALACZ
Cud zamieniony w ruinę (szary model) nie jest porównywany z webem; sceny cudów mają tylko ruin = false.
## MODEL
Operator / Evaluator / Obrona / Final Control: SONNET, effort HIGH (praca 3D, decyzja właściciela 2026-12-30). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/5.
## KONTEKST
Web (pin 07d2fbd72): gra/src/render/wonderRenderer.ts:82-96; sprawdź też, skąd web bierze stan ruiny (git grep ruin w gra/src).
Port: src/view (cuda), src/models (cuda), sceny cudów w tests/gpu_web_compare.rs i jego modułach (D1-18 dodało ROI modeli cudów).
## NAJPIERW
(a) Jak web zmienia model cudu w ruinę (które materiały, kolory, czy geometria; plik:linia) i to samo w porcie, dla każdego cudu. (b) Które różnice daje dziś czerwony test albo scenę.
## GOAL
Ruina każdego cudu wygląda na mapie portu jak w webie i pilnuje tego stała scena.
## KRYTERIA KOŃCA
1. Nowe sceny (najwyżej 3) w medium i high, rc 0, progi bez zmian, z danych, które w grze daje silnik, pokazujące ruiny wszystkich modeli cudów.
2. Test danych: geometria, macierze, kolory i materiały ruiny portu równe webowi z pinu dla każdego cudu; bez ręcznie przepisanych liczb.
3. ROI na każdy model i negatywy czerwone w obu jakościach: brak ruiny, cud cały zamiast ruiny, inny model.
4. Różnice portu naprawione w rendererze, z pomiarem przed i po; różnice poza allowlistą opisane z dokładnym miejscem.
5. Dotychczasowe 71 scen: klatki identyczne bajtowo z bazą, medium i high.
## REGUŁA PRZECIW SAMOOSZUKIWANIU
Szary model na tle terenu bywa słabo widoczny: zielone ROI nic nie znaczy bez czerwonego negatywu „cud cały zamiast ruiny”. Obejrzyj klatki obu stron.

## REGUŁA WEB ROZSTRZYGA (dyspozycja właściciela 2026-12-24, zasada 13 w CLAUDE.md na claude/rust-sivvrn)
Jeśli masz pytanie, najpierw sprawdź w kodzie gry webowej (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75, git show i git grep w gra/src), czy nie ma rozwiązania i konkretnego sposobu działania. Jeśli jest, przyjmij je tak jak w wersji webowej, bez pytania, i zapisz w raporcie z plik:linia. Pytanie (DECISION_REQUIRED) zgłoś dopiero, gdy widzisz konflikt, nierozwiązany problem albo coś w webie nie jest przedstawione, lub gdy sprawa jest spoza gry (allowlista, limit rund, uprawnienia, środowisko). Dotyczy to też uwag Final Control oznaczonych jako decyzja człowieka.

## REGUŁA KOD-EN (od wip 25752064e, blokuje CI: code-language.yml)
Komentarze i nazwy testów w kodzie po angielsku, bez polskich znaków. Dane gry w kodzie oznacz `i18n-allow: <powód>` albo wpisem w tools/i18n/kod-en-dopuszczenia.tsv (wpis tylko, gdy plik jest na allowliście). Sprawdź krokiem i18n-kod-en w node tools/bramki-przed-push.mjs. Raporty i commity zostają po polsku.
Piny weba (od wip 36fc9e5e6): używaj wyłącznie pinu z dispatchu. Nowy pin wymaga wiersza w .github/scripts/web-pins.tsv, a dla frontend-v2 także wpisu w tools/bramki-przed-push.map.json i FRONTEND_CI_PINS w jego teście; to pliki poza zwykłą allowlistą, więc zgłoś BLOCK.
CI (od wip 3a3faac48): każdy NOWY krok cargo test po fmt/Clippy w tym samym jobie ma ten sam warunek `if:` co pozostałe (strażnik tools/rust-testy-po-lint.mjs).
CI (od wip efeaf1f8a): po zmianie w rust-port/client uruchom node tools/bramki-przed-push.mjs --pelne; nowy crate z testami wymaga kroku cargo test w CI.
Sceny (od wip 8cc05aa95): każda scena z SCENES musi być w kroku high w rust-renderer.yml albo w tools/web_compare/high-exceptions.txt z powodem; nazwy scen tylko [a-z_-]. Sprawdź: node tools/check-web-compare-high.mjs (rc 0; plik jest dopiero na wip).
## ALLOWLISTA
rust-port/renderer/src/ (wyłącznie pliki modeli i widoku cudów, tylko znalezione różnice), rust-port/renderer/tests/** (sceny w nowym module tests/gpu_web_compare/), rust-port/renderer/tools/web_compare/**, .github/workflows/rust-renderer.yml (lista high i opis), dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-SCENA-CUDA-RUINA-20261230/.
Równolegle inne tematy dopisują sceny do tych samych list: dopisuj WYŁĄCZNIE NA KOŃCU. src/gpu nie ruszaj.
## IZOLACJA
Jeden worktree tematu, gałąź claude-wip/d1-scena-cuda-ruina, baza 91c8e5ac489e48d5f99ebbeaef3ee4b87573635e (71 scen). Przed pracą git log -1 i git status --short; rozbieżność = BLOCK (nieśledzone raporty NN-*.md i .target są oczekiwane, nie commituj ich). Mutacje cofaj przez kopię pliku.
## BRAMKI
Z rust-port/renderer: cargo test bez cech i z gpu (--test-threads=1), cargo +1.100.1 clippy -D warnings (oba) i fmt --check; run.sh all medium i high z OSOBNYMI CARGO_TARGET_DIR, jeśli równolegle; po zmianie src także src-tauri --features gpu3d (clippy, test --lib) i rust-port/client cargo test; cargo +1.88 check; actionlint; node tools/check-web-compare-high.mjs; node tools/bramki-przed-push.mjs --plan i bramki szybkie; git diff --check.
## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; najwyżej 5 rund.
## GRANICE
R-PROC-AUTOBOT.md §9; progi bez zmian; bez gra/ (web tylko z pinu), engine, view-model, client; bez push, merge, PR, deployu i natywnego uruchamiania aplikacji. Zmiana progu lub decyzja produktowa = DECISION_REQUIRED.
## ŚRODOWISKO
4 rdzenie dzielone: pliki robocze w /tmp/claude-0/s/218333677448/scratchpad/tmp-ruina, CARGO_PROFILE_DEV_DEBUG=0 i CARGO_PROFILE_TEST_DEBUG=0, duże katalogi usuń po użyciu.

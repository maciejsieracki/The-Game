# DISPATCH R-CLAUDE-R3D-D1-SCENY-MGLA-RUCH-20261225 (dział D1 RENDERER, poz. 47 SCENA-MGLA-RESZTA + 48 SCENA-RUCH-RESZTA)
## WYZWALACZ
Uwagi Final Control D1-5: scena fog_objects nie obejmuje lasu, cudu, miasta ani jednostki przy krawędzi mgły, a sceny unit_moved i unit_march pokazują tylko pojedynczą jednostkę na lądzie. Scena galery (D1-33) jest na wip, więc zależność poz. 48 jest spełniona.
## MODEL
Operator / Evaluator / Obrona / Final Control: OPUS, effort LOW (praca 3D). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/5.
## KONTEKST
Web (pin 07d2fbd72): przyciemnianie gra/src/render/fogDim.ts, setFog gra/src/render/scene.ts:3526 i dalej, widoczność miast gra/src/render/cities.ts:740 (applyFogVisibility), cuda wonderRenderer.ts, jednostki units.ts: attachEmbarkBoat 5709 (łódka pod zaokrętowaną jednostką), stos 5838-5842 i 6090-6200 (jeden żeton na heks, znaczek ×N, wartości stosu), jednostka na heksie miasta 5986 i 6106, setTokenWorldPosition 6498; wybór jednostek widocznych we mgle w main.ts.
Port: src/view/fog.rs, view/cities.rs, view/units.rs, view/decor_hide.rs, src/map_units/** (token.rs, move_anim.rs), gpu/session_map.rs. Sceny wzorcowe: fog_objects, fog_edge, unit_moved, unit_march, galley, labels_min_unit (README web_compare).
## NAJPIERW
(a) Tabela z weba: obiekt (las, dżungla, cud, miasto własne, miasto obce, jednostka własna, jednostka obca, plakietka, cień) × stan heksu (widoczny, odkryty, nieznany) → rysowany czy nie i z jaką jasnością; plik:linia. (b) Co web rysuje po ruchu stosu, po zaokrętowaniu i po wejściu do miasta: który żeton zostaje, co ze znaczkiem ×N, tabliczką, pierścieniem i kolejnością rysowania. (c) Czego z tego nie łapie dziś żadna scena.
## GOAL
Obiekty przy mgle oraz jednostki po ruchu stosu, zaokrętowaniu i wejściu do miasta wyglądają w porcie tak jak w webie, i pilnują tego stałe sceny.
## KRYTERIA KOŃCA
1. Nowe sceny (najwyżej 4) w medium i high, rc 0, progi bez zmian: obiekty przy mgle według tabeli (a) oraz trzy stany po ruchu z (b), z danych, które w grze daje silnik (ruch przez tę samą drogę co unit_moved), nie z ręcznie ustawionego obrazu.
2. ROI na każdy obiekt i negatywy czerwieniejące w obu jakościach: brak przyciemnienia, obiekt widoczny mimo nieznanego heksu, brak obiektu, brak łódki, stos bez znaczka ×N, żeton za miastem zamiast przed (albo odwrotnie). Gdzie obraz nie łapie, wskaż test danych.
3. Każdy wiersz tabeli (a) ma ROI albo test danych.
4. Znalezione różnice portu naprawione w rendererze, z pomiarem przed i po; różnice poza allowlistą opisane z dokładnym miejscem.
5. Dotychczasowe 66 scen: klatki identyczne bajtowo z bazą.
## REGUŁA PRZECIW SAMOOSZUKIWANIU
Przyciemniony obiekt na przyciemnionym heksie ma mały kontrast: zielone ROI nic nie znaczy bez czerwonego negatywu. Nie poprawiaj wejścia testu tak, by obie strony miały ten sam błąd; stan ma pochodzić z reguł gry. Obejrzyj klatki obu stron.

## REGUŁA WEB ROZSTRZYGA (dyspozycja właściciela 2026-12-24, zasada 13 w CLAUDE.md na claude/rust-sivvrn)
Jeśli masz pytanie, najpierw sprawdź w kodzie gry webowej (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75, git show i git grep w gra/src), czy nie ma rozwiązania i konkretnego sposobu działania. Jeśli jest, przyjmij je tak jak w wersji webowej, bez pytania, i zapisz w raporcie z plik:linia. Pytanie (DECISION_REQUIRED) zgłoś dopiero, gdy widzisz konflikt, nierozwiązany problem albo coś w webie nie jest przedstawione, lub gdy sprawa jest spoza gry (allowlista, limit rund, uprawnienia, środowisko). Dotyczy to też uwag Final Control oznaczonych jako decyzja człowieka.

## REGUŁA KOD-EN (od wip 25752064e, blokuje CI: code-language.yml)
Komentarze i nazwy testów w kodzie po angielsku, bez polskich znaków. Dane gry w kodzie oznacz `i18n-allow: <powód>` albo wpisem w tools/i18n/kod-en-dopuszczenia.tsv (wpis tylko, gdy plik jest na allowliście). Sprawdź krokiem i18n-kod-en w node tools/bramki-przed-push.mjs. Raporty i commity zostają po polsku.
Piny weba (od wip 36fc9e5e6): używaj wyłącznie pinu z dispatchu. Nowy pin wymaga wiersza w .github/scripts/web-pins.tsv, a dla frontend-v2 także wpisu w tools/bramki-przed-push.map.json i FRONTEND_CI_PINS w jego teście; to pliki poza zwykłą allowlistą, więc zgłoś BLOCK.
CI (od wip 3a3faac48): każdy NOWY krok cargo test po fmt/Clippy w tym samym jobie ma ten sam warunek `if:` co pozostałe (strażnik tools/rust-testy-po-lint.mjs).
CI (od wip efeaf1f8a): po zmianie w rust-port/client uruchom node tools/bramki-przed-push.mjs --pelne; nowy crate z testami wymaga kroku cargo test w CI.
Sceny (od wip 8cc05aa95): każda scena z SCENES musi być w kroku high w rust-renderer.yml albo w tools/web_compare/high-exceptions.txt z powodem; nazwy scen tylko [a-z_-]. Sprawdź: node tools/check-web-compare-high.mjs (rc 0; plik jest dopiero na wip).
## ALLOWLISTA
rust-port/renderer/src/view/**, src/map_units/**, src/units/**, src/cities/**, src/models/wonders/renderer.rs, src/gpu/** (tylko znalezione różnice, z uzasadnieniem), rust-port/renderer/tests/** (sceny najlepiej w nowym module tests/gpu_web_compare/), rust-port/renderer/tools/web_compare/**, .github/workflows/rust-renderer.yml (lista high i opis), dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-SCENY-MGLA-RUCH-20261225/.
Równolegle D1-42 dodaje sceny bitwy do tych samych list (dopisuj WYŁĄCZNIE NA KOŃCU), a D1-26 zmienia w src/gpu typ list rysowania na SharedBatch: w src/gpu rób zmiany najmniejsze, jakie wystarczą.
## IZOLACJA
Jeden worktree tematu, gałąź claude-wip/d1-sceny-mgla-ruch, baza df08a153c383bab0d3462b27216648cfa38b5b94 (wip + D1-41 + D1-43+44+45, 66 scen). Przed pracą git log -1 i git status --short; rozbieżność = BLOCK (nieśledzone raporty NN-*.md w katalogu runs/<ID>/ i .target są oczekiwane, nie commituj ich). Mutacje cofaj przez kopię pliku, nie przez git checkout.
## BRAMKI
Z rust-port/renderer: cargo test bez cech i z gpu (--test-threads=1), cargo +1.100.1 clippy -D warnings (oba) i fmt --check (wersja z CI); run.sh all medium i all high z OSOBNYMI CARGO_TARGET_DIR, jeśli równolegle (klatka portu leży w $CARGO_TARGET_DIR/web_compare); po zmianie src także src-tauri --features gpu3d (clippy, test --lib) i rust-port/client cargo test; cargo +1.88 check; actionlint; node tools/check-web-compare-high.mjs; node tools/bramki-przed-push.mjs --plan i bramki szybkie; git diff --check.
## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; kolejna runda na tym samym ID i gałęzi, najwyżej 5 rund, potem LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9; progi bez zmian; bez gra/ (web tylko z pinu), engine, view-model i client; bez push, merge, PR, deployu i natywnego uruchamiania aplikacji. Zmiana progu lub decyzja produktowa = DECISION_REQUIRED.
## ŚRODOWISKO
Równolegle działają inne tematy na tych samych 4 rdzeniach: pliki robocze i WORK_DIR trzymaj we własnym podkatalogu /tmp/claude-0/s/218333677448/scratchpad/tmp-mglar, nie zmieniaj cudzych katalogów ani procesów. Ustaw CARGO_PROFILE_DEV_DEBUG=0 i CARGO_PROFILE_TEST_DEBUG=0; duże katalogi (target, node_modules, klatki) usuń po użyciu.

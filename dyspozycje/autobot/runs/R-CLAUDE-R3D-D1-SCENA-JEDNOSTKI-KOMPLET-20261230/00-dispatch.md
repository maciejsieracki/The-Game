# DISPATCH R-CLAUDE-R3D-D1-SCENA-JEDNOSTKI-KOMPLET-20261230 (dział D1 RENDERER, poz. 54 SCENA-JEDNOSTKI-KOMPLET)
## WYZWALACZ
units.json ma 75 wpisów, a sceny units, units_era, units_era_b i units_era_c pokazują 12 z nich (i kilka stałych). Zamianę albo brak modelu u pozostałych jednostek mógłby dziś wykryć tylko gracz.
## MODEL
Operator / Evaluator / Obrona / Final Control: OPUS, effort LOW (praca 3D). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/5.
## KONTEKST
Web (pin 07d2fbd72): gra/src/render/units.ts:1094 buildUnitModel (model po kategorii i NAZWIE, nie po epoce, 1101-1106), cultureFromName 1016-1036, wywołania na mapie 6139 i 6157; dane gra/data/units.json. Gałąź category === 'super' łapie super-jednostki wcześniej niż funkcje nazwane: czytaj cały komentarz przy 1101 i dalej.
Port: rust-port/renderer/src/units/mod.rs, src/models/unit_core, units_kamien, units_braz, units_zelazo, src/map_units. Sceny wzorcowe: units_era* (tests/gpu_web_compare.rs, UNITS_ERA i unit_scene_items; README rozdział „Unit era scenes").
## NAJPIERW
(a) Tabela wszystkich wpisów units.json: nazwa, kategoria, która funkcja weba buduje model (plik:linia), która funkcja portu, czy ma dziś scenę. (b) Które jednostki w webie dostają ten sam model (np. zapas kategorii), a które różnią się tylko barwą kultury. (c) Ile jednostek mieści się w kadrze tak, żeby ROI pojedynczego żetonu łapał zamianę modelu.
## GOAL
Każda jednostka z units.json ma na mapie portu ten sam model co w webie, i pilnują tego stałe sceny.
## KRYTERIA KOŃCA
1. Nowe sceny (najwyżej 5) w medium i high, rc 0, progi bez zmian; razem z dotychczasowymi scenami pokazują KAŻDY różny model z tabeli (a). Lista jednostek ma pochodzić z units.json tak, żeby dopisanie nowej jednostki bez sceny albo testu danych dawało czerwony test.
2. Test danych dla wszystkich wpisów units.json: geometria (liczba i położenie wierzchołków), macierze, kolory i materiały modelu portu równe modelowi weba z pinu, dla co najmniej dwóch kolorów właściciela. Bez ręcznie przepisanych liczb.
3. ROI na każdą jednostkę w scenach i negatywy czerwieniejące w obu jakościach: brak jednostki, zamiana na inny model tej samej kategorii, zamiana kultury, zły kolor właściciela. Gdzie obraz nie łapie, wskaż test danych i pokaż, że czerwienieje.
4. Znalezione różnice portu naprawione w rendererze, z pomiarem przed i po; różnice poza allowlistą opisane z dokładnym miejscem.
5. Dotychczasowe 66 scen: klatki identyczne bajtowo z bazą, w medium i high.
## REGUŁA PRZECIW SAMOOSZUKIWANIU
Żetony są małe: zielone ROI nic nie znaczy bez czerwonego negatywu zamiany na PODOBNY model. Nie uznawaj jednostki za sprawdzoną na podstawie samej nazwy funkcji. Web też może mieć martwą gałąź: liczy się model, który web faktycznie buduje. Obejrzyj klatki obu stron.

## REGUŁA WEB ROZSTRZYGA (dyspozycja właściciela 2026-12-24, zasada 13 w CLAUDE.md na claude/rust-sivvrn)
Jeśli masz pytanie, najpierw sprawdź w kodzie gry webowej (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75, git show i git grep w gra/src), czy nie ma rozwiązania i konkretnego sposobu działania. Jeśli jest, przyjmij je tak jak w wersji webowej, bez pytania, i zapisz w raporcie z plik:linia. Pytanie (DECISION_REQUIRED) zgłoś dopiero, gdy widzisz konflikt, nierozwiązany problem albo coś w webie nie jest przedstawione, lub gdy sprawa jest spoza gry (allowlista, limit rund, uprawnienia, środowisko). Dotyczy to też uwag Final Control oznaczonych jako decyzja człowieka.

## REGUŁA KOD-EN (od wip 25752064e, blokuje CI: code-language.yml)
Komentarze i nazwy testów w kodzie po angielsku, bez polskich znaków. Dane gry w kodzie oznacz `i18n-allow: <powód>` albo wpisem w tools/i18n/kod-en-dopuszczenia.tsv (wpis tylko, gdy plik jest na allowliście). Sprawdź krokiem i18n-kod-en w node tools/bramki-przed-push.mjs. Raporty i commity zostają po polsku.
Piny weba (od wip 36fc9e5e6): używaj wyłącznie pinu z dispatchu. Nowy pin wymaga wiersza w .github/scripts/web-pins.tsv, a dla frontend-v2 także wpisu w tools/bramki-przed-push.map.json i FRONTEND_CI_PINS w jego teście; to pliki poza zwykłą allowlistą, więc zgłoś BLOCK.
CI (od wip 3a3faac48): każdy NOWY krok cargo test po fmt/Clippy w tym samym jobie ma ten sam warunek `if:` co pozostałe (strażnik tools/rust-testy-po-lint.mjs).
CI (od wip efeaf1f8a): po zmianie w rust-port/client uruchom node tools/bramki-przed-push.mjs --pelne; nowy crate z testami wymaga kroku cargo test w CI.
Sceny (od wip 8cc05aa95): każda scena z SCENES musi być w kroku high w rust-renderer.yml albo w tools/web_compare/high-exceptions.txt z powodem; nazwy scen tylko [a-z_-]. Sprawdź: node tools/check-web-compare-high.mjs (rc 0; plik jest dopiero na wip).
## ALLOWLISTA
rust-port/renderer/src/units/**, src/map_units/**, src/models/unit_core/**, src/models/units_*/** (tylko znalezione różnice), rust-port/renderer/tests/** (sceny najlepiej w nowym module tests/gpu_web_compare/), rust-port/renderer/tools/web_compare/**, .github/workflows/rust-renderer.yml (lista high i opis), dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-SCENA-JEDNOSTKI-KOMPLET-20261230/.
Równolegle inne tematy dopisują sceny do tych samych list: dopisuj WYŁĄCZNIE NA KOŃCU. src/gpu nie ruszaj (D1-26 zmienia tam typ list).
## IZOLACJA
Jeden worktree tematu, gałąź claude-wip/d1-scena-jednostki-komplet, baza 8ba21a0e18c26bea82debd3bebf6605f584b7008 (wip + D1-41 + D1-43+44+45, 66 scen). Przed pracą git log -1 i git status --short; rozbieżność = BLOCK (nieśledzone raporty NN-*.md w katalogu runs/<ID>/ i .target są oczekiwane, nie commituj ich). Mutacje cofaj przez kopię pliku, nie przez git checkout.
## BRAMKI
Z rust-port/renderer: cargo test bez cech i z gpu (--test-threads=1), cargo +1.100.1 clippy -D warnings (oba) i fmt --check (wersja z CI); run.sh all medium i all high z OSOBNYMI CARGO_TARGET_DIR, jeśli równolegle (klatka portu leży w $CARGO_TARGET_DIR/web_compare); po zmianie src także src-tauri --features gpu3d (clippy, test --lib) i rust-port/client cargo test; cargo +1.88 check; actionlint; node tools/check-web-compare-high.mjs; node tools/bramki-przed-push.mjs --plan i bramki szybkie; git diff --check. Zmierz, ile minut nowe sceny dokładają do kroku CI.
## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; kolejna runda na tym samym ID i gałęzi, najwyżej 5 rund, potem LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9; progi bez zmian; bez gra/ (web tylko z pinu), engine, view-model i client; bez push, merge, PR, deployu i natywnego uruchamiania aplikacji. Zmiana progu lub decyzja produktowa = DECISION_REQUIRED.
## ŚRODOWISKO
Równolegle działają inne tematy na tych samych 4 rdzeniach: pliki robocze i WORK_DIR trzymaj we własnym podkatalogu /tmp/claude-0/s/218333677448/scratchpad/tmp-jkomp, nie zmieniaj cudzych katalogów ani procesów. Ustaw CARGO_PROFILE_DEV_DEBUG=0 i CARGO_PROFILE_TEST_DEBUG=0; duże katalogi (target, node_modules, klatki) usuń po użyciu.

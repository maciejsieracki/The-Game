# DISPATCH R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224
TEMAT: R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224 (pozycja 52 D6)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: GAME
ŚCIEŻKA: A (Workflow, zgoda właściciela w sesji D6)
MODEL + EFFORT: wszystkie role haiku/high

## WYZWALACZ
Most odrzuca komendę declare_war (bridge.rs, dwa miejsca: adapter i gałąź dispatch), więc gracz nie może zacząć wojny, a bez niej nie ma szturmu. Dział D2 czeka z oknem wypowiedzenia (D2-50).

## GOAL
Komenda declare_war gracza zmienia stan sesji tak jak playerDeclareWarOnOwner w webie (pin 07d2fbd72, gra/src/main.ts:13152-13186), z tymi samymi odmowami i tą samą kolejnością kroków.

## NAJPIERW (web, git show 07d2fbd72)
1. main.ts:13152-13186 (playerDeclareWarOnOwner), 11817 (isPeaceLockedBetween), 12176 (chargeWarDeclarationCredibility), 23688 (breakTreatiesOnWar), 23867 (applyAllianceObligationsOnWar), 10753 (recordWarDeclarationEvent).
2. gra/src/game/diplomacy-layers.ts:253 (computeDiplomaticContacts), 272 (diplomacyLayerForOwner), 399 (playerDiplomacyActionAllowed); main.ts:22523-22533 i 13479 (kiedy kontakty się aktualizują), zapis main.ts:37311 i jego odczyt.
3. Port: diplomacy_player_war.rs (declare_war_by_player, gotowy rdzeń kroków a-d), brake_war_effects.rs (apply_alliance_obligations_on_war), brake_inputs.rs (is_peace_locked_between, contacts_for), turn_war_pipeline.rs:231 (odczyt diplomaticallyDiscoveredOwners), playable.rs (record_war_card). Używaj gotowych funkcji, nie pisz drugich.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
K1. declare_war przez most na produkcyjnej ścieżce (PlayableGame::new + found_first_city(None)) ustawia relację obu stron na wojnę; test czerwony na bazie.
K2. Każdy krok webu, który ma miejsce w stanie portu, ma osobną asercję: kara wiarygodności i odwet, zerwanie rozejmu, zerwanie umów z karą, obowiązki sojuszników, flaga agresora i przyczyna, licznik bez wojny obu stron, karta wydarzenia. Kolejność kroków jak web, w tym obowiązki sojuszników przed zmianą relacji. Krok bez miejsca w stanie: jawna lista z linią webu.
K3. Odmowy jak web, bez żadnej zmiany stanu: blokada pokoju oraz brak kontaktu z państwem. Każda ma własny kod maszynowy w odpowiedzi mostu (nie tylko tekst), addytywnie, żeby D2 mogło pokazać właściwy komunikat.
K4. Kontakty: port wylicza je z pola widzenia gracza jak computeDiplomaticContacts, trwale (raz poznane zostaje), w tych samych chwilach co web, osobno dla każdego ludzkiego fotela, bez barbarzyńców i wyeliminowanych. Zapis i odczyt sejwu w kształcie webu; stary sejw bez pola działa jak w webie.
K5. Przypadki, których playerDeclareWarOnOwner sam nie blokuje (cel to gracz, barbarzyńcy, para już w wojnie, nieistniejący właściciel, declarer inny niż aktywny fotel): sprawdź, czy web może je wywołać. Jeśli nie, most odrzuca je jawnym błędem; opisz to w raporcie.
K6. Skutek w grze: po wypowiedzeniu wojny atak lub szturm, który przed nią silnik odrzucał z powodu braku wojny, jest dozwolony. Zapis i odczyt w trakcie tej wojny daje identyczne kolejne 5 tur.
K7. bridge_contract i typy frontu (bridgeTypes.ts, bridgeTypes.typetest.ts) zgodne z odpowiedzią mostu; tsc --noEmit i testy frontu zielone.
K8. Zmiany istniejących testów tylko wtedy, gdy przypinały odmowę declare_war albo brak kontaktów; lista z uzasadnieniem z webu. Zmianę wyników tury AI spowodowaną kontaktami zmierz i opisz.

## ALLOWLISTA
rust-port/engine/src/bridge.rs, rust-port/engine/src/domain/** (poza render_frame.rs, view DTO i mapgen), rust-port/engine/tests/** (nowy p6_wojna_gracza.rs, wynik generatora: tests/suites/** i jego blok w rust-port/engine/Cargo.toml, bridge_contract.rs i testy przypinające lukę), src-tauri/frontend-v2/src/controller/bridgeTypes.ts, bridgeTypes.typetest.ts i commands.ts (tylko typ odpowiedzi), dyspozycje/autobot/runs/R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224/**.
Zakaz: gra/, okno i kliknięcia we froncie (D2), render, mapgen, gpu3d, pliki danych.

## IZOLACJA
Worktree /tmp/claude-0/s/681008379446/scratchpad/d6-wgracza, gałąź claude-wip/d6-wojna-gracza, baza 30b9e64dffb2300c0adabc48d1b05678385ea092 (wip zawiera już D6-2 B4-A).

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test na ręcznie wstawionych kontaktach albo na new_with_founded_start_city (bez rywali) nie dowodzi, że gracz może wypowiedzieć wojnę w prawdziwej grze. K1 musi przejść na nowej grze, w której kontakt powstał z widzenia. Zasad, których web nie ma, nie dodawaj.

## CO JEST WADĄ
Blokuje: skutek inny niż w webie, cicho pominięty krok, odmowa zmieniająca stan, naruszenie allowlisty, czerwona bramka. Styl i numer linii przesunięty o kilka wierszy to uwagi.

## PROCEDURA NAPRAWCZA PRZY FAIL
Poprawka wskazanych punktów na tym samym ID i gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9; bez zmian gra/, bez merge do wip, PR, parity-v2, deployu.

## BRAMKI
Po dodaniu, usunięciu lub zmianie nazwy pliku w rust-port/engine/tests/*.rs uruchom w rust-port/engine `python3 tests/suites/generate.py` i zatwierdź wynik (inaczej test suite_guard jest czerwony). Plików tests/suites/* nie edytuj ręcznie.
Pełny cargo test engine (--no-fail-fast) RAZ po zmianie w każdym etapie, CARGO_BUILD_JOBS=2; clippy --all-targets -D warnings, fmt --check, cargo check dla rust-port/client i src-tauri --lib, tsc i testy frontu z K7, git diff --check. Toolchainy: 1.97.0 (domyślny) i 1.100.1 (z CI).

# RAPORT OPERATORA — R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223, runda 1/5

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223
GOAL: Gracz buduje i cofa ulepszenia terenu oraz prowadzi wieloturową wycinkę lasu komendami silnika; skutki w mapie, puli Pracy, turze i sejwie jak w webie (pin 07d2fbd72). GOAL NIE OSIĄGNIĘTY w rundzie 1: zrobione jest budowanie i cofanie w tej samej turze (K1 w części, K2); wycinka (K3), zapis wpisów i wycinki (K4), wejścia renderera (K6), dane do testu z webu (K7) i sprawdzenie AI (K8) są otwarte.

ZMIANY/COMMIT: commit na gałęzi claude-wip/d6-ulepszenia w worktree /tmp/claude-0/s/681008379446/scratchpad/d6-ulep (baza 6d6d7485743d16701cb88b53fea37b710ec0b33d). SHA: patrz pole `commit` w wyniku. Allowlista zachowana. Pliki w commicie:
- rust-port/engine/src/bridge.rs: `EngineCommand::BuildImprovement { key, q, r }` i `UndoImprovement { key, q, r }`, ramiona w obu adapterach (`CivEngineAdapter::execute` i druga ścieżka wykonania), błąd mapowany jak w innych komendach (`engine_rejected`).
- rust-port/engine/src/domain/playable.rs: pole `PlayableGame::pending_improvements` (`PendingImprovementsTurn`, poza `PlayableState`), wariant `PlayableError::ImprovementRejected`, metody `build_improvement` / `undo_improvement` (blok na końcu pliku przed `#[cfg(test)]`), zatwierdzenie wpisów w `advance_turn` tuż przed `enqueue_turn_phases` (web `commitTurn`, main.ts:38207), mapowanie `improvementKeyToUlepszenie` (main.ts:16261).
- rust-port/engine/src/domain/render_frame.rs: tylko `fn improvement_build_state` -> `pub(crate)` (zmiana widoczności; potrzebna do zbudowania stanu kwalifikacji z poziomu komend; wejścia K6 NIE zmienione, patrz niżej).
- rust-port/engine/tests/bridge_contract.rs: `COMMAND_KINDS` 24 -> 26 (`build_improvement`, `undo_improvement`), ramiona `command_index` (24, 25), próbki w `every_command`.
- rust-port/engine/tests/p6_ulepszenia_budowa_r1.rs (nowy): 4 testy, sterowane wyłącznie komendami silnika i `advance_turn`.
Nie zmieniono: gra/, mapgen, renderer, src-tauri, client, view-model, frontend-v2, DTO render_session, WORK-TAX / ADV / WOJNA (playable.rs tylko własne fragmenty).

TESTY:
- PRZED (baza 6d6d7485, `cargo test --no-fail-fast`, toolchain 1.97.0, CARGO_BUILD_JOBS=2): passed 4831, failed 0, ignored 2, 602 binarek z wynikiem.
  Uwaga o pierwszym przebiegu bazy: plik logu został zanieczyszczony przez drugi, równoległy start; wynik PRZED w tym raporcie pochodzi z czystego przebiegu w osobnym worktree bazy (usuniętym po pomiarze).
- PO (ta sama komenda, worktree tematu): passed 4835, failed 0, ignored 2, 603 binarki. Porównanie per binarka: identyczne wyniki we wszystkich 602 starych binarkach; jedyna różnica to nowa binarka `p6_ulepszenia_budowa_r1` (4/4).
- Nowe testy (`cargo test --test p6_ulepszenia_budowa_r1`): 4/4 OK:
  - `k1_rejections_leave_state_unchanged`: odmowa z powodem „Za malo Pracy” (stan bez zmian), odmowa „Wymaga technologii” w sesji bez badan (stan bez zmian), heks poza mapa (stan bez zmian), cofniecie bez wpisu tury (stan bez zmian).
  - `k2_build_places_layer_and_takes_work_cost`: warstwa trafia do `map.improvements` (`ulepszenia`), Praca pobrana o `koszt_praca` z metadanych.
  - `k2_same_turn_undo_restores_layers_and_work`: ponowny klik w tej samej turze cofa warstwy i zwraca Prace; ponowna budowa przywraca stan sprzed cofniecia.
  - `k2_undo_after_end_of_turn_is_rejected`: po `advance_turn` cofniecie jest odrzucane, stan bez zmian, warstwy zatwierdzone.
  W kazdej odmowie przy szukaniu pierwszego przyjetego ulepszenia test porownuje migawke (warstwy, pula, liczba lasow) przed i po.
- Bramki: `cargo fmt --check` OK; `cargo clippy --all-targets -- -D warnings` OK (EXIT=0); `git diff --check` OK; `cargo +1.100.1 test --test p6_ulepszenia_budowa_r1 --test bridge_contract`: 34/34 + 4/4 OK. Pełny zestaw na 1.100.1 NIE uruchomiony (tylko dwie binarki dotknięte zmianą; znany stan zastany edge_tax_for_work_amount_bitexact nie był sprawdzany w tej rundzie).
- Front (`node --test`) NIE uruchomiony: frontend-v2 nie dotknięty.
- Pomiar pokrycia: nie wykonywany (nie dotyczy tej rundy).

BLOKADY (jawna lista, co nie jest zrobione i dlaczego):
1. K3 wycinka NIE zrobiona. Komenda budowy odrzuca `action == "wycinka"` jawnym komunikatem („wycinka lasu jest w kolejnym etapie (K3)”). Brak: `hexClearingStates` w stanie sesji, start z kosztem, tick drewna +20/turę przez 3 tury w `advance_turn`, finalizacja (las znika razem z ulepszeniami zależnymi od lasu), cofniecie wycinki, wcześniejszy koniec przez założenie miasta i usunięcie lasu pod miastem (web main.ts:16172-16173, 16199-16200), 42925 (AI nie używa stanu wycinki).
2. K4 zapis NIE zrobiony. `pending_improvements` żyje w `PlayableGame`, poza `PlayableState` i poza zapisem. Zapis w środku tury gubi wpisy cofania (po wczytaniu cofniecie jest odrzucane; web zapisuje `pendingImprovementsTurn`, main.ts:37447-37448 / odczyt 47314-47318). Brak też stanu wycinki (K3). Test „sejw bez pól wczytuje się jako pusty” nie napisany.
3. K6 NIE zrobione. `render_frame.rs` nadal podaje `clearing_hex_keys = Some(empty)` i `pending_undo_keys = Some(empty)` (linie ~1534-1535), bo stan renderera nie ma wpisów tury. Do zrobienia: przekazanie wpisów z `PlayableGame` do `improvement_build_state` bez nowego pola w DTO `render_session` (D3).
4. K1 częściowo. Brak osobnej bramki `assertPlayerTerritoryForBuild` (main.ts:16607) poza `qualifies()` i brak jej odrębnego komunikatu; bramki fort/posterunek (rejestracja węzła `registerFortNodeIfNeeded`, `refreshFog`) i stadnina (koszt 50 koni i sąsiedztwo, main.ts:16735-16790) są jawnie odrzucane („w kolejnym etapie”), nie implementowane. Powód odmowy dla „nie kwalifikuje się” jest generyczny, nie teksty webu.
5. K1/UI: web pokazuje modal potwierdzenia, gdy budowa usuwa warstwy albo las (`needsConfirm`, main.ts:16700-16708). Silnik nie ma pola potwierdzenia i stosuje budowę od razu. Front musi potwierdzić przed wysłaniem komendy; decyzja o polu `confirmed` do rozstrzygnięcia w kolejnej rundzie.
6. K5 częściowo. Kontrakt mostu dla dwóch nowych komend (EngineCommand, kinds, próbki) jest. Typy komend w `src-tauri/frontend-v2` NIE dodane (test frontu nie jest wymagany w tej rundzie; zakres K5 wymaga ich dla testów, które je wołają).
7. K7 NIE zrobione. Brak generatora wektorów `.mjs` z pinu 07d2fbd72; test jest behawioralny (komendy + advance_turn), a komentarze w kodzie wskazują linie webu. Tabela asercji z numerami linii dla logiki z `main.ts` jeszcze nie.
8. K8 NIE sprawdzone. Budowa ulepszeń przez AI nie była analizowana; nie dodano nic w tej rundzie.
9. Odchylenia od webu świadome, do potwierdzenia przez Evaluatora:
   - Cofniecie budowy NIE przywraca lasu i NIE przywraca warstw zastąpionych budową (web: `undoPendingBuildRequest` filtruje tylko klucz). Zachowane jak w webie.
   - Las jest w Rust jako wariant terenu `PlayableTerrain::Forest`; budowa z usunięciem lasu ustawia `Plains` (web: `nakladka = Brak`).
   - Zgodność cywilizacji używa `civ_arch` z `improvement_build_state` (domyślnie „rzymianie”), web używa `player.civType || ''`. Dla ulepszeń nie-hodowlanych bez znaczenia.

RUNDY: 1/5. Po limicie: nie dotyczy.

NASTĘPNY KROK: Runda 2 na tym samym ID i gałęzi claude-wip/d6-ulepszenia. Zakres: (a) K3 wycinka w `PlayableGame` z tickiem w `advance_turn` i testem przebiegu przez `advance_turn` (3 tury, las znika, cofniecie, koniec przez miasto); (b) K4 zapis obu stanów w `save_load` z testem round-trip w środku wycinki i sejwem bez pól; (c) K6 wejścia `clearing_hex_keys` i `pending_undo_keys` w `render_frame.rs` (bez nowego pola DTO); (d) decyzja o polu potwierdzenia (blokada 5) i bramka `assertPlayerTerritoryForBuild`; (e) K7 generator .mjs dla reguł w osobnych modułach pinu; (f) pełny cargo test z porównaniem z bazą i bramki 1.100.1 dla pełnego zestawu.

DEPLOY/PUSH: NIE WYKONANO (brak merge, PR, push; gałąź lokalna tematu; worktree tematu nie usunięty; katalog CARGO_TARGET_DIR usunięty po bramkach).

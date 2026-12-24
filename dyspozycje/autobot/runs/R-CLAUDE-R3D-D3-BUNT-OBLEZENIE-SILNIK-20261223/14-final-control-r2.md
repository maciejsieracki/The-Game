STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-BUNT-OBLEZENIE-SILNIK-20261223
GOAL: Test renderowania dostaje bunt i oblężenie wywołane przez silnik jego własnymi komendami, a nie wstrzyknięte w DTO.

Wynik: oblężenie spełnia GOAL w całości. Bunt go nie spełnia: żywa sesja buntu nie liczy, co dispatch dopuszcza jako PASS-WITH-NOTES. Raporty mówią o tym jawnie. Wady wymagającej Obrony nie znaleziono.

ZMIANY/COMMIT: oceniono 7bf9c7014c1bac00c18450d15bfabd4e94db187c w świeżym worktree. Final Control nic nie zmienił i nie commitował.
- merge-base z origin/rust-port-wip/civ3-claude-20261220: d2d838efc (baza z dispatchu).
- Zakres względem dispatchu c7317c037: jeden nowy plik rust-port/client/tests/bunt_oblezenie_silnik.rs (671 linii), zgodny z allowlistą.
- Próbne scalenie (merge-tree) z bieżącym wip: bez konfliktów. Wip zmienił od bazy engine/src/domain/work_tax.rs i renderer/src/gpu/{draw,effects}.rs; testów na stanie po scaleniu nie uruchamiano.

## Kryteria końca
1. FAŁSZ dla żywej sesji. compute_order_lane w engine/src woła tylko turn_economy_inputs_native.rs:352 (order_mult_map), a tę funkcję tylko test p6_order_lane.rs:1127; render_frame.rs podaje CityViewCityFacts::default() poza besieged. Dowiedziona reszta drogi (pętla -> city_views -> CityInputs -> duszek; ostrzeżenie, bunt, spokój, pozostałe miasta bez duszka). Pętlę woła i jej wynik przepisuje test, co plik mówi wprost.
2. PRAWDA. Oblężenie zaczyna i kończy AdvanceTurn (kapitulacja albo rozbicie oblegających); obozy porównane z heksami jednostek w DTO i w scenie co turę.
3. PRAWDA dla oblężenia i warunków początkowych: w pliku nie ma zapisu oblegane, siege_city, oblega_city_by_unit ani pól DTO. Dla buntu zastrzeżenie z pkt 1.
4. PRAWDA, tabela niżej.
U1 z rundy 1: NAPRAWIONE, relacje powstają ze state.war.diplomacy.relations, a klucz "a_b" zgadza się z is_owner_at_war_in_relations.

TESTY (własny pomiar):
- client całość: 104 zielone, 0 czerwonych; w tym 4/4 testy tematu.
- engine (bridge_contract, p4_364_render_frame, p6_order_lane, p6_tura_ai_db3, view_city_pin_vectors): 134 zielone, 0 czerwonych, 1 pominięty.
- rustfmt --check, git diff --check: OK.
- clippy -D warnings: czerwony wyłącznie przez istniejące incompatible_msrv w bridge.rs:34 (D3-16); z wyłączeniem tej reguły czysty.
- Nie mierzono: stan PRZED, sonda z wojną z raportu Obrony, renderer osobno (nietknięty), obraz w natywnym oknie.

Mutacje silnika (cofane z kopii pliku; po nich git status czysty i testy zielone):
| Mutacja | Czerwone |
|---|---|
| siege_views puste | oba oblężenia |
| obóz na heksie miasta | oba oblężenia |
| besieged=false | oba oblężenia |
| revolt=false | bunt z pętli |
| revolt bez bunt | bunt z pętli |
| revolt bez revoltWarning | bunt z pętli |
| żywa ramka podaje ostrzeżenie | luka |
| validate_active_sieges wyłączone | koniec po rozbiciu oblegających |

## Uwagi bez wymogu naprawy
- N1: komentarz PublicOrder::tick (:404-405) wymienia religię wśród pól, których sesja nie ma, a PlayableStores ma religion_by_city i researched_techs_by_owner; test podaje dla religii i technologii wartości puste. Stan początkowy testu też ich nie wypełnia. Przy podłączaniu buntu do sesji (K1) trzeba te wejścia wziąć ze stanu.
- N2: żadna asercja nie pilnuje relacji podawanych do pętli (zgłoszone przez Obronę).

BLOKADY: brak. Do decyzji orkiestratora:
- K1: sesja nie liczy buntu, więc duszek buntu nie pojawi się w grze.
- K2: most nie ma komend gracza oblegaj/odstąp (web onBesiege, onRetreat); w porcie oblężenie zaczyna tylko AI.
- K3: MSRV w bridge.rs:34 (D3-16).
- Stopka commitów: rozbieżność zgłoszona przez Obronę.
RUNDY: 2/5
NASTĘPNY KROK: integracja przez orkiestratora i ponowienie testów client po scaleniu.
DEPLOY/PUSH: NIE WYKONANO

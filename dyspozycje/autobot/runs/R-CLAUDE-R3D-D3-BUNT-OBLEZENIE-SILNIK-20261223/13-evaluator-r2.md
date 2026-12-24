STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-BUNT-OBLEZENIE-SILNIK-20261223
GOAL: Test renderowania dostaje bunt i oblężenie wywołane przez silnik jego własnymi komendami, a nie wstrzyknięte w DTO.
ZMIANY/COMMIT: oceniono 7bf9c7014c1bac00c18450d15bfabd4e94db187c. Diff względem dispatchu c7317c037: jeden nowy plik rust-port/client/tests/bunt_oblezenie_silnik.rs (671 linii), zgodny z allowlistą, przeczytany w całości. Evaluator nic nie zmienił ani nie commitował.

## Ustalenie z rundy 1
U1 NAPRAWIONE. PublicOrder::tick buduje relations ze state.war.diplomacy.relations. Format klucza "a_b" i flaga wojny zgadzają się z is_owner_at_war_in_relations (order_effects_lane.rs:263). Komentarz :404 jest teraz prawdziwy.
Sonda własna: po dopisaniu wojny gracza z AI 2 raport miasta 20 w T30 ma szczescie -4.6 i por_pct 0.0, zgodnie z raportem Obrony. Wartości bez wojny (0.4 i 0.5) nie mierzyłem, są z raportu Obrony.
Uwaga bez wymogu naprawy: żadna asercja nie pilnuje relacji; z dopisaną wojną testy są nadal zielone. To wejście testu, nie producent DTO.

## Kryteria końca
1. FAŁSZ dla żywej sesji. Luka potwierdzona w kodzie: compute_order_lane w engine/src woła tylko turn_economy_inputs_native.rs:352, a order_mult_map tylko test p6_order_lane.rs:1127; render_frame.rs:973-985 daje fakty domyślne poza besieged. Dispatch dopuszcza wtedy PASS-WITH-NOTES. Dowiedziona jest reszta drogi (pętla -> city_views -> CityInputs -> duszek), ale pętlę woła i jej wynik przepisuje test; plik mówi to wprost.
2. PRAWDA. Oblężenie zaczyna i kończy AdvanceTurn (kapitulacja oraz rozbicie oblegających), obozy porównane z heksami jednostek w każdej turze.
3. PRAWDA dla oblężenia i warunków początkowych; dla buntu z zastrzeżeniem z pkt 1.
4. PRAWDA, tabela niżej.

TESTY (świeży worktree, własny target):
- client całość: 104 zielone, 0 czerwonych, 0 pominiętych; w tym 4/4 testy tematu.
- engine (bridge_contract, p4_364_render_frame, p6_order_lane, p6_tura_ai_db3, view_city_pin_vectors): 134 zielone, 0 czerwonych, 1 pominięty.
- rustfmt --check: OK. git diff --check: OK.
- clippy -D warnings: czerwony wyłącznie przez istniejące incompatible_msrv w bridge.rs:34 (D3-16, poza allowlistą); z wyłączeniem tej reguły czysty.
- Nie mierzono: stan PRZED; renderer osobno (nietknięty); obraz w natywnym oknie.

Mutacje silnika (cofane z kopii pliku, porównane po cofnięciu; na końcu przebieg czysty zielony):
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

BLOKADY: brak. Do decyzji orkiestratora: K1 (sesja nie liczy buntu, więc duszek buntu nie pojawi się w grze), K2 (most nie ma komend gracza oblegaj/odstąp), K3 (MSRV, D3-16) oraz rozbieżność stopki commitów zgłoszona przez Obronę.
RUNDY: 2/5
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO

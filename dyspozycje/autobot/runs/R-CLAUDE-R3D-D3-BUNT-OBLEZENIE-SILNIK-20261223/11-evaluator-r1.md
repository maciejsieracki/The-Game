STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-BUNT-OBLEZENIE-SILNIK-20261223
GOAL: Test renderowania dostaje bunt i oblężenie wywołane przez silnik jego własnymi komendami, a nie wstrzyknięte w DTO.
ZMIANY/COMMIT: oceniono 8a67a52dc75f639b67c4dadb332223727016a7a7. Diff względem dispatchu c7317c037: jeden nowy plik rust-port/client/tests/bunt_oblezenie_silnik.rs (659 linii), zgodny z allowlistą. Evaluator nic nie zmienił ani nie commitował.

## Ustalenie do naprawy
U1. rust-port/client/tests/bunt_oblezenie_silnik.rs:404 mówi, że pętla porządku liczy na "wojnach stanu sesji", a :483 podaje `relations: &[]`. Komentarz :405 mówi, że puste zostają tylko pola, których sesja nie ma, a sesja ma state.war.diplomacy. Zdanie jest nieprawdziwe w teście, który jest dowodem.
Poprawka: zbudować relations ze state.war.diplomacy (klucz "a_b", status wojna) albo usunąć "wojnach" i napisać, że relacje są celowo puste.
Wpływ na wynik testu dziś: brak. Sonda pokazała puste relacje w T30 i status Neutral we wszystkich parach w T31-T48.

## Kryteria końca
1. FAŁSZ dla żywej sesji, luka potwierdzona w kodzie: compute_order_lane w engine/src woła tylko turn_economy_inputs_native.rs:352, a order_mult_map jest wołane tylko z testu p6_order_lane.rs:1127. advance_turn (playable.rs:2309) nie dotyka porządku. render_frame.rs:973-985 podaje fakty domyślne poza besieged. Dispatch dopuszcza w tym przypadku PASS-WITH-NOTES.
   Dowiedziona reszta drogi: pętla -> city_views -> CityInputs -> duszek. Pętlę woła i jej wynik przepisuje test, co jest jawnie napisane w pliku i raporcie.
   Zakres dowodu: ostrzeżenie w T30, bunt właściwy tylko w jednej turze (T35) z 12, spokój w T43-T48.
2. PRAWDA. Oblężenie zaczyna i kończy AdvanceTurn; test nie zapisuje oblegane, siege_city ani DTO. Obozy zgadzają się z heksami jednostek w każdej turze. Oba zakończenia sprawdzone.
3. PRAWDA dla oblężenia i warunków początkowych.
4. PRAWDA, mutacje poniżej.

TESTY (własny świeży worktree, własny target):
- client całość: 104 zielone, 0 czerwonych. Nowe testy dodatkowo 3 razy z rzędu: 4/4.
- engine (bridge_contract, p4_364_render_frame, p6_order_lane, p6_tura_ai_db3, view_city_pin_vectors): 134 zielone, 0 czerwonych, 1 pominięty.
- rustfmt --check: OK. git diff --check: OK.
- clippy -D warnings: czerwony tylko przez istniejące incompatible_msrv w bridge.rs:34 (D3-16); z wyłączeniem tej reguły czysty.
- Stanu PRZED nie mierzono ponownie. Renderer osobno nieuruchamiany, bo nietknięty.

Mutacje (cofane z kopii pliku):
| Mutacja | Czerwone |
|---|---|
| siege_views puste | oba oblężenia |
| obóz na heksie miasta zamiast jednostki | oba oblężenia |
| besieged=false | oba oblężenia |
| revolt=false | bunt z pętli |
| revolt bez bunt | bunt z pętli |
| revolt bez revoltWarning | bunt z pętli |
| żywa ramka podaje ostrzeżenie | luka |
| validate_active_sieges wyłączone | koniec po rozbiciu oblegających |

Numery linii weba sprawdzone na pinie 07d2fbd72: zgodne z raportem Operatora.

BLOKADY: brak. Kandydaci K1 (bunt w żywej sesji), K2 (brak komend gracza oblegaj/odstąp w moście), K3 (MSRV) potwierdzone; decyzja orkiestratora.

UWAGA DLA ORKIESTRATORA (temat BITWA-DTO): około 09:10 UTC zapisałem swój skrypt i dziennik pod wspólnymi nazwami scratchpad/mut.sh i scratchpad/mut.log, których równolegle używał temat BITWA-DTO. Dzienniki się przemieszały, a w odczytanym logu nie ma wyniku ich mutacji M2 ani dalszych. Ich przebieg mutacji trzeba powtórzyć albo potwierdzić z innego dziennika. W ich siege_battle_apply.rs nie znalazłem pozostałości mutacji M1, M3 i M4 (sprawdzone ok. 09:25). Własne pomiary powtórzyłem w całości w osobnym katalogu scratchpad/ev-bunt-r1; tabela wyżej jest z powtórki.

RUNDY: 1/5
NASTĘPNY KROK: Obrona poprawia U1, potem Final Control.
DEPLOY/PUSH: NIE WYKONANO

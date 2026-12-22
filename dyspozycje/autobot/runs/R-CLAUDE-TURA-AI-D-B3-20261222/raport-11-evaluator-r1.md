# R-CLAUDE-TURA-AI-D-B3-20261222 — Evaluator, runda 1

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-TURA-AI-D-B3-20261222
GOAL: (a) foundedBy i klasyfikacja odbitych miast jak web; (b) hasContactWith i at_war z właścicieli miast; (c) oblężenie i szturm AI; (d) dopuszczone do B4. 1:1 wg pinu 07d2fbd72.

ZMIANY/COMMIT: oceniany aa3e7b6969ad2b15b6eb0e97447f23c93defa168, baza d4a2c773c. 15 plików, +1883/-33, wszystkie w rust-port/engine/src i rust-port/engine/tests (allowlista). Evaluator nie zmieniał kodu w commicie i nie commitował.

## Ustalenia do naprawy

1. (c) Brak ponownej decyzji AI w trwającym oblężeniu. Luka nie jest nigdzie ujawniona.
   - Web: main.ts:38868-38873 (blok N3, co turę dla każdego obleganego miasta) podbija siegeTurnByCity, potem woła maybeAiAssaultAfterMachines (main.ts:18126-18152). Ta decyduje od nowa decideAISiegeStance(siegeTurn, machinesReady): siege_build = buildAiSiegeEngine co turę (limit floor(armia/10), siege-engine-build.ts), assault (T1 albo T2 po t2_max_wait_turns = 5) = executeSilentSiegeStorm.
   - Port: decide_ai_siege_stance wołane tylko w ai_auto_siege.rs (skan), zawsze z (0, 0). Skan pomija miasta już oblegane, więc po założeniu oblężenia AI nigdy nie szturmuje i nie dokupuje machin w kolejnych turach. Zostaje tylko kapitulacja z głodu.
   - Dotyczy to też ścieżki, która nie wymaga nieprzeportowanej bitwy: miasto bez obrońców z machiną w armii (silent_storm już to umie) oraz same zakupy machin.
   - Braku nie ma w nagłówku ai_auto_siege.rs (odstępstwa 1-4), w ai_turn_core.rs ani w lukach/B4 raportu Operatora.
   - Pomiar: sonda medium_siege_state + technologia/złoto/drewno, 10 tur advance_turn: do oblężenia dołącza jedna machina (locked 12 -> 13) i zostaje 13; miasto nigdy nie jest szturmowane.
   - Oczekiwane: licznik tur oblężenia w stanie (serde default, start 1 przy start_map_siege), w ticku oblężenia dla oblegającego AI ponowna decyzja jak web (siege_build -> machina z limitem na turę; assault -> silent_storm), testy. Część wymagająca bitwy może zostać jawnym odstępstwem (dopisać do nagłówka i B4).

2. (a) Zapis założyciela przy założeniu i zdobyciu nie ma testów.
   - Mutacja: usunięcie obu wywołań stamp_city_founder w city_capture_apply.rs (1567 i 1909) razem z record_city_founder w playable/first_city.rs:234 i ai_turn_exec.rs (exec_found_city): p6_tura_ai_db3 18/18 i p6_tura_ai_db2 9/9 nadal zielone. Przebieg testów filtrowany po nazwach capture/captur/founder/siege_capit też bez FAIL.
   - tests/p6_tura_ai_db3.rs ok. 569: asercja "founder survives the capture" nic nie sprawdza, bo siege_state ustawia założyciela przed zdobyciem.
   - Samo zachowanie działa (sonda: szturm i kapitulacja z głodu na mieście bez wpisu dają founded = 1).
   - Oczekiwane: testy zdobycia (szturm i kapitulacja) na mieście bez wpisu oraz założenia miasta (exec AI i pierwsze miasto).

## Uwagi (nieblokujące, do rozważenia przez Obronę)

3. ai_turn_core/overlays.rs human_contact_allows miesza przestrzenie id: przyjmuje fotel 0 (web), a id AI porównuje w przestrzeni portu (web+1, turn_war_inputs.rs:153-163). Prawdziwy webowy wiersz [[0,[1]]] dla AI o id 2 w porcie da "brak kontaktu". Test contact_rows_of_a_web_save_are_read nazywa to formatem webowym. Dziś bez skutku w sesji (brak producenta i importu zapisu web). Poprawić przesunięcie albo opis.
4. Reset tury w playable.rs ignoruje nieaktualne wpisy oblega_city_by_unit, ale ich nie usuwa (web healInconsistentUnits usuwa). Ścieżki z end_map_siege zamiast end_map_siege_state (validate_storm_siege) mogą je zostawić, a ponowne oblężenie tego samego miasta zamroziłoby taką jednostkę. Nie odtworzone testem.
5. Raporty B2 istnieją na origin/rust-port-wip/civ3-claude-20261220 (Operator pisał, że ich nie ma). Raporty etapów B3 zapisać w runs/<ID>/ przy integracji.

## TESTY (własny świeży worktree na aa3e7b696)

- cargo test --no-fail-fast (engine): 601 zestawów, 4803 passed, 1 failed, 2 ignored. Zgodne z Operatorem. Jedyny FAIL: bridge_contract::tauri_shell_wires_the_same_command_and_event_contract (6 wobec 2), stan zastany, diff nie dotyka tych plików.
- cargo clippy --all-targets -- -D warnings: exit 0. cargo fmt --check: exit 0. git diff --check: OK.
- Wektory db3 przegenerowane z git archive pinu: bajt w bajt identyczne.
- Sprawdzone lekturą: web nie wpuszcza AI na obce miasto z murem (ai-city-capture-executor.ts), bramka kandydata skanu i isSiegeStillValid zgodne z webem.
- NIE_ZMIERZONO: liczby "przed" Operatora, CI, aplikacja natywna, różnicowy test skanu względem main.ts.

BLOKADY: brak zewnętrznych.
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenia 1 i 2; 3-4 wedle uznania), potem ponowna ocena.
DEPLOY/PUSH: NIE WYKONANO

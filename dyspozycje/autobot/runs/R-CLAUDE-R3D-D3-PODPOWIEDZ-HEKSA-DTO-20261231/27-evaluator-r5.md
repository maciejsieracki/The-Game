STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231 (D3-66)
GOAL: Ocena rundy 5 (Evaluator) commita 8c5bc63bfc59dbb1659c0298577e05deb0420a2c na gałęzi claude-wip/d3-podpowiedz: zakres diffu względem bazy 89691554c8 vs allowlista, kryteria K1-K4 z dispatchu rundy 2 i dopisków, zgodność z webem @ 07d2fbd72.
ZMIANY/COMMIT: brak zmian w kodzie (Evaluator nie poprawia i nie commituje). Zapis tylko tego raportu w worktree wt-podp (untracked). Świeży worktree detached na 8c5bc63bfc został usunięty po pomiarach, razem z katalogiem build. Zakres diffu 89691554c8..8c5bc63bfc: 33 pliki, +1634/-37.
- Zmiana rundy 5 względem 3a1ec116e3 (r4): 2 pliki, tools/i18n/kod-en-dopuszczenia.tsv (+1 wpis) i rust-port/engine/tests/hex_tooltip_view.rs (zmiana nazwy testu, +1 linia komentarza). Kod hex_tooltip_view.rs i bridge.rs bez zmian w tej rundzie.
- Poza allowlistą: tools/i18n/kod-en-dopuszczenia.tsv (patrz ustalenie 2). Pozostałe pliki mieszczą się w allowliście: rust-port/engine/src/bridge.rs, src/domain/hex_tooltip_view.rs, src/domain/mod.rs, tests/bridge_contract.rs, tests/hex_tooltip_view.rs, tests/suites/*.rs i README (generate.py), src-tauri/frontend-v2/src/controller/ (bridgeTypes*.ts, commands.ts, hexTooltip*.ts/.test.mjs), dyspozycje/.../R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231/. Brak zmian w gra/, WERSJE.md, playbook.json, render_payload.rs, render_frame.rs.

TESTY (świeży worktree na 8c5bc63bfc, CARGO_TARGET_DIR poza worktree, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0):
- `cargo +1.100.1 test --test suite_g01 hex_tooltip`: 8 passed, 0 failed (rc 0).
- `cargo +1.100.1 test --test bridge_contract`: 70 passed, 0 failed (rc 0), w tym get_hex_tooltip_answers_the_real_hex_through_the_bridge, get_hex_tooltip_rejects_off_map_hexes_through_the_bridge, get_hex_tooltip_reports_forest_river_and_deposit_through_the_bridge, hex_tooltip_through_the_bridge_is_the_same_in_each_fog_state.
- Mutacja mgły (na kopii, `if features.is_none() { return Err(UnknownHex) }` po linii 194 hex_tooltip_view.rs): CZERWONE, 5 z 8 testów suite_g01 hex_tooltip FAILED (deposit_hex_yield..., forest_river_and_improvement..., dto_serializes..., hex_without_features_gets_full_data, plain_hex_is_answered...). Plik przywrócony `git checkout`, worktree czysty.
- Mutacja plonów (river_present=false): nie powtarzana w r5, kod rzeki nie zmienił się od r4 (wynik r4 w 25-final-control-r4.md: czerwone).
- `node tools/i18n/check-new-code-en.mjs --base 89691554c8`: rc 0, 0 trafień, 2 ostrzeżenia (hex_tooltip_view.rs:200 i :303, literał "brak", nie blokuje).
- Nie powtórzono w Evaluatorze (wynik z logów Operatora r5, nie zweryfikowane przeze mnie): `cargo test --lib` 270 passed, fmt --check rc 0, clippy --all-targets -D warnings rc 0, `cargo test` src-tauri 85 passed, `node tools/bramki-przed-push.mjs --base 89691554c8` rc 0 (tylko szybki zestaw, długie bramki NIE URUCHOMIONO), `git diff --check` rc 0.
- Nie uruchomione: bridge-contract-cjs, engine-testy (pełne), gpu3d, client, src-tauri-clippy, frontend-v2-testy-node (pełne). Frontend nie zmienił się od r4 (273/273 tam zmierzone), więc uznano to za nadal aktualne.

Weryfikacja względem weba @ 07d2fbd72 (wykonana przez Evaluatora):
- Reguła mgły: CZYSTO. `buildHexContextPanelMessage` (main.ts:6788-6820) czyta `map.hexes[keyOf]` bez filtra widoczności; wywołania main.ts:7016, :7035, dblclick :32727-32731 oraz `pickHexAt` (:2175) nie filtrują; hexContextTooltip.ts nie ma żadnej kontroli mgły (poza bramką lamy typu cywilizacji, :349). DTO nie filtruje, poprawnie.
- Złoża: web ignoruje `zloze` w `oreYieldFromImprovements` (terrain-improvements.ts:310-314) i `territoryResourceYieldForImprovement` (:306-318). Zgodne z komentarzem w DTO.
- Klucze i18n: wszystkie `hctp-*` z hex_tooltip_view.rs istnieją w locales/*/ui-cards.ftl (8 kluczy, po 2 pliki locale).
- Kolumna mapy i miasta: zgodne z GAPS (8 pozycji, zgodne w Rust, TS i testach).

KRYTERIA KOŃCA (dispatch rundy 2 i 00-dispatch):
- K1 tabela pól: NIEKOMPLETNA W TEJ RUNDZIE. Raport 26-operator-r5.md nie zawiera tabeli. Ostatnia pełna tabela to 18-operator-r3.md:42-60 i jest nieaktualna (patrz ustalenie 3).
- K2 zapytanie przez most: SPEŁNIONE (testy kontraktu zielone).
- K3 cztery przypadki mgły/mapy: SPEŁNIONE (widoczny / tylko odkryty / nieodkryty dają identyczną odpowiedź, poza mapą odrzucany). Obie mutacje czerwone (plony: r4, mgła: r5).
- K4: cargo testy tematu i lib zielone wg Operatora (lib zweryfikowany tylko częściowo, testy tematu i kontrakt zweryfikowane przeze mnie), fmt/clippy wg Operatora, bramka przed push rc 0 (szybki zestaw), git diff --check rc 0. Długie bramki nie uruchomione (zrobi CI).

BLOKADY: brak technicznych blokad środowiska. Wada merytoryczna (ustalenie 1) i wada zakresu (ustalenie 2) wymagają poprawki przed Final Control.

RUNDY: 5/10 (ta ocena jest częścią rundy 5; kolejna runda to 6/10).

Ustalenia:

1. [important, defenseNeeded] rust-port/engine/src/domain/hex_tooltip_view.rs:316-329 (wiersze "las" i "rzeka" w `full_tile_yield`, delta z `modifier_delta`, :268-284, czytane z terrain-yields.json) rozjeżdżają się z wierszami, które web faktycznie pokazuje w podpowiedzi. Web `yieldParts` (gra/src/ui/hexContextTooltip.ts:278-288) bierze deltę wiersza z hard-kodowanych stałych `RIVER_BONUS` (hexContextTooltip.ts:110: zywnosc 3, praca 2, handel 2, glina 2) i `FOREST_BONUS` (:111: zywnosc -1, praca 3, handel -1, drewno 3). Web pokazuje z tych wierszy tylko Żywność, Pracę i Podatek (CITY_YIELD_ROWS, :104-108). JSON (gra/data/terrain-yields.json, modyfikatory "Rzeka" i "Las (nakładka)") ma podatek +3 dla rzeki i +2 dla lasu, a DTO bierze wartości z JSON. Skutek: wiersz "Podatek" dla rzeki pokazuje +3 zamiast +2 jak web, a dla lasu +2 zamiast -1 jak web. Suma całości (`total`) pochodzi z `hex_tile_yield` i jest zgodna z web `fullTileYield`, więc wiersze DTO sumują się do wartości, której web nie pokazuje w tym samym wierszu. Sam web jest tu wewnętrznie niespójny (wiersze z stałych, total z JSON). Test tests/hex_tooltip_view.rs:110-133 (river_hex_yield...) i test lasu (forest_river_and_improvement...) asertują wartości z JSON, więc utrwalają rozjazd. Oczekiwana poprawka: albo (a) odtworzyć dokładnie web: wiersze terenu/lasu/rzeki z lokalnych stałych z cytatem linii hexContextTooltip.ts:110-111 i asercje w testach zmienione na te wartości, albo (b) jeśli właściciel świadomie wybiera JSON, dopisać w module doc i w raporcie jawną rozbieżność z webem z uzasadnieniem i zaktualizować komentarze w testach. Wariant (a) jest zgodny z ustaleniem rundy 2 (web rozstrzyga). Nie zmieniać total.

2. [important, defenseNeeded] Zakres diffu: tools/i18n/kod-en-dopuszczenia.tsv (commit 8c5bc63bfc) jest poza allowlistą tematu. Allowlista obejmuje w tools/ wyłącznie "listy komend" (dispatch 26-operator-r5 i 20-dispatch-r2, sekcja Allowlista). Plik jest potrzebny, żeby bramka i18n-kod-en przeszła, więc nie jest to błąd techniczny, ale to odchylenie od allowlisty, które wymaga jawnej decyzji. Oczekiwana poprawka: albo (a) zastąpić wpis w tsv komentarzem-dopuszczeniem w samym pliku źródłowym (jeśli check-new-code-en.mjs go obsługuje, sprawdzić jego format), albo (b) wpisać zgodę na tools/i18n/kod-en-dopuszczenia.tsv do allowlisty tematu przez orkiestratora. Bez jednej z tych dwóch rzeczy zakres nie jest zgodny.

3. [nit, defenseNeeded] K1 w raporcie: 18-operator-r3.md:52-58 i 22-operator-r4.md:54 są nieaktualne. (a) wiersz "Złoże Lamy (lamaDeposit)" mówi "brak odpowiednika", a w engine jest `is_inca_civ` (rust-port/engine/src/domain/improvement_build.rs:773), więc luka jest prawdziwa, ale uzasadnienie jest błędne; (b) 22-operator-r4.md:54 wylicza 9 luk z `tileYieldRiverAndDeposit`, a w kodzie (po naprawie r4) jest 8 luk. Oczekiwana poprawka: w raporcie końcowym tematu (27 lub kolejny numer) dołączyć aktualną tabelę K1 (8 luk, rzeka i złoże liczone, lamaDeposit z poprawnym uzasadnieniem: is_inca_civ istnieje, ale DTO nie wystawia linii lamy dla żadnej cywilizacji).

4. [nit] Literały "brak" w rust-port/engine/src/domain/hex_tooltip_view.rs:200 i :303 to klucz danych ulepszenia (brak ulepszenia), nie tekst UI. Ostrzeżenie i18n jest nieblokujące. Oczekiwana poprawka: opcjonalnie oznaczyć jako dopuszczenie z powodem "klucz danych", razem z ustaleniem 2.

5. [nit, process] W worktree wt-podp pliki raportów 15, 17, 19, 21, 23, 25 i 26 (`*-evaluator-*`, `*-final-control-*`, `26-operator-r5.md`) są untracked, więc nie weszły do commita. Oczekiwana poprawka: dopisać je do commita razem z raportem tej rundy, jeśli audyt ma być kompletny. Nie dotyczy kodu.

NASTĘPNY KROK: Obrona rundy 5 (ten sam ID): (1) wybór wariantu a/b dla ustalenia 1 i odpowiednia zmiana hex_tooltip_view.rs i testów, (2) zamknięcie zakresu z ustaleniem 2, (3) aktualna tabela K1 w raporcie (ustalenie 3). Po tym ponowny pomiar: suite_g01 hex_tooltip, bridge_contract, mutacja mgły, node tools/bramki-przed-push.mjs --base 89691554c8 (kod 0). Potem Evaluator rundy 6 albo Final Control. Integracja i push wyłącznie przez orkiestratora po READY_FOR_DEPLOY.

DEPLOY/PUSH: NIE WYKONANO

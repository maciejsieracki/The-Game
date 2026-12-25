STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KONTAKTY-DYPLOMATYCZNE-20261224 (D3 SILNIK-DTO, pozycja 55)
GOAL: Lista dyplomacji (GetDiploList) pokazuje dokładnie państwa odkryte przez gracza wg stanu sesji, osobno dla każdego fotela człowieka (web getDiplomaticContacts, main.ts:22523, pin 07d2fbd72). W nowej grze po odkryciu sąsiada sąsiad jest na liście.

ZMIANY/COMMIT: 71d34f11bcab104b102bc5ed61eaaf4c526f1425 (gałąź claude-wip/d3-kontakty, na 0a2eb9cff; commit obrony r1, bez push, merge i PR). Zakres obrony r1 (3 pliki, git add konkretnych ścieżek):
- dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-LISTA-DYPLOMACJI-MONTAZ-20261224/gen-lista-dyplomacji.rs (generator fixture, +4/-1). Ścieżka leży w runs/ innego ID (D2). Dispatch wymienia „jego generator” w allowliście fixture, więc zmiana jest w zakresie; odnotowane jawnie.
- src-tauri/frontend-v2/src/diploList.fixture.mjs: ponownie wygenerowany z odpowiedzi poprawionego generatora. Różnica względem bazy b400d2e06: usunięta nazwa luki kontaktyDyplomatyczne, a linie 5–7 mają znacznik `// i18n-allow` (wrócił w miejscu wpisów TSV). Dane linii bez zmian.
- tools/i18n/kod-en-dopuszczenia.tsv: cofnięty do stanu bazy (`git diff b400d2e06` pusty). Wpisy spoza allowlisty tematu usunięte.
- Poza commitem obrony: 12-obrona-r1.md (ten plik) i 11-evaluator-r1.md pozostają niezacommitowane. Brak zmian w gra/, WERSJE.md, playbook.json, kodzie Rust silnika i mostu w tej rundzie.
- Diff całego tematu względem b400d2e06: 26 plików, 478+/125-. `git diff --check b400d2e06 HEAD`: czysto.

ODPOWIEDZI NA ZARZUTY EVALUATORA (11-evaluator-r1.md):

1. PRZYJMUJĘ — fixture nie był odpowiedzią silnika w obecnym kształcie. Generator (D2, linia 24-27 po zmianie) zapisywał `json!(ids)`, czyli płaską tablicę, którą odczyt traktuje jako numerację webową (player_war_session.rs:90-120, read_web_rows: płaska tablica = [[0, ids]]; turn_war_inputs.rs:165-167 rust_owner_id dodaje 1). Dowód przed poprawką (generator bez zmian, odczyt po zmianie, uruchomiony, wyjście /tmp/claude-0/s/895838939024/scratchpad/gen-kontakty/before.json): właściciele kroku 2 = [3,4,5,10,17,24], fixture = [2,3,4,9,16,23]; krok 3 = [3,4,5,10,17,24,25] wobec [2,3,4,9,16,23,24]. Poprawka: generator zapisuje kształt web `json!([[0, web]])`, gdzie web = id portu - 1 (gen-lista-dyplomacji.rs:24-28). Dowód po poprawce (after.json): właściciele [2,3,4,9,16,23] i [2,3,4,9,16,23,24]; porównanie pełnych obiektów diploList i cities z fixture: identyczne we wszystkich trzech krokach (11 luk, bez kontaktyDyplomatyczne). Fixture odtworzony z after.json skryptem (format jak w bazie, tylko znaczniki i18n-allow); diff względem zapisanego pliku: identyczny poza komentarzami znaczników. Fixture nie był edytowany ręcznie. Konsekwencja: zawartość fixture w bazie była poprawna dla odczytu sprzed zmiany kształtu; wadliwy był generator.

2. PRZYJMUJĘ — wpisy w tools/i18n/kod-en-dopuszczenia.tsv spoza allowlisty usunięte (cofnięcie do stanu bazy, `git diff --stat b400d2e06 -- tools/i18n/kod-en-dopuszczenia.tsv` pusty). Zamiast nich znacznik `// i18n-allow: game data names of an engine answer (civilizations, cities)` w liniach 5–7 fixture (dozwolony przez dispatch i nagłówek TSV, pkt 1). Dowód: `node tools/i18n/check-new-code-en.mjs --base b400d2e06 --head HEAD --mode error` → exit 0, „new-code-en: 0 hit(s) … allowed 2 … mode=error”. Ostrzeżenia nieblokujące (4): rust-port/view-model/tests/diplo_list_dto.rs:4,47,48 (identyfikatory GAP_* z polskimi rdzeniami „MIAST”, „KOLEJN”) oraz diploList.fixture.mjs:5 („Gracz” w nazwie klucza). Nie wpływają na wynik; zmiana nazw stałych GAP_* wykracza poza ten temat, zostawiono jako nota.

3. PRZYJMUJĘ — tabela „miejsca weba → port” uzupełniona (wiersze poniżej). Wszystkie linie sprawdzone na pinie 07d2fbd72 przez `git show` (kopia w /tmp/claude-0/s/895838939024/scratchpad/main-pin.ts). Stan portu sprawdzony grepem engine/src (merge_discovered, merge_established, forget_discovered_owner, migrate_contacts_on_load, refresh_discovered): zapisy kontaktu poza odświeżeniem widzenia i eliminacją występują tylko w testach i w mostcie (bridge.rs:3566, 3606) oraz w teście overlays.rs:461-489.

   | Miejsce weba (pin 07d2fbd72) | Co dopisuje | Port |
   |---|---|---|
   | main.ts:27698 (wojna żelazna, `attacker`) | odkryte: attackerId | NIE. Brak zapisu w porcie. Kandydat D6 (wojna żelazna). |
   | main.ts:27829-27830 (wojna brązu) | odkryte: attackerId i targetId (obie strony) | NIE. Kandydat D6. |
   | main.ts:41964-41965 (wojna epoki z graczem, flaga `isWarEpochPlayerFirstEnabled`) | odkryte: strona AI | NIE. Kandydat D6. |
   | main.ts:42039-42040 (forced epoch war) | odkryte: ownerId; formalny: targetId→ownerId | NIE. Kandydat D6. |
   | main.ts:45871-45872 (preset `buildPlaytestMapaSwiata`, main.ts:45844) | formalny i odkryty: preset.aiOwnerId | NIE. Ścieżka playtest (nie zwykła nowa gra). Kandydat D6 albo start. |
   | main.ts:46845-46867 (wczytanie) | odkryte z klucza (płaski i webowy kształt), brak klucza → formalne, potem auto-kontakt | CZĘŚCIOWO. Port: migrate_contacts_on_load (player_war_session.rs:250-262, wołane z playable.rs:3579) robi przepisanie formalne→odkryte tylko przy BRAKU klucza; auto-kontakt jest (player_war_session.rs:257-261 = main.ts:46864-46867). Różnice: web filtruje barbarzyńców i wyeliminowanych przy wczytaniu (main.ts:46849-46851), port nie. Barbarzyńców w stanie nie ma (GAP_BARBARZYNCY). Pusta tablica `[]` przy wczytaniu: web idzie w gałąź formalną (main.ts:46845 `.length`), port nie (odchylenie opisane w 10-operator-r1.md, obserwacja B). |

   Wiersze z 10-operator-r1.md pozostają bez zmian. Kandydaci D6 z linią: 27698, 27829-27830, 41964-41965, 42039-42040, 45871-45872 (preset playtest), filtr wczytania 46849-46851. Kod D6 nie był zmieniany.

4. PRZYJMUJĘ — odnotowanie: w bridge.rs poza „tylko przekazaniem błędu” zmieniono (a) komentarz „twelve gaps” → „eleven gaps” (bridge.rs, handle_answers_the_diplo_list_read_only), (b) city_panel_bridge_tests: test z `diplomaticallyDiscoveredOwners = [2]` (bridge.rs ok. 3557-3567) i test z `[2,3]` (ok. 3601-3615) przepisane na `merge_discovered` w kształcie webowym. Zmiany konieczne: płaski wpis po zmianie odczytu oznaczałby innego właściciela (ta sama przyczyna co pkt 1). Dowód: `git diff b400d2e06 -- rust-port/engine/src/bridge.rs`, hunki @@ -1272, -3555, -3578, -3596. Asercje oczekiwanych wartości nie zmienione.

ODCHYLENIA OD PINU, JAWNIE (obserwacja A z 11-evaluator-r1.md, nie zmieniana w tej rundzie):
- Odświeżenie odkryć (player_war_session.rs:300-325, refresh_discovered) aktualizuje KAŻDEGO ludzkiego fotela własnym widzeniem. Web updateDiplomaticDiscovery (main.ts:22528-22533) aktualizuje tylko ME(). Świadome odchylenie dla trybu wielu foteli; poza tym tematem (kod D6/odświeżenia).

TESTY (ta runda; dokładne wyniki):
- Generator przed poprawką (wykonany ze scratchpad/gen-kontakty, kod wyjścia 0): before.json, właściciele przesunięci o +1 (patrz pkt 1).
- Generator po poprawce (kod wyjścia 0): after.json; porównanie z fixture: `same diploList: True` i `same cities: True` dla wszystkich 3 kroków; gaps: 11 w obu.
- `node --test src-tauri/frontend-v2/src/controller/diploList.test.mjs src/controller/main.diploList.test.mjs`: 23/23 pass, 0 fail.
- `npm run typecheck` (tsc --noEmit) w src-tauri/frontend-v2: exit 0.
- `node tools/i18n/check-new-code-en.mjs --base b400d2e06 --head HEAD --mode error`: exit 0, 0 trafień, 2 dozwolone (znaczniki), 4 ostrzeżenia nieblokujące (patrz pkt 2).
- `git diff --check b400d2e06 HEAD`: czysto.
- Nie uruchamiano ponownie testów engine ani pełnej bramki `node tools/bramki-przed-push.mjs`: kod Rust silnika i mostu nie zmienił się w tej rundzie (zmiany: generator, fixture, TSV). Wyniki rundy 1 (Evaluator: lib 270/0, suite_guard 7, bridge_contract 66, g01 535, g02 508, g11 589, g12 458+1 ignored, view-model cargo test, clippy 1.100.1, fmt) pozostają aktualne dla tego kodu.
- Prywatny CARGO_TARGET_DIR (wt-kontakty/.target) usunięty po bramkach. Katalog /tmp/claude-0/s/895838939024/scratchpad/gen-kontakty (Cargo do generatora, poza repo) zostaje jako dowód.

BLOKADY:
- Brak blokad tematu w zakresie tej rundy.
- Zastane (nie z tego tematu, bez zmian): MSRV `cargo +1.88.0 check --all-targets`: E0716 w engine/tests/p6_forced_war_g2.rs:151 (suite_g05); takie samo na b400d2e06. Zgłoszone do D6/integracji.
- Zastane: bramka i18n-kod-en w pełnym zakresie wip (99 trafień na liniach D6 z łańcucha spoza tematu, decyzja integracji) — z zakresem od b400d2e06 i HEAD: 0 trafień.
- Konflikty generowanych plików grup testów przy merge z wip (tests/suites/README.md, g11.rs, g12.rs): bez zmian w tej rundzie; rozwiązanie po scaleniu: `python3 tests/suites/generate.py` i `--check`.
- Kandydaci D6 (poza allowlistą): wiersze z pkt 3.

ATRYBUCJA COMMITU (decyzja orkiestratora do potwierdzenia): trailery commitu obrony to `Co-Authored-By: Claude <model> <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKEN6zBQ2EBXZQCQ7Pf`, zgodnie z regułą atrybucji z kontekstu systemowego. Dispatch podawał trailer `Co-Authored-By: Claude <noreply@anthropic.com>`. Oba wymagania nie mogą być spełnione jednocześnie w jednym commicie. Commit poprawić ręcznie, jeśli orkiestrator wybierze wariant dispatchu.

RUNDY: 1/5 (obrona r1 na zarzutach Evaluatora r1; limit 5 nie przekroczony)
NASTĘPNY KROK: Evaluator r2 (weryfikacja commitu 71d34f11b: regeneracja fixture z generatora, i18n-kod-en, testy frontu), potem Final Control. Bez integracji, bez pusha, bez zmian w gra/.
DEPLOY/PUSH: NIE WYKONANO

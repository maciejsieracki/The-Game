STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KONTAKTY-DYPLOMATYCZNE-20261224
GOAL: Lista dyplomacji (GetDiploList) pokazuje dokładnie państwa odkryte przez gracza według stanu sesji, osobno dla każdego fotela człowieka, jak web getDiplomaticContacts (main.ts:22523, pin 07d2fbd72).
ZMIANY/COMMIT: Brak zmian i brak commita z mojej strony. Przedmiot kontroli: e53852abf659d5452933f9af9a964f423af95845 (gałąź claude-wip/d3-kontakty), baza 181a32b9d. Diff 33 pliki, 972 dodane, 127 usunięte. Wszystkie zmienione ścieżki mieszczą się w allowliście i w dopisku 2 (rust-port/engine/src/domain/diplo_list_view.rs, rust-port/engine/src/bridge.rs, rust-port/engine/tests/diplo_list_*.rs, rust-port/engine/tests/suites/g01-g12 i README, rust-port/view-model/src/diplo_list.rs, rust-port/view-model/tests/diplo_list_dto.rs, src-tauri/frontend-v2/src/controller/diploList.ts i diploList.test.mjs, src-tauri/frontend-v2/src/diploList.fixture.mjs, runs/ tego ID, generator fixture w runs/ D2). Nie zmieniono gra/, player_war_session.rs, render_frame.rs, render_payload.rs, main.ts, WERSJE.md, playbook.json ani locales. git diff --check: czysto.
TESTY:
- cargo test --test suite_g01 (pełny): 535 passed, 0 failed (zarzut 1 podaje 535, zgodne).
- cargo test --test suite_g01 diplo_list: 27 passed, w tym diplo_list_kontakty_nowa_gra (3 testy), diplo_list_view, diplo_list_web_vectors, city_panel_bridge_tests.
- cargo test --test suite_g11 p6_wojna (grupa testów p6_wojna_gracza): 70 passed.
- cargo test --lib: 270 passed. cargo test --test bridge_contract: 66 passed. cargo test --test suite_guard: 7 passed.
- python3 rust-port/engine/tests/suites/generate.py --check: rc 0 (grupy i Cargo.toml zgodne).
- cargo test (rust-port/view-model): rc 0, wszystkie suite zielone.
- rustfmt +1.100.1 --check (pliki engine i view-model z tematu): rc 0.
- cargo +1.88.0 check --locked (rust-port/engine, bez --all-targets): rc 0.
- node --test src/controller/diploList.test.mjs: 23 pass, 0 fail. npm run typecheck (tsc --noEmit): rc 0. npm run check: rc 0.
- tools/i18n/check-new-code-en.mjs --base b400d2e06 --head HEAD --mode error: 0 trafień blokujących (4 ostrzeżenia nieblokujące, nazwy GAP_KOLEJNOSC_PARTNEROW/GAP_FLAGA_MIASTA_STARTOWA i literał podsumowaniaGracza).
- git merge-tree --write-tree HEAD rust-port-wip/civ3-claude-20261220 (lokalna gałąź, bez fetch): rc 0, bez konfliktów.
- Odtworzenie fixture: opakuj-fixture-kontakty.py uruchomione na DIPLO_STEPS wyciągniętych z samego diploList.fixture.mjs daje plik bajt w bajt identyczny (cmp: IDENTICAL). Nie odtworzono wyjścia generatora gen-lista-dyplomacji.rs.
- Mutacje w diplo_list_view.rs (przywrócone przez git checkout, drzewo czyste): M1 read_established zamiast read_discovered: czerwone (m.in. oba nowe testy kontaktów, diplo_list_view, bridge); M2 stały fotel 1: czerwony each_human_seat_lists_only_its_own_discovered_contacts; M3 unwrap_or_default na zapisie: czerwony malformed_contacts_entry_is_a_named_error_not_an_empty_list.
- NIE URUCHOMIONO: pełny tools/bramki-przed-push.mjs, clippy --all-targets -D warnings (1.100.1), pełny node --test całego frontu, dom-harness, git fetch, mutacja "powrót do odczytu płaskiego".

KRYTERIA KOŃCA (K1), pomiar na e53852abf:
| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| 1. Test nowej gry publicznymi komendami: przed odkryciem bez sąsiada, po wejściu w zasięg z sąsiadem, po utracie widoczności dalej z nim, po zapisie i wczytaniu bez zmian | cargo test --test suite_g01 diplo_list_kontakty_nowa_gra::contact_appears_after_the_unit_sees_the_neighbour_and_survives_losing_sight: ok. Kod testu używa new_game, found_first_city, select_unit, move_unit, advance_turn, save_json, load_json; kontakty nie są wpisywane ręcznie (merge_discovered tylko w testach 2-4) | spełnione |
| 2. Dwa fotele człowieka, każdy widzi własne kontakty | cargo test ... each_human_seat_lists_only_its_own_discovered_contacts: ok (stan przygotowany w teście, dozwolone) | spełnione |
| 3. Wektory weba listy dyplomacji zielone w nowym kształcie, bez osłabienia asercji | cargo test ... diplo_list_web_vectors: ok (wszystkie 6 wektorów); diff tych plików zmienia tylko przygotowanie stanu i expect, asercje bez zmian | spełnione |
| 4. Zły kształt daje nazwany błąd; mutacje (stały fotel, odczyt płaski, read_established) czerwienią testy | malformed_contacts_entry...: ok; M1 (read_established) czerwona, M2 (stały fotel) czerwona, M3 (unwrap_or_default) czerwona. Mutacja odczytu płaskiego NIE wykonana | spełnione dla zmierzonych mutacji; część (odczyt płaski) niezmierzona, patrz sekcja niezmierzonych |
| 5. Państwo wyeliminowane i barbarzyńcy: jak web albo jawna luka | view-model/src/diplo_list.rs:53-65: KNOWN_DIPLO_LIST_GAPS zawiera GAP_BARBARZYNCY ("barbarzyncy") i GAP_ELIMINACJA ("eliminacjaWlascicieli"); contacts_of dokumentuje tę lukę | spełnione (jawna luka) |
| D1.1 Dopisek 1: 0 trafień KOD-EN na liniach commitów tematu | node tools/i18n/check-new-code-en.mjs --base b400d2e06 --head HEAD --mode error: 0 hit(s) | spełnione |
| D1.2 Dopisek 1: cargo +1.88.0 check --locked bez --all-targets | rc 0 | spełnione |
| D1.3 Dopisek 1: konflikty z wip tylko w tests/suites | git merge-tree --write-tree HEAD rust-port-wip/civ3-claude-20261220: rc 0, brak konfliktów (lokalna gałąź, bez fetch) | spełnione (lokalnie) |
| D2.1 Dopisek 2: zmiany poza literalną allowlistą tylko z dopisku 2 | git diff --name-only 181a32b9d..HEAD: wszystkie 33 ścieżki w allowliście lub w dopisku 2; gra/ i player_war_session.rs nietknięte | spełnione |
| D2.2 Dopisek 2: contactEstablished bez pola i bez luki w tym temacie | DTO nie niesie pola, KNOWN_DIPLO_LIST_GAPS bez kontaktów; zgodne z dopiskiem, z notą w zarzucie 4 | spełnione (decyzja z dopisku) |

Kryteria niezmierzone (z powodem):
- Mutacja "powrót do odczytu płaskiego" z K1.4: nie wykonano (czas rundy). Ryzyko małe: fixture testu jest w kształcie web, a odczyt płaski zwróciłby błąd lub pustą listę, co łapią testy malformed i each_human_seat. Do potwierdzenia w rundzie 3.
- Bramki z BRAMKI dispatchu (pełny tools/bramki-przed-push.mjs, clippy 1.100.1, pełny node --test frontu, dom-harness): nie są kryteriami końca w K1, nie uruchomiono w całości. Nie zgłaszam jako wad.
- Wiersz tabeli weba main.ts:8354 (zarzut 4): tabela leży w raportach runs/ tematu, których nie czytałem zgodnie z zasadą kontroli. Nie zweryfikowano, czy wiersz istnieje.

ODPOWIEDZI NA ZARZUTY (werdykt per numer):

1. ODDAL (zarzut zasadny, ale już usunięty; nic do naprawy). W test pliku diplo_list_kontakty_nowa_gra.rs nie ma `let _ =` przy move_unit. order_march (linie 81-86) używa expect. Asercje widoczności są w liniach 145, 163, 166-170, 194. Przejście jest w liniach 151-159 z limitem MAX_TURNS. Suite_g01 pełny: 535 passed.

2. ODDAL. Zmiany w bridge.rs (city_panel_bridge_tests) wynikają z nowego kształtu sejwu (zapis [[humanId,[ownerIds]]] zamiast płaskiej tablicy) i z usunięcia luki kontaktów (12 na 11). Dopisek 2 rozszerza allowlistę o te testy. Testy zielone (lib: 270 passed).

3. NAPRAW. Odpowiedź "PRZYJMUJĘ. Komunikaty po angielsku" jest nieprawdziwa. Polskie literały zostały:
- rust-port/engine/tests/diplo_list_view.rs: expect("lista") 12 razy (linie 64, 81, 95, 110, 122, 132, 148, 163, 178, 182, 196, 214);
- rust-port/engine/tests/diplo_list_web_vectors.rs:999: expect("lista");
- rust-port/engine/src/domain/diplo_list_view.rs:103 (kod produkcyjny): format!("diplomaticallyDiscoveredOwners: id {id} poza zakresem").
Bramka KOD-EN sprawdza tylko polskie znaki diakrytyczne, więc nie łapie tego, ale teza odpowiedzi nie zgadza się z kodem. Naprawa: angielskie komunikaty (np. "diplo list" i "id {id} out of range") i ponowny rustfmt.

4. ODDAL (z notą). Teza zarzutu jest trafna: DTO nie niesie contactEstablished i nie nazywa luki. Decyzja jest w dopisku 2. Weryfikacja na webie: buildPlayerDiploRelations (main.ts:8321) iteruje getDiplomaticContacts() (ME) niezależnie od pola contactEstablished z wpisu relacji (main.ts:8354). Pole jest używane w gra/src/game/diplomacy-layers.ts:371, diplomacy-treaties.ts:458 i ai.ts:7147-7206, czyli w audiencji, negocjacji i handlu, a nie w liście. Wiersz tabeli nie został zweryfikowany (patrz wyżej). Nota: komentarz diplo_list_view.rs:26 mówi, że pole, którego stan nie niesie, trafia do gaps. Dopisek 2 świadomie od tej konwencji odstępuje. Orkiestrator powinien to zapisać przy pozycji 41, aby kolejny temat nie uznał tego za przeoczenie.

5. NAPRAW. Odpowiedź "Polecenie, manifest i SHA-256 w katalogu tematu" nie zgadza się z commitem. W katalogu tematu jest tylko opakuj-fixture-kontakty.py. Nie ma manifestu ani pliku z SHA-256. Polecenie w nagłówku skryptu jest niepełne ("cargo run ... gen-lista-dyplomacji > steps.json"). Generator leży w katalogu D2 (runs/R-CLAUDE-R3D-D2-LISTA-DYPLOMACJI-MONTAZ-20261224/gen-lista-dyplomacji.rs), a nie w katalogu tematu. Potwierdzone: opakowanie odtwarza diploList.fixture.mjs bajt w bajt z kroków wyciągniętych z samego pliku. Pełnego łańcucha od generatora nie odtworzono. Naprawa: manifest w katalogu tematu z pełnym poleceniem (katalog, polecenie cargo, nazwa targetu), ścieżką generatora i SHA-256 pliku steps.json oraz diploList.fixture.mjs; regeneracja i porównanie bajtów.

6. ODDAL (poza tematem). Kod jest poza allowlistą i nie został zmieniony w tym temacie. Zachowanie potwierdzone: refresh_discovered (rust-port/engine/src/domain/player_war_session.rs:313, `for seat in seats`) odświeża każdy fotel człowieka. Web updateDiplomaticDiscovery (main.ts:22527-22533) zapisuje do diplomaticallyDiscoveredOwnersSet() z domyślnym argumentem ME() (main.ts:10058). Różnica jest przekazana D6 wg dopisku 2. Kryterium 2 w tym temacie jest spełnione w teście.

Per zarzut: 1 ODDAL, 2 ODDAL, 3 NAPRAW, 4 ODDAL (nota), 5 NAPRAW, 6 ODDAL. Żaden zarzut nie wymaga decyzji człowieka.

RUNDY: 2/5. Ostatni werdykt: runda 2 (FC). Decyzja wymagana: brak.
BLOKADY: Brak blokad technicznych. Nie uruchomiono pełnych bramek opisanych wyżej. Worktree kontroli usunięty, katalogi build usunięte.
NASTĘPNY KROK: Operator r3 naprawia zarzut 3 (angielskie komunikaty w expect i w diplo_list_view.rs:103) oraz zarzut 5 (manifest z pełnym poleceniem generatora i SHA-256 w katalogu tematu, regeneracja fixture). Potem Evaluator r3 i Final Control r3 z tym samym ID. Dopisek do pozycji 41: contactEstablished bez luki (nota z zarzutu 4).
DEPLOY/PUSH: NIE WYKONANO.

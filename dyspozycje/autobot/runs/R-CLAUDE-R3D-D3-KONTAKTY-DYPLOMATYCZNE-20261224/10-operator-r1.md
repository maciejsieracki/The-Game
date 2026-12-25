STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KONTAKTY-DYPLOMATYCZNE-20261224 (D3 SILNIK-DTO, pozycja 55)
GOAL: Lista dyplomacji (GetDiploList) pokazuje dokładnie państwa odkryte przez gracza wg stanu sesji, osobno dla każdego fotela człowieka (web getDiplomaticContacts, main.ts:22523, pin 07d2fbd72). W nowej grze po odkryciu sąsiada sąsiad jest na liście.

ZMIANY/COMMIT:
- Worktree: /tmp/claude-0/s/895838939024/scratchpad/wt-kontakty, gałąź claude-wip/d3-kontakty.
- Commity tematu (od bazy b400d2e06, dispatch): e0b27638d (silnik, most, view-model, testy, front), f16d9de05 (liczba luk w teście frontu), 5a4ef8024 (HEAD, zgodność z regułą KOD-EN: stałe GAP_* w teście, wpisy TSV dla danych fixture). Brak push, merge, PR; gra/ nietknięte; web tylko przez git show 07d2fbd72.
- Silnik: rust-port/engine/src/domain/diplo_list_view.rs — diplo_list_dto zwraca Result; kontakty fotela z read_discovered(&state.war.opaque, viewer) (numeracja webowa, per fotel), nie z płaskiej listy; formalny kontakt (read_established) nie wpływa na listę (web buildPlayerDiploRelations, main.ts:8321 używa getDiplomaticContacts = zbiór odkryty, main.ts:22523-22524).
- Most: rust-port/engine/src/bridge.rs — diplo_list_for_state mapuje błąd sejwu na BridgeError::internal("get_diplo_list: ..."); testy mostu: sejw per fotel przez merge_discovered, liczba luk 12→11.
- View-model: rust-port/view-model/src/diplo_list.rs — usunięta luka GAP_KONTAKTY z KNOWN_DIPLO_LIST_GAPS (teraz 11); testy diplo_list_dto.rs dostosowane (stałe GAP_*).
- Nowy test: rust-port/engine/tests/diplo_list_kontakty_nowa_gra.rs (zarejestrowany w tests/suites/g01.rs przez generator; README i g01–g12 zregenerowane).
- Testy zaktualizowane do kształtu sejwu weba: engine/tests/diplo_list_view.rs (set_contacts przez merge_discovered, fotel 2 jawnie), engine/tests/diplo_list_web_vectors.rs (wejścia partnerów przez merge_discovered; oczekiwania bez zmian).
- Front: src-tauri/frontend-v2/src/controller/diploList.ts (usunięty GAP_KONTAKTY z listy znanych luk), controller/diploList.test.mjs (11 luk, asercja o braku luki kontaktów), src/diploList.fixture.mjs (z 3 kroków usunięta nazwa luki z gaps; linie 5–7 dopuszczone w tools/i18n/kod-en-dopuszczenia.tsv).
- Nie zmieniano: UI (diploListHud.ts nie zawiera nazwy luki), locales (brak klucza luki), gra/, kod D6 (player_war_session.rs, playable.rs, p6_* poza wymienionymi), WERSJE.md, playbook.json.

TABELA: miejsca weba dopisujące kontakt → port (pin 07d2fbd72):
| Miejsce weba | Co dopisuje | Port |
| main.ts:22531 updateDiplomaticDiscovery (widzenie, bez wyeliminowanych) | odkryte | TAK: refresh_discovered (player_war_session.rs), wołane z move_unit (playable.rs:2351), advance_turn (playable.rs:2978), zdobyciem w szturmie (playable.rs:2452), założeniem stolicy (playable/first_city.rs:152), mostem (bridge.rs:2225/2245), inicjalizacją nowej gry i wczytania przez init_diplomatic_discovery (playable.rs:1970, 3648; definicja playable.rs:2995-2996, tracked=false), wypowiedzeniem wojny przed zmianą stanu (playable.rs:3031) |
| main.ts:22557-22559 establishDiplomaticContact; main.ts:22609 checkNewDiplomaticContacts | formalne | TAK: refresh_discovered tracked=true -> merge_established |
| main.ts:13300-13301, 13324-13325 (onDiplomacy z obcego miasta / jednostki, UI) | odkryte + formalne | NIE: brak komendy kontaktu w silniku; kandydat D6 (interakcja UI) |
| main.ts:23495-23497 applyAiAudienceRequest (AI prosi o audiencję, tylko gdy już odkryty) | formalne | NIE: port nie ma żądań audiencji AI; kandydat D6 |
| main.ts:27495-27499 i 27545-27552 (kontakt z atakującym, "realny kontakt na mapie") | odkryte atakującego | CZĘŚCIOWO: port odkrywa przez widzenie po ruchu/turze, bez jawnego dopisania atakującego po ataku; kandydat D6 |
| main.ts:24735, 24767 (prepareContact, formAllianceWithOwner — haki testowe Playwright) | odkryte w testach | NIE DOTYCZY (haki testowe) |
| main.ts:27617 (delete — kontrolowany reset haka testowego) | usuwa odkryte | NIE DOTYCZY (haki testowe) |
| main.ts:35396-35397 eliminateOwner (usuwa z obu zbiorów) | usuwa | TAK: forget_discovered_owner (eliminacja.rs) |
| main.ts:8321 buildPlayerDiploRelations (czytanie listy) | czyta odkryte | TAK: diplo_list_view.rs contacts_of -> read_discovered |
| main.ts:8354 buildPlayerDiploRelations, pole wpisu `contactEstablished: diplomaticContactEstablishedSet().has(otherId)` (web 07d2fbd72) | formalne (pole wpisu, nie członkostwo listy) | NIE: `DiploListEntryDto` (rust-port/view-model/src/diplo_list.rs:91-121) nie niesie pola i pole NIE jest w `KNOWN_DIPLO_LIST_GAPS`. Członkostwo listy od formalnego kontaktu nie zależy (kryterium „formalny nie zmienia listy” spełnione, web listę buduje z `getDiplomaticContacts`, main.ts:8321). Wartość dałaby `read_established` (player_war_session.rs:189). DO DECYZJI CZŁOWIEKA: (a) pole DTO `contact_established` z `read_established` + dekoder frontu + fixture, albo (b) nowa luka `kontaktFormalny` w `KNOWN_DIPLO_LIST_GAPS` (11 → 12 luk: stałe view-model i frontu, tablice luk w fixture, liczba w bridge.rs i diplo_list_dto). Runda 2 nie zmienia żadnej z tych warstw |
| main.ts:27698 (wojna żelazna, `diplomaticallyDiscoveredOwnersSet().add(attackerId)`) | odkryte attackerId | NIE: brak zapisu w porcie; kandydat D6 (wojna żelazna) |
| main.ts:27829-27830 (wojna brązu, obie strony) | odkryte attackerId i targetId | NIE: kandydat D6 (wojna brązu) |
| main.ts:41964-41965 (wojna epoki z graczem, `isWarEpochPlayerFirstEnabled`) | odkryte strona AI | NIE: kandydat D6 (wojna epoki z graczem) |
| main.ts:42039-42040 (wymuszona wojna epoki, forced epoch) | odkryte ownerId; formalne targetId→ownerId | NIE: kandydat D6 (wymuszona wojna epoki) |
| main.ts:45871-45872 (preset `buildPlaytestMapaSwiata`, main.ts:45844) | formalne i odkryte preset.aiOwnerId | NIE: kandydat D6 (ścieżka playtest, nie zwykła nowa gra) |
| main.ts:46845-46867 (wczytanie) | odkryte z klucza (kształt płaski i webowy); brak klucza: formalne przepisane; auto-kontakt | CZĘŚCIOWO: `migrate_contacts_on_load` (player_war_session.rs:250, wołane z playable.rs:3579) przepisuje formalne→odkryte tylko przy braku klucza i robi auto-kontakt (player_war_session.rs:257-261). Brak filtra barbarzyńców i wyeliminowanych (web main.ts:46849-46851) i brak gałęzi pustej tablicy (web main.ts:46845 `.length`). Kandydat D6 (filtr wczytania w player_war_session.rs, poza allowlistą); luka opisana w komentarzu contacts_of (diplo_list_view.rs) |

KRYTERIA KOŃCA:
1. TAK. Test nowej gry przez publiczne komendy (contact_appears_after_the_unit_sees_the_neighbour_and_survives_losing_sight): PlayableGame::new, found_first_city, select_unit, move_unit, advance_turn, save_json/load_json. Przed odkryciem sąsiad nie jest na liście; po wejściu w widzenie jest; po powrocie jednostki do stolicy i 3 turach dalej jest; po zapisie i wczytaniu lista identyczna. Kontakty nie są wpisywane do stanu (poza testami fotela 2 i formalnego kontaktu, które przygotowują stan jawnie).
2. TAK. each_human_seat_lists_only_its_own_discovered_contacts: dwa fotele, każdy widzi własne kontakty.
3. TAK. Wektory weba (diplo_list_web_vectors.rs) zielone; zmienione wejścia: sejw ustawiany przez merge_discovered zamiast płaskiej tablicy (partner_lists_match_the_web_on_every_vector), set_contacts w diplo_list_view.rs, dwa testy mostu w bridge.rs. Oczekiwane wartości asercji nie zmienione. Zmienione (korekta r2, zarzut 2 FC r1): wejścia (sejw przez merge_discovered); asercja `list.gaps.len()` w bridge.rs (ok. 3585) z 12 na 11 (zamierzone, kryterium 4); komentarz „twelve gaps” → „eleven gaps” (bridge.rs:3560). Zmiany dwóch testów city_panel_bridge_tests (bridge.rs ok. 3557-3615, wejście sejwu) i tego komentarza są POZA literalną allowlistą „tylko przekazanie błędu” dispatchu. Uzasadnienie: po zmianie odczytu płaski wpis w sejwie oznaczałby innego właściciela (ta sama przyczyna co w zarzucie 1 FC r1).
4. TAK. Zły kształt: malformed_contacts_entry_is_a_named_error_not_an_empty_list (Err nazywa klucz; most daje błąd internal). Mutacje (wykonane ręcznie, plik przywrócony z commita). Wyniki M2, M1 i M3 zmierzone ponownie w rundzie 2 (`cargo test --locked -p civ-engine --test suite_g01 -- diplo_list`, 27 testów w filtrze):
   - M1 stały fotel (read_discovered(…, 1)): 1 failed, 26 passed (each_human_seat_lists_only_its_own_discovered_contacts). Pomiar r1 zgodny; potwierdzony też przez Evaluatora r1.
   - M2 powrót do płaskiego odczytu (tablica liczb, `as_array().filter_map(as_i64)`): 15 failed, 12 passed. Korekta: r1 podał 12, pomiar 15 (r2 i FC r1 zgodnie).
   - M3 odczyt formalnego kontaktu (`super::player_war_session::read_established`): 15 failed, 12 passed. Korekta: r1 podał 14; w tym samym filtrze pomiar r2 daje 15 (lista w 14-operator-r2.md). Test scenariusza contact_appears_after_the_unit_sees_the_neighbour_and_survives_losing_sight przy M3 NIE czerwienieje: odkrycie przez widzenie (`refresh_discovered` z `tracked = true`, player_war_session.rs:319-321) dopisuje też formalny kontakt (`merge_established`), więc w tym scenariuszu oba zbiory są równe. Ten test nie rozróżnia M3 od poprawnego odczytu.
5. Zachowanie bez zmian: GAP_BARBARZYNCY i GAP_ELIMINACJA zostają w KNOWN_DIPLO_LIST_GAPS; wyeliminowany jest usuwany z odkrytych (forget_discovered_owner) i pomijany przy odświeżeniu (refresh_discovered).
   Jawna luka (zarzut 8 FC r1, korekta r2): ścieżka wczytania (migrate_contacts_on_load, player_war_session.rs:250; playable.rs:3579) NIE filtruje barbarzyńców ani wyeliminowanych i nie ma gałęzi pustej tablicy, jak web main.ts:46845-46851. Id z sejwu trafiają do listy, gdy `is_active` (zarejestrowany w planie startu albo z miastem/jednostką) i jest etykieta właściciela. Luka opisana w komentarzu contacts_of (diplo_list_view.rs). Komentarza migracji (player_war_session.rs, kod D6) nie zmieniano: poza allowlistą.

TESTY (dokładne wyniki):
- cargo test --lib (civ-engine): 270 passed, 0 failed.
- suite_guard: 7 passed. bridge_contract: 66 passed.
- suite_g01: 535 passed (w tym filtr "diplo": 65 passed, z czego 4 w nowym module diplo_list_kontakty_nowa_gra); suite_g11 (grupa z p6_wojna_gracza): 589 passed.
- view-model cargo test: wszystkie passed (diplo_list_dto 13 passed).
- clippy 1.100.1 --all-targets -D warnings: civ-engine zielony; civ-view-model zielony.
- rustfmt 1.100.1 --check na zmienionych plikach Rust: zielony (cztery pliki sformatowane).
- cargo +1.88.0 check --locked --all-targets: view-model zielony; civ-engine CZERWONY: E0716 w tests/p6_forced_war_g2.rs:151 (suite_g05). Ten sam błąd reprodukuje się na czystym eksporcie bazy b400d2e06 (plik nietknięty przez ten temat) — problem zastany, nie z tego tematu.
- Front: npm ci OK; npm run typecheck OK; npm run check OK; node --test na 79 plikach *.test.mjs z src i tools: 732 testy, 731 passed, 0 failed, 1 skipped; diploList.test.mjs + main.diploList.test.mjs: 38/38 po ostatniej zmianie.
- git diff --check b400d2e06 HEAD: czysto.
- node tools/bramki-przed-push.mjs --base b400d2e06 --cel-cargo <tymczasowy cache, usunięty>: ZIELONE git-diff-check, i18n-kod-en-testy, bridge-contract-engine, frontend-v2-typecheck, engine-inputs-clippy. CZERWONA i18n-kod-en: 99 blokujących trafień, wszystkie na liniach z commitów spoza tematu (3770adc9e, 619c3831e, bdc0ad5eb, fed25a668 — łańcuch D6 w zakresie, bo gałąź nie jest w wip; merge-base 562caeb4b). Zero trafień blokujących na liniach commitów tematu (e0b27638d, f16d9de05, 5a4ef8024) — sprawdzone git blame na każdej linii trafienia. Ostrzeżeń (nieblokujących) w moich liniach: kilka (identyfikatory GAP_* i nazwy danych).
- NIE URUCHOMIONO (długie, tylko --pelne albo CI): bridge-contract-cjs, engine-clippy i engine-testy w całości (uruchomiono tylko g01, g11, lib, guard, bridge_contract), client-clippy, renderer-clippy/testy, src-tauri-clippy, harness frontu (Playwright, tylko CI), job Windows i gpu3d (tylko CI).
- merge-tree z origin/rust-port-wip/civ3-claude-20261220 (fetch: 7820ae10c): KONFLIKTY tylko w generowanych plikach grup testów: tests/suites/README.md, tests/suites/g11.rs, tests/suites/g12.rs (wip dodał pliki do tych grup). Kod D6 nie koliduje. Nie rozwiązywano (zgodnie z dyspozycją); rozwiązanie: po scaleniu uruchomić python3 tests/suites/generate.py i sprawdzić --check.

BLOKADY:
1. Bramka i18n-kod-en czerwona przez linie spoza tematu (opisane wyżej). To decyzja integracji: albo gałąź ma być oparta na wip, albo łańcuch D6-52 musi być scalony przed tym tematem, inaczej bramka liczy jego linie jako własne.
2. cargo +1.88.0 check (MSRV) czerwony przez zastany E0716 w tests/p6_forced_war_g2.rs (suite_g05, obecny w bazie). Poza allowlistą tematu.
3. Konflikty generowanych plików grup przy scaleniu z wip (patrz wyżej).
4. Luki do decyzji (kandydaci D6, poza allowlistą): komenda kontaktu z obcego miasta/jednostki (UI), żądanie audiencji AI, jawne dopisanie atakującego po ataku.

OBSERWACJE (poza zakresem, do przekazania D6):
- Odświeżenie odkryć w porcie (refresh_discovered) aktualizuje wszystkich ludzkich fotela naraz; web updateDiplomaticDiscovery (main.ts:22528-22533) aktualizuje tylko ME() z widzeniem aktywnego gracza. Dla drugiego fotela wynik może się różnić od webowego.
- Płaska tablica liczb w sejwie jest nadal akceptowana jako wpis fotela gracza (legacy, read_web_rows). Nowy zapis to kształt webowy; test scenariusza sprawdza kształt [[humanId,[ownerIds]]].
- Podczas scenariusza jednostka po pierwszym kroku marszu nie szła dalej bez ponownego rozkazu (move_unit to jeden segment); test wydaje rozkaz co turę. Nie sprawdzono, czy web planned march kontynuuje się sam; do weryfikacji przez D6.
- Generator fixture (runs/R-CLAUDE-R3D-D2-LISTA-DYPLOMACJI-MONTAZ-20261224/gen-lista-dyplomacji.rs): stan z rundy 1 (kształt web, 11 luk) jest wprowadzony w 71d34f11b. Znaczniki i18n-allow, których generator nie emituje, dodaje od rundy 2 skrypt `opakuj-fixture-kontakty.py` w runs/ tego ID (generator → JSON → fixture.mjs; zob. 14-operator-r2.md). Odtworzenie z wyjścia generatora daje plik bajt w bajt równy fixture.

NASTĘPNY KROK (stan z rundy 1; aktualny stan rundy 2 w 14-operator-r2.md): Evaluator (zlecenie niezależnej weryfikacji tego commita) oraz decyzja integracji dla bramki i18n-kod-en (baza gałęzi) i MSRV (zastany błąd w p6_forced_war_g2.rs). Bez tego temat nie idzie do Final Control jako READY.

DEPLOY/PUSH: NIE WYKONANO

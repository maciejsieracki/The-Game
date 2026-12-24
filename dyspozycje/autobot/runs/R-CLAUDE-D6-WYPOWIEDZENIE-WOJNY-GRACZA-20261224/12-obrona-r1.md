# R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224: raport obrony, runda 1/5

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224 (pozycja 52 D6)
GOAL: komenda `declare_war` gracza zmienia stan sesji tak jak web `playerDeclareWarOnOwner` (pin 07d2fbd72, `gra/src/main.ts:13152-13186`), z tymi samymi odmowami i ta sama kolejnoscia krokow.
BAZA: 3770adc9e0a9ad41772d1b1d25ab1d8290d1668d (gałąź claude-wip/d6-wojna-gracza, worktree /tmp/claude-0/s/681008379446/scratchpad/d6-wgracza).

## ZMIANY/COMMIT

Allowlista dispatchu, `gra/` nietkniete, `git diff --check` czysto. Zmienione pliki:
- `rust-port/engine/src/domain/diplomacy_player_war.rs`: `declare_war_by_player<E>` dostaje krok `after_treaties` wolany miedzy (b) a (c) (krok (b')); kopia krokow w `playable.rs` usunieta.
- `rust-port/engine/src/domain/negotiation_prune.rs` (nowy): `prune_tribute_between` (web `pruneTributeNegotiationsBetween`, main.ts:24481), `prune_invalid` (web `pruneInvalidNegotiations`, main.ts:20315, `negotiationStillValid`, diplomacy-proposals.ts:2669).
- `rust-port/engine/src/domain/playable.rs`: `declare_war_steps` (l.2786) wola wylacznie `declare_war_by_player` (l.2835), potem prune trybutow (l.2889), karta (l.2892), prune niewaznych (l.2921). Odswiezenie kontaktow: po ruchu (`move_unit_with_attack`, l.2241), na koncu tury (`advance_turn`, l.2724). Wczytanie bez odswiezenia (patrz pkt 5 i 13).
- `rust-port/engine/src/domain/player_war_session.rs`: `contacts_from_visibility(state, fog, seat)` i `refresh_discovered` liczone per kazdy ludzki fotel (wykluczony wlasciciel tego fotela, nie stały `HUMAN_PLAYER_ID`).
- `rust-port/engine/src/domain/turn_war_pipeline.rs`, `turn_war_inputs.rs`: `WarTurnInputs::from_playable` zwraca `Result`; zly ksztalt sejwu kontaktow = `WarInputsError::BadContacts` (bez `unwrap_or_default`).
- `rust-port/engine/src/domain/mod.rs`: rejestracja `negotiation_prune`, kolejnosc modulow zgodna z `cargo fmt`.
- Testy: `tests/p6_wojna_gracza.rs` (rozszerzony: 47 testow w grupie), `tests/p6_cred_hak_kolejnosc.rs` (no-op hook w wywolaniach), `tests/p6_wire_war_pipeline.rs` (`.expect` przy `from_playable`; pin formatu webu, patrz pkt 10), `tests/r3d_ruch_sciezka_kontrakt.rs` (pin odpowiedzi ruchu na wroga: kontakt po ruchu, patrz K8 ponizej).
- Nie zmieniono: `bridge.rs`, `bridgeTypes*.ts`, `commands.ts`, `tests/suites/**` (generator bez zmian), `dyspozycje/.../11-evaluator-r1.md` (niescommitowany plik Evaluatora, poza commitem).

Zmiany istniejacych testow (K8), do oceny Final Control:
1. `p6_wire_war_pipeline.rs::from_playable_reads_contacts_from_the_raw_war_key`: pin formatu kontaktow (pkt 10).
2. `r3d_ruch_sciezka_kontrakt.rs::json_po_niedokonczonym_marszu_i_marszu_na_wroga_ma_dokladny_zestaw_pol`: marsz na wroga dopisuje kontakt (wrog w widzeniu), wiec `result.state.war` przestaje byc domyslny i pojawia sie w odpowiedzi. Pin uzupelniony o dokladna wartosc kontaktu `[[1,[2]]]` (`war.diplomaticallyDiscoveredOwners`); zestaw pozostalych pol bez zmian; koperta zdarzenia nadal sprawdzana (`assert_event_envelope`).
3. `p4_save_load_bridge` i `p6_sesja_ai_b`, `p6_szturm_odznaczenie`: NIE zmieniono (patrz pkt 13).

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ (czesciowo). Dodany test przez most: `most_declare_war_na_kontakcie_z_tury` (`tests/p6_wojna_gracza.rs:291`): `CivEngineAdapter::from_game(game)` + `execute(EngineCommand::DeclareWar{..})`, relacja War w `state.war.brake_phase.at_war`. Kontakt powstaje w turze: helper `game_with_contact_from_turn` (p6_wojna_gracza.rs) asercja: sejw pusty przed `advance_turn`, zawiera wroga po nim (odswiezenie na koncu tury, playable.rs:2724). Zastrzezenie: jednostka AI nadal jest stawiana przez scenariusz (`with_visible_ai_unit`, p6_wojna_gracza.rs:50); test nie dowodzi, ze kontakt powstaje z ruchu obcej jednostki. Odmowa przez most bez kontaktu: `most_odmowa_bez_kontaktu_nie_zmienia_stanu_przez_adapter`.
2. PRZYJMUJĘ (czesciowo). Zaimplementowane: `prune_tribute_between` i `prune_invalid` w `negotiation_prune.rs`, wolane w kolejnosci webu (playable.rs:2889, 2892, 2921). Testy: `prune_trybutow_miedzy_para_jak_web` (p6_wojna_gracza.rs:433), `prune_trybutow_zly_ksztalt_tabeli_jest_bledem` (:461), `prune_niewaznych_negocjacji_jak_web` (:473). Ograniczenia: (a) wyeliminowani: port nie ma trwalego zbioru (pkt 6); (b) miasta-panstwa: `is_city_state` w `declare_war_steps` przyblizone przez `start_plan.simplified_diplomacy_owners` i `typ_city_copy_owners`; web `isOwnerClusterCityState` nie jest portowany; (c) hinty (`showHintMessage`) poza zakresem portu.
3. PRZYJMUJĘ (czesciowo). Naprawione: alternatywa `||` usunieta, asercja sprawdza klucz plaski `ostatniePrzewinienieWobecNas` w meta pary (`PairMetaWeb::extra`, flatten; p6_wojna_gracza.rs, `kontakt_z_widzenia_pozwala_wypowiedziec_wojne`). Dodane osobne testy: `krok_a_b_d_skutki_w_stanie_gry` (p6_wojna_gracza.rs:359): kara `ZlamaniePaktuNap` w rejestrze wiarygodnosci gracza (a/b), umowa NAP pary usunieta (b), klucz `aggressorFlagUntilByOwner` zapisany (d), licznik P4 `last_war_turn` dla obu stron; `hak_b_prim_przed_relacja_c` (:519): krok (b') widzi relacje sprzed wypowiedzenia, po (c) War. NIE ZROBIONE: test odwetu (`isCredibilityRetaliation`), zerwania rozejmu (`truceUntilTurn`), obowiazkow sojusznika przy realnym sojuszu (karty dolaczen), asercje wartosci N2. Pozycja otwarta.
4. PRZYJMUJĘ. `declare_war_by_player<E>` (diplomacy_player_war.rs:315) przyjmuje `after_treaties` wolany po (b) i przed (c). `declare_war_steps` (playable.rs:2786) wola wylacznie ten modul (l.2835). Kopia krokow (a)-(d) usunieta, importy `register_player_war_declaration` i `apply_war_declaration_relation` z `playable.rs` zdjete. Callery w `p6_cred_hak_kolejnosc.rs` dostaly no-op hook i przechodza.
5. PRZYJMUJĘ (czesciowo). Odswiezenie kontaktow dodane po ruchu (playable.rs:2241) i na koncu tury (playable.rs:2724). Dowod: test `game_with_contact_from_turn` (koniec tury); `r3d_ruch_sciezka_kontrakt.rs` (marsz na wroga: `war.diplomaticallyDiscoveredOwners = [[1,[2]]]` w odpowiedzi ruchu). Wczytanie NIE odswieza kontaktow: swiadoma decyzja, uzasadniona w pkt 13. NIE ZROBIONE: pozostale punkty `refreshFog` webu (ok. 30 wywolan w main.ts, np. zalozenie miasta, forty, zmiana wlasciciela miasta) nie sa odwzorowane; odswiezenie przy renderze (bridge.rs:2080, 2100) zostaje.
6. PRZYJMUJĘ (czesciowo) + DO DECYZJI CZŁOWIEKA. Per fotel: `refresh_discovered` iteruje po wszystkich `players` z `is_human` (player_war_session.rs:159); `contacts_from_visibility(state, fog, seat)` (player_war_session.rs:135) wyklucza wlasciciela tego fotela i liczy widzenie dla tego fotela (`HUMAN_PLAYER_ID` usuniete z tej sciezki). W stanie portu jest jeden gracz-czlowiek, wiec zachowanie bez zmiany. Wyeliminowani: raport Operatora byl nieprecyzyjny. W `PlayableState` nie ma trwalego zbioru wyeliminowanych, ale `eliminacja::eliminate_owner` (eliminacja.rs:48-95) usuwa jednostki i relacje wyeliminowanego, a zbior `wyeliminowani` jest tymczasowym `Vec` w wywolaniu (city_capture_apply.rs:793). Filtr webu `!eliminatedOwners.has(oid)` (main.ts:22530) blokuje tylko dopisanie wyeliminowanego do kontaktow; po eliminacji nie ma on jednostek ani miast, wiec widzenie nie moze go zwrocic. Dodanie trwalego zbioru bez tego nie zmienia wyniku; ODRZUCAM wymog zmiany kodu w tym punkcie, bez testu tej rownowaznosci. DO DECYZJI CZŁOWIEKA: zakres hot-seat (D6-33) i czy port ma trzymac zbior wyeliminowanych w sejwie (wtedy trzeba test sejwu).
7. PRZYJMUJĘ. Test `zapis_i_odczyt_w_trakcie_wojny_daje_te_same_kolejne_tury` (p6_wojna_gracza.rs:404) przechodzi przez produkcyjna sciezke `save_json` -> `PlayableGame::load_json` (nie przez helpery na `Map`): tekst sejwu zawiera klucz `diplomaticallyDiscoveredOwners`, kontakty po wczytaniu rowne, po 5 turach stan rowny we wszystkich polach najwyzszego poziomu poza `captureEvents`. To pole (dziennik zdarzen) nie jest zapisywane i `from_save_snapshot` czysci je (playable.rs, `from_save_snapshot`); porownanie `pola_roznice` pokazuje tylko je. Wylaczenie tego pola z porownania: do potwierdzenia przez Final Control.
8. PRZYJMUJĘ (decyzja). Port NIE dodaje straznika „para juz w wojnie”. Funkcja webu `playerDeclareWarOnOwner` (main.ts:13152-13186) go nie ma, a wywolanie z `main.ts:20500-20502` (odrzucona grozba, `isMe(proposer)`) nie sprawdza stanu wojny. Test `powtorne_wypowiedzenie_wojny_jak_web_bez_straznika` (p6_wojna_gracza.rs:334): drugie wypowiedzenie zwraca Ok, relacja pozostaje War. NIEZWERYFIKOWANE: czy UI lub negocjacje faktycznie doprowadza do tego wywolania w stanie wojny; Final Control powinien to potwierdzic.
9. PRZYJMUJĘ. (a) `szturm_na_miasto_wlasciciela_po_wypowiedzeniu` (p6_wojna_gracza.rs:587): przed wojna `start_siege_storm` zwraca `Err(NotAtWar)`, po `declare_war` zwraca Ok (bramka `siege_battle_apply.rs:993-998`). Scenariusz stawia miasto AI z murem i obroncą oraz wojownika gracza jako zaczep, bo brak muru i obroncow to osobne bramki (D6-54). (b) zapis i odczyt w trakcie wojny: test z pkt 7.
10. DO DECYZJI CZŁOWIEKA (Final Control). Pin `from_playable_reads_contacts_from_the_raw_war_key` (p6_wire_war_pipeline.rs:304) czyta format webu `[[humanId,[ownerIds]]]`. Poprzedni pin czytal plaska tablice, ktorej nikt nie produkowal, wiec kontakty w grze nigdy nie istnialy. Nie przywracam starego pinu: wymagaloby to akceptowania dwoch formatow, a K4 wymaga ksztaltu webu. Dodany test bledu dla zlego ksztaltu (`zly_ksztalt_kontaktow_w_wojnie_jest_bledem`, p6_wojna_gracza.rs:695). Rekomendacja: przyjac jako wyjatek z K8. Do decyzji takze konwencja id: sejw uzywa id Rust (fotel gracza = 1, web = 0), jak reszta `opaque`.
11. PRZYJMUJĘ, NIE ZROBIONE w tej rundzie. Pomiar wplywu kontaktow na tury AI (przed/po) nie zostal wykonany. Dowod posredni: pelny `cargo test --no-fail-fast` na biezacym kodzie (run przed ostatnimi poprawkami, pkt 13 i r3d) dal 5466 passed, 2 failed: `tauri_shell_wires_the_same_command_and_event_contract` (pkt 12) i `r3d_ruch_sciezka_kontrakt` (naprawiony, pkt 2 zmian). Zaden pinowany test tury AI nie zmienil wyniku. To nie jest pomiar roznic w turze AI; pozycja otwarta.
12. PRZYJMUJĘ jako pre-existing, nie wada tematu. Nie uruchomiono na bazie 30b9e64df (osobny build kosztowny). Dowod tozsamosci wejsc: `git diff --quiet 30b9e64df -- src-tauri/src/lib.rs rust-port/engine/tests/bridge_contract.rs` zwraca 0 w worktree. Test czerwony takze na biezacym kodzie: `bridge_contract.rs:1626`.
13. PRZYJMUJĘ. `WarTurnInputs::from_playable` zwraca `Result<Self, WarInputsError>` (turn_war_pipeline.rs:194); nowy wariant `WarInputsError::BadContacts` (turn_war_inputs.rs) propagowany przez `?` w `build_war_inputs` (turn_war_inputs.rs:800, 825). Brak `unwrap_or_default`. Test: `zly_ksztalt_kontaktow_w_wojnie_jest_bledem` (p6_wojna_gracza.rs:695).
    Dodatkowo: wczytanie NIE odswieza kontaktow (usuniete z `from_save_snapshot` w tej rundzie). Pierwsza wersja dodawala odswiezenie zgodnie z web `refreshFog` po wczytaniu (main.ts:24904), ale zlamala istniejace niezmienniki zapisu: `p6_sesja_ai_b::round_trip_sejwu_po_zalozeniu_miasta` (bajt w bajt), `p4_save_load_bridge::stan_wojny_jest_w_state_war_snapshotu_a_nie_w_ciele` i `p6_szturm_odznaczenie::zapis_i_odczyt_po_szturmie_maja_ten_sam_stan`. DO DECYZJI CZŁOWIEKA: ktory niezmiennik wygrywa (zgodnosc z web przy wczytaniu, czy identycznosc zapisu). Kontakty wracaja przy pierwszym odswiezeniu (render, ruch, koniec tury).
14. DO DECYZJI CZŁOWIEKA. `render_layers` i `render_frame` (bridge.rs:2077-2105) nadal odswiezaja kontakty i zmieniaja stan. Za zostawieniem: UI wola te komendy po zmianach, co odpowiada `refreshFog` webu; bez tego kontakty nie wracalyby po wczytaniu (pkt 13). Przeciw: dispatch zakazuje zmian w renderze. Koszt per klatka: `ruch_mapa_from_state` i `current_visible` dla kazdego fotela. Nie zmieniano `bridge.rs` w tej rundzie. Decyzja: czy zakaz "render" obejmuje odswiezanie kontaktow.
15. PRZYJMUJĘ. Alternatywa `||` w asercji przewinienia usunieta (patrz pkt 3).

## TESTY

Srodowisko: `CARGO_TARGET_DIR` w worktree, `CARGO_INCREMENTAL=0`, `CARGO_PROFILE_DEV_DEBUG=0`, `CARGO_PROFILE_TEST_DEBUG=0`, `CARGO_BUILD_JOBS=2`. Katalog `.target` usuniety po bramkach.

- `cargo test --locked --test suite_g11` (ostatni przebieg, po wszystkich zmianach): 493 passed, 0 failed. W tym `p6_wojna_gracza`: 47 passed.
- `cargo test --locked --test suite_g12` (ostatni przebieg): 437 passed, 0 failed, 1 ignored.
- `cargo test --locked --no-fail-fast` (pelny, run przed poprawka pinu r3d i przed usunieciem odswiezenia przy wczytaniu, ktore juz obowiazuja w kodzie): 5466 passed, 2 failed. Failed: `tauri_shell_wires_the_same_command_and_event_contract` (pre-existing, pkt 12), `r3d_ruch_sciezka_kontrakt::json_po_niedokonczonym_marszu_i_marszu_na_wroga_ma_dokladny_zestaw_pol` (naprawiony pinem, pkt 2 zmian; pozniej zielony w suite_g12). Pelny run NIE powtorzono po ostatniej zmianie pinu r3d (sprawdzone grupa g12 i g11).
- `cargo clippy --locked --all-targets -- -D warnings`: EXIT 0.
- `cargo fmt -- --check`: czysto.
- `cargo check --locked` w `rust-port/client`: OK. `cargo check --locked --lib` w `src-tauri`: OK.
- `python3 tests/suites/generate.py`: bez zmian plikow.
- `git diff --check`: czysto.
- NIE URUCHOMIONO w tej rundzie: `tsc --noEmit` i testy kontrolera frontu (K7). Nie zmieniano plikow TS.

## BLOKADY

- Pozycje otwarte (accepted, nie w pelni zrobione): 3 (odwet, rozejm, obowiazki sojusznika, asercje N2), 5 (pozostale punkty `refreshFog`), 11 (pomiar tury AI), 2 (miasta-panstwa przyblizone, hinty), 6 (test rownowaznosci wyeliminowanych).
- DO DECYZJI CZŁOWIEKA: 6 (zakres hot-seat i zbior wyeliminowanych w sejwie), 10 (pin formatu kontaktow i konwencja id), 13 (odswiezenie kontaktow przy wczytaniu: web vs niezmienniki zapisu), 14 (odswiezenie w renderze), 8 (potwierdzenie, ze UI nie wywoluje wypowiedzenia w stanie wojny), K8 zmiana `r3d_ruch_sciezka_kontrakt` i wylaczenie `captureEvents` w pkt 7.
- Pre-existing: `tauri_shell_wires_the_same_command_and_event_contract` (pkt 12), nie zwiazany z tematem.

## RUNDY

1/5. Limit 5 rund nie osiagniety.

## NASTĘPNY KROK

Evaluator r2 na tej samej galezi i ID: ocena pozycji otwartych (3, 5, 11, 2, 6) i przekazanie decyzji do Final Control (6, 8, 10, 13, 14, K8). Bez merge, PR, push i deployu.

DEPLOY/PUSH: NIE WYKONANO

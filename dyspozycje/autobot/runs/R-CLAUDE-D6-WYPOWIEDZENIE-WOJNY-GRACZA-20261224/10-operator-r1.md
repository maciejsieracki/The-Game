# R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224: raport Operatora, runda 1/5

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224 (pozycja 52 D6)
GOAL: komenda `declare_war` gracza zmienia stan sesji tak jak web `playerDeclareWarOnOwner` (pin 07d2fbd72, `gra/src/main.ts:13152-13186`), z tymi samymi odmowami i ta sama kolejnoscia krokow.

## ZMIANY/COMMIT

Gałąź `claude-wip/d6-wojna-gracza`, worktree `/tmp/claude-0/s/681008379446/scratchpad/d6-wgracza`. SHA commita: pole `commit` wyniku (nie wpisany tutaj, zeby nie robic petli).

Zmienione pliki (allowlista tematu, `gra/` nietknięte):
- `rust-port/engine/src/domain/player_war_session.rs` (nowy): `PlayerWarRefusal` (PeaceLocked, NoContact), `PlayerWarError` (Refused / Rejected), sejw kontaktow w ksztalcie webu `[[humanId, [ownerId...]]]` pod kluczem `diplomaticallyDiscoveredOwners` (`read_discovered`, `merge_discovered`), liczenie kontaktow z widzenia (`contacts_from_visibility`, odpowiednik `computeDiplomaticContacts`), odswiezenie (`refresh_discovered`).
- `rust-port/engine/src/domain/playable.rs`: `PlayableGame::refresh_diplomatic_discovery`, `PlayableGame::declare_war` (walidacja argumentow, migawka, odmowy) i `declare_war_steps` (kolejnosc krokow, patrz nizej). `HUMAN_PLAYER_ID` zmienione na `pub(crate)`.
- `rust-port/engine/src/bridge.rs`: `BridgeRefusal` (`peace_locked`, `no_contact`), addytywne pole `BridgeError::refusal` (`skip_serializing_if`, JSON bez zmian dla innych bledow), `From<PlayerWarError> for BridgeError`, `CivEngineAdapter` obsluguje `DeclareWar` (wczesniej odrzucal), a `refresh_diplomatic_discovery` wolane w `render_layers` i `render_frame`. Mock adapter nadal odrzuca `declare_war` (zgodnie z jego kontraktem testowym).
- `rust-port/engine/src/domain/turn_war_pipeline.rs`: czytnik kontaktow `WarTurnInputs::from_playable` przelaczony na sejw webu dla fotela ME (dawniej plaska tablica bez producenta).
- `rust-port/engine/src/domain/brake_war_effects.rs`: `KEY_AGGRESSOR_FLAG`, `KEY_CASUS_BELLI` na `pub(crate)`. `rust-port/engine/src/domain/turn_war_dipl_steps.rs`: `read_inbox` na `pub(crate)`. `rust-port/engine/src/domain/mod.rs`: rejestracja modulu.
- `rust-port/engine/tests/p6_wojna_gracza.rs` (nowy, 7 testow), `rust-port/engine/tests/p6_cred_hak_bridge.rs` (zmiana pinowanego testu, patrz K8), `rust-port/engine/tests/p6_wire_war_pipeline.rs` (zmiana pinowanego testu, patrz K8).
- `rust-port/engine/tests/suites/{README.md,g11.rs,g12.rs}`: wynik `python3 tests/suites/generate.py` (tez przesunięcie `p6_zapis_erawar_counts` z g11 do g12; to dryf generatora, nie zmiana merytoryczna).
- `src-tauri/frontend-v2/src/controller/commands.ts` (typ `BridgeRefusal`, pole `refusal?` w `BridgeError`), `bridgeTypes.typetest.ts` (typ `_BridgeError` i fixture odmowy). `bridgeTypes.ts` bez zmian.

## Kolejnosc krokow (web vs port)

Web (`main.ts:13152-13186`): peace lock -> layer/contact -> (a) `chargeWarDeclarationCredibility` -> (b) `breakTreatiesOnWar` -> `applyAllianceObligationsOnWar` -> (c) `setDiploRelation(applyDiploEventTracked(...'wojna_wypowiedziana'))` -> (d) `zarejestrujWypowiedzenie` -> `pruneTributeNegotiationsBetween` -> `recordWarDeclarationEvent` -> `pruneInvalidNegotiations`.

Port (`declare_war_steps`): walidacja argumentow -> refresh kontaktow (w migawce) -> odmowa PeaceLocked -> odmowa NoContact -> (a) -> (b) -> zapis zwrotny td/meta/skrzynka/rejestr -> (b') `apply_alliance_obligations_on_war` (karty dolaczen) -> (c) `war.diplomacy.apply_event(DeclareWar)` + sync hamulca -> (d) `register_player_war_declaration` (flaga agresora, przyczyna) -> karta `record_war_card(None)`.

Pominiete wzgledem pina (BRAK, zapisane jawnie): `pruneTributeNegotiationsBetween`, `pruneInvalidNegotiations`, `updateDiplomacyAudience/Panel`, hinty i UI. Wcześniejsza luka, nie tego tematu: `zlozeGrants` nie jest dezaktywowany w `breakTreatiesOnWar` (`turn_war_dipl_steps.rs`, opis ZLOZA-WIRING).

## Kryteria K1-K8

- K1 (PRAWDA z zastrzezeniem). Test `kontakt_z_widzenia_pozwala_wypowiedziec_wojne`: `PlayableGame::new` + `found_first_city(None)`, potem wstawienie jednostki AI na wolnym sasiednim heksie jednostki gracza (przez `PlayableGame::from_state`), kontakt powstaje z `current_visible` (`refresh_diplomatic_discovery` zwraca `true`), `declare_war` przechodzi, `brake_phase.at_war` zawiera pare. Zastrzezenie: sama pozycja jednostki AI jest edycja stanu testu, nie tura gry. Nie ma testu na grze, w ktorej kontakt powstaje przez ruch w turze.
- K2 (NIE SPELNIONE w calosci). Zaimplementowane: (a) N2/P4/przewinienie, (b) zerwanie umow z kara, (b') obowiazki sojusznikow przed zmiana relacji, (c) relacja, (d) przyczyna/flaga agresora, karta. Testy sprawdzaja: przewinienie w meta pary, `at_war`, karte. Brak osobnych asercji na kare wiarygodnosci, odwet, zerwanie rozejmu, zerwanie umow i obowiazki sojusznikow; brak testu kolejnosci (b') przed (c). Pominiete kroki prune, patrz wyzej.
- K3 (SPELNIONE). Kody maszynowe `peace_locked` i `no_contact` w `BridgeError::refusal`, addytywnie. Testy: `bez_kontaktu_odmowa_bez_zmiany_stanu` (stan identyczny przed i po), `traktat_pokoju_odmawia_bez_zmiany_stanu` (meta `peaceUntilTurn`, stan identyczny), `odmowa_braku_kontaktu_ma_kod_maszynowy_w_moscie`.
- K4 (CZESCIOWO). Zrobione: sejw w ksztalcie webu, trwałe sumowanie, odczyt dla fotela ME w `from_playable`, odswiezenie w `declare_war` i w `render_layers`/`render_frame` (punkty `refreshFog`, ktore wywoluje UI), test zapisu/odczytu (`zapis_i_odczyt_kontaktow_w_ksztalcie_webu`), stary sejw bez pola = pusty zbior. Odchylenia: (1) id w sejwie to id Rust (fotel gracza = 1, web = 0), zgodnie z konwencja pozostalego `opaque` (`web_owner_id` = rust - 1); (2) brak odswiezenia po ruchu, po zakonczeniu tury i w innych punktach `refreshFog` webu; (3) barbarzyncy i wyeliminowani nie istnieja w `PlayableState` (zob. komentarz w `turn_war_pipeline.rs`, `from_playable`), filtr jest pusty; (4) brak testu zapisu/odczytu przez `save_game_text` z kontaktami w sejwie; (5) `contacts_from_visibility` wyklucza `HUMAN_PLAYER_ID` (web `playerOwnerId = 0`) niezaleznie od aktywnego fotela.
- K5 (CZESCIOWO). Declarer inny niz aktywny fotel: odrzucony jawnie (web zawsze wola `ME()`, wiec z webu nieosiagalne). Nieznany wlasciciel i barbarzynca (nieistnieje w stanie): odrzucone jawnie. Cel bedacy fotelem gracza: odrzucone jawnie (hot-seat poza zakresem). NIE ROZSTRZYGNIETE: para juz w wojnie. Port nie odrzuca tego przypadku, wiec przechodzi przez (a) ponownie. Nie sprawdzilem, czy web pozwala na to wywolanie (UI zwykle ukrywa akcje), i nie dodalem odrzucenia. Do decyzji w rundzie 2.
- K6 (NIE SPRAWDZONE). Po wypowiedzeniu relacja jest `War` w `war.diplomacy`, a bramka szturmu (`siege_battle_apply.rs:~996`) czyta wlasnie te relacje, wiec powinna przepuscic. Brak testu ataku ani szturmu po wypowiedzeniu oraz testu zapis/odczyt w trakcie wojny (5 tur).
- K7 (SPELNIONE). `tsc --noEmit` w `src-tauri/frontend-v2`: EXIT 0. Testy kontrolera (`node --test src/controller/*.test.*`): 193/193 pass. Kontrakt TS zgodny z odpowiedzia mostu (`refusal`).
- K8 (CZESCIOWO). Zmienione testy pinowane: (1) `p6_cred_hak_bridge.rs::civ_engine_adapter_odrzuca_declare_war_jawnie` -> `..._bez_kontaktu_z_kodem`: przypinal odrzucenie bez wiringu, teraz odmowa `no_contact`. Zgodne z K8. (2) `p6_wire_war_pipeline.rs::from_playable_reads_contacts_from_the_raw_war_key`: przypinal PLASKA tablice kontaktow, a K4 wymaga ksztaltu webu. To wykracza poza wariant K8 ("tylko gdy przypinały odmowę albo brak kontaktow"), zglaszam do oceny Evaluatora. Pomiar wplywu kontaktow na tury AI: NIE WYKONANO osobno; pelny zestaw testow (ponizej) nie pokazal regresji zachowania AI poza wskazanym testem.

## TESTY

Gate (katalog `rust-port/engine`, `CARGO_BUILD_JOBS=2`, `CARGO_TARGET_DIR` w worktree, po zmianach):
- `cargo test --no-fail-fast` (pelny, ostatni przebieg po wszystkich zmianach): 5456 passed, 1 failed. Jedyny failing: `tauri_shell_wires_the_same_command_and_event_contract` (`bridge_contract.rs:1626`). Jest PRZED ZMIANA, bo test czyta wylacznie `src-tauri/src/lib.rs` (`include_str!`), a ten plik oraz `bridge_contract.rs` sa identyczne z HEAD (`git diff --quiet HEAD`). Test wymaga `.handle(` w ciele `engine_command`, a lib.rs uzywa `handle_request(`. NIE uruchamialem go na czystym HEAD (wniosek z niezmienionych wejsc). W pierwszym przebiegu failowal tez `p6_wire_war_pipeline::from_playable_reads_contacts_from_the_raw_war_key`, naprawiony zmiana pinowanego testu (K8 pkt 2).
- Nowe testy `p6_wojna_gracza` (suite_g11): 7 z 7 pass (w tym dwa z zalozenia K1 i K3).
- `cargo clippy --all-targets -- -D warnings`: EXIT 0.
- `rustfmt --check` na zmienionych plikach: czysto (playable.rs formatowany calym plikiem, zmiany tylko w moich hunkach; `mod.rs` pominiety, bo rustfmt schodzi w drzewo modulow).
- `cargo check` w `rust-port/client`: EXIT 0. `cargo check --lib` w `src-tauri`: EXIT 0.
- `tsc --noEmit` (src-tauri/frontend-v2): EXIT 0. Testy kontrolera: 193/193.
- `git diff --check`: czysto.
- Pomiar PRZED: brak osobnego przebiegu HEAD (nie robilem baseline). PO: jak wyzej.

## BLOKADY

- K2 pkt pominiete (prune tribute/invalid, zlozeGrants w breakTreatiesOnWar), K4 w pelnym zakresie punktow odswiezania, K5 para w wojnie, K6 test ataku/szturmu: nie zrobione w tej rundzie.
- Brak weryfikacji w realnej turze (tylko stan konstruowany w testach + `found_first_city`).
- Test `tauri_shell_...` czerwony przed ta zmiana (patrz wyzej).

## RUNDY

1/5. Po limicie 5 rund: LIMIT-5-EXCEEDED (nie dotyczy).

## NASTĘPNY KROK

Evaluator (runda 1) na tej samej gałęzi i ID. Rekomendacja dla rundy 2: (1) testy K2 per krok z kolejnoscia (b') przed (c); (2) decyzja o K5 "para w wojnie"; (3) K6: test szturmu/ataku po wypowiedzeniu i zapis/odczyt w trakcie wojny; (4) rozszerzenie odswiezania kontaktow o punkty `refreshFog` (ruch, koniec tury), z pomiarem wplywu na tury AI; (5) decyzja, czy zmiana pinowanego testu z K8 pkt 2 jest akceptowalna.

DEPLOY/PUSH: NIE WYKONANO

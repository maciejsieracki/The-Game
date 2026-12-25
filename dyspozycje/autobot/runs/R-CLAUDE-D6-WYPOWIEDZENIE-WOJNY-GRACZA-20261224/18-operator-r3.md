# R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224: raport Operatora, runda 3/5

STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224 (pozycja 52 D6)
GOAL: komenda `declare_war` gracza zmienia stan sesji jak web `playerDeclareWarOnOwner` (pin 07d2fbd72, `gra/src/main.ts:13152-13186`), z tymi samymi odmowami i kolejnoscia krokow; kontakty jak web (dwa zbiory per fotel).

## ZMIANY/COMMIT

Galaz `claude-wip/d6-wojna-gracza`, worktree `/tmp/claude-0/s/681008379446/scratchpad/d6-wgracza`. Bez push, bez merge, bez PR, bez zmian w `gra/`.

Commity rundy 3 (od bazy rundy 2 `66169827f`):
- `bb663062c` D6-52 r3: odrzucenie powtórnego wypowiedzenia dla pary już w wojnie (pkt 1 FC), testy sojusznika (pkt 3) i barbarzyńcy (pkt 5).
- `92c84f363` D6-52 r3: nazwy testów, funkcji i zmiennych po angielsku, identyfikator tematu w komentarzach skrócony do `D6-52` (pkt 4 FC).
- `02d8a7905` D6-52 r3: typ odmowy `already_at_war` w froncie (`commands.ts`, `bridgeTypes.typetest.ts`), rustfmt.
- SHA tego raportu: patrz commit po nim (ostatni commit gałęzi).

Pliki zmienione w rundzie 3 (allowlista D6):
- `rust-port/engine/src/bridge.rs`: `BridgeRefusal::AlreadyAtWar` (kod `already_at_war`), mapowanie z `PlayerWarError`.
- `rust-port/engine/src/domain/player_war_session.rs`: `PlayerWarRefusal::AlreadyAtWar`, komunikat błędu.
- `rust-port/engine/src/domain/playable.rs`: `declare_war` odrzuca parę już w wojnie PRZED migawką (bez zmiany stanu); komentarze po angielsku.
- `rust-port/engine/tests/p6_wojna_gracza.rs`: nowe testy `second_declaration_while_at_war_is_rejected_without_state_change`, `barbarian_target_is_rejected_at_the_wire_and_by_the_engine`, `ally_of_victim_refusing_breaks_alliance_in_game`; przemianowanie nazw testów i zmiennych; usunięte zdanie „decision for the human” i przepisany komentarz przy `game_with_contact_from_turn_setup` (pkt 9 FC).
- `rust-port/engine/tests/p6_tura_ai_db2.rs`, `p6_tura_ai_db3.rs`, `rust-port/engine/src/domain/ai_turn_core/overlays.rs`: komentarze i nazwa testu po angielsku.
- `src-tauri/frontend-v2/src/controller/commands.ts` (typ `BridgeRefusal` o `already_at_war`), `bridgeTypes.typetest.ts` (przypadek `BRIDGE_ERROR_ALREADY_AT_WAR`).
- Komentarze w pozostałych plikach allowlisty (`bridge.rs`, `playable.rs`, `eliminacja.rs`, `negotiation_prune.rs`, `turn_war_*.rs`, `war_turn_state.rs`, `p6_cred_hak_*.rs`, `p6_wire_war_pipeline.rs`, `r3d_ruch_sciezka_kontrakt.rs`): skrócenie identyfikatora i tłumaczenie flagowanych linii.
- `gra/`, `diplo_list_view.rs`, `siege_battle_client.rs`: nietknięte.

## POZYCJE FINAL CONTROL r2 (1-9)

1. [ważne, zarzut 5 / K5] ZROBIONE. Para już w wojnie (`RelationStatus::War`) jest odrzucana w `PlayableGame::declare_war` przed migawką, kodem `PlayerWarRefusal::AlreadyAtWar` / `BridgeRefusal::AlreadyAtWar` (`already_at_war`). Web nie ma tego strażnika w samej funkcji; ścieżka gracza `withPlayerWarConsent` (`main.ts:13266-13270`) pomija wypowiedzenie przy `playerIsAtWarWith`, więc odmowa mostu odpowiada ścieżce gracza. Test `second_declaration_while_at_war_is_rejected_without_state_change` porównuje CAŁY stan (`game.state()`) przed i po drugiej komendzie w tej samej turze oraz po `advance_turn` (w następnej turze).
2. [ważne, bramka client-testy] NIE ZROBIONE, WYMAGA DECYZJI ORKIESTRATORA. `rust-port/client/tests/siege_battle_client.rs` (`odczyt_w_trakcie_bitwy`) leży poza allowlistą D6 (tylko `rust-port/engine/tests/**`). Nie zmieniono go. Nie uruchomiono go w tej rundzie (pełny build clienta i pamięć wspólnej maszyny; podczas biegu silnika system zabił proces innego tematu). Przyczyna (mutacja M3 z FC) nie była ponownie mierzona. Oczekiwany wzór naprawy: jak `p4_save_load_bridge.rs` (odświeżenie kontaktów po wczytaniu, web `main.ts:46152-46153` → `updateDiplomaticDiscovery` `main.ts:22528-22533`). Prośba: rozszerzyć allowlistę o ten jeden test albo zaakceptować czerwień.
3. [ważne, K2 / krok b'] ZROBIONE w grze. Test `ally_of_victim_refusing_breaks_alliance_in_game`: ofiara ma `FullAlliance` z trzecim AI; `PlayableGame::declare_war` (produkcyjna tura, kontakt z widzenia). Sojusznik odmawia obowiązku (web `aiHonorsAllianceWarObligation` → `finalizeAllianceObligationRefusals`, `main.ts:23821-23857`): asercje: relacja sojusznik-gracz nie jest wojną; kara N4 `odmowa_obowiazku_sojuszu` w rejestrze wiarygodności sojusznika; `ostatniePrzewinienieWobecNas` dla pary sojusznik-ofiara; sojusz usunięty (`treatiesBrokenByRefusal`). Ograniczenie: test pokrywa gałąź odmowy; gałęzi dołączenia sojusznika (wpis karty dołączenia) w grze nie pokryto w tej rundzie. Kolejność (b') przed (c) przypięta w `hak_b_prim_przed_relacja_c` (r2).
4. [ważne, zarzut 1 / i18n] ZROBIONE. Bramka `i18n-kod-en` (tryb `--mode error`): 0 trafień, 0 ostrzeżeń na `02d8a7905` (było 126 ostrzeżeń). Identyfikator tematu w komentarzach skrócono do `D6-52` (decyzja Operatora: pełne ID zostaje w dyspozycji i w raportach; w kodzie tylko skrót, bo samo ID zawiera polskie słowo i dawało ostrzeżenie w każdej linii). Dane gry nie były potrzebne w nowych wpisach `kod-en-dopuszczenia.tsv`. Ograniczenie: checker flaguje słowa, nie każde polskie zdanie; w liniach tematu zostały polskie zdania bez flagowanych słów (np. doc `p6_wojna_gracza.rs` przy `game_with_contact_from_turn_setup`). Do decyzji FC, czy przepisać także te zdania.
5. [drobne, K5 barbarzyńca] ZROBIONE. Test `barbarian_target_is_rejected_at_the_wire_and_by_the_engine`: barbarzyńca web ma id -1 (`gra/src/game/barbarians.ts:51`); most przenosi id jako `u64`, więc cel -1 nie przechodzi przez granicę JSON (`{"kind":"declare_war","target":-1}` daje błąd deserializacji), a cel spoza listy właścicieli (`PlayableState`) jest odrzucany w silniku bez zmiany stanu. `from_playable` nadal ustawia `is_barbarian: false` (`turn_war_pipeline.rs`), poza zakresem tej rundy i odnotowane.
6. [drobne, K8] ZROBIONE (lista niżej).
7. [nota, zarzut 9 / D3-55] NIE ZMIENIONO (poza zakresem, D3). `rust-port/engine/src/domain/diplo_list_view.rs:88-98` czyta `diplomaticallyDiscoveredOwners` płaską tablicą (`filter_map(as_i64)`); zapis zagnieżdżony z r1 daje tam pusty zbiór kontaktów. Nagłówek GAP w `diplo_list_view.rs:6-13` jest nieaktualny. Zgłoszenie dla orkiestratora do D3-55 (decyzja: osobny temat, nie ta rozgrywka).
8. [nota, zarzut 8] PRZYJĘTE jak w r2 (B.C). Pole `war` w odpowiedzi ruchu tylko przy nowym kontakcie: addytywne, zgodne z webem; `bridgeTypes.ts` go nie typuje; do uzupełnienia przy D3.
9. [nit] ZROBIONE. Zdanie „decision for the human (defence r2, objection 3c)” usunięte; komentarz przy `game_with_contact_from_turn_setup` przepisany zgodnie z asercją (kontakt sprawdzany po turze; test nie zakłada pustego sejwu przed turą).

## PUNKTY DYSPOZYCJI RUNDY 3 (1-12)

- pkt 1 (test p4, stan wojny): już w stanie zgodnym z rozstrzygnięciem (r2, `eb158d047`/`c5ab2620f`): test oczekuje `diplomaticallyDiscoveredOwners = [[0,[100]]]` po wczytaniu, reszta stanu wojny równa. Zielony w pełnym biegu silnika.
- pkt 2 (kod po angielsku): ZROBIONE (patrz FC pkt 4).
- pkt 3 (test kary i obowiązków sojuszników w grze): ZROBIONE jako test odmowy (patrz FC pkt 3). Test `zlamana_obietnica_ai` przypięty w `wypowiedzenie_zrywa_umowy_pary_i_stawia_wojne` (r2).
- pkt 4 (lista wywołań `refreshFog` na pinie): CZĘŚCIOWO. Tabela z decyzjami istnieje w `16a-refreshfog-r2.md` (policzono 56 wywołań; Operator r2 podał 69). Rozbieżności nie wyjaśniono, lista nie została przegrupowana według zdarzeń w tej rundzie. Rozbieżność (a): `declare_war` nie odświeża kontaktów przed sprawdzeniem odmowy (`playable.rs`, `declare_war`: kontakty z `state`, bez odświeżenia). Rozbieżność (b): zapytanie o klatkę (`bridge.rs`, warstwy i ramka) nie zmienia kontaktów (komentarze r2 przy `bridge.rs:2226`, `:2245`). Test wielu foteli: `dwa_fotele_maja_osobne_kontakty_i_zapis_w_ksztalcie_webu`.
- pkt 5 (wiele foteli): ZROBIONE (test funkcji i sejwu z dwoma fotelami, r2).
- pkt 6 (testy odmowy K5: cel = gracz, barbarzyńca, nieistniejący właściciel, para już w wojnie): ZROBIONE (`target_human_seat_rejected_without_state_change`, `barbarian_target_is_rejected_at_the_wire_and_by_the_engine`, `nieznany_wlasciciel_jest_odrzucony_jawnie`, `second_declaration_while_at_war_is_rejected_without_state_change`).
- pkt 7 (wpływ kontaktów na turę AI): ZROBIONE w zakresie rozstrzygnięcia A rundy 2 (pomiar tury 1, różnica zero): `ai_turn_measure_toward_player_with_and_without_contact`. Pomiar 10 tur nie wykonany (nie jest wymagany po rozstrzygnięciu A).
- pkt 8 (`is_city_state` przez `start_plan`): zostaje; ograniczenie opisane w komentarzu `negotiation_prune.rs` (nagłówek modułu). Trwała flaga `startCityState` to pozycja 61.
- pkt 9 (`diplo_list_view.rs` poza tematem): ZROBIONE (zgłoszone, FC pkt 7).
- pkt 10 (mutacja producenta kontaktów): ZROBIONE. Mutacja: w `rust-port/engine/src/domain/player_war_session.rs` (`refresh_discovered`) zapis formalnego kontaktu wyłączony (`if false && tracked && ...`). Wynik: 4 testy czerwone, w tym `formal_contact_created_on_discovery_in_turn`, `contact_persists_after_losing_vision`, `elimination_removes_contact_and_refuses_war`, `save_load_during_war_same_next_turns`; 72 zielonych. Plik przywrócony (`git checkout`), `git status` czysty.
- pkt 11 (odczyt przez `read_discovered` / `read_established`, test przez `advance_turn` z zagnieżdżonym zapisem): CZĘŚCIOWO. Odczyt tylko przez `read_*` i numeracja webowa w zapisie (r2); osobny test „przez `advance_turn` z zapisem zagnieżdżonym” nie został dopisany w tej rundzie.
- pkt 12 (`read_discovered(opaque, human) -> Result<BTreeSet<i64>, String>`): sygnatura i numeracja bez zmian.

## K-KRYTERIA (stan na 02d8a7905)

- K1 (declare_war przez most na produkcyjnej ścieżce, nowa gra z widzenia): spełnione (r2, bez zmian w r3).
- K2 (asercje każdego kroku webu): spełnione dla kar, odwetu, zerwania rozejmu i umów, flagi agresora, licznika, karty; obowiązki sojuszników w grze: odmowa tak, dołączenie bez testu w grze.
- K3 (odmowy jak web, własne kody, bez zmiany stanu): spełnione; dodano `already_at_war`.
- K4 (kontakty jak web): częściowo: lista `refreshFog` z decyzjami nie została przegrupowana (pkt 4 dyspozycji r3).
- K5 (przypadki spoza webu): spełnione: odmowa jawna i testy dla każdego przypadku.
- K6 (atak po wypowiedzeniu, zapis w trakcie wojny): spełnione (r2, `zapis_i_odczyt_w_trakcie_wojny...`, teraz `save_load_during_war_same_next_turns`).
- K7 (typy frontu): spełnione: `tsc --noEmit` zielony, `npm run test:i18n` zielony.
- K8 (zmiany istniejących testów z uzasadnieniem): lista niżej.

## LISTA K8: ZMIANY ISTNIEJĄCYCH TESTÓW

Kategoria K8 obejmuje tylko zmiany, które przypinały odmowę `declare_war` albo brak kontaktów. Pozycje zmiany sygnatur są odnotowane osobno do decyzji orkiestratora.

- `p6_cred_hak_bridge.rs` (kategoria: odmowa): test przypinał odmowę bez wiringu; teraz wiring włączony, odmowa jawna z kodem `no_contact`. Zgodne z K8.
- `p6_tura_ai_db2.rs`, `p6_tura_ai_db3.rs` (kategoria: brak kontaktów): dla wektorów bez pola `contacts` harness jawnie zapisuje kontakt z każdym AI w numeracji webowej (dawne, jawne założenie harnessu). Produkcja już nie zakłada kontaktu (`human_contact_allows`, web `tradeContactBetween`, `main.ts:10049`). Wyniki parzystości bez zmian.
- `p4_save_load_bridge.rs`, test `stan_wojny_jest_w_state_war_snapshotu_a_nie_w_ciele` (kategoria: kontakt po wczytaniu): oczekiwanie po `refreshFog` przy wczytaniu (`main.ts:46152-46153`); rozstrzygnięcie r3 pkt 1.
- `p6_wire_war_pipeline.rs` (format zapisu kontaktów, wyjątek C z FC r1): numeracja webowa.
- `r3d_ruch_sciezka_kontrakt.rs` (kontakt po ruchu): numeracja webowa zapisu kontaktów (r2).
- Zmiana sygnatury (nie dotyczy odmowy ani braku kontaktów; do decyzji orkiestratora): `p6_eliminacja.rs` (wiersze 203, 351, 367 wg FC r2; `eliminate_owner` zwraca `Result`, dopisany `.expect`), `p6_zdobycie_miasta_b.rs:365` (ta sama zmiana), `p6_tura_ai_db3.rs:987` (`.expect` po zmianie `eliminate_owner`), `p6_cred_hak_kolejnosc.rs:87, 335` (nowy argument domknięcia, `.expect`). Wyniki testów bez zmian.

## POMIAR TURY AI (K8, rozstrzygnięcie A)

Test `ai_turn_measure_toward_player_with_and_without_contact` (scena obrony domowej, tura 1): komendy AI wobec jednostki gracza bez kontaktu i z kontaktem są takie same (różnica zero). Bramka `has_contact` działa w nakładkach obrony domowej i odbicia miasta (`overlays.rs`); scena nie je wyzwala. Test nakładki z kontaktem i bez oraz mutacja producenta: patrz pkt 10 powyżej.

## TESTY

Zmierzone na treści commita `02d8a7905` (bieg po `cargo fmt`, bez zmian kodu w trakcie biegu):
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` (engine): EXIT 0.
- `cargo +1.100.1 test --locked --no-fail-fast` (engine, 52 binarki): **5807 passed, 0 failed, 8 ignored**, EXIT 0. Poprzednio (r2): 5787 passed, 1 failed (p4).
- `cargo +1.100.1 fmt --check` (engine): EXIT 0 (po `cargo fmt` na zmienionych plikach).
- `python3 tests/suites/generate.py --check`: zgodne z generatorem.
- `tsc --noEmit` (`src-tauri/frontend-v2`): EXIT 0.
- `npm run test:i18n`: EXIT 0.
- `node tools/i18n/check-new-code-en.mjs --base 30b9e64dffb2300c0adabc48d1b05678385ea092 --mode error`: EXIT 0, 0 trafień, 0 ostrzeżeń.
- `git diff --check`: OK.
- Mutacja producenta kontaktów: 4 czerwone, plik przywrócony.

Nie uruchomiono w tej rundzie:
- klient (`cargo check`/`clippy`/`test` w `rust-port/client`): pkt 2, decyzja potrzebna.
- `src-tauri` clippy, `npm run check` (w r2 czerwony: `verify-repin-ui2-copies`, nieustalone, czy to stan sprzed tematu), MSRV 1.88.0, pełny `node tools/bramki-przed-push.mjs`.
- Bramka rust-engine (Windows) poza tym środowiskiem.

## BLOKADY

1. Czerwona bramka client-testy: `siege_battle_client.rs:2250` (`odczyt_w_trakcie_bitwy`), poza allowlistą D6. Wymagana decyzja orkiestratora o rozszerzeniu allowlisty.
2. Pkt 4 dyspozycji r3 (lista `refreshFog` przegrupowana według zdarzeń, wyjaśnienie 56 vs 69): nie zrobione.
3. Pkt 11 dyspozycji r3 (test przez `advance_turn` z zagnieżdżonym zapisem kontaktów): nie dopisany.
4. Gałąź dołączenia sojusznika w grze (karta dołączenia): nie pokryta testem gry.
5. Zgłoszone poza tematem: `diplo_list_view.rs` (D3-55) i `from_playable` `is_barbarian: false` (`turn_war_pipeline.rs`).
6. Zmiany sygnatur w 4 testach (K8): do akceptacji przez orkiestratora.

## RUNDY: 3/5

## NASTĘPNY KROK

1. Orkiestrator: decyzja o allowlistcie dla `rust-port/client/tests/siege_battle_client.rs:2250` (pkt 2) i o zmianach sygnatur w K8.
2. Operator (następna runda) albo FC: pkt 4 i 11 dyspozycji r3, test gałęzi dołączenia sojusznika, pełny `node tools/bramki-przed-push.mjs` i bramka klienta po decyzji.
3. Evaluator i Final Control zgodnie z obiegiem (bez integracji i deployu).

DEPLOY/PUSH: NIE WYKONANO

---

# DOKOŃCZENIE RUNDY 3 (ta sesja, nowa sekcja; poprzednia sekcja wyżej zostaje bez zmian)

Ta sekcja zastępuje status z poprzedniej sekcji. Pozycje z dyspozycji r3 zrobione w tej sesji: pkt 1 (dokończenie na zastanym kodzie), pkt 2 (test klienta), pkt 3 (dołączenie sojusznika w grze), pkt 4 (lista refreshFog, częściowo: patrz BLOKADY 1), pkt 11 (zagnieżdżony zapis przez `advance_turn`), pkt 10 i 7 z wcześniejszych rund bez zmian.

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224 (pozycja 52 D6)
GOAL: komenda `declare_war` gracza zmienia stan sesji jak web `playerDeclareWarOnOwner` (pin 07d2fbd72, `gra/src/main.ts:13152-13186`), z tymi samymi odmowami i kolejnością kroków; kontakty jak web.
ZMIANY/COMMIT: commit tej sesji na gałęzi `claude-wip/d6-wojna-gracza` (pełny SHA w polu `commit` wyniku; ponad `56efb4f20`). Pliki (allowlista D6, `git add` konkretnych plików):
- `rust-port/engine/tests/p6_wojna_gracza.rs`: nowe testy `ally_of_victim_joins_war_with_player_in_game` (dołączenie sojusznika ofiary w grze) i `nested_contact_save_survives_turn_and_war_phase_reads_it` (zagnieżdżony zapis kontaktów przez `advance_turn`, faza wojny czyta kontakt z zapisu); pomocnicze `objective_power`, `add_ai_warrior`, `nested_save_lists_owner`; komentarz testu odmowy sojusznika poprawiony (patrz BLOKADY 2); komunikaty asercji po angielsku.
- `rust-port/client/tests/siege_battle_client.rs`: `odczyt_w_trakcie_bitwy`, oczekiwany stan po wczytaniu = stan zapisu + `diplomaticallyDiscoveredOwners = [[0,[100]]]` (jak `p4_save_load_bridge.rs`, web `main.ts:46152-46153`, `22528-22533`). Reszta stanu porównana bez osłabienia.
- `dyspozycje/autobot/runs/R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224/18a-refreshfog-r3.md` (nowy): lista 56 wywołań `refreshFog` z pinu według zdarzeń.
- ten raport (sekcja dopisana).
Nie zmieniano: `gra/`, `tests/suites/**` (bez nowego pliku testowego, `suite_g11` zawiera `p6_wojna_gracza` jak wcześniej), frontu, `bridge.rs`, kodu domeny.

Wyjaśnienie 56 wobec 69 (dyspozycja r3 pkt 4): pin ma 72 wystąpienia `refreshFog(`; 1 to definicja, 15 to komentarze, 56 to wywołania w kodzie (w tym 2 opakowania hooków testowych). 69 = 72 − 1 − 2 liczy komentarze, nie wywołania. Szczegóły i tabela według zdarzeń: `18a-refreshfog-r3.md`. Przy okazji poprawiono błędne etykiety z 16a (9361/9380 to zejście z garnizonu, nie `kulturaSuma`; 17875 to `resolveSiegeSurrender`; 43546 to odświeżenie po zakończeniu tury; 43709 to ruch zwiadowcy na koniec tury). Podział: P 18, K 16, B 10, D 12 (razem 56).

Rozbieżność (a) z pkt 4 (sprawdzenie odmowy przed odświeżeniem): stan zgodny z webem, potwierdzony grepem; `declare_war` nie odświeża kontaktów przed odmową. Rozbieżność (b) (zapytanie o klatkę): `render_layers`/`render_frame` (`bridge.rs:2226`, `:2245`) nie zmieniają kontaktów; web przy rysowaniu też nie (jedyna chwila z rysowaniem, 44155, to ruch w porcie).

Test dołączenia sojusznika (pkt 3): ofiara ma `FullAlliance` z trzecim AI, gracz wypowiada wojnę ofierze przez `PlayableGame::declare_war` w turze 40 (web `interCivWarBlockedForAi`, `main.ts:23739`, blokuje dołączenie AI przed turą 40). Oczekiwania z webu: relacja sojusznik-gracz = wojna (w obu kierunkach); karta `war-{tura}-{sojusznik}-0` z tytułem `owner{sojusznik} wypowiedziało wojnę` (`recordWarDeclarationEvent(ally, me)`, `main.ts:23817`), jedna; P5 `pomoc_sojusznikowi_realna` dla sojusznika, bez N4; druga strona (ofiara) w wojnie z graczem; sojusz ofiara-sojusznik przeżywa. Warunki honoru (`aiHonorsAllianceWarObligation`, `main.ts:23769-23787`): zaufanie sojusznik→ofiara 60 (requesting party = ofiara, bo `must == attacker`), siła sojusznika = siła gracza (stosunek 1.0 ≥ 0.75). Test pierwotnie failował na pierwszej asercji (sojusznik nie dołączał), przyczyny: próg zaufania liczony do ofiary, nie do gracza, i bramka R1 przed turą 40. Oba naprawione w teście, nie w kodzie.

Test zagnieżdżonego zapisu (pkt 11): po turze 1 kontakt jest w obu zbiorach w kształcie `[[0,[id]]]` (web `main.ts:37305-37314`); po `advance_turn` (tura 2) zostaje w obu zbiorach i w zapisie zagnieżdżonym; `WarTurnInputs::from_playable` na stanie przed turą 2 (faza wojny) widzi kontakt; `declare_war` po turze się udaje.

Test klienta (pkt 2): `odczyt_w_trakcie_bitwy` przeszedł po poprawce oczekiwania (jak `p4_save_load_bridge.rs`). Cały `rust-port/client` zielony.

TESTY (wszystko na stanie roboczym, przed commitem; ponowić po commicie nie trzeba, nie zmieniono kodu po biegach):
- `cargo +1.100.1 test --locked --no-fail-fast` (`rust-port/engine`, CARGO_BUILD_JOBS=2): 53 bloki wyników, **5850 passed, 0 failed, 8 ignored**, EXIT 0. W tym `ally_of_victim_joins_war_with_player_in_game` ok, `nested_contact_save_survives_turn_and_war_phase_reads_it` ok, `ally_of_victim_refusing_breaks_alliance_in_game` ok.
- `cargo +1.100.1 test --locked --no-fail-fast` (`rust-port/client`): 8 binarek testowych + unit, **293 passed, 0 failed**, EXIT 0 (`odczyt_w_trakcie_bitwy` ok). Wobec r2 (292 passed, 1 failed) różnica = naprawiony test.
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings`: engine EXIT 0; client EXIT 0.
- `cargo +1.100.1 fmt --check`: engine EXIT 0; client EXIT 0.
- `cargo +1.88.0 check --locked`: engine (lib) EXIT 0; `cargo +1.88.0 check --locked --all-targets`: client EXIT 0 (MSRV 1.88.0 z dyspozycji).
- `cargo +1.100.1 check --locked --lib` (`src-tauri`): EXIT 0.
- `node tools/i18n/check-new-code-en.mjs --base 525a32157 --mode error`: 0 trafień, 0 ostrzeżeń (po poprawce komunikatów na stanie roboczym sprawdzone przez `bramki-przed-push`, krok `i18n-kod-en`: zielony).
- `node tools/bramki-przed-push.mjs --base 525a32157 --cel-cargo <.target>`: EXIT 2 (NIEPEŁNY). Zielone: bramki-testy, web-pins-testy, web-compare-pin-testy, git-diff-check, i18n-kod-en, i18n-kod-en-testy, cargo-locked, msrv-spojnosc, cargo-lock-wersje, rust-lint-coverage, rust-testy-po-lint, web-compare-high-straznik, web-compare-high-testy, web-compare-podsumowanie-skrypt, web-compare-podsumowanie-testy, bridge-contract-engine, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-inputs-clippy. NIE SPRAWDZONO: actionlint (brak narzędzia lokalnie). NIE URUCHOMIONO (długie, bez `--pelne`): frontend-v2-testy-node, bridge-contract-cjs, engine-clippy (osobno: EXIT 0), engine-testy (osobno: zielone), client-testy (osobno: zielone), client-clippy (osobno: EXIT 0), i18n-testy, src-tauri-clippy; CI-only: frontend-v2.yml, rust-engine.yml, tauri-gpu3d.yml, tauri-windows.yml, msrv.yml, tauri-windows-check.yml.
- Nie uruchomiono w tej rundzie: testy frontu i bridge-contract-cjs (brak zmian w TS i w JSON mostu w tej sesji).
- Mutacje: nie wykonano nowych (poprzednie mutacje r2/r3 bez zmian).
- Generator `tests/suites/generate.py`: nie trzeba (brak nowego pliku testowego; `suite_guard` zielony w biegu silnika).

BLOKADY:
1. [PUNKT 4 NIE ZAMKNIĘTY, odstępstwo od polecenia "dodaj"] Brakująca chwila: w porcie nie ma odświeżenia kontaktów po walkach w fazie AI ani po uszkodzeniach w trakcie tury (web: 34168, 38616, 39144; `main.ts`). Port odświeża tylko raz, na końcu `advance_turn` (`playable.rs:2978`). Różnica: właściciel, który wszedł w widzenie gracza w środku tury (np. walka) i wyszedł z niego przed końcem tury, nie trafia do kontaktów w porcie, a w webie trafia. Nie dodano odświeżenia, bo faza AI wykonuje się jednym wywołaniem `ai_turn_exec::run_ai_phase_session(&mut state)` bez `PlayableFogSession`, a odświeżenie wymaga sesji widzenia; wpięcie wymaga zmiany egzekutora AI (poza zakresem tej rundy, bez testu). Nie zmierzono częstości. Decyzja FC/orkiestratora: przyjąć jako ograniczenie z opisem albo zlecić osobny temat. Szczegóły: `18a-refreshfog-r3.md`, sekcja 3.3.
2. [korekta testu odmowy] `ally_of_victim_refusing_breaks_alliance_in_game` działa przed turą 40, więc odmowę wywołuje bramka R1 (`interCivWarBlockedForAi`, `main.ts:23739`), nie `aiHonorsAllianceWarObligation`. Web liczy to jako odmowę (`finalizeAllianceObligationRefusals` obejmuje każdego zobowiązanego sojusznika, który nie dołączył), więc asercje są zgodne z webem, ale gałęzi honoru (odmowa z powodu progu siły lub zaufania) test w grze nie ćwiczy. Do decyzji FC, czy dopisać test honoru.
3. actionlint: brak narzędzia lokalnie (bramka NIE SPRAWDZONO). Poza zakresem tematu (CI).
4. Bramki długie z skryptu nie uruchomione (lista w TESTY); engine/client testy, clippy i fmt uruchomiono osobno i są zielone.
5. Zgłoszone wcześniej poza tematem (bez zmian): `diplo_list_view.rs` (D3-55), `from_playable` `is_barbarian: false`, kształt zapisu kontaktów dla D3.

RUNDY: 3/5 (ta sesja to nadal runda 3; bez zużycia kolejnej rundy).

NASTĘPNY KROK:
1. Evaluator i Final Control: ocena BLOKADY 1 (przyjąć jako ograniczenie albo zlecić temat), BLOKADY 2 (gałąź honoru), i zatwierdzenie wyniku.
2. Orkiestrator: integracja dopiero po Final Control; bez deployu i pusha.

DEPLOY/PUSH: NIE WYKONANO

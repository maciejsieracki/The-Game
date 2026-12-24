STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-DYPLOMACJA-LISTA-DTO-20261224 (D3 poz. 28, DYPLOMACJA-LISTA-DTO)
GOAL: Front dostaje z silnika, dla aktywnego fotela, listę poznanych państw z progiem relacji, zaufaniem i respektem w obie strony oraz danymi linii listy, z wartościami jak w webie; czego silnik nie zna, jest nazwane w `gaps`.
ZMIANY/COMMIT: commit na gałęzi `claude-wip/d3-dyplo` w worktree `/tmp/claude-0/s/895838939024/scratchpad/wt-dyplo` (SHA w polu `commit` wyniku; baza 2242ee736 = dispatch, 2a0ed88a5 = wip + D3-27). Allowlista zachowana; bez `git add -A`; bez `gra/`, `diplomacy*.rs`, `playable.rs`, `save_load.rs`, `render_frame.rs`, `owners.rs`, `units.rs`, `src-tauri/src/**`, `ui/**`, `main.ts`, `WERSJE.md`.
  Nowe pliki:
  - rust-port/view-model/src/diplo_list.rs (DTO `DiploListDto`/`DiploListEntryDto`, stałe luk, `validate_diplo_list`), eksport w lib.rs
  - rust-port/view-model/tests/diplo_list_dto.rs (13 testów kontraktu JSON i walidacji)
  - rust-port/engine/src/domain/diplo_list_view.rs (`diplo_list_dto(state, viewer)`, `normalize_kolor_hex`, `display_tier`, `round_zaufanie`, `treaty_wire_name`), wpis w domain/mod.rs
  - rust-port/engine/tests/diplo_list_view.rs (11 testów zachowania na stanie sesji)
  - rust-port/engine/tests/diplo_list_web_vectors.rs (wektory z webu: 792 progi, 10 zaufań, 3 przypadki partnerów, 10 kolorów)
  - rust-port/engine/tests/diplo_list_gen_web_vectors.mjs (generator wektorów z KODU WEBA, `git show 07d2fbd72`, transpilacja TS)
  - src-tauri/frontend-v2/src/controller/diploList.ts (dekoder, formatowanie linii i etykiet jak web, porządek listy, wiersze relacji)
  - src-tauri/frontend-v2/src/controller/diploList.test.mjs (20 testów, w tym porównanie luk z plikiem Rust i wektory webu)
  Zmienione pliki (addytywnie):
  - rust-port/engine/src/bridge.rs: `EngineCommand::GetDiploList` (kind `get_diplo_list`), pole odpowiedzi `diplo_list`, metoda adaptera `diplo_list` (+ sesja i mock), gałąź dispatchu „tylko odczyt”, 3 testy w module testów mostu. Wymuszone przez kompilator i konieczne: `diplo_list: None,` w 11 literałach `BridgeResponse` i w dwóch dopasowaniach `match` (ten sam wzorzec co `turn_events`).
  - rust-port/engine/tests/bridge_contract.rs: dopisanie `get_diplo_list` do `COMMAND_KINDS` (typ tablicy 27 → 28), indeksu 27 i listy próbek.
  - src-tauri/frontend-v2/src/controller/bridgeTypes.ts (kind, `diploList?`, typy wpisu, builder `getDiploList`), bridgeTypes.typetest.ts (kind, count 26, typy wpisu), commands.ts (pole `diploList?`, import).
  - src-tauri/frontend-v2/src/controller/turnEvents.test.mjs: TYLKO test zgodności luk z `KNOWN_TURN_EVENTS_GAPS` w turn_events.rs (kryterium 10, uwaga Final Control D3-27).
  Dokument: dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-DYPLOMACJA-LISTA-DTO-20261224/10-operator-r1.md.

## NAJPIERW: tabela pól wpisu i podsumowania (kryterium 1)

Źródła webu @ 07d2fbd72: `gra/src/ui/diploListHud.ts` (`diploListEntryFromRelation` ok. 500–560), `gra/src/main.ts` (`buildPlayerDiploRelations` 8319, `buildPlayerDiploListEntries` 8365, `buildDiploPairSummaryData` 8402, `isActiveDiploOwner` 8303, `hasAllianceDealBetween` 22649, `civKolorHexFn` 4070), `gra/src/game/diplomacy-display.ts` (`formatDiploCivListLines` 701, `treatyDisplayLabel` 358, `activeTreatyLabelsForPair` 381), `gra/src/game/diplomacy.ts` (`relationTierDisplay` 1550), `gra/src/game/diplomacy-pair-summary.ts` (`warPartnerIdsForOwner`, `dealPartnerIdsForOwner`), `gra/src/game/civ-visual.ts` (`civColorHex` 34), `gra/src/ui/diplomacyPanel.ts` (`TIER_LABEL` 110, `tierLabel` 137).
Port: `rust-port/engine/src/domain/diplo_list_view.rs` i `rust-port/view-model/src/diplo_list.rs`.

| # | Pole listy / podsumowania | Linia i reguła webu | Stan w porcie | Status |
|---|---|---|---|---|
| 1 | `id` (`String(ownerId)`) | `diploListEntryFromRelation`, `ownerId` | `owner_id: u64` (`PlayerId`) | PODAJE |
| 2 | `name` | `rel.civ = ownerDiploLabel(otherId)`, `main.ts:8350` / `10500` | etykieta z cache `state.owner_labels[].label` (`playable_owner_labels.rs`); brak etykiety = wpis pominięty | PODAJE (brak → luka `brakEtykietyWlasciciela`) |
| 3 | `isCityState` | `isOwnerClusterCityState` (klaster, typ, `cities`) | `owner_labels[].is_city_state` z klastra i typu; flaga `startCityState` miast nie jest w stanie; w JSON pominięte, gdy `false` | LUKA `flagaMiastaPanstwaStartowa` (klaster i typ: PODAJE) |
| 4 | `kolorHex` (nazwa w kolorze) | `civKolorHexFn` = `civColorHex` (`civ-visual.ts:34`): poprawny `kolorHex` z civs.json, znormalizowany; inaczej paleta zapasowa | `kolor_hex` z `data/civilizations.rs` (`normalize_kolor_hex`, wektory 10/10 zgodne); pominięte bez poprawnego koloru | PODAJE; paleta zapasowa = LUKA `kolorZapasowy` |
| 5 | Linia meta: kultura · epoka | `formatDiploCivListLines.metaLine`; `civCultureLabelForKey` (`main.ts:8330`), `epochLabelForOwner` (`main.ts:8333`) | brak funkcji etykiety kultury dla właściciela (wzorzec `culture_label|cultureLabel|civCultureLabel` w engine: tylko parametr `owner_culture_label` w `resource_access.rs`); epoka właściciela nie jest w DTO (kandydat D3-30) | LUKA `etykietaKultury`, `etykietaEpoki` |
| 6 | „Obywatele: N” | `theirPopulation` = suma `cities.population` właściciela (`main.ts:8331`), `Math.floor` we froncie | `population: u64` (suma `PlayableCity.population`) | PODAJE |
| 7 | „Armia: N” | `theirArmyCount` = liczba jednostek właściciela (`main.ts:8332`) | `army_count: u64` | PODAJE |
| 8 | „Rekruci: a / b jedn.” | `theirRecruitsUnits/Max` = `diploListRecruitUnitsForOwner` (`main.ts:8337`) | funkcja nie jest w tej postaci portowana; klocki są w porcie (`domain/recruitment.rs`, `epoka_manpower_row`, parametry manpower w `data/derived.rs`) — kandydat | LUKA `rekruciRozmowcy` (luka DTO, nie brak danych w silniku) |
| 9 | „Ich respekt: N” | `theirRespektTowardPlayer = computeRespekt(potęga_rozmówcy, potęga_gracza)` (`main.ts:8340`, `diplomacy.ts:1681`) | port trzyma jedną wartość `Relation::respect` dla pary (`domain/diplomacy.rs:112-118`); wartości listy webu są wyprowadzane z potęgi, więc nie są to te same liczby; funkcje potęgi nie są w tym DTO | LUKA `respektKierunkowy` |
| 10 | „Nasz respekt: N” | `ourRespektTowardThem` = `objectiveRespektPctTowardEffective` (`main.ts:8331`) | jak wyżej | LUKA `respektKierunkowy` |
| 11 | „Zaufanie: N” | `Math.round(Math.max(0, Math.min(100, zaufanie)))` (`main.ts:8326`) | `zaufanie: i64`, `round_zaufanie` (wektory 10/10 zgodne) | PODAJE |
| 12 | „Relacja: <tier>” | `relationTierDisplay(rel, hasAllianceDealBetween)` (`diplomacy.ts:1550`, `main.ts:8350`); etykieta `tierLabel` | `tier: u8` = `display_tier(relation_tier(...))` (792 wektory zgodne); etykieta we froncie | PODAJE |
| 13 | Chipy traktatów | `activeTreatyLabelsForPair` → `treatyDisplayLabel` (`diplomacy-display.ts:358`) | `treatyKinds` (nazwy wire, kolejność `deals`, tylko aktywne); etykiety we froncie (9/9 zgodne) | PODAJE |
| 14 | Wiersz „Wojny” | `diploPairPartnerNames(ownerId).wars` ← `warPartnerIdsForOwner` z `isVisiblePartner` | `war_partner_ids` (widoczni: fotel lub kontakt+aktywny) | PODAJE (zbiór; kolejność LUKA `kolejnoscPartnerow`) |
| 15 | Wiersz „Sojusze” | `dealPartnerIdsForOwner(..., 'sojusz')` (ALLIANCE_KINDS) | `alliance_partner_ids` | PODAJE |
| 16 | Wiersz „Handel” | `dealPartnerIdsForOwner(..., 'handel')` (TRADE_KINDS: umowa_handlowa, umowa_szlakow, umowa_wymiany) | `trade_partner_ids` | PODAJE |
| 17 | Gracz jako partner („Ty”) | `isPlayer` = `isMe` | id fotela w `viewerOwnerId`; „Ty” we froncie (`formatRelationRow`) | PODAJE |
| 18 | Karta „Twoje państwo” (góra listy) | `buildPlayerDiploSummary` (`main.ts:9440`): nazwa, kultura, epoka, Moc, ranking, Obywatele, Armia, Rekruci, Wiarygodność | brak w DTO (moc i ranking nie są w tym kroku) | LUKA `podsumowanieGracza` |

Wiersze pomocnicze: „Wiarygodność” i „agresor” nie są w liniach karty obcej cywilizacji (tylko w podsumowaniu gracza i audiencji) — poza zakresem listy.

## Kto trafia na listę i w jakiej kolejności (kryterium 1, druga część)

| Kategoria | Web @ 07d2fbd72 | Port | Status |
|---|---|---|---|
| Kontakt (poznana cywilizacja) | `getDiplomaticContacts()` = zbiór `diplomaticallyDiscoveredOwners` (`main.ts:22523`) | czyta tylko klucz `war.opaque["diplomaticallyDiscoveredOwners"]` (ten sam klucz co `turn_war_pipeline.rs:231-235`). Brak klucza = PUSTA lista. Port nie odkrywa kontaktów (`ai_turn_core.rs:26`, `brake_inputs.rs:168-172`) | LUKA `kontaktyDyplomatyczne`. Nie ujawniam „wszystkich państw” (kryterium 4) |
| Własny fotel | `isActiveDiploOwner`: `isMe` → nie | pominięty | PODAJE |
| Miasta-państwa | na liście, flaga `isCityState`, sortowane za cywilizacjami | na liście z flagą; porządek we froncie | PODAJE |
| Barbarzyńcy | `isBarbarian` (BARBARIAN_OWNER_ID = -1) → nie | brak wykluczenia regułą (port nie ma osobnego id barbarzyńców w tej liście) | LUKA `barbarzyncy` |
| Wyeliminowani | `eliminatedOwners` → nie | brak zbioru; zarejestrowany właściciel AI w planie startu zostaje aktywny, niezarejestrowany wymaga miasta lub jednostki | LUKA `eliminacjaWlascicieli` |
| Bez etykiety | `ownerDiploLabel` zawsze podaje nazwę | pomijany (nie ma czego pokazać) | LUKA `brakEtykietyWlasciciela` |
| Kolejność | `buildPlayerDiploRelations`: sort `localeCompare('pl')`, potem `compareDiploListEntries` (`diploListHud.ts:60`): miasta-państwa na końcu, potem nazwa `pl` | DTO: rosnąco po `ownerId`; front: `compareDiploListEntries` (wektor 7/7 zgodny) | PODAJE |
| Partnerzy (wojna/sojusz/handel) | `isVisiblePartner` = `isMe || (isActiveDiploOwner && kontakt)` | identyczny predykat | PODAJE (kolejność LUKA `kolejnoscPartnerow`) |

## Decyzja tajności (kryterium 4)

Port nie odkrywa kontaktów. Lista czyta wyłącznie kontakty zapisane w `war.opaque`. Gdy klucza nie ma, lista jest pusta, a luka `kontaktyDyplomatyczne` jest w `gaps`. Pusta lista nie jest więc dowodem braku kontaktów. Wybór nie ujawnia więcej niż web. Gdyby właściciel chciał zachowania „wszystkie państwa z etykietą”, to byłaby decyzja produktowa. Nie zgłaszam jej jako wariantu do rozstrzygnięcia.

## Respekt, kierunek (kryterium 5)

Port trzyma jedną wartość `Relation::respect` dla pary (`CivilizationPair`), więc nie ma stanu asymetrycznego. Web wyprowadza oba respekty z potęgi (`computeRespekt`), a nie z zapisanej wartości. Test kierunku nie jest możliwy na tym stanie, więc luka `respektKierunkowy` jest nazwana. Pole nie jest w DTO i nie jest zerowane. Próg relacji, zaufanie i wojnę/sojusz bierze się z istniejących funkcji silnika (`relation_tier`, `Relation::trust`, `DiplomacyParams::default()`).

## Korekta w trakcie pracy

Pierwotnie luka `kolorCywilizacji` twierdziła, że silnik nie niesie koloru. Szukanie wzorcem `kolor_hex|kolorHex` pokazało, że `data/civilizations.rs` ma `kolor_hex` z civs.json. Kolor wszedł więc do DTO jako pole opcjonalne (`kolorHex`, `normalize_kolor_hex` zgodne z `civColorHex`). Luka została zawężona do palety zapasowej (`kolorZapasowy`).

## TESTY (kryteria 6–10)

PRZED = baza 2242ee736 (ten sam kod co 2a0ed88a5 w obszarze rust-port), mierzone w archiwum `git archive` (ten sam Cargo.lock). PO = gałąź po zmianach. Tam, gdzie PRZED nie było mierzone w tym przebiegu, jest to napisane wprost.

| Bramka | PRZED | PO |
|---|---|---|
| view-model `cargo test` | 147 passed, 0 failed | 160 passed, 0 failed (+13 `diplo_list_dto`) |
| view-model `cargo clippy --all-targets -D warnings` | nie mierzono osobno | rc=0 |
| view-model `cargo fmt --check` | nie mierzono | ok |
| engine `cargo test --lib` | 243 passed, 0 failed | 243 passed, 0 failed (moduł mostu nie jest w lib, nowe testy mostu idą przez binarki integracyjne) |
| engine integracja (bridge_contract, city_panel_web_vectors, r3d_sejw_stan_3d, turn_events_web_vectors, unit_card_web_vectors) | 60 / 2 / 36 / 8 / 3 = 109 passed | 63 / 2 / 39 / 8 / 3 = 115 passed (+3 bridge w bridge_contract, +3 w r3d_sejw) |
| engine nowe: diplo_list_view, diplo_list_web_vectors | — | 11 passed; 4 passed (tier 792, zaufanie 10, partnerzy 3 przypadki, kolor 10) |
| engine `cargo clippy --all-targets -D warnings` | nie mierzono osobno | rc=0 (po poprawce doc-listy w bridge.rs) |
| engine `cargo fmt --check` | nie mierzono | ok |
| client `cargo check --all-targets` | nie mierzono | rc=0 |
| src-tauri `cargo check --lib` | nie mierzono | rc=0 |
| front `tsc --noEmit` | nie mierzono w tym przebiegu | rc=0 |
| front `npm run check` | nie mierzono w tym przebiegu | rc=0 (wszystkie 7 skryptów weryfikacji) |
| front `node --test` (60 plików `*.test.mjs` z src i tools) | nie mierzono w tym przebiegu | 539 testów: 538 pass, 0 fail, 1 skipped (istniejący `measurement: one refresh on the largest map`, on-demand) |
| `git diff --check` | — | rc=0 |

Wektory z webu (kryteria 6): `diplo_list_gen_web_vectors.mjs` wykonuje na pinie 07d2fbd72: `relationTierDisplay` (792 punkty siatki: 4 statusy × 11 zaufań × 9 respektów × sojusz tak/nie; obejmuje granice 30/60/130 i wojnę), `warPartnerIdsForOwner`/`dealPartnerIdsForOwner` (3 przypadki: wojny i sojusz, widoczność odcina niewidocznego, NAP i handel), `formatDiploCivListLines` (3 przypadki), `treatyDisplayLabel` (9), `compareDiploListEntries` (7), `civColorHex` (10 wejść). Żadna liczba nie została wpisana ręcznie. Kolejność partnerów porównywana jako zbiór (luka `kolejnoscPartnerow`). Wektory wysłane do Rust i do frontu zapisane jako tabele; generator w repo.

Test przez most, dwa fotele (kryterium 7): `diplo_list_follows_the_active_seat` — fotel 1 i 2 dostają różne `viewerOwnerId` i różne perspektywy; `handle_answers_the_diplo_list_read_only` — brak zdarzeń, stan bez zmian, `turnEvents` nieobecne.

Mutacje (kryterium 8). Każda: kopia pliku → mutacja → test → przywrócenie z kopii, z `cmp` po przywróceniu (wszystkie pięć potwierdzone):

| Mutacja | Plik | Wynik (czerwone testy) |
|---|---|---|
| M1 zły próg: tier 4 bez sojuszu → 4 zamiast 3 | diplo_list_view.rs (`display_tier`) | `high_score_without_alliance_deal_shows_tier_three`; `tier_matches_the_web_on_every_vector` |
| M2 widoczność bez kontaktu (usunięty warunek kontaktu) | diplo_list_view.rs (`visible`) | `war_partners_are_visible_ones_only`; `partner_lists_match_the_web_on_every_vector` |
| M3 zaufanie `Math.floor` zamiast `Math.round` (front) | diploList.ts | `formatDiploCivListLines daje wartości jak web` (web: 44.6 → 45) |
| M4 usunięta luka z `KNOWN_DIPLO_LIST_GAPS` (tablica [&str; 10]) | view-model diplo_list.rs | czerwone na kompilacji testu `diplo_list_dto` (E0432, nazwy z `civ_view_model` nieobecne w wariancie mutanta; przyczyny w wariancie nie badałem dalej, pełny log w scratchpad/dyplo-logs/mutfull-M4-usunieta-luka-kolejnosc.log); osobno, ręcznym przebiegiem bez cargo: test parzystości luk we froncie czerwony po usunięciu ostatniej luki z listy Rust (`not ok 1 - lista luk jest zgodna…`) |
| M5 kolor: trzy cyfry bez podwojenia | diplo_list_view.rs (`normalize_kolor_hex`) | `kolor_matches_the_web_on_every_vector` |

Zamiana stron respektu (z dispatchu): nie da się przeprowadzić, bo port nie ma kierunkowego respektu (luka `respektKierunkowy`).

Zgodność luk (kryterium 10): `diploList.test.mjs` czyta `rust-port/view-model/src/diplo_list.rs` i porównuje `KNOWN_DIPLO_LIST_GAPS` z frontem (nazwy i kolejność). `turnEvents.test.mjs` robi to samo dla `KNOWN_TURN_EVENTS_GAPS` z `turn_events.rs` (dodany test z kryterium 10 dla listy D3-27).

## Kryteria końca (PRAWDA/FAŁSZ)

1. PRAWDA: tabela NAJPIERW w raporcie (powyżej, 18 pól i kategorii kwalifikacji).
2. PRAWDA: jedna komenda odczytu (`GetDiploList`), DTO w view-model, stan bez zmian (test), kontrakt addytywny (`CONTRACT_VERSION` bez zmian).
3. PRAWDA: DTO niesie liczby i identyfikatory, formatowanie linii i etykiet we froncie (kopia reguł webu, testy na wektorach), pole bez danych pominięte w JSON i we froncie (`lineInputFromEntry` nie daje respektu i kultury).
4. PRAWDA: brak odkrywania kontaktów → pusta lista, luka `kontaktyDyplomatyczne` (decyzja opisana wyżej).
5. CZĘŚCIOWO (nazwana luka): próg i zaufanie z silnika; kierunek respektu = luka `respektKierunkowy`.
6. PRAWDA: wektory z kodu weba na pinie, z generatora w repo (progi, wojna, sojusz, miasto-państwo, widoczność, kolejność). Miasto-państwo: `isOwnerClusterCityState` jest w generatorze (9 wektorów, pole `cityState`, test `city_state_flag_matches_the_web_on_every_vector`); przypadek tylko-`startCityState` jest przypięty jako luka `flagaMiastaPanstwaStartowa` (test `the_port_city_state_divergence_is_only_the_named_start_city_flag_gap`).
7. PRAWDA: test przez most `diplo_list_follows_the_active_seat` sprawdza pole `warPartnerIds` wpisu właściciela 3: fotel 1 dostaje `[1, 2]`, fotel 2 dostaje `[2]`; fotel 2 nie jest wpisany sam do siebie.
8. PRAWDA: pięć mutacji czerwonych (M1–M5, w tym kompilacyjna M4 i parzystość frontu osobno).
9. PRAWDA: dekoder i typ we froncie z testem; HUD nie jest podłączony.
10. PRAWDA: test zgodności luk listy dyplomacji i listy D3-27 z plikami Rust; test zgodności listy rodzajów traktatów (`DIPLO_LIST_TREATY_KINDS` vs `DIPLO_TREATY_KINDS`).

## BLOKADY / LUKI (jawna lista, `gaps` odpowiedzi)

Nazwy w odpowiedzi `gaps` (wszystkie 12, w tej kolejności): `kontaktyDyplomatyczne`, `respektKierunkowy`, `etykietaKultury`, `etykietaEpoki`, `rekruciRozmowcy`, `kolorZapasowy`, `barbarzyncy`, `eliminacjaWlascicieli`, `podsumowanieGracza`, `brakEtykietyWlasciciela`, `kolejnoscPartnerow`, `flagaMiastaPanstwaStartowa`. Zmiany po obronie rundy 1: zob. `12-obrona-r1.md`.

Kandydaci do następnych kroków (nie blokują tego tematu): `rekruciRozmowcy` (klocki w `recruitment.rs`, manpower), `etykietaEpoki` (kandydat D3-30 EPOKA-GRACZA-DTO), `respektKierunkowy` (wymaga portu potęgi `objectivePowerForOwnerEffective` i `computeRespekt`), `etykietaKultury` (`civCultureLabelForKey`), `kolorZapasowy` (paleta web), `eliminacjaWlascicieli` (zbiór eliminacji w stanie), `barbarzyncy` (id barbarzyńców w stanie).

Nie mierzono w tym przebiegu (PRZED): clippy/fmt/check/tsc/npm check/node test przed zmianą; opisane w tabeli. Nie wykonano natywnej aplikacji Tauri (zgodnie z dispatchem).

Pozostaje do rozstrzygnięcia przez właściciela tylko jedno: czy lista ma odkrywać kontakty w sesji (dziś: nie, pusta lista). To nie jest zmiana tego tematu.

## RUNDY

1/5 (runda 1, bez FAIL). Brak zarzutów do obrony.

## NASTĘPNY KROK

Evaluator (runda 1), potem Final Control, potem integracja orkiestratora. Deploy i push wymagają osobnej autoryzacji po READY_FOR_DEPLOY.

## DEPLOY/PUSH: NIE WYKONANO

Bez pushu, merge, PR i deployu. Bez uruchamiania natywnej aplikacji. `.target` usunięty po bramkach. `src-tauri/frontend-v2/node_modules` (ignorowane przez git) zostawione do kolejnej rundy.

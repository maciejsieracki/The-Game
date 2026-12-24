# 17 — FINAL CONTROL, runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-DYPLOMACJA-LISTA-DTO-20261224
GOAL: Front dostaje z silnika, dla aktywnego fotela, listę poznanych państw z progiem relacji, zaufaniem i respektem w obie strony oraz danymi linii listy, z wartościami jak w webie; czego silnik nie zna, jest nazwane w `gaps`.

## Zakres kontroli

- Badany stan: 03d4a1364316c6f327b0b85bbc7175ad69b98072 (claude-wip/d3-dyplo), świeży worktree detached, usunięty po kontroli.
- Baza: 2a0ed88a5 (merge-base = baza). Zmiana: 20 plików, +3467 / −4.
- Allowlista: kod i testy w allowliście. Poza nią tylko katalog runs tematu (dispatch, raporty operatora i evaluatora). Katalogu raportów nie czytałem zgodnie z zadaniem; dispatch odczytany przez `git show`.
- Usunięte linie w istniejących plikach (wszystkie wymuszone dodaniem nowej komendy lub przepakowaniem importu, bez zmiany znaczenia):
  - `bridge.rs`: rozbicie importu `civ_view_model` (dopisany `DiploListDto`).
  - `bridge_contract.rs`: rozmiar tablicy `COMMAND_KINDS` 27 → 28 oraz dopisany wpis.
  - `bridgeTypes.typetest.ts`: `_TwentyFiveKinds` → `_TwentySixKinds` (licznik 25 → 26).
- `gra/`, `WERSJE.md`, `playbook.json`: bez zmian.
- `git diff --check`: exit 0.
- `git fetch origin` wykonany (aktualizacja referencji zdalnych). `git merge-tree --write-tree HEAD origin/rust-port-wip/civ3-claude-20261220` (origin = b059d1f6a): exit 0, bez konfliktów.
- Nie zmieniałem kodu ani nie commitowałem. Mutacje wykonane na kopiach i przywrócone; `git status` czysty.

## Bramki (wynik na 03d4a1364)

| Bramka | Wynik |
|---|---|
| engine `cargo test --lib` | exit 0, 243 passed |
| engine `cargo test --test diplo_list_view --test diplo_list_web_vectors --test bridge_contract --test turn_events_web_vectors --test city_panel_web_vectors --test unit_card_web_vectors --test r3d_sejw_stan_3d` | exit 0 (bridge_contract 63, diplo_list_view 11, diplo_list_web_vectors 6, city_panel_web_vectors 2) |
| view-model `cargo test` | exit 0 (diplo_list_dto w zestawie) |
| `cargo clippy --all-targets -- -D warnings` (engine, view-model) | exit 0, 0 ostrzeżeń |
| `cargo fmt --check` (engine, view-model) | exit 0 |
| client `cargo check --all-targets` | exit 0 |
| src-tauri `cargo check --lib` | exit 0 |
| frontend `tsc --noEmit` | exit 0 |
| frontend `npm run check` | exit 0 |
| frontend `node --test` (60 plików `*.test.mjs` w src i tools) | 540 testów: 539 pass, 0 fail, 1 skipped (pomiar on demand, poza tematem) |
| `git diff --check` | exit 0 |
| `git merge-tree` z origin | exit 0 |

Wynik „PRZED” (baza 2a0ed88a5) nie został odtworzony. Nowe testy nie istnieją w bazie, a pełny przebieg bramek na bazie nie był konieczny do orzeczenia.

## Kryteria końca (K1) — pomiar na 03d4a1364

| # | Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|---|
| 1 | Tabela „NAJPIERW” w raporcie | Nie mierzalne: tabela jest w raporcie operatora w katalogu runs, którego FC nie czyta (zakaz zadania). Kod wskazuje `10-operator-r1.md`; treści nie weryfikowano. | NIE MIERZALNE (osobno, patrz BLOKADY) |
| 2 | Jedna komenda odczytu w moście, DTO w view-model, stan bez zmian, kontrakt addytywny | `grep GetDiploList bridge.rs`: jeden wariant (l. 149). DTO w `rust-port/view-model/src/diplo_list.rs`. Test `handle_answers_the_diplo_list_read_only` w `--lib` (243 passed). `CONTRACT_VERSION: u16 = 1` bez zmian (bridge.rs:23). `COMMAND_KINDS` 27 → 28. | spełnione |
| 3 | DTO liczby i identyfikatory; formatowanie linii we froncie; bez drugiej kopii reguł i tekstów w Ruście; pole bez danych pominięte | Grep po nowych plikach Rust na teksty linii (`Obywatele`, `Zaufanie`, `Relacja`, `Wojna`, `Sojusz`, `Pakt` itd.): brak tekstów UI (tylko komentarze i wartości wire). Linie formatuje `controller/diploList.ts`. Pola opcjonalne `isCityState`, `kolorHex`, `treatyKinds` są pomijane (test `json_omits_absent_optional_fields_and_keeps_zero_population` i `kolor_is_omitted_when_absent_and_checked_when_present`). Uwaga N1 (etykieta `name`). | spełnione |
| 4 | Tajność: bez kontaktów nie pokazywać wszystkich państw | `grep -rn diplomaticallyDiscoveredOwners rust-port`: w silniku wyłącznie odczyty (`turn_war_pipeline.rs:231-234`, `war_turn_state.rs:97`) i testy; brak zapisu klucza. Test `without_discovered_contacts_the_list_is_empty_not_everyone`: zielony. Luka `kontaktyDyplomatyczne` nazwana. | spełnione |
| 5 | Próg, zaufanie, respekt z silnika; kierunek respektu sprawdzony albo nazwana luka | Próg: `relation_tier` z `DiplomacyParams::default()`; web `progMinimalnyRelacja` 30 i `progSojuszRelacja` 130 zgodne z `gra/data/diplomacy.json` @ 07d2fbd72. Zaufanie: `round_zaufanie`, granice 0.5→1, 99.5→100, −5→0 (test wektorowy). Respekt: DTO nie niesie respektu, luka `respektKierunkowy` nazwana. Sprawdzono: brak `computeRespekt` w Rust (`grep -rni computeRespekt\|compute_respekt` = 0); `objective_power_for_owner` (brake_power.rs:298) nie ma zbierania danych ze stanu, więc luka jest uzasadniona. | spełnione przez nazwaną lukę |
| 6 | Test z wektorami z kodu weba na pinie (generator, `git show`) | `node rust-port/engine/tests/diplo_list_gen_web_vectors.mjs` (pin 07d2fbd72): exit 0, źródło wyłącznie przez `git show`. Porównanie mechaniczne: progi 792/792 identyczne z `WEB_TIERS`; zaufanie 10/10; flaga miasta-państwa 9/9 (właściciel i wynik); partnerzy (`partner_lists_match_the_web_on_every_vector`) zielony; linie i kolejność w `diploList.test.mjs` zgodne z wyjściem generatora. Kolor: 6/10 zgodne; 4 wejścia (`zzz`, pusty, `#12345`, `#abcd`), gdzie web daje paletę zapasową `#ffd54a`, a port `None`: luka `kolorZapasowy` nazwana. | spełnione (z nazwaną luką) |
| 7 | Test przez most, dwa fotele | `diplo_list_follows_the_active_seat` (bridge.rs ~3391), zielony: właściciel 3, partnerzy wojny dla fotela 1 = [1, 2], dla fotela 2 = [2]. | spełnione |
| 8 | Mutacje: zamienione strony respektu, zły próg, usunięta luka; każda czerwieni test | M1 zły próg (`diplo_list_view.rs:144`, 3 → 2): `high_score_without_alliance_deal_shows_tier_three` FAILED, exit 101. M2 zamiana stron respektu: w silniku nie ma pola respektu do zamiany (niemierzalne, patrz K5); odpowiednik na froncie (zamiana `Ich respekt`/`Nasz respekt` w `formatDiploCivListLines`): `formatDiploCivListLines daje wartości jak web` FAILED (20 pass, 1 fail). M3 usunięta luka: Rust bez `GAP_KONTAKTY` w `KNOWN_DIPLO_LIST_GAPS` (tablica [&str; 11]): `cargo test --test diplo_list_dto` nie kompiluje się (lint `unconditional_panic`, `tests/diplo_list_dto.rs:43`), a `diploList.test.mjs` czerwieni test „lista luk jest zgodna”. Front bez `GAP_KONTAKTY` (M3-front): 5 testów FAILED (16 pass, 5 fail). Wszystkie pliki przywrócone; `git status` czysty. | spełnione (M2 w silniku niemierzalne, zastąpione odpowiednikiem frontowym) |
| 9 | Dekoder i typ we froncie z testem; HUD nie podłączony | `diploList.test.mjs` (21 testów, zielone w normalnym przebiegu); `bridgeTypes.typetest.ts` z `_DiploIsCityState`, `_DiploTier`, `_DiploGaps`; `tsc --noEmit` exit 0. `grep` importów `controller/diploList` = tylko własny test; HUD (`ui/`) nie importuje modułu. | spełnione |
| 10 | Test luk front ↔ Rust, także dla luk D3-27 | `diploList.test.mjs` (test „lista luk jest zgodna z KNOWN_DIPLO_LIST_GAPS”) czyta `diplo_list.rs` i czerwieni się przy M3-Rust. `turnEvents.test.mjs` (dopisany test czytający `turn_events.rs`, `assert.equal(rust.length, 21)`) zielony w `node --test`. | spełnione |

## Zarzuty

Brak zarzutów i brak odpowiedzi (dispatch i runda 2: „brak”). Nic do rozstrzygnięcia jako NAPRAW, ODDAL albo DO DECYZJI CZŁOWIEKA.

## Ustalenia FC (uwagi, bez poprawki przed integracją)

- N1. Etykieta `name` w `DiploListEntryDto` pochodzi z istniejącego cache `owner_labels` (`rust-port/engine/src/domain/playable_owner_labels.rs`, wraz z sufiksem „ · miasto-państwo”). Tekst jest w Rust przed tym tematem i nie jest kopiowany przez ten temat, więc kryterium 3 uznaję za spełnione. D2 powinno rozstrzygnąć, czy front ma składać etykietę z bazy i flagi.
- N2. Duplikaty po stronie frontu: `controller/diploList.ts` powtarza `compareDiploListEntries` (`ui/diploListHud.ts:62`), `DIPLO_LIST_RELATION_SHOW_MAX` (`ui/diploListHud.ts:53`), wiersz relacji (`ui/diploListHud.ts:369-380`) i `tierLabel` (`ui/diplomacyPanel.ts:135`). Różnica: `ui/` idzie przez `valueLabel`/i18n, nowa kopia ma teksty na sztywno. Nowa kopia nie jest objęta `verify-pin-copies`. Do konsolidacji przed D2.
- N3. Respekt w obie strony nie jest w DTO (luka `respektKierunkowy`). To zgodne z kryterium 5, ale GOAL wspomina respekt w obie strony. Do decyzji przy D6 (brak `computeRespekt` w Rust).
- N4. Kontakty: jedna wartość dla wszystkich foteli (luka latentna, nazwana w `diplo_list_view.rs`).
- N5. `bridge.rs`: przepakowanie istniejącej linii importu i zmiana rozmiaru tablicy w `bridge_contract.rs` oraz licznika w `bridgeTypes.typetest.ts` są wymuszone dodaniem komendy; bez zmiany symboli. Allowlista mówi „bez zmian istniejących”, więc odnotowuję.
- N6. Pozostałe luki (`etykietaKultury`, `etykietaEpoki`, `rekruciRozmowcy`, `barbarzyncy`, `eliminacjaWlascicieli`, `podsumowanieGracza`, `brakEtykietyWlasciciela`, `kolejnoscPartnerow`, `flagaMiastaPanstwaStartowa`) są nazwane w `KNOWN_DIPLO_LIST_GAPS` i w testach.

## BLOKADY

- K1 pkt 1 (tabela „NAJPIERW”) nie jest mierzalna z tej sesji: wymaga czytania katalogu raportów, którego FC nie czyta.
- Kolumna „PRZED” bramek nie została wykonana (patrz wyżej).
- Brak innych blokad.

## RUNDY

2/5. Werdykt FC: PASS-WITH-NOTES, bez ustaleń do naprawy przed integracją.

## NASTĘPNY KROK

Przekazanie do orkiestratora integracji (READY_FOR_DEPLOY dopiero po integracji). Uwagi N1–N3 zapisać jako ustalenia dla D2 i D6. Operator lub orkiestrator rozstrzyga K1 pkt 1 i kolumnę „PRZED”.

DEPLOY/PUSH: NIE WYKONANO

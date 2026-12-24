# FINAL CONTROL R1: R-CLAUDE-R3D-D3-DYPLOMACJA-LISTA-DTO-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-DYPLOMACJA-LISTA-DTO-20261224 (D3 poz. 28, DYPLOMACJA-LISTA-DTO)
GOAL: front dostaje z silnika dla aktywnego fotela listę poznanych państw z progiem relacji, zaufaniem i respektem oraz danymi linii listy, z wartościami jak w webie; czego silnik nie zna, jest nazwane w `gaps`.
ZMIANY/COMMIT: kontrolowany stan 8d63b6dfd43f4cd97b02f761f100ef3dd54d26b0 (gałąź claude-wip/d3-dyplo, HEAD worktree wt-dyplo). Merge-base z bazą 2a0ed88a5 zgodny z dispatchem. Zakres: 19 plików (git diff --numstat), wszystkie w allowliście dispatchu; poza nią nic (ui/, main.ts, gra/, diplomacy*.rs, playable.rs, src-tauri/src/**, WERSJE.md, playbook.json nietknięte). Ta kontrola nie zmieniła kodu ani nie wykonała commita. Świeży worktree kontrolny usunięto, katalog target usunięto. W wt-dyplo jest nieśledzony plik `11-evaluator-r1.md` (nie mój; nie czytałem).
TESTY: patrz tabela w sekcji 1 (bramki) i sekcja 3 (mutacje). Wszystkie bramki zielone.
BLOKADY: (1) kryterium 1 (tabela „NAJPIERW”) nie zmierzone: zlecenie zabrania czytania katalogu raportów; (2) mutacja „zamienione strony respektu” nie da się wykonać, bo respekt nie jest w DTO (luka `respektKierunkowy`); (3) ustalenia N1-N3 poniżej wymagają korekty dokumentacji i komentarza testu.
RUNDY: 1/5
NASTĘPNY KROK: runda 2 Operatora/Obrony: korekty N1-N3 (wyłącznie dokumentacja i komentarz testu, bez zmiany zachowania), potem ponowna kontrola z tym samym ID. Kryterium 1 sprawdzić przy kontroli z dostępem do tabeli w raporcie operatora.
DEPLOY/PUSH: NIE WYKONANO

## 1. Kryteria końca (K1)

Źródło: dispatch 2242ee736 (10 kryteriów). Dopisków rund w historii git nie ma (plik ma 45 linii, jedna wersja), więc zestaw jest pełny.

| # | kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|---|
| 1 | Tabela „NAJPIERW” w raporcie | Nie zmierzono. Zlecenie zabrania czytania katalogu raportów. Komentarz w `rust-port/view-model/src/diplo_list.rs:10` wskazuje tabelę w `10-operator-r1.md`; jej treści nie sprawdzałem. | nie zmierzono (osobno, sekcja 2) |
| 2 | Jedna komenda odczytu w moście i DTO w view-model; stan bez zmian; kontrakt addytywny | `grep GetDiploList rust-port/engine/src/bridge.rs`: jedna nowa komenda. DTO w `view-model/src/diplo_list.rs`. `cargo test --test bridge_contract`: 63 passed, w tym `handle_answers_the_diplo_list_read_only` (brak zdarzeń, `state` równy stanowi przed wywołaniem). `CONTRACT_VERSION = 1` (bridge.rs:23, bez zmian). `COMMAND_KINDS` 27 → 28, pole `diploList` z `skip_serializing_if`. Diff bridge.rs: 188 dodanych, 2 usunięte (zmiana importu). | spełnione |
| 3 | DTO niesie liczby i ID; formatowanie linii i etykiet we froncie; brak drugiej kopii tekstów w Ruście; pole bez danych pominięte, nigdy zerowe | `grep -E 'Obywatel\|Zaufanie\|Wojny\|Sojusze\|Handel\|Pakt\|Wojna\|miasto-państwo' diplo_list.rs diplo_list_view.rs` (literały w kodzie): 0 trafień. Front `controller/diploList.ts` formatuje (`formatDiploCivListLines`, `treatyDisplayLabel`); `node --test diploList.test.mjs turnEvents.test.mjs`: 37 pass. `cargo test --test diplo_list_dto`: 13 passed (w tym `json_omits_absent_optional_fields_and_keeps_zero_population`). | spełnione |
| 4 | Tajność: brak kontaktów w silniku → nie podawać wszystkich jako poznanych; luka nazwana; uzasadnienie linią weba | `diplo_list_view.rs:41-54` i `contacts_of` (86-99): brak klucza `diplomaticallyDiscoveredOwners` = pusta lista; `GAP_KONTAKTY` w `gaps`. Web: `getDiplomaticContacts` (main.ts:22523). Uwaga N3: jeden zbiór kontaktów dla wszystkich foteli, web trzyma zbiór na człowieka (main.ts:10058). | spełnione z uwagą (N3) |
| 5 | Próg relacji, zaufanie i respekt z istniejących funkcji silnika; kierunek respektu sprawdzony albo nazwany luką | `relation_tier` (istniejąca funkcja, `domain/diplomacy.rs:811`), `tier_matches_the_web_on_every_vector`: ok. `zaufanie_rounding_matches_the_web_on_every_vector`: ok. Respekt nie jest w DTO; kierunek nazwany luką `respektKierunkowy` (`GAP_RESPEKT_KIERUNKOWY` w `gaps`). | spełnione |
| 6 | Test z wektorami z kodu weba na pinie 07d2fbd72 (progi, wojna, sojusz, miasto-państwo, kolejność) | `node rust-port/engine/tests/diplo_list_gen_web_vectors.mjs`: rc=0, klucz `cityState` ma 9 wektorów. Tabela `WEB_CITY_STATE` (diplo_list_web_vectors.rs:1048) zgodna z wyjściem generatora w 9 z 9 wierszy. `cargo test --test diplo_list_web_vectors`: 6 passed. Kolejność: `compareDiploListEntries` (test w diploList.test.mjs). Zastrzeżenie: wektor tylko-`startCityState` to luka `flagaMiastaPanstwaStartowa`, a nie zgodność (zarzut 1). | spełnione z zastrzeżeniem |
| 7 | Test przez most na sesji z dwoma fotelami; każdy fotel własna perspektywa | `cargo test --test bridge_contract diplo_list_follows_the_active_seat`: ok. Owner 3, `warPartnerIds`: fotel 1 = [1, 2], fotel 2 = [2]. | spełnione |
| 8 | Mutacje: zamienione strony respektu, zły próg, usunięta luka; każda czerwieni test | Zob. sekcja 3: próg (display_tier bez reguły 4→3) czerwony; zaufanie (floor zamiast round) czerwony; usunięta luka (tablica 11) czerwona; widoczność bez `id == viewer` czerwona; zamiana traktatów czerwona. Zamiana stron respektu: nie da się zmierzyć, bo respekt nie jest w DTO. | spełnione dla mutacji wykonalnych; zamiana respektu nie do zmierzenia (sekcja 2) |
| 9 | Dekoder i typ we froncie z testem; HUD nie podłączony (D2) | `diploList.ts` importuje tylko typy z `bridgeTypes.ts` (linia 14); brak importu z `ui/` ani `main.ts`; `ui/` poza diffem; `commands.ts` +3 linie (pole i komenda). Testy dekodera: w zestawie 37 pass. `tsc --noEmit`: bez wyjścia (brak błędów). | spełnione |
| 10 | Test parzystości listy luk z plikiem Rust (odczyt źródła); to samo dla luk D3-27 | `diploList.test.mjs`: „lista luk jest zgodna z KNOWN_DIPLO_LIST_GAPS…” pass (12). `turnEvents.test.mjs`: „lista luk jest zgodna z KNOWN_TURN_EVENTS_GAPS…” pass (21). Mutacja usunięcia luki czerwieni oba (sekcja 3). | spełnione |

Zestaw bramek z dispatchu (wyniki na 8d63b6dfd):

| bramka | wynik |
|---|---|
| `cargo test --offline` view-model | wszystkie ok (diplo_list_dto 13) |
| engine `cargo test --lib` | 243 passed, 0 failed (rc=0) |
| engine `bridge_contract` | 63 passed |
| engine `diplo_list_view` | 11 passed |
| engine `diplo_list_web_vectors` | 6 passed |
| engine `turn_events_web_vectors` / `city_panel_web_vectors` / `unit_card_web_vectors` / `r3d_sejw_stan_3d` | 8 / 2 / 3 / 39 passed |
| `cargo clippy --all-targets -D warnings` (engine, view-model) | Finished, bez ostrzeżeń |
| `cargo fmt --check` (engine, view-model) | rc=0 |
| `cargo check --all-targets` (client) | Finished |
| `cargo check --lib` (src-tauri) | Finished |
| `tsc --noEmit` | bez wyjścia |
| `npm run check` | rc=0 |
| `node --test` (60 plików *.test.mjs z src i tools) | 540 testów: 539 pass, 0 fail, 1 skipped (jak w odpowiedzi) |
| `git diff --check` (baza..HEAD) | rc=0 |
| `git fetch origin rust-port-wip/civ3-claude-20261220` + `git merge-tree --write-tree HEAD origin/…` | rc=0, brak konfliktów. Informacyjnie: origin (32e6086) ma 146 commitów, których nie ma w HEAD; baza 2a0ed88a5 nie jest w origin. Integracja to osobna decyzja. |

## 2. Kryteria niemierzalne (osobno)

- Kryterium 1 (tabela „NAJPIERW”): zlecenie zabrania czytania katalogu raportów. Do oceny potrzebna jest tabela z `10-operator-r1.md` i pole „wiersz 3” (zarzut 1 mówi o zmianie na LUKA). Wiersz 3 i tabelę trzeba sprawdzić w kontroli z dostępem do raportu operatora.
- Zamiana stron respektu (kryterium 8): respekt nie jest w DTO, bo port trzyma jedną wartość `Relation::respect` i to jest nazwane w `gaps`. Nie ma czego mutować.

## 3. Mutacje kontrolne (wykonane, pliki przywrócone, `cmp` identyczny)

| mutacja | miejsce | wynik |
|---|---|---|
| bez reguły 4→3 (poziom 4 bez sojuszu zostaje 4) | `engine/src/domain/diplo_list_view.rs` `display_tier` | czerwony: `high_score_without_alliance_deal_shows_tier_three` (diplo_list_view.rs:126) |
| zaufanie `floor` zamiast `round` | `diplo_list_view.rs` `round_zaufanie` | czerwony: `trust_is_rounded_and_clamped_for_the_line` (diplo_list_view.rs:104) |
| widoczność bez `id == viewer` | `diplo_list_view.rs` closure `visible` | czerwony: `diplo_list_follows_the_active_seat`, bridge.rs:3442, left `[2]`, right `[1, 2]` |
| usunięta luka `GAP_KOLOR_ZAPASOWY` (tablica 11) | `view-model/src/diplo_list.rs` | czerwony: błąd kompilacji testu `diplo_list_dto` (stały indeks poza zakresem, `unconditional_panic`); front: `not ok 1` (parzystość luk) |
| zamiana `umowa_wymiany` / `umowa_szlakow` | `view-model/src/diplo_list.rs` | front: `not ok 2` (parzystość traktatów), 20 pass, 1 fail |

## 4. Zarzuty (numer = numer zarzutu w zleceniu)

1. NAPRAW. Zweryfikowane: `playable_owner_labels.rs:70` ma `cities: None`. Web przekazuje `cities` w `ownerCityStateOpts()` (main.ts:10388-10393), a wywołania na ścieżce listy to main.ts:8334 (`isCityState` w `buildPlayerDiploRelations`) i main.ts:10502 (etykieta). Port nie ma `start_city_state` w `PlayableCity` (ai_turn_profile.rs:25 to potwierdza). Luka `GAP_FLAGA_MIASTA_STARTOWA` jest w `KNOWN_DIPLO_LIST_GAPS` (12, na końcu), w `diploList.ts`, w teście parzystości i w teście `the_port_city_state_divergence_is_only_the_named_start_city_flag_gap`. Błąd w cytacie: odpowiedź podaje „main.ts:8462-8468 przekazuje cities”, ale te linie (buildPlayerDiploSummary) nie zawierają `cities`. Zob. N1.
2. NAPRAW. Zweryfikowane: generator ładuje `gra/src/game/display-names.ts` (zbiór REAL), rc=0, 9 wektorów `cityState`, tabela 9/9 zgodna. Zastrzeżenie: test `the_port_city_state_divergence…` ma `cities: None` wpisane w teście, a nie wywołanie z `playable_owner_labels.rs:73`. Akceptowalne, bo luka jest nazwana. Kryterium 6: „PRAWDA z zastrzeżeniem” zgadza się z moją oceną.
3. NAPRAW. Zweryfikowane: test asertuje pole `warPartnerIds` per fotel (fotel 1 [1, 2], fotel 2 [2]); mutacja czerwieni. Odpowiedź jest trafna. W komentarzu tego samego testu jest jednak błąd, zob. N2.
4. NAPRAW. `grep` po `rust-port` i `src-tauri/frontend-v2/src`: brak `DIPLO_LIST_GAPS` bez `KNOWN_`.
5. NAPRAW. Stara nazwa `diplo_list_dispatch_is_read_only_and_answers_the_list` nie występuje w kodzie. Komentarz wskazuje istniejący `handle_answers_the_diplo_list_read_only` (bridge.rs, moduł `city_panel_bridge_tests`), który przechodzi.
6. NAPRAW. Test parzystości dodany (`lista rodzajów traktatów jest zgodna z DIPLO_LIST_TREATY_KINDS…`), mutacja czerwieni. Etykiety w `webLabels` zgodne z pinem: `diplomacy-display.ts:358` (switch `treatyDisplayLabel`), `:280-284` (`TRAKTAT_HANDLOWY_LABEL`, `SOJUSZ_WOJSKOWY_LABEL`, `SOJUSZ_OBRONNY_LABEL`).

## 5. Ustalenia własne (FC)

N1. [nit, dokumentacja, fałszywy cytat] Błędny zakres linii dla `ownerCityStateOpts().cities`: `rust-port/view-model/src/diplo_list.rs:49` (doc `GAP_FLAGA_MIASTA_STARTOWA`) i `src-tauri/frontend-v2/src/controller/diploList.ts:38` (doc tej samej stałej) podają `main.ts:8462`. Właściwe miejsca na pinie 07d2fbd72: definicja `ownerCityStateOpts` main.ts:10388-10393, wywołanie na liście main.ts:8334. Ta sama pomyłka jest w odpowiedzi na zarzut 1. Poprawka: zamienić cytat na `main.ts:10388` (definicja) i `main.ts:8334` (lista).

N2. [nit, komentarz testu] `rust-port/engine/src/bridge.rs:3386-3387` (dokstring `diplo_list_follows_the_active_seat`): „Contacts 2 and 3 are at war with each other and with seat 1”. Test ustawia wojnę tylko w parach (1,3) i (2,3). Fotel 1 nie jest w wojnie z 2. Poprawka: „Owners 2 and 3 are at war with each other; seat 1 is at war with owner 3.” Zachowanie testu bez zmian.

N3. [nit, latentne, kryterium 4] `rust-port/engine/src/domain/diplo_list_view.rs:86-99` (`contacts_of`) czyta jeden zbiór z `war.opaque` i nie uwzględnia fotela. Web trzyma zbiór per człowiek (`diplomaticallyDiscoveredOwnersByHuman`, main.ts:10024 i 10058). Przy drugim fotelu człowieka lista mogłaby pokazać kontakty pierwszego, czego web nie pokazuje. Ujawnienie jest latentne: port nie zapisuje tego klucza poza wojną (`turn_war_pipeline.rs:231` tylko czyta), więc klucz może pochodzić wyłącznie z wczytanego zapisu. Poprawka w tej rundzie (bez zmiany zachowania): nazwać to w dokumentacji luki `GAP_KONTAKTY` (`diplo_list.rs:14-16`, `diplo_list_view.rs:6-7`) i w komentarzu `diploList.ts` (jeden zbiór dla wszystkich foteli, web per człowiek). Filtrowanie per fotel dopiero wtedy, gdy będą dane per człowiek.

## 6. Ocena i werdykt

- Wszystkie zarzuty 1-6 zostały naprawione lub wyjaśnione zgodnie z odpowiedziami. Żaden nie został odrzucony (ODDAL: brak). Żaden nie wymaga decyzji człowieka (DO DECYZJI CZŁOWIEKA: brak).
- Zachowanie kodu jest poprawne w zakresie sprawdzonym bramkami i mutacjami. Nie znaleziono defektu behawioralnego.
- Ustalenia N1-N3 są w dokumentacji i komentarzach (N3 dotyczy też nazwania luki). Są konkretne, małe i nie zmieniają zachowania. Ponieważ odpowiedź na zarzut 1 zawiera fałszywy cytat i kryterium 4 wymaga nazwania rozbieżności, wymagana jest jedna korekta przed integracją.
- Werdykt: PASS-WITH-NOTES. defenseNeeded=true (korekta N1-N3 w rundzie 2). Kryterium 1 wymaga sprawdzenia przy kontroli z tabelą operatora.
- DEPLOY/PUSH: NIE WYKONANO. Nie pushowano, nie mergowano, nie tworzono PR, nie zmieniano `gra/`, nie uruchamiano aplikacji natywnej.

# 23 — Evaluator, runda 4/5 · R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224 (pozycja 38, dział D3 SILNIK-DTO, z PANELE-DANE-SILNIK)
GOAL: Front dostaje z silnika pełny katalog statyczny, którego wartości są równe danym i regułom weba na pinie 07d2fbd72; żadne pole czytane przez panele nie jest w produkcji undefined ani zaślepką, a czego silnik nie zna, jest nazwane (dispatch, GOAL).
ZMIANY/COMMIT: oceniany commit 133ff7da2856ddbef3cfcef459e275f71df30466 (gałąź claude-wip/d3-katalog), baza 138211cab. Ocena bez zmian w kodzie i bez commita. Diff względem bazy: 900 plików, z czego 849 to scalenia z wip (identyczne z d86cc2de0), 43 pliki tematu na allowliście, 8 plików tematu poza allowlistą (ustalenie 1).
TESTY: patrz sekcja 3 (wyniki własne, świeży worktree 133ff7da2, usunięty po ocenie).
BLOKADY: (1) zakres: 8 plików poza allowlistą (ustalenie 1); (2) brak tabeli kryterium 1 w raporcie rundy 4 (ustalenie 2); (3) decyzje orkiestratora D1–D3 (ustalenia 3, 7).
RUNDY: 4/5 (Evaluator). Po FAIL: Obrona lub Operator r5 z tym samym ID i na tej samej gałęzi.
NASTĘPNY KROK: poprawki ustaleń 2, 4, 5, 6 w raporcie i typach; decyzje orkiestratora D1, D2, D3 przed integracją; Final Control dopiero po poprawkach.
DEPLOY/PUSH: NIE WYKONANO

## 0. Wniosek

Ustalenie A z Final Control r3 (cztery klucze bez porównania z pinem) jest zamknięte mechanizmem: test `engine_data_matches_the_pin_record_by_record_except_the_named_divergences` porównuje rekord po rekordzie, a lista `KNOWN_STATIC_DATA_DIVERGENCES` jest dokładna. Niezależnie policzyłem rozbieżności (własny skrypt Python na plikach pinu i silnika): 35 + 1 + 32 + 12 = 80 pozycji, z tymi samymi polami co w raporcie Operatora i w liście testu. Wektory pinu (`pinData`) są równe plikom pinu, a generator odtwarza `static_catalog_web_vectors.json` bajt w bajt.

Rozbieżności danych nie zostały usunięte, bo dispatch zakazuje zmiany plików danych i każe je zgłosić. To oznacza, że GOAL („wartości równe pinowi") nie jest spełniony dla czterech kluczy i wymaga decyzji orkiestratora (D1). Sam kod tematu jest zielony.

Werdykt FAIL wynika z dwóch rzeczy po stronie tematu, które da się poprawić bez decyzji: plik allowlisty (ustalenie 1 wymaga decyzji o allowliście, więc to także pozycja D2) oraz brak tabeli kryterium 1 w raporcie rundy 4 (ustalenie 2, poprawka w temacie).

## 1. Kryteria końca i allowlista (własny pomiar)

| Kryterium | Wynik | Dowód |
|---|---|---|
| Zakres diffu = allowlista | NIESPEŁNIONE | 8 plików tematu poza allowlistą (ustalenie 1) |
| 1. Tabela pól i porównanie danych w raporcie | NIESPEŁNIONE | Porównanie danych jest (sekcja 2 raportu, zgodne z pomiarem). Tabela pól `StaticCatalogDto` (panel, linia weba, źródło w silniku, PODAJE/DODAJĘ/LUKA) nie występuje w 22-operator-r4.md (ustalenie 2) |
| 2. 12 kluczy z silnika, w kształcie frontu | CZĘŚCIOWO | 12/12 obecne i dekodowane (testy zielone). Nazwy pól rekordów różne od pinu: `tech` (pole `id`), `terrainImprovements` (brak `zastosowanie_surowca` w 8 rekordach). Udokumentowane, decyzja D1 |
| 3. Komenda read-only, pomiar | SPEŁNIONE | `measure_static_catalog_size_and_build_time` zielony; `bridge.rs` w r4 bez zmian; front pyta raz przy starcie (`main.ts`) |
| 4. Wartości wyliczane, epoka z weba | SPEŁNIONE | Testy `static_catalog` zielone (59/59). W r4 zmieniono tylko źródło danych `ulepszenia`: `ULEPSZENIA_BUDOWA_JSON` to ten sam plik, który czytał dawny singleton `ulepszenia_budowa()`, więc zmiana jest równoważna |
| 5. Wektory z pinu, 12 kluczy, wszystkie rekordy | SPEŁNIONE z zastrzeżeniem | `pinData` = pliki pinu (deep equal, sprawdzone). Generator odtwarza plik wektorów bajt w bajt. `buildings`, `wonders`, `power-params` przez hash pełnego pliku. Cztery klucze: pełne rekordy, rozbieżności nazwane (D1) |
| 6. `main.ts` instaluje z silnika, błąd widoczny, bez zaślepki | SPEŁNIONE z zastrzeżeniem | Błąd odczytu: ekran błędu tym samym komunikatem co w bazie (`boot-rust-connect-failed`), zgodnie z kryterium „jak dla dzisiejszego katalogu". Brak `as unknown as` w `main.ts`. `wiki: undefined` nazwane (ustalenie 6) |
| 7. Nietknięte wartości; testy bez zmiany asercji | SPEŁNIONE z zastrzeżeniami | W `aa0ac80f6` usunięto trzy asercje długości w `different_data_files_are_carried_without_loss` na żądanie FC r3 (zarzut 1), pokryte asercjami równości z plikiem. `COMMAND_KINDS` 29 → 32 (ustalenie 7) |
| 8. Mutacje czerwienią testy | CZĘŚCIOWO | Operator deklaruje M1 (pominięty rekord w `unit_rows`) i M2 (zła epoka), nie powtarzałem. Ja wykonałem M3 (usunięcie pierwszego rekordu z surowego `units`): czerwone trzy testy, w tym `engine_data_matches_the_pin_record_by_record_except_the_named_divergences`. Plik przywrócony, `cmp` identyczny z commitem |

## 2. Ustalenia (numerowane, plik:linia, oczekiwana poprawka)

1. [ważne, zakres, DECYZJA D2 + poprawka] Osiem plików tematu poza allowlistą dispatchu (allowlista: `src-tauri/frontend-v2/src/controller/`, `main.ts` tylko instalacja, `types.ts` tylko zawężenie):
   - `src-tauri/frontend-v2/src/main.cameraFocus.test.mjs`
   - `src-tauri/frontend-v2/src/main.cameraKeys.test.mjs`
   - `src-tauri/frontend-v2/src/main.cityPanel.test.mjs`
   - `src-tauri/frontend-v2/src/main.diploList.test.mjs`
   - `src-tauri/frontend-v2/src/main.language.test.mjs`
   - `src-tauri/frontend-v2/src/main.mapState.test.mjs`
   - `src-tauri/frontend-v2/src/main.mapView.test.mjs`
   - `src-tauri/frontend-v2/src/viewRefresh.fixture.mjs`

   Każdy plik ma +2 −0 (stub `get_static_catalog`), bez usuniętych asercji. Przyczyna jest realna: `main.ts:165` ładuje katalog przy starcie. Oczekiwana poprawka: orkiestrator rozstrzyga D2 — albo rozszerza allowlistę w dispatchu lub w runie (zapis przed integracją), albo zmienia projekt startu. Operator nie rozszerza allowlisty sam. Bez jednej z tych decyzji zakres nie przechodzi.

2. [ważne, kryterium 1, poprawka w temacie] W `dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224/22-operator-r4.md` brak tabeli „każde pole StaticCatalogDto → który panel (plik:linia) → linia weba (pin) → źródło w silniku → PODAJE / DODAJĘ / LUKA" (dispatch, NAJPIERW pkt 1; kryterium 1). Sekcja 2 raportu obejmuje tylko dane czterech kluczy. Tabela z rundy 1 (`10-operator-r1.md`) jest nieaktualna: wymienia pola usunięte w `aa0ac80f6` (`handelZlozeCenaBaza`, `epochNumberToName`, `improvementKeys`, `cityBuildingPrereq`, `waterAccessBuildingIds`, `cityPanelRangeDepositLabels`, `porBandLabels`). Oczekiwana poprawka: dopisać do `22-operator-r4.md` aktualną tabelę dla każdego pola obecnego interfejsu `StaticCatalogDto` (`src-tauri/frontend-v2/src/viewmodel/types.ts:206`).

3. [DECYZJA ORKIESTRATORA D1, nie wada kodu tematu] Wartości czterech kluczy różne od pinu, policzone niezależnie:
   - `units`: 35 z 75 rekordów (np. Falanga `meleeAttack` 5 vs 7 na pinie; Procarz `fieldPower` 12 vs 16; Konnica `Epoka` Brąz vs Żelazo, `Tech` Jeździectwo vs Sztuka wojenna).
   - `counters`: brak 1 rekordu (Falangite | Spearman | Atak, +30%).
   - `tech`: 32 rekordy z polem `id` (pin go nie ma); 5× różna „Odblokowuje budynek", 1× „Uwagi" (Oblężnictwo).
   - `terrain-improvements`: 12 rekordów; 8× brak `zastosowanie_surowca`; `lodzie_rybackie` bonus silnik {2, 3, 3} vs pin {6, 6, 6}; `warunek` 3, `uwagi` 2, `surowiecOdblokowany_uwaga` 1.

   Test rekordowy wykrywa dokładnie te 80 pozycji (lista = zbiór obliczony niezależnie). Dispatch zakazuje zmiany danych i każe rozbieżność zgłosić, więc poprawka to decyzja orkiestratora: osobny temat na synchronizację danych z pinem albo przyjęcie znanych rozbieżności. Raport ma mówić wprost, że GOAL „wartości równe pinowi" nie jest spełniony dla tych czterech kluczy.

4. [nit, raport] `22-operator-r4.md:88`: „686 testów, 724 pass… (60 plików)". Pomiar: 80 plików `*.test.mjs` z `src` i `tools`, 734 testy, 733 pass, 1 skip, 0 fail, rc 0. Oczekiwana poprawka: skorygować wiersz tabeli bramek.

5. [nit, typy, poprawka możliwa] `src-tauri/frontend-v2/src/viewmodel/types.ts:208`: `contentHash?: string`. To poszerzenie typu (wymagane → opcjonalne), a dispatch dopuszcza w `types.ts` tylko zawężenie. Pola nie dostarcza silnik i nie czyta go żaden panel (ustawia je tylko MOCK, `src-tauri/frontend-v2/src/controller/mockCatalog.ts:15`). Oczekiwana poprawka: usunąć pole z interfejsu i z `MOCK_STATIC_CATALOG` (to zawężenie, `tsc --noEmit` to potwierdzi). Alternatywa tylko za decyzją D3 z zapisem odchylenia.

6. [nit, GOAL pkt 1, DECYZJA] `src-tauri/frontend-v2/src/main.ts:188` `wiki: undefined`. Czyta je `src-tauri/frontend-v2/src/ui/wikiHubHud.ts:76` przy ewaluacji modułu (`staticCatalog().wiki` rzutowane na `{ poradnik, encyklopedia }`). Luka jest nazwana (`KNOWN_STATIC_CATALOG_GAPS = ["wiki"]`), więc druga część GOAL jest spełniona. Pierwsza część („żadne pole czytane przez panele nie jest w produkcji undefined") nie jest spełniona. Obecnie moduł nie jest ładowany: barrel `src-tauri/frontend-v2/src/ui/portLevel2.ts` nie jest importowany przez żaden plik, mimo komentarza w tym pliku (linie 5–8), że `main.ts` importuje go dynamicznie. Ten komentarz jest nieaktualny. Oczekiwana poprawka: opisać w raporcie, że `wikiHubHud` czyta `wiki` przy ewaluacji modułu i że podpięcie `portLevel2` przed dostawą `wiki` da TypeError. Decyzja orkiestratora: dostawa `wiki` albo akceptacja luki.

7. [DECYZJA ORKIESTRATORA D3, odchylenia od addytywności] `rust-port/engine/src/bridge.rs` względem bazy: +106 −2 (usunięty derive `Eq` w `BridgeResponse` i `BridgeDispatch`, linie :825 i :1565). `rust-port/engine/tests/bridge_contract.rs`: literał `[&str; 29]` → `[&str; 32]` oraz przenumerowanie indeksów w `command_index` (część to komendy scalone z wip: `build_improvement`, `undo_improvement`; wkład tematu to `get_static_catalog`). Dispatch wymaga addytywności. Oczekiwana poprawka: decyzja orkiestratora i zapis odchyleń w decyzji.

8. [informacja, integracja, D5] `origin/rust-port-wip/civ3-claude-20261220` przesunął się na `b433567d7` (raport podaje `b0c0a948b`). `git merge-tree --write-tree HEAD origin/…` na nowym tipie: rc 1, 9 konfliktów w tych samych plikach co w sekcji 5 raportu. Oczekiwana poprawka: zaktualizować SHA w sekcji 5; rozstrzygnięcie po stronie integracji.

## 3. Wyniki bramek (własne, worktree 133ff7da2)

| Bramka | Wynik |
|---|---|
| `cargo test --locked --test suite_g12 static_catalog` (rust-port/engine, `CARGO_INCREMENTAL=0`, prywatny target) | 59 passed, 0 failed, rc 0; w tym `engine_data_matches_the_pin_record_by_record_except_the_named_divergences`, `known_static_data_divergences_name_each_record_once`, `missing_or_invalid_input_is_a_named_error_not_a_silent_default` |
| Mutacja M3 (usunięcie pierwszego rekordu z surowego `units`, `static_catalog_view.rs:110`) | rc 101; 3 failed (`different_data_files_are_carried_without_loss`, `engine_data_matches…`, `missing_or_invalid…`); plik przywrócony, `cmp` identyczny |
| `tsc --noEmit` (frontend-v2) | rc 0 |
| `npm run check` (frontend-v2) | rc 0 (verify-pin-copies, repin-ui2/ui3, repin-r4-exclusions, port-completeness: 0 niezgodnych) |
| `node --test` cztery pliki ogniskowe (`staticCatalogRead`, `mockCatalog`, `main.cityPanel`, `main.diploList`, `main.newgame-error`) | 63/63 pass |
| `node --test` wszystkie `*.test.mjs` z `src` i `tools` (80 plików) | 734 testy, 733 pass, 1 skip, 0 fail, rc 0 |
| Regeneracja `static_catalog_gen_web_vectors.mjs` (pin 07d2fbd72) | bajt w bajt równe `static_catalog_web_vectors.json` |
| `pinData` vs pliki pinu (`units`, `counters`, `tech`, `terrain-improvements`) | deep equal, 4/4 |
| Niezależne porównanie pin vs silnik (własny skrypt) | 35 / 1 / 32 / 12 rekordów, pola zgodne z raportem |

## 4. Czego nie uruchomiono (uczciwie)

- `tools/bramki-przed-push.mjs` (długie bramki, MSRV `cargo +1.88.0`, `clippy --all-targets`, `cargo check` client i src-tauri): zostawione CI, jak w raporcie Operatora.
- Mutacje M1 (`unit_rows`) i M2 (zła epoka) z raportu Operatora: nie powtarzałem; M3 wykonana.
- `git diff --check`: nie powtórzono na tym przebiegu (raport Operatora podaje rc 0).
- Worktree `eval-G-STATYCZNY-DTO-20261224-r4` i katalog target usunięte po ocenie.

## 5. Ustalenie końcowe

FAIL. Kod tematu jest zielony i przenosi dane silnika bez strat. Dwie rzeczy po stronie tematu wymagają poprawki: zakres poza allowlistą (ustalenie 1, z decyzją D2) oraz brak aktualnej tabeli kryterium 1 w raporcie (ustalenie 2). Ustalenia 4 i 5 to drobne poprawki. Rozbieżności danych (ustalenie 3), `wiki` (ustalenie 6) i odchylenia (ustalenie 7) wymagają decyzji orkiestratora przed integracją.

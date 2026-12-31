# 21 — Final Control r3: R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224
GOAL: Front dostaje z silnika pełny katalog statyczny, którego wartości są równe danym i regułom weba na pinie 07d2fbd72; żadne pole czytane przez panele nie jest w produkcji undefined ani zaślepką, a czego silnik nie zna, jest nazwane (dispatch, GOAL).
ZMIANY/COMMIT: badany stan aa0ac80f654e93a296c5386b9155a7abc7e45dd0 (gałąź claude-wip/d3-katalog). Commity tematu: f119f05bf (dispatch r2), 5e6557b43 (impl r2), ea6194eb7 (obrona r2), 5cf32b529 (r3: scalenie z origin d86cc2de0 plus harnessy i atrapa), aa0ac80f6 (r4: 5 plików: static_catalog_view.rs, static_catalog_contract.rs, mockCatalog.ts, main.ts, types.ts). Final Control nie zmieniał kodu. Worktree FC: detached, usunięty po weryfikacji. Zakres oceniany po commitach tematu i diffach rund, bo gałąź zawiera scalenia z origin i prace innych tematów (PREBATTLE, D3-46 itp.).
TESTY: patrz tabela w sekcji 3 i sekcja 4 (bramki).
BLOKADY: (1) rozbieżność danych silnika względem pinu w 4 z 12 kluczy, niezgłoszona w zarzutach i niechroniona testem (ustalenie A); (2) decyzje orkiestratora: allowlista (zarzut 2), odchylenia (zarzut 3), język komentarzy (zarzut 6), zakres synchronizacji danych przed integracją.
RUNDY: 3/5 (Final Control r3). Po FAIL: Operator r4 z tym samym ID i na tej samej gałęzi.
NASTĘPNY KROK: Operator r4 (ID bez zmian): naprawa ustaleń A i B oraz uzupełnienie raportu o tabelę porównania danych; następnie Evaluator i Final Control. Decyzje orkiestratora: zarzuty 2, 3, 6 oraz osobny temat na synchronizację danych silnika z pinem.
DEPLOY/PUSH: NIE WYKONANO

## 1. Rozstrzygnięcie zarzutów (numer = numer zarzutu)

1. NAPRAW — zarzut zasadny, naprawa w r4 zweryfikowana. W `rust-port/engine/tests/static_catalog_contract.rs` test `different_data_files_are_carried_without_loss` (ok. :440-459) nie zawiera literałów liczności; zostają asercje równości z plikami danych. `suite_g12 static_catalog`: 57 passed, rc 0. Uwaga (nit, bez poprawki): :140 `assert_eq!(entries.len(), 75)` dotyczy wektorów `categoryOfNameOnly` z pinu, nie danych silnika, więc nie pęka przy zmianie danych.

2. DO DECYZJI CZŁOWIEKA — fakty potwierdzone. Poza allowlistą dispatchu jest 14 plików: 12 harnessów (`src/controller/cityAttack.test.mjs`, `cityPick.test.mjs`, `mapWindowKeys.test.mjs`, `siegeEnd.test.mjs`; `src/main.cameraFocus.test.mjs`, `main.cameraKeys.test.mjs`, `main.language.test.mjs`, `main.mapState.test.mjs`, `main.mapView.test.mjs`, `main.cityPanel.test.mjs`, `main.diploList.test.mjs`, `viewRefresh.fixture.mjs`), nowa atrapa `src/controller/staticCatalogFixture.mjs` (+55) i `src/controller/mockCatalog.ts` (−7). Względem origin d86cc2de0 każdy harness ma dokładnie +2 −0 (stub `get_static_catalog`); żaden test nie traci asercji. Przyczyna jest realna i wynika z uruchomienia, nie z kompilatora: `main.ts:165` wywołuje `createStaticCatalogReader(...).load()` przy starcie. Usunięcie 7 linii z `mockCatalog.ts` jest skutkiem kompilatora: MOCK jest typowany `StaticCatalogDto`, a z typu usunięto pola (zarzut 5). Pliki `main.cityPanel.test.mjs` i `main.diploList.test.mjs` pochodzą z origin (w scaleniu r3 +684/+511 linii), a temat dodał w nich po +2 linie. Decyzja orkiestratora: rozszerzyć allowlistę o te 14 plików i zapisać to w dispatchu lub w runie (FC rekomenduje: zmiany addytywne i wymuszone ścieżką startu), albo zmienić projekt startu.

3. DO DECYZJI CZŁOWIEKA — fakty potwierdzone. `rust-port/engine/src/bridge.rs:825` (`BridgeResponse`) i `:1565` (`BridgeDispatch`) mają derive bez `Eq` (usunięte w 5e6557b43). Wymusza to `f64` w `StaticCatalogDto`, więc jest uzasadnione przez kompilator. `rust-port/engine/tests/bridge_contract.rs:34`: `COMMAND_KINDS` zmieniono z 29 na 30 w r2 (zmiana literału deklaracji, nie czysty dopisek), a w HEAD jest 32 po scaleniu z origin (dwa polecenia z origin). `bridge_contract`: 67 passed, rc 0. Decyzja: zapisać jako odchylenie od addytywności.

4. NAPRAW — zarzut zasadny, naprawa zweryfikowana. `grep -c 'ulepszenia_budowa()' static_catalog_view.rs` = 0. `ulepszenia_budowa_json` jest polem `StaticCatalogSources` (:78, :96, :151). `tech_terrain_unlock_labels(..., ulepszenia_text)` (:685) parsuje JSON z nazwanym błędem (:690). `normalize_tech(raw, &UlepszeniaBudowaFile)` (:663). Przypadek testu błędu: `static_catalog_contract.rs:627`. `multi_tech_requirements` nie istnieje już pod tą nazwą; logika jest w `tech_terrain_unlock_labels`.

5. NAPRAW (zasadny, naprawiony; resztki poniżej) — w `main.ts` nie ma już `as unknown as` (grep = 0), `labels` nie są kopiowane. W `viewmodel/types.ts` usunięto `porBandLabels` i sześć pól nieczytanych i niedostarczanych (`handelZlozeCenaBaza`, `epochNumberToName`, `improvementKeys`, `cityBuildingPrereq`, `waterAccessBuildingIds`, `cityPanelRangeDepositLabels`); grep właściwości w `src` i `tools` nie znajduje odczytów poza types.ts. Resztki: (a) `types.ts:208` `contentHash` z wymaganego na opcjonalne jest poszerzeniem, nie zawężeniem (dispatch: „tylko zawężenie"); (b) `main.ts:~180-200` zostają trzy rzutowania `as` (`units`, `civs`, `newGameDefaultRenderQuality`), nazwane w komentarzu; (c) `staticCatalogRead.ts:172` `return catalog as unknown as StaticCatalogBridgeDto` — rzutowanie, którego zarzut nie wskazał; nagłówek dekodera przecenia („zwraca obiekt tylko wtedy, gdy każde pole ma oczekiwany typ i zakres"), bo rekordy `units`, `buildings`, `counters` nie są walidowane; (d) `wiki: undefined` to nazwana luka (`KNOWN_STATIC_CATALOG_GAPS = ["wiki"]`, `view-model/src/static_catalog.rs:21`), spoza 12 kluczy; (e) `k07bWiring.ts:156` czyta `data.porBandLabels` z własnego opcjonalnego pola `K07bDataProvider`, nie z StaticCatalogDto; nic w `src` go nie ustawia — martwe wejście sprzed tematu (origin), bez wpływu na ten temat. Nity (a)-(c) dla Obrony: poprawić komentarz dekodera i opisać `contentHash` jako odchylenie.

6. DO DECYZJI CZŁOWIEKA — fakt potwierdzony. `tools/i18n/check-new-code-en.mjs --mode warn --base d86cc2de0`: rc 0, 464 trafień w repo, z czego ok. 212 w plikach tematu: `static_catalog_view.rs` 69, view-model `static_catalog.rs` 32, `bridgeTypes.ts` 21, `staticCatalogRead.test.mjs` 20, `static_catalog_contract.rs` 20, `static_catalog_gen_web_vectors.mjs` 14, `staticCatalogRead.ts` 11, `bridge.rs` 9, `main.ts` 4, `staticCatalogFixture.mjs` 4, `types.ts` 2, `commands.ts` 2, `bridgeTypes.typetest.ts` 2. Reszta to pliki innych tematów (pre_battle_*, preBattleInfo*). Decyzja: przetłumaczyć w temacie albo osobny temat w rejestrze.

## 2. Ustalenia spoza zarzutów (przyczyna FAIL)

A. [ważne, GOAL i K5] Dane silnika różnią się od pinu w czterech z dwunastu kluczy, a temat tego nie zgłasza ani nie testuje.
- Zgodne z pinem wartościowo, objęte hashem w teście: `buildings` (44), `wonders` (4), `power-params` (8).
- `units` (75 rekordów; nazwy i kolejność równe): 35 rekordów różni się wartościami. Pola (liczba rekordów): Tech 27, fieldPower 9, Top3 3, Epoka 2, Historia 2, po 1: Atak, meleeAttack, meleeDefence, Obrona, Przebicie, piercing, „Bonus vs Spearman %". Przykłady (silnik vs pin): Falanga meleeAttack 5 vs 7; Falanga „Bonus vs Spearman %" 0 vs 30; Konnica Epoka Brąz vs Żelazo, Tech Jeździectwo vs Sztuka wojenna; Procarz fieldPower 12 vs 16.
- `counters` (silnik 17, pin 18): brakuje rekordu {Cel: Spearman, Typ atakujący: Falangite, Bonus +30%, Status: potwierdzone}.
- `tech` (32 rekordy): silnik dodaje pole `id` do każdego rekordu (pin go nie ma); różnice treści: „Odblokowuje budynek" 5, „Uwagi" 1.
- `terrain-improvements` (24 klucze): w 8 rekordach (m.in. glinianka, kamieniolom, tartak, warzelnia_soli) brak pola `zastosowanie_surowca`, które jest w pinie; `lodzie_rybackie` bonus silnik {zywnosc 2, praca 3, handel 3} vs pin {6, 6, 6}; różnice `warunek` 3, `uwagi` 2, `surowiecOdblokowany_uwaga` 1.
- Pliki danych są bajtowo identyczne w bazie 138211cab i w aa0ac80f6, a w commitach tematu nie ma zmian w `rust-port/engine/data/`. Rozbieżność jest zastana, nie wprowadzona przez temat. Dispatch zakazuje zmian danych w tym temacie i nakazuje opisanie rozbieżności („Rozbieżność opisz i zgłoś, danych nie zmieniaj").
- Skutek: K5 niespełnione dla `terrainImprovements`, `units`, `counters`, `tech`. Hash pinu obejmuje tylko trzy pliki zgodne; dla czterech kluczy nie ma wektorów z pinu ani porównania rekord po rekordzie. GOAL (wartości równe webowi) niespełniony dla tych czterech kluczy. Po wdrożeniu panele dostaną wartości silnika, a nie webowe.
- Wymagana poprawka w tym temacie (kolejna runda): (i) test porównujący z pinem `units`, `counters`, `tech`, `terrainImprovements` rekord po rekordzie, z jawną listą znanych rozbieżności (wzorem `KNOWN_STATIC_CATALOG_GAPS`), z wektorami wygenerowanymi z pinu; (ii) w raporcie tabela pin-vs-silnik dla tych kluczy; (iii) wpis dla orkiestratora. Merytoryczna synchronizacja danych silnika z pinem to osobny temat poza allowlistą; decyzja orkiestratora przed integracją.

B. [K2] Nazwy pól rekordów nie są jak w danych weba: `terrainImprovements` (brak `zastosowanie_surowca` w 8 rekordach), `tech` (dodatkowe `id`). Opisać razem z ustaleniem A.

C. [K6] Dekoder waliduje tylko kształt najwyższego poziomu dla `units`, `buildings`, `counters` (tablica) i kluczowe pola; rekordów nie waliduje. Zapisać jako ograniczenie w komentarzu dekodera (zob. zarzut 5c).

## 3. Tabela kryteriów końca (K1)

Kryteria z dispatchu „KRYTERIA KOŃCA" 1-8 (dopiski rund nie wnoszą kolejnych kryteriów w dostępnej części dispatchu).

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela i porównanie danych „NAJPIERW" w raporcie | Nie mierzalne przez FC (katalogu raportów nie czytam). FC wykonał własne porównanie pin vs silnik (ustalenie A). | Patrz sekcja 5 (nie mierzalne osobno) |
| 2. Wszystkie 12 kluczy dostarcza silnik, w kształcie frontu | Obecność kluczy: `view-model/src/static_catalog.rs` (pola `handel_surowce_keys`, `research_queue_max`, `map_gen_phase_labels`, `power_hud_label_pl`, `terrain_improvement_work_cost`, `tech_terrain_unlock_labels`), `static_catalog_view.rs` (`units`, `counters`, `tech`, `buildings`, `wonders`, `terrain_improvements`); dekoder `staticCatalogRead.ts:103-172`; `suite_g12 static_catalog` 57/57 rc 0. Nazwy pól rekordów: ustalenie B. | niespełnione (częściowo): 12/12 obecne, nazwy pól rekordów 4 kluczy różne od pinu |
| 3. Osobna komenda lub addytywne rozszerzenie, uzasadnione pomiarem, bez sesji i zmiany stanu | `bridge.rs:1779`: `GetStaticCatalog` read-only, bez sesji i bez `StateChanged`. Test `measure_static_catalog_size_and_build_time` (uruchomiony z `--nocapture`): 488 875 B, build 14,3 ms, serializacja 5,1 ms. Front pyta raz na starcie (`main.ts:165`, cache). | spełnione (uwaga: derive `Eq` usunięte, zarzut 3) |
| 4. Wartości wyliczane z funkcji silnika; epoka z weba, zapis linii | `suite_g12 static_catalog` 57/57 (m.in. `computed_values_are_exactly_the_engine_records`); regeneracja wektorów z pinu identyczna z zapisanym plikiem. Wzór Rust (`domain/improvements.rs:790-830`) = web `terrain-improvements.ts:91-116` (0,5 / 1 / 2·2^(n−3)). Epoka per wiersz `row.epoka` = web `improvement-tech.ts:105` i `improvement-build.ts:971` @ 07d2fbd72. | spełnione |
| 5. Wektory z kodu weba na pinie: każdy z 12 kluczy, wszystkie rekordy | Regeneracja `static_catalog_gen_web_vectors.mjs` z pinu: `cmp` identyczny z `static_catalog_web_vectors.json`. Hash pinu: tylko `buildings`, `wonders`, `power-params` (zgodne). Brak wektorów pinu dla `units`, `counters`, `tech`, `terrainImprovements` (0 z 4). Rozbieżności: ustalenie A. | niespełnione (4 klucze) |
| 6. `main.ts` instaluje z silnika; dekoder sprawdza kształt; błąd widoczny; brak zaślepki; mock tylko testy i MOCK | `main.ts:165-170`: błąd odczytu → ekran błędu (`app.replaceChildren`); `main.ts` bez `as unknown as` (grep = 0); dekoder `:172` ma `as unknown as`; `mockCatalog.ts` wchodzi do grafu przez re-eksport `controller/index.ts:23`, ale nie jest używany do katalogu. Mutacja M1 (zaślepka) → 4 testy czerwone. | spełnione z zastrzeżeniem (kształt rekordów, `as unknown as` w dekoderze, `wiki: undefined` nazwane) |
| 7. Nietknięte wartości sekcji kreatora; istniejące testy kontraktu zielone bez zmiany asercji | `suite_g12` 557 passed, 0 failed, 1 ignored (pomiar sprzed tematu), rc 0; `bridge_contract` 67/67; `suite_guard` 7/7; `civ-view-model` `cargo test --locked` rc 0. Numstat origin→r4: harnessy +2 −0, brak usuniętych asercji. Wyjątek: literał `COMMAND_KINDS` (zarzut 3). Node: 724 pass (ustalenie w sekcji 4). | spełnione z zastrzeżeniem (literał `COMMAND_KINDS`) |
| 8. Mutacje: usunięty klucz, pominięty rekord, zła epoka, zaślepka; każda czerwieni test | M1: `invalid()` bez `throw` (zaślepka) → 4 testy czerwone (testy 3-6), plik przywrócony i zweryfikowany. M2: pominięty check `units` w dekoderze → test 3 czerwony, plik przywrócony. Pominięty rekord i zła epoka po stronie Rust: nie zmierzone (przebudowa `civ-engine` trwała ponad 20 min na tej maszynie). | częściowo (2 z 4 kategorii) |

Kryteria nie mierzalne i poza zakresem FC, osobno: (K1) tabela „NAJPIERW" w raporcie — wymaga czytania katalogu raportów, którego FC nie czyta; (K8) mutacje po stronie Rust — czas kompilacji.

## 4. Bramki (stan aa0ac80f6)

- `npx tsc --noEmit` (frontend-v2): rc 0.
- `npm run check`: rc 0 (verify-pin-copies, verify-repin-ui2/3-copies, verify-repin-r4-exclusions, verify-port-completeness: 0 niezgodnych).
- `node --test` na 80 plikach `*.test.mjs` z `src` i `tools`: 726 testów, 724 pass, 1 skip, 1 plik ubity sygnałem SIGKILL po 233 s (`src/main.newgame-error.test.mjs`, w czasie równoległych kompilacji Rust na 16 GB RAM). Samodzielnie ten plik: 21/21 pass, rc 0. Liczba 734 z odpowiedzi 5 nie została odtworzona (u FC 726 testów przy tym zestawie plików).
- `node --test` czterech plików focus (`staticCatalogRead`, `main.cityPanel`, `main.diploList`, `main.newgame-error`): 63/63.
- `cargo test --locked --test suite_g12 static_catalog`: 57 passed, rc 0.
- `cargo test --locked --test suite_g12`: 557 passed, 0 failed, 1 ignored, rc 0.
- `cargo test --locked --test bridge_contract`: 67 passed, rc 0. `--test suite_guard`: 7 passed, rc 0.
- `cargo test --locked` w `rust-port/view-model`: rc 0.
- `cargo fmt --check` (engine, view-model): rc 0.
- `python3 tests/suites/generate.py --check`: OK, rc 0.
- `git diff --check` (zakresy: impl r2, obrona r2, r3 topic-only, r4): rc 0.
- `tools/i18n/check-new-code-en.mjs --mode warn --base d86cc2de0`: rc 0 (zarzut 6).
- Nie uruchomione: `cargo clippy --all-targets -D warnings`, `cargo +1.88.0 check --locked` (MSRV), `cargo check` client i src-tauri, `tools/bramki-przed-push.mjs` (wymaga `git fetch` i merge-tree). Powód: czas i pamięć na maszynie, a FC nie wykonuje fetch ani push.

## 5. Ustalenie końcowe

FAIL. Kod tematu poprawnie przenosi dane silnika i funkcje wyliczane, a zarzuty 1, 4, 5 są zasadnie naprawione. Wada, która wymaga kolejnej rundy, to ustalenie A: cztery z dwunastu kluczy nie są porównywane z pinem, a ich rozbieżność nie jest ani zgłoszona w zarzutach, ani chroniona testem. Rozbieżność danych jest pre-existing i wymaga decyzji orkiestratora (osobny temat na synchronizację danych), ale sam fakt braku zgłoszenia i testu jest po stronie tematu. Zarzuty 2, 3 i 6 wymagają decyzji orkiestratora; zarzut 5 ma nity do poprawy w komentarzu dekodera.

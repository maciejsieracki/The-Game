# #310 D4 — raport Operatora r3

**Status:** DONE / Operator r3, uzupełnienie statycznego rozpoznania.  
**Dispatch r3:** `afb1ef5cd1b4b5274e3e5fd34c786b456d3cd061`  
**WEB:** `07d2fbd72f758705f8e1d59cc4968027ffbafe75`  
**Rust baza:** `dc287e5411a1547a474e63bb9e00416fd304275d`

## Wyniki odtworzenia

Użyłem Node 24.22.3 i TypeScript 5.9.3 przypiętego w `gra/package-lock.json`. SHA-512 archiwum TypeScript w scratch odpowiada `integrity` z locka. Nie uruchamiałem Cargo ani kompilacji Rust.

| Probe | Wynik |
|---|---|
| `probe-d4.cjs`, clean | EXIT 0 |
| `probe-d4.cjs --mutant-fixture-cap` | EXIT 1 przez oczekiwane `D4-CATALOG-CAP-PARITY-FAIL` |
| `catalog-parity-r3.cjs` — siedem katalogów | EXIT 0 |

Probe odtwarza `loadGameData()` i `advanceCityEconomy()` z pinu WEB; zachowuje wcześniejszy test Steli (`kultura` 1 → 2 po zmianie tylko testowej kopii wiersza w pamięci) i utrzymanie Wojownika (wejściowe 1, wynik economy 4). Rozszerzenie załadowuje przypięte `terrain-improvements.ts` i wywołuje jego `applyImprovementBonuses()` dla `lodzie_rybackie`: Node obserwuje plony `żywność/praca/handel = 6/6/6`. Nie modyfikuje producenta ani żadnego pliku przypiętego produktu.

Reprodukowalne artefakty: [sonda WEB](r3/probe-d4.cjs), [clean](r3/d4-clean.log), [mutant](r3/d4-mutant.log), [parity 7 katalogów](r3/catalog-parity-r3.cjs), [wynik parity](r3/catalog-parity-r3.log), [status](r3/run-status.txt), [integrity runtime](runtime-integrity.txt).

## Siódmy katalog: osobne pochodzenie i użycie

`terrain-improvements.json` jest osobnym, statycznym plikiem `gra/data/terrain-improvements.json`. WEB-owy `gra/src/game/terrain-improvements.ts:6` importuje go bezpośrednio i tworzy `IMPROVEMENTS` (linia 29). To nie jest pole obiektu `GameData` zwracanego przez `gra/src/data/loader.ts`: loader ekonomiczny importuje inne katalogi, a nie ten plik. Pochodzenie zostało sprawdzone w skrypcie asercjami względem obu przypiętych źródeł. Użycie WEB jest wywoływane: `gra/src/game/economy.ts:45` importuje `applyImprovementBonuses`, `tileYield()` stosuje je dla warstw heksu przy linii 468; helper czyta wiersz JSON w `terrain-improvements.ts:172–180`. Osobne użycia obejmują m.in. stawki zasobów terytorialnych w `turn-economy.ts`.

Po stronie Rust istnieje statyczny plik `rust-port/engine/data/terrain-improvements.json`. `src/data/terrain_map.rs` osadza go przez `include_str!`; `data/loader.rs:218` deklaruje typowaną pozycję loadera. Domena `domain/improvements.rs:477` importuje osadzony JSON, `improvement_catalog()` parsuje go raz przez `OnceLock` (`631–636`), a funkcje domenowe odczytują jego wiersze, np. normalizacja klucza (`701`) i bonus plonów (`882–903`). `domain/improvement_build.rs:945,988` również odczytuje wiersze katalogu. Istnieje test parsera `tests/data_compliance.rs:320–325`, a test `p6_repin_autoimpr_terrain.rs:193` ćwiczy obliczenia bonusu.

Te definicje i konsumenty potwierdzają Rust-ową reprezentację/parser i osobne funkcje domenowe. Nie traktuję tego jako dowodu, że kontekst zwykłej ekonomii jest podpięty do zwykłego `AdvanceTurn`: w przypiętym `bridge.rs` komenda deleguje do `PlayableGame::advance_turn()`, a poprzedni statyczny przegląd nie znalazł produkcyjnego konstruktora `GameEconomyContext` w ścieżce tej tury. Nie uruchamiałem Rust; zachowanie runtime Rust pozostaje poza tą sondą.

## Siedem plików: bajty i konkretna semantyka

`catalog-parity-r3.cjs` porównuje każdy z siedmiu plików WEB/Rust i zapisuje po obu stronach SHA-256, rozmiar i równość bajtów. Sześć wcześniejszych wyników się nie zmienia: `civ-matrix.json`, `wonders.json`, `society-params.json` są identyczne bajtowo; `units.json`, `buildings.json`, `econ-params.json` różnią się bajtami. Nowy katalog także różni się: WEB 48 204 B, SHA-256 `4146751698371020b38039df974ef665200d1c71c69f27626901b9c31c523b4f`; Rust 47 162 B, SHA-256 `75026d1909fe65c74cb90bf64a6d7cfc7b2d8ef6b65732de63bec8edd7bf6950`.

Różnica `lodzie_rybackie.bonus` jest semantyczna, nie tylko bajtowa. WEB ma `żywność/praca/handel = 6/6/6`; Rust ma `2/3/3`. Probe wykonuje funkcję WEB i obserwuje `6/6/6`, a parity script odczytuje oraz porównuje tę samą ścieżkę JSON po obu stronach. To potwierdza rozbieżność źródeł danych, nie skutek wykonawczy w Rust.

## Rozdzielenie katalogów od zapisu i odtworzenia

WEB utrwala stan instancji zawierających klucze ulepszeń, a nie definicje katalogu. `SaveGame.mapSnapshot` jest deklarowany jako snapshot siatki w `gra/src/game/save.ts:456–468`; `buildSaveGameSnapshot()` przypisuje `serializeMapForSave(map)` (`gra/src/main.ts:37483`). Serializer zapisuje indeksy tekstów `ulepszenie`, warstw `ulepszenia` i `improvementKey` (`gra/src/map/mapSnapshot.ts:223–234,240–264`), a odtworzenie buduje z nich pola heksów (`309–337`). `loadMapForSave()` używa tego snapshotu przy odczycie (`gra/src/game/load-map-source.ts:49+`). Równolegle zapis miasta zawiera `cityBuilt` z ID budynków, a zapis jednostek i miast zawiera ich instancje (`save.ts:349–353,398–401`); `deserializeGame()` przywraca te instancje i ID (`719–730`). Definicje `terrain-improvements.json`, `buildings.json` ani `units.json` nie są polami zapisu; pochodzą ze statycznych importów plików przy uruchomieniu. Nie przedstawiam sondy jako odczytu istniejącego zapisu — granica jest statycznie odczytana z producentów snapshotu i loaderów.

## R-PROC i zakres

Pracowałem w osobnym `/workspace/scratch/62ccd77a6698/d4-r3-operator`. Odczytywałem wyłącznie piny; zmiany są wyłącznie lokalnymi artefaktami Operatora. Nie dotykałem produktu, Git refs ani remote. Nie uruchamiałem Evaluatora, Obrony ani Final Control.

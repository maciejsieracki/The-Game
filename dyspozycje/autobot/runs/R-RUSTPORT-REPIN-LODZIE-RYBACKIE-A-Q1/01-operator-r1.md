# Operator r1 — repin łodzi rybackich A-Q1

## Wynik

**Oracle kafla: PASS.** Odtworzono niezmienione ciało `gra/src/game/economy.ts::tileYield` z Web `a063997827f7bed2082529a408fa369f571c8442`, razem z jego rzeczywistymi helperami i danymi JSON. Własny fixture ma wyłącznie minimalne mapowanie etykiety źródłowej `Wybrzeże` na istniejący enum `plytkie_morze`; sam wynik i logika kafla pochodzą z przypiętego Weba. Sześć przypadków (epoki 1/2/3 × ustawienie wzrostu false/true) porównuje dokładnie ten sam przechodni kafel bez ulepszenia i z `lodzie_rybackie`, bez rzeki i lasu.

**Pełnego `cityYieldPerTurn` nie wykonano.** Moduł w tym pinie jest czystym TypeScriptem, ale funkcja zależy od ekonomii budynków, macierzy cywilizacji, podziału handlu i pracy oraz helperów z `production.ts`, `civ-matrix.ts` i `cities.ts`. Samo uruchomienie jej z właściwą obsługą tych zależności wymagałoby sondy większej niż zakres tego oracle; nie zastępowałem tych zależności atrapami. Repo nie było budowane, nie uruchamiano `gra` ani Cargo. Dokładne wejście proponowanego testu produkcyjnego jest podane niżej.

## Źródła i zachowanie Web

- Dispatch: `f4acbc34f57f7158194a48f1df095d8ebfeaa65e`, plik `dyspozycje/autobot/runs/R-RUSTPORT-REPIN-LODZIE-RYBACKIE-A-Q1/00-dispatch.md`.
- Web: `a063997827f7bed2082529a408fa369f571c8442`.
- Rust do oceny: `b6f6a999bd1983dd638644f68e1479c56cbb9539`.
- Źródło przełącznika: `gra/src/game/econ-era-rebalance.ts` (domyślnie false; `normalizeWzrostSurowcowZEpoka(raw)` zwraca true wyłącznie dla `raw === true`; brak/null/wartość błędna w starym zapisie normalizuje się do false). `gra/src/main.ts` stosuje normalizację przy uruchomieniu nowej gry i przy wczytaniu; kreator domyślnie ustawia false.
- Dla przypiętych danych: `eraRebalansAktywny=true`, `przychodyUlepszenStałeEpoka1=true`. `isEraRebalanceImprovementFlat()` daje true przy braku ustawienia/wartości false, więc ulepszenie pozostaje na wartości epoki 1; true dla przełącznika wzrostu wyłącza stałość. `tileYield` dodaje wynik helperów ulepszeń do bazowego wiersza terenu, a następnie ogranicza nieujemne kanały.
- Rzeczywisty wiersz `terrain-yields.json` dla `Wybrzeże`: żywność 3, praca 2, handel/podatek 2. Rzeczywisty wiersz `terrain-improvements.json` dla `lodzie_rybackie`: +6 żywności, +6 pracy, +6 handlu.

| Epoka właściciela | Brak ustawienia / false (płasko): Δ żywność / praca / handel | Wzrost true: Δ żywność / praca / handel |
|---:|---:|---:|
| 1 | 6 / 6 / 6 | 6 / 6 / 6 |
| 2 | 6 / 6 / 6 | 7 / 7 / 7 |
| 3 | 6 / 6 / 6 | 8 / 8 / 8 |

W każdej z sześciu komórek pozostałe kanały Δ drewno/kamień/glina/ruda/ruda_żelaza wynoszą 0. Przypadek legacy-save jest osobno jawny w macierzy jako `missing/legacy-save`; normalizacja w Web daje false. Kontrola czułości zmienia wyłącznie źródłową żywność łodzi `6→7`: Δ żywność rośnie dokładnie o 1, wszystkie pozostałe kanały różnicy pozostają 0.

## Aktualne pokrycie Rust i luki względem nowego pinu

Odczytano testy i wektory w bazie Rust `b6f6a999bd1983dd638644f68e1479c56cbb9539`:

| Plik/test | Faktyczne pokrycie i źródłowy pin wektora | Znaczenie dla tego zadania |
|---|---|---|
| `p6_repin_ekonomii_era.rs` / `era_tile.json` | 1760 kafli, 5 terenów × 2 nakładki × rzeka × 11 zestawów ulepszeń × 8 wartości epoki; test bitowy pełnych kanałów i granice 1/2/3. Komentarz wskazuje hybrydowy Web fixture `331ef699b` + `terrain-improvements.ts` z `247f1ef2a`. | Weryfikuje skalowanie epok, ale nie nowe ustawienie flat/growth ani pin A `a063…`. Obecny test strukturalny nie sprawdza flagi.
| `p6_repin_d2_imp.rs` / `imp-main.json` | 2000 kafli (8 kanałów), 400 sum Step 1, 800 pełnych wyników `cityYieldPerTurn` (18 kanałów), 1900 wywołań szczęścia budynków; wektor sam deklaruje Web `91dc998a5f1b51ad29e0f4785edfd45655445c53`. | Jest istniejąca ścieżka do pełnego wyniku miasta, lecz to stary pin, ustawienie `wlasciciel_era=None` w tile fixture i brak nowego przełącznika.
| `p6_adv_q4_pipeline.rs` / `q4.json`, `q4c.json` | Produkcyjna pętla `advance_city_economy_loop`; 642 zwykłe i 80 ręczne scenariusze, 7 map. Wektory deklarują `f873221eeb497dc8351716f4dd882fd5506731af`; JSON zawiera łodzie, lecz to stare, niezależne fixtures. Test buduje `TerrainContext` i wywołuje pętlę produkcyjną. | Najwęższe istniejące miejsce integracyjne dla nowego asercyjnego scenariusza tyku. Nie należy twierdzić, że fabryka starego Q4 wygenerowała aktualny pin A ani że liczba wystąpień klucza łodzi to liczba przypadków wyniku.

W kodzie Rust `improvement_yield_for_era` w `improvements.rs` skaluje już bazę o +1/+2 dla epok 2/3, ale nie ma parametru nowego ustawienia. `tile_yield_full` otrzymuje `wlasciciel_era`; tick tworzy wejścia w `turn_economy_loop.rs` i liczy wynik przez `city_yield_per_turn_from_worked_imp`. `TerrainContext` niesie mapę i tabelę terenu, a wywołania rankingu/przypisywania pól (`turn_economy_territory.rs::city_worked_hexes`, resource helpers) liczą przez `hex_tile_yield`. Podgląd nakładek w `overlays_view.rs::map_hex_yield` także wywołuje `hex_tile_yield` z epoką właściciela. Sama poprawka w ścieżce tyku zostawiłaby więc rozjazd z podglądem/oceną pól.

## Plan składniowy Rust dla części B

1. Dodać mały jawny typ trybu, np. `ImprovementYieldMode::{FlatEpoch1, GrowWithOwnerEra}`; tryb `FlatEpoch1` ma być zgodny z brakiem ustawienia w Webie.
2. Przekazać tryb jawnie w wejściu kafla do `tile_yield_full` i do funkcji `improvement_yield_for_era`; nie używać globalnego mutowalnego stanu. Przy trybie płaskim zwrócić bazowe bonusy ulepszeń, przy trybie wzrostowym zachować już istniejące reguły epok.
3. Utrzymać jedno źródło trybu dla odbiorców: pole w `TerrainContext` dla tyku, rankingu/przypisywania i resource sums; analogiczne jawne pole w `OverlaysWorld` albo argument `map_hex_yield` przekazany od wspólnego stanu widoku. Każda konstrukcja `WorkedTileImpInput` w `turn_economy_loop` bierze tryb z tego kontekstu. Zachować przekazanie `owner_era` niezależnie od trybu.
4. Zostawić API `city_yield_per_turn_from_worked_imp` jako agregator; dodać test bezpośrednio na wejściu kafla oraz test integracyjny przez `advance_city_economy_loop`/Q4, który uruchamia identyczny stan raz flat i raz growth. To sprawdzi ten sam tryb w realnym tyku bez zmiany save.

### Proponowany test B z pinem A

Wygenerować własny nowy fixture Webem `a063997827f7bed2082529a408fa369f571c8442`, nie przepinać metadanych starego Q4. Dla testu tyku: jedno miasto właściciela `7`, epoka właściciela `3`, centrum na zwykłym lądzie, populacja dodatnia i jeden sąsiadujący przechodni heks `plytkie_morze` przypisany ręcznie temu miastu; heks ma `nakladka=brak`, `maRzeke=false`, dokładnie `ulepszeniaKeys=["lodzie_rybackie"]`, bez drugiego ulepszenia. Ten sam `BuildMap`, miasto, przypisanie, budynki i `AdvanceLoopInput` uruchomić dla obu trybów. Oracle kafla przed agregacją: baza łodzi = `(3,2,2)`, flat = `(9,8,8)`, growth = `(11,10,10)` w `(żywność, praca, handel)`. Przez wynik miasta asercje powinny sprawdzić `pracaTerenu` / brutto pracy i `handelBrutto` (lub odpowiadające pola `LoopYield`) z różnicą +2 od dwóch skalowanych pól; pełny Web `cityYieldPerTurn` oracle należy osobno wygenerować z tego samego scenariusza, jeśli B chce porównywać końcowy wynik po budynkach/sliderach. Dodatkowo epoka 1 musi być równa w obu trybach, a brak ustawienia mapować na `FlatEpoch1`.

## Odtworzenie

Z katalogu `/workspace/scratch/62ccd77a6698`:

```sh
node fishing-a-operator/reproduce-tile-oracle.mjs > fishing-a-operator/web-tile-oracle.json
node -e "const x=require('./fishing-a-operator/web-tile-oracle.json'); console.log(JSON.stringify({pin:x.pin,cases:x.cases.map(c=>({era:c.era,growthSetting:c.growthSetting,flat:c.flat,delta:c.delta})),sensitivity:x.sensitivity},null,2))"
```

Wyniki są również w `web-tile-oracle.json`. Skrypt pobiera źródła wyłącznie przez `git show <pin>:<path>`, wycina niezmienione funkcje i uruchamia ich tymczasową kopię przez Node `--experimental-strip-types`; kopię usuwa po udanym odpaleniu. Własne są tylko adapter etykiety terenu, minimalne wejście kafla i asercje/fixture. Zależności: Node z natywnym strip-types oraz lokalne repo `the-game` z pinem osiągalnym. Nie użyto Cargo, build/dev ani modyfikacji repo.

## Izolacja

Jedynymi zapisami są w tym nowym katalogu: ten raport, `reproduce-tile-oracle.mjs` i `web-tile-oracle.json`. Wykonano wyłącznie odczyty Git w repo źródłowym; brak checkoutu, fetch, zmian gałęzi/worktree i zmian repo. Nie dotykano innych katalogów ani raportów.

# Obrona r1 — A-Q1 repin łodzi rybackich

## Rozstrzygnięcie zarzutów

### 1. Rzeczywiste `cityYieldPerTurn`

Zarzut trafny wobec raportu 01: opis zależności nie dowodził blokady. Wykonałem sondę z aktualnego Web pina `a063997827f7bed2082529a408fa369f571c8442`; nie używa ona generatora starych wektorów. Bundluje przypięty `economy.ts` wraz z jego rzeczywistymi importami i danymi, następnie woła niezmienione funkcje `tileYield` i `cityYieldPerTurn`. Jedyna instrumentacja źródła to dodanie słowa `export` w pamięci do prywatnego `buildTerrainYields`; ciało helpera jest niezmienione. Nie budowałem ani nie uruchamiałem gry.

Fixture ma jeden kafel `plytkie_morze` / brak nakładki / bez rzeki / `lodzie_rybackie`, `wlascicielEra=3`, miasto bez budynków i ludności 0, prawdziwe parametry `econ-params.json` dla normal. Wyniki pełnej funkcji miasta (oraz bezpośrednio kafla):

| Ustawienie | Tryb flat | Kafel żywność/praca/handel | Miasto żywność brutto / praca terenu / handel brutto | Wynik miasta żywność / praca / nauka / pieniądz |
|---|---:|---:|---:|---:|
| Brak (legacy save) | tak | 9 / 8 / 8 | 9 / 8 / 8 | 9 / 8 / 5 / 2 |
| false | tak | 9 / 8 / 8 | 9 / 8 / 8 | 9 / 8 / 5 / 2 |
| true | nie | 11 / 10 / 10 | 11 / 10 / 10 | 11 / 10 / 6 / 3 |

Między wzrostem i flat w `cityYieldPerTurn`: żywność brutto +2, praca terenu +2, handel brutto +2, finalna żywność +2, praca +2, nauka +1 i pieniądz +1; inne raportowane kanały bez zmiany. Przełącznik missing zachowuje płaski wynik. Pełne wyniki oraz lista 117 rzeczywistych wejść bundla są w `city-yield-exact-source.json`; odtworzony stdout w `city-yield-exact-source.log`.

Próby dostępu do esbuild oraz dokładne komunikaty błędów zapisano w `city-yield-attempt.txt`. Ostatecznie skrypt działał z esbuild 0.28.2 obecnym read-only w sibling scratch. Skrypt sam pobiera tylko pinned `gra/src` i `gra/data` przez `git archive` do tymczasowego katalogu w tym własnym runie, a po sondzie go usuwa. Narzędziem jest `ESBUILD_API=.../node_modules/esbuild node fishing-a-operator/reproduce-city-yield-exact.mjs`; w środowisku ze zwykłym dostępem do npm alternatywny setup zapisano w pliku próby.

### 2. Epoka ownera w teście B

Zarzut trafny. W bazie Rust `owner_era_for` w `turn_economy_advance.rs` sprawdza `input.resolvers.owner_era`; bez resolvera zwraca `player_era` tylko dla `owner_id == 0`, a dla dowolnego niezerowego ownera zwraca `1.0`. `turn_economy_loop.rs` wpisuje tę wartość do `WorkedTileImpInput.wlasciciel_era`.

Test B musi mieć resolver jawnie przypisujący ownera 7 do epoki 3 (i przechować closure przez wywołanie tyku):

```rust
let era_by_owner = BTreeMap::from([(7_i64, 3.0_f64)]);
let resolve_owner_era = |owner_id: i64| {
    era_by_owner.get(&owner_id).copied().unwrap_or(1.0)
};
let input = AdvanceCityEconomyInput {
    player_era: 1.0,
    resolvers: AdvanceResolvers {
        owner_era: Some(&resolve_owner_era),
        // pozostałe resolvery fixture'u bez zmian
    },
    // ...
};
```

Dla negatywnej kontroli powtórzyć ten sam owner 7 / mapę / kafel / growth-mode z `owner_era: None`; wtedy `owner_era_for` musi dać `1.0`, mimo `player_era=3.0`. Przy epokowym wzroście łodzie w ep. 1 zachowują bazowy bonus: ten sam tile/city ma 9/8/8 w obu trybach. To potwierdza, że wynik 11/10/10 w pozytywnej gałęzi wynika z resolvera 7→3. Ten fixture testuje osobną oś epoki; jawny tryb `FlatEpoch1`/`GrowWithOwnerEra` opisany w raporcie 01 nadal musi być przekazany niezależnie do kafla i produkcyjnego tyku.

## Odtworzenie

```sh
ESBUILD_API=/workspace/scratch/9487178d8043/civ-stone-check.kagImX/gra/node_modules/esbuild node fishing-a-operator/reproduce-city-yield-exact.mjs
```

Skrypt rozwiązuje repo `../the-game` względem własnego katalogu, przypina SHA Web jawnie w kodzie i nie zmienia repo. Wersja esbuild użyta w pomiarze: 0.28.2. Wszystkie nowe deliverables tej obrony są tylko w `fishing-a-operator/`; oryginalny `01-operator-r1.md` pozostaje bez zmian.

## Granice wykonania

Bez Cargo, bez game build/dev, bez checkout/fetch/zmiany gałęzi i bez zmian w repo źródłowym. Utworzono wyłącznie dowody/raporty w katalogu własnym Operatora; zależności i tymczasowe źródła Web zostały usunięte po wykonaniu sondy.

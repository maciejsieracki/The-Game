# #310 V6 · Operator r1/5 · wektory natywnego dostępu

**Wynik: PASS dla wektorów referencyjnych WEB.** Wykonano produkcyjne funkcje pinu przez wydobycie wybranych funkcji TypeScript i wstrzyknięcie jawnych, kontrolowanych wejść. Nie uruchamiano Rust ani Cargo; wektory nie dowodzą parytetu Rust, adaptera sesji ani podłączenia #304.

## Bramka zakresu

- Dispatch `55e099b2e1cd4ee44991ed5a07e8f3c5125a9eeb` i baza `ab267a62eaaa5a090db46857646e790e984a9f53` istnieją. Ref `origin/codex/rust-port-queue` istnieje; jest przodkiem bazy. Repo czyste przed odczytem. Katalog tej roli zawierał wyłącznie `00-dispatch.md`. Commit dispatchu dodaje wyłącznie ten plik. Bez checkoutu, bez zmian repo i bez publikacji.
- WEB pin: `07d2fbd72f758705f8e1d59cc4968027ffbafe75`. Rust pin dla późniejszej próby: `dc287e5411a1547a474e63bb9e00416fd304275d`.
- Promień miasta nie używa stałych testowych: `CITY_RANGE_MIN` i `CITY_RANGE_CAP` pobrano z `gra/data/miasto-params.json` pinu — odpowiednio 5 i 15.

## Wyniki

`probe-resource-matrix.mjs` wydobywa i wykonuje dokładny `ownerHasNativeResourceAccess` z `gra/src/main.ts:5753–5785`, funkcje zasobów z przypiętych modułów oraz rzeczywiste funkcje pinu `buildAllTerritoryNodes`, `createOwnerImprovementsCache`, `cityRangeForPopulation`, `territoryOwnerAt` i `normalizeImprovementKey`. Dla każdego klucza przygotowano pozytywny i niezależny negatywny wektor, z miejskimi budynkami, złożem/stockiem tam, gdzie wymaga tego reguła, oraz własnym/obcym ulepszeniem:

| Klucz | Dodatni przypadek | Niezależne negatywne przypadki |
|---|---|---|
| `braz` | Kopalnia miedzi ownera + odlewnia brązu | brak kopalni; brak odlewni; tylko kopalnia rywala |
| `zelazo` | Kopalnia żelaza na złożu żelaza + stock żelaza + odlewnia żelaza | nieprawidłowe złoże; brak stocku; brak odlewni; tylko kopalnia rywala |
| `cegla` | Glinianka ownera + cegielnia | brak cegielni; tylko glinianka rywala |
| `zloto` | Kopalnia złota ownera | brak kopalni; tylko kopalnia rywala |
| `kon` | Stadnina ownera na złożu koni | nieprawidłowe złoże; tylko stadnina rywala |

Każdy dodatni zwrócił `true`, każdy negatywny `false`. Żelazo odczytuje stock przez przypiętą `citySurowceSumForOwner` + `sumCitySurowce`; zasób w nieprawidłowym złożu nie wystarczył. Złoto nie wymaga złoża, stocku ani dodatkowego budynku w regule helpera.

Osobny, pierwszej kolejności podzbiór w `probe-gold-territory.mjs` mierzy granicę terytorium z konkurencyjnym miastem. Miasto ownera 0 w `(0,0)` ma populację 5.99, rywal w `(12,0)` ma 6; kopalnie złota leżą w `(6,0)` i `(12,0)`. Przy 5.99 promień 5 i heks `(6,0)` należy do rywala, więc natywny dostęp ownera 0 = `false`. Po zmianie wyłącznie populacji ownera 0 na 6 promień wynosi 6; remis w odległości 6 rozstrzyga pierwszy węzeł, kopalnia staje się własna, dostęp = `true`. Mutant w pamięci, który pomija `placedImprovementsForOwner` i podaje globalną mapę, błędnie przyznaje złoto przy 5.99 przez kopalnię rywala; oczekiwany mutant zwraca exit `1`.

### Zakres zależności kultury/epoki

Po stronie WEB dokładny `ownerHasNativeResourceAccess` (`main.ts:5753–5785`) nie odczytuje kultury ani epoki. Pośrednia ścieżka własności ulepszeń używa pozycji/populacji miast (`buildAllTerritoryNodes`, `main.ts:5667–5678`) i przypiętego `territoryOwnerAt`. `cityRangeForPopulation` w `okolica.ts:46–50` stosuje `Math.floor`; promień jest więc niezmienny dla `p` i `floor(p)` przy skończonym, nieujemnym `p`. Konkurencyjny przypadek 5.99→6 został wykonany na wyniku dostępu, nie tylko na promieniu.

W Rust pinie `turn_economy_inputs_native.rs::owner_has_native_resource_access` (`dc287e5411a1547a474e63bb9e00416fd304275d`, `:162–214`) nie ma argumentu epoki ani odczytu `kultura_by_city`; natomiast `placed_improvements_for_owner` i `build_all_territory_nodes` pośrednio używają populacji, a `terrain::city_range_for_population` flooruje ją (`:251–295`). Oddzielne `empire_active_resource_labels_for_owner` (`:253–285`) czyta kulturę i przekazuje `owner_era`. Funkcja z grantami `owner_native_or_trade_zloto_access` jest poza zakresem.

To mapowanie dotyczy dokładnej funkcji pomocniczej, nie kompletnego runtime: `PlayableCity.population: u32` nie przyjmuje ułamkowego pola znanego WEB save, a adapter `StateSourcesWorld` musi zmapować pełne miasta, budynki, ulepszenia, mapę, złoża, właścicieli heksów i stock. Nie uznaję tego testu za wykonanie zwykłego tyku Rust.

## Artefakty, źródła i odtworzenie

- Pełna macierz wejść i zmierzonych wyników: `resource-matrix-vectors.json`; log: `resource-matrix-probe.log`.
- Złoto i granica terytorium: `gold-territory-vectors.json`; log: `gold-territory-probe.log`.
- Skrypty: `probe-resource-matrix.mjs`, `probe-gold-territory.mjs`. JSON zawiera Git blob SHA-1 oraz SHA-256 każdego odczytanego pliku pinu. Główne źródła to `main.ts` (`79f83d76a5cfffa06ba2327dc7bb58e4c9885c60`), `trade-routes.ts` (`4fcee7803442a8294f1b43aa806dbb5d7cf28029`), `territory.ts` (`89d9220b9530a811ca20d9fdab54db128032254b`), `okolica.ts` (`0be482fb53db0665e22b2f9c1e80d15db0750f80`), moduły brązu/żelaza/złota/zwierząt oraz przypięte katalogi JSON (pełny wykaz w artefaktach).

Odtworzenie w Node `v24.22.3` (TypeScript `stripTypeScriptTypes`):

```sh
NODE_NO_WARNINGS=1 node probe-gold-territory.mjs /workspace/scratch/62ccd77a6698/The-Game
NODE_NO_WARNINGS=1 node probe-resource-matrix.mjs /workspace/scratch/62ccd77a6698/The-Game
```

Mutant jest uruchamiany przez skrypt złota jako osobny proces; pominięcie filtra terytorialnego zakończyło się oczekiwanym kodem `1`. Logi są stdout JSON, zatem porównywalne bajtowo przy tym samym Node i wejściu.

SHA-256:

- `probe-gold-territory.mjs`: `9478d499aefb27e73a0a7616990c71ae771dd052d7a6c70afaf8ee43deb216e3`
- `gold-territory-vectors.json` i `gold-territory-probe.log`: `571f0758e1137fc97ce7634afa13d7bcdc541c89143d43e316f3016f2abf2e37`
- `probe-resource-matrix.mjs`: `a622015097fa214b4e5bed58ff02786761a42590995402fe59de2134ea9217b9`
- `resource-matrix-vectors.json` i `resource-matrix-probe.log`: `a22e50a08dffaaa2aec9b85549ec4027a3f12880327f2e379a79f8cc9bb5ab66`

**Poza zakresem:** uruchomienie Cargo/Rust, test wykonania adaptera `PlayableState`, `AdvanceTurn`/#304, trasy i granty, aktywne etykiety, zapis/restore. Brak bramki Cargo dla wektorów WEB.

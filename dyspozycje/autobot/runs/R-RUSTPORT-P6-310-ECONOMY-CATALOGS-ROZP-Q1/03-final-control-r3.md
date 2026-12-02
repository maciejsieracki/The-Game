# #310 D4 — Final Control r3

**Zakres:** domknięcie wyłącznie statycznego rozpoznania D4.  
**Dispatch r3:** `afb1ef5cd1b4b5274e3e5fd34c786b456d3cd061`  
**Kandydat Operatora:** `3657f09b4b019e8ac352de2064000863daea6b37`  
**Ocena Evaluatora i pełny runtime integrity:** `c86be9f8d46f2afea2c5b8ae06fbac5b54c4466d`  
**Piny:** WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75`; Rust `dc287e5411a1547a474e63bb9e00416fd304275d`.

## Werdykt per zarzut

Evaluator r3 podał pustą listę (`[]`); Obrona nie była wymagana. Brak zarzutów do rozstrzygnięcia. Niezależne odtworzenie kryterium r3 zakończyło się `PRAWDA`. D4 jest gotowe do domknięcia jako rozpoznanie; ten werdykt nie obejmuje integracji ani zmian produktu.

## Niezależne testy r3

Na osobnym Node, z odczytem źródeł przez piny Git:

| Kontrola | Wynik |
|---|---|
| `r3/probe-d4.cjs`, clean | EXIT 0; `loadGameData()` i `advanceCityEconomy()` dały kulturę 1 oraz upkeep Wojownika 4; wywołanie WEB `applyImprovementBonuses()` dało łodziom rybackim żywność/pracę/handel `6/6/6` |
| Ta sama sonda z mutantem fixture | EXIT 1 przez oczekiwaną `D4-CATALOG-CAP-PARITY-FAIL`; zmiana wyłącznie kopii w pamięci podniosła kulturę z 1 do 2 |
| `r3/catalog-parity-r3.cjs` | EXIT 0; siedem plików, piny, rozmiary, SHA-256, równość bajtów i semantyczny przykład porównane |
| TypeScript | `5.9.3`; SHA-512 archiwum `sha512-jl1vZzPDinLr9eUt3J/t7V6FgNEw9QjvBPdysz9KfQDD41fQrC2Y4vKQdiaUpFT4bXlb1RHhLpp8wtm6M5TgSw==` zgodny z lockiem WEB i `runtime-integrity.txt` |

Clean i parity logi są bajtowo identyczne z niezależnym rerunem Evaluatora. Mutant potwierdza tę samą oczekiwaną asercję; suma jego logu różni się od artefaktu Evaluatora ze względu na lokalną ścieżkę/ramkę Node. Nie traktuję tego jako różnicy wyniku.

### Wynik siedmiu katalogów

`civ-matrix.json`, `wonders.json`, `society-params.json` są identyczne bajtowo. `units.json`, `buildings.json`, `econ-params.json` oraz `terrain-improvements.json` różnią się bajtami. Dla siódmego katalogu: WEB 48 204 B, SHA-256 `4146751698371020b38039df974ef665200d1c71c69f27626901b9c31c523b4f`; Rust 47 162 B, SHA-256 `75026d1909fe65c74cb90bf64a6d7cfc7b2d8ef6b65732de63bec8edd7bf6950`.

Rozbieżność `lodzie_rybackie.bonus` jest semantyczna: WEB `6/6/6`, Rust `2/3/3` dla żywności/pracy/handlu. WEB probe wykonuje przypięty helper i obserwuje `6/6/6`; parity potwierdza wartości obu źródeł. To dokumentuje rozjazd danych, nie wykonawczy skutek w Rust.

## Pochodzenie, zapis i granica Rust

WEB `terrain-improvements.json` jest osobnym katalogiem, importowanym przez `terrain-improvements.ts`, poza polem `GameData` z `loader.ts`. WEB `economy.ts` wywołuje `applyImprovementBonuses` w `tileYield()`. Rust zawiera tę samą nazwę pliku jako statyczne źródło, typowane pole loadera, parser katalogu `improvement_catalog()` i konsumentów domenowych. R3 poprawnie oddziela to od `buildings.json` i jego pola `upgradeFrom`.

Kontrola save/restore potwierdza granicę statycznie: snapshot mapy zapisuje indeksy kluczy ulepszeń i odtwarza je z tekstowego słownika; `SaveGame` zawiera stan mapy i instancje/ID, nie definicje bonusów z katalogu. Nie wykonano roundtripu istniejącego zapisu i raport tego nie sugeruje.

W Rust bridge `AdvanceTurn` deleguje do `PlayableGame::advance_turn()`. W przypiętym `engine/src` `GameEconomyContext` oraz funkcje ticku są zdefiniowane, lecz nie znaleziono produkcyjnego konstruktora/konsumenta w ścieżce zwykłej tury. Faza Economy ma osobną obsługę ticku oblężenia. Wniosek o braku wykazanego podłączenia kontekstu zwykłej ekonomii jest poprawnie ograniczony do statycznego readbacku. Nie uruchamiałem Rust ani Cargo.

## Kompletność dispatchu, zakres i licznik

`00-dispatch-r3.md` zawiera ID/rundę, wyzwalacz i decyzję, zgodny GOAL, binarne kryterium z nazwanymi rerunami, piny, izolację/allowlistę, jawny routing modelu i effortu, regułę przeciw samooszukiwaniu oraz procedurę przy FAIL. Kryterium wymaga dowodu semantycznego i nie myli parsera Rust z produkcyjnym callsite. Kandydat `3657…` dodaje siedem artefaktów Operatora w katalogu runu; kontrola Evaluatora i mój diff nie wykazują zmian w `gra/`, `rust-port/` ani `src-tauri/`. Commit Evaluatora dodaje wyłącznie raport/logi runu. Nie zmieniałem refs ani plików produktu.

Korekta licznika jest jawna i zgodna z historią prób: `fa66c0638` to rozpoczęta próba 1 zakończona `BLOCK/INFRA`; `87fb13799` wraz z oceną `18d1be3ea` to próba 2. Stąd przed r3 było 2/5; obecna r3 jest trzecią rozpoczętą rundą (3/5). Historyczne nagłówki prób Operatora/Evaluatora zachowano, a korektę opisano w dispatchu r3 i historii prób — bez resetowania ID ani limitu.

## Status i lokalne SHA-256

**Status końcowy: PASS — można domknąć wyłącznie rozpoznanie D4.** Pusta lista zarzutów pozostaje pusta; probe, parity siedmiu katalogów, źródła, ograniczenia Rust, save/restore, zakres i licznik są odtworzone. Odkryta różnica katalogu została nazwana i udokumentowana jako rozbieżność, bez rozszerzenia zadania o jej naprawę.

Moje lokalne artefakty w `/workspace/scratch/62ccd77a6698/d4-r3-final`:

- `probe-d4.cjs`: `fe93f94b6b55ca6be0de17af6bc2153cb2040f5562d9c4717a346404e1a84cd3`
- `probe-clean.log`: `01ee15394bef6967eda3ba7a6bb6d0d4ba21af26fec64a9239906e18b2481a16`
- `probe-mutant.log`: `4eaab7741c62bdf12a876e307530096b78b9c1e520aaa2cb282b0b1c4c2a7b97`
- `catalog-parity-r3.cjs`: `5964386811a7ba3268d6b279deb2fad1f964d882ba68fa218fd1cee825beeaa5`
- `catalog-parity.log`: `a5016f4e15ec9ea38de368dea317b2c0418d183ad4d92baf02cdc4f1602e9728`

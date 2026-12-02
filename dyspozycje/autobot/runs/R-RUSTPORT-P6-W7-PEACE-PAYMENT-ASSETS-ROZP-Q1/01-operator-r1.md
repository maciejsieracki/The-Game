# W7 · pieniądz i surowce w zapłacie za pokój AI–AI

**Operator r1/5 · PASS rozpoznania.** Dispatch `ef92bc19ba17eb3521bb4bc38b38c2159153ae64`, Rust `b6f6a999bd1983dd638644f68e1479c56cbb9539`, WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75`.

## Wykonanie przypiętego WEB

Node 24.22.3 wykonał oryginalną `aiPeacePaymentAssets` (`main.ts:35821–35837`), `buildDiploTreasury` (`:22618–22646`), `ownerTreasury` (`:34864–34866`) i `ownerResourceStock` (`:23968–23976`). Oba rzeczywiste ticki są wywołane w `main.ts:43035,43041` i przekazują ten sam callback `assets` (`:35884`, `:35952`). W prośbach `planPeacePayment` przyjmuje `price.requiredPn` i te aktywa (`diplomacy-ai-forced-peace.ts:344–365`). Zmęczenie mnoży `price.requiredPn` przez współczynnik etapu i przekazuje koszyk do `planEscalatedPeacePayment` (`war-weariness.ts:270–276`). Przy zerowym limicie miast ten drugi zwraca plan z `planPeacePayment` (`:123–126`). W sondzie te istniejące funkcje i oba callbacki `price` wykonano oddzielnie. Śladem pomiaru jest `probe-payment-assets.mjs` z 14 SHA-256 źródeł sprawdzanych przed wykonaniem.

Zastąpione wejścia to `aiSkarbiecByOwner`, lista `cities` z `ownerId` i `surowce`, jedna zarejestrowana para AI w wojnie i ustawienie normalnej trudności. Użyłem po dwa wpisy magazynu przegrywającego, jego wpis bez pola `surowce` i wpis drugiego właściciela z dużym zapasem, który służy do sprawdzenia filtrowania właściciela. `diploMiastaWycenaDla` zwraca pustą listę i wywołanie planu cesji zakończyłoby sondę błędem. Właściwe ciało producenta zachowuje obie pętle. To wykonanie wycinków źródła na kontrolowanych wejściach. Zapis, pełna faza tury, podział wojennych ról, rozrachunek i finał traktatu pozostają poza eksperymentem.

Skarbiec bierze `Math.floor` przed filtrem `> 0` i wyceną. Skala 1 wynika z `diplomacy.json.wartosc_katalog.pn_zloto` oraz `diplomacy-value-catalog.ts:59–64,104–107`. Zapas najpierw sumuje surowiec po miastach danego właściciela, a potem stosuje dolną wielokrotność kroku handlu do sumy. Wycena dzieli znormalizowane sztuki przez krok i mnoży liczbę bloków przez cenę (`diplomacy-value-catalog.ts:252,278,309–355,380–385,414–432`). `econ-params.json.handel_surowce` daje glinie 2 PW za 10 sztuk i złotu magazynowemu 50 PW za 1 sztukę. Pieniądz i ten drugi zasób używają `id: zloto` z odrębnymi `kind` odpowiednio `zloto` i `surowiec_ilosc`.

| Wejście skarbiec / glina / złoto magazynowe | Próg sondy | Kolejność planu i pokrycie | Bilans odbiorcy / dawcy |
| --- | ---: | --- | --- |
| 0,9 / 9,75 / 0,9 | 1 | brak pozycji, 0 PW i niedobór 1 PW | 449 / 449 |
| 3,9 / 10 / 0 | 4 | 3 pieniądza, 10 gliny. Pokrycie 5 PW | 454 / 444 |
| 2,9 / 10,5 / 1,8 | 53 | 2 pieniądza, 1 złota magazynowego, 10 gliny. Pokrycie 54 PW | 503 / 395 |
| 397,9 / 10,5 / 1,8 | 449 | 397 pieniądza, 1 złota magazynowego, 10 gliny. Pokrycie 449 PW | 898 / 0 |

Dla trzeciego przypadku producent zwraca pieniądz, glinę i złoto magazynowe w kolejności katalogowej. Planner wybiera pieniądz pierwszy, potem sortuje zasoby ilościowe malejąco po wartości całej pozycji i bierze całe pozycje surowców. Remis zależy od `id`. Wartość 54 przy wymaganiu 53 wynika z wzięcia całych pozycji surowca (`diplomacy-ai-forced-peace.ts:164–215`). Dodatnie progi są wejściami diagnostycznymi do oryginalnego planera. Dla tej zarejestrowanej pary wojennej z relacją 10,15 oba oryginalne callbacki `price` zwracają `requiredPn=0`. Uruchomienie z tym argumentem w każdym z czterech przypadków daje pusty koszyk, pokrycie 0 i bilanse 449/449. Dla pokryć diagnostycznych sonda wykonuje ich rzeczywiste `balanceFor` i `loserBalanceFor`. Wyniki obu callbacków są zgodne w każdym wykonanym przypadku. Wniosek o użyciu danego dodatniego planu w pełnym ticku wymaga osobnego dowodu.

| Wariant na granicy 449 PW | Pokrycie | Bilans odbiorcy / dawcy | Bramka |
| --- | ---: | --- | --- |
| pin | 449 | 898 / 0 | przechodzi |
| cena bloku × sztuki | 467 | 916 / −18 | odmawia |
| bez `floor` na skarbcu | 450 | 899 / −1 | odmawia |

Każda mutacja zmienia jedno miejsce w wycinku. Mutacja sztuk podniosła również glinę w wektorze granicy kroku z 2 do 20 PW i złamała asercję pozycji. Mutacja bez `floor` zrobiła 1 PW z 0,9 pieniądza i złamała asercję pustego koszyka. Obie wyszły z `ERR_ASSERTION` i kodem 1. Dla pomiaru wartości i bramki wyjścia JSONL są zapisywane przed asercją. Dwukrotne odtworzenie każdego z trzech trybów dało identyczny JSONL (`cmp` EXIT 0).

## Ślad Rust

- `PlayableState.economy` (`playable.rs:618`) niesie `PlayableReplaceEconomy.ai_treasury_by_owner` i `city_stock` (`:533–547`). Drugi magazyn ma klucz id miasta i wartości `StockRecord`. Właściciel pochodzi z `PlayableState.cities` i `PlayableCity.owner_id` (`:367–381,596–603`). `set_owner_treasury` (`:1554–1564`) jest wpisem scenariuszowym, a `apply_dipl_deltas_to_state` (`turn_war_dipl_steps.rs:1063–1131`) rzeczywiście aktualizuje skarbce w fazie dyplomacji (`playable.rs:1862–1883`). `set_capital_stock` i zmiana jednostki (`playable.rs:1584–1594,1701–1729`) zapisują zasób dla ścieżek ludzkiej stolicy. Odczyt nie potwierdził cyklicznego wypełnienia AI `city_stock` przez główne wejście Playable.
- Istniejący typowany producent `dipl_steps_inputs` (`turn_war_inputs.rs:718–753`) dostarcza mapę skarbców i `Some(Vec<CityResourceState>)` dla D1–D7. Mapuje id i właściciela miasta, a `economy.city_stock` dołącza według id. Brak wpisu miasta daje pusty magazyn. Ścieżka wchodzi przez `build_war_inputs` (`:778–810`) i trafia do `run_dipl_steps` (`turn_war_pipeline.rs:360–380`). Mapa wejściowa D1–D7 zachowuje brakujący wpis skarbca jako brak wpisu. Dla samego producenta zapłaty WEB `ownerTreasury` daje w tym miejscu 0. `building_costs.rs:721–730` ma odczyt jednego klucza po miastach implementujących `StockCitySource`. `owner_resource_stock_all` filtruje osobno wartości nieskończone i NaN (`:698–718`). Właściwy odczyt sumy dla klucza i kolejność normalizacji trzeba zachować przy przyszłym odbiorcy.
- `ValueCatalog::default` (`diplomacy.rs:1886–1904`), `trade_step`, `normalize_resource_quantity` oraz `quantity_resource_pn_with_catalog` (`:1991–2049`) zawierają odpowiedniki cen i kroku. Porównanie odczytowe potwierdziło 15 cen oraz 13 kluczy ze stopniem 10. Normalne wiersze `cena_*` w kopii `rust-port/engine/data/econ-params.json` także są zgodne. Pełne pliki ekonomii mają różne SHA-256 (`WEB 2cc4f89c…`, `Rust 09ba95c1…`). `basket_item_pn` (`:2055–2062`) zaokrągla pieniądz. Producent musi najpierw dostarczyć kwotę zaokrągloną w dół, zgodnie ze źródłem WEB. Porównanie katalogu wykonał Python na źródłach, bez wykonania Rust.
- `PeaceAsset` i oba planery są w `diplomacy_multiwar_peace.rs:17–31,96–173,177–189`. Odbiorcy używają dostarczonych callbacków `AiPeaceTickEnv.assets` (`diplomacy_ai_forced_peace.rs:381,626–639`) i `WearinessTickEnv.assets` (`diplomacy_war_weariness_tick.rs:202,491–507`). Wrapper prośby deleguje do `base.assets` (`war_turn_ai_ai.rs:83–112`), wrapper zmęczenia przekazuje `env` (`:167–186`). W produkcyjnym odczycie `engine/src` i `src-tauri` znaleziono definicje, komentarze i wewnętrzny konsument. Kolejny kwalifikowany zakres to czysty adapter pieniądza i ilości z tego typowanego skarbca oraz magazynu do `PeaceAsset` dla obu odbiorców. Podpięcie fazy, ustalenie żywego producenta pełnego magazynu AI i rozrachunek pozostają odrębnymi zależnościami.

## Odtworzenie

```bash
trace=w7-payment-assets-operator
node --check "$trace/probe-payment-assets.mjs"
node "$trace/probe-payment-assets.mjs" the-game | cmp "$trace/pin.jsonl" -
node "$trace/probe-payment-assets.mjs" the-game pieces > /tmp/w7-payment-pieces.jsonl
node "$trace/probe-payment-assets.mjs" the-game no-floor > /tmp/w7-payment-no-floor.jsonl
python3 "$trace/check-rust-catalog.py" the-game | cmp "$trace/rust-catalog.json" -
```

Dwa polecenia mutacji mają zwrócić EXIT 1 z asercją. SHA-256 artefaktów w `SHA256SUMS`, dziesięciu odczytanych źródeł Rust w `rust-sources.sha256`, czysty status repo w `verification.log`. Zakres wykonania to Node i odczyt Git/Python. Następna rola to niezależny Evaluator tego read-only etapu.

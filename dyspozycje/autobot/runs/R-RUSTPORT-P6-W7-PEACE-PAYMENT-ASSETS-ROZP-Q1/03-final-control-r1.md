# Final Control r1/5 · W7 PAYMENT-ASSETS-ROZP

**PASS · 0 NAPRAW.** Werdykt obejmuje rozpoznanie skarbca i surowców ilościowych w zapłacie za pokój AI–AI. Dispatch `ef92bc19ba17eb3521bb4bc38b38c2159153ae64`, Operator `87d28efede301d66041572ddb386eb9f1987c450`, Evaluator `2b3b130316c9e0de8d3ed59e75f12a4b4a62c699` ze statusem PASS i listą zarzutów `[]`. Obrona pominięta. Trzy wskazane commity dodają wyłącznie dowody w katalogu tej rundy.

## Przypięte wykonanie

Przypięty WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75`. Z obiektu Operatora pobrałem sondę i dowody. Świeży Node 24.22.3 sprawdził sumy 14 źródeł i wykonał oryginalne wycinki producenta, obu planerów i callbacków ceny. Pin dał EXIT 0. Obie mutacje dały EXIT 1 z `ERR_ASSERTION`. Wszystkie trzy wyjścia są bajtowo identyczne z dowodami Git. Dziewięć plików manifestu Operatora i dziesięć odczytów źródeł Rust przeszło kontrolę SHA-256.

| Wariant dowodu przy progu diagnostycznym 449 PW | Pokrycie | Bilans odbiorcy / dawcy | Bramka bilansów |
| --- | ---: | ---: | --- |
| Pin | 449 | 898 / 0 | przechodzi |
| Cena bloku mnożona przez sztuki | 467 | 916 / −18 | odmawia |
| Skarbiec bez `floor` | 450 | 899 / −1 | odmawia |

Własna próba wykorzystała dwa magazyny dawcy, w tym 7,875 + 12,125 kamienia, 0,75 + 0,5 węgla, 10,5 drewna, 0,875 złota magazynowego i kontrolny magazyn odbiorcy. Kamień po agregacji daje 20 sztuk za 6 PW, węgiel daje 1 sztukę za 20 PW, drewno daje 10 sztuk za 1 PW, a złoto wypada poniżej kroku. Porównałem kolejność koszyka, pokrycie, niedobór i oba bilanse dla obu ścieżek:

| Skarbiec wejściowy przy progu diagnostycznym 449 PW | Koszyk planera | Pokrycie / niedobór | Bilans odbiorcy / dawcy |
| --- | --- | ---: | ---: |
| 423,99, suma kamienia 20 | 423 pieniądza, 1 węgla, 20 kamienia | 449 / 0 | 898 / 0 |
| 424,25, suma kamienia 20 | 424 pieniądza, 1 węgla, 20 kamienia | 450 / 0 | 899 / −1 |
| 423,99, suma kamienia 19,875 | 423 pieniądza, 1 węgla, 10 kamienia, 10 drewna | 447 / 2 | 896 / 2 |

Bramka bilansów akceptuje 449, odmawia przy 450 i akceptuje same bilanse przy 447, gdzie planer sygnalizuje niedobór 2 PW. We wszystkich moich przypadkach i czterech przypadkach Operatora rzeczywiste callbacki dla zarejestrowanej pary wojennej o relacji 10,15 dają `requiredPn = 0`. Z tym argumentem oba planery zwracają pusty koszyk, pokrycie 0 i bilanse 449/449. Mnożnik etapu zmęczenia operuje na tym wymaganiu (`war-weariness.ts:270–276`). Próg 449 w tabelach to wejście diagnostyczne planera. Sonda wykonuje wycinki z podstawioną mapą skarbców i listą miast, z pustą listą cesji. Dowód dotyczy obliczenia aktywów i planu na tych wejściach. Zapis, pełna faza tury, przelew i finalizacja pozostają osobnym zakresem.

## Odczyt źródeł i granica Rust

WEB bankuje przychód i utrzymanie per AI w `aiSkarbiecByOwner` (`main.ts:38950–38978`). `ownerTreasury` rozwiązuje wpis dawcy i daje zero przy braku pozycji AI (`:34864–34866`), a `buildDiploTreasury().getPieniadze` deleguje do tego resolvera (`:22618–22646`). Producent stosuje `Math.floor` i dopiero potem filtr `> 0` (`:35821–35829`). Magazyn pochodzi z `cities[*].surowce` filtrowanych po `ownerId`. `ownerResourceStock` normalizuje klucz i sumuje zapas danego dawcy z domyślnym zerem dla braków (`:23968–23976`). Krok jest stosowany po sumowaniu. PN wynikają z liczby bloków. Pieniądz i magazynowe złoto zachowują odrębne `kind` mimo wspólnego id `zloto`. Oba ticki wpięte w turę przekazują ten sam callback aktywów (`:35884,35952,43035,43041`).

Rust `b6f6a999bd1983dd638644f68e1479c56cbb9539`, drzewo engine `2a8dbe80c165399e5abe7c90e02739c84eb9bb62`. `PlayableState.economy` trzyma skarbce wg właściciela w `ai_treasury_by_owner` i magazyny wg id miasta w `city_stock: BTreeMap<u64, StockRecord>` (`playable.rs:533–547,618`). Faza dyplomacji aktualizuje skarbiec z walidowanych deltas D1–D7 (`playable.rs:1862–1883`, `turn_war_dipl_steps.rs:1063–1131`). `dipl_steps_inputs` kopiuje skarbce, łączy id, właściciela i zasoby w `CityResourceState`, zostawia pusty magazyn bez wpisu miasta i zachowuje brak wpisu skarbca (`turn_war_inputs.rs:718–753`). Odczyt potwierdza dostarczenie tych danych do wejścia D1–D7. Cykliczne napełnianie pełnego magazynu AI w Playable pozostaje niepotwierdzone.

Istniejąca agregacja jednego klucza `owner_resource_stock` sumuje po właścicielu (`building_costs.rs:690–730`). `CityResourceState` obecnie nie implementuje `StockCitySource`. Odpowiednik wszystkich kluczy filtruje niefinitywne składniki przed sumowaniem. Przypięta sonda WEB, Rust `ValueCatalog` i oba odpowiadające pliki JSON mają zgodne ceny normalne dla 15 pozycji. Wszystkie kroki też są zgodne, w tym 13 pozycji z krokiem 10 i dwie z krokiem 1. `normalize_resource_quantity` i `quantity_resource_pn_with_catalog` stosują krok i cenę bloków (`diplomacy.rs:2007–2048`).

Odczyt `engine/src` i `rust-port/client/src` potwierdza, że wrapper prośby deleguje do `base.assets`, a wrapper zmęczenia przekazuje zastane środowisko (`war_turn_ai_ai.rs:83–155,167–186`). Konstrukcji tych callbacków z danych Playable dla W7 nie znaleziono. Najmniejszy kolejny zakres to czysty adapter obydwu rodzajów zasobów do `PeaceAsset`, współdzielony przez oba kontrakty. Ma odwzorować brak skarbca jako zero w odczycie W7, `floor` pieniądza i agregację po właścicielu przed krokiem. Wpięcie fazy, producent magazynów AI, rozrachunek i miasta wymagają osobnych dowodów. Final Control pracował bez Cargo i publikacji.

| Dowód | SHA-256 |
| --- | --- |
| `reproduction.log` | `16860ef55c64bef814ccd26b286d629c2ba76652c88cc500770bcaaba5a27fd4` |
| `check-edge.mjs` | `8c05fba03caa2e66c9a2dbb9d93e2c0fa9766fa172573daa1a180f467b27f766` |
| `own-edge.jsonl` | `7a861feed1936b9a365feda4f99f954b2f32e31783d394ae81ebd89443c25ad8` |
| `source-links.log` | `d568218433044d7298bc8ae511f9a1bb91075f167a14851c1a79bc246db9062a` |

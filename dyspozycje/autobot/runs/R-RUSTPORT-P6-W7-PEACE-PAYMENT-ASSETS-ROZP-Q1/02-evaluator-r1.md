# W7 · niezależna ocena rozpoznania zasobów zapłaty za pokój AI–AI

**Evaluator r1/5 · PASS rozpoznania. Zarzuty `[]`.** Zakres kwalifikuje się do niezależnego Final Control.

- Dispatch `ef92bc19ba17eb3521bb4bc38b38c2159153ae64`.
- Dowód Operatora `87d28efede301d66041572ddb386eb9f1987c450`.
- WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75`, Rust `b6f6a999bd1983dd638644f68e1479c56cbb9539`.

## Wykonanie

Pobrałem skrypt i dowody bezpośrednio z obiektu Git Operatora. Dziewięć plików przeszło kontrolę manifestu i porównanie z plikami roboczymi. Sprawdziłem również 10 SHA-256 źródeł Rust z ich pinu. Świeży Node 24.22.3 sprawdził 14 źródeł WEB i wykonał oryginalne wycinki producenta, obu planerów oraz obu callbacków wyceny. Pin dał EXIT 0. Mutacje mnożenia ceny bloku przez sztuki oraz usunięcia `floor` zakończyły się kodem 1 i `ERR_ASSERTION`. Wszystkie trzy wyjścia JSONL i odczyt katalogu są identyczne bajt w bajt z dowodami Git.

Na granicy diagnostycznej pokrycie 449 daje 898/0 i zgodę. Mutacja ceny daje 467 oraz 916/−18, a mutacja `floor` daje 450 oraz 899/−1. Obie zamykają bramkę obu bilansów. Pierwszą mutację wykrywa też wycena 10 gliny, drugą dopuszczenie 0,9 pieniądza.

## Własne wektory

Użyłem przypiętych funkcji i rejestracji pary z kontrolowanego środowiska sondy Operatora. Zmieniłem skarbiec, dwa magazyny dawcy i progi. Oddzielnie asercje sprawdzają oba planery, oba callbacki i oba rzeczywiste plany z ich własnymi wymaganiami. Pięć własnych wektorów dało EXIT 0.

| Sonda | Wynik diagnostyczny |
| --- | --- |
| 445,999 pieniądza, 20 gliny i 20 soli, próg 448,75 | Skarbiec daje 445. Próg planera to 449. Glina i sól po 4 PW. Glina wygrywa remis po id. Koszyk 445 pieniędzy i całe 20 gliny, 449 PW, bilanse 898/0, zgoda. |
| 446,25 pieniądza przy tych samych zasobach i progu | Skarbiec daje 446. Plan bierze całą pozycję gliny, pokrywa 450 PW, bilanse 899/−1, odmowa. |
| 19,875 gliny zamiast 20 przy pierwszym skarbcu i progu | Agregat zmienia wycenę gliny na 2 PW za 10 sztuk. Sól za 4 PW wyprzedza glinę i daje 449 PW łącznie, bilanse 898/0, zgoda. |
| −0,125 pieniądza, próg 1,125 | Brak pozycji pieniądza. Całe 20 soli daje 4 PW, bilanse 453/445. |
| 445,999 pieniądza, próg 3,125 | Sam częściowy pieniądz 4 PW, bilanse 453/445. |

W każdym przypadku 0,875 złota magazynowego wypada przy kroku 1. Sonda Operatora z 1,8 sprawdza jego dodatnią pozycję z rodzajem `surowiec_ilosc`, odrębnym od pieniądza `zloto`. Duży zapas odbiorcy i magazyn dawcy bez pola zasobów są uwzględnione w danych kontrolnych. Sumowanie przed normalizacją jest widoczne na granicy 9,875 + 10,125 = 20.

Dla tej samej zarejestrowanej pary o relacji wojennej 10,15 oba oryginalne callbacki wyceny zwracają `requiredPn = 0`. Oba oryginalne planery, wykonane z tym wymaganiem i bez cesji, zwracają pusty koszyk i pokrycie 0. Oba callbacki dają wtedy bilanse 449/449. Dodatnie wartości w tabeli pochodzą z narzuconych progów eksperymentu. Produkcyjny tick zmęczenia stosuje mnożnik etapu do wymagania źródłowego przed planowaniem (`war-weariness.ts:270–276`). Aktywne wykonanie obejmuje wycinki w Node z kontrolowaną mapą skarbców, miastami, relacją oraz stubem wyceny cesji zwracającym pustą listę. Zapis, pełna faza tury, przelew, miasta i finalizacja są poza zakresem.

## Źródła i granica Rust

WEB wypełnia mapę `aiSkarbiecByOwner` w bankowaniu tury per właściciel, po uwzględnieniu przychodu i utrzymania (`main.ts:38950–38978`). `ownerTreasury` rozwiązuje skarbiec właściciela z domyślnym zerem dla AI, `buildDiploTreasury` przekazuje ten odczyt. `ownerResourceStock` sumuje jeden znormalizowany klucz po miastach dawcy przed normalizacją ilości. Obydwa produkcyjne ticki przekazują `assets: aiPeacePaymentAssets` (`main.ts:35884,35952,43035,43041`).

Rust ma istniejący zapis `PlayableState.economy.ai_treasury_by_owner`. `run_diplomacy_war_phase` wywołuje `apply_dipl_deltas_to_state`, które może utworzyć wpis skarbca AI po walidacji przyrostów D1–D7 (`playable.rs:1862–1883`, `turn_war_dipl_steps.rs:1087–1100,1125–1130`). To realna ścieżka zapisu skarbca z przyrostów dyplomacji. `economy.city_stock` ma postać `BTreeMap<u64, StockRecord>`. Produkcyjne `dipl_steps_inputs` dołącza `StockRecord` po id miasta i zachowuje jego `owner_id` w `CityResourceState`, tworząc pusty magazyn bez wpisu (`turn_war_inputs.rs:718–753,778–810`). Ten odczyt nie potwierdza pełnego cyklicznego napełniania magazynów AI w Playable. Mapa D1–D7 zachowuje brak wpisu skarbca, podczas gdy resolver zapłaty WEB zwraca wtedy zero.

Rust zawiera odpowiedniki katalogu, kroku i wyceny liczby bloków. Zgodność porównania 15 cen oraz 13 kluczy kroku 10 jest potwierdzona odczytem. Adapter musi zastosować `floor` przed wyceną pieniądza. Istniejący `owner_resource_stock` jest punktem odniesienia semantyki dla jednego klucza. Odczyt nie wykazał implementacji `StockCitySource` na `CityResourceState`. Wariant agregacji wszystkich kluczy filtruje wartości niefinitywne oddzielnie i nie zastępuje odczytu jednego surowca przed normalizacją.

Oba konsumenty W7 przyjmują `assets` jako parametr. Wrapper prośby deleguje do `base.assets`, a wrapper zmęczenia przekazuje zastane środowisko (`war_turn_ai_ai.rs:83–155,167–186`). W przypiętym `engine/src` i faktycznym `rust-port/client/src` brak konstrukcji środowiska odczytującej skarbiec i zapasy z Playable dla W7. Znaleziono definicje, delegacje i wywołania w testach. Wąski kolejny zakres to czysty adapter typowanych danych pieniądza i ilości do `PeaceAsset` dla obu odbiorców. Integracja z fazą, cykliczny stan zapasów, miasta i wykonanie płatności wymagają osobnych dowodów. Rust sprawdzono odczytowo, bez Cargo.

## Dowody lokalne

| Plik | SHA-256 |
| --- | --- |
| `reproduction.log` | `1699f7928567659f1db16ecb02b54ff11cac3f87605a6fd251fbcaeddb9216ed` |
| `check-own-edge.mjs` | `b1b06ccf77008041d4a8e53d2b31265881b20a7a0049960229d21e08dea257dc` |
| `own-edge.jsonl` | `23fa6d557eed57171fbcf357e30830329f4566c23d144b8c338bf6c39a6aecca` |
| `source-links.log` | `2a10f799dbd59bb9ea75f930345ba8102955eb05fec691d6d76e8d19a601c5c4` |

# #417A r3 — Operator

**STATUS** — INFRA dla kompilacji i bramki r3. Kandydat źródłowy zapisany.

**DOMAIN** — GAME

**TEMAT** — `R-RUSTPORT-P4-417A-K5EXEC-H4-MANUAL-MODE-STATE-Q1`, r3/5

**BAZA** — WIP `c15cd72463920217331c371e31c18f6800d36e6e` po r2 `ab7071b61`; dispatch `65b008802420f6ee3c2ce74914cf6e2a4b32a8aa`.

**KOD I TESTY** — kolejka `34dcbfb14a343f68ec1da20032c1b292738ef2c5`; kandydat silnika `bd8e41f133effc2ed5cc32b5d7535ecfce3bae32`.

| Kryterium dispatchu | Stan na kandydacie |
|---|---|
| Ręczne oblężenie w ProdBody | Tester używa produkcyjnej sesji do odtworzenia migawki, uruchamia `ProdBody::start` i callbacki/complete. 27 nowych przypadków z pinu (9 etykiet na trzech terenach), każdy w marszu krokowym i atomowym. Ram: uderzenie bez wyłomu, marsz do bramy, wyłom, wyłączenie po otwarciu. Infantry: krok pod wieżę i zajęte wyjścia. Pozycja każdej jednostki i zajętość są sprawdzane tym samym porównaniem co w r2. Dodatkowo stan bramy, skutki GateDamage, ruch i zakończenie. 0 odrzuconych scen WEB. Zachowane poprzednie 12 scen wejścia na mur i 1 ruch wieży. Wykonanie Rust r3 NIE_ZMIERZONO. |
| Bezpieczne podejście | W pinie wykonują się `_siegeSafeApproach` i predykat przekazany do `_siegeWalkTo`. Ciało zapamiętuje faktyczne żądanie i wyliczony cel w śladzie `ManualRecord`. WEB i asercje rozróżniają dostępny cel, pełne zablokowanie i żądanie [36,24], dla którego ostrzał przesuwa cel na [33,24]. Wykonanie ruchu przez `_siegeWalkTo` należy do #422. Wykonanie Rust r3 NIE_ZMIERZONO. |
| Kolejka z prawdziwym ProdBody | 4 sceny i 10 punktów odczytu. WEB wykonuje tekst `_executeUnitsImmediate`; harmonogram testu dostarcza ściśle jawne `busy` i moment `done`. Rust używa `execute_units_immediate`, `ManualQueue`, `ProdBody` oraz `VirtualClock`. Asercje obejmują pierwsze i ponowne odroczenie, próg 39/40 ms, brak `acted` do `done`, kolejność, ponowny filtr, finalne `refresh`, oraz wykonany krok ruchu. Wykonanie Rust r3 NIE_ZMIERZONO. |
| Regresja, mutacje, bramka | `cargo +1.97.0 fmt --all -- --check` i `git diff --check c15cd7246..HEAD` EXIT 0. Pięć fixtur odtworzono bajtowo (w tym 1470 scen r2). Pełny test, testy celowane, clippy i mutacje silnika NIE_ZMIERZONO. |

## Regeneracja i dowód blokady

Pin WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75`. Flagi `WIRING_A_MANUAL_BODY_STEPS=1`, `WIRING_A_MANUAL_BODY_CLIMB=1`, `WIRING_A_MANUAL_BODY_SIEGE=1` wybierają warianty `p6_k5loop_wiring_a_gen.mjs`. Strażnik ładowanych źródeł `3eeeb760bc0efdbb8108ac3dcf36efe5a202a8f1bec5583ede354abc0d4da34d` przyjęty z pinu. Bez override. Skrót SHA-256 nowej fixtury oblężenia `07357bbe4dd9bd3ea6bcdd1189c10aa3f16ecc44f82c7a84b87436fec162fc5d`. Skróty MD5 wcześniejszych fixtur kroku i wspinania nadal `4712cb66e49c6d2f546df66edbaa4f0e` i `688938a7b6d142d97836f26706bf15cb`.

`node p6_player_order_queue_gen.mjs 07d2fbd72` odtwarza starą fixturę. Z pełnym pinem i `--prod-body` odtwarza nową. SHA-256 fragmentu `db40eb37544c98982858347cb3f60165ce79dc1ce66151938f77e37dc76c76cf`, SHA-256 `prod_body.json` `4267d6f31de2933e399ecec49140f9a78260ce8510773dfb7a50cd675f821901`.

`df -B1 --output=avail /workspace` tuż przed próbą dało 7 967 113 216 B wobec wymaganego minimum 8 000 000 000 B. Guard zakończył polecenie przed kompilacją. Ponowny odczyt po zmianach: 3 656 814 592 B wolnego. Rustfmt wykonał się bez kompilacji. Bramka nie ma werdyktu testowego.

## Przekazanie

Najpierw na tym drzewie `cargo +1.97.0 test --offline --test p4_417a_manual_body_vectors --test p4_417a_manual_mode_state`, potem pełny fmt/clippy/test przy spełnionym progu miejsca. Mutacje produkcyjne do wykonania: zapis żądanego celu zamiast wyliczonego, pominięcie wejścia piechoty, odwrócenie warunku uszkodzenia bramy oraz zmiana `BUSY_RETRY_MS` / kolejność `mark_acted`. Przywracać plik z kopii i sprawdzać diff między uruchomieniami. Po wynikach Operator domyka wyłącznie swój etap.

#422 po r3 obejmuje faktyczne przejście UI → sesja → SiegeLoop, sterowanie blokadą generała, odcinek wykonania bezpiecznego marszu z tagu `reczny-oblezenie-bezpieczne-podejscie`, wektory pełnej bitwy i związane z czasem klatki rozbieżności marszu atomowego. Z tego etapu potrzebne będą testy poleceń, odświeżenia kolejki i pełnego życia `awaiting` w produkcyjnej sesji.

**DEPLOY/PUSH** — etapy orkiestratora.

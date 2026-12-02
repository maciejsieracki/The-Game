# Port Rust/Tauri — odczyt kolejki 2026-12-02

Zdalna baza Rust `617185ba892ee18bfb23a115ef31a65c1812d180`, rejestr na `37de42dca69cda77bd78270651ecd7d18acebf04`, zdalny WEB dostępny do odczytu na `a063997827f7bed2082529a408fa369f571c8442`. Piny poszczególnych prób pozostają określone przez ich dispatche. Integracje niżej sprawdzono przez `git merge-base --is-ancestor <SHA> 617185ba8`. Limit aktywnych tematów 3D wynosi jeden. #417A r3 wykorzystuje ten slot.

| Pozycja | Potwierdzony stan na źródłach | Otwarty krok |
|---|---|---|
| #417A r2, etap 9 | **ZINTEGROWANE**. Fast-forward `617185ba8` → `ab7071b61`, potwierdzony przez `git ls-remote`. Kandydat ma to samo `engine/src` co historyczny FC. Niezależny FC dodatku `e23ffa7` PASS 43/43 i fixtura identyczna bajtowo. Pełne bramki EXIT 0, 563 zestawy, 4432 PASS, 0 FAIL, 1 istniejący ignored. | Raport `04-integration-r2.md`, commit dokumentacji `8c349a63`. |
| #417A, zakres r3 w rundzie 4/5 — zamknięte | Final Control PASS i zdalny fast-forward `ab7071b61` → `c77fe18d`. Niezależny Evaluator 47/47 i pusta lista zarzutów. Drzewo `10be131e` z pełną bramką 4436/0/1 i 5/5 wykrytych mutantów. | Raport integracji w `90f9112b`. |
| #422, Operator r1 | Dispatch `a90c938b` po integracji #417A. Uruchomiono Operatora na `c77fe18d` w izolacji. Wolne przed nowym Cargo 9 150 971 904 B. | Węzeł 1 — produkcyjny silnik/most/sesja/SiegeLoop i bezpieczny marsz. Węzeł 2 — skonfigurowane UI Tauri i dowód natywny. |
| DYSTANS-PĘTLA | Rusztowanie na `autobot/p6-repin-dystans` to historyczne `3b7841f14`. Evaluator, Obrona i FC są w dokumentacji zdalnej. `460f84a05` i integracja `a4087f332` są w Rust. Rejestr podaje 2609 PASS, 0 FAIL, 1 istniejący ignored. | Oryginalny dispatch zamknięty. Późniejszy zaakceptowany wariant zwarcia wg pinu i osobne wpięcie resolvera to odrębne zadania. Sam port zwarcia ma FC `5e8b116e8` w bazie, ale w `engine/src` wyszukiwanie `resolve_ranged_phase(` znajduje wyłącznie definicję. |
| W6–W8 | W6: hamulec i tick `351a378df`. W7: port modułu `83ac67875`; odczyt `engine/src` wykazał jedynie definicję `run_ai_ai_peace_turn` i wzmianki w dokumentacji kodu. W8: `run_war_turn` w fazie Diplomacy z `db1e75378`; aktualny `PlayableGame::advance_turn` woła też `run_siege_turn` w `SIEGE_TICK_PHASE`. Audyt R7 `de92c63fd` pozostaje punktem odniesienia do luk, z uwzględnieniem późniejszych integracji. | Rozliczać otwarte fazy i wywołania produkcyjne osobno według R7 i późniejszej decyzji właściciela o kolejności z pinu (rejestr, § Decyzje właściciela, #63). Nie powielać W6/W7 ani całego W8. |
| Długi integracyjne | Loader `3884c41c9`, most save/load `b41adf6a5`, UNIT-REPLACE L2 `82c74289c`, etap stanu L3 `415a7d67f` w historii. | Dalsze wpięcie L3 i długu oblężenia kwalifikować per wywołanie produkcyjne. |
| REPIN | Pomiar historyczny jest zintegrowany jako `f207ea6b1`. Zgodność bieżąca nadal częściowa. `common_border_delta` jest w produkcyjnym pipeline, co dezaktualizuje dawny opis w pomiarze. Łodzie rybackie nadal Rust 2/3/3, pin i bieżący odczyt WEB 6/6/6. Rust liczy 3 typy budynków redukcji korupcji i 3 typy handlowe. | Weryfikacja rzeczywistego konsumenta i pinów przed dispatchami aktualizacji. |
| P7–P11 | Na Rust jest klient i most DTO. Manifest `src-tauri/Cargo.toml` nie podpina `civ-client` w badanej bazie. Ostatnia kolejka raportuje #410 TAURI-GLUE jako zablokowane brakiem crate’ów offline. | P7 wymaga działającej ścieżki Rust↔Tauri↔frontend i dowodu natywnego. P8–P11 obowiązują bramki kolejnych faz z planu. |

Z odczytu 2026-11-27 wynika kolejność dalszych tematów 3D po #422: #418 → #419 → #420 → #423 → #424 → #421. Odzyskane lokalne kopie zostały zabezpieczone przez `refs/keep/417a-{r2-original-fc,r2-defense-local,r3-wip-local}`. Ten plik rejestruje weryfikację orkiestratora.

## Aktualizacja po integracji r2

- #417A r3: zdalny punkt kontrolny `c3a01e9ccde810f2dc7b3a2959bbca73fd6d1667` na `codex/rust-417a-r3-queue`. Dokładne drzewo lokalnego `34dcbfb14` ma SHA `aaf54474d30fe6ee9d4f23e868adb649090d6efa`. Cztery scenariusze kolejki i dziesięć punktów pomiaru na prawdziwym ProdBody, regeneracja z WEB bajt w bajt. Status pełnej bramki: oczekuje. Odczyt wolumenu Cargo w tej fazie wyniósł 3 657 199 616 bajtów przy wymaganych 8 000 000 000. Operator kontynuuje część źródłową.
- W8: merge kapitulacji `35d6e8da2` jest w bazie, a `PlayableGame::advance_turn` wywołuje `run_siege_turn`. Aktualny odczyt na `ab7071b61` nadal nie znalazł wywołania w produkcji `run_ai_ai_peace_turn` ani wywołania `run_economy_tick_for_game_with_food` w `playable.rs`. Następny dispatch W8 musi uwzględnić zintegrowane oblężenie i ustaloną kolejność faz z pinu.
- REPIN: odczyt bieżącego WEB `a06399782` i Rust `ab7071b61` potwierdza wciąż otwarte różnice w reduktorach korupcji (sześć/trzy), odlewniach brązu (WEB rozróżnia przepustowości 50 i 75 wg epoki, Rust nie ma obu kluczy) oraz handlu (WEB stosuje warunek kontaktu w wyborze tras zewnętrznych, Rust nadal ma trzy identyfikatory budynków handlowych bez emporionu). Wstępny odczyt zdalnej gałęzi WEB nie zmienia pinu żadnego dispatchu.

## Stan r3 po zapisie raportu Operatora

- Zdalny kod `912cba4c6ddcb7c43fa56b4831d008ba8500c48d` ma to samo drzewo co lokalne `bd8e41f133effc2ed5cc32b5d7535ecfce3bae32`: `2f24024f883ffdf5aef02cd58be42b57fb457629`. Raport `01-operator-r3.md` jest na zdalnym `d013ce101673db788d3c6ae63d5b0135213d1d6c`, to samo drzewo co lokalne `20141fa13`: `0ac856f0ea7b2b0d39064bd8e2267aad605aa5c7`.
- Statusy CI dla obu SHA były puste w odczycie GitHub. `rust-engine.yml` jest na gałęzi Rust. Odczyt drzewa zdalnego `main` nie wykazał workflow do ręcznego uruchomienia. Pełny przebieg na kandydacie r3 pozostaje NIE_ZMIERZONO.
- `git ls-remote` potwierdził czubek WIP oraz `parity-v2` na zintegrowanym r2 `ab7071b61`. R3 pozostaje w etapie Operatora. #422 i następne tematy 3D czekają na jego integrację.

## Wznowienie bramki i korekta zakresu r3

- Zdalny odczyt przed uruchomieniem potwierdził `parity-v2` `ab7071b61` oraz kandydata `d013ce10`. Po odtworzeniu Rust 1.97.0 bramka wystartowała przy 14 837 751 808 B wolnych. Na drzewie silnika `0a42f32778ef7e6dc06a28d049354e6629a0aeec` format i pobranie zależności przeszły. Testy celowane zakończyły się kodem 101 z `E0271` w teście kolejki `p4_417a_manual_mode_state.rs:1231`. Zapisano błąd i rozpoczęto rundę 4/5 tego samego ID według dispatchu `5ac464f7`.
- P7 / #410: w obecnym środowisku pobieranie zależności Cargo działa dla silnika. Natomiast `pkg-config` nie znajduje `gtk+-3.0`, `webkit2gtk-4.1`, `javascriptcoregtk-4.1` ani `libsoup-3.0`. Zdalny manifest powłoki nadal prowadzi do `civ-engine`, a konfiguracja `frontendDist` wskazuje `frontend`. Przyszły dowód uruchomienia Tauri musi obejmować natywny runner z właściwymi bibliotekami i faktyczne podpięcie docelowego frontendu. Brak wyniku kompilacji Tauri w tym odczycie.

## Punkt kontrolny Operatora w rundzie 4

- Zdalny `c0af50d35df96a1d7eb50ceacb3258c1a2735b72` odtwarza drzewo lokalnego `3a8451ff11b595f439ecc0741e1f6ab9a9724ee8` (`82464f0faac1152fae8a32cc270ce1cb1fe6150c`, engine `10be131e015213a8ad131983015aec0613f91ff1`). Poprawiono E0271 w konsumencie kolejki. Próba na skompilowanej binarce `d013ce10` ujawniła też rozbieżność `st_mur / safe-guarded-target` (Rust false, pin true). Konsument używa teraz rzeczywistej flagi `onWallWalkway` z wykonania pinu. Potwierdzono 405 dodanych wartości wejściowych tego pola bez zmian wcześniejszych oczekiwań i pozostałych wejść. Na korekcie test kolejki przeszedł 42/42 i zaliczono 27 scen r3 w obu trybach marszu. Regeneracje pięciu fixtur identyczne bajtowo. Bramka pełna i niezależne role pozostają otwarte.
- Długi: odczyt `57ade10d3` potwierdza historyczną integrację naprawy HITAT-FQ #399. W UNIT-REPLACE L3 definicje i koszt są w `3ff2c8589` oraz `bfc4f1cb4`; produkcja ma metodę `replace_unit`, a faza AI nadal zawiera tylko punkt przyszłego podpięcia `ai_replace_*`.

## Kwalifikacja celowana i sprawdzenie wejścia #422

- Kandydat `c0af50d3`, ten sam silnik co lokalny `3a8451ff`: celowane 5/5 wektorów ciała i 42/42 stanu oraz kolejki. `fmt --all -- --check` i `clippy --all-targets -- -D warnings` mają EXIT 0. Pełne `test --all-targets --no-fail-fast` nadal trwało przy tym odczycie. Zdalny czubek `parity-v2` pozostaje na r2 `ab7071b61`.
- #422: w `src-tauri/tauri.conf.json` ścieżka `frontendDist` wskazuje `frontend`. Jej `main.js` korzysta z komendy `engine_command`, a `src-tauri/src/lib.rs` przekazuje żądanie do `EngineBridge`. Most ma krok bitwy i regulację prędkości, lecz zakres ręcznych rozkazów jest nadal otwarty. `SiegeBattleSession` inicjalizuje `manual_mode: false`, a wybrany bezpieczny cel w `ProdBody` zostawia tag `reczny-oblezenie-bezpieczne-podejscie`. Wpięcie będzie wymagało produkcyjnego wykonania kroku, przekazania rozkazów i zakończenia kolejki przez rzeczywistą ścieżkę sesji. Dowód z `frontend-v2` wymaga sprawdzenia, czy jest wejściem skonfigurowanym do wydania. Odczyt nie otwiera etapu implementacji przed integracją #417A.

## Weryfikacja gałęzi historycznych P6

- Zdalne FC pipeline W8 r3 `95bbf99d7`, r4 `0b5fc5fb9`, r5 `74c8456ff`, POP `d11c995e6`, STORES `9164ab7d7` i R7K7 `fb7ac73d1` są przodkami `parity-v2` `ab7071b61`.
- Rozbieżny ref #106 `240dd99f5` jest wcześniejszym wariantem z zaległymi decyzjami. Zrealizowane wpięcie udokumentowano i włączono przez `e5e1979f3` → `2e64878b0`. Na bieżącej bazie `PlayableGame` wywołuje `apply_dipl_deltas_to_state`. Rejestr wskazuje 220 wektorów D3 i pełną bramkę integracji. Brak testu kolejności faz całej tury pozostaje odrębnym długiem.
- Rozbieżny ref zwarcia `265ee6e09` ma równoważne dla `combat.rs` i testów tematu drzewo w zintegrowanym `5e8b116e8`. W obszarze rozmieszczania wywołań nadal otwarte jest użycie `resolve_ranged_phase` przez właściwy produkcyjny resolver.

## Pełna bramka silnika w rundzie 4

Na lokalnym `3a8451ff11b595f439ecc0741e1f6ab9a9724ee8`, równoważnym zdalnemu `c0af50d35df96a1d7eb50ceacb3258c1a2735b72` dla drzewa engine `10be131e015213a8ad131983015aec0613f91ff1`, testy celowane, fmt, Clippy i pełne `cargo +1.97.0 test --offline --all-targets --no-fail-fast` miały EXIT 0. Pełny przebieg: 563 zestawy, 4436 zaliczonych, 0 błędów, 1 istniejący ignored. Początkowe wolne miejsce 8 822 370 304 B. Niezależnie sprawdzony SHA-256 wycinka kończącego się na markerze pełnego testu: `c9928c87cdd6321fb132a0e1ae8d86f9c4240b2bd1c706081e1c74fbf8a056da`. Mutacje Operatora nadal w toku. Kolejne role i integracja otwarte.

## Próby mutacyjne na kandydacie c0af50d3

Odczyt logu potwierdził `mutations exit=0` i pięć mutantów wykrytych przez testy po kompilacji. Osobne przypadki zmieniały cel bezpiecznego podejścia, pomijały marsz piechoty, pomijały uszkodzenie bramy, opóźniały wznowienie kolejki z 40 ms do 41 ms i przedwcześnie zapisywały `acted` przed `done`. Każdy wariant zakończył się asercją FAIL (EXIT 101). Źródła odtworzono, `git diff` względem kandydata jest pusty. Pełny przebieg czystego kandydata na `10be131e` pozostaje PASS. Kolejną rolą po zapisie raportu Operatora jest niezależny Evaluator.

## Integracja #417A i przejście do #422

- `c77fe18d4d091815ccdefce060122fd2ce8ba542` potwierdzony na `rust-port/parity-v2` i kopii `rust-port-wip/417a-r4-verified-fc`. Pełna bramka dotyczy identycznego drzewa silnika `10be131e`. Po odczycie usunięto 4,6 GiB odtwarzalnych plików buildu #417A i wygenerowany Cargo.lock. Raporty są na zdalnym Gicie.
- Jeden aktywny temat 3D: #422. Role #417A zakończone. Zgłoszenie zostało sprawdzone pod kątem duplikatów po nazwach z kolejki i refs. Dispatch `a90c938b6948923a8cf529382af55e904f9c859f` zapisano przed startem Operatora.

## Pierwszy checkpoint #422 i natywny preflight

- Zdalny `d253a0dbe39ddcc6125b30ede0463ff44d2278ab` na `codex/rust-422-wip` ma to samo drzewo co lokalne `9b2d6100476f809f47603319bf9775af6258a1ce` (`fe62b01949352ca2ea36a63da11eeb4aa38c6c7c`). WIP zmienia część wykonania marszu w dwóch plikach silnika. Jawny cel i migawka zagrożeń trafiają do zwykłego marszu oblężniczego. Celowany test kompatybilności wcześniejszych wektorów r3 EXIT 0. Kontrakt sesji/mostu i dowód nowego zachowania pozostają w implementacji.
- Podpisany snapshot Debiana z 2026-11-30 posłużył do odtworzenia zależności w lokalnym sysroocie przez pobranie i ekstrakcję paczek. `pkg-config` rozwiązał GTK 3.24.49, WebKitGTK/JavaScriptCore 2.54.3 i Soup 3.6.5. Prosty test C z GTK i WebKitGTK skompilował i zlinkował się, EXIT 0. Jest to dowód dostępności kompilacji zależności, kompilacja Tauri jeszcze NIE_ZMIERZONO.
- Próba Xvfb zakończyła się błędem utworzenia lokalnego gniazda X11. Niezależny odczyt `socket(AF_UNIX)` zwrócił `EPERM`. Natywne uruchomienie okna na tym runnerze pozostaje zablokowane. Wpięcie silnika, kontrakt i testy ścieżki produkcyjnej poza natywnym oknem są nadal kwalifikowane.

## Wpięcie sesji w #422

- Zdalny `c20b4f2f` odtwarza lokalne `f95b0842`: `SiegeLoop` używa kolejki na wirtualnym zegarze, w tym 40 ms i callbacku done po ruchu. `cargo check --offline` EXIT 0 dla tego checkpointu.
- Zdalny `9ba39fb1063da4cc959658bd202b122cb34e1197` odtwarza lokalne `6610e9b4aacd3bead7b05d9891a74c7cc7481cdb`. Drzewo silnika `de1b1710e9d739bcd666379f02ddc4d84100a8c2`. `bridge_contract` 10/10 i rzeczywisty test `reczny_szturm_przez_most_odracza_i_konczy_bezpieczny_marsz` 1/1. Dowód obejmuje kanoniczną flagę generała, odrzucone obce ID i błędny cel, ruch przed murem, `acted` po `done`, odświeżenie, odbudowę cache i ograniczenie zapisu w bitwie. Natywny E2E i pełna bramka #422 pozostają otwarte. Operator przeszedł do właściwego frontendu Tauri.

## Checkpoint skonfigurowanego UI #422

- Zdalny `8b0eb5a8b7bc68d3058c93482844eb2c2fa1ac87` odtwarza lokalne `c8c47dcf6cfeee6e542427af4061fab797fc0366`, drzewo `8041dce35d5a69f8064ef04a00289360bb6d372e`. Zmiany w faktycznie konfigurowanym `src-tauri/frontend`: polskie ręczne rozkazy, kolejka i przełączanie trybu przez `engine_command`, pole i roster z odpowiedzi silnika, wczytanie przez istniejący `LoadGame`. `node --check` i `git diff --check` EXIT 0. Dowód działania mostu pochodzi z poprzedniego checkpointu `9ba39fb1`. Dowód natywnego okna pozostaje otwarty z opisanym EPERM. Operator nadal mierzy regresje i kontrakt typów.

## Dalsze bramki #422 i kwalifikacja ekonomii W8

- Zdalny `1637175e34cd379339fe8583f11a25dcc7991008` odtwarza lokalne `7e3c3a21`, drzewo engine `b8f06aa178a86fe218b8f1e29bec19a1b42ae949`. Weryfikacja obejmuje odmowę ruchu z odciętego pola i wznawianie pomiędzy 32 ms i 48 ms według klatki z progiem 40 ms. Zestawy celowane: most 10/10, wektory ciała 5/5, save/load 31/31, wiring B 16/16. Pełny TSC po odtworzeniu zależności EXIT 0. 
- `cargo +1.97.0 check --locked` dla `src-tauri` EXIT 101, ponieważ śledzony lock bazowy wymaga aktualizacji po zmianach zależności silnika sprzed #422. Powłoka skompilowała się z lokalnym sysrootem i tymczasowo rozstrzygniętym lockiem, EXIT 0. Śledzony lock odtworzono, więc dowód dotyczy kompilacji, a zamrożony lock i natywne okno nadal są otwarte. SHA-256 logu udanej próby `657bce7d81e241236149f653b529a2a87f65be317ef10ac20da16f533ce80111`.
- Pełny pomiar rozkazu wielojednostkowego wykazał rozjazd przed akcją: pin `a3=(14,78)`, Rust `(10,78)`. Operator wskazał gałąź autogrupowania rozstawienia w pinie i sprawdza jeszcze pomiar odseparowany od tej zależności. Nie ma werdyktu dla pełnej macierzy #422.
- Nowszy plan ekonomii #310 rozdziela Etap 0 pochodnych od zmian zapisu, a #304 wpięcia tury zależy od późniejszych etapów #310. Rejestr wskazuje otwarte decyzje D1–D6. Na `c77fe18d` pochodne epoki już istnieją w `owner_era_facts` z jawnym fallbackiem. Czyste `owner_has_native_resource_access` i `StateSources::empire_active_labels` również istnieją. W `engine/src` nie znaleziono produkcyjnego konstruktu `StateSourcesWorld`. Następny drobny zakres do zweryfikowania to adapter dostępu i etykiet V6 z istniejącego stanu. Sam wyrób #304 wymaga aktualnych decyzji źródeł, bez powielania już wpiętego `run_siege_turn`.

## Wektor #422 i dalszy odczyt kolejki

- Zdalny checkpoint `05bc04dcb7d597e0811d316366dba15c3a2c60ed` odtwarza lokalne `e1d2d302159c8e22ed0c6cbfb17286433e434611`, drzewo engine `7ff0d78b4d3bc45207778390ce9dc18f9a38f60d`. Pełna bitwa z faktycznego pinu i sesji Rust dla jednej jednostki na rolę 1/1 PASS. Kroki `(11,77)` @0, `(11,76)` @320, `(11,75)` @640, done 880 i remis w rundzie 150. Wektor zregenerowany identycznie, SHA-256 `9173e0b79dbf4ceffcad3c11a2351934c85e9acd466071bb1d3daa110a84bcc2`. E2E Save→Load i marsz przez most PASS. Operator nadal mierzy pełne bramki.
- Rozbieżność rozstawienia wielu jednostek istnieje przed wykonaniem rozkazu. Wcześniejszy audyt `P6-SIEGE-TAKTYKA.md`, pozycja 35.19/D-ST-3, odnotował brak `_autoGroupDeployByKind`. FC audytu `4f16b5a1f` jest przodkiem aktualnego parity. To kwalifikuje rozpoznanie istniejącego długu bez powielania portu bitwy.
- #418: FC I5a `24c8f3b75` i I5b `a22257a91` są przodkami parity. W sesji produkcyjnej `siege_battle_apply::payload` rzeczywiście tworzy DTO przez `actions_to_dto`, stabilnie sortuje oraz wstrzymuje przyszłe akcje. Klient Rust posiada konsumenta playbacku. Historyczna pozycja o braku 11 wariantów I5b odpada. Pozostałości (osiągalność tagów, niezmierzony wektor pudła i E20 `rubble`) wymagają rozdzielenia od kontraktu, który jest już zintegrowany. To odczyt kwalifikacyjny przed aktywacją kolejnego tematu 3D.
- REPIN #14: nadal sześć identyfikatorów w `economy.ts` z pinu `07d2fbd72` oraz bieżącego `main` wobec trzech w Rust. `turn_economy_loop.rs` używa tej samej funkcji. Pomiar `REPIN-DRYFT-POMIAR-20261111.md` oraz decyzja właściciela w rejestrze wskazują wartości z weba. `P6-ZAMKNIECIE-PLAN.md` wymienia #15–#19 w przesunięciu pinu. Sekcja #177 i późniejsza decyzja o wspólnym REPIN econ wykluczają uruchamianie kolejnej rundy brązu. Przed dispatch #14 trzeba potwierdzić koszt regeneracji fixtur ekonomii dla tego hunka i źródło produkcyjne ukończenia ulepszenia. Pomiar dryfu pozostaje ważny także bez Cargo.

## Odczyt dalszych zależności na c77fe18d

- Historyczne refy długów `24ef0de7`, `d7f9b78d`, `d3507f1f`, `d3d0f2a6`, `19c13bb4`, `a435838b`, `a6401da9` i `e9c14ff3` są przodkami aktualnego parity. To samo dotyczy WIRING-A `2e5bf370`, WIRING-B `7cb14bf7` i Client API Gaps `3f98dd28`. Ewentualny dispatch #423 powinien dotyczyć nowszej luki, a nie ponownej integracji tych refów.
- Dług W7 jest w wiązaniu produkcyjnym. `WarTurnState` już przechowuje i odtwarza `ai_peace_requests` oraz `war_weariness`. `run_ai_ai_peace_turn` i `run_ai_ai_weariness_turn` żądają rzeczywistych danych par, aktywów, płatności i finalizacji. Kolejność pinu w późnej fazie AI to prośby → zmęczenie → skan po turze AI. Samo wywołanie z pustymi callbackami nie realizuje W7.
- Pin `07d2fbd72` jest przodkiem `main` `a0639978`. Odczyt wykazał 3547 commitów różnicy. W `gra/src/game`, `gra/src/battle`, `gra/data` oraz `gra/src/main.ts` zmieniło się 168 plików (+23293/−2455). #177 przewiduje wybór i zamrożenie nowego pinu przy zamknięciu P6. Plan przewiduje P7 częściowo równolegle z końcówką P6, P8 po P6/P7, P9 po P8, P10 po P9, a P11 z osobną zgodą.

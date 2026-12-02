# #310 D5 · Final Control r1/5 · epoka i technologie właściciela

**PASS rozpoznania.** Lista zarzutów jest pusta. Dispatch `46dbace35550f00b750328376f197a2a6101f0f7`, Operator `47872fe2776e99659fd0db26314a19d59c97f3bd`, Evaluator `cad211cefb17fbbdd6926af676f879b2e3c110a1`. Baza Rust `dc287e5411a1547a474e63bb9e00416fd304275d`, `engine/src` `910b87341b37115b2548be56a883891b82bb26e2`. Pin WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75`, drzewo `gra` `fc04ed4b1b54ce6e6fc388acb0c68a022885a760`. Wybór schematu migracji i #304 pozostają otwarte.

## Wykonanie niezależne

Final Control uruchomił Node 24.22.3 i TypeScript 5.9.3 ze 126 blobów pinu o łącznym SHA-256 `d1f4f730330f13f5b9b8199cfb2bc1502173564f74a0f7f544a4b72dd7443d17`. Zweryfikował lokalną sondę Operatora o SHA-256 `4b3104fede9a07bbfaade1b4e9586a5bb98a884456cfb1244f72c45f9956be07`. Clean, oba mutanty i dodatkowy brzeg Evaluatora odtworzył bajt w bajt z logami pobranymi ze zdalnego Git. Wykonał rzeczywisty serializer, parser, wycinki snapshotu i restore oraz `advanceCityEconomy` z przypiętymi resolverami.

| Wariant po odtworzeniu | Epoka człowiek/AI | Koszt racji | Złoto po tyku | Pieniądz brutto | Wyjście |
| --- | --- | --- | --- | --- | --- |
| Przypięty producent i konsument | 3/2 | 48/36 | 3/4 | 13/6 | 0 |
| Epoka startowa podstawiona do tyku | 1/1 | 24/24 | 3/4 | 10/6 | 1 |
| Technologie człowieka podstawione wszystkim | 3/2 | 48/36 | 3/3 | 13/10 | 1 |

Starty w Kamieniu i Brązie dały 0 i 12 technologii wcześniejszych epok. Snapshot rozdziela start gry, start AI, bieżącą epokę oraz badania. Restore skorygował zaniżony i zawyżony cache bieżącej epoki AI do 2. Przy braku map i badań oraz zachowanym starcie Kamienia wróciło 1 i pusty zbiór, tak samo dla nieznanego właściciela. Odpowiednie wejścia w `main.ts:2402–2422,2449–2463,2522–2532,2582–2587,34917–34990,38356–38360,46290–46468,46764–46818`; zapis w `save.ts:533–536,679–743`; kalkulator w `owner-epoch.ts:27–45,48–126`. Dochód i koszt wynikają z rzeczywistej gospodarki. Dostępność złota była kontrolowanym wejściem, pełny handel i łaska Mennicy poza wykonaną próbą.

Własny brzeg Final Control wykonał zapis i restore oraz rzeczywisty warunek awansu. Grecy i Egipt zaczynali w Kamieniu. Egipt otrzymał wszystkie 12 technologii Kamienia. Bez Piramid jego epoka pozostała 1, a koszt racji 24. Po kontrolowanym dopisaniu ukończonego cudu Egipt przeszedł do epoki 2, koszt wzrósł do 36, a Grecy pozostali przy 1 i koszcie 24. Złoto wyniosło 3/4. Wynik i osobne zbiory badań zachowały się przez dwa przejścia zapisu i odczytu. Budowa cudu w grze oraz pełna tura przeglądarki pozostały poza próbą.

## Rust

`SaveSnapshot` ładuje mapę z `meta.ownerEraByOwner` oraz `gracze[].era` dla migracji. Odtworzenie `PlayableGame` klonuje stan ciała `playable`, bez przeniesienia mapy epok z migratora. Produkcyjny `owner_era_facts` ma obecnie u człowieka `DerivedFromStartEra`, u AI z pustą mapą `FallbackGameStartEra`. Helper umie przyjąć dane `Tracked`. Zasila już wejścia dyplomacji, widoki i szturm. `PlayableStores.researched_techs_by_owner` jest trwały. Przy zdobyciu stolicy i eliminacji poprzedniego właściciela łup może dopisać technologie zwycięzcy. Nie znaleziono zwykłych badań, grantów startowych, bieżącej aktualizacji epoki ani połączenia z produkcyjnym tykiem #304. Domenowy `run_economy_tick_for_game` ma osobne resolvery właściciela; obecny `advance_turn` w fazie Economy wykonuje tyk oblężenia. Rust sprawdzono statycznie. Źródła `save_load.rs:423–444,797–830,875–882,1499–1506`, `playable.rs:789–807,1254,1789–1800,2053–2129`, `turn_war_epoch.rs:85–147`, `turn_war_inputs.rs:315–326,566–573,778–823`, `city_capture_apply.rs:605–619,742`, `siege_capital_plunder.rs:319–365`, `turn_economy_wire.rs:207–209,234–247,357–360`.

| Dowód | SHA-256 |
| --- | --- |
| Clean, EXIT 0 | `4864a4e7ebda90f08abd4efed60091ce4d12e54897be8e3931ba6fa69115574b` |
| Mutacja epoki, EXIT 1 | `7b142e22dba51b51e448c80e010ddc87ac302330d0277d038865cfa3154c876e` |
| Mutacja technologii, EXIT 1 | `332f5c98f38883ab227d8912a997f899cf11f9e7fb6a1476f6fca784aec65f82` |
| Ponowienie brzegu Evaluatora, EXIT 0 | `953218955e861db4f857fcdcabcede7df4003e613a6f2c924db7445ece281b8a` |
| Sonda własnego brzegu | `bf8a63f0d8423cbb7f2c004e4e87f765dbdbdd123beb46ca20a0df0e9a68c81c` |
| Log własnego brzegu, EXIT 0 | `019377448e6ded6c23870e24454ae46c0feaa65ae538cd0e43e8f0b089148e74` |

Wynik i sumy Final Control przekazał orkiestratorowi bezpośrednio po wykonaniu prób. Środowisko stało się niedostępne przed zapisem lokalnego raportu. Zdalny zapis utrwala przekazaną treść, samodzielna sonda i log własnego brzegu pozostają nieprzeniesione z niedostępnego wykonawcy. Nie używano Cargo i nie zmieniano produktu.

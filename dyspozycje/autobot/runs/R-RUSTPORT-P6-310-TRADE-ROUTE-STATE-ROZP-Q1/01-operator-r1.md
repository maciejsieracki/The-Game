# #310 D1 · trwałość i ponowne przeliczenie tras handlowych

```text
STATUS: PASS
DOMAIN: INFORMATIONAL
TEMAT: R-RUSTPORT-P6-310-TRADE-ROUTE-STATE-ROZP-Q1
GOAL: Zmierzyć wpływ zapisanej trasy na pierwsze odświeżenie i ustalić braki drogi Rust.
ZMIANY/COMMIT: artefakty rozpoznania, bez zmian kodu
TESTY: przypięty Node EXIT 0 dla remisu, dwóch wariantów legacy, dochodu, wojny, slotów i świeżości pól. Mutant EXIT 1.
BLOKADY: brak dla rozpoznania
RUNDY: 1/5
NASTĘPNY KROK: niezależny Evaluator rozpoznania
DEPLOY/PUSH: NIE WYKONANO
```

Dispatch `e46a519c82fcaf73e4f5139524370fed8560b755`, baza Rust `98136c80b643fb256f6fa012386961586722b147`, pin WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75`. `EKONOMIA-STAN-PLAN.md:118,133` rekomendował wyprowadzenie tras z bieżącego świata i pozostawienie zapisu bez zmian. Pomiar wykazał, że na identycznych danych świata odtworzona ważna trasa zmienia wybór w remisie. D1 wymaga zachowania tej obserwowalnej historii. Wybór formatu i wdrożenie #310 oraz #304 pozostają otwarte.

## Snapshot, load i produkcyjny refresh

1. `main.ts:3454` inicjalizuje tablicę. Ścieżki nowej rozgrywki czyszczą ją (`:45023,45400,45649,45881`). `buildSaveGameSnapshot` zapisuje `tradeRoutes.slice()` w top-level (`:37252`). `save.ts:447,533–536,679–759` traktuje pole jako opcjonalną tablicę. Parser `deserializeGame` zachowuje tablicę przy obsługiwanej wersji. Brak lub typ inny niż tablica daje `undefined`, a `restoreGameFromSave` (`main.ts:46289`) daje nową pustą tablicę. Parser odrzuca format poniżej v3.
2. `loadGameFromSlot` po przywróceniu zapisu (`main.ts:46120`) od razu liczy premie budynkowe, granty i nakładkę z wczytanej listy (`:46144–46150`). Ta droga wykonuje te odczyty przed sprawdzeniem ważności trasy przez pełny refresh. Pierwsze późniejsze odświeżenie uruchamia w zwykłej turze `:38264`. Dodatkowe wywołanie jest przy zaakceptowaniu Umowy Szlaków z udziałem gracza (`:24621–24627`).
3. `recomputeTradeRoutesNow` (`main.ts:18649–18702`) przekazuje do `refreshTradeRoutes` aktualne miasta, mapę, **poprzednią listę**, budynki, wojnę, umowy, poziom menu, technologię i kontakt. Osobno zachowuje przedrefreszową listę do porównania. Po refresh wylicza premie i granty, raportuje różnicę i odświeża nakładkę/HUD. W turze przepływ ilościowy i dochody używają już aktualnego wyniku (`main.ts:38283–38325`). Dochód dystansowy, morski i premie trafiają do `advanceCityEconomy` (`:38356–38393`).

`trade-routes.ts:1361–1407` sprawdza istniejące trasy na aktualnych miastach. Trasa zewnętrzna wymaga braku wojny, umowy, technologii i kontaktu. Przelicza medium i dystans, a następnie ID z uporządkowanych końców i obecnego medium. Dla wewnętrznej kod sprawdza możliwość przejścia dla zapisanego medium, zachowuje medium i ID oraz przelicza dystans. Przy więcej niż jednym nadal ważnym wpisie tej samej bezkierunkowej pary zachowuje pierwsze wystąpienie. `:1460–1503` sortuje łącznie po dochodzie malejąco, przy remisie po `isExisting`, potem po ID. Limity istnienia obowiązują przed przyznaniem slotu budynkowego. Wyjściowy rekord dostaje aktualnych właścicieli, dystans, status `polaczony` i wynik slotu.

`diffTradeRoutes` porównuje ID (`trade-routes.ts:1800–1810`). `reportTradeRouteEvents` filtruje do strony gracza, rejestruje utratę i wiąże wydarzenie z miastem gracza oraz turą (`main.ts:18715–18787`). Przypięty kod pomija nowe powiadomienia o dodanych trasach. Sam dochód, bonusy, granty i przepływy są liczone z listy dla odpowiedniego miejsca w cyklu. Zapis wpływa na ciągłość ważnej trasy, porządek deduplikacji, tożsamość w zdarzeniach i stan widoczny natychmiast po wczytaniu.

## Reprodukcja Node

Sonda wykonała przypięte `serializeGame` i `deserializeGame`. AST pobrał wyrażenie snapshotu, instrukcję restore i dwa rzeczywiste odczyty po load, a następnie pełne deklaracje `recomputeTradeRoutesNow`, `reportTradeRouteEvents` i producenta grantów. Zachowania handlowe, umowa, przychód, premie, granty i zdarzenia pochodzą z pinu. Fikstura podaje trzy miasta na lądowej mapie, ważne umowy Umowa Szlaków, stan wojny, kontakt, technologię oraz dostęp właścicieli do brązu i cegły. Sonda rejestruje komunikaty na granicy UI. Pełne I/O slotu, regeneracja mapy, renderer, rzeczywiste wydobycie i rozliczenie ilościowe przepływów zostały prześledzone statycznie.

| Przypadek | Obserwacja |
| --- | --- |
| Remis na tej samej mapie | Dwie oddzielnie ważne trasy `p->z-old:lad` i `p->a-new:lad` mają dochód `3` każda. Gracz ma jeden slot istnienia. Po odtworzeniu wybór pada na `z-old` pomimo wcześniejszego alfabetycznie `a-new`. Dochód `3` dostają `p` i `z-old`. Grant daje brąz. |
| Legacy bez pola lub pole nietablicowe | Parser zwraca `undefined`, restore daje `[]`, przy identycznej mapie wygrywa `a-new`. Dochód dostają `p` i `a-new`, grant daje cegłę. Nowa trasa nie daje zdarzenia. |
| Wyższy aktualny dochód | Dystans `9` daje `a-new` dochód `6`, wygrywa z ważną zapisaną trasą o dochodzie `3`. Znaczący diff daje `trade-lost-5-p->z-old:lad`. |
| Utrata ważności | Po wprowadzeniu aktualnej wojny z właścicielem `z-old` odczyt zaraz po load jeszcze daje grant brązu z zapisanej listy. Refresh odrzuca trasę, grantem jest cegła od `a-new`, a zdarzenie i toast pokazują `wojna`. |
| Trzy Targowiska | Obie trasy mogą istnieć. Jeden budynkowy slot strony gracza daje bonus `0,15` wybranemu partnerowi. Z zapisem wybiera `z-old`, bez zapisu `a-new`. |
| Nieaktualne pola zapisanej trasy zewnętrznej | Rzeczywisty parser przyjmuje tablicę z nieaktualnym ID, właścicielami, medium, dystansem, statusem i slotem. Po refresh jest ponownie aktualny rekord `p->z-old:lad` z dystansem `3`. |

Mutant odrzucił tablicę bezpośrednio po oryginalnym przypisaniu `restoreGameFromSave`. Na identycznym zapisie utracił ciągłość i dał `p->a-new:lad`. EXIT 1 na `D1 saved tie must preserve valid route`. Czysty przebieg EXIT 0. `node --check` EXIT 0. Node `24.22.3`, TypeScript `5.9.3`. SHA-256 uporządkowanych nazw i zawartości 101 blobów pinu `c2759797098b56d58daaca22f82be4a58790b8b7b0a645812b5345b4283bc9ab`.

```sh
TYPESCRIPT_JS=/ścieżka/typescript/lib/typescript.js node probe-d1.cjs /ścieżka/The-Game
TYPESCRIPT_JS=/ścieżka/typescript/lib/typescript.js node probe-d1.cjs /ścieżka/The-Game --mutant-discard-history
```

| Artefakt | SHA-256 |
| --- | --- |
| `probe-d1.cjs` | `61b4c9465537cc85632e7b5c7995b9b8a13c44dcf7bf3fb39f2fef61ea315805` |
| `d1-clean.log` | `f96934a685e2f9b84f024993bd4db9bb50292c0b5852cde96ecf2e03c36bd93f` |
| `d1-mutant.log` | `5644f495acc7805bfc7af9e479a5dde184680a2819c8c46e4564c04f8e7fc592` |
| `d1-rust-readback.log` | `da431e8be008d40b9f3159e8117914682c4f4c313c8e153eb63a37d1930c5e75` |

## Rust i wniosek do decyzji D1

- `TradeRoute` w `trade.rs:426–443` ma typy i nazwy pól JSON. `refresh_trade_routes_with_options` przyjmuje `existing_routes` i ma filtr pierwszego istniejącego wystąpienia, sort dochód → istniejąca → ID oraz oba limity (`trade.rs:1186–1196,1218–1268,1350–1444`). Odczyt wykazał też osobną rozbieżność rewalidacji zewnętrznej na tej bazie. Rust używa `find_city_connection_internal` z zapisanym medium i `detect_best_connection` dla nowych kandydatów (`:1238–1257,1292–1310`). Ścieżka pinu dla zewnętrznych używa kontaktu i aktualnego medium, bez bramki BFS lub granicy (`trade-routes.ts:1383–1393,1420–1432`). Obserwacja pochodzi z porównania tekstu.
- `GameEconomyContext.trade_routes` (`turn_economy_wire.rs:198–199,264–287`) oczekuje gotowej listy od wywołującego. `build_trade_tick_inputs` z tej listy tworzy dochody i premie (`turn_economy_inputs_trade.rs:38–76`). W `PlayableState` i `SaveSnapshot` brak listy (`playable.rs:596–719,2076–2089,2112–2129`, `save_load.rs:140–216`). Produkcyjna nakładka otrzymuje `&[]` (`render_frame.rs:349–351,1084–1095`). Odczyt `git grep` w plikach Rust znalazł wywołania refresh tylko w samej domenie i testach, bez producenta z sesji. Analogicznie `run_economy_tick_for_game` ma wrapper i testowych wołających. To pozostawia zależność do #304.
- Warunki dla decyzji D1 to zachowanie równoważnego wejścia ciągłości po zapisie, jawna normalizacja legacy i określenie momentu aktualizacji odczytów widocznych od razu po load. Dobór trwałych pól trzeba odnieść do końców, kolejności, tożsamości i medium wewnętrznych oraz do porównania zdarzeń. Dochód, bonusy i granty mają istniejących producentów z bieżącej listy. Rozpoznanie ustala te wymagania bez wyboru nowego formatu.

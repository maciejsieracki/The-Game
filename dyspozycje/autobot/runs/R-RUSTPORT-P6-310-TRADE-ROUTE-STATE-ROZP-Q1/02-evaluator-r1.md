# #310 D1 · Evaluator r1/5

**Temat** — R-RUSTPORT-P6-310-TRADE-ROUTE-STATE-ROZP-Q1. **Cel** — zmierzony wpływ zapisanych tras na pierwszy refresh oraz weryfikacja istniejącego stanu i producenta Rust. Dispatch e46a519c82fcaf73e4f5139524370fed8560b755. Raport Operatora 6be8b3917f1c85e77bd5b1f1faaaedb079fd8674. Baza Rust użyta w pomiarze 98136c80b643fb256f6fa012386961586722b147. Pin WEB 07d2fbd72f758705f8e1d59cc4968027ffbafe75.

**Wynik oceny** — PASS w zakresie rozpoznania. Lista zarzutów §3c jest pusta. Kolejna rola to niezależny Final Control bez Obrony. Wybór formatu zapisu i wdrożenie D1, #310 i #304 pozostają otwarte.

## Niezależne wykonanie i kontrola mutacji

Skrypt pobrałem z obiektu Git 6be8b3917f1c85e77bd5b1f1faaaedb079fd8674. SHA-256 61b4c9465537cc85632e7b5c7995b9b8a13c44dcf7bf3fb39f2fef61ea315805. Node 24.22.3 i TypeScript 5.9.3 wykonały przypięte moduły i instrukcje. Odczyt 101 blobów pinu dał zgodny SHA-256 c2759797098b56d58daaca22f82be4a58790b8b7b0a645812b5345b4283bc9ab. Czysty przebieg EXIT 0 (eval-d1-clean.log SHA-256 39beebc6f73107264f2e4d9c713723a0c0dbcc53c9c9c87ae2d7c2207479c76c).

| Próba | Odtworzony wynik |
| --- | --- |
| Mapa lądowa z tymi samymi miastami, obie trasy ważne oddzielnie | p→z-old i p→a-new mają dochód 3, a miasto gracza tylko jeden slot istnienia. Po odtworzeniu listy wygrywa z-old. Kredyt 3 trafia do p i z-old, grant daje brąz. |
| Ta sama mapa i aktualna sytuacja, brak pola lub pole nietablicowe | Parser zwraca undefined, restore daje pustą listę, wygrywa a-new. Kredyt 3 trafia do p i a-new, grant daje cegłę. Nowa trasa nie emituje zdarzenia. |
| Kontrola dochodu | Gdy alternatywa z dystansem 9 daje 6 zamiast 3, wygrywa pomimo ważności zapisanej trasy. Poprzednie ID występuje w zdarzeniu trade-lost-5-p->z-old:lad. |
| Kontrola ważności | Po zadaniu wojny z właścicielem z-old odczyt grantów zaraz po load jeszcze daje brąz. Pełny refresh odrzuca tę trasę, dochód i cegła przechodzą na alternatywę, a zdarzenie ze starym ID wskazuje wojnę. |
| Rozdzielenie limitów | Po jednym Targowisku w każdym mieście obie trasy istnieją. Dochód p=6, partnerzy po 3. Jedyny slot budynkowy p daje premię ok. 0,15 partnerowi z-old z historią i a-new bez historii. |
| Pola wyjściowe po rewalidacji | Nieaktualny rekord zewnętrzny przechodzi parser jako wpis tablicy, a refresh wyznacza aktualne medium, dystans, właścicieli, ID, status i slot budynkowy. |

Mutacja czyści tylko listę po oryginalnym przypisaniu restore. Przy identycznej mapie, miastach, budynkach, umowach, technologii, kontakcie i regułach zmienia rzeczywisty wynik na a-new. EXIT 1 pochodzi z asercji D1 saved tie must preserve valid route, a nie z błędu uruchomienia. SHA-256 eval-d1-mutant.log 4184b04eb1d70e50bad824672a837dcd2c66ae6e693677809656fd0ab606b765.

### Dodatkowy pomiar kolejności i tożsamości

Dwa miasta jednego właściciela mają ważne lądowe połączenie. Bez zapisanej historii powstaje m->p:lad z dystansem 3. Przy dwóch ważnych wpisach tej samej bezkierunkowej pary, z odwróconymi kierunkami i różnymi ID, [legacy-a, legacy-b] pozostawia legacy-a p→m, a [legacy-b, legacy-a] pozostawia legacy-b m→p. Aktualny dystans w obu przypadkach wraca do 3 zamiast zapisanych 999/888, dochód po 2 dla obu miast pozostaje równy. Zdarzenie usunięcia zachowuje ID drugiego wpisu. To mierzy skutki porządku zapisu niezależnie od punktacji dochodu.

Zewnętrzna kontynuacja o zapisanym kierunku z-old→p po rewalidacji dostała aktualne ID z-old->p:lad, grant brązu oraz osobne zdarzenie utraty zastąpionego legacy-external-id. Wniosek odpowiada trade-routes.ts:791–819,1361–1407. ID ma kierunek i medium. Bezkierunkowy klucz deduplikacji ignoruje oba. Kontynuacja zewnętrzna przelicza ID z końców w ich zapisanej kolejności, a nowi kandydaci używają kierunku kanonicznego właściwego dla nowej pary. Zapisany kierunek trasy wewnętrznej i jej ID są zachowane po przejściu sprawdzenia aktualnej łączności z zapisanym medium.

SHA-256 eval-extra-d1.cjs 6cfecaf071e19d75c9f7f88646052525d923207c2ec91ee7b11bf854c944e6f7. SHA-256 eval-d1-internal-order.log 1a17677777f30cfc41c067b108d218590c1b96439bb799dd218a461056ed0397. EXIT 0.

## Zgodność z produkcyjną ścieżką pinu

- buildSaveGameSnapshot w main.ts:37252 zapisuje tradeRoutes.slice(). serializeGame stempluje wersję, a deserializeGame odrzuca wersje przed v3 i zachowuje tylko tablicowy kształt pola (save.ts:533–536,691–711,741). Instrukcja restore w main.ts:46289 kopiuje tę tablicę lub inicjalizuje pustą. Przebieg wykonał prawdziwy parser, wyrażenie zapisu oraz instrukcję odtworzenia pobraną przez AST.
- loadGameFromSlot po restore i sprawdzeniu poprawności mierzy bonus, przelicza granty i odświeża nakładkę z odtworzonej listy jeszcze przed pełną rewalidacją trasy (main.ts:46120–46150). Sonda wykonała rzeczywiste instrukcje bonusu i grantu, bez uruchamiania całego I/O slotu, rendererów ani odbudowy mapy.
- recomputeTradeRoutesNow dostarcza refresh aktualną mapę, miasta, tech, umowy, poziom menu, kontakt i poprzednią listę (main.ts:18649–18702). Ten sam callsite liczy premie, granty i porównuje poprzednie oraz odświeżone ID na potrzeby zdarzeń utraty. Odtworzone deklaracje wykonują tę logikę, a wejścia świata i odbiór toastu są fiksturą. W grze źródłowo potwierdziłem zwykłą turę (main.ts:38264), dodatkową ścieżkę Umowy Szlaków (main.ts:24626), bieżące przepływy i wejście dochodu do advanceCityEconomy (:38283–38325,38356–38394). Sonda wykonuje agregację dochodu i przyznanie dostępu do surowca. Rzeczywiste wydobycie i rozliczenia ilościowe są poza pomiarem wykonawczym.

## Rust na bazie wskazanej w dispatchu

TradeRoute ma serializowalny zapis pól (trade.rs:424–443), ale nie znalazłem listy tras w PlayableState, SaveSnapshot, jego deserializowanym SnapshotWire ani w GameStateDto. Odczyt save_load.rs:769–773 potwierdza istniejące ciało zapisanej sesji i ignorowanie nieznanych kluczy w SnapshotWire. Nie daje to przechowania tradeRoutes. GameEconomyContext.trade_routes jest gotowym wejściem od wołającego (turn_economy_wire.rs:198–199,264–287). build_trade_tick_inputs wylicza z niego dochody i premie (turn_economy_inputs_trade.rs:38–76). Producent nakładki render_frame.rs:1084–1095 nadal wywołuje widok z pustymi danymi. Gdy wyszukałem wywołania refresh_trade_routes i refresh_trade_routes_with_options, odczyt wykazał delegację w module i testy, bez wołającego z rzeczywistej sesji. Wyszukanie run_economy_tick_for_game oraz wariantu with_food potwierdziło analogiczną granicę przed #304.

Rust przyjmuje existing_routes w refresh_trade_routes_with_options, deduplikuje pierwsze wystąpienie pary, sortuje po dochodzie, historii i ID oraz rozdziela limity (trade.rs:1186–1196,1218–1268,1350–1444). Osobno potwierdziłem źródłową uwagę o rozbieżności rewalidacji zewnętrznej. Rust wymaga find_city_connection_internal z zapisanym medium dla kontynuacji i detect_best_connection dla nowych (trade.rs:1238–1257,1292–1310). Pin w gałęzi zewnętrznej korzysta z kontaktu i aktualnej klasyfikacji medium (trade-routes.ts:1383–1393,1420–1432). Rozpoznanie D1 nie kwalifikuje automatycznie zgodności tej gałęzi i nie obejmuje jej poprawki.

W badanym pinie utrata historii zmienia obserwowalny rezultat na tej samej mapie. Decyzja o trwałych danych musi zachować równoważne zachowanie wyboru, kierunku i pierwszeństwa w remisie oraz odczytów zaraz po load i późniejszego diffu. Dochody oraz premie i granty są pochodne od właściwej w danym miejscu listy. Nie wynika z tego konieczność wyboru dziś całego istniejącego rekordu jako formatu Rust.

## Zakres oceny

Commit Operatora dodaje wyłącznie swój raport i dowody w katalogu runu. Git diff --check EXIT 0 dla tego commita. Aktualny main został odczytany na a063997827f7bed2082529a408fa369f571c8442. Jedynymi plikami tworzonymi przez Evaluatora są sonda, logi i raport w osobnym katalogu. Brak zmian silnika, gra/, locków i workflow, bez Cargo, deploy i push. Kontrola allowlisty, dowodu zmiany wyniku na tej samej mapie, rewalidacji, testu nietautologiczności oraz jawnej granicy produkcyjnej została spełniona.

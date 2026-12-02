# #310 D1 · Final Control r1/5 · trwałość i ponowne przeliczenie tras

```text
STATUS: PASS
DOMAIN: INFORMATIONAL
TEMAT: R-RUSTPORT-P6-310-TRADE-ROUTE-STATE-ROZP-Q1
RUNDY: 1/5
GOAL: Zmierzyć wpływ zapisanej trasy na pierwsze odświeżenie i ustalić braki drogi Rust.
ZMIANY/COMMIT: brak zmian kodu, niezależny raport i sonda Node w scratch
TESTY: przypięty zapis, load i refresh EXIT 0, mutant pominięcia listy EXIT 1 na wyniku, sonda uzupełniająca EXIT 0
BLOKADY: brak dla rozpoznania. Wybór formatu D1, wpięcie #304 i rewalidacja zewnętrzna w Rust pozostają otwarte.
NASTĘPNY KROK: zapisać zamknięcie pomiaru i wymagania do decyzji D1.
```

Dispatch `e46a519c82fcaf73e4f5139524370fed8560b755`, Operator `6be8b3917f1c85e77bd5b1f1faaaedb079fd8674`, Evaluator `91690323253750a12aa4c7c4aba85e79b54a4dbc`. Baza Rust `98136c80b643fb256f6fa012386961586722b147`, WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75`. Odczyt aktualnych refs potwierdził `main` `a063997827f7bed2082529a408fa369f571c8442` oraz nowy `rust-port/parity-v2` `b6f6a999bd1983dd638644f68e1479c56cbb9539`. Najnowszy parity jest potomkiem wskazanej bazy. Odczyt diffu między nimi dla `trade`, `playable`, `save_load`, `render_frame`, `trade_flow_apply` i obu modułów ekonomii handlu nie wykazał zmian. Commity rozpoznania mieszczą się we własnym katalogu dowodów, a jego `git diff --check` EXIT 0. Lista Evaluatora jest pusta, więc etap Obrony pominięto.

## Zakres rozstrzygnięcia

| Kryterium dispatchu | Wynik w Final Control |
| --- | --- |
| Granica snapshot → parser → normalizacja restore | `buildSaveGameSnapshot` zapisuje `tradeRoutes.slice()` w top-level JSON (`main.ts:37252`). `serializeGame` stempluje wersję, `deserializeGame` zachowuje pole jedynie jako tablicę (`save.ts:679–759`), a `restoreGameFromSave` kopiuje tę tablicę lub inicjalizuje `[]` (`main.ts:46289`). Wykonałem rzeczywiste funkcje serializacji i parser oraz wydobytą instrukcję restore. Dodatkowa próba odczytała rzeczywisty klucz `tradeRoutes` w JSON v3, odrzuciła payload v2 i dla `tradeRoutes:null` potwierdziła `undefined` z parsera. |
| Remis, kontrola ważności i większego dochodu, nietautologiczność | Na tej samej mapie i z jednym slotem istnienia dwie niezależnie ważne trasy mają dochód `3`. Odtworzona `p->z-old:lad` wygrywa, a brak listy lub przerwanie ciągłości wybiera `p->a-new:lad`. Przy dochodzie `6` nowa trasa wygrywa z ważną zapisaną trasą o dochodzie `3`. Po zadaniu wojny zapisana trasa traci ważność. Mutant czyszczący listę tuż po restore daje `a-new` w remisie i EXIT 1 na wyniku rzeczywistego refresh. |
| Produkcyjne wywołania, dochód, bonusy, granty i zdarzenia | `loadGameFromSlot` po restore liczy bonus i granty oraz odświeża nakładkę na odtworzonej liście (`main.ts:46120–46150`). `recomputeTradeRoutesNow` podaje do `refreshTradeRoutes` aktualne miasta, mapę, budynki, wojnę, umowy, technologię i kontakt oraz poprzednią listę. Po refresh wylicza bonusy i granty oraz różnicę ID dla zdarzeń utraty (`main.ts:18649–18787`, `trade-routes.ts:1800–1810`). Callsite zwykłej tury potwierdzony w `main.ts:38264`, osobny przy Umowie Szlaków w `:24626`. Przepływy i dochody pochodzą z aktualnej listy. Zwykła tura przekazuje dochody i premie do `advanceCityEconomy` (`main.ts:38283–38325,38356–38394`). |
| Rust i granica wdrożenia | `TradeRoute` i czysty refresh istnieją, z wejściem `existing_routes`, deduplikacją pierwszego ważnego rekordu pary i sortem dochód → istniejąca → ID. Odczyt kodu nie wykazał trwałej listy tras w `PlayableState`, `SaveSnapshot` ani dekoderze `SnapshotWire`, ani produkcyjnego wołającego sesji. Rustowa nakładka widoku dostaje puste listy, a wpięcie ekonomii oczekuje gotowego `GameEconomyContext.trade_routes`. Istnieje odrębna rozbieżność rewalidacji zewnętrznej opisana poniżej. |

## Wykonane próby na pinie

Node `24.22.3`, TypeScript `5.9.3`. Główny `probe-d1.cjs` odczytałem z obiektu Operatora. Skrypt ma SHA-256 `61b4c9465537cc85632e7b5c7995b9b8a13c44dcf7bf3fb39f2fef61ea315805`. Strażnik 101 przypiętych blobów wyniósł `c2759797098b56d58daaca22f82be4a58790b8b7b0a645812b5345b4283bc9ab`. Czysty log jest bajtowo zgodny z dowodem Operatora.

| Próba | Odtworzony wynik |
| --- | --- |
| Remis z zapisem i legacy bez pola lub pole nietablicowe | Z zapisem wybór `z-old`, dochód `3` dla `p` i `z-old`, grant brązu. Z pustą listą po normalizacji wybór `a-new`, dochód `3` dla `p` i `a-new`, grant cegły. Dla nowego ID kod nie emituje zdarzenia dodania. |
| Wyższy aktualny dochód | `a-new` z dochodem `6` pokonuje nadal ważną `z-old` o dochodzie `3`. Zdarzenie zawiera `trade-lost-5-p->z-old:lad`. |
| Obecna wojna odbiera ważność zapisanej trasie | Grant zaraz po load to brąz. Po refresh zostaje `a-new` z cegłą, wyświetlany powód utraty to `wojna`. |
| Rozdzielenie limitu istnienia i slotu budynku | Przy odpowiednich Targowiskach istnieją obie trasy, a bonus ok. `0,15` dostaje partner wybrany przy wspólnym limicie budynku. Z historią to `z-old`, a bez historii `a-new`. |
| Deduplikacja tej samej bezkierunkowej pary | Odtworzone dwa wpisy wewnętrzne z odwróconymi końcami zachowują pierwsze nadal ważne wystąpienie. Odwrócenie porządku zmienia zachowane ID i kierunek oraz ID zdarzenia utraty. Obie próby przeliczają dystans na `3` i zachowują ten sam dochód `2` dla każdego miasta. |
| Dwa różne istniejące połączenia, remis po spadku liczby slotów | Własna sonda zachowuje obie trasy rzeczywiście wyprodukowane przy Targowiskach. Po spadku bieżącego limitu do jednego slotu oba porządki zapisanej listy dają `p->a-new:lad`, cegłę i to samo zdarzenie utraty `z-old`. Przy równych dochodach i statusie kontynuacji decyduje ID. |
| Wpływ zapisanego slotu na odczyt przed refreshem | W tej samej dodatkowej sondzie zmiana wyłącznie `budynekOdblokowany` w zapisie likwiduje bonus dla `p` i `z-old` zaraz po load. Po refresh w obydwu próbach zostaje `a-new` z tym samym rekordem i bez bonusu. |

Wykonano rzeczywisty parser, wyrażenie snapshotu, instrukcję restore, przypięte odczyty bonusów i grantów tuż po load, pełne deklaracje refresh i zdarzeń z właściwych miejsc `main.ts` oraz agregację dochodu. W kontrolowanej mapie użyto rzeczywistych modułów pinu i stałych dochodu. Fikstura podaje fakty świata, a warstwa wyjściowa przechwytuje toast. I/O slotu, regeneracja mapy, renderer, pełny tyk gry, wydobycie i rozliczenie ilościowe przepływów zostały prześledzone źródłowo.

| Artefakt w `310-d1-final-control/` | Wynik | SHA-256 |
| --- | --- | --- |
| `fc-clean.log` | EXIT 0, identyczny z logiem Operatora | `f96934a685e2f9b84f024993bd4db9bb50292c0b5852cde96ecf2e03c36bd93f` |
| `fc-mutant.log` | EXIT 1 na `D1 saved tie must preserve valid route` | `a83903f784c10a51af64fe2f2855512e89990f5ef862cae4f4ff65e6071f259c` |
| `fc-duplicate-order.log` | EXIT 0, ponowienie dwóch przypadków kierunku i tożsamości | `f9ebb5d3a285cbd13b10463c9ea64c71cb5005d259c2874e62fd675eee77e036` |
| `fc-d1-extension.cjs` | Własna sonda top-level, różnych par i bonusu sprzed refresh | `0a0abdf740e0ea18040b66c4dec88938bfc720c19f730248b6f9b3ec2c0255e3` |
| `fc-extension.log` | EXIT 0, pełny ślad sondy uzupełniającej | `e52d1695710a061c50f8a2800a2a4a322cdefef981a12f7eec968bad92ec8b75` |

## Wymagania do decyzji i osobne zależności

- **Stan potrzebny do przeliczenia.** Identyfikatory miast, ich bieżący stan, mapa, budynki, technologia, umowy, wojna i kontakt zasilają generowanie oraz rewalidację. Są wejściami odrębnymi od bieżącego wyniku przeliczenia listy.
- **Zachowanie historii.** Po zapisie i odczycie potrzebna jest równoważna informacja o kontynuacji i końcach w odpowiednim kierunku. Wewnętrzny refresh utrzymuje zapisane medium i ID po sprawdzeniu łączności. Zewnętrzny wylicza aktualne medium i ID z uporządkowanych końców. Zapisany porządek jest istotny przy zbiegu ważnych rekordów tej samej bezkierunkowej pary. Zdarzenie straty porównuje przedrefreszowe ID z aktualnymi. Odtworzenie samych danych świata bez historii zmienia zmierzony wynik remisu.
- **Pochodne i czas odczytu.** Dochód, bieżące bonusy, granty i pola aktualnego wyniku są pochodne od właściwej w danym momencie listy. Pin pokazuje bonus, granty i nakładkę wcześniej, na zapisanym stanie. Zachowanie tego kontraktu wymaga równoważnego odtworzenia widocznej informacji przed rewalidacją nawet wtedy, gdy później to samo pole jest pochodne. Dobór reprezentacji, pola cache i chwila odświeżenia pozostają decyzją D1.
- **Obecny Rust.** `trade.rs:1186–1268,1350–1444` przyjmuje listę i ma użyteczny rdzeń wyboru. `turn_economy_wire.rs:198–199,264–287` i `turn_economy_inputs_trade.rs:38–76` konsumują gotowe trasy. `save_load.rs:732–773` odczytuje ciało `playable` z tolerowaniem nieznanych kluczy, lecz nie zachowuje `tradeRoutes`. DTO nakładki istnieje, a `render_frame.rs:1084–1095` zasila je pustą listą. W `engine/src` wyszukiwanie odwołań refresh wykazało delegację w module bez wołającego z sesji. Wyszukiwanie `run_economy_tick_for_game` oraz wariantu `with_food` wykazało analogiczną granicę przed #304.
- **Dług rewalidacji.** Dla tras zewnętrznych pin używa kontaktu i aktualnego medium z geometrii bez wymogu BFS, granicy i Portu (`trade-routes.ts:1383–1393,1420–1432`). Obecny Rust sprawdza istniejące połączenie z dawnym medium oraz wyszukuje najlepsze połączenie dla nowych kandydatów (`trade.rs:1238–1257,1292–1310`). To odczyt różnicy źródeł. Rozpoznanie D1 nie rozlicza wykonawczo parytetu tej rewalidacji. #304 i wdrożenie D1 nadal otwarte.

**Werdykt Final Control:** lista zarzutów pusta, wszystkie kryteria rozpoznania spełnione. Stan źródeł, `main`, `gra/` i refs bez zmian. Bez Cargo i publikacji.

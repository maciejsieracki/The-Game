# #310 D3 · Final Control r1/5 · trwałe ustawienia miasta i wejścia tyku

**PASS rozpoznania N4–N7.** Lista zarzutów jest pusta. Obrona była zbędna według §3c. Raport i dowody są gotowe do zapisania na kolejce Rust. Zakończenie D3 ustala fakty wymagane w #310. Projekt stanu sesji i produkcyjne wpięcie ekonomii #304 pozostają otwarte.

## Zakres i odtworzenie

- Dispatch `17b1734ce2f5859307d8065bfd12764aa12250b1`, Operator `924d2205e824bb2b15c7fbff8934fe63e079dfa4`, Evaluator `0ee1b3906aec44090c71b3faff52b0ff628add7b`. Ten sam identyfikator `R-RUSTPORT-P6-310-CITY-ECON-INPUTS-ROZP-Q1` i runda 1/5. Odczyt zdalnej kolejki `77f8d44c69c195c1172fec4b83dfd6a4f5108d5e` potwierdza brak późniejszej zmiany w katalogu D3 i status rozpoznania W8 w GOAL. Zmiany obu etapów dodają wyłącznie dowody w allowliście. Osobne tematy #420, #424 i REPIN łodzi pozostają poza zakresem.
- WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75`, drzewo `gra` `fc04ed4b1b54ce6e6fc388acb0c68a022885a760`. Node `v24.22.3` i TypeScript `5.9.3` uruchomiły rzeczywisty parser i serializer, wycinki AST zapisu i odtworzenia miast oraz migracji map właściciela, a następnie `advanceCityEconomy` z kontrolowanymi wejściami. `save.ts:533–536,679–743`, `main.ts:37238,37267–37278,46290–46336,46894–46980`. Wykonanie odczytało 121 blobów, z łącznym SHA-256 `dc3413466a23dc35f258d15f7bf0c5deb303c9e2b219a663485cce2c83df68f3`. Próba ogranicza się do wskazanych instrukcji `restoreGameFromSave` i bezpośrednich wywołań helperów i tyku.
- Świeże clean i mutant na sondzie pobranej z opublikowanego Gita dały odpowiednio 0 i 1, bajtowo zgodne z opublikowanymi logami. Mutant zastąpił przed zapisem miejscowe 100% Pracy w A domyślną wartością ownera 50%, zachowując `podzialPracyOverride=true`. Zmieniło to wynik prawdziwego tyku A z 8/0 do 4/4 i wywołało `D3-LOCAL-WORK-PARITY-FAIL`. Wynik B 4/4 pozostał stały. Sprawdziłem również oba warianty brzegu Evaluatora po weryfikacji bloba jego wycinka według drzewa `0ee1b390`. Oba nowe logi są bajtowo zgodne. Rozpoznanie bez Cargo, zmian źródeł i publikacji.

## N4–N7

| Zakres | Fakt utrwalony, wartość właściciela i rzeczywisty konsument | Granica |
| --- | --- | --- |
| N4 · Żywność | `magazynZywnosci` miasta przechodzi przez save i normalizację starego `{aktualny, pojemnosc}`. Przy populacji 3 i garnizonie 1 tyk oblężenia odnosi koszt 4 do lokalnego zapasu. Próba główna daje 8,5/2,5 → 4,5/0 i głód false/true. Zwykła gałąź zwraca `wzrostUlamkowy` w `magazynPoTurze` oraz zachowuje lokalną żywność. | `meta.empireFoodStates` stanowi osobny zasób właściciela. Powiązanie centralnego `advanceEmpireFood` odczytano ze źródła. `turn-economy.ts:2807–2825,2914–2943`, `main.ts:37265,38569–38579`. |
| N5 · Praca i Handel | Dwa miasta ownera 0 mają po 8 Pracy, te same zapisane ustawienia 100% i 0/100/0 oraz różne flagi override. A kieruje 8/0 Pracy do Budowy/puli, a B po odczycie ownera 50% kieruje 4/4. [Nauka, Pieniądz brutto, Luksus] wynosi 0/3/0 oraz 1/1/0 przy mapie ownera 35/45/20. Stary zapis bez map i pól dostał nieaktywne flagi oraz 6/2 z 8 Pracy. | Dzielone kwoty są pochodne od tyku. Późniejsze księgowanie puli właściciela odczytano statycznie. `turn-economy.ts:2673–2682,2804–2805`, `main.ts:39729–39748`. |
| N6 · Racje | W celowo rozbieżnym snapshocie oba miasta mają żywe 5, flagi true/false i ustawienie ownera 2,5. Resolver używany przez panel daje 5/2,5. Tyki przed rozgłoszeniem czytają zmaterializowane 5/5, koszt 30/30. Faktyczny broadcast zapisuje 2,5 wyłącznie w mieście dziedziczącym, a kolejny tyk daje 5/2,5 i koszt 30/15. Legacy bez pól i map dostaje rację 4 oraz koszt 24. | Wykonano resolver, helper broadcastu i tyk, pełny handler panelu odczytano. Tyk nalicza koszt z aktualnej racji, z odrębnymi regułami dla automatycznego żywienia. `main.ts:6551–6570,8847–8866,27187–27194`, `empire-city-defaults.ts:479–550`, `turn-economy.ts:1669–1691,2672`. |
| N7 · Okolica | Lokalne są ręczne pola i tryb, a fokus może dziedziczyć ustawienie ownera. Tyk dla przydziału ręcznego i automatu daje [Praca, Żywność] 4/4 oraz 8/8. Po synchronizacji fokusu na symetrycznej mapie produkcja daje 11/5, a żywność 5/11. | Wykonano wybór pól i plon w tyku. `turn-economy.ts:668–707,2643–2653`. |
| N7 · Budowa | Lokalna kolejność typów i lista przetrwały broadcast. Efektywny profil dziedziczenia, żywy tryb i predykat automatyzacji są osobnymi odczytami. Wymuszone rozjechanie zapisu daje true/true w predykacie, po synchronizacji true/false. Stary zapis dostał tryb ręczny. | Wykonano resolver, broadcast i predykat, a dalsze bramki producenta odczytano. Pełne planowanie i przetwarzanie kolejki poza próbą. `cities.ts:174–177,729–760,943–955`, `main.ts:9894–9916,39723–39726,39795`. |
| N7 · Ulepszenia | Wykonany resolver bierze miejski fokus, tryb i procent przy aktywnym override `surowce/auto/70` lub regułę ownera `zywnosc/reczny/25` przy fladze false. Stary zapis bez ustawień dostał `zrownowazone/reczny/33`. | Konkretne zlecenia i kwotowy budżet są pochodne. Dobór kandydatów i wykonanie robót odczytano źródłowo. `main.ts:6476–6483,40081–40089,40127–40152`. |

W odtworzonym brzegu Evaluatora migracja rozdziela ownerów 0 i 1, zachowując odstępstwa drugiego miasta ownera 0 jako override. Po broadcast tylko pierwsze miasto przestawia koszt racji z 12 na 15 i plon [Praca, Żywność] z 5/11 na 11/5. Pozostałe wartości kosztu wynoszą 27 i 18. Trzy lokalne listy Budowy pozostają zachowane. Profil właściciela AI przechodzi osobną migrację przy odtworzeniu i pozostaje stabilny podczas broadcast do gracza 0. To jest próba izolacji ownerów w badanym wejściu i konsumencie.

**Własny brzeg N4.** Dwa miasta tego samego ownera po prawdziwym zapisie, parserze i wykonanym wycinku restore miały zapasy 4 i 4,125, tę samą populację 3, garnizon 1 oraz osobny bufor wzrostu 0,375. Dokładne wyczerpanie zapasu oznaczyło głód i ustawiło 0. Nadwyżka 0,125 pozostała w drugim mieście bez głodu. Tyk zachował 0,375 wzrostu w obu miastach. Sprawdza to jednocześnie próg głodu i rozdzielenie dwóch wartości przenoszonych w zapisie.

## Rust i zależność #304

Baza dispatchu `b6f6a999bd1983dd638644f68e1479c56cbb9539`. Zdalne `rust-port/parity-v2` `dc287e5411a1547a474e63bb9e00416fd304275d` różni się wyłącznie `rust-port/client/tests/siege_battle_client.rs`. Drzewo `engine/src` w obu to `910b87341b37115b2548be56a883891b82bb26e2`. Poniższe wyniki pochodzą z odczytu Rust.

- **N4.** `City` ma domenowy `FoodBuffer` dla nowej i dawnej postaci oraz osobne `wzrost_ulamkowy`. Domena odejmuje koszt lokalnego zapasu w oblężeniu i raportuje wzrost w zwykłej gałęzi. Produkcyjny `PlayableState.siege_city[id].magazyn_zywnosci` jest częścią ciała sesji. Odrębne `SavedCitySiege` odtwarza flagę i gotowe machiny. Produkcyjny `run_siege_turn` czyta zapas do atrycji i kapitulacji. Odejmowanie z zapasu w domenowej pętli ekonomii jest osobnym krokiem. `state.rs:2085–2115,2982–2986`, `turn_economy_loop.rs:859–869,969`, `save_load.rs:326–336,1379–1417`, `siege_surrender.rs:246–285,508–539`.
- **N5–N6.** Domena ma wartości miasta, flagi, mapy ownera oraz migrację i rozgłoszenie racji. `turn_economy_loop.rs` rozstrzyga podział z flag i map, czyta żywą rację i liczy pochodne. `state.rs:3376–3488,3762–3820`, `turn_economy_inputs_podzial.rs:38–101`, `turn_economy_loop.rs:298–324,626–644,769–776,854`.
- **N7.** Domena ma indywidualne pola, tryby i resolvery. Adapter pól przekazuje żywy fokus, tryb i przydziały do `resolve_worked_tiles`. Predykat automatycznej Budowy i resolver Ulepszeń mają implementacje domenowe. Odczyt produkcyjnej sesji nie wykazał wywołań tych dwóch funkcji w jej zwykłej turze. `state.rs:2116–2135,2519,2666,3495,3589`, `turn_economy_territory.rs:77–88`, `turn_economy_loop.rs:419–430`.

`PlayableCity` ma węższy model, a `PlayableReplaceEconomy` obsługuje osobne fakty właściciela, m.in. skarbiec, pule pracy i zapas logistyczny. `PlayableGame::advance_turn` w fazie `Economy` woła produkcyjny tyk oblężenia. Domenowy wrapper `run_economy_tick_for_game` przyjmuje pełniejsze miasta i mapy, bez wykazanego wywołania w produkcyjnej sesji. Przed #304 należy doprowadzić fakty D3 od producentów przez stan aktywnej sesji i odtworzenie do zwykłego tyku. Wymaga to osobnej kwalifikacji. Źródła `playable.rs:367–382,533–553,1754–1800`, `turn_economy_tick.rs:270–282`, `turn_economy_wire.rs:234–253,389–398`.

## Dowody

| Artefakt | Wynik | SHA-256 |
| --- | --- | --- |
| `probe-d3.cjs` z Git | źródło próby | `d1a4750792b3aa98a2b30189ed24109971c19a0e29867fdc3b7c945ce004f726` |
| `fc-d3-clean.log` | 0, zgodny z `d3-clean.log` | `b978206e8eeb95a4abcfd3b1d7282aa64a39b2002bf1b323f990604651a00ffc` |
| `fc-d3-mutant.log` | 1, zgodny z `d3-mutant.log` | `3bd664d7eaaebb58a12fbb31f8e00f54131edc5654feb36a52d8fabcf0e67757` |
| Ponowny clean brzegu Evaluatora | 0, zgodny z `eval-d3-edge-clean.log` | `e3f70c229d73e5218ca2fdcff0deaac1c774d7f3d38d4926c83adf5f7490a41f` |
| Ponowny mutant brzegu Evaluatora | 1, zgodny z `eval-d3-edge-mutant.log` | `751da85568d53f62cc9d864ff5ef12a1723d0949cce2f72dfda1572c15be2d34` |
| `fc-d3-siege-threshold-append.cjs` | własny brzeg | `f0f143c558becf0e41dbe3d0dd3a38d7aaad0ac67e4e94eff77d64a2f942dacc` |
| `fc-d3-siege-threshold.log` | 0 | `00e58fa51225299de15fee007c47ec7f9eaa2688a3830cd0cb4fe978094d852a` |

```sh
export TYPESCRIPT_JS=/ścieżka/typescript/lib/typescript.js
export GIT_NO_LAZY_FETCH=1
node probe-d3.cjs /ścieżka/The-Game
node probe-d3.cjs /ścieżka/The-Game --mutant-erase-local-work
cat probe-d3.cjs fc-d3-siege-threshold-append.cjs > /tmp/fc-d3-siege-threshold.cjs
node /tmp/fc-d3-siege-threshold.cjs /ścieżka/The-Game
```

# #310 D3 · Evaluator r1/5 · trwałe ustawienia miasta i wejścia tyku

Dispatch `17b1734ce2f5859307d8065bfd12764aa12250b1`. Operator `924d2205e824bb2b15c7fbff8934fe63e079dfa4`. Pin WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75`, drzewo `gra` `fc04ed4b1b54ce6e6fc388acb0c68a022885a760`. Baza Rust `b6f6a999bd1983dd638644f68e1479c56cbb9539`, drzewo silnika `910b87341b37115b2548be56a883891b82bb26e2`. Zmiany Operatora w katalogu D3 obejmują raport, sondę i trzy logi. Próby Evaluatora wykonano poza checkoutem, bez Cargo.

## Lista zarzutów

Pusta. Dowód rozpoznania z dispatchu wystarcza do niezależnego Final Control według §3c.

## Odtworzenie WEB

Świeżo pobrana z Gita sonda, Node v24.22.3 i TypeScript 5.9.3, odczytały 121 plików przypiętego WEB o sumie wejść `dc3413466a23dc35f258d15f7bf0c5deb303c9e2b219a663485cce2c83df68f3`. Oba świeże logi są bajtowo identyczne z logami Operatora. Clean zwrócił 0. Zastąpienie lokalnej Pracy A przez wartość ownera 50 przed zapisem, z zachowaniem `podzialPracyOverride=true`, sprowadziło wynik z 8/0 do 4/4 i dało `D3-LOCAL-WORK-PARITY-FAIL` (1). B nadal dało 4/4.

Wykonano faktyczny parser i serializer `save.ts:533–536,679–743`, przypięte instrukcje snapshotu i odtworzenia miast, wybrane kroki migracji map właścicieli (`main.ts:37238,37267–37278,46290–46336,46894–46980`) oraz `advanceCityEconomy`. Starszy kształt bez pól miejskich i bez map dał m.in. magazyn 0, flagi Pracy, Handlu i racji false, z 8 Pracy podział 6/2, z racji 4 koszt 24, a Budowę ręczną. Pełne odtworzenie i przeglądarka pozostają poza próbą.

| Zakres | Wykonanie i granica konsumenta |
| --- | --- |
| N4 · Lokalna żywność | Stary obiekt żywności 8.5 i skalar 2.5 przywracają się jako 8.5 i 2.5. Zwykła gałąź zwraca w `magazynPoTurze` bufor wzrostu 0.375 w obu miastach. Lokalna żywność pozostaje 8.5/2.5. Przy oblężeniu raport tym samym kluczem podaje lokalną żywność po ubytku populacja 3 + garnizon 1, czyli 4.5/0, z głodem false/true. Centralny magazyn ownera to osobny `meta.empireFoodStates`. Jego połączenie z `advanceEmpireFood` zweryfikowałem ze źródła. `turn-economy.ts:2807–2825,2914–2943`, `main.ts:37265,38569–38579`. |
| N5 · Praca i Handel | Dwa miasta gracza 0 mają po 8 Pracy i te same zapisane wartości lokalne 100% oraz 0/100/0. Aktywna flaga daje rozdział Pracy 8/0 i [Nauka, Pieniądz brutto, Luksus] 0/3/0. Przy fladze false silnik pobiera mapę ownera 50% oraz 35/45/20 i otrzymuje 4/4 oraz 1/1/0. Kwoty powstają z bieżącego plonu. Pula właściciela ma dalszego konsumenta w `main.ts:39729–39748`, odczytanego statycznie. Wybór map i wyliczenie kwot są w `turn-economy.ts:2673–2682,2804–2805`. |
| N6 · Racje | W celowo rozbieżnym, ręcznie złożonym snapshocie 5/5 przy true/false i racji ownera 2.5 resolver panelu odczytuje 5/2.5. Tyki przed synchronizacją biorą żywe pola 5/5 i koszt 30/30. Po rzeczywistym broadcast do miast ownera bez override tyk czyta 5/2.5, koszt 30/15. Produkcyjny handler najpierw ogranicza wartość dla miasta źródłowego i w gałęzi globalnej wywołuje broadcast. Sonda wykonuje jego helper i tyk, pełny handler został odczytany ze źródła. `main.ts:6551–6570,8847–8866`, `empire-city-defaults.ts:479–550`, `turn-economy.ts:1669–1691,2672`. |
| N7 · Okolica | Ręczny przydział pola `4,3` daje [Praca, Żywność] 4/4, automat 8/8. Po synchronizacji fokusu na symetrycznej próbce terenu produkcja daje 11/5, a żywność 5/11. Tyk korzysta z żywego fokusu i trybu oraz dobiera pola. Ręczne przydziały i tryb są lokalne. `turn-economy.ts:668–707,2643–2653`. |
| N7 · Budowa | Resolver profilu, żywy tryb i predykat automatu to osobne odczyty. Na ręcznie rozbieżnym zapisie po odtworzeniu predykat żywego trybu jest true/true, po broadcast true/false. Lokalna kolejność typów i lista są nadal dostępne niezależnie od flagi. Dalsza produkcja sprawdza m.in. włączenie automatu i stan kolejki. Wykonano predykat i broadcast, a dalsze bramki odczytano. `main.ts:9894–9916,39723–39726,39795`. |
| N7 · Ulepszenia | Wykonany resolver bierze miejski `surowce/auto/70` z override albo przypiętą do ownera politykę `zywnosc/reczny/25`. Kod produkcyjny iteruje po fotelach ludzi i filtruje miasta po właścicielu, włączeniu automatyzacji i efektywnym trybie auto. Do dalszego selektora podaje procent z polityki ownera, indywidualny procent, fokus i aktualnie obrabiane pola. Kwotowy budżet i konkretne zlecenia powstają później. Selektor polityki wykonano, a pętlę zamówień i wykonywanie robót odczytano statycznie. `main.ts:6476–6483,40081–40089,40127–40152`. |

## Własne wykonanie brzegowe

Złożyłem starszy stan z zachowanymi wartościami miast, bez nowszych map ownera i bez flag dla racji, Pracy, fokusu Okolicy i profilu Budowy. Przypięte odtworzenie trzech miast właścicieli 0/0/1 wywodzi osobne domyślne wartości racji 2 i 3, Pracy 60 i 70, a odmienne wartości drugiego miasta gracza 0 zachowuje jako cztery lokalne override. Zwykły broadcast do właściciela 0 objął wyłącznie jego pierwsze miasto. Koszty racji zmieniły się z 12/27/18 na 15/27/18. Zmiana fokusu produkcji dała pierwszemu miastu [Praca, Żywność] 11/5 zamiast 5/11. Pozostałe wiersze tyku są identyczne przed i po. Broadcast Budowy zmienił wyłącznie profil pierwszego miasta, zachowując trzy listy budowy. Samo odtworzenie wcześniej podniosło w mieście właściciela 1 ręczny domyślny tryb do `zrownowazone` zgodnie z osobną migracją AI w `empire-city-defaults.ts:437–467`. Ten profil następnie przetrwał broadcast gracza 0. Dodatkowy pomiar wykonuje się w obu wariantach z osobnym wejściem dla brzegu. Mutant wciąż kończy się kodem 1 na pierwotnej asercji N5.

## Rust na bazie dispatchu

- N4. `state.rs:2085–2115` przechowuje odrębne `FoodBuffer` ze skalarem i legacy oraz `wzrost_ulamkowy`. `turn_economy_loop.rs:859–869,969` odejmuje koszt od lokalnej żywności w gałęzi oblężenia i zapełnia ten sam klucz raportu buforem wzrostu w zwykłej gałęzi. Produkcyjny `PlayableState.siege_city[id].magazyn_zywnosci` jest zachowany w klonie ciała sesji. `restore_playable_siege_wonders` odtwarza z odrębnego `citySiege` flagę i gotowe machiny, a `siege_city` zachowuje pola z ciała. Produkcyjny `run_siege_turn` czyta zapas do atrycji i kapitulacji. Odejmowanie z magazynu jest odrębnym etapem domenowej pętli ekonomii. `playable.rs:723–727,2053–2089,2112–2129`, `save_load.rs:1379–1417`, `siege_surrender.rs:246–285,508–539`.
- N5 i N6. `turn_economy_inputs_podzial.rs:38–101` inicjuje mapy. Pętla `turn_economy_loop.rs:298–324,626–644,769–776,854` rozstrzyga podział Handlu i Pracy na podstawie flag oraz map ownera, odczytuje żywą rację miasta, oblicza koszt i rozdziela bieżącą Pracę. Osobne resolvery, migracja i broadcast racji są w `state.rs:3762–3820`.
- N7. Pola `state.rs:2116–2135` obejmują tryby, fokusy, flagi i ustawienia lokalne. Domenowy adapter `turn_economy_territory.rs:77–88` przekazuje aktualny fokus, tryb i przydziały do `resolve_worked_tiles` w `turn_economy_loop.rs:419–430`. Predykat automatycznej Budowy i resolvery profilu oraz Ulepszeń istnieją w `state.rs:2519,2666,3495,3589`. Odczyt źródłowy w badanej bazie nie wykazał wywołań predykatu Budowy ani resolvera Ulepszeń w produkcyjnym przebiegu sesji.

`PlayableCity` ma podstawowy model miasta. Skarbiec, pule pracy i zapas logistyczny w `PlayableReplaceEconomy` to osobne dane. Domena przyjmuje pełniejsze `&mut [City]` i mapy w `advance_city_economy` oraz ma wrapper `run_economy_tick_for_game` (`turn_economy_tick.rs:270–282`, `turn_economy_wire.rs:234–253,389–398`). W badanej bazie `PlayableGame::advance_turn` wywołuje w Economy produkcyjny tyk oblężenia. Rozpoznanie rozróżnia istniejące pola domenowe od dzisiejszego stanu sesji. Wpięcie #304, weryfikacja serde Rust, wybór formatu, pełna kolejność odtwarzania i pełne tury przeglądarkowe pozostały poza wykonanym zakresem.

## Dowody

| Artefakt | SHA-256 |
| --- | --- |
| `probe-d3.cjs` z commita Operatora | `d1a4750792b3aa98a2b30189ed24109971c19a0e29867fdc3b7c945ce004f726` |
| `eval-d3-clean.log` · exit 0 | `b978206e8eeb95a4abcfd3b1d7282aa64a39b2002bf1b323f990604651a00ffc` |
| `eval-d3-mutant.log` · exit 1 | `3bd664d7eaaebb58a12fbb31f8e00f54131edc5654feb36a52d8fabcf0e67757` |
| `eval-d3-edge-append.cjs` | `8fc6b5d78b67fd165da83c6dd6a59ae7ba95ff7fdcea95dd105054f31d18954e` |
| `eval-d3-edge-clean.log` · exit 0 | `e3f70c229d73e5218ca2fdcff0deaac1c774d7f3d38d4926c83adf5f7490a41f` |
| `eval-d3-edge-mutant.log` · exit 1 | `751da85568d53f62cc9d864ff5ef12a1723d0949cce2f72dfda1572c15be2d34` |

```sh
export TYPESCRIPT_JS=/ścieżka/typescript/lib/typescript.js
export GIT_NO_LAZY_FETCH=1
node probe-d3.cjs /ścieżka/The-Game
node probe-d3.cjs /ścieżka/The-Game --mutant-erase-local-work
cat probe-d3.cjs eval-d3-edge-append.cjs > /tmp/eval-d3-edge-probe.cjs
node /tmp/eval-d3-edge-probe.cjs /ścieżka/The-Game
node /tmp/eval-d3-edge-probe.cjs /ścieżka/The-Game --mutant-erase-local-work
```

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PODSWIETLENIE-BUDOWY-20261223
GOAL: podświetlenie heksów pod budowę ulepszenia w GetRenderFrame wskazuje dokładnie te heksy, które wskazałby web dla tej samej mapy ze złożami i rzekami.

Etap: Operator, runda 1. Data: 2026-12-23. Pin web: 07d2fbd72.

## Wynik

Podświetlenie budowy czyta teraz złoża i rzeki ze stanu sesji. Na dwóch mapach z generatora, w 9 przypadkach na mapę i dla wszystkich 22 typów ulepszeń, heksy są równe wynikowi uruchomionego weba, razem z kolejnością. Jest jeden wyjątek: stadnina od epoki żelaza przy magazynie co najmniej 50 koni (uwaga 1). To brakująca reguła w porcie, nie brak danych, i nie została naprawiona.

„Ta sama mapa” oznacza mapę z terenem uproszczonym tak, jak trzyma go sesja (4 rodzaje). Na pełnym terenie weba wyniki nadal się różnią (uwaga 2).

## Tabela „NAJPIERW”: reguły zależne od rzek i złóż

Linie weba: `gra/src/map/improvement-build.ts`. Linie portu: `rust-port/engine/src/domain/improvement_build.rs`. Reguły w porcie były gotowe, brakowało im danych.

| Reguła | Web | Port | Dane PRZED | Dane PO |
|---|---|---|---|---|
| irygacja: własna `rzeka.obecna` | :957 (przez :1109) | :1128, :1273 | nie | tak |
| irygacja: heks w `riverPaths` | :958 | :1138 | nie | tak |
| irygacja: sąsiad w `riverPaths` albo z `rzeka.obecna` | :961-962 | :1143-1147 | nie | tak |
| glinianka: `zloze` = glina | :767-769, :1196 | :639, :1335 | nie | tak |
| glinianka: nakładka ZlozeGliny | :768 | :639 | nie | nie, stan jej nie ma |
| kopalnia żelaza: `zloze` = zelazo | :1201 | :1336 | nie | tak |
| kopalnia miedzi: `zloze` = miedz lub ruda | :1238 | :1369 | nie | tak |
| kopalnia miedzi: nakładka ZlozeRudy | :1238 | :1369 | nie | nie, stan jej nie ma |
| kopalnia złota: `zloze` = zloto | :1243 | :1376 | nie | tak |
| kopalnia cyny: `zloze` = cyna | :1248 | :1381 | nie | tak |
| warzelnia soli: `zloze` = sol | :1233 | :1365 | nie | tak |
| warzelnia soli: płytkie morze | :1233 | :1365 | nie | nie, stan zna tylko wodę |
| stadnina: `zloze` = konie (stare zapisy) | :1148, `hexHasHorseDeposit` w terrain-improvements.ts:399-402 | :650, :1295 | nie | tak |
| stadnina: nakładka ZlozeKonia | jw. | :650 | nie | nie, stan jej nie ma |
| owce: nakładka ZlozeOwiec | :523-525 | :470 | nie | nie, stan jej nie ma |
| farma, irygacja, tarasy: `hasBlockingDepositForFarm` | :753-757, zawsze `false` | :634, zawsze `false` | bez znaczenia | bez znaczenia |
| krawędzie rzeki (`rzeka.krawedzie`) | brak takiej reguły w pliku (0 trafień) | brak | nie dotyczy | nie dotyczy |
| epoka złoża (`zlozeMinEra`) | brak takiej reguły w pliku (0 trafień) | brak | nie dotyczy | nie dotyczy |

Surowe czy widoczne w epoce: web patrzy na **surowe** złoże (`hexZloze`, :985-987, :1069). Miedź z `zlozeMinEra` = 2 jest podświetlana już w epoce kamienia. Port robi teraz to samo, a mutacja M5 (filtr epoki) czerwieni test.

Funkcji `hexHasDepositReserve` (:773) i `depositAllowsPlayerImprovement` (:780) kwalifikator nie woła, więc nie wpływają na podświetlenie.

## ZMIANY/COMMIT

Commit kodu: 6d55062194db6ae4b1dabd39dcd2354f33d29a57. Raport jest w następnym commicie tej samej gałęzi `claude-wip/d3-podsw`.

- `rust-port/engine/src/domain/render_frame.rs`:
  - `improvement_build_state` bierze `zloze`, `rzeka.obecna` i ścieżki rzek z `map.features`.
  - Indeks cech heksa po pozycji jest teraz jedną funkcją, `hex_features_by_position`. Używa jej też `snapshot_map_of`, bez zmiany zachowania.
  - Wpis RENDER_FRAME_STATE_DEFAULTS o podświetleniu nie mówi już o braku złóż i rzek. Wycinka, granty tras i budowy cudów zostają nazwane jak były.
  - W RENDER_FRAME_GAPS poprawiłem tylko nieaktualne zdanie „mapa stanu nie ma złóż ani rzek” przy `workerFields`. Dispatch wskazał tę linię w KONTEKŚCIE, ale allowlista wymienia z nazwy tylko STATE_DEFAULTS.
- Nowy test `rust-port/engine/tests/r3d_podswietlenie_budowy.rs` oraz `r3d_podswietlenie_budowy_vectors/` (generator i `web.json`, 301 kB).

Moduł reguł budowy, `p4_364_render_frame.rs`, `gra/`, plony, ruch i komendy: bez zmian.

## Jak powstały wektory

Generator czyta web wyłącznie przez `git show` i uruchamia jego kod: `generujSwiat`, `refreshBuildApi`, `refreshBuildHighlight` i moduł reguł. Atrapami są renderer, stan UI i pakiety npm.

Web sam generuje mapę. Osobny test sprawdza, że sesja portu z tego samego seeda ma te same złoża (z epoką), heksy rzek i ścieżki. Wejście nie jest więc przepisane z portu. Jedyna rzecz spoza weba to uproszczenie terenu do 4 rodzajów, powtórzone za `playable_terrain_of`.

Drugie uruchomienie generatora dało plik identyczny co do bajtu.

Mapy: Standardowy 168x120 seed 42 (6 miast gracza, 1 AI) i Malenki seed 1234 (4 miasta gracza, 1 AI), z ustawionymi ulepszeniami na złożach i przy rzekach.

Zależność wyniku od danych (liczba heksów w wektorach weba, mapa Standardowy):

| Typ | pełna | bez złóż | bez rzek | złoża przestawione |
|---|---|---|---|---|
| kopalnia miedzi | 9 | 0 | 9 | 6 |
| kopalnia żelaza | 9 | 0 | 9 | 10 |
| kopalnia złota | 4 | 0 | 4 | 9 |
| kopalnia cyny | 6 | 0 | 6 | 4 |
| glinianka | 72 | 0 | 72 | 10 |
| warzelnia soli | 10 | 0 | 10 | 73 |
| irygacja | 86 | 86 | 0 | 86 |

Obie strony: na pinie samo dodanie złoża albo rzeki nigdy nie odbiera heksa, reguły tylko dodają. Heksy „odpadające” pochodzą więc z usunięcia danych albo z zamiany rodzaju złoża. Przy zamianie w tym samym typie kopalni jedne heksy dochodzą, a inne odpadają. Pilnuje tego test `wektory_zaleza_od_zloz_i_rzek_w_obie_strony`.

## TESTY

Nowy test PRZED zmianą: 2 testy parytetu czerwone (funkcja i most; pierwszy błąd: kopalnia miedzi, port 0 heksów, web 9). PO zmianie: zielone.

| Bramka | PRZED | PO |
|---|---|---|
| r3d_podswietlenie_budowy | 2 czerwone | 10 zielonych, 1 pominięty (pomiar czasu) |
| --lib | 241 | 241 |
| p4_364_render_frame | 48 | 48 |
| p4_364_dto_bridge | 5 | 5 |
| bridge_contract | 34 | 34 |
| p4_1q6_2_build_highlight | 5 | 5 |
| view_overlays_build | 9 | 9 |
| improvements | 13 | 13 |
| p6_m16_rules / tables / qualifier / divergence / gallery / doc | 15 / 5 / 4 / 1 / 2 / 1 | 15 / 5 / 4 / 1 / 2 / 1 |
| p6_23_improvements | 10 | 10 |
| p6_repin_autoimpr_terrain | 8 | 8 |
| p6_8a_pending_improvements | 7 | 7 |
| session_map_features | 11 | 11 |
| p4_371_reselect | 13 | 13 |
| p4_save_load_bridge | 36 | 36 |

Wszystkie liczby bez opisu to testy zielone, 0 czerwonych. Pełnego zestawu testów engine nie uruchamiałem.

Test przez most: stan przypadku → zapis → `LoadGame` → `GetRenderFrame` w trybie budowy, te same wektory co test funkcji.

Mutacje (każda czerwieni test funkcji i test mostu, plik przywrócony z kopii i porównany `cmp`):

| Mutacja | Pierwszy czerwony przypadek |
|---|---|
| M1 bez złoża | mapa pełna, kopalnia miedzi |
| M2 bez rzek | mapa pełna, irygacja |
| M3 bez `rzeka.obecna` | mapa pełna, irygacja |
| M4 bez ścieżek rzek | rzeki tylko w ścieżkach, irygacja |
| M5 filtr epoki złoża | mapa pełna, kopalnia miedzi |

Złoże przekazywane do listy dróg (`road_entries`) nie jest objęte mutacją: `improvement_keys_for_hex` go nie czyta, więc nie zmienia wyniku.

Clippy (`--lib` i nowy test, `-D warnings`): czysto; znany dług MSRV w bridge.rs się nie pokazał. Format obu plików Rust i `git diff --check`: czysto.

`git merge-tree` bez konfliktów z wip (15a78eaa2) i z `claude-d3-zloza-era-dto-fc` (44ef1afbc). Testów na scalonym drzewie nie uruchamiałem.

### Koszt GetRenderFrame, 168x120

Ten sam test, po 41 powtórzeń, profil testowy. Mierzy `build_render_frame`, bez serializacji mostu. Maszyna była współdzielona z innymi tematami.

| Tryb | PRZED mediana / min | PO mediana / min |
|---|---|---|
| bez trybu budowy | 30,5 / 27,7 ms | 26,4 / 25,5 ms |
| irygacja | 223,5 / 215,2 ms | 212,6 / 210,4 ms |
| kopalnia miedzi | 246,5 / 217,7 ms | 211,3 / 209,7 ms |

Wzrostu kosztu nie widać. Różnica na korzyść PO to najpewniej szum: tryb bez budowy, którego zmiana prawie nie dotyka, też wyszedł szybciej.

## Kryteria końca

1. Tabela reguł: PRAWDA.
2. Złoża i rzeki z `map.features`, bez drugiej kopii reguł i konwersji: PRAWDA.
3. Parytet z webem: PRAWDA dla 22 typów, poza stadniną w przypadku żelazo i 50 koni (uwaga 1).
4. Test przez most: PRAWDA.
5. Mutacje: PRAWDA.
6. Opisy: PRAWDA.
7. Koszt zmierzony: PRAWDA.
8. Bez zmian rozgrywki: PRAWDA.

## UWAGI (kandydaci, nienaprawiane)

1. **Stadnina poza złożem konia (kandydat D6).** Web wymaga zbudowanej własnej stadniny na sąsiednim heksie (`hasBuiltOwnStudNeighbor`, :922, :1148-1149). Port tego warunku nie ma w `is_livestock_unlocked_for_placement_hex`. Od epoki żelaza, przy magazynie co najmniej 50 koni, port podświetla więc za dużo heksów; web daje w wektorach 2 (Standardowy) i 6 (Malenki). Reguła leży we wspólnym module budowy, więc jej zmiana wykracza poza odczyt danych i może zmienić rozgrywkę. Test ma tu jawny wyjątek: wymaga nadmiaru po stronie portu i zaczerwieni się, gdy luka zniknie. Istniejący test `obrona_r2_ev10_stadnina_z_magazynu_koni` w p4_364_render_frame utrwala zachowanie niezgodne z pinem i trzeba go będzie poprawić razem z regułą.
2. **Uproszczony teren i złoża w nakładce (kandydat D4).** Stan nie ma gór, płytkiego morza ani nakładek złóż, a las zakrywa wzgórze. Na pełnym terenie web dałby na mapie Standardowy m.in.:

   | Typ | web, pełny teren | teren sesji |
   |---|---|---|
   | glinianka | 118 | 72 |
   | kopalnia miedzi | 30 | 9 |
   | kopalnia cyny | 10 | 6 |
   | warzelnia soli | 72 | 10 |
   | kamieniołom | 130 | 79 |
   | stadnina | 3 | 0 |
   | owce | 20 | 79 |
   | farma | 80 | 89 |

   Gracz zobaczy zatem wyraźnie więcej niż przed zmianą, ale nadal nie to samo co w webie.
3. **Czas ramki w trybie budowy.** Tryb budowy kosztuje ok. 185 ms na ramkę przy 168x120, tak samo przed zmianą i po niej. Kandydat na osobny temat wydajności.

BLOKADY: brak.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator. Do rozstrzygnięcia: czy wyjątek stadniny (uwaga 1) może zostać w tym temacie jako jawna luka.
DEPLOY/PUSH: NIE WYKONANO

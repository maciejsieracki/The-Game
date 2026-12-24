STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-WYDAJNOSC-TRYB-BUDOWY-20261223
GOAL: GetRenderFrame w trybie budowy przy 168x120 trwa blisko czasu ramki bez trybu budowy (cel ok. 25 ms w tym samym profilu kompilacji), a wynik jest identyczny.

# Operator, runda 1/5

## Wynik

Ramka w trybie budowy na mapie 168x120 trwa teraz 22-24 ms w release (było 191-196 ms) i 28-29 ms w profilu testowym (było 196-198 ms). Ramka bez trybu budowy trwa 20-21 ms w release i 25-26 ms w profilu testowym. Tryb budowy dokłada więc ok. 2-3,5 ms zamiast ok. 171-176 ms. Wszystkie 437 porównanych ramek jest identycznych co do bajtu z wersją bazową.

## ZMIANY/COMMIT

Commit kodu: `6f833b621b2adf1b9773b6340bda44e3bd220f66`. Ten raport jest w następnym commicie. Zmienione pliki są na allowliście:

- `rust-port/engine/src/domain/render_frame.rs` (tylko `improvement_build_state` i nowa funkcja `road_entries`)
- `rust-port/engine/src/domain/improvement_build.rs`
- `rust-port/engine/tests/r3d_podswietlenie_budowy.rs`

`single_pass.rs` nie wymagał zmiany, bo sygnatury `Qualifier` zostały takie same.

## Profil PRZED

Profil testowy, irygacja, mediana z 41 ramek, w ms. „Start” to pierwszy przypadek wektorów (7 miast). „Późna gra” to nowy stan w teście: 40 miast, ulepszenia na ok. 4/5 lądowych heksów w odległości do 5 od miast, 8 fortów i posterunków, 60 jednostek.

| Krok | Start PRZED | Start PO | Późna gra PRZED | Późna gra PO |
|---|---|---|---|---|
| zbieranie dróg (`collect_road_keys`) | 163,7 | 0,33 | 166,3 | 0,99 |
| pętla po kaflach (klucze tekstowe, szukanie wpisu ulepszenia) | 2,6 | 0,89 | 13,6 | 1,13 |
| `BuildMap::new` (klucze tekstowe heksów) | 2,8 | 0,80 | 3,1 | 0,82 |
| lista heksów z ulepszeniami (`placed`) | 0,01 | 0,01 | 1,8 | 0,43 |
| epoka i reszta | 0,85 | 0,01 | 0,88 | 0,01 |
| węzły terytorium | 0,002 | 0,001 | 0,004 | 0,003 |
| lista kandydatów | 0,53 | 0,25 | 3,4 | 2,1 |
| `Qualifier::new` | 0,28 | 0,12 | 0,31 | 0,15 |
| sama reguła dla kandydatów | 0,22 | 0,20 | 2,2 | 2,0 |
| suma kroków | 171,2 | 2,7 | 191,8 | 7,8 |

- Pozostałe wejścia (złoża, jednostki, rzeki) zajmują razem ok. 0,15 ms przed zmianą i po niej.
- W kroku „sama reguła” sprawdzenie terytorium to ok. 0,03 ms (start) i 0,9 ms (późna gra). Warstwy heksu to ok. 0,1 i 1,8 ms.
- W wierszu „epoka i reszta” PRZED zawiera też zwolnienie listy wpisów dróg. PO tej listy nie ma.
- Kopalnia miedzi i droga mają ten sam rozkład.
- Profil PRZED zmierzyłem tylko w profilu testowym. W release zmierzyłem profil PO: suma 1,95 ms (start) i 7,65 ms (późna gra).
- Profil pochodzi z kopii kodu z pomiarem czasu kroków. Tej kopii nie ma w commicie.

**Przyczyna.** `collect_road_keys` szuka powtórzonego klucza liniowo, więc koszt rośnie z kwadratem liczby wpisów. Tryb budowy podawał jej wszystkie 20 160 kafli. Hipoteza z dispatchu o konstrukcji `Qualifier` się nie potwierdziła: to 0,3 ms.

## Co zmienia każda zmiana

| Zmiana | Skracany krok |
|---|---|
| `collect_road_keys` dostaje tylko heksy z drogą (`road_entries`); o drodze decyduje istniejąca funkcja `hex_has_road` | zbieranie dróg |
| wpis ulepszenia heksu szukany przez mapę pozycji (pierwszy wpis nadal wygrywa) | pętla po kaflach |
| brak ulepszenia to `None` zamiast tekstu „brak” na każdym kaflu; reguły czytają oba tak samo | pętla po kaflach, zbieranie dróg |
| `BuildMap` indeksuje współrzędne zamiast tekstu; `hex("q,r")` działa jak dotąd, doszło `hex_at(q, r)` | `BuildMap::new`, kandydaci |
| powtórzenia listy ulepszeń wykrywa zbiór, nie przeszukanie listy | `placed` |
| zbiór heksów rzek w `Qualifier` trzyma współrzędne | `Qualifier::new` |
| kandydat powtórzony nie jest kopiowany | kandydaci |

Nie ma drugiej kopii reguł ani pamięci między ramkami. Wszystkie dane pomocnicze powstają i znikają w jednym zbudowaniu ramki.

## Czasy PRZED i PO

Ten sam plik testu w obu wersjach (w bazie bez jednej asercji na nowe `hex_at`), 41 ramek na przypadek, wersje uruchamiane na przemian, bez własnych procesów cargo. Na maszynie pracowały inne tematy (obciążenie 5-7 przy 4 rdzeniach). Podaję medianę / minimum z dwóch przebiegów, w ms.

| Przypadek | release PRZED | release PO | testowy PRZED | testowy PO |
|---|---|---|---|---|
| start, bez trybu | 20,10 / 19,83; 19,79 / 19,55 | 20,95 / 20,78; 20,07 / 19,95 | 25,87 / 25,26; 24,96 / 24,70 | 24,95 / 24,67; 25,83 / 25,60 |
| start, irygacja | 191,04 / 188,16; 193,97 / 188,83 | 23,25 / 22,90; 22,33 / 22,13 | 197,76 / 194,99; 196,44 / 195,02 | 28,10 / 27,70; 29,16 / 28,45 |
| start, kopalnia miedzi | 194,14 / 187,95; 192,01 / 187,23 | 23,12 / 22,85; 22,21 / 21,97 | 197,63 / 195,18; 197,43 / 195,86 | 28,22 / 27,74; 28,90 / 28,43 |
| start, droga (reguła sąsiedztwa) | 196,35 / 188,84; 192,65 / 188,86 | 23,53 / 23,17; 22,71 / 22,45 | 196,65 / 195,11; 197,49 / 195,61 | 28,34 / 27,89; 29,22 / 28,85 |
| późna gra, bez trybu | 53,45 / 52,46; 52,75 / 52,30 | 56,53 / 56,10; 52,35 / 51,97 | 58,53 / 57,93; 58,91 / 58,24 | 58,87 / 57,95; 59,71 / 59,03 |
| późna gra, irygacja | 244,75 / 239,91; 245,85 / 240,01 | 68,34 / 63,71; 59,77 / 59,27 | 249,03 / 247,51; 252,57 / 248,53 | 67,97 / 66,87; 68,87 / 68,14 |
| późna gra, kopalnia miedzi | 242,05 / 239,06; 247,38 / 240,54 | 65,30 / 64,07; 60,60 / 59,88 | 248,41 / 246,45; 269,63 / 247,10 | 68,16 / 67,05; 69,69 / 68,49 |
| późna gra, droga | 245,48 / 239,87; 243,66 / 239,70 | 67,31 / 64,23; 62,43 / 60,00 | 248,51 / 246,25; 255,68 / 248,96 | 68,32 / 67,50; 69,76 / 68,88 |

**Cel ok. 25 ms:** w release osiągnięty (22-24 ms). W profilu testowym jest 28-29 ms, czyli ok. 3 ms ponad ramkę bez trybu. Zostało zbudowanie mapy budowy dla 20 160 kafli (pętla i `BuildMap::new`, ok. 1,7 ms), a poza tym drobne kroki i zwolnienie pamięci.

W późnej grze sama ramka bez trybu trwa ponad 50 ms. To koszt poza trybem budowy, więc poza zakresem tego tematu.

## Identyczność wyniku

- Test `zrzut_ramek_do_porownania_wersji` (`#[ignore]`, katalog w zmiennej `TRYB_ZRZUT`) zapisuje cały RenderFrame jako JSON.
- Zakres: 18 przypadków z wektorów (9 na mapie 168x120 i 9 na 76x52) oraz późna gra, każdy dla 22 kluczy i bez trybu. Razem 437 plików.
- Zrzuty z kodu bazowego i z nowego porównałem przez `diff -rq`: brak różnic. Suma sha256 zestawienia jest w obu ta sama: `0312282511e476d817f0b6bb37299d1ae7cc10bff3e465146fb565a02050192f`.
- Późna gra zawiera powtórzone wpisy tego samego heksu i daje niepuste podświetlenia, np. droga 919 heksów, fort 1687, irygacja 321, kopalnia miedzi 30.
- Po zrzucie zmieniłem w pliku testu tylko zapis trzech warunków pod clippy (te same wartości). Kod silnika się nie zmienił.

## Straż wydajności

`tryb_budowy_nie_przydziela_pamieci_na_kazdy_kafel` liczy przydziały pamięci ponad ramkę bez trybu, dla każdego z 22 kluczy. Granicą jest liczba kafli (20 160), nie czas. Wynik po zmianie: od 3588 do 11 739.

| Mutacja | Wynik |
|---|---|
| kod bazowy | czerwony (93 305 dla farmy) |
| `collect_road_keys` znów dostaje całą mapę | czerwony (28 394) |
| klucz tekstowy budowany na każdym kaflu | czerwony (28 383) |
| `BuildMap::hex` przyjmuje klucz niekanoniczny, np. „01,2” | czerwony test `klucz_tekstowy_mapy_budowy_tylko_kanoniczny` |

Ograniczenie: test nie wykryje kwadratowej pętli, która nie przydziela pamięci. Dawny koszt wykrywa, bo wymagał wpisu na każdy kafel.

## TESTY

- Bramki silnika, 40 celów (`--lib` i 39 plików testów): PRZED 613 zielonych, PO 615 zielonych, 0 czerwonych. Różnica to dwa nowe testy w `r3d_podswietlenie_budowy` (19 → 21); pozostałe cele mają te same liczby.
- Z dispatchu: `r3d_podswietlenie_budowy` 21, `p4_364_render_frame` 57, `p4_364_dto_bridge` 5, `bridge_contract` 44, `r3d_sejw_stan_3d` 22, `--lib` 243.
- Budowa ulepszeń: `p6_m16_*` (6 plików), `improvements`, `p6_23_improvements`, `p6_8a_pending_improvements`, `p6_m15_roads`, `p6_stan_ulepszenia*` (3), `p6_power_improvements`, `p6_8g_*` (4), `p6_8h2_active_access`, `view_overlays_trade_workers`.
- Auto-ulepszenia: `p6_8i_pick`, `p6_k5_auto_vectors`, `p6_k5loop_auto_*` (2), `p6_repin_autoimpr_terrain`, `p6_repin_ai_drogi_qualifier`, `p6_repin4_vectors`, `p6_adv_*` (6), `p6_order_lane`.
- Pierwszy przebieg PO miał jeden czerwony test: `p6_m16_tables` zakazuje literałów liczbowych w `improvement_build.rs`, a mój odczyt klucza miał zakres cyfr. Przepisałem go bez literałów. Wyniki, czasy i zrzuty wyżej są z wersji po poprawce; profil kroków PO jest sprzed niej.
- `cargo clippy --all-targets -- -D warnings`: czyste PRZED i PO. Znany dług `incompatible_msrv` w `bridge.rs` nie pojawił się w żadnej z wersji.
- `cargo fmt --check` i `git diff --check`: czyste.
- `git merge-tree` bez konfliktów z wip `f033250f0` i z `origin/rust-port-wip/claude-d3-zloza-era-dto-fc` `44ef1afbc` (`render_frame.rs` łączy się automatycznie). Połączonego drzewa nie kompilowałem.
- `web.json` i istniejące asercje bez zmian, w tym wyjątek stadniny `known_rule_gap`. Pomiar rozszerzyłem o drogę i późną grę.

## Auto-ulepszenia

Wynik bez zmian (testy wyżej). `Qualifier::new`, tworzony tam przy każdym zapytaniu, skrócił się z 0,28 do 0,12 ms (profil testowy, start). Całego przebiegu auto-ulepszeń nie mierzyłem.

## Do zgłoszenia (poza allowlistą, nie zmieniałem)

1. `rust-port/engine/src/domain/roads.rs`, `collect_road_keys`: nadal szuka powtórzeń liniowo. Dla 20 160 wpisów to ok. 164 ms. Jedynym wywołaniem poza testami jest tryb budowy, już z ograniczonym wejściem.
2. `render_frame.rs`, `snapshot_map_of`: to samo liniowe szukanie wpisu ulepszenia dla każdego kafla, poza drogą trybu budowy. W trybie budowy ten wzorzec kosztował w późnej grze ok. 11 ms. Udziału w ramce bez trybu nie mierzyłem.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO

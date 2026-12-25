STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-WYDAJNOSC-GEN-20261224
GOAL: Wiadomo, która faza i która pętla odpowiada za skok czasu generacji przy 60-80% lądu, czy web robi tę samą pracę, i port nie robi więcej pracy niż web ani nie jest od niego wolniejszy w tej fazie.

Raport uzupełniony w rundzie 1 przez Obronę po ustaleniach Evaluatora (zmiany opisuje `12-obrona-r1.md`).

# Wynik

- Skok czasu to **parytet, nie błąd portu**. Dotyczy to wszystkich 10 map zmierzonych do końca po obu stronach: te same mapy, te same liczby prób i odwiedzonych heksów.
- W fazie skoku port zużywa 14-21 razy mniej CPU niż web na trzech wolnych mapach.
- Przyczyna: faza `riversFill`, wymuszanie rzek przez duże suche płaty lądu. Na wolnych seedach część płatów odrzuca wszystkie próby, a pętla ponawia je w kolejnych rundach.
- O czasie decydują dwa czynniki: liczba prób (źródeł) przy nieudanych wymuszeniach i liczba heksów A* na próbę. Sam udział lądu nie rozstrzyga.
- Mapa z LIMIT_CZASU (`m-60-2`): ta sama faza i pętla, w porcie 512-750 s CPU. Web nie skończył w 30 min, więc zgodność całej mapy to NIE_ZMIERZONO. Do miejsca, w którym web przerwano, liczniki obu stron są równe, a port zużył 6,7 raza mniej CPU.
- Kodu gry nie zmieniono (kryterium 5, gałąź PARYTET), więc strażnik z kryterium 7 nie jest wymagany.

# Kryterium 1: identyczne wejście i mapa

- Web: kod pinu 07d2fbd72 (`git archive`), jedna mapa na proces. Port: kopia silnika z bazy, `--release`, jedna mapa na proces.
- `genOpts` zapisane przez web są w porcie odtwarzane drogą kreatora (`session_web_gen_options`) i porównywane przez `assert_eq!`. Równe na 10/10 map.
- Mapa: skrót FNV-1a 64 z dziewięciu części, w tym liczby wywołań `rand()`. Port = web na 10/10.
- Instrumentacja nie zmienia mapy: przebiegi web (bez zmian / fazy / liczniki) i port (bez zmian / fazy / liczniki / prototyp) mają jeden skrót na mapę. Wyjątek w pokryciu: `m-80-18`, patrz uwaga 1.

Nazwy: `m` = Malenki 76x52, `s` = Standardowy 168x120, potem procent lądu i seed. Wszystkie mapy `m` to kontynenty.

# Kryteria 2 i 4: czasy i rozstrzygnięcie

Sekundy. CPU = czas user procesu. „Fill” = CPU fazy `riversFill`, „Main” = CPU fazy `riversMain`. Web z przebiegu z zegarem faz; port CPU i zegar z przebiegu bez instrumentacji, fazy portu z osobnego przebiegu.

| Mapa | Rodzaj | web CPU | web zegar | port CPU | port zegar | web Main | port Main | web Fill | port Fill | Wynik |
|---|---|---|---|---|---|---|---|---|---|---|
| m-20-1 | kontrolna | 12,8 | 12,9 | 0,8 | 1,4 | 3,2 | 0,07 | 8,1 | 0,35 | PARYTET |
| m-40-1 | kontrolna | 31,5 | 30,8 | 1,5 | 2,6 | 10,6 | 0,16 | 19,4 | 0,98 | PARYTET |
| m-60-17 | szybka | 84,1 | 104,1 | 2,2 | 3,8 | 45,6 | 0,38 | 36,3 | 1,06 | PARYTET |
| m-70-20 | szybka | 112,8 | 117,4 | 3,0 | 4,7 | 78,7 | 0,92 | 32,2 | 2,52 | PARYTET |
| m-80-8 | szybka | 92,9 | 97,7 | 3,8 | 4,5 | 56,8 | 0,45 | 34,6 | 2,60 | PARYTET |
| m-80-17 | wolna | 244,0 | 275,2 | 10,1 | 14,6 | 45,5 | 0,48 | 196,0 | 9,30 | PARYTET |
| m-80-3 | wolna | 635,0 | 776,8 | 41,0 | 41,2 | 13,6 | 0,49 | 618,9 | 42,66 | PARYTET |
| m-80-18 | wolna | 1311,3 | 1368,2 | 93,1 | 103,0 | 4,5 | 0,84 | 1304,9 | 62,63 | PARYTET |
| s-30-1 kontynenty (domyślny ląd) | 168x120 | 348,7 | 388,6 | 48,6 | 59,5 | 128,7 | 1,85 | 210,0 | 37,28 | PARYTET |
| s-60-1 pangea (domyślny ląd) | 168x120 | 48,6 | 65,6 | 18,2 | 18,3 | 28,9 | 5,51 | 5,4 | 3,16 | PARYTET |

W plikach surowych mapy 168x120 nazywają się `s-kont-1` i `s-pang-1`. Pozostałe fazy są w `pomiar/surowe/tabela.txt`; na mapach Malenki w żadnej z nich nie ma skoku.

Szum: maszyna współdzielona, obciążenie do 12 na 4 rdzeniach. Czas CPU portu tej samej mapy wahał się do ok. 1,5 raza (m-80-18: 63,8, 93,1 i 93,6 s). Rozstrzygnięcie opiera się na licznikach.

## Mapa z LIMIT_CZASU: m-60-2

W CSV jest 27 takich map wśród kontynentów Malenki 60-80% (i 7 na rozmiarze Mały). Zmierzyłem jedną: kontynenty, 60% lądu, seed 2.

| Przebieg | CPU s | zegar s | skrót mapy | plik w `pomiar/surowe/` |
|---|---|---|---|---|
| port bez instrumentacji | 749,8 | 1380,3 | 323235a11085e2a3 | `port-plain-m-60-2.txt` |
| port z licznikami | 624,0 (`riversFill` 623,1) | 786,5 | ten sam | `port-count-m-60-2.txt` |
| port z zapisem co 5 mln heksów | 512,3 (`riversFill` 512,1) | 518,4 | ten sam | `port-milestones-m-60-2.txt` |
| port z prototypem | 183,8 (`riversFill` 182,8) | 190,3 | ten sam | `port-proto-m-60-2.txt` |
| web z licznikami | NIE_ZMIERZONO | przerwany po 1800 | brak | `web-count-m-60-2.txt` |

Liczniki portu: 1 866 wymuszeń, z tego 1 833 nieudane; 42 914 źródeł; A* do celu 172 372 019 heksów; A* do morza 10 456 632 heksy.

Zgodność mapy z webem: NIE_ZMIERZONO, bo web nie skończył. Tę samą pracę potwierdza tylko część wspólna. Web i port wypisywały stan liczników co 5 mln heksów A* do celu. Wszystkie 8 zapisów webu (do 40 mln, czyli 23% pracy portu) ma w porcie te same wartości: heksy A* do morza, źródła i nieudane wymuszenia.

| Przy 40 mln heksów A* do celu | web | port |
|---|---|---|
| A* do morza: heksy | 1 450 253 | 1 450 253 |
| źródła próbowane | 3 467 | 3 467 |
| wymuszenia nieudane | 119 | 119 |
| CPU s | 903,0 | 134,5 |

Pliki: `web-count-m-60-2.txt` i `port-milestones-m-60-2.txt`. Rozstrzygnięcie dla tej mapy: PARYTET w zmierzonej części, reszta NIE_ZMIERZONO.

## Liczniki pracy w fazie dominującej

Na każdej mapie wartość w porcie i w webie jest **taka sama** dla każdej kolumny.

| Mapa | duże płaty | wymuszenia | wymuszenia nieudane | źródła próbowane | A* do celu: heksy | A* do morza: heksy |
|---|---|---|---|---|---|---|
| m-20-1 | 10 | 5 | 0 | 32 | 41 378 | 10 245 |
| m-40-1 | 20 | 18 | 0 | 33 | 105 770 | 18 585 |
| m-60-17 | 26 | 19 | 0 | 55 | 40 922 | 15 092 |
| m-70-20 | 38 | 34 | 0 | 79 | 80 528 | 35 212 |
| m-80-8 | 41 | 32 | 0 | 73 | 100 927 | 51 567 |
| m-80-17 | 55 | 115 | 88 | 1 260 | 1 124 076 | 287 165 |
| m-80-3 | 133 | 147 | 111 | 4 521 | 3 723 000 | 2 131 027 |
| m-80-18 | 265 | 299 | 264 | 10 420 | 9 722 981 | 4 469 666 |
| s-kont-1 | 82 | 84 | 5 | 557 | 599 967 | 334 906 |
| s-pang-1 | 0 | 0 | 0 | 0 | 0 | 282 264 |

Porównano do 50 liczników na mapę. Różnią się najwyżej trzy, zawsze na korzyść portu:

- `estimateLandCentroidFromSeed` i heksy odwiedzone przy centroidzie: port pamięta wynik. Na m-80-18 web odwiedza 247 539 456 heksów, port 3 456.
- `collectRiverPathHexKeys`: port woła rzadziej (m-80-18: 28 039 wobec 28 398).

Na `s-pang-1` nie różni się żaden licznik.

# Kryterium 3: przyczyna

**Faza:** `riversFill`, wywołanie `topUpRiverGridCoverage` (web `generator.ts:530`; port `generate.rs`, `pass_rivers`).

**Pętla (web `gen-helpers.ts` / port `rivers_e2.rs`):**

1. `enforceMaxDryLowlandPatches` 10895 / 809: do 28 rund, gdy profil masy jest „normal” (web 10284, port `rivers_e1/proximity.rs:37`).
2. `fillDryLowlandPatches` 10834 / 712: dla każdego suchego płatu większego niż 25 heksów (web 10671).
3. `tryForceRiverThroughDryPatch` 10787 / 627 i 639: do 40 źródeł z płatu na małej mapie, 12 na dużej (web 10806, port 669).
4. Każde źródło: do 16 tras A* do sieci rzek (web 9325, port `rivers_d/grid.rs:237`; `aStarRiverToTarget` 8324 / `rivers_c/trib_trace.rs:88`) i kilka prób trasy do morza.

**Dlaczego próby zawodzą:** trasa średniej rzeki musi zaczynać się na heksie rzeki głównej (`finalizeMediumPath`, web 8153, port `rivers_c/medium.rs:346`), a źródło leży w suchym płacie. Ten warunek odrzucił 6 197 z 6 286 tras na m-80-18 i 3 959 z 4 170 na m-80-3. Udaje się dopiero inna droga (rzeka główna albo dopływ). Gdy i ona odpada, wykonywane są wszystkie próby, a płat wraca w następnej rundzie.

**Od czego zależy koszt:** liczba prób (źródeł) razy heksy A* na próbę. Liczbę prób tworzą nieudane wymuszenia razy źródła w płacie. Heksy na próbę to liczba tras A* na źródło razy obszar przeszukany przez jedną trasę.

| | m-80-18 | m-60-2 | iloraz |
|---|---|---|---|
| wymuszenia nieudane | 264 | 1 833 | 6,9 |
| źródła próbowane | 10 420 | 42 914 | 4,1 |
| trasy A* do celu na źródło | 16,5 | 19,6 | 1,2 |
| heksy na jedną trasę A* | 56,5 | 204,6 | 3,6 |
| heksy A* na źródło | 933 | 4 017 | 4,3 |
| A* do celu: heksy razem | 9 722 981 | 172 372 019 | 17,7 |

Źródeł jest więc 4,1 raza więcej, a heksów A* 17,7 raza więcej, bo każda próba kosztuje 4,3 raza więcej. Trasa nieznaleziona przeszukuje wszystko, co osiągalne w limicie długości; cel znajduje 14% tras na m-80-18 i 7% na m-60-2.

Dowód dla liczby prób: trzy mapy z 80% lądu i tą samą masą 3 456 heksów (m-80-8, m-80-17, m-80-18) mają 0, 88 i 264 nieudanych wymuszeń oraz 73, 1 260 i 10 420 prób źródeł. Większy ląd tylko zwiększa szansę na taki płat.

Hipoteza z dispatchu: „pętla powtórzeń” potwierdzona; „koszt rosnący z wielkością masy” nie tłumaczy różnic między seedami.

**Dodatkowa praca portu, której liczniki nie pokazują.** W `a_star_river_to_target` (`rivers_c/trib_trace.rs:88`) zbiór otwarty to `Vec<String>`. `open.contains` i `open.remove` przeglądają lub przesuwają go liniowo. Web (`gen-helpers.ts:8324`) używa `Set`, gdzie te operacje mają stały koszt. Rozmiar tej pracy zmierzyłem osobną kopią portu (`port-scan-*.txt`), w elementach zbioru:

| Mapa | wybór minimum (web i port) | `contains` (tylko port) | przesunięcia w `remove` (tylko port) |
|---|---|---|---|
| m-80-17 | 7 463 495 | 6 536 066 | 5 255 037 |
| m-80-18 | 90 647 457 | 82 821 745 | 69 769 823 |
| m-60-2 | 3 098 692 567 | 2 963 185 452 | 2 637 842 990 |

Rozstrzygnięcie pozostaje PARYTET z trzech powodów:

- Algorytm jest ten sam: równe są trasy, rozwinięte heksy i wynik.
- Web też przegląda cały zbiór przy każdym wyborze minimum, więc rząd kosztu jest ten sam. Na zmierzonych mapach `contains` dokłada nie więcej elementów niż ten wybór, a tylko wybór minimum szuka dla każdego z nich wartości `f` w mapie.
- Port nie jest przez to wolniejszy: na m-60-2 te same 40 mln heksów to 134,5 s CPU wobec 903,0 s w webie, a na trzech wolnych mapach `riversFill` jest 14-21 razy tańszy.

Ten narzut usuwa kandydat na przyspieszenie (kryterium 5, zmiana 1).

**Drugi składnik na 168x120:** liczenie centroidu lądu. Na masach powyżej limitu 6 000 heksów pamięć wyniku w porcie nie działa. Na `s-kont-1` port odwiedza 15,0 mln heksów, web 42,0 mln. To nadal mniej pracy niż w webie.

# Kryterium 5: kandydat na przyspieszenie (prototyp poza repo)

Dwie zmiany, obie bez wpływu na `rand()`:

1. `aStarRiverToTarget`: współrzędne zamiast kluczy tekstowych i kopiec z numerem wstawienia zamiast przeglądania całego zbioru otwartego (ten sam wybór przy remisie).
2. `build_ocean_reachable_river_hex_keys` (`rivers_d.rs:181`): użycie poprzedniego wyniku, dopóki rzeki się nie zmieniły. Na m-80-17 to 1 716 wywołań i 2,5 z 9,0 s zegara (`pomiar/surowe/port-time-m-80-17.txt`).

Mapy z prototypem są bit w bit takie same na 10/10, a na m-60-2 skrót zgadza się z portem bez prototypu. CPU w sekundach, przebiegi robione parami jeden po drugim (m-60-2: jeden po drugim, bez pary i przy różnym obciążeniu maszyny):

| Mapa | bez prototypu | z prototypem |
|---|---|---|
| m-80-17 | 14,0 / 17,4 | 11,4 / 10,5 |
| m-80-3 | 40,5 / 47,8 | 46,8 / 32,2 |
| m-80-18 | 93,6 | 47,4 |
| s-kont-1 | 42,3 | 38,4 |
| m-60-2 (LIMIT_CZASU) | 749,8 / 624,0 / 512,3 | 183,8 |

Oczekiwany zysk: na m-60-2 ponad połowa (moje przebiegi 512,3-749,8 i 183,8 s, Evaluatora 609,8 i 288,6 s), ok. 45-50% na m-80-18 (druga para: 63,8 i 35,5 s), ok. 20-40% na m-80-17, ok. 10-15% na `s-kont-1`. Na m-80-3 wynik niepewny: jedna para wyszła gorzej, druga lepiej. Na szybkich mapach zysku nie widać.

Ryzyko: kolejność remisów w A* oraz unieważnianie zapamiętanego wyniku po zmianie rzek; oba do pokrycia testem na wolnej mapie. Ograniczenie liczby ponowień dałoby więcej, ale zmienia mapę względem webu, więc go nie proponuję.

# Kryterium 6: regresje względem znacznika 1

Port, 168x120, wejścia z wektorów złotych map, dwa przebiegi na znacznik, CPU w sekundach:

| Mapa | znacznik 1 | znacznik 2 (bieżący) |
|---|---|---|
| kontynenty 86420 | 46,9 / 61,2 | 51,1 / 53,1 |
| wyspy 17 | 100,3 / 114,6 | 116,5 / 116,9 |
| wyspy 765432 | 98,5 / 94,4 | 94,5 / 89,7 |
| ziemia 4711 | 15,7 / 13,5 | 15,8 / 18,1 |
| pangea 314159 | 15,7 / 11,3 | 11,9 / 11,8 |

Regresji nie ma. Na kontynentach 86420, wyspach 17 i ziemi 4711 porównano liczniki pracy obu znaczników: wszystkie identyczne. Różnice czasu na wyspach 17 i ziemi 4711 nie mają więc pokrycia w liczonej pracy i mieszczą się w szumie maszyny.

ZMIANY/COMMIT: commit na gałęzi claude-wip/d4-wydajnosc-gen, tylko `dyspozycje/autobot/runs/R-CLAUDE-D4-WYDAJNOSC-GEN-20261224/**` (ten raport i katalog `pomiar/`: skrypty, wejścia, surowe wyniki). Bez zmian w `rust-port/` i `gra/`.

TESTY: RUSTUP_TOOLCHAIN=1.100.1, profil dev, na niezmienionym kodzie bazy. Dziennik: `pomiar/surowe/gates.txt`.

- suite_guard: 7/7
- p6_d4_golden_maps (trzy rozmiary): 16/16
- p6_d4_genopts_session: 11/11
- p6_d4_biome_stats: 17/17
- p6_d4_relief_seeds: 24/24
- cargo fmt --check: czysto
- cargo clippy --locked --all-targets -- -D warnings: czysto
- git diff --check i KOD-EN: wynik podany w streszczeniu zadania, bo wykonywane na gotowym commicie

BLOKADY: brak

UWAGI:

1. NIE_ZMIERZONO: przebieg web bez instrumentacji dla m-80-18 przekroczył 30 min zegara. Czas tej mapy pochodzi z przebiegu z zegarem faz (1368 s). Jej skrót zgadza się w przebiegach web z fazami i z licznikami oraz w porcie bez instrumentacji.
2. Faza `forest` jest w porcie wolniejsza niż w webie na części map: `s-pang-1` 0,28-0,31 s wobec 0,22 s, m-70-20 0,044-0,048 s wobec 0,026 s, m-80-8 0,028-0,041 s wobec 0,022 s. To najwyżej ok. 0,1 s na mapę i nie jest to faza skoku, więc nie zmieniałem kodu. Przyczyny nie badałem.
3. Z map LIMIT_CZASU zmierzona jest jedna, m-60-2, i to po stronie webu tylko w 23%. Że pozostałe 26 map Malenki ma tę samą przyczynę, jest wnioskiem z m-60-2 i trzech wolnych map, nie pomiarem.
4. Podczas pomiarów krótkie przebiegi portu szły czasem obok dwóch długich procesów, więc limit „2 ciężkie procesy” był chwilami przekroczony.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO

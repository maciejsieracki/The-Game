# 10-operator-r1 — R-CLAUDE-D5-CI-TESTY-WOLNE-20261223

Uwaga (Obrona r1): raport poprawiony po zarzutach Evaluatora (`11-evaluator-r1.md`), zgodnie z `12-obrona-r1.md`. Zmienione sekcje: STATUS, ZMIANY/COMMIT, TESTY (PRZED, PO, K2, K4), BLOKADY, RUNDY, NASTĘPNY KROK. Kod testów nie zmienił się w tej rundzie.

Uwaga (odpowiedzi na zarzuty Evaluatora rundy 2, Obrona r2): zmienione sekcje: K1 (tabela 19 testów k5 i odstępstwa zapisane wprost), TESTY (Statystyki: n = 7, P1–P7), K2 (punkt (b): liczba 0.012 s wycofana), K2 p6_8i_pick (nowy punkt 7: wniosek pośredni dla 2 rdzeni), BLOKADY bez zmian merytorycznych. Wpis „47.48 s” poprawiony na 47.46 s.

Uwaga (korekta rundy 2/5, dopisek „RUNDA 2/5” i ustalenia Final Control r1 pkt 1–3): zmienione sekcje: GOAL, TESTY (tabele p6_8i_pick przeniesione do K2), K2 (przepisana wg K2''), K3 (doprecyzowanie co wypisuje DUMP), BLOKADY, ZMIANY/COMMIT (dopisek o źródłach). Sekcje K1, K4, K5 bez zmian merytorycznych. Liczby z tej rundy pochodzą z logów w scratchpad (ścieżki przy każdym wierszu); tam, gdzie pliku logu nie ma, jest to napisane wprost.

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-TESTY-WOLNE-20261223
GOAL: Oba testy (p6_8i_pick, p6_k5loop_wiring_a_pin) wykonują się krócej, z tym samym pokryciem, bez #[ignore]. Wg K2'' (dopisek „RUNDA 2/5”, zastępuje K2'): p6_8i_pick krócej niż PRZED w każdej zmierzonej parze w tych samych warunkach (wszystkie przebiegi z obciążeniem i zmiennymi w K2, bez twierdzenia o stałym 2×); p6_k5loop_wiring_a_pin bez zmiany kodu, z opisem przyczyny (wniosek pośredni, oznaczony w K2).

ZMIANY/COMMIT:
- Kod testu: `3189505d5` (`rust-port/engine/tests/p6_8i_pick.rs`: pętla scenariuszy `pick_auto_improvements_matches_pinned_web_vectors` na wątkach, `check_scenario`, asercje bez zmian).
- Dopisek K2 orkiestratora: `dc0badfc4` (decyzja K2'; bez zmiany kodu); dopisek „RUNDA 2/5” (K2''): w `33ba254f4`.
- Poprawka tego raportu (Obrona r1): commit SHA jest w polu `commit` wyniku StructuredOutput Obrony oraz w `git log` brancha `claude-wip/d5-ci-testy-wolne`. Nie da się go wpisać do pliku przed własnym commitem.
- Korekta rundy 2: commit tej korekty zawiera wyłącznie ten plik; SHA w polu `commit` wyniku StructuredOutput rundy 2 (ten sam powód).
- Allowlista: `rust-port/engine/tests/p6_8i_pick.rs` (zmieniony w 3189505d5), `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-TESTY-WOLNE-20261223/10-operator-r1.md`, `12-obrona-r1.md`.
- Brak zmian w `src/**`, `Cargo.toml`, `p6_k5loop_wiring_a_pin.rs` i wektorach. Po mutacjach M1–M4 (cofane kopią pliku): `git diff --numstat -- rust-port/engine/src` pusty, plik testu identyczny z `dc0badfc4` (`cmp` OK).

TESTY:

Baza PRZED: `d2d838efc` (dispatch). Plik `p6_8i_pick.rs` z `d2d838efc` jest identyczny z kopią `d5/orig_pick.rs` użytą w pomiarach PRZED (`cmp` OK, runda 2). Pomiary na 4 rdzeniach wspólnych z innymi tematami; obciążenie (load) różne między przebiegami, od 2 do 11.

p6_8i_pick: wszystkie przebiegi PRZED i PO z plikami źródłowymi, obciążeniem i zmiennymi środowiskowymi są w sekcji K2 (korekta rundy 2). Tabele z rundy 1 pomijały przebiegi FC i pomiar `pre_base`, więc mediany i stosunki z rundy 1 (83.66 s; 2.31×) są nieaktualne i zastąpione wartościami z K2.

Wąskie gardło (pomiar, nie domysł): instrumentacja czasu w pętli `check` dała: wywołania silnika `run_scenario` = 89.95 s z 90.24 s całości, 5128 scenariuszy; czas harnessu testu pomijalny. Uwaga: plik logu tej instrumentacji nie zachował się w scratchpad; wynik podany z raportu Operatora r1.

- p6_k5loop_wiring_a_pin (19 testów), PRZED: wall 71.07 s / CPU 166.14 s (Operator, `d5/pre.txt`, run 1); wall 88.44 s / CPU 178.28 s (Operator, `d5/pre.txt`, run 2); wall 67.28 s (libtest, `eval-r1-out-k5-base-1.txt`) / CPU 155.0 s (raport Ewaluatora); wall 71.51 s (libtest, `eval-r1-out-k5-base-2.txt`) / CPU 142.2 s (raport Ewaluatora). Pliku logu `time` dla CPU z Ewaluatora nie ma w scratchpadzie.
- Najdłuższy pojedynczy test k5, `predkosc_bitwy_wektory_pinu_bajt_w_bajt`: 47.03 s wall / 46.79 s CPU (Operator, `d5/pre.txt` linia 86, load wyższy); 37.86 s (Ewaluator, uruchomiony sam, load ok. 3.8; w raporcie Ewaluatora, bez pliku logu w scratchpad).
- CI (odczyt, `gh run view 51204577778 --log`, commit f668ff23, który ma już `[profile.dev] opt-level=1`): Linux/Public: p6_8i_pick 66.57 s, p6_k5loop_wiring_a_pin 62.96 s; Windows: p6_8i_pick 81.72 s, p6_k5loop_wiring_a_pin 63.10 s.

PO — p6_k5loop_wiring_a_pin (kod nietknięty, 19 passed): wall 90.55 s / CPU 164.29 s (Operator, `d5/k5_po.time`, load ok. 5); wall 59.21 s (libtest, `eval-r1-out-k5-commit-1.txt`) / CPU 143.3 s (raport Ewaluatora); wall 68.40 s (libtest, `eval-r1-out-k5-commit-2.txt`) / CPU 140.4 s (raport Ewaluatora).

K1 (PRZED): spełnione dla p6_8i_pick i dla całych binarek: co najmniej 2 przebiegi na każdy target, wall i CPU. Wąskie gardło p6_8i_pick zmierzone instrumentacją (patrz wyżej).

Odstępstwa dla p6_k5loop_wiring_a_pin (zapisane wprost, NIE jako spełnione):
- Wąskie gardło k5 NIE jest zmierzone (profil ani pomiar odcinków). Wskazanie czasu silnika jest WNIOSKIEM POŚREDNIM z treści testu i sumy CPU (sekcja K2, punkty (a)–(c)). Odstępstwo wynika z K2'' (dopisek „RUNDA 2/5”), który dopuszcza wniosek pośredni dla k5.
- Czasy per test: JEDEN przebieg na test (tryb ONE: `--exact`, `--test-threads=1`, skrypt `d5/measure.sh`; plik k5 w tych przebiegach identyczny z bazą d2d838efc, `git diff` pusty). Wymóg „min. 2 przebiegi” dla czasów per test NIE jest spełniony. Dla całych binarek 2 przebiegi są (PRZED k5 FULL: 71.071 s i 88.442 s wall, zob. `d5/pre.txt`; przebiegi libtest 67.28 s i 71.51 s, zob. `eval-r1-out-k5-base-1.txt`, `eval-r1-out-k5-base-2.txt`).
- Obciążenie (load) dla przebiegów ONE k5 nie zostało zapisane.

Czasy per test k5 PRZED (19 testów; `d5/pre.txt`, linie 34–90; kod bazy, jeden przebieg na test):

| Nr | Test (`p6_k5loop_wiring_a_pin`) | Wall s | CPU user s | pre.txt: linia ONE / WALL |
|---|---|---|---|---|
| K01 | `kandydaci_z_pliku_na_zadanie` | 0.002 | 0.002 | 34 / 35 |
| K02 | `kontrakt_czasu_akcji_z_rendererem_klatka_16ms` | 4.897 | 4.870 | 37 / 38 |
| K03 | `kwantyzacja_odcinkow_klatka_pinu` | 0.003 | 0.000 | 40 / 41 |
| K04 | `kwantyzacja_odcinkow_zlozonych_klatka_pinu` | 0.006 | 0.000 | 43 / 44 |
| K05 | `pokrycie_scenariuszy` | 0.027 | 0.016 | 46 / 47 |
| K06 | `kontrakt_land_at_wiezy_i_kamienia_rowny_chwili_trafienia` | 6.759 | 6.709 | 49 / 50 |
| K07 | `kontrakt_czasu_ciosu_po_krokach_advance_step` | 9.005 | 8.966 | 52 / 53 |
| K08 | `predkosc_sesji_jak_set_speed_idx_pinu` | 0.089 | 0.055 | 55 / 56 |
| K09 | `slad_diagnostyczny_na_zadanie` | 0.003 | 0.002 | 58 / 59 |
| K10 | `kolejnosc_trafienia_wiezy_w_klatce_wektory_pinu_bajt_w_bajt` | 12.610 | 12.496 | 61 / 62 |
| K11 | `zagrozenia_strzelcow_przeliczaja_zasieg_terenu` | 1.003 | 0.939 | 64 / 65 |
| K12 | `wektory_pinu_pelnej_bitwy_bajt_w_bajt` | 6.759 | 6.671 | 67 / 68 |
| K13 | `zejscie_z_korony_od_razu_przelicza_zasieg` | 6.797 | 6.725 | 70 / 71 |
| K14 | `rozkaz_ruchu_doktryny_bitwy_wektory_pinu_bajt_w_bajt` | 9.476 | 9.429 | 73 / 74 |
| K15 | `zmiana_predkosci_w_trakcie_klasy_raf_wektory_pinu_bajt_w_bajt` | 2.215 | 2.203 | 76 / 77 |
| K16 | `zmiana_predkosci_w_trakcie_bitwy_wektory_pinu_bajt_w_bajt` | 7.636 | 7.631 | 79 / 80 |
| K17 | `zmiana_predkosci_w_trakcie_klasy_raf_mutanty_sterownika_daja_fail` | 16.087 | 15.999 | 82 / 83 |
| K18 | `predkosc_bitwy_wektory_pinu_bajt_w_bajt` | 47.026 | 46.785 | 85 / 86 |
| K19 | `zmiana_predkosci_w_trakcie_mutanty_sterownika_daja_fail` | 35.046 | 34.891 | 88 / 89 |

Suma 19 testów: wall 165.446 s, CPU user 164.389 s (zgodna z FULL run1 CPU 166.137 s). Najdłuższy test: `predkosc_bitwy_wektory_pinu_bajt_w_bajt` (K18, 47.026 s wall). Drugi co do długości: `zmiana_predkosci_w_trakcie_mutanty_sterownika_daja_fail` (K19, 35.046 s wall / 34.891 s CPU; `d5/pre.txt` linie 88–89). Trzeci: `zmiana_predkosci_w_trakcie_klasy_raf_mutanty_sterownika_daja_fail` (K17, 16.087 s wall).

K2 (PO) — korekta rundy 2. Kryterium K2'' (zastępuje K2' z dc0badfc4 i K2' z rundy 1): p6_8i_pick krócej niż PRZED w każdej zmierzonej parze w tych samych warunkach, przy tym samym pokryciu; raport podaje wszystkie przebiegi z obciążeniem i zmiennymi, bez twierdzenia o stałym 2×. p6_k5loop_wiring_a_pin bez zmiany kodu, z opisem przyczyny (wniosek pośredni oznaczony jako taki).

Legenda:
- wall: czas `time` (linia WALL w logu), a gdy brak `time` (Ewaluator): „finished in” z libtest. Różnica między nimi (start procesu) jest pomijalna przy 24–122 s.
- CPU: user z `time`. „(raport Ew.)” = wartość z raportu Ewaluatora, bez pliku logu w scratchpad. „nie zmierzono” = brak wartości.
- load: 1-minutowe obciążenie z `fc-measure-r1.log`. „nie zapisano” = w scratchpad nie ma wartości obciążenia dla tego przebiegu.
- Zakres: „5” = cała binarka (5 testów); „1” = tylko pick (filtr nazwy, 4 filtered out). Różnica w pracy to poniżej 0.5 s CPU (pozostałe testy binarki w `d5/pre.txt`).

Tabela PRZED (kod d2d838efc; test sekwencyjny, 1 wątek):

| Nr | Przebieg | Zakres | Wall s | CPU user s | Load | Źródło (scratchpad) |
|---|---|---|---|---|---|---|
| P1 | Operator, FULL run1 | 5 | 83.68 | 83.59 | nie zapisano | `d5/pre.txt` |
| P2 | Operator, FULL run2 | 5 | 89.41 | 89.16 | nie zapisano | `d5/pre.txt` |
| P3 | Operator, `d5/k4.sh`, `P6_8I_DUMP=` (wszystkie scenariusze, 5128 linii DUMP) | 5 | 93.10 | 92.87 | nie zapisano | `d5/pre_base.time`, `d5/pre_base.out` |
| P4 | Ewaluator, base-1 | 5 | 83.64 | 82.8 (raport Ew.) | nie zapisano | `eval-r1-out-p8-base-1.txt` |
| P5 | Ewaluator, base-2 | 5 | 83.44 | 82.5 (raport Ew.) | nie zapisano | `eval-r1-out-p8-base-2.txt` |
| P6 | Ewaluator, base-3, `taskset -c 0-3` | 5 | 85.28 | nie zmierzono | nie zapisano | `eval-r1-out2-p8-base-3.txt` |
| P7 | Ewaluator, dump-base (`P6_8I_DUMP=`, 5128 linii DUMP) | 5 | 80.88 | nie zmierzono | nie zapisano | `eval-r1-dump-base.txt` |
| P8 | FC, PRZED1 | 1 | 106.37 | 88.48 | 8.90 | `fc-measure-r1.log`, `fc-out-PRZED1.txt` |
| P9 | FC, PRZED2 | 1 | 97.82 | 88.23 | 7.37 | `fc-measure-r1.log`, `fc-out-PRZED2.txt` |
| P10 | FC, PRZED3 | 1 | 122.49 | 102.41 | 9.24 | `fc-measure-r1.log`, `fc-out-PRZED3.txt` |
| P11 | Operator, ONE (tylko pick, `--exact`) | 1 | 93.95 | 93.09 | nie zapisano | `d5/pre.txt` (blok ONE) |

Tabela PO (kod 3189505d5 = dc0badfc4; wątki testu = rdzenie):

| Nr | Przebieg | Zakres | Wall s | CPU user s | Load | Źródło (scratchpad) |
|---|---|---|---|---|---|---|
| O1 | Operator r1, „O-1” | 5 | 38.40 | 96.85 | nie zapisano | BRAK PLIKU LOGU w scratchpad; wartość z raportu r1 |
| O2 | Operator r1, „O-2” | 5 | 37.53 | 90.64 | nie zapisano | BRAK PLIKU LOGU w scratchpad; wartość z raportu r1 |
| O3 | Operator, `d5/k4.sh` po_base, `P6_8I_DUMP=` (5128 linii DUMP) | 5 | 31.39 | 86.29 | nie zapisano | `d5/po_base.time`, `d5/po_base.out` |
| E1 | Ewaluator, commit-1 | 5 | 48.84 | 99.1 (raport Ew.) | nie zapisano | `eval-r1-out-p8-commit-1.txt` |
| E2 | Ewaluator, commit-2 | 5 | 30.37 | 83.4 (raport Ew.) | nie zapisano | `eval-r1-out-p8-commit-2.txt` |
| E3 | Ewaluator, commit-3, `taskset -c 0-3` | 5 | 42.57 | 90.30 (raport Ew.) | nie zapisano | `eval-r1-out2-p8-commit-3.txt` |
| E4 | Ewaluator, commit-4, `taskset -c 0-3` | 5 | 34.90 | 87.13 (raport Ew.) | nie zapisano | `eval-r1-out2-p8-commit-4.txt` |
| E5 | Ewaluator, dump-commit (`P6_8I_DUMP=`, 5128 linii DUMP) | 5 | 24.01 | nie zmierzono | nie zapisano | `eval-r1-dump-commit.txt` |
| F1 | FC, PO1 | 1 | 57.59 | 83.84 | 10.49 | `fc-measure-r1.log`, `fc-out-PO1.txt` |
| F2 | FC, PO2 | 1 | 53.87 | 84.83 | 9.87 | `fc-measure-r1.log`, `fc-out-PO2.txt` |
| F3 | FC, PO3 | 1 | 56.41 | 84.82 | 9.28 | `fc-measure-r1.log`, `fc-out-PO3.txt` |

Dwa rdzenie (`taskset -c 0,1`). PRZED na 2 rdzeniach nie mierzono.

| Nr | Przebieg | Zakres | Wall s | CPU user s | Load | Źródło (scratchpad) |
|---|---|---|---|---|---|---|
| D1 | Ewaluator, commit-2cores | 5 | 58.68 | nie zapisano | nie zapisano | `eval-r1-out2-p8-commit-2cores.txt` |
| D2 | Operator r1 | 5 | 58.69 | 93.09 | 5.8 (raport r1) | BRAK PLIKU LOGU w scratchpad; z raportu r1 |
| D3 | FC, PO2CORE | 1 | 87.02 | 99.18 | 11.09 | `fc-measure-r1.log`, `fc-out-PO2CORE.txt` |

Wykluczone z porównania (zmieniony kod silnika, nie ten sam kod): przebiegi z mutacją `src/**` z `d5/k4.sh` (M1: PRZED 106.03 s / CPU 105.22, PO 33.93 s / CPU 93.67; M2: PRZED 87.02 s / CPU 86.42, PO 45.20 s / CPU 103.46; pliki `d5/pre_M1.time`, `d5/po_M1.time`, `d5/pre_M2.time`, `d5/po_M2.time`) oraz przebiegi M3/M4 z `obrona-r1-*.txt`. Ich pary też są krótsze w PO, ale nie wchodzą do porównania.

Statystyki (z przebiegów całej binarki z plikiem logu):
- PRZED, n = 7 (P1–P7): P1, P2 z `d5/pre.txt`; P3 z `d5/pre_base.time`; P4–P6 z `eval-r1-out-p8-base-1.txt`, `eval-r1-out-p8-base-2.txt`, `eval-r1-out2-p8-base-3.txt` (libtest „finished in”); P7 z `eval-r1-dump-base.txt`. Mediana 83.68 s, zakres 80.88–93.10 s.
- PO, n = 6 (O3, E1–E5): mediana 33.15 s, zakres 24.01–48.84 s.
- Informacyjnie, z O1 i O2 (tylko raport r1, bez logu), PO n = 8: mediana 36.22 s.
- Pojedynczy test (P8–P10, FC; load 7.4–9.2): PRZED 97.82–122.49 s.

Pary w tych samych warunkach (przebiegi sąsiednie w tym samym skrypcie lub sesji; PRZED i PO w jednej parze):

| Para | PRZED s | PO s | PRZED/PO | Load (PRZED / PO) | Źródło |
|---|---|---|---|---|---|
| Op. k4 (`po_base`, potem `pre_base`) | 93.10 | 31.39 | 2.97 | nie zapisano | `d5/k4.sh`, `d5/pre_base.time`, `d5/po_base.time` |
| FC 1 (PO1, potem PRZED1) | 106.37 | 57.59 | 1.85 | 8.90 / 10.49 | `fc-measure-r1.log` |
| FC 2 (PO2, potem PRZED2) | 97.82 | 53.87 | 1.82 | 7.37 / 9.87 | `fc-measure-r1.log` |
| FC 3 (PO3, potem PRZED3) | 122.49 | 56.41 | 2.17 | 9.24 / 9.28 | `fc-measure-r1.log` |
| Ew. 1 (base-1, potem commit-1) | 83.64 | 48.84 | 1.71 | nie zapisano (raport Ew.: 3–6) | `eval-r1-time.sh`, pliki out |
| Ew. 2 (base-2, potem commit-2) | 83.44 | 30.37 | 2.75 | nie zapisano (raport Ew.: 3–6) | `eval-r1-time.sh`, pliki out |
| Ew. 3 (base-3, potem commit-3; `taskset -c 0-3`) | 85.28 | 42.57 | 2.00 | nie zapisano (raport Ew.: 3–6) | `eval-r1-time2.sh`, pliki out |

Wnioski K2'':
1. Krócej w każdej zmierzonej parze: spełnione. PO krótszy we wszystkich 7 parach (stosunek PRZED/PO od 1.71 do 2.97).
2. Bez twierdzenia o stałym 2×: 4 z 7 par ma stosunek ≥ 2× (2.97, 2.17, 2.75, 2.00); 3 pary poniżej 2× (1.71, 1.82, 1.85). Raport nie przyjmuje stałego 2×.
3. Zależność stopnia przyspieszenia od obciążenia: NIE POTWIERDZONA zapisanymi danymi. Obciążenie zapisano tylko dla trzech par FC (load 7.4–10.5; stosunki 1.82–2.17). Najniższy stosunek (1.71, Ew. 1) i najwyższy (2.97, k4) pochodzą z przebiegów bez zapisanego obciążenia; raport Ewaluatora podaje dla tego okresu load 3–6. Dane nie pozwalają przypisać różnic stosunku obciążeniu. Hipoteza „przyspieszenie maleje przy wyższym obciążeniu” pozostaje otwarta i wymaga pomiaru z zapisanym obciążeniem.
4. CPU: user PRZED 82.5–102.4 s, PO 83.4–99.1 s. Praca się nie zmniejsza, zysk pochodzi z równoległości, nie z mniejszej pracy.
5. Sprostowanie rundy 1: stwierdzenie „PRZED jest jednowątkowy: CPU ≈ wall we wszystkich przebiegach z podanym CPU” jest prawdziwe tylko dla przebiegów bez obciążenia (P1, P2, P3, P11: CPU/wall 0.99–1.00). Przy load 7–9 (P8–P10) user wynosi 88–102 s przy wall 98–122 s, więc procesowi brakowało CPU. Szacunek 1.43× dla 2 rdzeni z rundy 1 usuwam; PRZED na 2 rdzeniach nie mierzono.
6. Dwa rdzenie (PO): 58.68 s (D1, Ew., load nie zapisano), 58.69 s (D2, Op., bez logu, load 5.8), 87.02 s (D3, FC, load 11.09). Brak pary PRZED, więc na 2 rdzeniach nie ma stwierdzenia „krócej”. Próg 60 s z K2' nie jest częścią K2'' i nie jest tu twierdzeniem.
7. WNIOSEK POŚREDNI (oznaczony; NIE pomiar; zarzut Evaluatora r2 pkt 6). PRZED na 2 rdzeniach nie zmierzono. Szacunek opiera się na: (i) wersja PRZED pick jest sekwencyjna: `git show d2d838efc:rust-port/engine/tests/p6_8i_pick.rs | grep -ci thread` daje 0; (ii) bez obciążenia CPU ≈ wall (P1: CPU 83.588 / wall 83.683 s; P2: CPU 89.160 / wall 89.407 s; zob. `d5/pre.txt`), więc wall PRZED nie zależy od liczby rdzeni, o ile inne tematy nie obciążają maszyny. Stąd PRZED na 2 rdzeniach ≈ 83–89 s (szacunek). PO na 2 rdzeniach: 58.68 s (`eval-r1-out2-p8-commit-2cores.txt`), 58.69 s (D2), 87.02 s przy load 11.09 (D3). Szacowany stosunek PRZED/PO na 2 rdzeniach ≈ 1.4–1.5× (wniosek pośredni, nie pomiar). User CPU PO na 2 rdzeniach (D3: 99.18 s) mieści się w zakresie CPU PRZED (82.5–102.4 s), więc zysk nie pochodzi z mniejszej pracy. Pozostałe cztery testy binarki p6_8i_pick (`helper_*`, `wyrab_*`, `vectors_pin_*`) trwają łącznie 0.331 s wall (`d5/pre.txt`, linie 3–24), więc równoległy libtest nie zmienia tego szacunku w sposób istotny.

Które przebiegi użyły zmiennych `P6_8I_*` (sprawdzone w kodzie i w logach):
- Zmienne w kodzie: `P6_8I_DUMP` (`tests/p6_8i_pick.rs` l. 291–299) wypisuje na stderr `DUMP <nazwa> got=<liczba> want=<liczba>` dla scenariuszy o nazwie zaczynającej się od wartości zmiennej; nie zmienia asercji ani zbioru. Wypisuje długości list pików, nie ich treść. `P6_8I_ONLY` (l. 340), `P6_8I_SHARD` (l. 349) i `P6_8I_NAMES` (l. 354) zawężają zbiór scenariuszy; `P6_8I_LIST` (l. 416) wypisuje tylko linie BAD.
- `P6_8I_DUMP=` (pusta wartość, wszystkie scenariusze): P3 (`d5/pre_base.out`), O3 (`d5/po_base.out`), przebiegi M1/M2 (`d5/*_M*.out`, wykluczone), P7 (`eval-r1-dump-base.txt`), E5 (`eval-r1-dump-commit.txt`). Każdy z tych logów ma 5128 linii DUMP, czyli pełny zbiór. Te przebiegi są w porównaniu.
- `P6_8I_ONLY`, `P6_8I_SHARD`, `P6_8I_NAMES`: nie ustawiono ich w żadnym skrypcie pomiarowym (`d5/measure.sh`, `d5/k4.sh`, `d5/env.sh`, `eval-r1-time.sh`, `eval-r1-time2.sh`) i nie ma ich śladu w logach. Przebiegi bez DUMP nie mają w logu liczby scenariuszy. Kompletność wnioskuję pośrednio: user CPU wynosi 82–103 s we wszystkich przebiegach z podanym CPU (P1–P5, P8–P10, O3, E1–E4 z raportu, F1–F3, D3). Połowa zbioru (np. `P6_8I_SHARD=0/2`) dałaby około 41–51 s CPU.
- Skryptu pomiarów FC nie ma w scratchpad, więc dla F1–F3, P8–P10 i D3 ustawienia zmiennych nie są potwierdzone w logu; kompletność wynika z tego samego argumentu CPU.
- Żaden przebieg nie został wykryty jako niepełny, więc żaden nie został wyłączony z porównania.

K2 dla p6_k5loop_wiring_a_pin (bez zmiany kodu; WNIOSEK POŚREDNI, nie pomiar czasu silnika):
- Przebiegi (wall / CPU, z tabeli wyżej): PRZED 71.07 / 166.14 s, 88.44 / 178.28 s, 67.28 / 155.0 s, 71.51 / 142.2 s; PO 90.55 / 164.29 s, 59.21 / 143.3 s, 68.40 / 140.4 s. Rozrzut między przebiegami (59–91 s) jest większy niż różnica PRZED/PO, więc nie ma wiarygodnej pary.
- Dolna granica wall: max(najdłuższy pojedynczy test; suma CPU / liczba rdzeni). Najdłuższy test to 37.86–47.03 s zależnie od obciążenia; suma CPU / 4 dla CPU 140–178 s to 35–45 s. Dolna granica wynosi więc około 38–47 s.
- Przyczyna wskazana pośrednio: (a) treść testu `predkosc_bitwy_wektory_pinu_bajt_w_bajt` (`rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs`, funkcja od l. 1317 do l. 1422) wywołuje `SiegeBattleSession::prepare_scene` (l. 1347), `frame_raf` (l. 1355–1367), `s.finish()` (l. 1381, 1390) oraz pętlę `while s.phase() != SessionPhase::Finished { check(&s.step(FRAME_MS).unwrap().actions); }` (l. 1385–1387). To kod silnika z `src/**`. (b) Nie zmierzono osobno żadnego odcinka wewnątrz testu: ani `vectors()` (parsowanie JSON i asercje pinu), ani domknięcia `check`, `pin_session_data()` i parsowania `SPEED_VECTORS`. Wcześniejsza liczba 0.012 s dla `vectors()` jest WYCOFANA: nie ma jej w żadnym zapisanym logu (w `d5/pre.txt` nie ma wiersza `vectors()`; wartość 0.012 występuje tam tylko jako CPU_SYS innych testów). Zarzut Evaluatora r2 pkt 2. (c) Suma CPU 140–178 s przy wall 59–91 s oznacza, że testy biegną równolegle, a większość CPU to praca w tym zakresie.
- Wniosek: czas k5 jest w większości czasem silnika. To wniosek z (a) i (c), nie pomiar per test. Skrócenie wymagałoby zmiany `src/**` albo podziału testu, czyli poza allowlistą tematu (pozycja D6-22). Pomiaru per test nie powtarzano zgodnie z dispatchem.

K3 (pokrycie):
- p6_8i_pick: liczba testów 5 → 5; `assert` 30 → 30; `#[ignore]` 0. Programowo: lista nazw scenariuszy z liczbą pików got/want (linie `DUMP`, posortowane) jest identyczna PRZED (`d5/dump_pre.txt`) i PO (`d5/dump_po.txt`): 5128 scenariuszy, 3570 z niepustymi oczekiwanymi pikami; `cmp` bez różnic. Zastrzeżenie: DUMP porównuje długości list, nie treść pików. Treść sprawdzają asercje testu, a te nie zmieniły się (kod testu między PRZED a PO różni się tylko opakowaniem w wątki, zob. K2 w rundzie 2 i weryfikację Final Control r1).
- p6_k5loop_wiring_a_pin: plik nietknięty (19 testów, bez zmian).

K4 (nietautologiczność). Mutacje cofane kopią pliku; po każdej `git diff --numstat -- rust-port/engine/src` pusty.

- M1: `rust-port/engine/src/domain/auto_improvements.rs:113` `JEDEN_NA_ILU_OBYWATELI` 10.0 → 11.0. Czerwony PRZED i PO wyłącznie `helper_constants_match_web` (`tests/p6_8i_pick.rs:454`, left 10.0, right 11.0). Zmieniony test `pick_auto_improvements_matches_pinned_web_vectors` pozostaje zielony (`eval-r1-mutrun-M1-commit.txt`).
- M2: `rust-port/engine/src/domain/auto_improvements.rs:119` `AUTO_ULEPSZENIA_PRACA_RESERVE` 30.0 → 31.0. Czerwony PRZED i PO wyłącznie `helper_constants_match_web`. Zmieniony test zielony (`eval-r1-mutrun-M2-commit.txt`).
- M3 (logika): `rust-port/engine/src/domain/auto_improvements/fort_claim.rs:228` `if gain < FORT_CLAIM_MIN_NEW_HEXES` → `<=`. Zmieniony test `pick_auto_improvements_matches_pinned_web_vectors` CZERWONY:
  - PRZED (test z `d2d838efc`): panic `tests/p6_8i_pick.rs:384:5`, 3 niezgodne scenariusze: `fort-146`, `r4b-fort-gain-one`, `r4b-fort-gain-one-staged`; rc 101, 78.53 s. Log Obrony: `obrona-r1-M3-PRZED.txt`.
  - PO (test z `dc0badfc4`): panic `tests/p6_8i_pick.rs:425:5`, te same 3 scenariusze; rc 101, 47.46 s. Log: `obrona-r1-M3-PO.txt` („finished in 47.46s”).
- M4 (stała używana w ścieżce pick): `rust-port/engine/src/domain/auto_improvements.rs:155` `FORT_CLAIM_MIN_NEW_HEXES: f64 = 1.0` → `2.0`. Zmieniony test CZERWONY:
  - PRZED: panic `:384:5`, te same 3 niezgodne scenariusze; 79.32 s. `helper_constants_match_web` też czerwony (`:439`). Log: `obrona-r1-M4-PRZED.txt`.
  - PO: panic `:425:5`, te same 3 scenariusze; 31.34 s. `helper_constants_match_web` też czerwony (`:480`). Log: `obrona-r1-M4-PO.txt`.

Wynik K4: zmieniony test wykrywa dwie mutacje logiki/stałych w ścieżce pick (M3, M4), zarówno PRZED, jak i PO. Target wykrywa M1–M4. Logi Ewaluatora dla M3: `eval-r1-mut2run-M3-base.txt` i `eval-r1-mut2run-M3-commit.txt`.

K5 (bramki zmienionego targetu):
- `rustfmt --check --edition 2021 tests/p6_8i_pick.rs`: OK (runda 1).
- `cargo clippy --locked --test p6_8i_pick -- -D warnings`: rc 0 (runda 1).
- Testy zielone lokalnie: p6_8i_pick 5 passed (PO); p6_k5loop_wiring_a_pin 19 passed (PO).
- `git diff --check`: OK.
- W rundzie 2 nie zmieniono kodu i nie uruchamiano bramek ponownie (dispatch: bez długich pomiarów).
- Brak uruchomienia pełnego „All engine targets” (zgodnie z dispatchem). Test `edge_tax_for_work_amount_bitexact` nie dotyczy tematu.

BLOKADY:
- Brak blokady technicznej.
- K2 p6_8i_pick (K2''): spełnione w 7 z 7 zmierzonych par. Stały 2× nie jest twierdzony (4 z 7 par ≥ 2×). Wpływ obciążenia na stopień przyspieszenia nie jest potwierdzony danymi. Na 2 rdzeniach brak pary PRZED. Przebiegi O1, O2 i D2 nie mają pliku logu w scratchpad (wartości z raportu r1). Mieszczą się w zakresie przebiegów z logiem (O1, O2: 37.5–38.4 s przy medianie PO z logiem 33.15 s), więc nie zmieniają wniosków; są podane z zastrzeżeniem.
- K2 p6_k5loop_wiring_a_pin: bez zmiany kodu; przyczyna wskazana pośrednio (wniosek, nie pomiar per test). Skrócenie wymaga zmiany `src/**` albo podziału testu, poza allowlistą (D6-22).
- Pliki cytowane w rundzie 1 (`eval-r1-time.log`, `eval-r1-time2.log`) nie istnieją w scratchpad. Wall w tabelach pochodzi z plików `eval-r1-out*` (libtest), a CPU Ewaluatora z jego raportu.
- Rozbieżność attribution: dispatch żądał `Co-Authored-By: Claude <noreply@anthropic.com>`. Obowiązująca instrukcja sesji nakazuje `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Zastosowano wersję sesji (ten sam wybór w Obronie r1 i w korekcie rundy 2).
- `11-evaluator-r1.md` jest śledzony w git (commit `33ba254f4`), a nie nieśledzony jak napisano w rundzie 1.

RUNDY: 1/5 w tym pliku (werdykt Ewaluatora r1: PASS-WITH-NOTES; poprawki w Obronie r1, patrz `12-obrona-r1.md`; korekta treści w rundzie 2/5 według K2'', patrz sekcja K2 tego pliku oraz raport rundy 2).

NASTĘPNY KROK: Evaluator i Final Control rundy 2 (zgodność liczb z tabelami i logami, zakres K2'' i wniosek pośredni dla k5). Integracja dopiero po Final Control.

DEPLOY/PUSH: NIE WYKONANO

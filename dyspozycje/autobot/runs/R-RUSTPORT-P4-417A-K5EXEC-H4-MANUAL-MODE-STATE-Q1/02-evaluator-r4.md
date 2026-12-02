# #417A r4 — niezależna ocena

**STATUS** — lista zarzutów pusta po kontroli §16a. Werdykt integracji pozostaje Final Control.

**DOMAIN** — GAME

**TEMAT** — `R-RUSTPORT-P4-417A-K5EXEC-H4-MANUAL-MODE-STATE-Q1`, r4/5. Zakres merytoryczny r3 z dodatku `5ac464f7ec290434a8613e93dfc8f0c253bc06b5`.

**GOAL** — zgodność kroku rozkazów ręcznego oblężenia i wykonania kolejki w ProdBody z pinem WEB przy zachowaniu zachowania AUTO. Mierzona decyzja bezpiecznego podejścia obejmuje argument i wybrany cel. Produkcyjne wywołanie z UI przez sesję i SiegeLoop, wykonanie marszu bezpieczną ścieżką i blokada generała należą do #422.

**ZMIANY I SHA** — tylko raport. Sprawdziłem działające drzewo lokalne `a2d295846fa6afd1d1eeda397b73ff617803a736`, kod `3a8451ff11b595f439ecc0741e1f6ab9a9724ee8`, drzewo `rust-port/engine` `10be131e015213a8ad131983015aec0613f91ff1`. Zdalny odczyt `codex/rust-417a-r3-queue` wskazał `61023f04c839236bfc0b352def4c7bfdd323d7ba` z raportem etapu Operatora i `rust-port/parity-v2` na `ab7071b61`.

## Dowody niezależne

Z katalogu `the-game/rust-port/engine` uruchomiłem obie czyste binarki po sprawdzeniu identyfikatora drzewa i sum SHA-256. Użyłem wyłącznie kopii pod `417a-r4-logs/clean-bin`. Wynik `EXIT 0`. Poniżej dosłowny odczyt istotnych wyników.

```text
running 5 tests
test tryb_reczny_marsz_wiezy_zgodny_z_pinem ... ok
test tryb_reczny_wejscie_na_mur_po_wiezy_zgodne_z_pinem ... ok
test tryb_reczny_efekty_oblezenia_r3_zgodne_z_pinem ... ok
test tryb_reczny_ciala_marsz_atomowy_zgodny_z_pinem ... ok
test tryb_reczny_ciala_zgodny_z_pinem_na_wektorach_kroku ... ok
test result: ok. 5 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 127.45s
```

```text
running 42 tests
test auto_zeruje_rozkaz_gracza ... ok
test obronca_jako_gracz_ma_wlasne_rozkazy ... ok
test prod_body_queue::kolejka_prod_body_odtwarza_slad_pinu ... ok
test result: ok. 42 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.02s
```

| Artefakt | SHA-256 |
|---|---|
| `p4_417a_manual_body_vectors-3a8451ff-clean` | `8ff517ff24e20b1c5d63b49e70941ae3a38db5ded6b9ac74c48c53e9ae9c1733` |
| `p4_417a_manual_mode_state-3a8451ff-clean` | `8f3780e8498000f315c3eb7541d5bb4a156c74bc63e9894ceae4c59c6ad32845` |
| `evaluator-body.log` | `f2e8eecebb691760482648e30e2faca125abbaa59e81eb569b8baa3cf01802ab` |
| `evaluator-queue.log` | `b5fc39bf0105b9521ed1a84293117471f33be6c1491fd948fb1058ad83bf7092` |
| `3a8451ff-clean-gate.log` | `c9928c87cdd6321fb132a0e1ae8d86f9c4240b2bd1c706081e1c74fbf8a056da` |

Odtworzyłem z pinu `07d2fbd72f758705f8e1d59cc4968027ffbafe75` wszystkie pięć fixtur w katalogach tymczasowych. `cmp` zwrócił 0 dla każdej. W starym formacie kolejki argumentem generatora jest historyczny zapis `07d2fbd72`, który rozwiązuje się do tego samego pełnego SHA. Generator oblężenia wykonał kod źródłowy bez override hasha `3eeeb760bc0efdbb8108ac3dcf36efe5a202a8f1bec5583ede354abc0d4da34d`. Generator kolejki w trybie `--prod-body` sprawdził hash tekstu `_executeUnitsImmediate` `db40eb37544c98982858347cb3f60165ce79dc1ce66151938f77e37dc76c76cf`. Porównanie JSON do `d013ce10` po usunięciu wyłącznie nowego `onWallWalkway` pokazało równość wszystkich danych i oczekiwań. Jest 405 wartości pola w 27 scenach. Generator resetuje flagę, zapisuje ją przed `_activateUnit`, a Rust odtwarza wejście przed `ProdBody::start`.

Pełny log sprawdziłem od markera `clippy exit=0`, bez policzenia 47 uprzednich testów celowanych. Odczyt `563 / 4436 / 0 / 1` oznacza zestawy / zaliczone / błędy / wcześniej ignorowane. Z logu `targeted exit=0`, `fmt exit=0`, `clippy exit=0` oraz `full cargo test exit=0`. Odczytałem skrypt pięciu mutacji oraz ich osobne logi. Każda kompilacja zakończyła się uruchomieniem testu i dowiedzioną porażką asercji. Wykryte odchylenia to cel `(36,24)` zamiast `(33,24)`, brak marszu piechoty, rozbieżne HP bramy, `schedule:41` zamiast `schedule:40` i `acted` przed `done`. Sumy pięciu logów zgodne z raportem etapu Operatora. Kompilację, pełny przebieg, Clippy i mutacje zweryfikowałem przez odczyt wykonanych bramek. Wolumen przy ocenie miał 4 203 642 880 B wolnych przy progu 8 GB. Własne sprawdzenie objęło uruchomienie czystych binarek, regenerację, `node --check` obu generatorów i `git diff --check`, bez ponownej kompilacji.

## §16a — osie kontroli

| Punkt | Dowód |
|---|---|
| 1. Allowlista | Porównałem `ab7071b61..3a8451ff` i `d013ce10..3a8451ff`. Pakiet obejmuje dwa pliki produkcyjnego ciała, testy, generatory, nowe fixtury i raporty runu. Uprzednie fixtury mają niezmienione bloby. Korekta r4 zmienia tylko dwa testy, generator migawki i fixturę oblężenia. |
| 2. Granice §9 | Odczyt COMMIT/diff oraz odtworzenie pinu przez `git show`, bez zapisów w `gra/`. Zakres bez mostu, rendererów, frontendów i plików wydania. |
| 3. Bramki | 47 testów celowanych uruchomionych niezależnie, pięć fixtur `cmp=0`, syntaktyka JS i diff EXIT 0. Surowe wyniki i rozdzielenie bramek wykonanych od odczytanych powyżej. |
| 4. EDGE / PARITY / SAVE | 12 prób wspinania i marsz wieży, 27 scen w obu trybach. Taran uderza, idzie, robi wyłom, pomija otwartą bramę. Piechota idzie pod wieżę i jest odcinana przez zajęte pola. Warianty bezpiecznego podejścia mają cel, blokadę i cel cofnięty przez ostrzał. `ManualQueue` wybiera stronę gracza z ciała, a zestaw celowany potwierdza odrębnymi testami AUTO i obrońcę jako gracza. Bramka ręcznego ataku na mur jest stroną `atk` również w pinie `:18436`. Nowe pole należy do efemerycznego `ManualRecord`, bez serializacji lub zmian zapisu. |
| 5. Sekrety | Odczytałem dodane fragmenty kodu, raporty i strukturę fixtur. Przeszukanie dodanego tekstu pod wzorce kluczy nie ujawniło wartości poświadczeń. |
| 6. Usunięcia i regresje | `git diff` nie usuwa plików ani nie wyłącza testów `#[ignore]`. Zmiany w istniejących gałęziach generatorów zachowują dotychczasowe fixtury przez porównanie bajtowe. Odtworzone macierze ciała obejmują 1470 przypadków i 1170 marszu atomowego. |
| 7. Kolizje | Stan `parity-v2` i gałęzi kandydata odczytany zdalnie. Zakres jest w jedynym aktywnym temacie 3D. #422 czeka na zamknięcie #417A i ma rozłączny zakres wykonania. |
| 8. Grafika | Zakres silnika. Nietautologiczność potwierdzona pięcioma asercjami mutantów. `ManualRecord` obserwuje cel rzeczywiście policzony przez `siege_safe_approach_goal` z predykatami ciała `siege_tactics_loop.rs:8576–8612`, a wektor celu jest zbierany po wykonaniu pinu przez przechwycenie predykatu `_siegeWalkTo` w generatorze `:2125–2158`. |
| 9. GOAL / AC | Progi 39/40 ms po obu odroczeniach, brak `acted` w punkcie oczekiwania, `done`, ponowny filtr i `refresh` są porównywane w `p4_417a_manual_mode_state.rs:1196–1260`; `verify_siege_r3` w `p4_417a_manual_body_vectors.rs:669–757` porównuje wynik decyzji, parametr i cel, czas, HP i stan bramy. Główna macierz porównuje pozycje i zajętość rosteru. Zakres i kryteria zgodne z dodatkami r3/r4. |
| 10. Węzły | Ocenianym węzłem jest #417A. Żaden wynik tego węzła nie deleguje jeszcze implementacji #422 przed Final Control. |

## Zarzuty według §3c

Lista pusta.

**PRZEKAZANIE** — Final Control może ocenić dokładne drzewo bez etapu Obrony. Zakres #422 pozostaje mapą następnego kroku: `_performSiegeManualOrder` `:18435–18475`, wybór bezpiecznego celu `:8107–8136`, jego wykonanie `_siegeWalkTo` `:8009–8019` i cykl kolejki `_executeUnitsImmediate` `:18578–18614`. Testy tego etapu celowo zatrzymują dowód marszu na decyzji, a najszersze wpięcie prowadzi przez rzeczywistą sesję. Dla #422 nadal NIE_ZMIERZONO wykonania przez UI, sesję i SiegeLoop, blokady generała i zachowania konkretnej produkcyjnej ścieżki atomowej.

**DEPLOY/PUSH** — etapy orkiestratora.

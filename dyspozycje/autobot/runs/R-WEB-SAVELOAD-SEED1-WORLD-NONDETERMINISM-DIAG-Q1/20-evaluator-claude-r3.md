STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-SAVELOAD-SEED1-WORLD-NONDETERMINISM-DIAG-Q1
GOAL: niezalezna ocena kandydata e0280f7bf (baza 8937f994e) - naprawa niedeterminizmu swiata dla ziarna 1 (rand() w komparatorze sortowania).
ZMIANY/COMMIT: allowlista OK (git diff --name-only baza..kandydat: gra/src/map/clusters.ts, gra/src/map/gen-helpers.ts, gra/tools/seed-world-*.cjs, runs/<ID>/**; zero gra/data, WERSJE.md, gra-robocza, rust-port). Diff gra/src: +30/-5, brak hakow diagnostycznych, zadne istniejace testy nie zmienione (brak oslabionych).
TESTY (wlasne, surowe wyjscie; npm ci --ignore-scripts):
- tsc --noEmit: 0 bledow.
- logic-test 213/213; tech-tree-test 20 pass 0 fail; research-test 33/33; unit-replace-test 21/21; combat-test 6/6; unit-power-test 6 pass 0 fail.
- Mikro-test Chromium 153 (seed-world-sort-browser.cjs, 300000 powt.): strona - STARY wzorzec 20204 niezgodnosci, POPRAWIONY 0; Worker - STARY 26204, POPRAWIONY 0 (czerwone->zielone odtworzone; liczby inne niz u Operatora, kierunek ten sam).
- E2E (seed-world-probe, rzymianie, seed 1, T0, warm, worker, nowy kontekst na przebieg):
  BAZA 8937f994e, gestosc domyslna (medium): 12 przebiegow = swiat A 2b1ba1c8 x8, swiat B 2cf4e4f9 x4 (czerwone, md5 zgodne z Operatorem).
  KANDYDAT, medium: 11 przebiegow = 9a5aa528 x11, 0 swiatow B/innych (12. w toku przy zamknieciu; md5 zgodne z Operatorem).
  KANDYDAT, MAKSIMUM gestosci (DENSITY=max): 8/8 = 7c56542e (zgodne z Operatorem).
- Wlasna mutacja: przywrocenie zrodel bazy (checkout bazy -> gra/src, build) = klasy A/B wracaja (4/12 B); kandydat = 0 B. Mutacja na poziomie mechanizmu: stary wzorzec w mikro-tescie Chromium = niezgodnosci.
- Skan statyczny komparatorow sort/toSorted z rand/rng/random w ciele (-A4): w gra/src brak pozostalych trafien (komentarz + dwa Math.floor(rand()*..) poza komparatorem, gen-helpers 6184/6484).
- Przeglad kodu: sortByKeyWithRandomTiebreak - klucz losowy z gory (stala liczba rand = arr.length), komparator calkowity (p, t, i); clusters.ts pickCenterInMassSpread - tieKey z gory (tylko gdy rand podany, jak wczesniej); pickCapitalHexInRegion - usuniety jitter (rownomierny, nie zmienial kolejnosci, tylko zuzywal strumien).
ZARZUTY:
 1. (nota) Zmiana liczby/kolejnosci poborow rand zmienia swiat dla KAZDEGO ziarna; map-gen-regression-test i testy z golden-wartosciami seedow NIE uruchomione (>30 min, MAPREG-SPLIT) - ryzyko regresji kalibracji NIE_ZMIERZONO; wymaga swiadomej decyzji orkiestratora/FALI.
 2. (nota) Dowod "czerwony" E2E na MAKSIMUM gestosci niemozliwy: baza przy max dawala 10/10 jednakowy swiat u Operatora (rozjazd tylko przy medium ~30%); dowod mechanizmu = mikro-test Chromium. Evaluator nie powtarzal bazy na maksimum.
 3. (nota) Zakres E2E: tylko seed 1 / kontynenty standard / rzymianie; pangea, wyspy, inne ziarna i rozmiary nie mierzone (naprawa generyczna, bez dowodu na innych konfiguracjach).
 4. (nota proceduralna) Katalogi /tmp Evaluatora (build, wyniki probe) zostaly usuniete z zewnatrz w trakcie pracy (ok. 04:58 UTC); pomiary powtorzono w scratchpadzie. Dla orkiestratora: sprzatanie /tmp kasuje cudze katalogi robocze.
 Zarzutow blokujacych (niespelnienie kryterium): brak.
BLOKADY: brak (map-gen-regression-test NIE URUCHAMIANY celowo, zob. zarzut 1).
RUNDY: ocena kandydata rundy 3/5.
NASTEPNY KROK: Obrona -> Final Control; po FC decyzja o integracji i pomiar map-gen-regression-test po sekcjach (MAPREG-SPLIT).
DEPLOY-PUSH: NIE WYKONANO

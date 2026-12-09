# R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1 — Final Control

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1
GOAL: zlikwidować zasadę "wszystko albo nic" w generatorze rzek; parametry bez zmian (cele); rzeka powstaje zawsze w najlepszej możliwej postaci.
ZMIANY/COMMIT: kandydat 025be28ce7bd71f9253e28b267d19c043b50afaa; baza 032cc1cc5084c91d902ad5e943fb74f57e6dbb18 jest jego przodkiem (git merge-base --is-ancestor = tak). Diff vs baza: gra/src/map/gen-helpers.ts, gra/tools/river-best-effort-no-all-or-nothing-test.cjs (nowy), gra/tools/river-tree-proportion-test.cjs (2 asercje "wszystko albo nic" zamienione na informacyjne, opisane), raporty 10/30. Allowlista zachowana; newGameMapDefaults.ts, data/*.json, WERSJE.md, gra-robocza/, rust-port/ nietknięte. Parametry bez zmian.

## Własne bramki FC (kandydat, uruchomione przeze mnie w gra/)
- tsc --noEmit: 0 błędów
- river-best-effort-no-all-or-nothing-test: 8 pass / 0 fail (baza wg obrony 2/6; mutacja przebiegu skróconego 7/1 wg obrony — nie powtarzałem)
- river-tree-proportion-test --quick: 56 pass / 0 fail
- river-sea-buffer-test: 9/0; river-mouth-gap-enforce-test: 4/0
- logic-test 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0
- river-grid-coverage-test: 13 pass / 4 fail (hierarchia Std kontynenty 105, płat <=30 103, hierarchia Std Ziemia 77, hierarchia Ogromny Ziemia 194) — zgodne z obroną; baza wg obrony 11/6 (307 / siatka 5/7 / 232 / 93 / 411 / +1) => brak pogorszenia, każda linia hierarchii spadła. Bazy sam nie powtarzałem.
- map-gen-regression: NIE uruchamiane przeze mnie (~1 h); wg obrony czerwone także na bazie (4 FAIL kształtu lądu pangea, przedistniejące, potwierdzone uruchomieniem bazy).

## Ocena zarzutów (bez etykiet ról)
1. Brak testu dowodowego generatora: NAPRAWIONE. Test generatora (wyspa 10x10 na 14x14, DUŻO) czerwony na bazie, zielony na kandydacie; mutacja wykrywana. Akceptuję.
2. Pomiary niekompletne: Mało odrzucone zgodnie z zasadą testowania (tylko maksimum) — akceptuję. Diagnostyka RIVFAIL i podział kompletne/częściowe: NIE_ZMIERZONO, hipoteza centralna nierozstrzygnięta. ODDAJ (uwaga; tabele przed/po odpowiadają na pytanie właściciela o ilość rzek).
3. Spadek ścieżek/krótkich cieków na Wyspach (DUŻO 972->535, krótkie 954->184): powtarzalny, przyczyna niezbadana. ODDAJ jako uwaga dla właściciela (jednocześnie rośnie liczba głównych i pól rzek 2705->3101).
4. Czas generowania 1,3–2,7x (Std DUŻO 45->110 s): realny koszt, nieoptymalizowany; AC czasowe WARN także na bazie. ODDAJ — decyzja właściciela (akceptacja albo osobny temat optymalizacji).
5. Bramka mapgen czerwona: przedistniejąca (4 FAIL pangea na bazie, uruchomienie bazy). Akceptuję.
6. Punkt (5) dispatchu: częściowo zrealizowany (przycinanie zajętego źródła; "za długi" już obsłużone); reject('occupied') w ścieżce ujść bez zmian. ODDAJ.
7. Determinizm: test A=B w teście generatora PASS (obrona) + mapgen A=B (r1). Przebieg skrócony dokłada losowania rand() dla mas z niewypełnionym budżetem — opisane, akceptowalne.
8. Duplikaty nieusuwane: dispatch mówi "może" — odrzucenie zasadne.

## Przegląd kodu
Pętla przebiegów kończy się (shortPass ustawiane raz, drugie wyczerpanie = break). Przebieg skrócony zachowuje reguły ciała (riverPathRespectsSeaBuffer) i minimum głównej 3 (RIVER_MIN_MAIN_LEN istnieje). Filtr usuwa tylko sieroty. Nie znalazłem błędu blokującego.

## BLOKADY
- Brak blokad kodowych. Do decyzji właściciela przed deployem: koszt czasu generowania (~2x) oraz spadek liczby krótkich cieków na Wyspach.
- NIE_ZMIERZONO: diagnostyka RIVFAIL, kompletne/częściowe drzewa, pełna bramka mapgen na kandydacie po poprawce, przyczyna spadku krótkich cieków.

UWAGI-DLA-ORKIESTRATORA: rozważyć osobne tematy: (a) optymalizacja czasu przebiegu skróconego, (b) diagnostyka RIVFAIL / przyczyna spadku krótkich cieków na Wyspach.

RUNDY: 3/5 (Operator, obrona, FC)
NASTĘPNY KROK: integracja orkiestratora po decyzji właściciela o czasie generowania; READY_FOR_DEPLOY wystawia wyłącznie orkiestrator.
DEPLOY/PUSH: NIE WYKONANO

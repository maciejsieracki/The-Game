STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-HYGIENE-DEAD-TERRAIN-ALLOW-LODZIE-RYBACKIE-Q1
GOAL: usunac martwy wpis TERRAIN_ALLOW.lodzie_rybackie bez zmiany zachowania gry
ZMIANY/COMMIT: kandydat 4cac000df7bff5e365dd9e765fb72b399ef3796c; baza d16e1d04 jest jego przodkiem (merge-base --is-ancestor: tak). diff --stat: 3 pliki +143/-1: gra/src/map/improvement-build.ts (-1 linia: wpis lodzie_rybackie), gra/tools/terrain-allow-lodzie-dead-entry-test.cjs (nowy), runs/.../30-obrona-claude.md. W allowliscie; gra/data bez zmian.
DOWOD MARTWOSCI: grep TERRAIN_ALLOW w gra/src: odczyty tylko improvement-build.ts:1152 (.lama), :1280 (TERRAIN_ALLOW[key] w galezi default switcha), :1343 (.lama). Brak iteracji po kluczach. `case 'lodzie_rybackie'` (l.1276, kwalifikator) wyprzedza default; galleryTerrainEligible ma wlasny case (l.1344 -> isWaterTerrain). Wpis nigdy nie byl czytany.
ZARZUT 1 (brak pracy Operatora): ZASADNY w momencie zgloszenia, NAPRAWIONY w 4cac000df (usuniety wpis + test + mutacja). Zamkniety.
TESTY (wlasne uruchomienie, kandydat 4cac000df, gra/ po npm ci):
- terrain-allow-lodzie-dead-entry-test: 5 PASS / 0 FAIL. Tabela teren x lodzie: tylko plytkie_morze i morze = true.
- Mutacja (isWaterTerrain + Wzgorza): 3 FAIL; przywrocono (git checkout), drzewo czyste.
- tsc --noEmit: jedyny blad znany eventViewport.ts:38 (TS2488).
- Bramki referencyjne (R-PROC-AUTOBOT sekcja 6): logic 213/213, tech-tree 20/0, research 33/0, unit-replace 21/21, combat 6/6, unit-power 6/0.
- oboz-lowiecki-las-znika-render 28/0, any-forest 32/0, wymaga-tartaku 33/0, improvement-build-highlight-lifecycle 39/0.
Poziom maks.: temat bez suwakow/trudnosci, nie dotyczy.
BLOKADY: brak
NOTATKI: (1) NIE ZMIERZONO: porownanie baza-vs-kandydat dla testow oboz* (wyniki kandydata zgodne z kryteriami dispatchu; zmiana usuwa wylacznie nieczytany klucz). (2) Test opiera czesc asercji na regexach po zrodle (kruchy wobec zmian formatowania), niski priorytet. (3) Test tworzy pliki .terrain-allow-lodzie-* w gra/tools (usuniete po przebiegu); sprawdzic .gitignore.
RUNDY: 1/5 FC
NASTEPNY KROK: integracja orkiestratora (kandydat = 4cac000df); deploy nie jest wymagany (higiena, zero zmiany zachowania)
DEPLOY/PUSH: NIE WYKONANO

# R-WEB-HYGIENE-DEAD-TERRAIN-ALLOW-LODZIE-RYBACKIE-Q1 — obrona Operatora (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (higiena kodu, zero zmiany zachowania)
TEMAT: R-WEB-HYGIENE-DEAD-TERRAIN-ALLOW-LODZIE-RYBACKIE-Q1
GOAL: usunąć martwy wpis TERRAIN_ALLOW.lodzie_rybackie bez zmiany zachowania gry; dodać test z tabelą terenów oraz mutację.
BAZA: d16e1d04497b39412922bf79c0cab8e95b3fd1da (origin/main)

## Odpowiedź na zarzuty Evaluatora
1. "Brak pracy Operatora (0 plików w diffie), wpis nie usunięty, brak testu i mutacji" — PRZYJMUJĘ, naprawione w tej rundzie. Wpis usunięty, test dodany, mutacja wykonana (patrz niżej).

## Dowód martwości wpisu
- `case 'lodzie_rybackie':` w `buildImprovementQualifier` (gra/src/map/improvement-build.ts, ok. l. 1277) stoi przed `default:`, gdzie odczytywane jest `TERRAIN_ALLOW[key]`. Dla klucza `lodzie_rybackie` default nie jest wykonywany.
- Odczyty `TERRAIN_ALLOW` w gra/src i gra/tools: tylko indeksowanie `TERRAIN_ALLOW[key]` (default) oraz `TERRAIN_ALLOW.lama` (l. 1153, 1344). Brak iteracji po kluczach, więc usunięcie wpisu nie zmienia innych odczytów.
- `galleryTerrainEligible` nie czyta TERRAIN_ALLOW dla lodzie (case 'lodzie_rybackie' -> isWaterTerrain).

## ZMIANY/COMMIT
- gra/src/map/improvement-build.ts: usunięta jedna linia `lodzie_rybackie: new Set([TerenBazowy.PlytkieMorze, TerenBazowy.Morze]),` z tabeli TERRAIN_ALLOW (1 plik, 1 deletion).
- gra/tools/terrain-allow-lodzie-dead-entry-test.cjs (nowy): bramka nieistnienia wpisu, żywego case'a, tabeli terenów × lodzie_rybackie (galleryTerrainEligible + isWaterTerrain) względem wzorca, rozłączności wody z Wzgórzami/Górami.
- dyspozycje/autobot/runs/R-WEB-HYGIENE-DEAD-TERRAIN-ALLOW-LODZIE-RYBACKIE-Q1/30-obrona-claude.md (ten raport).
- gra/data: BEZ zmian.

## TESTY
Tabela przed/po (surowe JSON: /tmp/claude-0/terrain-allow/przed.json i po.json): `diff` pusty, TABLE_IDENTICAL.
Tabela (8 TerenBazowy): gallery = water = true tylko dla plytkie_morze i morze; false dla laka, rownina, wzgorza, gory, pustynia, polarny.

- Nowy test na bazie (przed zmianą): FAIL 1 (wpis istnieje), pozostałe PASS — oczekiwane.
- Nowy test na kandydacie: 5 PASS / 0 FAIL.
- Mutacja: dopisanie TerenBazowy.Wzgorza do isWaterTerrain (gra/src/units/setup.ts), test na kandydacie -> FAIL 3 (waterMismatch: wzgorza; źródło zawiera Wzgórza). Zmiana cofnięta.
- tsc --noEmit: jedyny błąd to znany src/ui/eventViewport.ts(38,24) TS2488.
- oboz-lowiecki-las-znika-render-test (kandydat): 28 PASS / 0 FAIL.
- oboz-lowiecki-any-forest-test (kandydat): 32 passed, 0 failed.
- oboz-lowiecki-wymaga-tartaku-test (kandydat): 33 passed, 0 failed.
- improvement-build-highlight-lifecycle-test (kandydat): 39 passed, 0 failed.
- Baza vs kandydat dla testów oboz-*: NIE ZMIERZONO na bazie w tej rundzie. Wg diagnozy #339 baza była czerwona na las-znika, bo test czytał martwy wpis.
- 5 bramek referencyjnych z dispatchu: NIE ZMIERZONO (nazwy bramek nie były podane w dispatchu; uruchomiono powyższe testy).

## BLOKADY
- Brak. Nie wykonano npm run build/dev w gra/ (zakaz). `npm ci --ignore-scripts` w worktree wykonane.

## RUNDY
2/5 (runda 1: brak pracy; runda 2: ta obrona).

## NASTĘPNY KROK
Evaluator: weryfikacja diffu (1 linia usunięta) i nowego testu; Final Control; integracja po READY_FOR_DEPLOY przez orkiestratora.

## UWAGI-DLA-ORKIESTRATORA
- gra/tools/.terrain-allow-lodzie-*.{ts,cjs} to artefakty esbuild, ignorowane przez .gitignore (nie commitowane).
- Komentarz w gra/tools/oboz-lowiecki-las-znika-render-test.cjs (ok. l. 590–591) opisuje wpis jako martwy; po zmianie jest zgodny ze stanem. Nie ruszany (poza allowlistą).

DEPLOY/PUSH: NIE WYKONANO

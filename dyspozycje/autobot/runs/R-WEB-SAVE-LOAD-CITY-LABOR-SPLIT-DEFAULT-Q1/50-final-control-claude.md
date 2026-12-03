# R-WEB-SAVE-LOAD-CITY-LABOR-SPLIT-DEFAULT-Q1 — Final Control, runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-SAVE-LOAD-CITY-LABOR-SPLIT-DEFAULT-Q1
GOAL: ustalić, czy po wczytaniu zapisu pole city.podzialPracy={procentBudynki:50} (nieobecne przed zapisem) zmienia efektywny podział Pracy i wydatki po wczytaniu.
ZMIANY/COMMIT: kandydat 1dab3b996 (baza 4aadd3f01 jest jego przodkiem: merge-base --is-ancestor = tak). git diff --stat: 2 pliki, +128, tylko runs/<ID>/10-operator-claude.md i 30-obrona-claude.md. gra/src, gra/data, WERSJE.md bez zmian = allowlista OK.
WERDYKT: NORMALIZACJA BEZPIECZNA (efektywny podział Pracy przed i po wczytaniu jest ten sam).

## Dowód kodowy (sprawdzony własnoręcznie na bazie 4aadd3f01)
- resolveCityPodzialPracy (gra/src/game/empire-city-defaults.ts:74-89): przy podzialPracyOverride=false i istniejącym ownerDefault pole miasta jest ignorowane (linia 82); pole jest czytane dopiero bez ownerDefault.
- Ekonomia: turn-economy.ts:1109 używa resolveCityPodzialPracy, nie surowego pola.
- ensureCitySaveDefaults -> ensureCityPodzialDefaults (cities.ts:753-761) wypełnia pole 50 (źródło różnicy w round-tripie). Wołane przed migracją (main.ts:52802 vs 53526).
- Po wczytaniu ownerDefaultPodzialPracy jest czyszczone i uzupełniane przez migratePodzialPracyOnLoad (main.ts:53524-53526); funkcja dla każdego właściciela ustawia wpis (z zapisu lub z pola pierwszego miasta/DEFAULT 50). ownerDefault istnieje więc zawsze, gałąź paramsFallback nieosiągalna.
- Migracja (pętla po miastach bez override) dla starego zapisu kasuje pole równe domyślnej, więc stan wraca do bezpiecznego.

## Rozstrzygnięcie zarzutów
1. Brak pomiaru: kryterium dispatchu ma rozłączne "albo rozstrzygnięcie kodowe z cytatami"; zdanie o FAIL bez Chromium dotyczy wariantu pomiarowego, nie unieważnia wariantu kodowego. Wariant kodowy WYSTARCZA, bo efektywna wartość jest funkcją czystą z jawnym pierwszeństwem (cytaty wyżej). Uwaga procesowa (nie blokuje): sformułowanie Operatora "wymagałby osobnej rundy" padło bez próby, co dispatch zabrania; pomiar pozostaje NIE_ZMIERZONO. Poziom maksymalny: nie dotyczy (ścieżka resolve nie czyta trudności/kosztów).
2. Stary zapis bez meta: mechanizm wyjaśniony w obronie i potwierdzony; zastrzeżenie (pierwsze miasto z polem różnym od 50 ustala ownerDefault) to zachowanie sprzed tematu, nie efekt round-tripu. NIE blokuje.
3. Dwa haki getPodzialPracy: obrona wyjaśniła, że nie są martwe (nadpisanie w applyMenuParams); dług duplikacji, bez wpływu na grę. Nie weryfikowałem wiersz po wierszu (poza zakresem werdyktu).
4. Przestarzały komentarz main.ts:6688: dług dokumentacyjny, bez wpływu.

## TESTY
tsc i 5 bramek referencyjnych: NIE uruchomiono — diff kandydata to wyłącznie dokumentacja, gra/ identyczna z bazą, więc wynik bramek jest ten sam co na bazie. Pomiar Chromium: NIE_ZMIERZONO.
BLOKADY: brak
UWAGI-DLA-ORKIESTRATORA: (a) opcjonalny kandydat: zapisywać pole podzialPracy tylko przy override, by round-trip był identyczny; (b) opcjonalny pomiar na żywo (T10/T25, 6 tur), tylko jeśli właściciel chce dowodu liczbowego; (c) aktualizacja komentarza main.ts:6688 przy okazji innej FALI.
RUNDY: 2/5
NASTĘPNY KROK: integracja orkiestratora (tylko dokumentacja runs/<ID>), zamknięcie tematu jako NORMALIZACJA BEZPIECZNA.
DEPLOY/PUSH: NIE WYKONANO

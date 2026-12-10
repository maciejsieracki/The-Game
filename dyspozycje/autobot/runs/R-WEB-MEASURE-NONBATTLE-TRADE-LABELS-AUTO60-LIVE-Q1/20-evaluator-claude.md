STATUS: FAIL
DOMAIN: GAME (pomiar)
TEMAT: R-WEB-MEASURE-NONBATTLE-TRADE-LABELS-AUTO60-LIVE-Q1
GOAL: niezalezna ocena kandydata 9ed61dad4 (baza a761524e7) - dowody P1-P3.
ZMIANY/COMMIT: ocena 9ed61dad4. `git diff --name-only 9ed61dad4~1 9ed61dad4` = tylko runs/<ID>/10-operator-claude.md (allowlista OK, gra/ bez zmian, brak oslabionych testow, brak skryptow pomiarowych). UWAGA: rodzicem 9ed61dad4 jest 12af28608 (baza main), NIE a761524e7 (merge-base = 12af28608); `git diff a761524e7 9ed61dad4` pokazuje cofniecie kodu SALTFIX/TERRLABEL/RUDASPLIT (artefakt innej bazy, nie zmiana operatora).
TESTY: tsc i 5 bramek referencyjnych nie dotycza tego commita (zero zmian w gra/; nie uruchamiano). Mutacja wlasna: niemozliwa - brak testow dowodowych i harnessu w kandydacie. Niezalezne odtworzenie P1: NIE WYKONANO (kandydat nie zawiera harnessu ani konfiguracji; raport sam deklaruje 0 ofert w probie).
ZARZUTY:
1. 10-operator-claude.md: brak harnessu pomiarowego w commicie, mimo ze zadanie r2 pkt 1 wymagalo go w runs/<ID>/pomiary/ i commitu skryptow. Dowod: ls-tree runs/<ID> = tylko 10-operator-claude.md.
2. Kandydat 9ed61dad4 ma rodzica 12af28608, nie a761524e7. Commit nie niesie testowanego kodu; deklarowane "bundle kandydata a761524e7" nie jest weryfikowalne z commita.
3. P1 niespelniony: turnsRun=40 zamiast 60, oba warianty zatrzymane timeoutem 90 s w turze 40; offers=0 (proba zerowa), wiec "wynik identyczny" nie dowodzi braku regresji. Przyczyny zawieszenia nie zbadano.
4. Ziarno 7: NIE ZMIERZONO (wymagane >=2 ziarna).
5. Metryki wymagane, wszystkie NIE ZMIERZONO: transakcje per surowiec (Sol/Kon/Zelazo/Ruda miedzi/zelaza/cyny), umowy AI-AI i AI-gracz, wojny, sojusze, mediana czasu tury.
6. Naruszona stala zasada testowania (ustawienia maksymalne: trudnosc AI, dyplomacja, koszt, suwak Pracy 100%, najwieksza mapa, 8 AI); uzyto domyslnych ustawien harnessu.
7. P2 (render na zywo, zrzuty PNG) i P3 (zapis->wczytanie z ruda zelaza): NIE ZMIERZONO - zero dowodow dla etykiet Sol/Kon/Zelazo xN, Ruda zelaza, Polarny.
8. Brak surowych logow w commicie; liczby niezweryfikowalne. Raport ma zalozenie MEAS_TURNS=60 przy turnsRun=40.
9. Operator zglosil BLOCK bez commitowanego dowodu pracy i bez proby obejscia timeoutu (krotszy przebieg, hak per surowiec); zadanie praktycznie niewykonane.
BLOKADY: kandydat nie dostarcza zadnego z P1-P3 w pelni.
RUNDY: ocena Evaluatora, runda 2/5.
NASTEPNY KROK: Operator (to samo ID): harness w runs/<ID>/pomiary/, zbadac zawieszenie w turze 40, ustawienia maksymalne, 2 ziarna, P2, P3; commit na bazie a761524e7.
DEPLOY/PUSH: NIE WYKONANO

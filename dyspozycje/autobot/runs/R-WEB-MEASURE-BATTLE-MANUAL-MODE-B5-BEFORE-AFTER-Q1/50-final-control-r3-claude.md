STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; zero zmian w gra/ i w testach repo)
TEMAT: R-WEB-MEASURE-BATTLE-MANUAL-MODE-B5-BEFORE-AFTER-Q1
GOAL: niezalezny werdykt dla kandydata 3bde70849 (baza f346e6166070314fbe637d3e42baed02bb83a66c) po rundzie 4 obrony; zmierzyc efekt B5 w bitwie recznej i ocenic 5 zarzutow Evaluatora r3.
ZMIANY/COMMIT: git merge-base --is-ancestor f346e6166..3bde70849: TAK. git diff --name-only f346e6166..3bde70849: 0 plikow poza runs/<ID>/**; gra/ bez zmian; git diff --check czysty. Raport FC: tylko ten plik.
TESTY: tsc i 5 bramek referencyjnych NIE URUCHOMIONE - gra/ identyczne z baza, brak wplywu (powod pominiecia). Wlasne bramki tematu: `python3 -I pomiary/recheck-k4.py` na surowych JSON - wiersz bazy R4: piechota A/O/L 3/0/3, mieszana 1/0/5 (razem gracz 4, limit 8, obronca 0), zgodne z raportem obrony; B7 z/bez B5: 0/5/1 i 0/6/0 (0 z 12 dla gracza); mutacja nofmr: 3/1/2 i 2/2/2. dowody/r4-base-manual-attack-shim0.json: 12 rekordow, diff=1.05, speedIdx=9, errors=[] w sprawdzonych rekordach, winner = atakujacy 4 / brak (limit) 8. Przebiegow Chromium nie powtarzalem (dane istnieja w JSON, zarzut dotyczyl przeliczenia).
OCENA ZARZUTOW:
1 (werdykt BLAD GRY mocniejszy niz dowod): ODDAL (uwaga). Obrona przyjela, zmienila sformulowanie, kod potwierdza ze w stanie domyslnym grupy (autoPlay=true, doktryna steady) warunek zachodzi; UI NIE ZMIERZONO - zapisane jawnie. Starsze fragmenty raportu o "BLEDZIE GRY" czytac z tym zastrzezeniem.
2 (brak pomiaru bazy w trybie recznym na max): NAPRAWIONE. 12 bitew bazy, max (idx 9, x1,05), 0 bledow. Uczciwie zapisane: mechanizm polykania ciosu zmierzony tylko na kandydacie, "blad istnieje juz w bazie" NIE udowodnione; roznica baza vs mutacja nofmr nierozstrzygnieta.
3 (K1-harness sprzecznosc): NAPRAWIONE (K1-harness.md rozroznia r1/r2 bez trudnosci i r3/r4 BM_DIFF=1.05; zweryfikowane w pliku i w polu diff rekordow).
4 (powtarzalnosc, nadpisywanie bm3-entry.ts): NAPRAWIONE (BM_ENTRY w bm3-run.sh potwierdzone odczytem). Zastrzezenie stepA z r3 jawne: NIE ZMIERZONO.
5 (liczby zbiorcze na jednej mutacji): ODDAL (uwaga). Tabela K4 przeliczona z JSON, zgodna; mutacja nadal poza repo, ziarna 2-6 w przegladarce nie powtorzone przeze mnie. Pole alive = nie-martwi (ujawnione).
WNIOSEK (jezyk gry): w bitwie recznej na bazie gracz wygrywa 4 z 12 i zabija jednostki; na wariantach B7 (z i bez B5) nie wygrywa zadnej z 12 - to regres widoczny dla gracza, dopoki nie ustalono dlaczego baza nie polyka ciosu. Sam B5: brak roznicy w lustrze, roznica dlugosci w mieszanej. Dane r2 ("obrona 9/10") niewiarygodne.
BLOKADY / NIE ZMIERZONO: slad polykania ciosu na bazie; UI z grupa domyslna i wersja na ROBOCZEJ; baza vs ed46 plain attack 6x2; poziomy inne niz max (idx 9, x1,05).
UWAGI-DLA-ORKIESTRATORA: zalozyc temat naprawczy polykania ciosu (rozkaz ataku po zatrzasku), pierwszy krok: wyjasnic czemu na bazie ciosy sa; ewentualna decyzja o balansie dopiero po poprawce (pytanie ABC wg zasad).
RUNDY: 4/5 (FC po rundzie 4 obrony; pomiar zamkniety z notatkami).
NASTEPNY KROK: integracja orkiestratora (dokumentacja/pomiary, bez deployu gry), zalozenie tematu naprawczego.
DEPLOY/PUSH: NIE WYKONANO

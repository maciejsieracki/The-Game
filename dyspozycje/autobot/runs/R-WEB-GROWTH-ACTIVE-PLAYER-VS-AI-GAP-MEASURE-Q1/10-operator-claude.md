STATUS: BLOCK
DOMAIN: GAME (pomiar; bez zmian kodu gry)
TEMAT: R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1
GOAL: zmierzyc luke wzrostu miast gracz-AI dla gracza AKTYWNEGO przy tej samej wielkosci miasta i podac, ile luki zostaje po odjeciu przewag zamierzonych i pasywnosci.
ZMIANY/COMMIT: tylko ten raport. Brak zmian w gra/src, gra/data, gra/tools. Brak patchy pomiarowych.
TESTY: NIE_ZMIERZONO. Nie uruchomiono zadnego przebiegu gry (0 z 12 wymaganych serii B/E_active x 4 ziarna do T40).
BLOKADY:
  1. Kotwice patchy z narzedzi GROWTHDIAG nie istnieja na bazie origin/main 567814d0 (sprawdzone grep-em w worktree): `setOwnerRation: (oid: number, lvl: number) =>` 0 trafien (patch-build.py mialby asercje padajaca); `__growthAudit` 0 trafien (patch-dump.py); `__growthUnitPace` 0 trafien (patch-extra.py). Narzedzia sa zbudowane pod baze a6529ed8a594f0304ee4c7dfcd59eb543f04f319. Przeniesienie ich na aktualna baze (nowe kotwice, asercje) to osobna praca.
  2. Brak zainstalowanych zaleznosci gra/node_modules w worktree (wymagane `npm ci --ignore-scripts` w kopii pomiarowej poza repo, ok. 1,4 GB; wolne miejsce na / ok. 8,8 GB).
  3. Scenariusz gracza aktywnego (punkty a-f z dispatchu, w tym obejscie skarbca w kopii i hak giveBuildings) wymaga nowego kodu harnessu. Hak na 'Korzystaj z zapasow' (flaga z FALI 951) nie zostal zweryfikowany w aktualnym kodzie.
  4. Ustawienia maksymalne wg zasady testowania: w narzedziach GROWTHDIAG seria kosztu jednostek byla 'normalny' jako odstepstwo od maksimum (przy 'wysoki' gracz nie konczyl tury od T18-22 w 3 z 4 ziaren). To odstepstwo wymaga potwierdzenia na nowej bazie i opisu w raporcie.
RUNDY: 1/5 (zuzyta 1; ostatni werdykt: brak, runda pierwsza). Decyzja wymagana: nie.
UWAGI-DLA-ORKIESTRATORA: patrz pkt 1-4 powyzej. Rekomendacja operacyjna: najpierw osobny temat "przeniesienie harnessu GROWTHDIAG/MEAS970 na baze 567814d0" (kotwice, asercje, node_modules poza repo), dopiero potem ten temat. Wynikow nie podajemy, bo nie zostaly zmierzone.
NASTEPNY KROK: przeniesc narzedzia na baze 567814d0 i zweryfikowac asercje przed startem serii 40-turowych.
DEPLOY/PUSH: NIE WYKONANO

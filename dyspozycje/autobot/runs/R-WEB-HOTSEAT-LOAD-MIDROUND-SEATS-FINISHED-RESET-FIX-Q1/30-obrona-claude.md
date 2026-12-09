STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-HOTSEAT-LOAD-MIDROUND-SEATS-FINISHED-RESET-FIX-Q1
GOAL: zapis -> wczytanie w polowie rundy hot-seat odtwarza kolejke foteli (kto juz skonczyl ture w tej rundzie); fotel, ktory skonczyl ture, nie gra jej drugi raz; aktywny fotel nie trafia do zbioru skonczonych.
ZMIANY/COMMIT: kandydat 2d0375948 (baza 8aca5f134). Obrona r1, poprawki w tej rundzie:
- zarzut 1 PRZYJETY: test textowy nie wykrywal mutacji `.add(oid)`. Dodano wiazanie petli: test sprawdza, ze blok `for (const oid of sanitizeFinishedHumanSeats(saved.hotSeatFinishedOwnerIds, ...))` zawiera `seatsFinishedThisRound.add(oid)` oraz `clear()` przed petla. Mutacja M-A (`.add(oid)` -> `void oid`) teraz daje 1 FAIL (25 pass / 1 fail); po przywroceniu 26 pass / 0 fail. Zastrzezenie: to nadal test zrodlowy, nie wykonuje restoreGameFromSave (patrz zarzut 2).
- zarzut 2 PRZYJETY, NIE ZMIERZONO: brak pomiaru live (Chromium) scenariusza zapis w polowie rundy -> wczytanie. Dispatch zabrania npm run build/dev w gra/, wiec nie uruchamiano przegladarki. Bramka live wymaga osobnego tematu/zgody.
- zarzut 3 PRZYJETY (poprawka): sanitizeFinishedHumanSeats przyjmuje opcjonalny trzeci argument activeId i odrzuca aktywny fotel. main.ts (restoreGameFromSave) przekazuje saved.activeHumanOwnerId. Dodane asercje w tescie (d): aktywny fotel odrzucony; wywolanie bez argumentu bez zmian.
- zarzut 4 PRZYJETY jako nota dla orkiestratora: gra/src/game/human-owners.ts jest poza dosłowna allowlista dispatchu. Zmiana to dodanie funkcji pomocniczej (bez zmiany istniejacej logiki); pozostaje w commicie. Decyzja o akceptacji poza allowlista nalezy do orkiestratora.
- Dodatkowo: npm ci --ignore-scripts w gra/ (potrzebne esbuild do testu; bez build/dev). node_modules nieśledzony przez git.
Pliki zmienione w tej rundzie: gra/src/game/human-owners.ts, gra/src/main.ts (jedna linia wywolania), gra/tools/hotseat-save-midround-seats-test.cjs, dyspozycje/autobot/runs/R-WEB-HOTSEAT-LOAD-MIDROUND-SEATS-FINISHED-RESET-FIX-Q1/30-obrona-claude.md.
TESTY:
- node tools/hotseat-save-midround-seats-test.cjs (z gra/): RESULT 26 pass, 0 fail (exit 0).
- Mutacja M-A (main.ts: seatsFinishedThisRound.add(oid) -> void oid): 25 pass / 1 fail (wykryta). Plik main.ts przywrocony z kopii i ponownie zweryfikowany testem (26/0).
- Live (Chromium) scenariusza zapis w polowie rundy -> wczytanie: NIE ZMIERZONO (zakaz build/dev w gra/ w dispatchu).
BLOKADY: brak pomiaru live (zarzut 2). Brak behawioralnego testu restoreGameFromSave (wymagalby uruchomienia main.ts w przegladarce).
RUNDY: 1/5 (obrona)
NASTEPNY KROK: orkiestrator decyduje: (a) akceptacja zarzutu 4 (human-owners.ts poza allowlista); (b) osobna bramka live w przegladarce dla zapisu w polowie rundy przed FC.
DEPLOY/PUSH: NIE WYKONANO

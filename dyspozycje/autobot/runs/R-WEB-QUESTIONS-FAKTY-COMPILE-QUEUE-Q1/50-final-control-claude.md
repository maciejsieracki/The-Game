STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL (zero zmian w gra/)
TEMAT: R-WEB-QUESTIONS-FAKTY-COMPILE-QUEUE-Q1
GOAL: niezależny werdykt końcowy dla kandydata e83e3d904 (baza 032cc1cc5084c91d902ad5e943fb74f57e6dbb18): dziewięć plików FAKTY poprawnych wobec kodu i czytelnych dla osoby spoza projektu.
ZMIANY/COMMIT: kandydat e83e3d904; merge-base --is-ancestor 032cc1cc5 e83e3d904 = TAK; git diff --stat: 11 plików, +298, wyłącznie dyspozycje/autobot/runs/R-WEB-QUESTIONS-FAKTY-COMPILE-QUEUE-Q1/ (10-operator, 30-obrona, FAKTY-1..9). Zero zmian w gra/. Allowlista zachowana.
TESTY: temat dokumentacyjny, kod gry identyczny z bazą, więc tsc i 5 bramek referencyjnych nie uruchamiane (NIE URUCHOMIONO; brak zmian w gra/ = brak wpływu). Weryfikacja własna na kodzie:
- units.json: 75 jednostek, 6 z brakiem wpisu kary z flanki (Zwiadowca, Galera, Taran, Taran okuty, Katapulta, Wieża oblężnicza) — zgodne z FAKTY-7.
- combat.ts: combatNormField(v,fallback) zwraca zapas dla '—' (l.149-153); combatUnitFromDef normalizuje pole zapasem 50 (l.228); flankRearDefensePenalty czyta już znormalizowane pole (l.614-628) = 50% — FAKTY-7 poprawny (zarzut 1 słuszny, naprawiony).
- population-growth-civ-bonuses.json difficultyBonus easy 2 / normal 1 / hard 0; population-growth-v85.ts:119-124 stosuje tylko dla właściciela-człowieka — FAKTY-4 poprawny (zarzut 5 słuszny, naprawiony cytatem pliku danych).
- raport FC 14404b15f: def-ai-max failCount 2, 14 wybranych -> 7 AI, ten sam świat co bez wyboru; 77,06%, ok. 36 min / ok. 11 min — zgodne z FAKTY-2/3. Commity 14404b15f, 83bed1f0a, c50096ee5 istnieją.
- grep żargonu (hash, harness, pkt, tolerancja, Final Control, FC) w FAKTY: trafienia wyłącznie w liniach „Źródła” (dopuszczone przez dyspozycję).
OCENA ZARZUTÓW (po obronie): 1 SŁUSZNY, NAPRAWIONY. 2 SŁUSZNY, NAPRAWIONY. 3 SŁUSZNY, NAPRAWIONY (reszta tylko w „Źródła”). 4 SŁUSZNY, NAPRAWIONY. 5 SŁUSZNY, NAPRAWIONY (liczby udokumentowane w pliku danych; „progi martwe” = NIE USTALONO). 6 SŁUSZNY, NAPRAWIONY (wariant B inny skutek; sprzeczność z #361 jawnie NIE USTALONO). 7 SŁUSZNY, NAPRAWIONY (liczba przebiegów NIE USTALONO). Brak zarzutu pozostającego otwartym.
UWAGI (nieblokujące): (a) FAKTY-8: liczby „18 przeszło / 3 nie przeszły” przepisane z raportu, nieponowione. (b) FAKTY-9 podaje nazwę zmiennej villageRewardsEnabled w treści (drobny żargon). (c) FAKTY-6 i FAKTY-1 mają status BRAK DANYCH — nie idą do turnieju bez dodatkowego pomiaru. (d) pomiar bitewny dla 6 jednostek (FAKTY-7) NIE ZMIERZONO; skutek 50% ustalony statycznie. Pomiary z raportów (645 s, 77,06%, 14->7) nie ponawiane (36 min w przeglądarce).
BLOKADY: brak
RUNDY: FC po obronie; łącznie 2/5
NASTĘPNY KROK: orkiestrator: integracja dokumentacji, potem turniej C-018 dla FAKTY 2,3,4,5,7,8 (gotowe); 1,6,9 wymagają pomiaru.
DEPLOY/PUSH: NIE WYKONANO

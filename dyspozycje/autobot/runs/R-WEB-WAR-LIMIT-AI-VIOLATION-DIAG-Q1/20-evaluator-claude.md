STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-WAR-LIMIT-AI-VIOLATION-DIAG-Q1
GOAL: Niezalezna ocena kandydata 8e18496aa (diagnoza limitu wojen AI, baza 108246343).
ZMIANY-COMMIT: kandydat zmienia wylacznie dyspozycje/autobot/runs/R-WEB-WAR-LIMIT-AI-VIOLATION-DIAG-Q1/{10-operator-claude.md, evidence/*} (8 plikow, git diff --name-only). Zero gra/src, gra/data, gra/tools: allowlista OK.
TESTY (wlasne, na surowych danych): tsc i 5 bramek referencyjnych NIE dotycza (brak zmian kodu). SHA256 zdekompresowanych JSONL zgodne z evidence/SHA256 (4242: 85391f41..., 7: 1e0b2597...). Wlasny skrypt analizy: 66 wierszy / 66 tur (2-67) w obu plikach; naruszen limitu AI (>1 epoki lub >1 naturalna na AI) = 0 w obu; maks. wojen naturalnych gracza: seed 4242 = 3, seed 7 = 1 - zgodne z raportem Operatora. Mutacja: nie dotyczy (brak testow dowodowych, tylko dane).
ZARZUTY:
1. Maksymalne ustawienia nie zastosowane (zasada testowania wlasciciela, dispatch). Operator pisze, ze runner nie ma flag, ale gra/tools/diplomacy-harder-measure-run.cjs ma --diplo-level latwa|normalna|trudna (l.85) i --unit-pace niski|normalny|wysoki (l.88). Summary: diploLevel=null, unit-pace domyslne niski. Pomiar jest na NIE-maksimum, wiec NIE_ODTWORZONO dotyczy tylko ustawien domyslnych. barbariansLevel jest zahardkodowane 'normalny' (l.198), civTypesCount 15 - to rzeczywista blokada, ale --diplo-level trudna i --unit-pace wysoki byly dostepne i nie uzyte.
2. Pokrycie seedu 7 slabe: maxWojnEpokiAI=0 przez cale 67 tur (wojny epoki w ogole nie wystapily), wiec seed 7 nie testuje sciezki wojny epoki + naturalnej; wniosek NIE_ODTWORZONO opiera sie realnie na jednym seedzie (4242).
3. Dispatch wymagal tabeli wojen AI w turach naruszenia oraz rozstrzygniecia; brak naruszenia oznacza NIE_ODTWORZONO (dopuszczone przez kryterium), ale sciezka deklaracji (plik:linia) nie zostala zbadana nawet statycznie - hipoteza main.ts ok. l.14386 pozostaje niezweryfikowanym zalozeniem. Statyczna analiza kodu (bez zmian) byla dozwolona.
4. (a2) Ocena wojen z graczem: 3 jednoczesne wojny naturalne gracza (autopilot) w seedzie 4242 - raport nie ustala deklaranta; klasyfikacja ZAMIERZONY WYJATEK opiera sie wylacznie na komentarzu kodu, nie na pomiarze (przyznane jako do potwierdzenia).
Pozytywy: dane odtwarzalne i spojne z raportem, raport uczciwie oznacza NIE_ZMIERZONO, brak zmian poza allowlista, brak oslabionych testow.
BLOKADY: brak.
RUNDY: 1/5 (Evaluator).
NASTEPNY KROK: Obrona/Final Control; rekomendacja: powtorzyc z --diplo-level trudna --unit-pace wysoki oraz dodatkowymi seedami (zarzut 1-2), albo zaakceptowac NIE_ODTWORZONO jako pomiar na ustawieniach domyslnych.
UWAGI-DLA-ORKIESTRATORA: runner nie parametryzuje barbariansLevel ani civTypesCount (l.195-198) - kandydat na rozszerzenie harnessu.
DEPLOY-PUSH: NIE WYKONANO

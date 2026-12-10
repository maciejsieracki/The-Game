STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-AMBUSH-C-SHAPE-DEPLOY-Q1
GOAL: Q98 — strona zastawiająca zasadzkę dostaje obszar rozstawienia w kształcie C wokół zaskoczonych (gracz i AI symetrycznie), z jednym polem odstępu; strona zaskoczona rozstawia się jak dziś. Obrona nie zmienia kodu gry (src/) — domyka dowody testowe na zarzuty Evaluatora.
ZMIANY/COMMIT: tylko gra/tools/battle-ambush-c-shape-deploy-test.cjs (+43 linie: granice tylu, test pełnej ścieżki _placeUnits z realnymi pozycjami). Kod gry bez zmian względem kandydata de301ee19 (zweryfikowane: git status pokazuje wyłącznie ten plik). Raport: runs/R-WEB-BATTLE-AMBUSH-C-SHAPE-DEPLOY-Q1/30-obrona-claude.md.
TESTY:
- battle-ambush-c-shape-deploy-test.cjs: 50 OK / 0 FAIL (było 20; dodano 6 asercji granic tylu i 24 asercje ścieżki _placeUnits dla N=2,5,14,30 × control atk/def).
- Zarzut 1 (MB, linia 5718 if(false)): PRZYJĘTY I NAPRAWIONY. Po mutacji nowy test czerwieni: "_placeUnits (N=2, control=atk, zaskoczony=atk): _ambushSurprisedCells wypelnione (null pol)". Źródło przywrócone (diff vs de301ee19 pusty dla src/).
- Zarzut 2 (MA, c>=minC → c>minC): PRZYJĘTY I NAPRAWIONY. Po mutacji czerwieni: "C atk: kolumna rowna minC (10), poza wierszami bloku, dozwolona". Źródło przywrócone.
- Zarzut 3 (interpretacja tyłu): ODRZUCAM zmianę kodu. Dispatch Q98: "obszar rozstawienia z trzech stron wokół jednostki/jednostek zaskoczonych, w kształcie litery C" — strona otwarta (tył zaskoczonych) jest zgodna z tym opisem. Zostaje jako UWAGA-DLA-ORKIESTRATORA (wpływ widoczny dla gracza, patrz niżej).
- Zarzut 4 (rozjazd idealny vs realny): PRZYJĘTY, dodano test na REALNE pozycje (realSurprised = scene.atk po _placeUnits). Dla N=2,5,14,30 i obu kontroli: 0 naruszeń względem realnego bloku zaskoczonych. Rozjazd nie spowodował naruszenia w przebiegach testu; nie dowodzi to braku przypadków brzegowych (kolizje z terenem nie były testowane).
- Zarzut 5 (identity SKIP): PRZYJĘTY, wykonane z AMBUSH_BASE_GRA. Baza = git archive ebfb05805 gra (katalog poza repo: scratchpad/base/gra). Wynik: "PASS: zwykla bitwa (bez zasadzki) rozstawienie identyczne z baza ... (1776 porownanych pozycji)", exit 0. Uwaga: nagłówek testu wspomina bazę 1c452ec35, a wykonanie użyło ebfb05805 (baza dispatchu).
- Mutacje na kodzie: MA i MB wykryte (patrz zarzuty 1–2). Mutacja M1/M2/M3 z raportu Operatora nie była ponawiana (test nie zmieniał tych asercji poza dodaniem).
- Bramki z raportu Operatora (tsc, logic, combat, tech-tree, research, unit-replace, pozostałe testy zasadzki) nie były powtarzane w obronie: kod gry nie zmienił się, więc pozostają aktualne dla de301ee19.
- K5 (zrzut Chromium): NIE ZMIERZONO w tej rundzie.
BLOKADY: brak blokad technicznych. Lokalny npm ci --ignore-scripts w gra/ wykonany (dozwolony przez dispatch; zgłosił "npm audit fix" — niezastosowane).
ZAŁOŻENIA:
- Tył zaskoczonych = strona własnej krawędzi (bez zmian względem raportu Operatora). Potwierdzone cytatem dispatchu, patrz zarzut 3.
- Blok zaskoczonych dla strefy C liczony z ambushLineIdeal; realne pozycje po kolizjach sprawdzone tylko na przypadkach testu.
UWAGI-DLA-ORKIESTRATORA:
- Zarzut 3 (wpływ na grę): strefa zastawiającego w grze gracza (control=def) jest teraz ograniczona także wykluczeniem tyłu zaskoczonych. Dispatch mówi "cały teren poza polami zajętymi ... jest terenem rozstawienia" — to zdanie może być czytane jako pełny teren poza tyłem. Orkiestrator rozstrzyga, czy to wymaga pytania ABC do właściciela (widoczne dla gracza).
- Dane na 2847 pól strefy gracza-zastawiającego w teście globalnym: 0 naruszeń reguły C.
- Brak deployu, brak pushu, brak zmiany tekstów UI.
RUNDY: 2/5 (runda 1 Operator de301ee19; runda obrony 2)
NASTĘPNY KROK: orkiestrator — Evaluator (SONNET) i Final Control (SONNET) na commicie obrony; rozstrzygnięcie uwagi zarzutu 3.
DEPLOY/PUSH: NIE WYKONANO

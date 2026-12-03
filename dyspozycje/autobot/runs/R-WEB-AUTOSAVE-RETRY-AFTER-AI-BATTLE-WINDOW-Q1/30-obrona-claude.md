STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-AUTOSAVE-RETRY-AFTER-AI-BATTLE-WINDOW-Q1
GOAL: autozapis rotacyjny pominięty w oknie ataku AI ponawia się raz po zamknięciu okna (bez podwójnego zapisu, bez zmiany formatu zapisu, ręczny zapis nietknięty).
ZMIANY/COMMIT: gra/tools/autosave-retry-ai-window-test.cjs (poprawiony test strukturalny: każde miejsce wywołania ponowienia sprawdzane osobno, dokładnie 4 miejsca, 4 nowe mutanty per miejsce); gra/tools/autosave-retry-ai-window-live.cjs (NOWY: test żywy w Chromium, scenariusz wojny; uruchomiony, nie rozstrzyga kryterium); dyspozycje/autobot/runs/R-WEB-AUTOSAVE-RETRY-AFTER-AI-BATTLE-WINDOW-Q1/30-obrona-claude.md. Kod gry (gra/src/main.ts) NIE zmieniony w tej rundzie: baza kandydata 098201b64. Commit: patrz pole sha w odpowiedzi.
TESTY:
- Strukturalny (gra/tools/autosave-retry-ai-window-test.cjs), po poprawce: REAL 12/12 PASS; mutanty 9/9 czerwone (wcześniej mutacja usunięcia wywołania w healStaleEndTurnBlockers zostawiała test zielony; po poprawce: "brak wywołania w healStale" -> porazki=2, "brak wywołania w force-clear" -> porazki=2, "brak wywołania w kolejce 8s" -> porazki=2, "brak hooka po wznowionej fazie AI" -> porazki=2). Wynik: "OK: autosave-retry-ai-window (strukturalny)" rc=0.
- Żywy (gra/tools/autosave-retry-ai-window-live.cjs), bundle kandydata (vite build do /tmp, Chromium /usr/bin/google-chrome, ziarno 4242, Rzymianie, Trudny, Standardowy, civTypesCount=14, koszty jednostek Wysoki, battleAlwaysManual=true, wojna AI<->gracz z 18 jednostkami AI przy stolicy, 6 tur): liczba linii "[Autosave]" z pominięciem przez okno ataku AI = 0; ponowienie = 0; pominięcia przez "bitwa na ekranie" w turach 3-7 (bramka isSaveBlockedByBattle, poza zakresem tematu, nie ustawia flagi). Okno przedbitewne wystąpiło raz (tura 1), ale autozapis tury 2 wykonał się normalnie (slot autosave-1, tura=2) — okno nie zbiegło się z EOT autozapisu.
- Bundle bazowy (63eb95cce) NIE został zbudowany/uruchomiony w tej rundzie po stronie testu żywego (zbudowany, lecz usunięty przed zakończeniem; przebieg na bazie nie wykonany). Kryterium czerwony->zielony: NIE SPEŁNIONE.
- Pozostałe bramki z dispatchu (tsc, logic 213, tech-tree 20, research 33, unit-replace, combat, unit-power, battle-save-disabled, pre-battle-save, save-block-pre-capital 26/0, save-block-ai-attack-window REAL_FAIL=0 MUTANT_FAIL=0): NIE_ZMIERZONO w tej rundzie (poprawka dotyczy wyłącznie pliku testu strukturalnego; kod gry bez zmian). Są to bramki z rundy 1 kandydata 098201b64.

ODPOWIEDZI NA ZARZUTY EVALUATORA (61e77d3288de58f51ea7354471da17a9000e5946):
1. Brak testu żywego — PRZYJMUJĘ. Napisany i uruchomiony test żywy (gra/tools/autosave-retry-ai-window-live.cjs), ale scenariusz wojny nie wywołał pominięcia przez okno ataku AI, więc nie wykazuje ani czerwonego, ani zielonego stanu. Brak dowodu zachowania = nadal otwarte.
2. Test strukturalny zbyt słaby (usunięcie wywołania w healStale zostawia test zielony) — PRZYJMUJĘ i NAPRAWIONO: stary regex "aiCmdResume = null; retry" dopasowywał również miejsce force-clear. Teraz każde z 4 miejsc ma własny regex po unikalnym kontekście (komunikat konsoli / warunek), plus test liczby miejsc = 4, plus mutanty per miejsce. Dowód: wynik testu powyżej (porazki=2 dla każdego z trzech usunięć).
3. Brak dowodu czerwony->zielony (test strukturalny sprawdza tylko tekst źródła) — PRZYJMUJĘ. Dowodu zachowania nie ma; test strukturalny nie jest i nie może być dowodem zachowania. Kryterium nadal niespełnione.
4. Niezweryfikowane zachowanie ponowienia w .then (main.ts ~49054) i spójność stanu EOT — PRZYJMUJĘ jako ryzyko do rozstrzygnięcia. Analiza kodu (bez dowodu żywego): (a) ponowienie z hooka .then wywołuje doRotatingAutosave() gdy nie jest zablokowane oknem/bitwą/pierwszym miastem i autosaveInFlight=false, ale NIE sprawdza endTurnInProgress; jeśli wznowiona faza AI kończy się w trakcie EOT, zapis może wystartować przed resztą sekwencji EOT tej tury; (b) zwykły autozapis EOT tej samej tury (main.ts ~44244) nie jest blokowany flagą, więc przy wykonaniu obu dla tej samej tury powstają dwa zapisy na turę — łamie to „bez podwójnego zapisu” z dispatchu, jeśli oba się wykonają. Nie zweryfikowano żywo, czy (a) lub (b) zachodzi; nie zmieniam kodu gry bez dowodu.

BLOKADY:
- Brak dowodu żywego czerwony->zielony (kryterium binarne dispatchu) — kluczowa blokada.
- Brak zbudowanego i uruchomionego przebiegu na bazie 63eb95cce.
- Scenariusz wojny z battleAlwaysManual nie wywołuje okna ataku AI w chwili autozapisu EOT; potrzebny sposób na wymuszenie okna w EOT (np. hak testowy ustawiający aiTurnAwaitingBattle w momencie EOT albo scenariusz, w którym faza AI wznawia się w trakcie EOT). Hak nie istnieje w gra/src (bez zmiany gra/src poza allowlistą nie da się go dodać).
- Ryzyko z pkt 4 (podwójny zapis / zapis w trakcie EOT) nierozstrzygnięte.
- Ograniczenie środowiska: wolne miejsce na dysku spadło do 2,2 GB w trakcie rundy (build vite ok. 15 MB bundla; usunięto własne buildy i node_modules).

RUNDY: 2/5 (runda obrony 2); ostatni werdykt Evaluatora: FAIL (zarzuty 1-4 powyżej); decyzja wymagana: brak decyzji właściciela — to kwestia inżynierska (sposób wymuszenia okna w teście żywym oraz ewentualny guard endTurnInProgress w ponowieniu).

NASTĘPNY KROK: runda 3 (Evaluator): (1) dodać do testu żywego przebieg na bazie 63eb95cce (ten sam skrypt, czerwony) i na kandydacie (zielony) — wymaga scenariusza wymuszającego pominięcie przez okno w EOT; (2) rozstrzygnąć pkt 4 dowodem: log „[Autosave]” z numerami tur w scenariuszu z oknem w EOT (czy zdarza się podwójny zapis tej samej tury; czy ponowienie startuje w trakcie EOT); (3) dopiero potem decyzja o ewentualnym guardzie endTurnInProgress. Do tego czasu: NIE_ZMIERZONO.

DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- Test żywy z tego tematu (gra/tools/autosave-retry-ai-window-live.cjs) zależy od playwright (globalny w środowisku) i chrome; uruchomienie: node gra/tools/autosave-retry-ai-window-live.cjs <katalog-dist> <out.json> <seed> war|control <tury>. Wymaga zbudowanego bundla (vite build --outDir) z gra/node_modules (npm ci --ignore-scripts).
- Dysk: po rundzie 2,2 GB wolnego; worktree wf_053ae081-8b3-1/-2 istnieją w git worktree list (nie moje; nie ruszałem).

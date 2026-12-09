STATUS: PASS-WITH-NOTES
DOMAIN: GAME/TESTY
TEMAT: R-WEB-TESTDEBT-WIZARD-4-RED-TESTS-DIAG-Q1
GOAL: niezależna ocena kandydata bc241c7df (baza 19084dc2b): diagnoza W/G/E czterech czerwonych testów kreatora, minimalność poprawek testowych, brak zmian gra/src.

## ZMIANY-COMMIT
Ocena kandydata bc241c7dfa768d73b1f2e01abcc9c7003b24c2c1 (detach, wlasny worktree, npm ci --ignore-scripts). Raport: ten plik.
Allowlista (git diff --name-only 19084dc2b..bc241c7df): 4 pliki gra/tools/newgame-{adv-tooltip,bottom-navigation,menu-reorder-layout,sett-grid-layout}-test.cjs + 10-operator-claude.md. gra/src: 0 zmian. SPEŁNIONA.

## TESTY (surowe wyniki własne)
- tsc --noEmit: 1 błąd src/ui/eventViewport.ts(38,24) TS2488; plik nie zmieniony w diffie => błąd przedistniejący na bazie (nie regresja kandydata).
- logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0 (wszystkie exit 0).
- adv-tooltip: 30 pass / 0 fail (exit 0). Baza (plik testu z 19084dc2b): 29 pass / 1 fail — odtworzone.
- bottom-navigation: 270 pass / 0 fail (exit 0).
- menu-reorder-layout: PASS 6 konfiguracji (exit 0). Baza: "19 !== 14" — odtworzone.
- sett-grid-layout: 64 pass / 10 fail (exit 1) — zgodnie z raportem Operatora (czerwone: offset kontrolek/wartości 14/14 w 4 stanach, rytm pod siatką w 2).
- Mutacja własna (gra/src/ui/newGameFlow.ts SETT_MAIN_GRID_KEYS: usunięty 'fog_reveal_key_f', potem cofnięta): sett-grid 6 pass / 8 fail, w tym "dokładnie 14 kart" — poprawiona asercja 14 ma moc wykrywania. Test dowodowy audio: czerwień bazy -> zieleń kandydata (bez zmiany gra/src), asercja "zero console.error/pageerror" nietknięta (diff).
- Evidence PNG nadpisane przez testy menu-reorder przywrócone git checkout (brak śladu w drzewie).

## Ocena diffu
- adv-tooltip/bottom-navigation: serwer testu oddaje audio-pack-N.js; wąski regex, bez osłabienia asercji. Przyczyna zgodna z buildem sidecar (41d2b9f74). Werdykt W (harness) — zgadzam się.
- menu-reorder: 14->19 liczba i komunikat; stała nieaktualna; przy 14 kartach siatki test dalej wymaga dokładnej liczby (nie zluzowana do >=). W — zgadzam się.
- sett-grid: 13->14 (klucze SETT_MAIN_GRID_KEYS = 14, potwierdzone w src) i `split(' ').includes('srow')` zamiast ===; osłabienie minimalne i uzasadnione (np-changed to marker stanu). Pozostała czerwień = G-1/G-2.

## ZARZUTY
1. gra/tools/newgame-menu-reorder-layout-test.cjs: twarde 19 wierszy to kolejna kruchа stała (następny dodany wiersz znów czerwieni test); nie wada merytoryczna, dług utrzymaniowy (dowód: zmiana 14->19 w tym samym diffie). Waga niska.
2. gra/tools/newgame-sett-grid-layout-test.cjs: 10 asercji pozostaje czerwonych (kandydat błędu gry G-1: karty "Administratorzy" i "Odkrywanie mapy klawiszem F" ~101 px zamiast ~90 px, kontrolki ~11 px niżej; G-2: odstęp siatka->"Twój start" 36,98 px zamiast 16 px w stanach ze zmianą ustawienia, źródło nieustalone). Bramka kreatora nadal czerwona; wymaga decyzji orkiestratora (poprawka layoutu w osobnym temacie vs akceptacja). Pomiar 11 px/21 px z raportu nie odtworzony liczbowo przeze mnie osobno, ale czerwone asercje (4+4+2) odtworzone 1:1.
3. 10-operator-claude.md deklaruje NIE_ZMIERZONO dla pełnego sweepu *wizard*/*sett*/*adv* i 5 bramek; przez Evaluatora zmierzone bramki referencyjne (wyżej). Pełnego sweepu innych testów kreatora nie uruchamiałem — brak zmian gra/src i tylko 4 pliki testowe w diffie, więc ryzyko regresji pozostałych = zerowe z konstrukcji.

## UWAGI-DLA-ORKIESTRATORA
- tsc: 1 błąd przedistniejący (eventViewport.ts:38) — osobny drobny temat (target/lib dla NodeListOf iteracji).
- Operator zgłosił, że tryb testowy "Odkrywanie mapy klawiszem F" jest widoczny w głównej siatce dla gracza — do potwierdzenia, czy zamierzone.
- Brak podstaw do FAIL: poprawki testowe minimalne, zgodne z zakresem; sett-grid zostaje czerwony świadomie.

## BLOKADY
brak (INFRA OK: chromium działa, podpis commita nie zmieniany).
## RUNDY
Evaluator, runda 1/5.
## NASTĘPNY KROK
Obrona (jeśli zarzuty), Final Control; decyzja G-1/G-2.
## DEPLOY/PUSH: NIE WYKONANO

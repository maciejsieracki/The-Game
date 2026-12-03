# R-WEB-SAVE-IN-AI-BATTLE-WINDOW-BLOCK-IMPL-Q1 — obrona Operatora (runda 1/5 → odpowiedź na zarzuty Evaluatora)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-SAVE-IN-AI-BATTLE-WINDOW-BLOCK-IMPL-Q1
GOAL: w oknie przedbitewnym ataku komputera zapis niedostępny (przycisk wyszarzony, Menu/Ctrl+S/autozapis odrzucane); po rozstrzygnięciu bitwy zapis działa. Decyzja Q51=A.
BAZA/KANDYDAT: 4e7759dc5 (kod operatora 7cfaf3791; raport 10-operator-claude.md w 4e7759dc5). Zmiany w tej obronie: dokumentacja i dołączenie harnessu żywego do repo; kod gry bez zmian.

## Odpowiedź na zarzuty (raport Evaluatora b58a2d3f5)

### Zarzut 1 — test tylko strukturalny, brak harnessu żywego w repo — PRZYJMUJĘ (częściowo naprawione)
- Dodano do repo `gra/tools/savestate-live-r3.cjs` (kopia z gałęzi dispatchów, bez zmian treści; allowlista dopuszcza `gra/tools/savestate-live-*.cjs`). Wcześniej plik był tylko w gałęzi dispatchów.
- Dowody żywe czerwony→zielony leżą w repo jako `live-war-4242-BASE.json` (zapis w oknie przechodzi, `saved: true`), `live-war-4242-FIX.json` (zapis zablokowany) oraz zrzut `war-save-4242-okno-przedbitewne.png`.
- Test strukturalny `save-block-ai-attack-window-test.cjs` zostaje jako test regresji; przyznaję, że jest kruchy przy refaktorze. Nie dopisano w tej rundzie testu żywego w `.cjs`.
- NIE_ZMIERZONO w tej rundzie: ponowne uruchomienie harnessu na buildzie (brak node_modules w worktree; build i Playwright nie były uruchamiane w tej obronie).

### Zarzut 2 — niezmierzone punkty (i)–(iv) — PRZYJMUJĘ, NIE_ZMIERZONO pozostaje
- Nie zmierzono w tej rundzie: Menu→Zapisz w oknie, Ctrl+S w oknie, zgodność 6 tur po wczytaniu zapisu po bitwie (ii), zapis poza oknem A2/T5 (iii), tryb domyślny bez okna (iv).
- Harness `war` nie ma wariantu „zapis po bitwie”; dopisanie wymaga nowego trybu harnessu i builda. Zakres do zrobienia w kolejnej rundzie lub jako warunek PASS.

### Zarzut 3 — autozapis w oknie ataku pomijany bez ponowienia — PRZYJMUJĘ jako punkt do decyzji orkiestratora (bez zmiany kodu)
- Stan kodu: gałąź `isSaveBlockedByAiAttackWindow()` w funkcji autozapisu (`gra/src/main.ts`, ok. linia 43590) wykonuje `console.warn` i `return` bez ponowienia.
- Zachowanie: autozapis rotacyjny jest wołany tylko z granicy tury świata (`runWorldEndTurn`, `gra/src/main.ts` ok. linia 44215), domyślna częstotliwość 1 (`getAutosaveFrequency()`, ok. linia 43411). Jeśli okno jest otwarte w tym momencie, pomijany jest zapis tej tury; kolejny autozapis zapisuje stan po rozstrzygnięciu. Koszt: utrata jednego autozapisu rotacyjnego.
- Dispatch (d) dopuszcza „blokuj i opisz”. Przesunięcie autozapisu na moment po rozstrzygnięciu wymaga osobnego haka przy zerowaniu flag (`aiTurnAwaitingBattle=false`, `aiCmdResume=null`) i nie jest zrobione w tej rundzie. Decyzja o przesunięciu należy do orkiestratora.
- NIE_ZMIERZONO: czy okno bywa otwarte dokładnie w chwili granicy tury.

### Zarzut 4 — wyszarzenie liczone przy budowie okna; predykat blokuje też tury bez okna — CZĘŚCIOWO ODRZUCAM Z DOWODEM, CZĘŚCIOWO PRZYJMUJĘ
- ODRZUCAM część „flaga ustawiona już przy otwarciu” jako ryzyko: w `gra/src/main.ts` ok. linia 48990 `aiTurnAwaitingBattle = true` (i `aiCmdResume = {…}`) ustawiane jest PRZED `launchIncomingMapFieldBattle(...)`. W tej funkcji `showPreBattle(pbInfo, {...})` jest wołane bezwarunkowo po sprawdzeniu rosterów (ok. linia 39614; wczesny powrót tylko przy pustym rosterze, wtedy okna nie ma). Okno jest więc budowane przy ustawionej fladze, a `preBattleSaveBlockedNote()` działa poprawnie w tym przepływie. Zrzut `war-save-4242-okno-przedbitewne.png` potwierdza wyszarzenie przy otwarciu.
- PRZYJMUJĘ część „blokada w turach z bitwą auto bez okna”: dispatch zakłada brak okna przy bitwach automatycznych, a kod pokazuje, że okno (z przyciskiem auto, `onAuto`) jest otwierane dla każdego ataku przychodzącego po sprawdzeniu rosterów. Przypadek „bez okna” nie występuje w tej ścieżce; wpływ na tryb domyślny (iv) pozostaje NIE_ZMIERZONO.

## ZMIANY-COMMIT
- `gra/tools/savestate-live-r3.cjs`: dołączony do repo (kopia z gałęzi dispatchów, bez zmian treści).
- `dyspozycje/autobot/runs/R-WEB-SAVE-IN-AI-BATTLE-WINDOW-BLOCK-IMPL-Q1/30-obrona-claude.md`: ten raport.
- Kod gry (`gra/src/**`) bez zmian w tej rundzie.

## TESTY
- Bramki nie były uruchamiane w tej obronie (brak zmiany kodu gry; wyniki bramek z rundy 1 w `10-operator-claude.md`).
- NIE_ZMIERZONO: harness żywy nie był uruchamiany ponownie.

## BLOKADY
Brak blokad technicznych.

## UWAGI-DLA-ORKIESTRATORA
- Relayed request w harnessie zawiera wiadomość „Q52: R-WEB-CITYSTATE-INHERIT-PLAYER-CIV-DECISION-Q52 a”, która dotyczy innego tematu. Nie wykonywałem z niej żadnej akcji, bo zadanie tej rundy to obrona SAVEBLOCK.
- Otwarte do decyzji: autozapis w oknie (zarzut 3) — przesunąć na po rozstrzygnięciu czy zostawić pominięcie.
- Otwarte pomiary: punkty (i)–(iv) z zarzutu 2 wymagają wariantu „zapis po bitwie” w harnessie.

## NASTĘPNY KROK
Evaluator: sprawdzić commit obrony (harness + raport, bez zmian kodu gry). Pomiary (i)–(iv) i decyzja o autozapisie — kolejna runda albo decyzja orkiestratora przed PASS.

RUNDY: 1/5 obrony (kod bez zmian)
DEPLOY/PUSH: NIE WYKONANO

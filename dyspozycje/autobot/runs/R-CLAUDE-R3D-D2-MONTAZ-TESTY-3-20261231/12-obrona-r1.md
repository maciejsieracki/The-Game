STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-MONTAZ-TESTY-3-20261231
GOAL: Testy przez prawdziwy main.ts pilnują: (a) podświetlenia zaznaczonej armii w otwartej liście, (b) usunięcia paneli na ekranie błędu startu, (c) odświeżenia minimapy przy otwarciu listy. Obrona r1: odpowiedź na zarzuty 1-4 Evaluatora.

ZMIANY/COMMIT: 71c479f3b7acb9893be3b488e6219f1869eaecec (gałąź claude-wip/d2-montaz-testy, worktree /tmp/claude-0/s/463370339795/scratchpad/d2-32, baza 9af8d97df188af2195ffc350d2465a8b715c2f1f).
Allowlista commita (git add konkretnych plików, bez -A):
- src-tauri/frontend-v2/src/main.cameraFocus.test.mjs (1 linia: obsługa 'then' w Proxy kontekstu canvas)
- dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-MONTAZ-TESTY-3-20261231/tabela.md (5 linii zmienionych)
- dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-MONTAZ-TESTY-3-20261231/10-operator-r1.md (5 linii zmienionych)
Nie dodano: 11-evaluator-r1.md (nieśledzony plik Evaluatora). Kod produkcyjny (gra/, src-tauri/src, controller/**, main.ts) nietknięty.

ODPOWIEDZI:
1. PRZYJMUJĘ. Zarzut trafny: wersja "po montażu listy" nie miała jednoznacznego zdania. Naprawa: tabela.md (sekcja Obserwacje, pierwszy punkt) i 10-operator-r1.md (sekcja TABELA, nowy punkt "GOAL (a) — zakres jednoznacznie") mówią wprost: wersja "po montażu listy" jest niepokrywalna (martwa linia cameraFocusPanels.ts:551, wiersz a'); pokryty jest przypadek zmiany zaznaczenia w oknie 3D przy otwartej liście (wiersz a, main.mapState.test.mjs:301). Oznaczone: DO DECYZJI CZŁOWIEKA (Final Control) — czy ten zakres spełnia GOAL (a). Dowód weryfikacji linii portu: cameraFocusPanels.ts:335 (answerAfter ustawia selectedUnitId), :352 (showFrame), :401 (stateAfter clear_selection), :416 (armies.show()), :551 (mount). Wynik: linia 551 nie ma publicznego scenariusza z widocznym efektem, zgodnie z tabela.md wierszem a'.
2. PRZYJMUJĘ, z korektą względem zarzutu. Numer w tabela.md był zły. Sprawdzenie `git show 07d2fbd72:gra/src/main.ts` (awk, NR 26679-26680):
   26679: "          onOpenArmy: () => {"
   26680: "            clearPlayerUnitSelection();"
   Zarzut sugerował 26679, ale to linia z `onOpenArmy: () => {`, a wywołanie jest w 26680. Poprawiono na gra/src/main.ts:26680 w tabela.md (wiersz a') i w 10-operator-r1.md, z dopiskiem, że onOpenArmy zaczyna się w :26679. Zakres "gra/src/main.ts:26679-26687" wiersza c był już poprawny (sprawdzone: 26687 to showArmyListHud()).
3. PRZYJMUJĘ. Zarzut trafny: Proxy w getContext zwracał no-op także dla 'then'. Naprawa w src-tauri/frontend-v2/src/main.cameraFocus.test.mjs, linia 42: `if (name === 'then') return undefined; // not a thenable: `await` on the context must not hang`. Dowód: `node src/main.cameraFocus.test.mjs` z katalogu src-tauri/frontend-v2 → "# tests 12 / # pass 12 / # fail 0"; `node --check` bez błędu.
4. PRZYJMUJĘ. Zarzut trafny: przypisanie nazw plików do czterech czerwonych testów nie było zweryfikowane mutacją. Naprawa: w tabela.md (wiersz a) i w 10-operator-r1.md zostawiono tylko liczbę: "4 testy czerwone (liczba zmierzona; przypisanie nazw plików do tych czterech testów nie zweryfikowane)". Liczba 4 nie została przeliczona w tej rundzie (mutacja nie była powtarzana), stąd sformułowanie "liczba zmierzona" wskazuje na pomiar Operatora.

TESTY:
- node --check src-tauri/frontend-v2/src/main.cameraFocus.test.mjs: 0.
- node src/main.cameraFocus.test.mjs (cwd src-tauri/frontend-v2): tests 12, pass 12, fail 0, exit 0.
- git diff --check (przed commitem): czysto.
- Cargo, npm run build/dev, tauri: NIE uruchamiano. Zmiana nie dotyka Rust ani gra/. Nie ustawiano CARGO_TARGET_DIR, więc nie było katalogu .target do usunięcia.

BLOKADY:
- Decyzja do Final Control: czy zakres wiersza a spełnia GOAL (a) (pkt 1).
- Martwa linia cameraFocusPanels.ts:551 (wiersz a') to osobna decyzja poza tematem: usunąć czy zostawić.
- Nie powtórzono mutacji dla liczby czerwonych testów (pkt 4); wartość 4 pochodzi z pomiaru Operatora.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator r2 (weryfikacja commita 71c479f3b7 i tabela.md/10-operator-r1.md), potem Final Control. Decyzja do Final Control: pkt 1 (zakres GOAL (a)).
DEPLOY/PUSH: NIE WYKONANO

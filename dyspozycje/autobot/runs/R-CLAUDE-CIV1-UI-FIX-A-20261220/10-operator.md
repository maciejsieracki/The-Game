STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-CIV1-UI-FIX-A-20261220
GOAL: kreator „Nowa gra” (Start Rust) pokazuje czytelny tekst na przyciskach i w komunikatach; newGameFlow.ts bez błędów tsc.
ZMIANY/COMMIT: 2283ffb63 na gałęzi lokalnej claude-wip/civ1-ui-fix-a (worktree /tmp/claude-0/s/652261097068/op-a-wt, baza 03aaf0b32). Pliki: src-tauri/frontend-v2/src/ui/newGameFlow.ts (16+/16−), nowy src-tauri/frontend-v2/tools/dom-harness/run-newgame-rust-path.mjs. Manifest repin-ui3 NIE ruszany.
TESTY:
- tsc --noEmit: przed 22 (11 w newGameFlow.ts) → po 11 (0 w newGameFlow.ts); żadnego nowego błędu (porównanie po zdjęciu numerów linii). Listy: scratchpad/civ1-a/tsc-before.txt, tsc-after.txt.
- npm run check: przed rc=1, po rc=1 — TEN SAM zbiór niezgodności (istniał na bazie 03aaf0b32): verify-repin-ui3-copies niezgodnych=2 (SHA + DELTA dla src/ui/newGameFlow.ts, klasa PD, manifest repin-ui3-manifest.json:295 ma sha 28f8d2f5…/127618 B, plik miał 133656 B). Moja zmiana tylko zmienia skrót (po: 4c660461…/133867 B) i dopisuje 2 linie „tylko port” w DELTA (rzutowania left/right). Lokalne zmiany portu są więc traktowane jako dryf względem manifestu; manifest był już nieaktualny przed tym tematem (zmiany Rust-start), jego odświeżenie nie naprawi DELTA (porównuje zmianę portu ze zmianą weba 86d510c66→9b019a7d8) — decyzja dla orkiestratora/osobny temat. check-before.txt / check-after.txt. Pozostałe weryfikatory (verify-pin-copies 0, ui2 0) zielone.
- npm run harness:newgame --pin-dir (pin edb8fb56): przed 1194 przypadków / 1194 różnic, po 1194/1194, jsdomErrors=0 — czerwony już na bazie (v2 różni się od pinu ścieżką Rust), bez zmiany liczby; brak regresji. harness-before.json / harness-after.json. :mutate nie uruchamiany (harness bazowy już czerwony).
- Nowy test node tools/dom-harness/run-newgame-rust-path.mjs --pin-dir <PIN>: przed poprawką 11/16 asercji niespełnionych, po 0/16 (exit 0). JSON: rustpath-before.json, rustpath-after.json (po: step5, errorSection, unsupportedNotes).
- npx vite build rc=0 (outDir w scratchpad).
- Przeglądarka (Chromium/Playwright, zbundlowane esbuildem, bez Tauri, prepareQueries rzuca „Tauri IPC niedostępny”): PRZED section textContent="v2-new-game-query-error", p.className=<komunikat>, przyciski className="Ponów odczyt danych"/"Wróć" i textContent "" (puste przyciski). PO: section.className=v2-new-game-query-error, role=alert, p textContent „Nie udało się odczytać danych startowych z Rust: Tauri IPC niedostępny (przeglądarka bez Rust)”, przyciski „Ponów odczyt danych” (nb next) i „Wróć” (nb back), wszystkie widoczne. Zrzuty: scratchpad/civ1-a/br/error-before.png, error-after.png; JSON: br/error-before.json, br/error-after.json (skrypt br/run.mjs, br/entry.ts).
BLOKADY: brak. Uwagi: (1) check/harness:newgame czerwone przed i po (dryf manifestu/pinu, nie z tego tematu); (2) klasy przycisków dobrane przeze mnie (dispatch ich nie podawał): „nb next” dla Ponów/Start, „nb back” dla Wróć — spójne z resztą nawigacji kreatora; w ścieżce błędu przyciski dziedziczą styl .nb; (3) do przeglądarki użyto stubowego katalogu, nie prawdziwego Rust IPC.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO

Poprawione wywołania el( (linia po edycji; przed → po):
- 1698/1700 (renderSettingRows) left/right: el('button','arr',…) → … as HTMLButtonElement (TS2339 disabled)
- 1725/1728 left/right: jw.
- 1992/1999 (showAdvancedModal) left/right: jw.
- 1768: el('p', `Niedostępne…`, 'v2-query-warning') → el('p', 'v2-query-warning', `Niedostępne…`)
- 2379: el('p','Podgląd startu niedostępny…','v2-query-warning') → el('p','v2-query-warning','Podgląd…')
- 2381: el('p', cfg.startNotice, 'v2-query-warning') → el('p','v2-query-warning', cfg.startNotice)
- 2383: el('p', cfg.startBlockedReason, 'v2-query-error') → el('p','v2-query-error', cfg.startBlockedReason)
- 2387: el('button', <tekst>) → el('button','nb next', <tekst>) as HTMLButtonElement
- 2464: el('section', undefined, 'v2-new-game-loading') → el('section','v2-new-game-loading')
- 2487: el('section', undefined, 'v2-new-game-query-error') → el('section','v2-new-game-query-error')
- 2490: el('p', `Nie udało się…`) → el('p', undefined, `Nie udało się…`)
- 2491: el('button','Ponów odczyt danych') → el('button','nb next','Ponów odczyt danych') as HTMLButtonElement
- 2495: el('button','Wróć') → el('button','nb back','Wróć') as HTMLButtonElement
(2388–2393, 2492, 2496 typy naprawione przez rzutowanie 2387/2491/2495.) Przejrzano wszystkie pozostałe el( w pliku — brak innych przestawień.

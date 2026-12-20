STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-CIV1-UI-FIX-A-20261220
GOAL: kreator „Nowa gra” (Start Rust) pokazuje czytelny tekst na przyciskach i w komunikatach; newGameFlow.ts bez błędów tsc.
ZMIANY/COMMIT: 2283ffb63 (rodzic 03aaf0b32). Diff: newGameFlow.ts (16+/16−) + nowy tools/dom-harness/run-newgame-rust-path.mjs (+238). Tylko allowlista.
TESTY: tsc 22→11 (0 w newGameFlow.ts; jedyna różnica vs baza to ścieżka worktree w komunikacie TS2322 newGameQueries — ten sam błąd); vite build rc=0; npm run check rc=1 przed i po (ui3-copies niezgodnych=2 na obu; pin-copies 0, ui2 0); run-newgame-rust-path: po exit 0 (16/16), baza+nowy test exit 1 (11/16 niespełnionych); harness:newgame po = 1194/1194 różnic, jsdomErrors=0 (jak w harness-before Operatora; bazowego nie powtarzałem do końca — przerwany po czasie, polegam na harness-before.json Operatora).
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control (opcjonalnie: zmiana el→textContent dla komunikatów z danymi, patrz UWAGA 1)
DEPLOY/PUSH: NIE WYKONANO

Ustalenia
1. UWAGA (zakres OK, ryzyko innerHTML niskie). Diff tylko allowlista. Wszystkie 143 wywołania el( przejrzane (jedno- i wielolinijkowe): brak pozostałych przestawień klasa/tekst. Rzutowania as HTMLButtonElement wyłącznie na el('button',…) (left/right ×6, start, retry, cancel). Zachowanie poza naprawą bez zmian (nowe klasy „nb next/back” na 3 przyciskach). Ryzyko: el() ustawia innerHTML, więc `message` (error.message z prepareQueries/Rust IPC, także interpolowane label/epoch), `cfg.startNotice`, `cfg.startBlockedReason`, `label` trafiają teraz do innerHTML (wcześniej do className — bez wstrzyknięcia, ale tekst zepsuty). Realnie: startNotice to stały literał w main.ts:207; startBlockedReason nie jest nigdzie ustawiany w repo (tylko typ); message pochodzi z własnego backendu Tauri/lokalnych throw — brak zewnętrznego wejścia. Ryzyko niskie, ale komunikaty z `<`/`&` w treści błędu wyrenderują się jako HTML. Zalecenie (nie blokujące): dla message/startBlockedReason/label użyć textContent (el(...) bez html + .textContent), jak już robi sv.textContent/loading.textContent.
2. OK. tsc: 22→11, 0 w newGameFlow.ts, brak nowych błędów (porównanie po zdjęciu numerów linii; 11 pozostałych w newGameQueries/innych). vite build rc=0. npm run check czerwony identycznie na bazie 03aaf0b32 i na 2283ffb63 (verify-repin-ui3-copies niezgodnych=2) — potwierdzone samodzielnie. Nowy test: baza (z podmienionym nowym testem) FAIL 11/16, po PASS 16/16. harness:newgame po 1194/1194 (czerwony jak przed, bez regresji).
3. OK. error-before.png: tekst „v2-new-game-query-error” (komunikat w className) i dwa puste przyciski; error-after.png: komunikat „Nie udało się odczytać danych startowych z Rust: Tauri IPC niedostępny…” oraz przyciski „PONÓW ODCZYT DANYCH” (złoty) i „WRÓĆ” (szary) — zgodne z raportem. Zrzut z stubowym katalogiem, nie prawdziwy Tauri.
4. OK. `.civ-newgame .nb`, `.nb.back`, `.nb.next`, `.nb:disabled` zdefiniowane w newGameFlow.ts:1115-1118 (identycznie jak w web pin); te same klasy używają istniejące przyciski kreatora (Wstecz 'nb back', Dalej/Rozpocznij 'nb next'). Spójne.

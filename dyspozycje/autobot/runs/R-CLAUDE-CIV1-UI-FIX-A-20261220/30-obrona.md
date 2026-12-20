STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-CIV1-UI-FIX-A-20261220
GOAL: dane dynamiczne w komunikatach kreatora renderowane jako dosłowny tekst (textContent), nie HTML.
ZMIANY/COMMIT: (nowy commit na claude-wip/civ1-ui-fix-a, po 2283ffb63; SHA w odpowiedzi/ git log) — newGameFlow.ts: label (notatka 1768), cfg.startNotice, cfg.startBlockedReason, message (sekcja błędu) ustawiane przez textContent; run-newgame-rust-path.mjs: nowy przypadek `<b>x</b>&amp;` (komunikat błędu) oraz startNotice/startBlockedReason z tym samym ładunkiem + asercje children=0.
TESTY: run-newgame-rust-path po: exit 0, 18/18; na 2283ffb63 z nowym testem: exit 1, 4 niespełnione (komunikat błędu ×2, startNotice, startBlockedReason). tsc: 11 łącznie, 0 w newGameFlow.ts, brak nowych. vite build rc=0. npm run check rc=1 jak na bazie (tylko verify-repin-ui3-copies niezgodnych=2; reszta 0). Pliki: tsc-obrona.txt, check-obrona.txt, rustpath-obrona.json.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO

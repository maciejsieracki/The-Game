STATUS: PASS-WITH-NOTES
DOMAIN: GAME (dług techniczny; zero zmiany zachowania)
TEMAT: R-WEB-TSC-EVENTVIEWPORT-TS2488-FIX-Q1
GOAL: `tsc --noEmit` w gra/ kończy się EXIT 0 bez zmiany tsconfig/wersji TS, zachowanie bez zmian.
ZMIANY/COMMIT: oceniony kandydat bb13156cf (baza 886a4736a). `git diff --name-only 886a4736a..bb13156cf` = (1) gra/src/ui/eventViewport.ts, (2) runs/<ID>/10-operator-claude.md. Allowlista zachowana. Diff kodu: 1 linia, `for (const el of document.querySelectorAll(selector))` -> `for (const el of Array.from(document.querySelectorAll(selector)))`. tsconfig, package*.json, testy bez zmian (brak osłabionych testów, brak zmian logiki gry). `git diff --check` czysty.
TESTY (własne, niezależne odtworzenie; npm ci --ignore-scripts w worktree):
- kandydat: tsc --noEmit EXIT 0 (zero błędów).
- mutacja (przywrócenie starej linii sedem w kandydacie): tsc EXIT 2, `eventViewport.ts(38,24): error TS2488` — dowód, że poprawka jest przyczyną zielonego tsc; plik przywrócony (git status czysty).
- logic-test: LOGIC OK (213/213) EXIT 0; tech-tree-test: 20 pass/0 fail EXIT 0; research-test: 33/0 EXIT 0; unit-replace-test: 21/21 EXIT 0; combat-test: 6/6 EXIT 0.
- `git grep 'querySelectorAll' gra/src`: brak innego `for (... of document.querySelectorAll` (pozostałe użycia to .forEach lub Array.from) — brak innych miejsc do zmiany.
- Semantyka: Array.from(NodeList statyczny) = te same elementy w tej samej kolejności; ciało pętli bez zmian.
BLOKADY: brak.
RUNDY: ocena r1/5.
NASTĘPNY KROK: Final Control / integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
ZARZUTY: brak (lista pusta).
UWAGI: (N1) nie istnieje dedykowany test eventViewport (git grep w gra/tools); zachowanie uzasadnione wnioskiem z kodu, nie testem UI — NIE ZMIERZONO w przeglądarce. (N2) Operator podał bottom-bar-hud-wykonaj-overlap-test czerwony (ResizeObserver w Node); nie porównywałem baza vs kandydat (NIE ZMIERZONO) — zmieniona funkcja nie jest tam wywoływana wg raportu operatora.

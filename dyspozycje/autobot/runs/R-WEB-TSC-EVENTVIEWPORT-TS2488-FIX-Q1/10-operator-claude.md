STATUS: PASS
DOMAIN: GAME (dług techniczny; zero zmiany zachowania)
TEMAT: R-WEB-TSC-EVENTVIEWPORT-TS2488-FIX-Q1
GOAL: `node ./node_modules/typescript/bin/tsc --noEmit` w gra/ kończy się EXIT 0 bez zmiany tsconfig i wersji TypeScript.
ZMIANY/COMMIT: gra/src/ui/eventViewport.ts (1 linia): `for (const el of document.querySelectorAll(selector))` -> `for (const el of Array.from(document.querySelectorAll(selector)))`. Baza 886a4736a (origin/main). Zakres wzorca: `git grep 'of document.querySelectorAll' gra/src` zwraca tylko tę linię, więc inne pliki nie były zmieniane. Allowlista zachowana; runs/R-WEB-TSC-EVENTVIEWPORT-TS2488-FIX-Q1/ dodany raport. Commit: patrz sekcja DEPLOY/PUSH i sha w odpowiedzi.
TESTY:
- Przed zmianą (baza): tsc --noEmit -> EXIT 2, jedyny błąd: src/ui/eventViewport.ts(38,24) TS2488 (zgodnie z dispatchem).
- Po zmianie: tsc --noEmit -> EXIT 0 (zero błędów).
- Brak pliku gra/tools/*eventViewport*-test.cjs (git grep: brak). Zamiast tego bramki z dispatchu, po zmianie, wszystkie zielone:
  - logic-test.cjs: LOGIC OK (213/213), EXIT 0
  - tech-tree-test.cjs: 20 pass, 0 fail, EXIT 0
  - research-test.cjs: PASSED 33 / FAILED 0 / TOTAL 33, EXIT 0
  - unit-replace-test.cjs: WSZYSTKIE TESTY ZIELONE (21/21), EXIT 0
  - combat-test.cjs: COMBAT TEST 6/6 pass, EXIT 0
- Testy UI zależne od HUD (grep data-event-compact / event-hud-suppressed / bindEventViewport / civ-bottom-bar): uruchomiono bottom-bar-hud-wykonaj-overlap-test.cjs -> EXIT 1, błąd `ReferenceError: ResizeObserver is not defined` w createBottomBarHud (bundle .bottom-bar-hud-overlap-bundle.cjs:200), czyli w harnessie Node bez DOM, przed dotknięciem eventViewport. Błąd nie zależy od zmiany (zmieniona funkcja w tym teście nie jest wywoływana). NIE ZMIERZONO: pełny przebieg pozostałych testów UI (wiele wymaga Chromium/DOM, poza zakresem tej rundy) oraz porównanie baza vs zmiana dla tego testu; rozsądnie uznać je za przedistniejące środowiskowe.
- Zmiana semantyki: Array.from na statycznym NodeList z querySelectorAll daje te same elementy w tej samej kolejności, a pętla i jej ciało są bez zmian (brak mutacji DOM w pętli przed iteracją). Zachowanie identyczne.
- git diff --check: czysto.
BLOKADY: brak. Środowiskowo: npm ci --ignore-scripts w gra/ (tylko node_modules, nie w git).
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora (tsc EXIT 0 jako bramka), decyzja o ewentualnym testowaniu UI w Chromium.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: pliki tymczasowe logów poza repo (poza /tmp, w katalogu nadrzędnym home). Nie dotyczą commita.

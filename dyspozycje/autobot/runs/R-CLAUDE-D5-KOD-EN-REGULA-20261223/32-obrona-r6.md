# OBRONA R6: R-CLAUDE-D5-KOD-EN-REGULA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-REGULA-20261223
GOAL: lint wykrywa polskie znaki w nowo dodanych liniach kodu i działa w CI w trybie warn. Runda 6: usunięcie błędu CI „Cannot create a string longer than 0x1fffffe8 characters” oraz cztery zarzuty Evaluatora r6 (31-evaluator-r6.md).
ZMIANY/COMMIT:
- Baza przed obroną: 2efcc5f0c6e6ff4f8a4006971fa80dced8ee864b (commit tej rundy, ocena Evaluatora).
- 3113080164c28d0e94804f275f32b46d345e6c4b: poprawki obrony (tools/i18n/check-new-code-en.mjs, tools/i18n/check-new-code-en.test.mjs, 30-operator-r6.md).
- Commit z tym raportem: ostatni commit gałęzi claude-wip/d5-kod-en-regula (pole `commit` wyniku).
- Allowlista: tools/i18n/** oraz katalog runs/ tematu. Gra/ nietknięta. Plik 31-evaluator-r6.md (untracked, autorstwa Evaluatora) nie został dodany do commita.
- Commit z kodem: `git add` konkretnych plików, bez `git add -A`. `git diff --check`: rc 0. actionlint (workflow niezmieniony): rc 0.
TESTY:
- `node --test tools/i18n/check-new-code-en.test.mjs`: 60/60 pass (57 z R6 + 3 nowe testy obrony). Przed poprawką 57/57.
- Mutacje na kopiach skryptu (cofane przez `cp` z kopii, `cmp` identyczny po przywróceniu):
  - M-A usunięty SCOPE_PATHSPECS z argumentów diffu: 2 czerwone (test „R6-1 pathspec” i test zachowania „moved out of scope”).
  - M-B brak `-l` w argumentach diffu: 1 czerwony (test „R6-1 pathspec”).
  - M-C brak `-l` w liście przemianowań (renamePartnerPathspecs): 1 czerwony (test „R6-1 rename limit”).
  - M-D brak separatora `--` przed pathspec: 1 czerwony (test „R6-1 pathspec”).
  - M-E brak mapowania ENOBUFS w git(): 1 czerwony (test „R6-3 buffer”).
  - Po przywróceniu: 60/60 pass.
- Samo-kontrola skryptu poprawionego na własnym commicie: `node tools/i18n/check-new-code-en.mjs --base 2efcc5f0c… --head 3113080164… --mode error`: rc 0, 0 trafień, 111 linii dodanych w 2 plikach (skrypt, test), moved 1.
- Pełny klon (scratchpad/kod-en-full-def, 2,1 GB, usunięty po pomiarach) dla zakresów z historią:
  - Zakres a61337844..1814556a0 (warn), stary kod z commita 2efcc5f0c: 19729 trafień, 13 w src-tauri/frontend-v2/src/ui/armyStackLabel.ts, 1,4 s.
  - Ten sam zakres, kod po poprawce: 19720 trafień, 4 w armyStackLabel.ts (linie 7, 8, 9, 14), 33 s.
  - Różnica zbiorów trafień: 9 trafień tylko w starym kodzie (wszystkie w armyStackLabel.ts), 0 tylko w nowym.
  - Wywołanie CI bez kandydatów (zerowa baza, fallback origin/main, head 1814556a0): stary kod rc 0, 19729 trafień, 1,7 s; nowy kod rc 0, 19720 trafień, 25,7 s.
- Parytet: 60 ostatnich commitów wip dotykających rust-port/, src-tauri/, tools/, .github/ (zakres commit^..commit), stary kod 2efcc5f0c i nowy kod: 60/60 identycznych (exit, linie, pliki, moved, web, trafienia).

ODPOWIEDZI NA ZARZUTY (szczegóły w polu odpowiedzi wyniku):
1. PRZYJMUJĘ — 1527 dotyczy head 2efcc5f0c, 1121 zmierzono na head 1814556a0. Korekta w 30-operator-r6.md, sekcje 3, TESTY, 5 i 8.
2. PRZYJMUJĘ — dodany test pathspec i mutacje M-A, M-B, M-D.
3. PRZYJMUJĘ z korektą liczby — klasa i mechanizm prawdziwe; 13 trafień w starym kodzie, z tego 9 linii przeniesionych (fałszywych), 4 prawdziwe (nowe polskie komentarze adaptera w porcie). Poprawka: -l20000, notatka przy niepełnym wykrywaniu, test M-C.
4. PRZYJMUJĘ — git() mapuje ENOBUFS i ERR_CHILD_PROCESS_STDIO_MAXBUFFER na komunikat bufora; test M-E.

1. Liczby (zarzut 1)
- `git diff -M` przez skrypt na head 2efcc5f0c (zerowa baza, fallback origin/main, kandydat refs/remotes/origin/rust-port-wip/civ3-*, own-branch claude-wip/d5-kod-en-regula): 0 trafień, 1527 linii w 3 plikach. Wc: tools/i18n/check-new-code-en.mjs 741, test 715, workflow 71; suma 1527.
- Ten sam wywołanie na head 1814556a0 (kod sprzed commita R6): 0 trafień, 1121 linii w 3 plikach. Wynik jest taki sam, gdy kandydat jest jawnie 50d5dcc2c (tip z czasu pomiaru operatora): 1527 na 2efcc5f0c.
- Obiekt a19e6e684 (zmiana tej rundy względem rodzica 0fd3614f3, tryb error): 528 linii dodanych w 3 plikach, moved 78. Względem bazy 2257fd29: 1527 linii, moved 0.
- Korekta: 30-operator-r6.md, sekcja 3 (1121 podpisane head 1814556a0, dodane 1527 dla 2efcc5f0c), sekcja TESTY (528 podpisane parą 0fd3614f3..a19e6e684).

2. Test pathspec (zarzut 2)
- `rangeDiffArgs` (tools/i18n/check-new-code-en.mjs, ok. linii 496–503) buduje argumenty diffu: `diff -M -l20000 --unified=0 … --output=<plik> <baza> <head> -- ...SCOPE_PATHSPECS ...partnerPathspecs`. Pathspec zakresu jest w funkcji, nie w miejscu wywołania.
- Test „R6-1 pathspec: the lint diff is limited to the scope and its rename partners, written to a file” (test:720) sprawdza po `--` dokładnie `[...SCOPE_PATHSPECS, partner]`, obecność `-M`, `-l20000` i `--output`.
- Mutacje M-A, M-B, M-D czerwienią test (sekcja TESTY). M1 z raportu operatora (usunięcie pathspec) nie zmieniała wyniku, tylko rozmiar diffu; teraz jest to wychwytywane testem argumentów.

3. Przemianowania i limit (zarzut 3)
- Pomiar: `git diff -M --name-status a61337844 1814556a0` (domyślny limit): `D gra/src/ui/armyStackLabel.ts`, `A src-tauri/frontend-v2/src/ui/armyStackLabel.ts`; stderr: „exhaustive rename detection was skipped due to too many files” i „at least 11402”. Z `-l20000` (lub `-l100000`): `R052 gra/src/ui/armyStackLabel.ts src-tauri/frontend-v2/src/ui/armyStackLabel.ts`.
- Skutek w starym kodzie (commit 2efcc5f0c na pełnym klonie): 13 trafień w armyStackLabel.ts: linie 2, 3, 4, 7, 8, 9, 14, 26, 29, 30, 37, 38, 43. Linie 2, 3, 4, 26, 29, 30, 37, 38, 43 są niezmienionymi liniami przeniesionego pliku, więc są fałszywe. Linie 7, 8, 9, 14 są nowymi polskimi komentarzami adaptera w porcie („REPIN UI-3 … ADAPTER — jedyna różnica …”), więc są prawdziwe. Zarzut „13 fałszywych trafień” jest więc trafny tylko w 9 przypadkach.
- Po poprawce: trafienia w armyStackLabel.ts to 7, 8, 9, 14 (4). Zbiór trafień w całym zakresie: 9 tylko w starym kodzie, 0 tylko w nowym.
- Poprawka w kodzie: `RENAME_LIMIT = 20000` (ok. linii 134); `renamePartnerPathspecs(repo, mergeBase, headSha, renameLimit = RENAME_LIMIT)` (ok. linii 460) używa `-l${renameLimit}` i zwraca `{ pathspecs, incomplete }`; `incomplete` wykrywa ostrzeżenie „exhaustive rename detection was skipped” na stderr; `lintRange` (ok. linii 599–606) dodaje wtedy notatkę „rename detection stopped at 20000 files”.
- Wartość 20000: git sam wskazał 11402 dla pełnego zakresu wip względem main; 20000 daje margines. Koszt mierzony: 33 s dla zakresu a61337844..1814556a0 (2032 pliki w zakresie), 26 s dla wywołania CI bez kandydatów na tym samym zakresie, zamiast 1,4–1,7 s; zakres CI (17 commitów) nie zmienia się w sposób zauważalny (parytet 60/60).
- Test „R6-1 rename limit” (test:738): przy limicie 20000 partner pary to `gra/moved.ts` i `src-tauri/relocated.ts`; przy limicie 2 `incomplete` jest true i lista partnerów pusta. Nazwa docelowa musi mieć inny basename niż źródło: git nadal dopasowuje pary o tym samym basename nawet po przekroczeniu limitu, więc test z tym samym basename nie rozróżniałby limitu.
- Korekta: 30-operator-r6.md, sekcja 5. Zdanie „przemianowania są wykrywane dokładnie” zastąpione opisem po poprawce.

4. Błąd bufora (zarzut 4)
- Przed poprawką `git()` przy `result.error` zawsze zwracała `LintError("cannot run git …: spawnSync git ENOBUFS")`, więc `toLintError` nie był osiągalny dla wyjścia git.
- Po poprawce (ok. linii 310–341): `isBufferError` (ENOBUFS, ERR_CHILD_PROCESS_STDIO_MAXBUFFER, ERR_BUFFER_TOO_LARGE) jest sprawdzany w `git()` przed innymi błędami i przekazywany do `toLintError` → „git output exceeded the buffer size; narrow the range and retry”. `git()` jest eksportowany i przyjmuje opcjonalne `{ maxBuffer }` (domyślnie 64 MiB, jak dotąd), żeby test mógł wymusić małe wyjście.
- Test „R6-3 buffer” (test:759): `runGit(repo, ['log', …], { maxBuffer: 8 })` rzuca LintError z komunikatem `^git output exceeded the buffer size` i bez `spawnSync`/`ENOBUFS`. Wyjście w limicie przechodzi. Mutacja M-E czerwieni test.
- Kod wyjścia CLI nie zmienia się: exit 2, jedna linia (runCli → toLintError).

BLOKADY:
- Brak technicznych.
- CI na GitHubie nie uruchomione (brak push, zgodnie z dispatchem). Nowy wynik wymaga push i rerunu przez właściciela.
- Otwarte poza zakresem R6 (bez zmian): `fetch-depth: 0` przy `timeout-minutes: 5` (pełny klon ok. 2,1 GB, czas checkoutu na runnerze nieznany). Nowy koszt: ścieżka bez kandydatów (cały zakres wip względem main) trwa ok. 26–33 s w lintowaniu.
- Kandydaci obejmują tylko wzorzec rust-port-wip/civ3-* (bez zmian, jak w raporcie operatora).
- Atrybucja commitów: dispatch prosił o `Co-Authored-By: Claude <noreply@anthropic.com>`, ale atrybucja obowiązująca w tej sesji to `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Użyto atrybucji sesji (tak samo jak w R6 operatora).
- Sprzątanie: usunięto pełny klon (kod-en-full-def) i własne tymczasowe katalogi rl*-* w scratchpad. Katalog scratchpad jest wspólny z innymi tematami; nie usuwano niczego innego.

RUNDY: 6/6 (runda 6 z jawnym wyjątkiem z DOPISKU 2026-12-23 13:35 UTC). Kolejna runda wymaga nowej decyzji orkiestratora.

NASTĘPNY KROK: Evaluator r6 (ponowna ocena commitów 3113080164 i ostatniego commita z tym raportem), potem Final Control r6. Integracja i READY_FOR_DEPLOY wyłącznie przez orkiestratora.

DEPLOY/PUSH: NIE WYKONANO

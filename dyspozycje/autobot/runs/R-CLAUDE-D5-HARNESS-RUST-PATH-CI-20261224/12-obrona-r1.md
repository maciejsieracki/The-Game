# 12-obrona-r1 — R-CLAUDE-D5-HARNESS-RUST-PATH-CI-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-RUST-PATH-CI-20261224
GOAL: Harness `src-tauri/frontend-v2/tools/dom-harness/run-newgame-rust-path.mjs` biegnie w CI przy każdej zmianie frontendu i czerwieni się po zepsuciu kreatora lub zmianie tekstu.

ZMIANY/COMMIT:
- Commit obrony: `c2521dd1caf0bf008d076708d9f32ef11edb2962` na gałęzi `claude-wip/d5-rust-path-ci` (worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-rust-path-ci`). Poprzedni HEAD oceniany przez Evaluatora: `997d661a1bce4a1ceab877283856d50c42b2a25d`.
- Allowlista (2 pliki, +87/−5): `src-tauri/frontend-v2/tools/check-dom-harness-ci.mjs` (nowa funkcja `stripComments`, użyta przed skanowaniem osiągniętych plików; nagłówek opisuje to, co kod robi) oraz `src-tauri/frontend-v2/tools/check-dom-harness-ci.test.mjs` (4 nowe testy, import `stripComments`).
- Bez zmian: `tools/dom-harness/run-newgame-rust-path.mjs`, `src/`, `locales/`, Rust, `gra/`, `package.json`, workflow.
- Raporty 10, 11 i 12 pozostają niezacommitowane (jak w poprzednich etapach).

ODPOWIEDZI NA ZARZUTY:
1. PRZYJMUJĘ — zarzut trafny, naprawiony w `c2521dd1c`.
   Dowód przed poprawką: `check-dom-harness-ci.mjs` skanował każdy osiągnięty plik surowym tekstem (`readHarness(...)` bez usuwania komentarzy), więc cytowana nazwa `run-*.mjs` w komentarzu dawała pokrycie, a nagłówek mówił co innego.
   Poprawka: `check-dom-harness-ci.mjs:37` — `export function stripComments(src)` usuwa komentarze `//` i `/* */`, zachowuje literały `'…'`, `"…"`, `` `…` `` (także z `//` lub `/*` w środku), niezamknięty `'`/`"` kończy się na końcu linii. `check-dom-harness-ci.mjs:96` — `const src = stripComments(readHarness(queue.shift()));`. Nagłówek `check-dom-harness-ci.mjs:7-11` opisuje teraz to, co kod robi (komentarze są usuwane przed skanowaniem, także cytowane nazwy).
   Testy: `check-dom-harness-ci.test.mjs:117` (cytat w komentarzu linii nie daje pokrycia), `:129` (cytat w komentarzu bloku nie daje pokrycia), `:141` (kod po literale z `//` i `/*` jest nadal skanowany), `:153` (jednostkowy test `stripComments`).
   Dowód działania: w kopii w scratchpadzie wyłączono `stripComments` w `:96` i uruchomiono nowe testy — dwa testy komentarzy są czerwone (`not ok 2 - a quoted file name in a line comment…`, `not ok 3 - … block comment…`). Po poprawce `node --test tools/check-dom-harness-ci.test.mjs`: tests 15, pass 15, fail 0 (było 11 starych + 4 nowe). Kopia usunięta.
   Pokrycie bez regresji: porównanie HEAD (`997d661a1`) i nowego kodu na tym samym repo — 12 osiągniętych plików w obu przypadkach, zbiory identyczne (`build.mjs capture-settle.mjs chromium-path.mjs i18n-panels.mjs mutate-i18n-panels.mjs mutate-repin-ui2f.mjs newgame-diff.mjs png-diff-map.mjs run-mapa-duza.mjs run-newgame-current.mjs run-newgame-rust-path.mjs run-repin-ui2f.mjs`), błędy 0 i 0. Tymczasowa kopia HEAD usunięta.
2. DO DECYZJI CZŁOWIEKA — fakt zgłoszony przez Evaluatora potwierdzam, kodu w tej rundzie nie zmieniam.
   Dowód: `node tools/i18n/check-new-code-en.mjs --base 49fc0717b1` uruchomiony z korzenia repo (nie z `src-tauri/frontend-v2`, tam skrypt nie znajduje modułów): `new-code-en: 2 hit(s); 333 in-scope added line(s) in 4 file(s) checked; mode=warn`, exit 0; trafienia wyłącznie w `src-tauri/frontend-v2/tools/dom-harness/run-newgame-rust-path.mjs:259` (`startsWith('Niedostępne w tej wersji: ')`) i `:272` (`=== 'Podgląd startu niedostępny w tej wersji gry.'`). Pliki strażnika nie mają trafień.
   Dlaczego nie zmieniam: literały są celowym oczekiwaniem kryterium H2 „brzmienie”; komentarze w tym pliku, linie 8-9 i 22, mówią wprost „Wording check (brzmienie): literal on purpose”. Usunięcie literałów oznaczałoby odczyt kopii z `locales/`, co H2 wyklucza dla przypadków brzmienia, albo wyjątek w `tools/i18n/check-new-code-en.mjs`, który jest poza allowlistą tematu. Sposób wyjęcia takich linii spod trybu block (pozycja 59 rejestru, D5-61 KOD-EN-BLOKADA: wyjątek per linia, per plik, czy inny mechanizm) jest decyzją właściciela, nie kodu tego tematu. Zarzut nie blokuje PASS, zgodnie z Evaluatorem.
3. Brak zarzutu — punkt 3 Evaluatora to informacja „Brak innych ustaleń”, bez wymaganej odpowiedzi. Odnotowuję tylko, że M3 (zmiana kolejności kroków) nie była powtórzona niezależnie w Evaluatorze, a w tej rundzie nie dotykałem run-newgame-rust-path.mjs, więc wynik M3 nie zmienia się przez tę poprawkę.

TESTY (ta runda, na `c2521dd1c`):
- `node --test tools/check-dom-harness-ci.test.mjs`: 15/15 pass, 0 fail.
- Mutacja strażnika (kopia, wyłączony `stripComments`): 2 nowe testy komentarzy czerwone; po poprawce zielone.
- `node tools/check-dom-harness-ci.mjs`: exit 0, „harness files reached from CI: 12; run-*.mjs outside CI with an entry: 58”. `--list`: 58 plików, bez zmian.
- Zbiór pokrycia HEAD vs nowy: identyczny (12), błędy 0 i 0.
- `git diff --check` (przed commitem) exit 0; `git diff --cached --check` przed commitem: OK.
- `node tools/i18n/check-new-code-en.mjs --base 49fc0717b1` z korzenia: 2 trafienia (jak przed zmianą), exit 0, tryb warn; nowy kod strażnika i jego testu bez trafień (komentarze po angielsku).
- Nie powtórzono w tej rundzie pełnego zestawu H7 (`npm run harness:newgame`, `npm run check`, typecheck, pełne `node --test`, actionlint, cargo-locked-check). Zmiana dotyka wyłącznie `tools/check-dom-harness-ci.mjs` i jego testu; `grep` pokazuje, że nic poza własnym testem tego modułu nie importuje, a plik nie wchodzi do ścieżki harnessu. Jeśli Evaluator r2 chce pełnego przebiegu, należy go wykonać na `c2521dd1c`.
- Cargo: nie uruchamiano, `.target` nie powstał.
- Natywnej aplikacji Tauri nie uruchamiano. Push, merge i PR nie wykonywane.

BLOKADY:
- Brak blokad technicznych w tej rundzie.
- Atrybucja commita: dispatch wymaga dosłownie `Co-Authored-By: Claude <noreply@anthropic.com>`, a reguła atrybucji sesji wskazuje `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Użyto linii z reguły sesji oraz `Claude-Session`, tak jak w commicie Operatora. Do decyzji orkiestratora, jeśli dispatch ma być wiążący dosłownie.
- Zarzut 2 (literały PL w trybie warn) — decyzja właściciela przy D5-61 KOD-EN-BLOKADA, nie blokuje tego tematu.

RUNDY: 1/5 (Obrona, runda 1).

NASTĘPNY KROK: Evaluator r2 — ponowna ocena commita `c2521dd1caf0bf008d076708d9f32ef11edb2962` (zarzut 1: testy strażnika i zbiór pokrycia; zarzut 2: potwierdzenie wpisu do rejestru), potem Final Control (`13-final-control-r1.md`) i integracja orkiestratora. Bez push, merge i PR.

DEPLOY/PUSH: NIE WYKONANO

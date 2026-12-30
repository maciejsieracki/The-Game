# 11-evaluator-r1 — R-CLAUDE-D5-FRONT-TEST-OOM-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FRONT-TEST-OOM-20261230
GOAL: Pełny przebieg testów frontendu kończy się bez braku pamięci przy domyślnym limicie Node, a src/main.newgame-error.test.mjs zużywa rozsądną ilość pamięci. Przyczyna usunięta, limit nie podniesiony, plik nie podzielony, liczba testów i asercje bez zmian.
ZMIANY/COMMIT: oceniany commit 9d02ea80f5 (gałąź claude-wip/d5-front-oom). Względem bazy 16de03b37d diff kodu to jeden plik: src-tauri/frontend-v2/src/viewRefresh.fixture.mjs (+13 linii, commit 64ed13214d). Pozostałe zmiany w 9d02ea80f5 to pliki runu: 00-dispatch.md i 10-operator-r1.md. Allowlista: viewRefresh.fixture.mjs to pomocniczy plik testowy (używany też przez main.viewRefresh*.test.mjs i main.newgame-reopen.test.mjs), więc mieści się w allowlisty „pomocnicze pliki testowe”. main.newgame-error.test.mjs nietknięty. Kod aplikacji, gra/, WERSJE.md, parity-v2 nietknięte. git diff --check: czysto.

## Weryfikacja zakresu i kryteriów (własny świeży worktree na 9d02ea80f5, usunięty po pomiarach)

Sprawdzone i zgodne z raportem operatora:
- Pomiar PRZED (baza 16de03b37d), plik osobno, domyślny limit sterty Node (2096 MB, NODE_OPTIONS=--use-openssl-ca): rc=1, FATAL ERROR: Ineffective mark-compacts / heap OOM, 18 testów w raporcie, 17 zielonych, szczyt drzewa procesów 2291 MB, czas 132,5 s, user 156,6 s.
- Pomiar PO (64ed13214d), ten sam warunek: 21/21 zielone, rc=0, szczyt 1670 MB, czas 77,8 s, user 67,7 s.
- Limit 8 GB (NODE_OPTIONS z sesji, --max-old-space-size=8192): PRZED 21/21, szczyt 5410 MB, user 79,3 s; PO 21/21, szczyt 2309 MB, user 66,3 s. Zgodne z M1/M3 operatora (5308 / 2309 MB).
- Pełna lista CI (87 plików z find src tools -name '*.test.mjs' | sort, jak w .github/workflows/frontend-v2.yml), domyślny limit:
  - PRZED: rc=1, 814 testów, 808 zielonych, 1 nieudany (`not ok 37 - src/main.newgame-error.test.mjs`, FATAL OOM), 5 pominiętych, szczyt 3205 MB, user 418,9 s. Jedyny padający plik: potwierdzone.
  - PO: rc=0, 818 testów, 813 zielonych, 0 nieudanych, 5 pominiętych, szczyt 2801 MB, user 321,9 s. Liczba testów zgodna z raportem operatora.
- Plik testowy main.newgame-error.test.mjs niezmieniony (diff zakresu nie zawiera go). Liczba testów i asercji bez zmian. Żaden test nie usunięty ani pominięty przez zmianę (5 pominiętych jest też w PRZED).
- Mutacje w src/ui/newGameError.ts (tymczasowe, cofane z kopii, git status czysty po każdej):
  - M-a `if (event.repeat)` → `if (false)`: 2 nieudane (rc=1).
  - M-b `technicalText` → `return text;`: 5 nieudanych.
  - M-c `focus: () => button.focus()` → `() => undefined`: 12 nieudanych.
  - Wymóg „co najmniej 3” spełniony (3 z 3 wykryte; operator dodał M-d, nie powtarzałem).
- Bramki w worktree (npm ci w src-tauri/frontend-v2 z lockfile):
  - npm run typecheck: rc=0.
  - npm run check: rc=0 (wszystkie verify-*).
  - node tools/i18n/check-new-code-en.mjs --base 16de03b37dcaca03f83ebff04b1b4b1968194cd5: 0 trafień, 0 ostrzeżeń, 13 dodanych linii w 1 pliku, tryb error, rc=0.
  - git diff --check 16de03b37d 9d02ea80f5: rc=0.
- Cargo nie było potrzebne (zgodnie z dispatchem); nie utworzono CARGO_TARGET_DIR. Natywnej aplikacji nie uruchamiano.

Weryfikacja M2 (plik:linia), względem bazy 16de03b37d:
- src-tauri/frontend-v2/src/viewRefresh.fixture.mjs:156 — bundle main.ts (poprawne).
- src-tauri/frontend-v2/src/viewRefresh.fixture.mjs:160 — `await import(...)` (raport podaje :158, patrz finding 1).
- src-tauri/frontend-v2/src/viewRefresh.fixture.mjs:186 — cleanup usuwa tylko katalog (poprawne).
- src-tauri/frontend-v2/src/main.newgame-error.test.mjs:67 i :315 — test.after(() => app.cleanup()) (poprawne).
- node_modules/parse5/dist/tokenizer/index.js:485 i :1606 — `value += String.fromCodePoint(cp)` (poprawne).
- src-tauri/frontend-v2/src/ui/newGameFlow.ts:2505 i src-tauri/frontend-v2/src/ui/mainMenu.ts:282 — `<img src="' + url + '"` (poprawne).
- tools/dom-harness/build.mjs:133 — `?url` bez urlAsHash daje data URL base64 (zgodne z ~2,7 mln znaków).
- src-tauri/frontend-v2/src/ui/newGameError.ts:71-77 (finish nie zdejmuje keydown, onKey), :82 (event.repeat), :93 (rejestracja keydown) — poprawne.
- Nie powtarzałem zrzutu sterty (2 719 346 węzłów); to dowód operatora, nie zweryfikowany przeze mnie. Pomiar szczytu RSS potwierdza efekt poprawki.

## Ustalenia (nie blokują, do korekty raportu i notatek)

1. Raport operatora 10-operator-r1.md, sekcja M2, pkt 1: „import linia 158” — w bazie 16de03b37d `await import(...)` jest w viewRefresh.fixture.mjs:160. Oczekiwana poprawka: zmienić na :160.
2. Raport operatora, ZMIANY/COMMIT i BLOKADY pkt 2: ścieżka „src/viewRefresh.fixture.mjs” — poprawna: src-tauri/frontend-v2/src/viewRefresh.fixture.mjs. Oczekiwana poprawka: pełna ścieżka.
3. Niezamknięta retencja: po poprawce sterta rośnie ok. 15 MB na test (maksimum 549 MB na końcu pliku). Dominujący składnik (2,2 GB → 549 MB) usunięty, reszta nie wyjaśniona. Cel „przyczyna usunięta” spełniony dla głównego nośnika; resztę operator odnotował. Bez poprawki w tym temacie.
4. Niejawne założenie w fixture: releaseEarlierImages() (viewRefresh.fixture.mjs:32-37, wywołanie :43) zakłada, że okna poprzednich bootów nie są już czytane. Żaden z obecnych testów nie czyta atrybutu src obrazów starych okien (sprawdzone grepem w main.newgame-error, main.viewRefresh*, main.newgame-reopen). Brak defektu dziś; zalecenie: dopisać w komentarzu, że test czytający src starego okna dostanie pusty atrybut.
5. Wniosek „dotyczy gracza: nie” (raport M2) oparty na analizie kodu, nie na pomiarze w przeglądarce (zgodnie z dispatchem nie uruchamiano). Raport tak to oznacza; bez zmian. Zgłoszona przez operatora uwaga o newGameError.ts:71-77 (keydown nie zdejmowany w finish) jest także tylko analizą kodu; poza zakresem tego tematu.
6. Informacja: trailer commitu 64ed13214d to Co-Authored-By: Claude Haiku 5.5 (zgodnie z atrybucją sesji), a nie wiersz z dispatchu. Nie jest defektem; decyzja orkiestratora.

## TESTY (podsumowanie)
- Target, domyślny limit: PRZED FATAL OOM (rc=1); PO 21/21 (rc=0), szczyt 2291 → 1670 MB.
- Target, 8 GB: PRZED 21/21 szczyt 5410 MB; PO 21/21 szczyt 2309 MB.
- Pełna lista CI, domyślny limit: PRZED 808/814 zielone, 1 nieudany (OOM); PO 813/818 zielone, 0 nieudanych, 5 pominiętych.
- Mutacje: 3/3 wykryte (2, 5, 12 nieudanych).
- Bramki: typecheck, check, KOD-EN (--base 16de03b37d), git diff --check: zielone.

## BLOKADY
Brak blokad technicznych. Nie uruchamiano przeglądarki ani aplikacji natywnej (zakaz z dispatchu). Nie zmieniano kodu ani gałęzi; worktree tymczasowe usunięte.

RUNDY: 1/5
NASTĘPNY KROK: Obrona: poprawić raport operatora (ustalenia 1-2; opcjonalnie komentarz z ustalenia 4). Potem Final Control z tym samym ID R-CLAUDE-D5-FRONT-TEST-OOM-20261230 na claude-wip/d5-front-oom. Integracja i READY_FOR_DEPLOY dopiero po Final Control.
DEPLOY/PUSH: NIE WYKONANO

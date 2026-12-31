# 13-final-control-r1 — R-CLAUDE-D5-STRAZNIK-HARNESS-PETLA-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-STRAZNIK-HARNESS-PETLA-20261231
GOAL: Poz. 128: harnessy ui2c/3b/3c/3d biegną pętlą w frontend-v2.yml, a były na liście wyjątków; strażnik check-dom-harness-ci.mjs ma widzieć wywołanie z pętli, wyjątki tylko dla harnessów faktycznie poza CI.
ZMIANY/COMMIT: Stan oceniany: 3e5ff9476a6e280430b67bc6f0a9c42034e4f5fe (gałąź claude-wip/d5-petla). Zakres względem bazy e1fd0a42ab (merge-base = e1fd0a42ab): 6 plików, +195/-6, wszystkie w allowliście (src-tauri/frontend-v2/tools/** i katalog runu). Commity: c319a164de, 03180a0117, 3e5ff9476a. `git diff --check` czysty. Ta sesja nie zmieniła kodu i nie commitowała.
TESTY: zob. tabelę kryteriów poniżej.
BLOKADY: brak blokad dla tego tematu. Brak zmian w gra/. Brak deployu i pusha. Poz. 128 w dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md nie jest zaktualizowana (plik poza allowlistą; zamknięcie pozycji przy integracji).
RUNDY: 1/10
NASTĘPNY KROK: integracja orkiestratora (READY_FOR_DEPLOY po integracji); bez zmian kodu w tej rundzie.
DEPLOY/PUSH: NIE WYKONANO

## Tabela kryteriów końca (K1–K3, stan 3e5ff9476a)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: strażnik rozpoznaje wywołanie w pętli | `node tools/check-dom-harness-ci.mjs --list` → `ok; harness files reached from CI: 37; run-*.mjs outside CI with an entry: 40`, exit 0. Pętla w frontend-v2.yml (linie 356–361, `for h in run-repin-ui2c run-repin-ui3b run-repin-ui3c run-repin-ui3d`, `node "tools/dom-harness/$h.mjs"`) daje pokrycie czterech harnessów. | spełnione |
| K1: test z mutacją | Test w repo: `node --test tools/check-dom-harness-ci.test.mjs` → 22/22 pass, w tym `a workflow loop that runs the harness by its loop variable is CI coverage`, `a workflow loop whose body does not run...`, `a loop quoted in a YAML comment line is not coverage`, `real repo: the repin harnesses ... must be covered by CI`. Mutacja niezależna (wykonana tutaj na kopii danych wejściowych, bez zapisu do repo): (A) `node "tools/dom-harness/$h.mjs"` zamienione na `echo` → 4 harnessy uncovered, 4 błędy; (C) pętla usunięta → 4 uncovered, 4 błędy. Oba przypadki wykryte. | spełnione |
| K2: wyjątki tylko dla faktycznie poza CI | Usunięte wpisy ui2c, ui3b, ui3c, ui3d (`git diff e1fd0a42ab..HEAD -- .../dom-harness-ci-exceptions.json`, -4 linie). Guard: 0 błędów „stale exception” i 0 „not run by CI without entry”; 40 pozostałych wpisów to pliki nieuruchamiane przez żaden korzeń CI (lista z `--list`). | spełnione |
| K3: tools/*.test.mjs | `node --test tools/check-dom-harness-ci.test.mjs` → pass 22, fail 0. `node --test tools/check-frontend-ci-paths.test.mjs` → pass 11, fail 0. `node --test tools/i18n/check-new-code-en.test.mjs` → pass 122, fail 0. | spełnione |
| K3: actionlint | `actionlint .github/workflows/frontend-v2.yml` → exit 0, bez komunikatów. | spełnione |
| K3: git diff --check | `git diff --check e1fd0a42ab..HEAD` → exit 0, bez wyjścia. | spełnione |
| K3: check-new-code-en | `node tools/i18n/check-new-code-en.mjs --mode error --base e1fd0a42ab` → `0 hit(s); 0 warning(s); 89 in-scope added line(s) in 2 file(s) checked`, exit 0. | spełnione |

Kryteriów niemierzalnych nie ma.

## Orzeczenie per zarzut

Zarzuty nie miały odpowiedzi autora; każdy liczy się jako PRZYJMUJĘ (§3c pkt 2). Oceniono każdą tezę na faktycznym stanie.

1. Luka echo w FOR_LOOP_RE (check-dom-harness-ci.mjs:24-26). Teza po części prawdziwa. Sam `echo "tools/dom-harness/$h.mjs"` nie jest liczony jako uruchomienie (test 'a loop that only echoes...' i mutacja A). Luka istnieje dla `echo node "tools/dom-harness/$h.mjs"`: w mutacji B pętla nadal daje 0 niepokrytych harnessów, czyli wpis jest błędnie liczony jako pokrycie. Ta sama klasa co DIRECT_RE (linia 103), która dla dowolnej wzmianki w niekomentowanej linii też liczy pokrycie. Ryzyko dotyczy wyłącznie celowego obejścia strażnika, nie zwykłej pomyłki; cztery harnessy z pętli są faktycznie uruchamiane. Orzeczenie: ODDAL dla tego tematu (nie blokuje integracji; kandydat na osobny temat utwardzenia).
2. Filtr komentarzy (linia 93). Teza fałszywa: filtr nie usuwa tylko pełnych linii. Linia 97 usuwa linie zaczynające się od `#`, a linia 98 (`replace(/\s#.*$/, '')`) usuwa też końcowe komentarze ` # ...`. Potwierdza to test 'a file name only in a trailing YAML comment is not coverage' (pass). Orzeczenie: ODDAL (teza nieprawdziwa, kod poprawny).
3. Wymóg `;` przed `do` (linia 26). Teza zgodna z wyrażeniem regularnym: `;\s*do` wymaga średnika, więc pętla bez `;` nie jest rozpoznana. To błąd w kierunku bezpiecznym (fałszywy brak pokrycia, nie fałszywe pokrycie). Pętle w repo mają `;`, pętla repin (linia 356) przechodzi. Orzeczenie: ODDAL (kierunek bezpieczny, bez zmiany).
4. Trailer Co-Authored-By w c319a164de. Zweryfikowane: `git show -s --format=%B c319a164de` zawiera `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`, zgodnie z bieżącą regułą atrybucji. Te same trailery są w 03180a0117 i 3e5ff9476a. Orzeczenie: ODDAL (zgodne, bez zmian).
5. Poz. 128 w ZADANIA-DZIALOW.md nie zaktualizowana. Teza zgodna z faktami: plik nie występuje w `git diff e1fd0a42ab..HEAD`, a allowlista tematu obejmuje tylko tools/** i katalog runu. Orzeczenie: ODDAL dla tego tematu; aktualizacja pozycji należy do integracji orkiestratora.

Ustalenia wymagające poprawki przed integracją: brak. Kod strażnika, pętla w workflow i usunięte wyjątki spełniają K1–K3.

## Uwagi nieblokujące

- Luka z pkt 1 (`echo node "tools/dom-harness/$h.mjs"` liczone jako uruchomienie) jest warta osobnego tematu; nie wpływa na obecne cztery harnessy.
- Brak testu synthetic dla przypadku `echo node ...` w pętli; dodanie go wraz z poprawką w przyszłym temacie.

## Notatki procesowe

- Worktree przeglądu /tmp/claude-0/s/978716030049/scratchpad/fc-K-HARNESS-PETLA-20261231-r1 (detached, 3e5ff9476a) usunięty po pomiarach. Plik roboczy mutacji usunięty.
- Nie uruchamiano cargo, natywnej aplikacji Tauri ani npm ci (strażnik i testy działają na builtinach Node).
- Raport zapisano w katalogu runu w /home/user/The-Game (checkout główny, detached 5aa0efdb94); plik nieśledzony, nie został scommitowany.

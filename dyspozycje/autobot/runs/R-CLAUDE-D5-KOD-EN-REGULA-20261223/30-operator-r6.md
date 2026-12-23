# OPERATOR R6: R-CLAUDE-D5-KOD-EN-REGULA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-REGULA-20261223
GOAL: lint wykrywa polskie znaki w nowo dodanych liniach kodu i działa w CI w trybie warn, nie blokując istniejącego kodu. Runda 6: usunięcie błędu CI „Cannot create a string longer than 0x1fffffe8 characters” (run 51341238541, krok „Lint added lines (warn mode)”).
ZMIANY/COMMIT:
- tools/i18n/check-new-code-en.mjs (zmiana): zakres przez pathspec git, partnerzy przemianowań, diff do pliku czytany po kawałkach, wybór bazy dla zerowego base z kandydatami, jednolite błędy (exit 2).
- tools/i18n/check-new-code-en.test.mjs (zmiana): 9 nowych testów (R6-1, R6-2, R6-3).
- .github/workflows/code-language.yml (zmiana): `--base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*'` i `--own-branch` (z `github.head_ref || github.ref_name`). Istniejących workflow nie dotyczy.
- dyspozycje/autobot/runs/R-CLAUDE-D5-KOD-EN-REGULA-20261223/30-operator-r6.md (nowy, ten raport).
- Baza tematu 2257fd2940f50cf5e435200d6b585de2d02ab6ac bez zmian. Poprzedni HEAD: 0fd3614f3. Commit tej rundy: pełny SHA w polu `commit` wyniku (HEAD gałęzi claude-wip/d5-kod-en-regula po commicie). Gra/ nietknięta. Żadnego git add -A.
TESTY:
- `node --test tools/i18n/check-new-code-en.test.mjs`: 57/57 pass (48 dotychczasowych bez zmian + 9 nowych).
- actionlint .github/workflows/code-language.yml: rc 0.
- git diff --check: rc 0.
- Samo-kontrola nowego skryptu na zmianie tej rundy: tymczasowy obiekt commita a19e6e684 (gałąź nie ruszona), zakres 0fd3614f3..a19e6e684 (rodzic a19e6e684 = 0fd3614f3), tryb error: rc 0, 0 trafień, 528 linii dodanych w 3 plikach, moved 78. Ten sam obiekt względem bazy tematu 2257fd29 daje 1527 linii, moved 0 (sprawdzone w obronie R6, finding 1).
- Odtworzenie błędu CI (stary skrypt, to samo wywołanie): rc 1, `Error: Cannot create a string longer than 0x1fffffe8 characters` w git() przy spawnSync stdout. Czas 10,45 s wall, 6,08 s user, maxRSS 2 144 360 KB.
- Ten sam wywołanie na nowym skrypcie: rc 0, 2,54 s wall, 1,62 s user, 0,15 s sys, maxRSS 145 268 KB (warunki: maszyna współdzielona z innymi tematami; jeden pomiar).
- Mutacje (na kopii skryptu, cofane przez kopię, cmp OK):
  - M2 pominięty ogon pliku diff: 1 czerwony.
  - M3 najdalszy kandydat zamiast najbliższego: 3 czerwone.
  - M4 własna gałąź dopuszczona jako kandydat: 1 czerwony.
  - M5 runCli rzuca surowy błąd zamiast exit 2: 5 czerwonych.
  - M6 brak mapowania ERR_STRING_TOO_LONG: 1 czerwony.
  - M7 bez partnerów przemianowań: 2 czerwone.
  - M8 odwrócony remis (przed dopisaniem testu remisu przeżywał; po dopisaniu: 1 czerwony).
  - M1 bez pathspec git: testy zielone. Wynik z definicji ten sam, zmienia się tylko rozmiar diffu. Efekt sprawdzony pomiarem (błąd CI i 2,1 GB vs 145 MB) oraz parytetem poniżej.
- Parytet ze starym skryptem (nie dotyczy zerowej bazy): 320/320 commitów identycznych (trafienia, moved, in-scope, web, allowed, scanned). Zestaw: 300 ostatnich commitów wip dotykających rust-port/src-tauri/tools/.github oraz 20 commitów z przemianowaniami z historii wip (w tym 04e786472).

BLOKADY: brak technicznych.
Otwarte (notatki, nie blokują tej rundy):
- CI na GitHubie nie uruchomione (brak push, zgodnie z dispatchem). Odtworzenie lokalne tym samym wywołaniem, na pełnym klonie. Nowy run wymaga push i rerunu przez właściciela.
- Ustalenie 3 FC (fetch-depth 0 przy timeout-minutes 5) nie zmienione, poza zakresem R6. Pełny klon .git ma 2,1 GB, checkout na runnerze nie zmierzony.
- Kandydaci obejmują tylko wzorzec `rust-port-wip/civ3-*`. Nowa gałąź odgałęziona od innej gałęzi dostanie domyślną gałąź jako bazę: więcej szumu, nie błąd.

RUNDY: 6/5. Runda 6 jako jawny wyjątek od limitu (DOPISEK 2026-12-23 13:35 UTC, decyzja orkiestratora). To ostatnia runda; kolejna wymaga nowej decyzji.
NASTĘPNY KROK: Evaluator r6 (ten sam ID), potem Final Control r6. Integracja i READY_FOR_DEPLOY wyłącznie przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

## 1. Odtworzenie błędu CI (przed poprawką, R6 pkt 1)

- Pełny klon w scratchpad/kod-en-full (`git clone --no-checkout`, nie płytki). Gałąź tematu 1814556a0 dociągnięta z lokalnej claude-wip/d5-kod-en-regula, bo `ls-remote` nie pokazuje jej na origin.
- Wywołanie jak w workflow: `--mode warn --base 0000…0 --fallback-base origin/main --default-branch origin/main --head 1814556a0`.
- origin/main od czasu runu CI przesunął się (dziś 0168941e3). Mechanizm jest ten sam, liczby nie są identyczne z runem 51341238541.
- Diff zakresu origin/main..1814556a0 w pełnej, nieograniczonej postaci przekracza limit łańcucha V8 (512 MiB znaków). Stąd błąd w git().

## 2. R6-1: diff ograniczony w git i czytany strumieniowo

- Pathspec: 4 katalogi × 7 rozszerzeń jako `:(glob)` (SCOPE_PATHSPECS). Wykluczenia (locales/, fixtures, pinned, gra/, docs/) nadal stosuje JS.
- Partnerzy przemianowań: git wykrywa przemianowanie tylko, gdy obie ścieżki są w diffie. Dlatego lista name-status całego zakresu (-z) znajduje przemianowania przecinające granicę zakresu, a obie ścieżki takiej pary wchodzą do pathspec (`:(literal)`). Bez tego przeniesienie z poza zakresu zmieniłoby wynik: w historii wip jest jeden taki przypadek, 04e786472 (`tests/bridge_contract.rs` → `rust-port/engine/tests/bridge_contract.rs`, R061). Niezmienione linie 178 i 181 stałyby się trafieniami; znalezione analizą historii przed commitem. Teraz wynik jest identyczny z dotychczasowym (parytet 320/320).
- Diff zapisywany do pliku tymczasowego (`git diff --output`, katalog z mkdtemp, sprzątany w finally). Czytany po 1 MiB (`forEachLine`), dzielony na bajt 0x0A przed dekodowaniem, więc znaki wielobajtowe na granicy kawałka są poprawne (test z rozmiarami kawałka 1…1024).
- Dwa przebiegi po pliku: (1) usunięte linie w zakresie, (2) dodane linie i klasyfikacja. Parser `createDiffParser` ma semantykę dotychczasowego `parseUnifiedDiff` (który nadal istnieje, na tym samym parserze).
- Rozmiar diffu z pathspec dla origin/main..1814556a0: około 25 MB, zamiast ponad 512 MiB.
- Wynik bez kandydatów (sama zerowa baza z fallbackiem): rc 0, 19 782 trafienia w 787 807 liniach dodanych w 2035 plikach. To wynik zakresu „cała gałąź względem main”, a nie wynik do raportowania. Dlatego R6-2.

## 3. R6-2: baza dla nowej gałęzi = najbliższy kandydat

- Kandydaci: domyślna gałąź (zawsze) oraz `refs/remotes/origin/rust-port-wip/civ3-*` (workflow). `--own-branch` (w CI `github.head_ref || github.ref_name`) wyklucza własną gałąź. Kandydat równy HEAD jest pomijany. Brak kandydatów → domyślna gałąź.
- Wybór: najmniej commitów od merge-base(kandydat, HEAD) do HEAD. Remis: domyślna gałąź, potem kolejność nazw. Notatka pokazuje wszystkie wyniki.
- Pomiar na 1814556a0: origin/main = 3773 commity (merge-base a61337844); origin/rust-port-wip/civ3-claude-20261220 = 17 commitów (merge-base 2257fd294, czyli baza tematu).
- Wybrana baza: `refs/remotes/origin/rust-port-wip/civ3-claude-20261220`.
- Wynik na head 1814556a0 (stan kodu przed commitem R6): rc 0, 0 trafień, 1121 linii dodanych w 3 plikach tematu (skrypt, test, workflow), moved 0. Czas 0,29 s wall, 48 MB maxRSS. Na head 2efcc5f0c (commit tej rundy) to samo wywołanie daje 1527 linii w 3 plikach (741 + 715 + 71 = 1527, wszystkie pliki nowe względem bazy), 0 trafień, moved 0 (sprawdzone w obronie R6, finding 1).
- Testy: wybór najbliższego kandydata; fallback wygrywa, gdy jest bliżej; remis → fallback; własna gałąź nie jest kandydatem (bez `--own-branch` wybrałaby ją).

## 4. R6-3: błędy zawsze jako LintError, exit 2

- `toLintError`: ERR_STRING_TOO_LONG → „the diff is too large to process in one piece …”; bufor → „git output exceeded the buffer size …”; inne → „unexpected failure: …”. Używają go forEachLine, makeWorkDir, git() i runCli.
- runCli zwraca zawsze exit 2 i jedną linię na stderr. Brak stack trace.
- Dowody: (a) `TMPDIR=/nonexistent` → rc 2, `error: cannot create a temporary directory for the diff in /nonexistent: ENOENT …` (test CLI, jedna linia). (b) zła baza → rc 2, `error: base "…" is not a commit in this clone; …`.

## 5. Zmiany zachowania względem R5

- Wynik na dotychczasowych zakresach bez zerowej bazy: identyczny (parytet 320/320).
- Przemianowania powyżej domyślnego limitu git (1000 plików): pathspec sam w sobie tego nie załatwia, bo lista przemianowań całego zakresu też podlega limitowi. Poprawka obrony R6 (finding 3): lista przemianowań i diff używają `-l20000` (RENAME_LIMIT). Na zakresie a61337844..1814556a0 (pełny klon) przed poprawką git zgłaszał `gra/src/ui/armyStackLabel.ts` → `src-tauri/frontend-v2/src/ui/armyStackLabel.ts` jako D+A i skrypt dawał 13 trafień w tym pliku, w tym 9 linii niezmienionych (przeniesionych); po poprawce R052 i 4 trafienia, wszystkie w zmienionych liniach. Powyżej 20000 plików git ostrzega na stderr, a skrypt dodaje notatkę `rename detection stopped`. Koszt: 26–33 s zamiast 1,4–1,7 s na tym samym zakresie (cały zakres wip względem main, nie zakres CI; pomiary obrony R6).
- Pamięć: mapa usuniętych linii rośnie z liczbą różnych usuniętych linii w zakresie. Zmierzono 145 MB dla diffu 25 MB. Najgorszy przypadek nie zmierzony.

## 6. K8 (uzupełnienie R6-4)

Różnica 725 linii = 246 (04e786472) + 479 (52d419e57), oba to zmiany nazw. Bez ponownych pomiarów historii.

## 7. Uwagi dla Evaluatora i Final Control

- Atrybucja commita: dispatch prosił o `Co-Authored-By: Claude <noreply@anthropic.com>`. Obowiązująca w tej sesji atrybucja wskazuje `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i linię Claude-Session. Użyto atrybucji sesji.
- Pełny klon w scratchpad/kod-en-full (2,1 GB) usunięto po weryfikacji, bo dysk jest wspólny. Dowody liczbowe pozostały w scratchpad/kod-en-r6 (runA2.txt, runB2.txt, repro-old.err, cmp-union.txt).
- Worktree tematu nie usunięty; cargo i npm nie dotyczą tej rundy; natywnej aplikacji nie uruchamiano.

## 8. Korekty po obronie R6 (finding 1, 2, 3, 4)

- Liczby w sekcjach 3 i TESTY są podpisane commitem lub obiektem (patrz wyżej). Wynik 1527 dotyczy 2efcc5f0c, wynik 1121 dotyczy 1814556a0.
- Zmiany kodu w obronie: pathspec wbudowany w `rangeDiffArgs` (test czerwienieje po usunięciu), `-l20000` w obu wywołaniach diffu, notatka przy niepełnym wykrywaniu przemianowań, `git()` mapuje ENOBUFS na komunikat bufora (test). Szczegóły i mutacje: `32-obrona-r6.md`.

# EVALUATOR R6: R-CLAUDE-D5-KOD-EN-REGULA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-REGULA-20261223
GOAL: lint wykrywa polskie znaki w nowo dodanych liniach kodu i działa w CI w trybie warn, nie blokując istniejącego kodu. Runda 6: ocena usunięcia błędu CI „Cannot create a string longer than 0x1fffffe8 characters” (R6-1 do R6-4) na commicie 2efcc5f0c6e6ff4f8a4006971fa80dced8ee864b.
ZMIANY/COMMIT: ocena commita 2efcc5f0c6e6ff4f8a4006971fa80dced8ee864b (gałąź claude-wip/d5-kod-en-regula). Nie zmieniano kodu, nic nie commitowano.
- Zakres diffu względem bazy 2257fd2940f50cf5e435200d6b585de2d02ab6ac: 40 plików, wszystkie typu A (dodane), zero zmodyfikowanych i usuniętych. Poza katalogiem runs/ tematu są tylko trzy pliki allowlisty: `tools/i18n/check-new-code-en.mjs` (741 linii), `tools/i18n/check-new-code-en.test.mjs` (715), `.github/workflows/code-language.yml` (71). Gra/ nietknięta. Allowlista spełniona.
- `git diff --check` (baza..HEAD): rc 0.
- Worktree oceniający (świeży, detached na 2efcc5f0c) usunięty po ocenie. Pliki tymczasowe w scratchpad usunięte.

TESTY:
- `node --test tools/i18n/check-new-code-en.test.mjs` w świeżym worktree: 57/57 pass, 0 fail (Node v22.24.0). Testy ustawiają własną tożsamość git (`user.name=Test`), więc działają na runnerze CI bez konfiguracji.
- `actionlint .github/workflows/code-language.yml`: rc 0.
- Odtworzenie wywołania CI na historii lokalnej: płytki klon, nie pełny, więc wywołania z zerową bazą i fallbackiem origin/main nie da się odtworzyć dosłownie (brak merge-base origin/main z HEAD). Wynik zamiast tego:
  - Wywołanie CI-podobne (baza zerowa, `--fallback-base origin/main`, `--default-branch origin/main`, `--base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*'`, `--own-branch claude-wip/d5-kod-en-regula`, head 2efcc5f0c): rc 0. Wybrana baza: `refs/remotes/origin/rust-port-wip/civ3-claude-20261220` (tip 50d5dcc2c, merge-base 2257fd29, 17 commitów). Wynik: 0 trafień, 1527 linii dodanych w 3 plikach, moved 0, web 0, allowed 0.
  - To samo bez `--default-branch` oraz z jawną bazą 50d5dcc2c: ten sam wynik (1527 / 0 / moved 0).
  - Zakres z jawną bazą 2257fd29 w trybie error: rc 0, 0 trafień, 1527 linii.
- Błąd CI, mechanizm: pełny diff `git diff --unified=0 -M a61337844 1814556a0` (zakres „cała gałąź względem main”) ma 1 244 059 497 bytes (ponad limit 0x1fffffe8 znaków V8). Diff z pathspec SCOPE_PATHSPECS dla tego samego zakresu: 35 600 353 bytes. Potwierdza R6-1. Dosłownego odtworzenia błędu w starym skrypcie nie wykonano (lokalny klon płytki, brak merge-base), liczby operatora nie są podważane co do mechanizmu.
- Strumieniowy odczyt dużego diffu (synteza): repo z jednym plikiem dającym diff 133 MB (1 500 001 linii dodanych, w tym jedna linia z polskim komentarzem). Nowy skrypt: rc 0, 1 trafienie we właściwej linii (1500001), 2,7 s wall, 1,9 s user. Odczyt kawałkami działa.
- Sprawdzenie przemianowań ponad limit (patrz finding 3): dla zakresu a61337844..1814556a0 `git diff --name-status -M` z domyślnym renameLimit zgłasza 7 przemianowań z gra/ do src-tauri/ jako D+A (np. `gra/src/ui/armyStackLabel.ts` → `src-tauri/frontend-v2/src/ui/armyStackLabel.ts` przy wyłączonym limicie to R052, domyślnie D + A). Zrzucono dodane linie tego pliku w zawężonym diffie: 20 dodanych linii, 13 z polskimi znakami.
- Sprawdzenie `spawnSync` przy maxBuffer: błąd ma `code: ENOBUFS`, `message: "spawnSync git ENOBUFS"` (finding 4).
- Mutacje z raportu operatora (M2–M8): nie powtarzano pełnego zestawu. Przegląd kodu i testów: testy R6-2 (wybór najbliższego kandydata, fallback bliżej, remis, własna gałąź poza kandydatami) i R6-3 (exit 2, jedna linia, brak stack trace) są na miejscu. Testy R6-1 nie zawierają testu na pathspec (finding 2).

BLOKADY: brak technicznych dla oceny. Otwarte, poza zakresem tej oceny:
- Brak runu CI na GitHubie (dispatch zakazuje push). Poprawka CI wymaga push i rerunu przez właściciela.
- Ryzyko czasowe: `fetch-depth: 0` na repo o rozmiarze ok. 2,1 GB przy `timeout-minutes: 5`. Czas checkoutu na runnerze nie został zmierzony. Operator to zaznacza. Nie blokuje R6, ale przekroczenie limitu daje czerwony job innego typu.
- Tylko wzorzec `rust-port-wip/civ3-*` jako kandydat. Nowa gałąź odgałęziona od innej gałęzi dostanie domyślną gałąź (więcej szumu, nie błąd). Zgodne z raportem operatora.

RUNDY: 6/6. Ostatnia runda z jawnym wyjątkiem (DOPISEK 2026-12-23 13:35 UTC). Kolejna wymaga nowej decyzji orkiestratora.

NASTĘPNY KROK: Final Control r6 na tym samym commicie. Ustalenia 1–4 do obrony (poprawki raportu i drobne poprawki kodu, bez zmiany zakresu R6). Integracja i READY_FOR_DEPLOY wyłącznie przez orkiestratora.

DEPLOY/PUSH: NIE WYKONANO

## Ustalenia (dla Obrony)

1. `dyspozycje/autobot/runs/R-CLAUDE-D5-KOD-EN-REGULA-20261223/30-operator-r6.md`, sekcja 3 (R6-2), „Wynik: rc 0, 0 trafień, 1121 linii dodanych w 3 plikach”: liczba nie zgadza się z commitem 2efcc5f0c. Na tym commicie wywołanie wybiera tę samą bazę i daje 1527 linii dodanych w 3 plikach (741 + 715 + 71 = 1527, całe pliki są nowe względem bazy). Oczekiwana poprawka: podać 1527 albo nazwać commit, na którym zmierzono 1121. Tak samo sekcja TESTY z „528 linii dodanych w 3 plikach” dla obiektu a19e6e684 (tymczasowy): podać SHA i sposób pomiaru albo usunąć. Nie zmieniać kodu, tylko raport.

2. `tools/i18n/check-new-code-en.test.mjs` (brak testu pathspec; mutacja M1 w raporcie operatora zostawia 57/57 zielone): dispatch wymaga testów R6-1 z mutacjami. Oczekiwana poprawka: dodać test, który czerwieni się po usunięciu ograniczenia pathspec w `lintRange` (`tools/i18n/check-new-code-en.mjs`, blok `git diff ... --output`, ok. linii 560–564; np. wyeksportowanie budowy argumentów diffu i asercja na `SCOPE_PATHSPECS`), albo jawnie zapisać w raporcie wyjątek od wymogu z dispatchu z uzasadnieniem.

3. `tools/i18n/check-new-code-en.mjs`, `renamePartnerPathspecs` (ok. linii 439–440) i blok `diff -M` (ok. linii 561–564): lista `--name-status` obejmuje cały zakres bez pathspec, więc przy przekroczeniu `renameLimit` git pomija dokładne wykrywanie przemianowań (ostrzeżenie na stderr, ignorowane przez skrypt). Zweryfikowano na historii: `gra/src/ui/armyStackLabel.ts` → `src-tauri/frontend-v2/src/ui/armyStackLabel.ts` (i sześć innych) to D+A zamiast R, a plik zawiera polskie znaki, więc skrypt zgłosiłby ok. 13 fałszywych trafień w trybie warn. Defekt istniał przed R6 (stary skrypt też używał pełnego diffu), więc klasa: pre_existing. Raport operatora (sekcja 5) twierdzi, że przemianowania „są wykrywane dokładnie” przy przekroczeniu limitu. To nieprawda dla listy partnerów. Oczekiwana poprawka: albo podnieść limit dla obu wywołań (`-l<N>` lub `-c diff.renameLimit=<N>`, koszt czasu O(N×M) do zmierzenia), albo przechwycić stderr z komunikatem „exhaustive rename detection was skipped” i dodać notatkę do wyniku, a w raporcie skorygować zdanie w sekcji 5.

4. `tools/i18n/check-new-code-en.mjs`, funkcja `git()` (ok. linii 320–322) i `toLintError` (ok. linii 308–309): `spawnSync` przy przekroczeniu `maxBuffer` ustawia `result.error` z kodem `ENOBUFS`, a `git()` zamienia to na `LintError("cannot run git <cmd>: spawnSync git ENOBUFS")` zanim zadziała `toLintError`. Mapowanie „git output exceeded the buffer size” jest więc nieosiągalne dla wyjścia git. Exit 2 i jedna linia są zachowane, ale komunikat R6-3 nie jest tym zaprojektowanym. Oczekiwana poprawka: w `git()` rozpoznać `result.error.code` w `ENOBUFS` i `ERR_CHILD_PROCESS_STDIO_MAXBUFFER` i zwrócić komunikat bufora; dodać test (wymuszenie małego `maxBuffer` nie jest dostępne z zewnątrz, więc test może wywołać `git()` przez eksport albo przez sztuczny duży stdout w tymczasowym repo).

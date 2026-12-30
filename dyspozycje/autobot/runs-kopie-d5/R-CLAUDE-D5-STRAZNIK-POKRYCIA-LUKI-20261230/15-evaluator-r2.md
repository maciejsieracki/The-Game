# 15-evaluator-r2 — R-CLAUDE-D5-STRAZNIK-POKRYCIA-LUKI-20261230

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-STRAZNIK-POKRYCIA-LUKI-20261230
GOAL: Krok, którego porażka nie czerwieni CI, nie liczy się jako pokrycie fmt, Clippy ani testów.
ZMIANY/COMMIT: oceniany commit 10fec2b72b1fa1cf45742885f77f1a049fbbfe5e (gałąź claude-wip/d5-straznik-luki). Diff względem bazy 57157e176f: 6 plików, wszystkie w allowliście (tools/rust-lint-coverage.mjs, tools/rust-lint-coverage.test.mjs, katalog runu: 00-dispatch.md, 10-operator-r1.md, 11-pomiar-po-obrona.txt, 12-obrona-r1.md). Brak zmian w workflow, gra/ i innych plikach. Ocena w świeżym worktree: /tmp/claude-0/s/978716030049/scratchpad/eval-K-POKRYCIA-LUKI-20261230-r2 (usunięty po ocenie).

TESTY:
- node --test tools/rust-lint-coverage.test.mjs: 214/214 zielone.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 663/663 zielone, rc=0.
- node tools/rust-lint-coverage.mjs --root . (repo, rc=0): fmt/clippy pokryte 7, wyjątek spike-gpu-embed (z powodem), brak 0, nieaktualne 0; testy covered=6, wyjątek=1, brak=0; bypass total: 0.
- actionlint 1.7.12 na .github/workflows/*.yml: rc=0.
- node tools/i18n/check-new-code-en.mjs --base 57157e176f7af333d45f2812c66a6dd808360f3a --head HEAD: 0 trafień, 0 ostrzeżeń, 680 linii dodanych, rc=0. Nowe komentarze w kodzie są po angielsku; polskie linie w pliku pochodzą z bazy.
- git diff --check 57157e176f..HEAD: czysto, rc=0.
- Sondy własne (skrypt w scratchpad/eval-probe-r2/probe.mjs i probe2.mjs, na tym samym commicie) oraz wykonanie bash z fałszywym cargo (exit 1) potwierdzają dwa bypassy opisane niżej.
- Cargo nie uruchamiano (dispatch: „Cargo niepotrzebne”).

BLOKADY: brak blokad środowiskowych. Dwa ustalenia (niżej) to defekty strażnika w zakresie tematu.

ZNALEZIONE USTALENIA:
1. [ważne] tools/rust-lint-coverage.mjs:295-312 (reguła `reason` w analyzeJob) oraz :74 (BEFORE_CHAIN). Strażnik nie wykrywa `&&` ZA poleceniem cargo, gdy w tym samym kroku jest późniejsza komenda, przy errexit (domyślna powłoka Linux `bash -e {0}`). Próbka: krok `run: |` z liniami `cargo test && echo ok` oraz `echo done`. Strażnik: covered, bypass=0. Zweryfikowane w bash: przy nieudanym cargo krok kończy się kodem 0 (`echo done` wykonuje się, CI zielone). Oczekiwana poprawka: dodać powód dla `&&` (lub `||`, już łapane) za poleceniem, gdy `laterCommand` jest prawdziwe, np. 'a && list after the command: the failure skips the rest and a later command passes the step'. Dodać do BYPASS_FORMS w tools/rust-lint-coverage.test.mjs formę `cmd: (c) => \`${c} && echo ok\``, `post: 'echo done'` (dziś w CONTROL_FORMS jest tylko wersja z && jako ostatnia komenda, która jest poprawnie pokryta, więc luka nie została przetestowana).

2. [ważne] tools/rust-lint-coverage.mjs:243 (`windowsRunner = /windows/i.test(runsOn)`) oraz :375 (shellHasErrexit bez shell, bez Windows). Gdy runs-on jest wyrażeniem, np. `runs-on: ${{ matrix.os }}`, strażnik zakłada Linux, czyli errexit. Na nodze Windows domyślna powłoka pwsh nie ma errexit dla poleceń natywnych, więc `cargo test` z `echo done` po nim przechodzi. Próbka: `runs-on: windows-latest` daje bypass=1 (poprawnie), `runs-on: ${{ matrix.os }}` z tym samym krokiem daje bypass=0 (luka). Dziś żaden workflow w repo nie używa runs-on z wyrażeniem, więc obecny przebieg jest zielony. Oczekiwana poprawka: gdy runs-on zawiera `${{` i krok nie ma jawnego shell, traktować zadanie jako możliwie Windows (bez errexit), albo zgłaszać je jako bypass; dodać test z matrix.os oraz kontrolę dla jawnego `shell: bash -e {0}` i mutację na prawdziwym workflow.

3. [nit, nie blokuje] tools/rust-lint-coverage.mjs:66-70 (PIPE w regule 10). Pipe w cytowanym argumencie, np. `cargo test -- --skip "a|b"`, jest traktowany jak potok i daje fałszywy alarm (bypass=1 przy braku pipefail). To konserwatywny fałszywy alarm, nie przepuszcza bypassu. Można pominąć znaki w cudzysłowach.

4. [informacja, udokumentowany limit, bez poprawki wymaganej] Wyrażenia if: innego kształtu niż literalne (np. `if: ${{ github.event_name == 'never' }}`) nie są wykrywane (bypass=0). Limit jest opisany w nagłówku, linie 224-226. Nie wymaga zmiany w tej rundzie, ale wpis w rejestrze jest uczciwy.

Co zostało zmierzone i działa: continue-on-error (krok, job, dash-line, job po steps), if: false/0/''/null/failure()/cancelled() w obu miejscach, || / ; true / set +e / ! cargo / ! ( ... ) / & w tle / potok bez pipefail / if-warunek w jednej linii i w osobnej linii / shell bash {0} i sh {0} i pwsh z echo po cargo. Wszystkie te formy mają test w BYPASS_FORMS (jedna forma na trzy rodzaje poleceń) i mutację na prawdziwym rust-lint.yml. Kontrole (CONTROL_FORMS) nie dają fałszywych alarmów na obecnych workflow.

RUNDY: 2/5. Ocena tej rundy: wynik FAIL (dwa defekty w zakresie tematu). Raport rundy 1 jest w 11-evaluator-r1.md (nie analizowano go w tej ocenie; ocena oparta wyłącznie na commicie 10fec2b72b i jego sondach).
DECYZJA WYMAGANA: nie.

NASTĘPNY KROK: runda 3 — Operator poprawia ustalenia 1 i 2 w tools/rust-lint-coverage.mjs i tools/rust-lint-coverage.test.mjs (ten sam TEMAT i gałąź, bez zmian poza allowlistą), potem Evaluator i Final Control. Nie wymaga decyzji właściciela.

DEPLOY/PUSH: NIE WYKONANO

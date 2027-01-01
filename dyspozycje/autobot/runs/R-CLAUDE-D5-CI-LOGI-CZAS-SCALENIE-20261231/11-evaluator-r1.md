# 11-evaluator-r1 — R-CLAUDE-D5-CI-LOGI-CZAS-SCALENIE-20261231

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-LOGI-CZAS-SCALENIE-20261231
GOAL: scalić -fc (logi testów, 1072f86eeb) z czasem silnika (baza a325efa147, joby linux-slow i windows-slow) w .github/workflows/rust-engine.yml bez konfliktu, bez zmiany zbioru poleceń.
ZMIANY/COMMIT: oceniany commit 0cef9e834f (gałąź claude-wip/d5-logiczas), merge --no-ff; parenty 06d6f097f3 (dispatch czasu) i 1072f86eeb (-fc). Diff względem bazy a325efa147: 24 pliki, wszystkie w allowliście (.github/**, tools/**, katalogi runów). Brak zmian w gra/ i rust-port/ względem bazy. Ocena tylko odczytowa: nic nie poprawiono, nic nie commitowano.
TESTY (wykonane we własnym worktree eval-I-CZAS-SCALENIE-20261231-r1 w 0cef9e834f, usunięty po ocenie):
- K1: `git merge-base --is-ancestor 1072f86eeb 0cef9e834f` = tak; merge z dwoma parentami. OK.
- K2: `node tools/ci-logi-guard.mjs` rc=0 (14 workflowów, 34 joby). Joby linux-slow i windows-slow: polecenia testów przez run-logged.sh (engine-slow-linux; windows-slow z `shell: bash`); krok upload "Test logs (only on failure)" ostatnim krokiem obu jobów. OK.
- K3: `actionlint .github/workflows/*.yml` rc=0; wszystkie 25 `tools/*.test.mjs` przechodzą (`node --test`), `tools/clean-test-binaries.test.sh` rc=0; `tools/rust-testy-po-lint.mjs` 0 naruszeń (34 joby, 12 kroków testowych po lincie); `tools/ci-persist-credentials.mjs` 0 naruszeń; `tools/workflows-sha-pin.mjs`, `workflows-node24.mjs`, `rust-lint-coverage.mjs` rc=0; `cargo test --locked --test suite_guard` 36/36 zielone (CARGO_TARGET_DIR prywatny, usunięty).
  NIEZGODNE: "zbiór poleceń cargo taki sam jak na gałęzi czas" — NIE SPEŁNIONE (patrz ustalenie 1). Porównanie znormalizowanych linii `run:` cargo/node/actionlint: baza czasu a325efa ma 19 linii, merge 0cef ma 23; nadwyżka to dokładnie 2× `cargo test --locked --test suite_slow --test p6_d4_relief_seeds --no-fail-fast` i 2× `cargo clippy --locked --test suite_slow --test p6_d4_relief_seeds -- -D warnings`.
  Liczby sprawdzeń bramki-przed-push nie policzono osobno; test tools/bramki-przed-push.test.mjs przechodzi, ale jego asercja K2-wrapper (finding 2) utrwala zduplikowane polecenia.
- K4: `git merge-tree --write-tree 0cef9e834f origin/rust-port-wip/civ3-claude-20261220` rc=0 (bez konfliktów). Origin pobrany (fetch 2aed559019).
BLOKADY: brak (poza naprawą wymienioną niżej).
RUNDY: 1/10; ostatni werdykt: FAIL; decyzja właściciela niewymagana.
NASTĘPNY KROK: Operator r2 (ten sam ID, ta sama gałąź) usuwa duplikaty z jobów głównych i poprawia testy/strażnik wg ustaleń 1–4; potem Evaluator r2 i Obrona.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

1. .github/workflows/rust-engine.yml:103-120 (job `linux`, krok "Slow engine targets" l.111 `run-logged.sh engine-slow cargo test ... suite_slow p6_d4_relief_seeds`, krok "Clippy (slow targets)" l.118-120) oraz :262-278 (job `windows`, krok "Slow engine targets" l.269 i "Clippy (slow targets)" l.276-278): te kroki pochodzą z -fc (1072f86eeb) i nie zostały usunięte po scaleniu z jobami `linux-slow` (l.302-359) i `windows-slow` (l.366-433), które wprowadził czas (baza a325efa147 ma slow tylko w tych jobach). Skutek: suite_slow i p6_d4_relief_seeds uruchamiają się dwa razy na każdym systemie (podwójny czas CI i podwójne logi), co łamie K3 (zbiór poleceń cargo ma być jak na gałęzi czas) i cel "scalenie bez konfliktu" w duchu czasu.
   Oczekiwana poprawka: usunąć z jobów `linux` i `windows` kroki "Slow engine targets" oraz "Clippy (slow targets)" (wraz z ich komentarzami), zostawiając główne kroki `--all-targets`, `Clippy`, benchmarki. Polecenia z owinięciem run-logged.sh w jobach linux-slow/windows-slow zostają bez zmian (K2 je już spełnia).

2. tools/bramki-przed-push.test.mjs (test "K2 wrapper (review r2, finding 1): the Windows job of rust-engine.yml keeps its 7 checks...", okolice l.711-722): asercja utrwala 7 poleceń w jobie `windows`, w tym dwa zduplikowane (`suite_slow` test i clippy). Po poprawce 1 job `windows` ma 5 poleceń (parity_suite, all-targets, clippy --all-targets, bench --no-run, bench run). Oczekiwana poprawka: zaktualizować listę oczekiwanych poleceń do 5 i zmienić nazwę testu, tak by nie mówiła o 7 checks.

3. rust-port/engine/tests/suite_guard.rs (funkcja `check`, okolice l.249-275): reguła "slow target in main step; slow targets run only in the slow step" (l.272) jest gated na `!slow_step`, a krok w jobie głównym nazywa się "Slow engine targets", więc jest traktowany jako slow step i duplikat przechodzi. Potwierdzone: `cargo test --locked --test suite_guard` na drzewie 0cef9e834f daje 36/36 zielone mimo ustalenia 1, czyli strażnik nie łapie tego, co deklaruje w komentarzu l.17-18. Oczekiwana poprawka: dodać asercję na prawdziwym drzewie (np. kroki słowa "slow" tylko w jobach z SLOW_JOBS, a żadne polecenie suite_slow/p6_d4_relief_seeds poza nimi), plus test fixture z takim krokiem w jobie `linux`/`windows`. Ta poprawka jest w allowliście (tests/suite_guard.rs).

4. .github/workflows/rust-engine.yml:299-301 i :360-362: komentarz "# Wolne cele (test = false ...)" jest zduplikowany (raz przed linux-slow, raz przed windows-slow, bez nagłówka jobu przy drugim), a w l.363-365 i l.431-433 są nadmiarowe puste linie. Bez wpływu na działanie (actionlint OK), ale to nieczysty merge. Oczekiwana poprawka: jeden komentarz na job, usunąć puste linie.

## Nieprzeniesione / poza zakresem tej rundy
- Bramki liczby sprawdzeń (K3, "nie traci żadnego polecenia") nie policzono osobno; po poprawce 1 należy porównać sumę poleceń wg bramki-przed-push z sumą obu gałęzi.
- Pomiar czasu CPU/wall (dispatch wspomina o równoległych tematach) nie był wymagany dla bramek K1–K4 i nie wykonywano go.

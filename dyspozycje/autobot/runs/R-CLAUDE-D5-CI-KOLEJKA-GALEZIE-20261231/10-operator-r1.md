STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-KOLEJKA-GALEZIE-20261231
GOAL: Poz. 186 (zgoda orkiestratora): push na gałęziach rust-port-wip/claude-* nie uruchamia pełnego CI. CI na rust-port-wip/civ3-claude-20261220 bez zmian; każdy workflow da się uruchomić ręcznie (workflow_dispatch).
ZMIANY/COMMIT: commit bc75adce644ffa2095bfd5ea031913e72679b398 na gałęzi claude-wip/d5-kgal (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-kgal, baza 7a578196ce, dispatch cfd153a055). Allowlista zachowana: .github/workflows/** (13 plików), tools/ci-wyzwalacze.mjs, tools/ci-wyzwalacze.test.mjs. Poza allowlistą nic nie zmieniono (gra/ nietknięte, bez pusha, bez PR). Katalog runu: 10-operator-r1.md zapisany w worktree, nie commitowany (żeby raport nie odwoływał się do własnego SHA). `git diff --check` czysty, `git add` konkretnych plików.

## Pomiar PRZED (K1, triggery plik:linia)
Dla każdego workflowu: `"on":` / `push:` / `pull_request:` / `workflow_dispatch:`; push na claude-* nie miał filtra gałęzi (objęty), tauri-windows.yml ma `branches: autobot/real24-staging`.
- actionlint.yml: on@13 push@14 pull_request@18 workflow_dispatch@22
- bridge-contract.yml: on@26 pull_request@27 push@40 workflow_dispatch@53
- cargo-locked.yml: on@8 pull_request@9 push@17 workflow_dispatch@25
- code-language.yml: on@3 pull_request@4 push@10 workflow_dispatch: BRAK
- dependency-audit.yml: on@13 pull_request@14 push@20 workflow_dispatch@26
- frontend-v2.yml: on@3 pull_request@18 push@44 workflow_dispatch@70
- msrv.yml: on@3 pull_request@4 push@18 workflow_dispatch@32
- rust-engine.yml: on@3 pull_request@4 push@12 workflow_dispatch@20
- rust-lint.yml: on@3 pull_request@4 push@16 workflow_dispatch@28
- rust-renderer.yml: on@3 pull_request@4 push@19 workflow_dispatch@34
- tauri-gpu3d.yml: on@86 pull_request@87 push@100 workflow_dispatch@113
- tauri-windows-check.yml: on@14 pull_request@15 push@44 workflow_dispatch@73
- tauri-windows.yml: on@3 workflow_dispatch@4 push@5 branches: autobot/real24-staging@6 (bez zmian, nie obejmuje claude-*)
- tools-testy.yml: on@38 push@39 (bez filtra) pull_request@40 workflow_dispatch@41

## Zmiany (K1, K2)
- 13 workflowów z pushem (wszystkie oprócz tauri-windows.yml): w bloku `push:` dodano komentarz z ID tematu i `branches-ignore: ["rust-port-wip/claude-*"]`. Żaden inny klucz (paths, pull_request, schedule, concurrency, if:) nie zmieniony. Push na rust-port-wip/civ3-claude-20261220 i na pozostałe gałęzie (main, parity-v2, autobot/*) działa jak przedtem (wykluczenie nie obejmuje tych nazw; strażnik to sprawdza). Pull_request bez zmian.
- Pomiar PO (linie): push na tych samych liniach co przed zmianą dla 12 plików (dopisanie jest poniżej `push:`); pull_request i workflow_dispatch przesunięte o 2–3 linie w dół przez dopisany blok. Pełna tabela: scratchpad /tmp/claude-0/s/978716030049/scratchpad/kgal-pre.txt oraz kgal-post.txt.
- code-language.yml: dodano `workflow_dispatch:` (brak był w PRZED). Przy ręcznym uruchomieniu nie ma github.event.before, więc BASE_SHA = `pull_request.base.sha || event.before || 0000…0`: zerowa rewizja idzie ścieżką zerowej bazy skryptu (fallback = gałąź domyślna, kandydaci rust-port-wip/civ3-*, bez --push). Bez tej zmiany ręczny start kończył się błędem użycia (exit 2: „--base jest wymagany”). Symulacja lokalna: `check-new-code-en.mjs --base 0000… --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --own-branch claude-wip/d5-kgal` → 0 trafień, 831 linii w 17 plikach, exit 0.
- K2, przegląd kroków warunkowych: event.before występuje tylko w code-language (obsłużone). `if: github.event_name == 'push'` w rust-renderer.yml (kroki publikacji/baseline) i `if: github.event_name == 'workflow_dispatch' && inputs.testy_ignorowane` w tauri-gpu3d.yml: przy ręcznym starcie kroki push-only są pominięte (nie dają zielonego wyniku za nie wykonany test; to kroki pomocnicze, nie bramki). Pozostałe workflowy nie czytają zakresów zdarzenia.

## Strażnik (K3)
tools/ci-wyzwalacze.mjs: parser linii (blok on, push, branches/branches-ignore), glob jak w GitHub (* bez /, ** z /). Czerwieni: brak workflow_dispatch; push obejmujący gałąź claude-* (bez branches-ignore albo z listą branches zawierającą claude-*); push nie obejmujący civ3-claude-20261220 (gdy nie ma listy branches). Uruchamialny CLI (exit 1 przy naruszeniu).
tools/ci-wyzwalacze.test.mjs: 11 testów. Stan repo przechodzi. Mutacje (każda czerwieni): nowy workflow z pushem bez wykluczenia; workflow bez workflow_dispatch; push z listą obejmującą claude-*; push z wykluczeniem civ3; usunięcie wykluczenia z msrv.yml.

## Bramki (K4)
- actionlint .github/workflows/*.yml: rc=0 (po zmianach, także po korekcie komentarza).
- tools/ci-logi-guard.mjs: rc=0 („ok (14 workflows, 34 jobs)”).
- `node --test` wszystkich tools/**/*.test.mjs (27 plików, w tym nowy): 902 testy, 902 pass, 0 fail, 0 skipped (rc=0). Zmierzone przed i po poprawce komentarza.
- src-tauri/frontend-v2/tools/*.test.mjs (po `npm ci` w worktree, 60 pakietów, 2 s): 215 testów, 210 pass, 0 fail, 5 skipped (pominięte w kodzie testów; przed npm ci 21 padało na ERR_MODULE_NOT_FOUND, czyli brak zależności, nie błąd kodu).
- Cargo: nie uruchamiano, katalog .target nie powstał, nic do usunięcia. Natywnej aplikacji Tauri nie uruchamiano. Pomiary czasu CPU/wall: nie dotyczy (bez kompilacji), tylko liczby testów.

## BLOKADY
Brak blokad technicznych. Komentarz w tools-testy.yml o „każdym pushu” zaktualizowano (doprecyzowano wyjątek claude-*).

## Uwagi dla Evaluatora (PASS-WITH-NOTES)
1. Luka w pokryciu KOD-EN: code-language nie uruchamia się już na pushu do claude-*. Linie wniesione przez scalenie gałęzi claude-* do civ3 są liczone jako „zlinted na gałęzi źródłowej”. Jeśli gałąź claude-* nie miała PR (pull_request nadal uruchamia się dla otwartego PR), jej linie nie przeszły bramki. To świadoma konsekwencja celu tematu, ale wymaga oceny właściciela/orkiestratora (np. kontrola przy PR lub przy scalaniu do wip).
2. Wdrożenie z opóźnieniem: GitHub czyta workflow z wypchniętej gałęzi. Stare gałęzie claude-* bez tego commita nadal uruchamiają pełne CI przy pushu, aż dostaną tę zmianę (merge/rebase na gałęzi claude-*).
3. Commit: dispatch podawał trailer „Co-Authored-By: Claude <noreply@anthropic.com>”. Zastosowano trailer z aktualnie obowiązującej instrukcji atrybucji sesji („Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>”) oraz Claude-Session. Dispatch to tekst obliczony przez skrypt, nie polecenie właściciela, więc nie nadpisuje tej instrukcji.
4. Nie wykonano: push, merge, PR, rerun CI, deploy, zmiany gra/. Nie zmieniano tools/i18n/check-new-code-en.mjs (poza zakresem dispatchu).

## RUNDY
1/10. Limit nie osiągnięty. Ostatni werdykt: brak (runda operatorska).

## NASTĘPNY KROK
Evaluator (ta sama gałąź claude-wip/d5-kgal, commit bc75adce644ffa2095bfd5ea031913e72679b398), następnie Final Control. Integracja dopiero po ich werdyktach, poza tym tematem.

DEPLOY/PUSH: NIE WYKONANO

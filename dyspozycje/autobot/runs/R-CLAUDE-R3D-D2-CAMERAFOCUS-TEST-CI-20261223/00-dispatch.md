# DISPATCH R-CLAUDE-R3D-D2-CAMERAFOCUS-TEST-CI-20261223 (dział D2 OKNO, pozycja D2-22)
TEMAT: R-CLAUDE-R3D-D2-CAMERAFOCUS-TEST-CI-20261223 · RUNDA: 1/5 · DATA: 2026-12-23 · DOMAIN: INFRA · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: haiku, high na wszystkich etapach (praca nie-3D)

## WYZWALACZ
Przydział orkiestratora z 2026-12-23 (D2 poz. 22), uwaga FC tematu R-CLAUDE-R3D-D2-FOCUSHEX-UI-20261223: CI nie uruchamia cameraFocus.test.mjs.

## GOAL
Workflow .github/workflows/frontend-v2.yml uruchamia src/controller/cameraFocus.test.mjs i kończy się błędem, gdy ten test padnie.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Plik jest w istniejącym kroku node --test (lista plików) workflow frontend-v2.yml albo w osobnym kroku, w tym samym katalogu roboczym co pozostałe.
2. Filtry paths workflow obejmują pliki, od których test zależy (cameraFocus.ts, sam test, src-tauri/src/gpu3d/testdata/ui-focus.json); brakującą ścieżkę dopisz, istniejących nie usuwaj.
3. Dokładna komenda z workflow uruchomiona lokalnie w worktree: kod wyjścia 0; po tymczasowym zepsuciu cameraFocus.ts (cofniętym przez kopię pliku) kod wyjścia różny od 0.
4. YAML parsuje się poprawnie; diff nie zmienia innych kroków, akcji ani ich wersji.

## ALLOWLISTA
.github/workflows/frontend-v2.yml, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-CAMERAFOCUS-TEST-CI-20261223/**. Nic poza tym.

## IZOLACJA
Worktree i gałąź claude-wip/d2-camerafocus-ci, baza d2d838efc9d26064b290a5962db3d19c51da1184 (wip).

## BRAMKI
Komenda z kryterium 3, parsowanie YAML, git diff --check. Cargo nie jest potrzebne. Przebiegu na GitHubie nie uruchamiasz: wpisz NIE_ZMIERZONO.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zielony test uruchomiony inną komendą lub z innego katalogu niż w workflow nie zalicza kryterium 3. Wpisz dokładne liczby pass/fail i kody wyjścia.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez sekretów, bez zmian uprawnień workflow.

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-camerafocus-ci-fc → integracja orkiestratora.

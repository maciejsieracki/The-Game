STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-T1
GOAL: `gra/tools/memory-unit-static-merge-test.cjs` przechodzi 9/9 na scalonym drzewie G1–G3, a S1 nadal czerwienieje, gdy scalanie siatek jest wyłączone (próg S1: B.meshes <= 2729 wg decyzji właściciela 2026-12-30).
ZMIANY/COMMIT: badany stan 54cecdae1c70cdbf6c5167644b2e06c50e2a7d78 (gałąź claude-wip/braz-T1). Zakres względem ca4f66880 (tip G3): 5 plików = `gra/tools/memory-unit-static-merge-test.cjs` (tylko nagłówek S1 i asercja S1) + `dyspozycje/autobot/runs/R-WEB-GRAFIKA-BRAZ-20261230-T1/{00-dispatch,10-operator-r1,11-evaluator-r1,12-obrona-r1}.md`. Zakres mieści się w allowliście. `git diff --check` czysty. Worktree FC (detach na 54cecdae1) usunięty po pomiarach.
RUNDY: 1/10
NASTĘPNY KROK: integracja orkiestratora (po zdecydowaniu o trailerze z punktu 1, bez blokady). Nie wymaga kolejnej rundy operatora.
DEPLOY/PUSH: NIE WYKONANO

## Tabela K1 (pomiary na 54cecdae1)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1.1 `npm ci` i test 9/9 | `cd gra && npm ci` (exit 0). `node tools/memory-unit-static-merge-test.cjs` (exit 0): 9 linii `OK`, 0 `FAIL`. S1 OK: A=6211, B=2501 (limit 2729). S2 OK: draw calls A=7146, B=3436. S3, S3b, S4, S5, S6, S7, S8 OK. | spełnione |
| K1.2 S1 czerwienieje przy wyłączonym scalaniu | Mutacja w kopii worktree FC: `const wantMerge = false && UnitRenderer.staticMerge && !dimmed;` oraz `else if (false && UnitRenderer.staticMerge)` w `gra/src/render/units.ts`. Wynik: `FAIL S1 ... A=6211 B=6211`, FAIL S2 (B=7146), FAIL S5, exit 1. Po mutacji `git checkout -- gra/src/render/units.ts`, worktree usunięty. | spełnione |
| K1.3 `npx tsc --noEmit` | exit 0, brak wyjścia (czysto). Wykonane w worktree FC na 54cecdae1. | spełnione |
| K1.4 Zakres = allowlista | `git diff --stat ca4f66880 54cecdae1`: 5 plików (patrz ZMIANY). Diff testu: zmieniony wyłącznie nagłówek S1 i asercja S1 (+komentarze); S2–S8 nietknięte. | spełnione |
| K1.5 Próg S1 = poziom main | Pomiar bazy na `db89b3fef` (worktree detach, `npm ci`, ten sam test): `OK S1 ... A=7839, B=2729`. Zgodne z dispatchem (A=7839, B=2729). | spełnione |
| K1.6 Zakazy: bez `npm run build`/`dev`, bez pushu, bez deployu, bez zmian w `gra/` poza testem | Nie uruchamiałem build ani dev. `git push` nie wykonywany. Zmian w `gra/src` brak (poza mutacją odwróconą w worktree FC). | spełnione |

Kryteriów niemierzalnych nie ma.

Uwaga do pomiaru: nie wykonano osobnego pomiaru "PRZED" na drzewie scalonym G1–G3 (patrz zarzut 2). Próg pochodzi z bazy db89b3fef, którą zmierzyłem ponownie (K1.5).

## Orzeczenia per zarzut

1. ODDAL. Trailer `Co-Authored-By: Claude Sonnet 5.6` w commicie 9942bf163 jest przepisany z dispatchu, a commit 54cecdae1 nosi trailer Haiku 5.5. Trailery w gałęzi są niespójne, ale nie mają wpływu na test, zakres ani wynik. Historii nie trzeba przepisywać; orkiestrator może ujednolicić przy integracji, jeśli chce.
2. ODDAL. Zarzut ma rację formalnie: na drzewie scalonym G1–G3 nie zmierzono "PRZED" osobno. Jednak próg 2729 nie zależy od tego pomiaru: pochodzi z bazy db89b3fef, a ja zmierzyłem ją ponownie (A=7839, B=2729, K1.5). Brak pomiaru na scalonym drzewie nie zmienia werdyktu.

## Uwagi nieblokujące (nie wymagają poprawki przed integracją)

- Etykieta "main @ db89b3fef" w komentarzu testu i w dispatchu: commit db89b3fef nie jest przodkiem lokalnej gałęzi `main` (b8e312917); jest na gałęzi claude-wip/braz-T1. Liczby są powtarzalne na db89b3fef, ale etykieta "main" jest myląca. Dla porządku można ją przy okazji poprawić w dokumentacji, nie blokuje.
- Nagłówek testu mówi "194 zetony", a przebieg zgłasza `tokens:170`. Rozbieżność istnieje w linii nagłówka sprzed T1 i jest poza zakresem tematu.
- Trailer z punktu 1.

Werdykt: PASS-WITH-NOTES. defenseNeeded=false.

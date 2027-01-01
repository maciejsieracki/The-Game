# 13-final-control-r1 — R-CLAUDE-D5-CI-ANULOWANIA-20261231

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-ANULOWANIA-20261231
GOAL: Poz. 163: ustalić przyczyny anulowań przebiegów na rust-port-wip/civ3-claude-20261220 po scaleniu ci-cancel, zapewnić że każdy push na wip (albo ostatni z serii) dostaje pełny przebieg, test pilnuje i mutacja czerwieni; actionlint, tools/*.test.mjs, git diff --check.
ZMIANY/COMMIT: Final Control nie zmienia kodu ani nie commituje. Badany stan: 8674b5c138617de03fb508c9c53ccd6d88af0dc7 (claude-wip/d5-anul). Allowlista (.github/workflows/**, tools/**, katalog runu) zmieszczona: diff względem merge-base f36de2b143 obejmuje 13 workflow, tools/ci-cancel-wip.test.mjs oraz pliki katalogu runu (00, 10, 12). Świeży worktree /tmp/claude-0/s/978716030049/scratchpad/fc-5-CI-ANULOWANIA-20261231-r1 (detached) użyty do pomiarów i usunięty po nich. Ten plik zapisany w katalogu runu wt-anul (untracked, bez commita).
TESTY: patrz tabela K1/K2/K3 niżej.
BLOKADY: brak blokad technicznych. Jedyna przeszkoda to niespełniona tabela K1 w raporcie operatora (zarzuty 1 i 2).
RUNDY: 1/10
NASTĘPNY KROK: runda 2 (Operator): poprawić 10-operator-r1.md według zarzutów 1 i 2 (patrz findings), bez zmian w workflow i testach; potem Evaluator i Final Control z tym samym ID.
DEPLOY/PUSH: NIE WYKONANO

## Ocena zarzutów

1. NAPRAW. Teza potwierdzona. Przebieg 8fb1330131 (workflow „Tools tests (node --test, every tools/**/*.test.mjs)”, created 2026-12-31T21:01:14Z, updated 21:01:55Z, conclusion cancelled wg gh api). Tabela w raporcie operatora kończy się na f36de2b143 (21:00:35Z). Poprawka: dodać wiersz 8fb1330131 z czasem anulowania 21:01:55Z, „Razem” 37 → 38, „Tools tests” 28 → 29.
2. NAPRAW. Tabela nie ma kolumny workflow, więc podziału nie da się sprawdzić z wierszy. Sam podział jest zgodny z gh api po scaleniu (patrz K1): Tools tests 29, Rust engine 2, Rust lint (fmt, clippy, tests) 2, Rust renderer 2, Tauri gpu3d 1, MSRV 1, Frontend v2 1; razem 38. Poprawka: dodać kolumnę workflow (pole name z gh api) albo wpisać źródło podziału (zapytanie gh api runs?branch=…&status=cancelled, filtr created_at ≥ 14:35:18Z).
3. ODDAL. Teza fałszywa wobec aktualnego pliku. Mutacja w tools/ci-cancel-wip.test.mjs (ok. linia 133) to `text.replace(GROUP_SHA_PART, 'github.ref }}')`, nie `"}}"`. Mutacja podmienia wyłącznie część sha, czyli dokładnie tak, jak zaleca zarzut. `node --test tools/ci-cancel-wip.test.mjs`: 8/8 pass. Realny regres per-ref w tools-testy.yml łapie test „the branch-rule workflows key the group by github.sha” oraz mutacja „per-ref group on the branch is red” (sprawdzone ręcznie, patrz K2).

## Pomiary kryteriów końca (K1, K2, K3) na 8674b5c138

K1: tabela anulowanych przebiegów na wip po scaleniu ci-cancel z przyczyną
- Scalenie ci-cancel na wip: merge 1a0a5c76d2 (2026-12-31T14:35:18Z, „Merge rust-port-wip/claude-d5-ci-cancel-fc”). Wcześniejszy commit e05b7f30bc (14:20:08Z) to sama reguła w jednym workflow.
- Polecenie: `gh api "repos/maciejsieracki/The-Game/actions/runs?branch=rust-port-wip/civ3-claude-20261220&status=cancelled&per_page=100" --paginate` (253 przebiegi łącznie), filtr created_at ≥ 14:35:18Z.
- Wynik: 38 anulowanych przebiegów po scaleniu. Ostatni anulowany: 8fb1330131 (updated 21:01:55Z). Brak anulowań w pobranej historii po 21:01:54Z.
  - Tools tests (node --test, every tools/**/*.test.mjs): 29
  - Rust engine (Linux + Windows parity): 2
  - Rust lint (fmt, clippy, tests: view-model, client, src-tauri; straznik pokrycia): 2
  - Rust renderer (scaffold, CPU + GPU feature build): 2
  - Tauri gpu3d tests (Mesa lavapipe, REQUIRE_GPU=1): 1
  - MSRV 1.88 (declaration guard, engine, src-tauri, client, view-model, i18n): 1
  - Frontend v2 (typecheck + harness mapy 168x120 w Chromium): 1
- Przyczyna: pomiar na pełnej historii przebiegów gałęzi (strona 1000 wierszy sięga do 2026-12-23, więc okno po scaleniu jest pokryte): 38/38 anulowanych ma nowszy przebieg tego samego workflow, utworzony przed czasem anulowania. Mechanizm: grupa per ref, w której GitHub trzyma jedno oczekujące (pending) zgłoszenie i anuluje poprzednie, gdy dołączy nowsze. Ręcznych anulowań nie stwierdzono.
- Wynik: NIESPEŁNIONE w raporcie operatora (tabela ma 37 wierszy, brakuje 8fb1330131; zarzut 1). Pomiar własny ustalony powyżej.
- Ograniczenie: na wip nie ma w danych przebiegów po 21:01:54Z, a commit 97d1dee059 (per-SHA, 21:06:49Z) nie jest widoczny w historii przebiegów. Skutek poprawki w realnym CI nie jest więc zmierzony, tylko wykazany testami.

K2: poprawka tak, by każdy push na wip albo ostatni z serii dostawał pełny przebieg; test pilnuje; mutacja czerwieni
- Pomiar: `grep -l "refs/heads/rust-port-wip/civ3-claude-20261220" .github/workflows/*.yml` → 13 plików z regułą; `grep -l "github.ref == 'refs/heads/rust-port-wip/civ3-claude-20261220' && github.sha || github.ref"` → 13 plików z grupą per SHA na wip. Wynik: spełnione.
- Pomiar: `node --test tools/ci-cancel-wip.test.mjs` → 8/8 pass, w tym „the branch-rule workflows key the group by github.sha” i obie mutacje.
- Pomiar ręczny (mutacja realna, potem przywrócona przez kopię): tools-testy.yml zmieniono na `group: tools-testy-${{ github.workflow }}-${{ github.ref }}` → `node --test tools/ci-cancel-wip.test.mjs` → fail 3 („the branch-rule workflows key…”, „mutation: a per-ref group on the branch is red”, „mutation: a per-ref group in tauri-gpu3d with the suffix is red”). Plik przywrócony z kopii; `git status` czysty. Wynik: mutacja czerwieni, spełnione.
- Ograniczenie GitHub: grupa per SHA nadal trzyma jedno oczekujące zgłoszenie na SHA. Ponowne uruchomienie tego samego SHA (manual/rerun) nadal czeka w kolejce, a nie startuje równolegle. Na wip przebiegi różnych SHA biegną równolegle (cancel-in-progress false). Skutku w realnym CI nie dało się zmierzyć, bo fix nie ma przebiegów w pobranej historii (zob. K1).

K3: actionlint, tools/*.test.mjs, git diff --check
- `actionlint .github/workflows/*.yml` (actionlint 1.7.12) → rc 0. Wynik: spełnione.
- `node --test tools/*.test.mjs` → tests 749, pass 749, fail 0, rc 0. Wynik: spełnione.
- `git diff --check f36de2b143 HEAD` → rc 0, brak wyjścia. Wynik: spełnione.
- Cargo nie był potrzebny, bo zmiany nie dotykają Rust (żadnego CARGO_TARGET_DIR nie utworzono).

Kryteria bez pomiaru: brak. Dispatch nie ma dopisków rund poza rundą 1, więc inne kryteria nie zostały dodane.

## Uwagi

- Nie czytano katalogu raportów poza plikami zarzutów. Zarzuty 1 i 2 ocenione na podstawie opisu zarzutu i pomiaru gh api, nie treści tabeli w pliku operatora.
- Gałąź claude-wip/d5-anul nie jest pushowana. DEPLOY/PUSH: NIE WYKONANO.
- Worktree /tmp/claude-0/s/978716030049/scratchpad/fc-5-CI-ANULOWANIA-20261231-r1 usunięty po pomiarach.

## Ustalenia do naprawy (defenseNeeded=true)

1. 10-operator-r1.md, sekcja „TABELA ANULOWANYCH PO SCALENIU”: dopisać wiersz 8fb1330131 (Tools tests, anulowany 21:01:55Z); „Razem” 37 → 38; „Tools tests” 28 → 29.
2. 10-operator-r1.md, sekcja „TABELA”: dodać kolumnę workflow (name z gh api) albo wpisać źródło podziału (zapytanie gh api runs?branch=…&status=cancelled, filtr created_at ≥ 14:35:18Z). Podział po wpisach musi dać 38 (29/2/2/2/1/1/1).
Zarzut 3 odrzucony (ODDAL). Brak zmian w workflow i tools/ci-cancel-wip.test.mjs.

## Werdykt

FAIL. Kod (K2, K3) spełnia kryteria. Raport operatora nie spełnia K1 (tabela o jeden przebieg za krótka, brak kolumny workflow). Potrzebna runda 2 wyłącznie na raporcie.

# 00-dispatch — R-CLAUDE-D5-CI-SHELLCHECK-SKRYPTY-20261231

TEMAT: R-CLAUDE-D5-CI-SHELLCHECK-SKRYPTY-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela w sesji D5)
MODEL + EFFORT: rundy 1–5 haiku medium, 6–10 sonnet medium
BAZA: 58adcf5e2ec743bfd2f44864f6b59b5ca8e78e8a
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-shellcheck, gałąź claude-wip/d5-shellcheck

## WYZWALACZ
Rejestr D5 poz. 121: actionlint.yml sprawdza shellcheckiem tylko 3 skrypty; poza kontrolą web-pins.sh, web-pins.test.sh, fmt-check-batches.sh, tools/*.sh.

## GOAL
Wszystkie śledzone skrypty *.sh z .github/ i tools/ przechodzą shellcheck w CI; nowy skrypt jest obejmowany automatycznie.

## KRYTERIA
- K1: spis śledzonych *.sh w repo (cały, z decyzją obejmować czy nie i dlaczego; skrypty w gra/ i rust-port/ innych działów tylko spisać); wynik shellcheck przed.
- K2: poprawki bez zmiany zachowania (testy skryptów zielone); wyłączenia reguł tylko w linii, z powodem.
- K3: lista w actionlint.yml wyznaczana z git ls-files albo pilnowana testem; mutacja: nowy skrypt z błędem = czerwono; paths workflow obejmują te pliki.
- K4: shellcheck, actionlint, node --test tools/*.test.mjs tools/i18n/*.test.mjs, testy *.test.sh, KOD-EN --base 58adcf5e2ec743bfd2f44864f6b59b5ca8e78e8a, git diff --check zielone.

## ALLOWLISTA
.github/workflows/actionlint.yml, .github/scripts/*.sh, tools/*.sh, mapa bramek, tools/ (test), katalog runu.

## PLAN TESTÓW
K2–K4.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Wyłączenie reguły na cały plik to nie naprawa.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, deployu, zmian w gra/. Agenci nie pushują. Komentarze po angielsku.

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CANCEL-WIP-20261231
GOAL: Na gałęzi rust-port-wip/civ3-claude-20261220 trwający przebieg CI dobiega do końca; nowszy push go nie anuluje. Na innych gałęziach zachowanie bez zmian. Strażnik w tools/ pilnuje reguły.
ZMIANY/COMMIT: oceniany commit e05b7f30bc693a1f51e8b8818a8e44aaab8d5ffa (gałąź claude-wip/d5-ci-cancel), baza 5c0d709ef8. Diff względem bazy: 15 plików, wszystkie w allowlist: 13 x .github/workflows/*.yml (cancel-in-progress -> ${{ github.ref != 'refs/heads/rust-port-wip/civ3-claude-20261220' }} plus komentarz nad concurrency), tools/ci-cancel-wip.test.mjs (nowy strażnik), dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CANCEL-WIP-20261231/00-dispatch.md. Poza allowlistą: brak. code-language.yml niezmieniony (wyjątek: cancel-in-progress: ${{ github.event_name == 'pull_request' }}, grupa push z run_id). Brak zmian w gra/ i w Rust. git diff --check (5c0d709ef8..e05b7f30bc): czysto.
TESTY (własny świeży worktree na e05b7f30bc, usunięty po pracy):
- node --test tools/ci-cancel-wip.test.mjs: 5/5 pass.
- node --test tools/*.test.mjs (cały zestaw jak w tools-testy): tests 715, pass 715, fail 0, rc=0.
- actionlint .github/workflows/*.yml: rc=0, zero błędów.
- K1 zmierzone: 14 plików z blokiem concurrency (żaden nie ma concurrency na poziomie joba); 14 linii cancel-in-progress; 13 z regułą wip, 1 wyjątek code-language.yml. Zgodnie z dispatchem.
- Mutacje wykonane na kopii własnego worktree (przywracane z kopii): (a) msrv.yml: != zamienione na == -> 3 fail; (b) rust-lint.yml: reguła zamieniona na literal true -> 4 fail; (c) msrv.yml: linia cancel-in-progress usunięta -> 2 fail. Strażnik czerwienieje w każdym wariancie.
- Cargo nie uruchamiany (zmiana tylko YAML i node); nic do usunięcia z CARGO_TARGET_DIR.
- Raport Operatora (10-operator-r1.md) istnieje w wt-ci-cancel jako plik untracked, nie w commicie. Jego liczby (13 linii wip, 0 literal true, 23 pliki tools testów, actionlint OK) zgadzają się z moim pomiarem.
BLOKADY: brak techniczny. Ograniczenie K4 udokumentowane w komunikacie commita: GitHub trzyma co najwyżej jeden oczekujący przebieg w grupie, więc pośrednie SHA mogą nie dostać przebiegu. To cecha GitHuba, nie wada zmiany.
RUNDY: 1/10
NASTĘPNY KROK: Operator poprawia komentarz w .github/workflows/tauri-gpu3d.yml:127-128 (patrz ustalenie 1), commit, ponowna ocena w rundzie 2; potem Final Control.
DEPLOY/PUSH: NIE WYKONANO

USTALENIA:
1. [nit, in scope, defenseNeeded] .github/workflows/tauri-gpu3d.yml:127-128: komentarz "Two manual runs with the flag share the \"reczny\" group and cancel-in-progress is true, so the second one cancels the first one still running." jest nieaktualny dla gałęzi rust-port-wip/civ3-claude-20261220, gdzie cancel-in-progress jest teraz false. Oczekiwana poprawka: doprecyzować, że "true" dotyczy innych gałęzi (np. "cancel-in-progress is true on other branches; on rust-port-wip/civ3-claude-20261220 it is false, see R-CLAUDE-D5-CI-CANCEL-WIP-20261231"). Zmiana czysto komentarzowa, w allowlist, bez wpływu na testy.

Werdykt: wszystkie kryteria K1-K4 spełnione i zmierzone; jedyne ustalenie to nit komentarza.

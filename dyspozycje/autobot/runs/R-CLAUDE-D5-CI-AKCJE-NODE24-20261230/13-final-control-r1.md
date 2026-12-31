STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-AKCJE-NODE24-20261230
GOAL: Żadna użyta akcja nie działa na Node 20; zachowanie workflow bez zmian.
ZMIANY/COMMIT: Stan oceniany: a42896ae0ab94b12925b6b9d16446cb81faef1e3 (gałąź claude-wip/d5-node24, baza 0ed8772043a99c0723a062d0539b57c3cef7749f). Zakres diffu w .github/workflows: 13 plików, wyłącznie linie `uses:` (48 usuniętych, 48 dodanych). Poza tym w diffie: 00-dispatch.md i 10-operator-r1.md (katalog runu). Commit a5073a9193 (CI) i korekta raportu a42896ae0a. Worktree FC (detached a42896ae0a) usunięto po pomiarach. Nic nie zmieniono w kodzie ani w gra/.
TESTY:
- actionlint .github/workflows/*.yml: exit 0.
- git diff --check 0ed8772043a9..a42896ae0a: exit 0.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: tests 728, pass 728, fail 0, skipped 0 (log: /tmp/claude-0/s/978716030049/scratchpad/fc-ci-node24-r1-logs/node-test.log).
- node tools/i18n/check-new-code-en.mjs --base 0ed8772043a99c0723a062d0539b57c3cef7749f: exit 0, 0 trafień, 48 linii dodanych w zakresie, 13 plików.
- Strażniki lokalne, exit 0: msrv-spojnosc.mjs, rust-lint-coverage.mjs, rust-testy-po-lint.mjs, cargo-lock-wersje.mjs, cargo-locked-check.mjs, check-web-compare-high.mjs, ignorowane-testy.mjs --straznik.
- Nie zmierzono lokalnie (wymagają danych z CI): check-web-pins-ci.mjs --job frontend-v2 --log (potrzebny log sondy), check-frontend-ci-paths.mjs --dynamic (src-tauri/frontend-v2/tools/, nieuruchomiony), web-compare-podsumowanie.mjs --baseline (nieuruchomiony).
- Cargo i build: nie uruchamiano (zgodnie z planem, DOMAIN INFRA). Katalog CARGO_TARGET_DIR nie powstał.
BLOKADY: brak blokad technicznych. Dowód końcowy (brak ostrzeżenia Node 20 w logu CI po push) nie jest mierzalny przed push.
RUNDY: 1/10

## Tabela kryteriów końca (K1-K5, dispatch)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 spis `uses:` przed/po | git grep "uses:" w 0ed8772 vs a42896ae0a w .github: checkout@v4 30 -> @v5 30; setup-node@v4 14 -> @v5 14; upload-artifact@v4 4 -> @v6 4; dtolnay/rust-toolchain@1.100.1 17 i @1.88.0 4 bez zmian | spełnione |
| K1 runs.using źródłowo (web, raw.githubusercontent.com) | checkout v4 = node20; checkout v5 = node24; setup-node v4 = node20; setup-node v5 = node24; upload-artifact v4 = node20; upload-artifact v6 = node24 | spełnione |
| K1 composite actions w .github | find .github -name action.y*ml: 0 trafień (brak .github/actions) | spełnione |
| K1 runs.using dtolnay/rust-toolchain | nie sprawdzono przez FC (tylko teza operatora "composite") | nie zmierzono (powód: brak odczytu action.yml tej akcji) |
| K2 najniższa główna wersja na Node 24 | checkout v5, setup-node v5, upload-artifact v6 (runs.using potwierdzone). Nie sprawdzono runs.using upload-artifact v5 (teza operatora: node20) | spełnione |
| K2 zmiany łamiące vs nasze parametry | setup-node v5: README potwierdza "Caching is turned on by default when a packageManager field is detected"; grep po package.json (bez node_modules): brak packageManager i devEngines -> auto-cache nie włącza się. upload-artifact v6 inputs (name, path, if-no-files-found, retention-days) istnieją w README. checkout v5 README: brak listy zmian łamiących poza Node 24 | spełnione |
| K3 diff tylko w `uses:` | git diff -U0 0ed8772 HEAD -- .github/workflows: linie +/- niebędące `uses:` = 0; liczba linii `uses:` +48 / -48 | spełnione |
| K4 akcje bez Node 24 lub bez SHA | brak pinów SHA w .github; dtolnay (composite) pozostaje z tagiem toolchaina; wpis zgodny z raportem | spełnione (część dtolnay niezmierzona, patrz K1) |
| K5 actionlint | exit 0 | spełnione |
| K5 git diff --check | exit 0 | spełnione |
| K5 node --test tools/*.test.mjs tools/i18n/*.test.mjs | 728/728 pass | spełnione |
| K5 KOD-EN --base 0ed8772 | 0 trafień, exit 0 | spełnione |
| K5 strażniki lokalne | msrv-spojnosc, rust-lint-coverage, rust-testy-po-lint, cargo-lock-wersje, cargo-locked-check, check-web-compare-high, ignorowane-testy --straznik: wszystkie exit 0 | spełnione |
| K5 test pilnujący wersji akcji | testy w tools/ z `actions/checkout@v4` to fixture'y (tools/ci-raport-fixtures/jobs.json, msrv-spojnosc.test.mjs, rust-lint-coverage.test.mjs, rust-testy-po-lint.test.mjs); 728 testów zielone; brak aktualizacji wymaganej | spełnione |
| K5 strażniki CI (check-web-pins-ci --log, check-frontend-ci-paths --dynamic, web-compare-podsumowanie --baseline) | wymagają logów/danych z przebiegu CI | nie zmierzono (powód: brak danych CI przed push; to warunek zamknięcia po push) |
| K5 brak ostrzeżenia Node 20 w logu CI | wymaga przebiegu po push | nie zmierzono (powód: brak przebiegu CI) |

## Ocena zarzutów

1. K2 w 10-operator-r1.md, twierdzenie o runnerze >= v2.327.1 dla checkout/setup-node: NAPRAW (już wykonane w a42896ae0a). Aktualny K2 pisze, że wymóg runnera dla checkout v5 NIE jest potwierdzony, a wymóg 2.327.1 dotyczy wyłącznie upload-artifact v6. Potwierdzone WebFetch: README checkout v5 i setup-node v5 nie podają wersji runnera; README upload-artifact v6 zawiera "requires a minimum Actions Runner version of 2.327.1". Nie wymaga kolejnej rundy.
2. Commit a5073a9193, wiadomość, linia 12 "Wymagany runner Actions >= v2.327.1.": NAPRAW przy kolejnym commicie (zawęzić do upload-artifact v6). Teza jest sformułowana ogólnie i nie ma pokrycia dla checkout/setup-node. Nie dotyczy diffu, bramek ani zakresu. Commit nie jest poprawiany w tej rundzie. defenseNeeded=true, bo wymaga poprawy wiadomości przed integracją.
3. Brak logów CI (K5 po push, trzy strażniki, brak ostrzeżenia Node 20): DO DECYZJI CZŁOWIEKA. To warunek zamknięcia po push, nie wada diffu. Operator to zaznaczył; decyzja o push należy do właściciela.

## Ustalenia do naprawy przed integracją
1. Wiadomość commita a5073a9193 (linia "Wymagany runner Actions >= v2.327.1.") zawęzić do upload-artifact v6 (np. "Wymagany runner Actions >= v2.327.1 dla upload-artifact v6; checkout i setup-node bez potwierdzonego wymogu"). Wykonać przy kolejnym commicie w tym temacie, nie przez Evaluatora.
2. Po push: zebrać dowody CI (check-web-pins-ci --job frontend-v2 --log, check-frontend-ci-paths --dynamic, web-compare-podsumowanie --baseline, brak ostrzeżenia Node 20). Bez tego temat nie jest zamknięty.

## Źródła web (raw.githubusercontent.com)
- actions/upload-artifact/v6/README.md: "requires a minimum Actions Runner version of 2.327.1"; "runs on Node.js 24".
- actions/upload-artifact/v6/action.yml: runs.using node24; v4 action.yml: node20.
- actions/checkout/v5/action.yml: runs.using node24; v4: node20.
- actions/setup-node/v5/action.yml: runs.using node24; v4: node20.
- actions/setup-node/v5/README.md: auto-cache przy polu packageManager; brak wymogu wersji runnera.
- actions/checkout/v5/README.md: brak wymogu wersji runnera i brak listy zmian łamiących poza Node 24.

## Stan repo
- Worktree FC usunięty (git worktree prune; brak wpisu w git worktree list).
- Untracked katalogi w /home/user/The-Game (innych tematów) nie zostały ruszone.

NASTĘPNY KROK: Operator/Evaluator poprawia wiadomość commita a5073a9193 przy kolejnym commicie (zawężenie wymogu runnera do upload-artifact v6); po push zebrać dowody CI (punkt 2). Potem Final Control w kolejnej rundzie tylko dla wiadomości commita i dowodów CI. Integracja i READY_FOR_DEPLOY dopiero po tym.
DEPLOY/PUSH: NIE WYKONANO

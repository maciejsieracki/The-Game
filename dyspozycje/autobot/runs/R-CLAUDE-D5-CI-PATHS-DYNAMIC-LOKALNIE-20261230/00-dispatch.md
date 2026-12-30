# 00-dispatch — R-CLAUDE-D5-CI-PATHS-DYNAMIC-LOKALNIE-20261230

TEMAT: R-CLAUDE-D5-CI-PATHS-DYNAMIC-LOKALNIE-20261230 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-30
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela w sesji D5)
MODEL + EFFORT: rundy 1–5 haiku medium, 6–10 sonnet medium
BAZA: 71d046e13083278fadfc99db270205dfd1a17260 (poz. 81 -fc plus wip 10fd8d17d; zakres diffu licz od tego commitu)
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-ci-paths, gałąź claude-wip/d5-ci-paths

## WYZWALACZ
Rejestr D5 poz. 98 (orkiestrator): przy D3-42 testy strażnika były zielone mimo braku src-tauri/src/lib.rs w paths frontend-v2.yml; błąd wykrył dopiero krok dynamiczny check-frontend-ci-paths.mjs --dynamic w CI (51739765903).

## GOAL
Brak ścieżki w paths daje czerwoną bramkę lokalnie, przed pushem.

## KRYTERIA
- K1: bramka w tools/bramki-przed-push.map.json uruchamia testy node frontendu z sondą odczytów (jak krok CI) i potem --dynamic; bez narzędzi = NIE SPRAWDZONO, nigdy zielone.
- K2: mutacja: usunięcie "src-tauri/src/lib.rs" z paths w frontend-v2.yml czerwieni bramkę; przywrócenie zielono.
- K3: zmierzony czas; bramka długa (--pelne) jeśli ponad kilka sekund; nie uruchamiaj tych samych testów dwa razy w --pelne (połącz z bramką frontend-v2-testy-node, jeśli się da).
- K4: pusty albo brakujący log sondy = czerwono lub NIE SPRAWDZONO.
- K5: node --test tools/*.test.mjs tools/i18n/*.test.mjs, strażniki workflow, actionlint, KOD-EN z --base 71d046e13083278fadfc99db270205dfd1a17260, git diff --check zielone.

## ALLOWLISTA
tools/bramki-przed-push.map.json, tools/bramki-przed-push.mjs i test, nowy mały skrypt w tools/ z testem, katalog runu. Workflow bez zmian (mutacje K2 cofaj przez kopię). Komentarze po angielsku.

## PLAN TESTÓW
K2–K5. Cargo niepotrzebne; sprawdź df.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Sonda, która niczego nie zapisała, wygląda jak brak naruszeń.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, deployu, zmian w gra/. Agenci nie pushują.

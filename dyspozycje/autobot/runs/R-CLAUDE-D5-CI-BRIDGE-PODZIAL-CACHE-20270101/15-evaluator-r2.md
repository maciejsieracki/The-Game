STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-BRIDGE-PODZIAL-CACHE-20270101
GOAL: Poz. 214: podział joba bridge contract (silnik / Tauri probe) i cache cargo, bez zmniejszania zakresu testów. Pomiar PRZED z przebiegu 53128574614 (job 993 s, krok testu 905 s); pomiar PO dopiero po wejściu na wip.
ZMIANY/COMMIT: Oceniany commit e2af55075903a3a6151d8bfe9b61d5adb2c055ad (gałąź claude-wip/d5-cbpc), baza 3005c2cc2c516b33eb7febd418dc754b6d2b2ce5.
- Diff względem bazy (8 plików, +265/−31): .github/workflows/bridge-contract.yml, tests/bridge_contract.cjs, tools/bramki-przed-push.map.json (wszystkie w allowliście dispatchu: .github/**, tools/**, tests/bridge_contract.cjs) oraz katalog runu (allowlista OK).
- Poza allowlistą dispatchu: dyspozycje/autobot/workflow/STAN-CI.md (+2 linie, dodana w e2af550759 „runda 2 operatora”). Dispatch nie dopuszcza tej ścieżki; operator w 14-operator-r2.md sam rozszerzył allowliste o ten plik. Patrz ustalenie 1.
- gra/ nietknięte (brak zmian w gra/ w diffie).
TESTY (worktree świeży, detach na e2af550759, usunięty po bramkach):
- git diff --check 3005c2cc2c..e2af5507: rc=0, czysto.
- actionlint .github/workflows/*.yml: rc=0, bez uwag.
- node --test tools/*.test.mjs: 805 tests, 805 pass, 0 fail.
- tools/ci-wyzwalacze.mjs, tools/ci-logi-guard.mjs, tools/ci-persist-credentials.mjs, tools/cargo-locked-check.mjs: rc=0 każdy.
- tools/i18n/check-new-code-en.mjs --mode error --base 3005c2cc2c… --own-branch HEAD: 0 trafień, 0 ostrzeżeń, 85 dodanych linii w 1 pliku.
- node tests/bridge_contract.cjs --handlers-only: PASS, rc=0.
- Lokalny bieg --contract-only (cargo fetch --locked engine; CARGO_TARGET_DIR w worktree, CARGO_INCREMENTAL=0): cargo test bridge_contract 72 passed, 0 failed (50,25 s w teście); frontend contract PASS; wynik „bridge contract tests (engine and frontend part): PASS (--contract-only)”, rc=0.
- Lokalny bieg --probe-only (Tauri, cold ok. 9–12 min): NIE WYKONANO. Wolne miejsce na / wynosiło 9.1 GB, próg z dispatchu to > 10 GB. Zielony probe po podziale potwierdzi tylko CI.
- Mapowanie K1 (kroki przed/po): przed = apt, Rust, cargo fetch engine+src-tauri, bridge (pełny przebieg), strażnik czystości, logi. Po = bridge-contract: Rust, fetch engine, --contract-only (engine test + frontend), strażnik, logi; bridge-probe: apt, Rust, fetch src-tauri, cache, --probe-only (handler list + probe), strażnik, logi. Każdy krok przechodzi przez run-logged.sh, brak continue-on-error; mutacje i asercje w tests/bridge_contract.cjs nie zmienione; mapowanie 1:1 potwierdzone.
- K2: cache tylko dla probe, klucz hashFiles('src-tauri/Cargo.lock') + runner.os + rust-1.100.1, stała ścieżka przez BRIDGE_PROBE_TARGET_DIR, zapis tylko po zielonym kroku (domyślny post-if success). Akcja actions/cache przypięta SHA caa296126883cff596d87d8935842f9db880ef25 (ta sama co w tools-testy.yml). -j 1 bez zmian. Bez zmiennej zachowanie lokalne bez zmian (target w root, usuwany przy wyjściu przez process.on('exit')).
- K3: strażnicy, node --test i actionlint zielone; bramka języka 0 trafień.
- Pomiar PO (hit/miss cache, czas joba bridge-probe, krok testu, real i user): NIE WYKONANO; poza zakresem agentów (dispatch).
BLOKADY:
- Ustalenie 1 (scope) blokuje PASS.
- Nazwy wymaganych checków w ustawieniach repo: nierozstrzygnięte (DECISION_REQUIRED operatora, odp. 3 w 12-obrona-r1.md); repo nie zawiera definicji branch protection.
- Pomiar PO: NIE WYKONANO (wymaga przebiegu CI na wip).
RUNDY: 2/10 (ta runda: evaluator r2)
NASTĘPNY KROK: Obrona usuwa ustalenie 1; potem ponowna ocena Evaluatora (runda 3) i Final Control. Decyzję ustalenia 2 podejmuje orkiestrator.
DEPLOY/PUSH: NIE WYKONANO

ODCHYLENIA (ustalenia):
1. [FAIL, scope] dyspozycje/autobot/workflow/STAN-CI.md:29-30 (commit e2af550759, nowy akapit „Uwaga (R-CLAUDE-D5-CI-BRIDGE-PODZIAL-CACHE-20270101, runda 2)…”). Plik jest poza allowlistą dispatchu (.github/**, tools/**, tests/bridge_contract.cjs, katalog runu). Oczekiwana poprawka: cofnąć zmianę tego pliku (`git checkout 3005c2cc2c516b33eb7febd418dc754b6d2b2ce5 -- dyspozycje/autobot/workflow/STAN-CI.md`) i wpis o nowych nazwach jobów przenieść do osobnego tematu dokumentacyjnego; alternatywnie orkiestrator formalnie rozszerza allowlistę przed scaleniem. Wpis w 14-operator-r2.md o „allowliście” należy skorygować.
2. [DECYZJA ORKIESTRATORA, nie poprawka kodu] Nazwy jobów zmieniły się (bridge-contract: „bridge contract (handler list, engine test, frontend contract)”; nowy bridge-probe: „bridge contract (handler list, Tauri shell probe)”). Jeśli branch protection na wip wymaga starej nazwy „bridge contract (handler list, engine test, Tauri shell probe)”, scalenie zablokuje się. Repo nie pozwala tego zweryfikować; orkiestrator/właściciel musi potwierdzić listę wymaganych checków przed scaleniem.

Uwagi niebloków (bez wymogu poprawki w tym temacie):
- Cache: akumulacja artefaktów lokalnych pakietów przy losowym mkdtemp (operator, uwaga 3) i rozmiar cache nieznany; skuteczność cache tylko z przebiegu CI.
- Ścieżka wyniku --contract-only omija cleanup() bezpośrednio, ale process.on('exit') sprząta cleanupPaths; nie jest to defekt.

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-AKCJE-NODE24-20261230
GOAL: Żadna użyta akcja nie działa na Node 20; zachowanie workflow bez zmian.
ZMIANY/COMMIT: allowlista (.github/ workflow, testy w tools/ pilnujące wersji akcji, katalog runu). Commit w worktree /tmp/claude-0/s/978716030049/scratchpad/wt-node24, gałąź claude-wip/d5-node24, baza 0ed8772043a99c0723a062d0539b57c3cef7749f. SHA końcowego commita: patrz pole commit w StructuredOutput. Zmienione 13 plików w .github/workflows/: actionlint.yml, bridge-contract.yml, cargo-locked.yml, code-language.yml, frontend-v2.yml, msrv.yml, rust-engine.yml, rust-lint.yml, rust-renderer.yml, tauri-gpu3d.yml, tauri-windows-check.yml, tauri-windows.yml, tools-testy.yml (48 wstawień/48 usunięć, wyłącznie linie `uses:`). Testów w tools/ nie zmieniano: żaden nie pilnuje wersji akcji w prawdziwych workflow (wystąpienia `actions/checkout@v4` w tools/*.test.mjs to syntetyczne fixture'y YAML).

K1 SPIS (PRZED -> PO, liczba wystąpień w .github/):
- actions/checkout: @v4 (runs.using node20, action.yml: https://raw.githubusercontent.com/actions/checkout/v4/action.yml) x30 -> @v5 (node24, https://raw.githubusercontent.com/actions/checkout/v5/action.yml) x30
- actions/setup-node: @v4 (node20, https://raw.githubusercontent.com/actions/setup-node/v4/action.yml) x14 -> @v5 (node24, https://raw.githubusercontent.com/actions/setup-node/v5/action.yml) x14
- actions/upload-artifact: @v4 (node20, https://raw.githubusercontent.com/actions/upload-artifact/v4/action.yml) x4 -> @v6 (node24, https://raw.githubusercontent.com/actions/upload-artifact/v6/action.yml) x4
- dtolnay/rust-toolchain@1.100.1 x17 i @1.88.0 x4: runs.using composite (https://raw.githubusercontent.com/dtolnay/rust-toolchain/master/action.yml), brak runtime Node, bez zmian.
- Composite actions w .github/actions: brak katalogu, nic do sprawdzenia.
- Po zmianie: wszystkie `uses: actions/*` to Node 24; Node 20 nie występuje.

K2 najniższa wersja główna na Node 24 (zweryfikowana metadanymi action.yml):
- checkout: v5 (v4 node20, v5 node24). Wybrano v5. Zmiany łamiące v5 wg README v5 (raw.githubusercontent.com/actions/checkout/v5/README.md): przejście na node24. Wymóg wersji runnera dla checkout v5 NIE został potwierdzony: README v5 nie podaje wersji runnera (sprawdzono grep, jedyna wzmianka o runnerze to komentarz o GITHUB_TOKEN, linia 154), a release page na github.com zwraca 403 przez proxy. Wymóg runnera >= v2.327.1 dotyczy wyłącznie upload-artifact v6 (patrz niżej). Nasze parametry (fetch-depth, persist-credentials, brak wejść na checkout poza tym) działają bez zmian. v6/v7 nie są potrzebne: v6 zmienia lokalizację persist-credentials, v7 blokuje checkout kodu forka pod pull_request_target/workflow_run; w repo nie ma tych triggerów (grep: 0 trafień), więc nie dotyczy, ale nie jest to wymagane.
- setup-node: v5 (v4 node20, v5 node24). Zmiana łamiąca v5 (README v5, raw.githubusercontent.com/actions/setup-node/v5/README.md): caching domyślnie włączony z detekcją menedżera pakietów, gdy brak wejścia `cache`. Sprawdzone: w repo ŻADEN package.json nie ma pola `packageManager` ani `devEngines` (grep po całym repo, bez node_modules), a v5 włącza auto-cache tylko przy tym polu. Z 14 użyć setup-node@v5: 4 mają jawne wejście `cache: npm` (frontend-v2.yml:100, msrv.yml:129, rust-lint.yml:234, tauri-windows.yml:50; weryfikacja: `git grep -n 'cache: npm' 0ed8772043 -- .github`, 4 trafienia), a 10 nie ma wejścia `cache` (grep `cache:` w .github w bazie: tylko te 4 linie). Dla tych 10 auto-cache v5 jest nieaktywny, bo brak pola packageManager/devEngines, więc zachowanie bez zmian. Dlatego nie dodano `package-manager-cache: false` (K3: minimalny diff). Wejścia node-version, cache, cache-dependency-path istnieją w v5.
- upload-artifact: v6 (v4 i v5 są node20; v6 jako pierwszy node24, README v6: https://raw.githubusercontent.com/actions/upload-artifact/v6/README.md, sekcja "v6 - What's new": runtime Node 24, wymagany runner >= 2.327.1; v5 ma node20 mimo wstępnego wsparcia). Nasze wejścia name, path, if-no-files-found, retention-days istnieją w v6. Brak innych wejść.
- Notka dla właściciela: tylko upload-artifact v6 wymaga runnera Actions >= v2.327.1 (README v6, linia 45: "requires a minimum Actions Runner version of 2.327.1"); dotyczy self-hosted runnerów, jeśli są używane. Dla checkout v5 i setup-node v5 wymogu wersji runnera nie potwierdzono w przeczytanych dokumentach.

K3 diff tylko w liniach `uses:`. Zmieniono tylko numer wersji (majory). Progi, kroki, klucze cache, parametry `with:`, retention-days, if-no-files-found, nazwy artefaktów pozostały bez zmian. Brak nowych parametrów.

K4 akcje bez Node 24 lub przypięte do tagu nie-SHA: dtolnay/rust-toolchain@1.100.1 i @1.88.0 to composite (bez runtime Node), przypięte do wersji toolchaina; pozostają bez zmian. Nie ma akcji z przypięciem SHA.

K5 WERYFIKACJA (po zmianie, w worktree):
- actionlint .github/workflows/*.yml: exit 0 (bez wyjścia).
- git diff --check: exit 0.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 728 testów, 728 pass, 0 fail, 0 skipped, exit 0 (log: /tmp/claude-0/s/978716030049/scratchpad/node24-ev/node-test.log).
- node tools/i18n/check-new-code-en.mjs --base 0ed8772043a99c0723a062d0539b57c3cef7749f: exit 0, 0 trafień (przed commitem; po commicie nie powtórzono).
- Strażniki uruchomione lokalnie, exit 0: msrv-spojnosc.mjs, rust-lint-coverage.mjs, rust-testy-po-lint.mjs, cargo-lock-wersje.mjs, ignorowane-testy.mjs --straznik, cargo-locked-check.mjs, check-web-compare-high.mjs.
- Strażniki wymagające logów/katalogów z CI, NIE uruchomione lokalnie (brak wejść z przebiegu CI): check-web-pins-ci.mjs --job frontend-v2 --log, check-frontend-ci-paths.mjs --dynamic, web-compare-podsumowanie.mjs --baseline. Ich testy jednostkowe (w 728 testach) przeszły.
- Cargo i build: nie uruchamiano (zgodnie z planem testów). Nie utworzono katalogu .target. Natywna aplikacja Tauri nie była uruchamiana.
- Dowód końcowy (brak ostrzeżenia Node 20 w logu CI) wymaga przebiegu po wypchnięciu; nie wykonano.

BLOKADY: brak blokad technicznych. Notka: dowody wersji z web (raw.githubusercontent.com). Strony github.com/*/releases zwracały 403 z proxy, więc treść release notes odczytano z README w tagach (v5/v6) i z main. Wnioski o zmianach łamiących opierają się na tych README, nie na pamięci.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator (weryfikacja diffu względem K1–K5, sprawdzenie, że zmieniono tylko linie `uses:`), potem Final Control. Po READY_FOR_DEPLOY: osobna autoryzacja push, a nie w tym temacie.
DEPLOY/PUSH: NIE WYKONANO

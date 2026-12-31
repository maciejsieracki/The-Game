# 12-obrona-r1 — R-CLAUDE-D5-BRAMKI-GPU3D-LOKALNIE-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-GPU3D-LOKALNIE-20261230
GOAL: Kto zmienia gpu3d, przed pushem jednym poleceniem uruchamia testy gpu3d dotyczące zmienionych modułów na lavapipe; bez narzędzi dostaje NIE SPRAWDZONO z poleceniem, nigdy zielone.
ZMIANY/COMMIT: Commit kodu `03b8a7dd9c` (gałąź claude-wip/d5-gpu3d-lokalnie, na 96760d6c37): `tools/gpu3d-filtr.mjs`, `tools/gpu3d-filtr.test.mjs`, `tools/bramki-przed-push.map.json`. Commit tego raportu dokłada `dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-GPU3D-LOKALNIE-20261230/12-obrona-r1.md` (SHA: pole commit). Nie zmieniono `src-tauri/**` (sonda w `e2e_tests.rs` cofnięta z kopii, `git diff -- src-tauri` pusty), `gra/**`, workflow, `tools/bramki-przed-push.mjs`. `11-evaluator-r1.md` zostaje untracked (artefakt Evaluatora, nie w tym commicie).

## ODPOWIEDZI

1. PRZYJMUJĘ — cel cargo naprawiony. `tools/gpu3d-filtr.mjs:246-252` `chooseCargoTarget`: kolejność to `--cel-cargo`, potem `CARGO_TARGET_DIR` ustawiony przez bramkę (`:354-358` czyta `process.env.CARGO_TARGET_DIR`), katalog tymczasowy dopiero na końcu (`own: true`, usuwany). `cargoEnv` (`:226-239`) nie nadpisuje już celu. Test `tools/gpu3d-filtr.test.mjs:130` („cargo target: --cel-cargo wins, ...”) zielony. Przebieg prawdziwy (sonda komentarzowa, cofnięta): wyjście `gpu3d-filtr: CARGO_TARGET_DIR: .../wt-gpu3d-lokalnie/.target`, cargo zapisało do `.target` w worktree (2,1 GB), wynik `gpu3d-filtr: ZIELONA: tests run: 1`, adapter `llvmpipe (LLVM 20.1.2, 256 bits)`. Bramka rodzica przekazuje `CARGO_TARGET_DIR` (`tools/bramki-przed-push.mjs:474`), więc też działa przez nią. Bez `--cel-cargo` i bez zmiennej rodzic nadal podaje katalog tymczasowy w `os.tmpdir()` (jego zachowanie, poza allowlistą); zgodnie z dispatchem uruchamiać z `CARGO_TARGET_DIR=<worktree>/.target` albo `--cel-cargo <worktree>/.target`.
2. PRZYJMUJĘ (wariant a z recenzji) — reguła zostaje, z jawną notą. Reguła jest konserwatywnie bezpieczna i spełnia GOAL (nadzbiór zmienionych modułów); zawężenie bez domknięcia zależności przez cechy i inferencję typów zmniejszyłoby pokrycie. Zmierzone na 29 modułach (`readModuleTexts` + `selectTests`): 26 → cały zestaw; filtr tylko dla `e2e_tests`, `resize_leak_tests`, `siege_tests`. Nota: `tools/gpu3d-filtr.mjs:20-22` (koszt reguły) i opis bramki w `tools/bramki-przed-push.map.json:158` („Nota o zakresie”).
3. PRZYJMUJĘ — komentarz poprawiony: `tools/gpu3d-filtr.mjs:229-232`. Dowód: `grep -i WGPU .github/workflows/tauri-gpu3d.yml` nie daje trafień; workflow instaluje `mesa-vulkan-drivers libvulkan1` (linia 151). Nowy komentarz mówi to samo.
4. PRZYJMUJĘ — limit czasu dodany: `tools/gpu3d-filtr.mjs:67` `CARGO_TIMEOUT_MS = 30 * 60 * 1000` (= `timeout-minutes: 30`, `tauri-gpu3d.yml:122`), `:377` `timeout: CARGO_TIMEOUT_MS`, `:258-262` `describeRunError` (ETIMEDOUT). Przebieg przerwany limitem daje wynik `not-checked` (kod 3), nie czerwony. Dowód: test `tools/gpu3d-filtr.test.mjs:146` („time limit: spawnSync reports ...”) zielony; `spawnSync` z `timeout: 200` zwraca `error.code === 'ETIMEDOUT'`.
5. PRZYJMUJĘ — identyfikatory, komunikaty i testy po angielsku, np. `wybierzTesty→selectTests`, `powodPliku→reasonForFile`, `wczytajTeksty→readModuleTexts`, `klasyfikujWynik→classifyRun`, `agregujWyniki→aggregateRuns`, `srodowiskoCargo→cargoEnv`, `argumentyCargo→cargoArgs`, `filtryCargo→cargoFilters`, `MODULY_WSPOLNE→SHARED_MODULES`, `EXIT_ZIELONA→EXIT_GREEN`. Dowód: `grep` na stemy polskich słów (wybierz, powod, wczytaj, klasyfikuj, wynik, caly, moduly, ...) w obu plikach: 0 trafień. KOD-EN na zakresie `16de03b37d..HEAD` (commit `03b8a7dd9c`): `new-code-en: 0 hit(s); 2 warning(s)` (było 28). Dwa pozostałe ostrzeżenia nie są do zmiany: `tools/gpu3d-filtr.mjs:69` (etykieta kontraktu bramki „NIE SPRAWDZONO”, ta sama wypisuje `bramki-przed-push.mjs`) i `tools/gpu3d-filtr.test.mjs:226` (`kodNieSprawdzono`, nazwa pola mapy). Zmiana tych nazw złamałaby kontrakt i mapę.
6. DO DECYZJI CZŁOWIEKA — wpis `.target/` jest w `/home/user/The-Game/.git/info/exclude` (linia 7; wspólny katalog git: `git rev-parse --git-common-dir`), więc działa dla wszystkich worktrees tego repo. Nie usunąłem go: to zmiana wspólnej konfiguracji git poza allowlistą tematu, a wybór (zostawić wpis czy przenieść do `.gitignore` w osobnej zmianie) zależy od intencji właściciela. Wpis nie wchodzi do commitu.
7. PRZYJMUJĘ — ryzyko resztkowe zapisane jawnie: `tools/gpu3d-filtr.mjs:25-27` (zależność bez nazwy modułu w tekście: cecha albo inferencja typu). Dotyczy tylko trzech modułów z własnym filtrem (`e2e_tests`, `resize_leak_tests`, `siege_tests`); pełny zestaw w CI jest zabezpieczeniem.

## ZMIERZONE / TESTY

- N1 (pomiar, zmieniony kod, ta sama maszyna przy obciążeniu innych tematów): kompilacja zimna `Finished test profile in 12m 07s`; przebieg bramki z filtrem `e2e_tests`: real 757 s, user 1163 s, sys 38 s. Poprzednie pomiary: Evaluator R1 11m54s / 12m23s, operator 10m47s. Liczby nie są porównywalne 1:1 z CI. Kilku filtrów nie mierzono w tej rundzie (operator R1 podał je wcześniej).
- N3 (brak adaptera): `VK_ICD_FILENAMES=/nonexistent/icd.json`, `CARGO_TARGET_DIR=<worktree>/.target`, filtr `gpu3d::e2e_tests::`: `gpu3d-filtr: NIE SPRAWDZONO: no GPU adapter (Mesa lavapipe): the test could not run`, kod wyjścia 3, real 645 s. Log: `/tmp/claude-0/s/978716030049/scratchpad/gpu3d-r1-noadapter.log`.
- N4 zielony: `gpu3d-filtr: ZIELONA: tests run: 1`, kod 0, adapter llvmpipe. Log: `/tmp/claude-0/s/978716030049/scratchpad/gpu3d-r1-probe.log`.
- N4 czerwony: mutacja `src-tauri/src/gpu3d/e2e_tests.rs:237` `assert!(count > 0,` → `assert!(count == 0,`: `test result: FAILED. 0 passed; 1 failed`, `gpu3d-filtr: CZERWONA: cargo test exited with code 101`, kod 1. Plik przywrócony z kopii, `git diff -- src-tauri` pusty. Log: `/tmp/claude-0/s/978716030049/scratchpad/gpu3d-r1-red.log`.
- N5: `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 507/507; `node --test tools/gpu3d-filtr.test.mjs`: 23/23; `actionlint -no-color`: exit 0; `git diff --check`: czysto; KOD-EN: 0 blokad, 2 ostrzeżenia (pkt 5).
- Sprzątanie: df przed budową 12 GB wolne na `/` (ponad próg 8 GB); `.target` usunięty z worktree po każdej bramce; worktree tematu nie usunięty.

## BLOKADY

Brak blokad technicznych. Pkt 6 wymaga decyzji właściciela; nie blokuje Evaluatora R2.

RUNDY: 1/5

NASTĘPNY KROK: Evaluator R2 na commicie tematu (ten sam TEMAT, ta sama gałąź claude-wip/d5-gpu3d-lokalnie).

DEPLOY/PUSH: NIE WYKONANO

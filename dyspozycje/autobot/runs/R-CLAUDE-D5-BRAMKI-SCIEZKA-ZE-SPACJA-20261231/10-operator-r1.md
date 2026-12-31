STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-SCIEZKA-ZE-SPACJA-20261231
GOAL: Bramki działają w repo pod ścieżką ze spacją.
ZMIANY/COMMIT: 57fb102ae7fe93fd1ddbdfed8636f06bc666db81 (gałąź claude-wip/d5-spacja, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-spacja). Allowlista: tools/bramki-przed-push.test.mjs (+30 linii, jedyny zmieniony plik). Mapa tools/bramki-przed-push.map.json i tools/bramki-przed-push.mjs NIE zmienione: poprawka sondy już jest w bazie 44ef0ace7c (commit 40a9e683f1, cudzysłowy w NODE_OPTIONS). Brakowało testu na prawdziwej ścieżce ze spacją (reguła przeciw samoszukiwaniu).
TESTY:
- PRZED (K1, odtworzenie na kopii pod ścieżką "repro spacja/repo", git archive HEAD):
  - NODE_OPTIONS bez cudzysłowów (--import=$(pwd)/...): node: ERR_MODULE_NOT_FOUND, bo ścieżka rozpada się na dwa argumenty. Błąd odtworzony.
  - Forma z mapy (w cudzysłowach): sonda loguje odczyty, straznik --dynamic: "ok". Bez spacji w ścieżce to samo. Forma w cudzysłowach działa na Node 22.24.
  - Pełna bramka frontend-v2-testy-node w kopii bez node_modules: sonda 390 wpisów, straznik ok; testy 148 pass / 95 fail, bo brak node_modules (@fluent/bundle). To jest środowisko, nie spacja.
  - node --test tools/bramki-przed-push.test.mjs przed zmianą: 66/66 pass, 1.6 s.
- PO (K2):
  - node --test tools/bramki-przed-push.test.mjs: 67/67 pass (nowy test "D5 space path ...").
  - Mutacja (tymczasowo w mapie NODE_OPTIONS bez cudzysłowów): nowy test czerwony (exit 1, "Sonda odczytow: 0 wpisow" / błąd node). Mapa przywrócona (git checkout, cmp OK).
  - Pierwsza wersja testu dała 0 wpisów: child node --test z NODE_TEST_CONTEXT pomija pliki (rekurencja). Test czyści NODE_TEST_CONTEXT, NODE_OPTIONS i CI_PATHS_PROBE_LOG z env potomka (wzorzec jak w check-web-pins-ci.test.mjs cleanEnv).
- K3:
  - node --test tools/*.test.mjs tools/i18n/*.test.mjs: 716/716 pass, 0 fail, 0 skipped (exit 0).
  - actionlint -no-color: OK (bez zmian w workflow).
  - git diff --check 44ef0ace7c: OK.
  - tools/i18n/check-new-code-en.mjs --mode error --base 44ef0ace7cc35ad5e86021a9b4581e7d53c4a043 (po commicie): 0 trafień, 30 linii w 1 pliku sprawdzonych, exit 0.
  - Nie uruchamiano cargo (brak zmian Rust); CARGO_TARGET_DIR nieużywany, nic do usunięcia. Nie uruchamiano natywnej aplikacji Tauri. Nie tworzono node_modules.
- Spis poleceń wrażliwych na spację (K1):
  - frontend-v2-testy-node: NODE_OPTIONS w cudzysłowach (poprawne, pokryte testem).
  - frontend-v2-newgame-rust-path: git -C "$root" i --pin-dir "$pin_dir" w cudzysłowach (poprawne).
  - web-compare-lokalnie: spawnSync('bash', ['-c', 'exec "$0" "$@"', ...args]) argumenty bez powłoki (poprawne).
  - i18n-kod-en, gpu3d-filtr, git diff --check, pozostałe: spawnSync z tablicą argumentów, bez powłoki (poprawne).
  - Poza allowlistą (tylko CI, nie uruchamiane lokalnie): .github/workflows/frontend-v2.yml linie 119-120 READ_PROBE/WEB_PINS_PROBE składają "--import=$GITHUB_WORKSPACE/..." bez cudzysłowów. Ścieżka runnera CI zwykle nie ma spacji, więc to ryzyko resztkowe; zmiana wymagałaby osobnego tematu z allowlistą workflow.
BLOKADY: brak. Ryzyko resztkowe: powyższe linie CI (nie w allowlist tego tematu).
RUNDY: 1/10 (pierwsza runda; brak FAIL do powtórzenia).
NASTĘPNY KROK: Evaluator tematu R-CLAUDE-D5-BRAMKI-SCIEZKA-ZE-SPACJA-20261231 weryfikuje commit 57fb102ae7 (mutacja, K3), potem Final Control. Bez integracji, merge, PR i push.
DEPLOY/PUSH: NIE WYKONANO

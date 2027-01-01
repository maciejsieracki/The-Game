# 10-operator-r1 — R-CLAUDE-D5-SPRZATANIE-FIXTURES-20270101

STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-SPRZATANIE-FIXTURES-20270101
GOAL: Poz. 228: podłączyć fixtures-generatory/repro i check-new-code-en do trackera sprzątania (tools/sprzatanie-biegu.mjs, poz. 199).
ZMIANY/COMMIT: commit 8ae060f82c (baza 772235b949 = dispatch, 87ef82c76c na gałęzi). Allowlista: tools/** i katalog runu. Zmienione pliki:
- tools/fixtures-repro.mjs: eksport `runTracker` i `makeReproWorkDir()` (mkTemp 'fixtures-repro-' przez tracker); runReproduction tworzy W przez helper; usunięte nieużywane importy mkdtemp/tmpdir. Wspólny cache (FIXTURES_REPRO_CACHE / REF_CACHE_DEFAULT) nie jest tworzony przez tracker.
- tools/fixtures-generatory.mjs: checkCiGenerators tworzy katalog roboczy przez `runTracker.mkTemp('fixtures-generatory-')`; CLI (isMain) owija runGuard w `installAbortCleanup(runTracker)` i `uninstallAbort()`.
- tools/fixtures-repro.test.mjs: test abort (SIGTERM w procesie potomnym: katalog roboczy usunięty; katalog kontrolny i `fixtures-repro-ref-cache` zostają) + source guard runReproduction.
- tools/fixtures-generatory.test.mjs: source guard checkCiGenerators + wiring installAbortCleanup(runTracker) w CLI.
Nie zmieniano gra/, nie użyto git add -A.

STAN PRZED (K1, pomiar na bazie 772235b949 = 87ef82c76c + dispatch):
- check-new-code-en (tools/i18n/check-new-code-en.mjs): JUŻ podłączony (runTracker, makeWorkDir przez mkTemp, installGateAbortCleanup w CLI, test abort z katalogiem kontrolnym, 135 testów zielonych). Nie zmieniany.
- bramki-przed-push (cargoTargetProvider): JUŻ podłączony (bramki-cargo-* przez tracker). Nie zmieniany.
- fixtures-generatory: NIE podłączony. Pomiar CLI `node tools/fixtures-generatory.mjs` z TMPDIR=prywatny katalog, SIGTERM po 1 s: zostaje `fixtures-generatory-SeGQZT`.
- fixtures-repro: NIE podłączony. Pomiar runReproduction z SIGTERM po 4 s: zostaje `fixtures-repro-F1fZ3c`.
- Współdzielony cache `fixtures-repro-ref-cache` (tarball three w cacheDir): celowo NIE rejestrowany, zostaje po przerwaniu (poprawny stan).
- Katalog `node-compile-cache` tworzy sam Node; poza zakresem.

STAN PO (K1/K2, pomiar tym samym sposobem, TMPDIR prywatny, SIGTERM do prawdziwego CLI):
- fixtures-generatory CLI, SIGTERM po 1 s: brak pozostałości (tylko node-compile-cache). Po 3 s: brak pozostałości.
- Pomiar funkcji runReproduction bez handlera (skrypt pomiarowy) nie odzwierciedla CLI, dlatego dla repro dowodem jest test abort (proces potomny z installAbortCleanup(runTracker) i makeReproWorkDir) oraz source guard runReproduction.
- Cache three-0.169.0.tgz zostaje we wskazanym cacheDir w każdym przebiegu.

TESTY:
- Kontrola negatywna (K2, kopie tools/ w katalogu prywatnym, każda mutacja czerwona):
  - M1 helper makeReproWorkDir jako plain mkdtemp: czerwony test abort (1 fail).
  - M2 CLI bez installAbortCleanup: czerwony source guard generatory (1 fail).
  - M3 checkCiGenerators z plain mkdtemp: czerwony source guard generatory (1 fail).
- Po zmianach: node --test tools/fixtures-repro.test.mjs: 29/29 pass; fixtures-generatory.test.mjs: 20/20 pass (przed: 19).
- Pełny zestaw K3 (28 plików tools/*.test.mjs i tools/i18n/*.test.mjs, każdy osobno, node --test, rc=0 dla każdego):
  - PRZED: 28/28 plików rc=0, 952 pass, 0 fail.
  - PO: 28/28 plików rc=0, 955 pass, 0 fail (+3 nowe testy).
- Bramka języka: `node tools/i18n/check-new-code-en.mjs --base 772235b949 --head HEAD --mode error --push`: 0 hit(s), 0 warning(s), 84 linii w zakresie, 4 pliki.
- `git diff --check`: czysto (przed commitem i po).
- Cargo: nie uruchamiano (zmiany tylko w JS); CARGO_TARGET_DIR nie powstał.
- Uwaga: czas testów nie był porównywany w tych samych warunkach (równoległe tematy); zmiana nie dodaje pracy na ścieżce normalnej poza rejestracją katalogu, więc czas CPU nie był wąskim gardłem.
- Obserwacja poza zakresem (nie zmieniano): testy zostawiają w TMPDIR `rust-testy-po-lint-*` i współdzielony `fixtures-repro-ref-cache` (testy check-new-code-en/generatory używają domyślnego cache). Do osobnego tematu.

BLOKADY: brak. Poza zakresem: nie wykonywano natywnej aplikacji Tauri, nie pushowano, nie tworzono PR, nie mergowano, gra/ nietknięte.

RUNDY: 1/10

NASTĘPNY KROK: Evaluator (ID R-CLAUDE-D5-SPRZATANIE-FIXTURES-20270101, ta sama gałąź claude-wip/d5-sfix, commit 8ae060f82c), potem Final Control. Integracja wyłącznie przez orkiestratora po Final Control.

DEPLOY/PUSH: NIE WYKONANO

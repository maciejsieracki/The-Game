# 12-obrona-r1 — R-CLAUDE-D5-CI-ARTEFAKTY-LOGI-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-ARTEFAKTY-LOGI-20261231
GOAL: Poz. 167: przy czerwonym jobie zapisywać log testów jako artefakt (dziś trzeba czytać cały log joba).
ZMIANY/COMMIT: baza 01198e56a43d164c1f9dbeadb8f335f9ce8b5f76; commit obrony (SHA w wiadomości końcowej odpowiedzi). Allowlista: `.github/workflows/rust-engine.yml` (4 kroki joba windows), `.github/scripts/run-logged.sh` (pipefail, komentarz), `tools/ci-logi-guard.mjs` (reguła 4 Windows, opisy wyjątków z numerami linii), `tools/ci-logi.test.mjs` (3 testy syntetyczne), katalog runu `12-obrona-r1.md`. Nie dodano `11-evaluator-r1.md` (plik Evaleratora, nieśledzony, zostaje poza commitem). Brak zmian w gra/, src/, rust-port/, WERSJE.md, Cargo.lock.
TESTY (w worktree tematu, po poprawkach):
  - `node tools/ci-logi-guard.mjs`: ok (14 workflow, 32 joby), rc=0.
  - `node --test tools/ci-logi.test.mjs`: 12/12 pass (było 9; +3 testy reguły Windows).
  - `node --test tools/bramki-przed-push.test.mjs tools/rust-lint-coverage.test.mjs`: 298/298 pass.
  - `actionlint .github/workflows/rust-engine.yml`: rc=0.
  - `shellcheck .github/scripts/run-logged.sh`: rc=0.
  - `git diff --check`: rc=0.
  - Tryb pliku run-logged.sh: 100755.
  - Ręczny test wrappera: `run-logged.sh t1 bash -c 'echo a; exit 4'` → kod 4 zachowany (oczekiwany 4), log zapisany.
  - Cargo, npm run build/dev, natywna aplikacja Tauri: nie uruchamiano (zmiana bez kodu Rust). Katalog CARGO_TARGET_DIR nie powstał, nic do usuwania.
  - CI na GitHub: nie uruchamiano (zakaz rerunów dla agentów); realny artefakt na runnerze nie zweryfikowany.

BLOKADY:
  1. Realny artefakt na runnerze GitHub nie jest zweryfikowany; wymaga czerwonego joba po integracji (bez zmian względem Operatora).
  2. Nie zweryfikowano na runnerze Windows, że `RUNNER_TEMP` (ścieżka z backslashami, np. `D:\a\_temp`) działa w `mkdir -p`/`tee -a` pod Git Bash w run-logged.sh. Ryzyko resztkowe, do sprawdzenia po pierwszym czerwonym runie na windows-latest.
  3. Zakres rust-renderer.yml i tools-testy.yml — patrz zarzut 3 (DO DECYZJI CZŁOWIEKA).

RUNDY: 1/10 (obrona runda 1; po niej Evaluator runda 2/10)
NASTĘPNY KROK: Evaluator runda 2/10 weryfikuje poprawki w commicie obrony; decyzja właściciela w sprawie zakresu rust-renderer.yml/tools-testy.yml (zarzut 3).
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — zarzut trafny. Dodano `shell: bash` do czterech kroków joba `windows` oraz zmieniono wywołanie na ścieżkę względną `bash ../../.github/scripts/run-logged.sh ...` (ta sama konwencja co krok fmt-check w linii 245, `working-directory: rust-port/engine`):
   - `.github/workflows/rust-engine.yml:252-253` (windows-parity), `:259-260` (windows-all-targets), `:268-269` (windows-slow), `:286-287` (windows-bench-release); każdy krok ma teraz linię `shell: bash`.
   - Dodatkowo: poprzednie `${{ github.workspace }}/...` na Windows rozwijałoby się do ścieżki z backslashami (np. `D:\a\...`), które bash traktuje jako sekwencje ucieczki. Jest to wnioskowanie z semantyki bash, nie wynik uruchomienia na runnerze; ścieżka względna to usuwa.
   - Guard: `tools/ci-logi-guard.mjs:103-113` — reguła 4: w jobie z `runs-on: windows-*` krok wołający wrapper musi mieć `shell: bash`. Komunikat: `runs on windows and its run-logged.sh step has no shell: bash`.
   - Test syntetyczny: `tools/ci-logi.test.mjs:110-122` (trzy testy: windows bez shell → naruszenie; windows z shell i uploadem na końcu → brak naruszeń; linux bez shell → brak naruszeń). Wynik: 12/12 pass; guard na repo: ok.
   - Odnotowano w komentarzu zarzutu, że poprzednia uwaga Evaleratora „samo wywołanie bash z shell: jest rozwiązaniem właściwym” jest niepełna: sama zmiana `shell:` nie wystarcza bez ścieżki względnej.

2. PRZYJMUJĘ — zarzut trafny w dosłownym brzmieniu K2. Dodano `set -uo pipefail` w `.github/scripts/run-logged.sh:13` oraz komentarz w nagłówku `:11-12`, że status pochodzi z `PIPESTATUS[0]`. Dowód: `shellcheck` rc=0; ręczny test: `run-logged.sh t1 bash -c 'echo a; exit 4'` → kod 4 (zachowany); testy wrappera w `tools/ci-logi.test.mjs` (3 wcześniejsze testy) przechodzą.

3. DO DECYZJI CZŁOWIEKA — zarzut dotyczy zakresu, nie błędu w kodzie tej rundy. Jako poprawkę udokumentowano wyjątek z numerami linii (zrobione): `tools/ci-logi-guard.mjs:26-30` (komentarz i opisy EXEMPT_FILES):
   - `rust-renderer.yml:160` — `cargo test ... | tee "$RUNNER_TEMP/gpu-tests.log"` niezawinięte; log NIE jest uploadowany przy failure. Krok `:519` z `if: always()` dotyczy wyłącznie web-compare (potwierdzone grep-em: `gpu-tests.log` występuje tylko w liniach 160-161). Stary opis „uploaded by if: always() steps” był więc niedokładny i został zastąpiony.
   - `tools-testy.yml:99` i `:167` — własne logi per plik, wyjątek jak wyżej.
   - Objęcie tych plików regułami (K1/K2) to decyzja zakresowa właściciela: dispatch i blokada 2 Operatora (`10-operator-r1.md:40`) wskazują zakres bez tych plików. Nie zmieniano listy wyjątków.

4. ODRZUCAM — zarzut sam stwierdza, że zmiana nie jest wymagana („Zgodne z zakresem, bez zmiany wymagane”, `11-evaluator-r1.md`, ustalenie 4). Zgłoszone przez Operatora jako blokada 2 (`10-operator-r1.md:40`: job ignorowane w `tauri-gpu3d.yml` poza zakresem zadania, wymaga osobnej decyzji). Nie zmieniono `tauri-gpu3d.yml`. Wyjątek dla tego pliku pozostaje opisany w `tools/ci-logi-guard.mjs` (EXEMPT_FILES).

## Pliki zmienione w tej rundzie
- `.github/workflows/rust-engine.yml` (4 kroki windows: shell: bash, ścieżka względna)
- `.github/scripts/run-logged.sh` (pipefail, komentarz)
- `tools/ci-logi-guard.mjs` (reguła 4, opisy wyjątków z numerami linii)
- `tools/ci-logi.test.mjs` (3 testy)
- `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-ARTEFAKTY-LOGI-20261231/12-obrona-r1.md` (ten raport)

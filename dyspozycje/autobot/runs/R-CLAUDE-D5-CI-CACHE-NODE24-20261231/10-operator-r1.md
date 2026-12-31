STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CACHE-NODE24-20261231
GOAL: Żadne uses: w .github/workflows nie działa na Node 20, i pilnuje tego test.
ZMIANY/COMMIT: commit w worktree /tmp/claude-0/s/978716030049/scratchpad/wt-cache-node24 (gałąź claude-wip/d5-cache-node24), SHA w sekcji końcowej raportu. Baza 641d0eda3d26824f9006fe7b95e012e5b2e7188f (ancestor OK). Allowlista: .github/workflows/ (2 pliki), tools/ (2 nowe pliki), katalog runu. Pliki:
  - .github/workflows/tools-testy.yml:165 — actions/cache@v4 → actions/cache@v5 (parametry path/key bez zmian)
  - .github/workflows/frontend-v2.yml:311 — actions/upload-artifact@v4 → actions/upload-artifact@v6 (zakres poza dispatchem: patrz BLOKADY/uwagi)
  - tools/workflows-node24.mjs (nowy) — checker: każdy uses: musi być w mapie ACTION_RUNTIMES z runs.using z action.yml tagu; runs.using node12/node16/node20 = FAIL; nieznana akcja = FAIL; zero uses = FAIL
  - tools/workflows-node24.test.mjs (nowy) — 8 testów node --test, w tym czerwień na actions/cache@v4 i upload-artifact@v4 oraz mutacja na kopii repo
  - dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CACHE-NODE24-20261231/10-operator-r1.md (raport)

K1 — spis uses: z runs.using (czytane przez web: curl https://raw.githubusercontent.com/<owner>/<repo>/<tag>/action.yml, 2026-12-31; nie z pamięci, nie gh api):
  | ref | runs.using | źródło |
  | actions/cache@v4 | node20 | .../actions/cache/v4/action.yml |
  | actions/cache@v5 | node24 | .../actions/cache/v5/action.yml |
  | actions/checkout@v5 | node24 | .../actions/checkout/v5/action.yml |
  | actions/setup-node@v5 | node24 | .../actions/setup-node/v5/action.yml |
  | actions/upload-artifact@v4 | node20 | .../actions/upload-artifact/v4/action.yml |
  | actions/upload-artifact@v6 | node24 | .../actions/upload-artifact/v6/action.yml |
  | dtolnay/rust-toolchain@1.100.1 | composite | .../dtolnay/rust-toolchain/1.100.1/action.yml |
  | dtolnay/rust-toolchain@1.88.0 | composite | .../dtolnay/rust-toolchain/1.88.0/action.yml |
  Wniosek: jedyne uses: na Node 20 w repo to actions/cache@v4 (tools-testy.yml) i actions/upload-artifact@v4 (frontend-v2.yml). Najniższa główna wersja cache na Node 24 = v5.

K2 — zmiany łamiące (z README/RELEASES cache v5 i README upload-artifact v6, czytane z web):
  - actions/cache@v5: Node 24; wymaga Actions Runner >= 2.327.1 (ubuntu-latest hostowany spełnia; self-hosted do sprawdzenia). Przebudowany backend cache (API v2). Zestaw inputów identyczny z v4 (path, key, restore-keys, upload-chunk-size, enableCrossOsArchive, fail-on-cache-miss, lookup-only, save-always; output cache-hit).
  - actions/upload-artifact@v6: Node 24; wymaga Runner >= 2.327.1; na self-hosted mogą być potrzebne reguły firewall. Zestaw inputów identyczny z v4 (name, path, if-no-files-found, retention-days, compression-level, overwrite, include-hidden-files, artifact-id/url/digest). Użycie w repo: name, path, retention-days, if-no-files-found bez zmian.

K3 — czerwień przed zmianą (dowód): node tools/workflows-node24.mjs na drzewie przed edycją:
  .github/workflows/frontend-v2.yml:311: actions/upload-artifact@v4 runs on node20
  .github/workflows/tools-testy.yml:165: actions/cache@v4 runs on node20
  FAIL: 2 violation(s) in 73 uses: reference(s)   exit=1
  node --test: not ok 7 (real repo), not ok 8 (mutacja na realnym repo: precondition cache@v5 nie spełniony przed zmianą) — pass 6, fail 2.
  Mutacja: test 8 kopiuje .github/workflows do tmp, zamienia cache@v5 → cache@v4 w tools-testy.yml i wymaga dokładnie jednego naruszenia; po zmianie przechodzi.

K4 — po zmianach:
  - node tools/workflows-node24.mjs → OK: 73 uses: reference(s) in 13 workflow file(s), no forbidden runtime, exit=0
  - node --test tools/workflows-node24.test.mjs → pass 8, fail 0
  - actionlint (1.7.12, /usr/local/bin/actionlint) na .github/workflows → exit 0
  - git diff --check → exit 0
  - KOD-EN: grep na polskie diakrytyki w nowych plikach i zmienionych workflow → brak trafień
  - PRZED: 73 uses, 2 na Node 20. PO: 73 uses, 0 na Node 20.

BLOKADY: brak twardych. Uwagi:
  1. Zakres: dispatch wymieniał tylko actions/cache. GOAL mówi „żadne uses: nie działa na Node 20", a K3/K4 wymagają zielonego testu na realnym repo. Dlatego upload-artifact@v4 w frontend-v2.yml też podniesiono do v6. Decyzja do potwierdzenia przez Evaluatora (alternatywa: wyjątek w mapie — odrzucona, bo łamie GOAL).
  2. Nie testowano uruchomienia na GitHub Actions (brak dostępu do runnera); weryfikacja to statyczna: runs.using z action.yml, składnia actionlint i testy checkera. Realny przebieg CI po pushu — poza tym tematem (push zakazany).
  3. Wersje naprawdę sprawdzono w web (raw.githubusercontent.com); nie użyto numerów z pamięci.
  4. Cargo nie było potrzebne (INFRA, brak zmian w Rust); CARGO_TARGET_DIR nie został utworzony, nic do usunięcia. npm ci nie uruchamiano.
  5. Worktree tematu nie usunięty (zgodnie z dispatchem).

RUNDY: 1/10 (ostatni werdykt: brak — pierwsza runda Operatora; decyzja wymagana: brak)
NASTĘPNY KROK: Evaluator R1 na commicie w claude-wip/d5-cache-node24 (weryfikacja K1–K4 niezależnie, mutacja, zakres upload-artifact); potem Final Control; integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

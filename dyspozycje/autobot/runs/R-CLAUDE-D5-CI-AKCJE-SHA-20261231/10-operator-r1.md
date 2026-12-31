STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-AKCJE-SHA-20261231
GOAL: Poz. 118. Akcje GitHub przypięte ruchomymi tagami przypiąć do pełnego SHA z komentarzem wersji i pilnować testem (K1 pin, K2 test czerwony na ruchomym tagu, K3 actionlint, tools/*.test.mjs, git diff --check).
ZMIANY/COMMIT: allowlista .github/**, tools/**, katalog runu. Worktree /tmp/claude-0/s/978716030049/scratchpad/wt-akcje, gałąź claude-wip/d5-akcje, baza afd404a9e3 (dispatch). Commit: SHA w polu commit raportu StructuredOutput (commit nad afd404a9e3).
  - .github/workflows/*.yml (14 plików): 75 odwołań uses: przypiętych do SHA z komentarzem wersji.
    - actions/checkout@v5 -> fbc6f3992d24b796d5a048ff273f7fcc4a7b6c09 # v5 (32 miejsca)
    - actions/setup-node@v5 -> a0853c24544627f65ddf259abe73b1d18a591444 # v5 (15)
    - actions/cache@v5 -> caa296126883cff596d87d8935842f9db880ef25 # v5 (1, tools-testy.yml)
    - actions/upload-artifact@v6 -> b7c566a772e6b6bfb58ed0dc250532a479d7789f # v6 (5)
    - dtolnay/rust-toolchain@1.100.1 -> be52e43a62bf64eb2a436df752ae83cd2f34e88b # 1.100.1 (18), z dopisanym `with: toolchain: 1.100.1` (wyjątek z dispatchu)
    - dtolnay/rust-toolchain@1.88.0 -> b0370f15e7a32973a9170f1a645263f87c5f1d19 # 1.88.0 (4), z `with: toolchain: 1.88.0`
  - tools/workflows-sha-pin.mjs + tools/workflows-sha-pin.test.mjs (nowy strażnik K1/K2: ruchomy tag = czerwono; komentarz wersji wymagany; dla dtolnay zgodność toolchain z komentarzem; test na realnym repo i mutacja checkout@v5).
  - tools/workflows-node24.mjs: tabela ACTION_RUNTIMES dostała wpisy SHA (runs.using odczytane z action.yml pod tym SHA: node24 dla cache/checkout/setup-node/upload-artifact, composite dla dtolnay); wpisy tagów zostają jako referencja dla wykrywania node20.
  - tools/workflows-node24.test.mjs: mutacja realnego repo to cache SHA -> cache@v4 (poprzednia forma @v5 już nie występuje).
  - tools/msrv-spojnosc.mjs: DTOLNAY_PIN czyta wersję z komentarza po SHA (albo z tagu numerycznego); pin dla kanału też czyta komentarz.
  - tools/msrv-spojnosc.test.mjs: asercja pinu msrv-job na formę SHA + komentarz 1.88.0.
  - tools/ci-persist-credentials.test.mjs: stała CHECKOUT_LINE na formę SHA z komentarzem.
ŹRÓDŁO SHA (weryfikacja): gh api dla repozytoriów akcji zwraca 403 w tej sesji (brak dostępu API), więc SHA ustalone przez `git ls-remote https://github.com/<repo>.git refs/tags/<tag>` (tagi lekkie, bez ^{}, czyli SHA = commit). Dla dtolnay ref 1.100.1 i 1.88.0 to GAŁĘZIE (refs/heads), nie tagi: ls-remote refs/heads/<wersja>. Runtime sprawdzony raw.githubusercontent.com/<repo>/<SHA>/action.yml.
TESTY:
  PRZED (HEAD afd404a9e3): odwołań uses: 75, ruchomych (bez SHA) 75.
  PO: odwołań uses: 75, ruchomych 0.
  actionlint -no-color .github/workflows/*.yml: rc=0 (bez wyjścia).
  node --test każdego tools/*.test.mjs (wszystkie pliki z tools-testy): wszystkie zielone (w tym nowy workflows-sha-pin 9/9, workflows-node24 9/9, msrv-spojnosc 25/25, ci-persist-credentials 10/10 po poprawce stałej).
  bash tools/clean-test-binaries.test.sh: rc=0.
  node tools/workflows-sha-pin.mjs .: OK 75 refs, 14 plików.
  node tools/workflows-node24.mjs .: OK 75 refs, brak forbidden runtime.
  node tools/ci-persist-credentials.mjs .: 0 violation(s).
  node tools/msrv-spojnosc.mjs .: OK, 8 crates, 14 workflow files, 22 pins (4 MSRV 1.88, 18 CI 1.100.1).
  git diff --check: czysto.
  Czas (test pinu, ta sama maszyna, równoległe obciążenie): real 0.103 s, user 0.099 s, sys 0.023 s.
  Cargo: nie uruchamiano bramek Cargo, bo w tym temacie nie zmieniono plików Rust/Cargo (tylko .github i tools). Katalog CARGO_TARGET_DIR nie powstał, nic do usunięcia. npm ci nie wykonywano (testy tools nie wymagają node_modules frontendu).
  Nie uruchamiano Tauri, gra/ nietknięte, git push/merge/PR nie wykonywane.
BLOKADY:
  - Dostęp API GitHub (gh api) do repozytoriów akcji zablokowany w sesji (403). Obejście: ls-remote + raw. Brak wpływu na wynik (SHA = commit tagu), ale SHA nie zostały potwierdzone przez API. Właściciel może potwierdzić w UI GitHub przed merge.
  - Input `toolchain` w dtolnay/rust-toolchain: w zapiętym commicie action.yml toolchain jest zakodowany w env kroku parse (1.100.1 / 1.88.0), więc input jest tu nadmiarowy i GitHub może zalogować ostrzeżenie „Unexpected input(s) 'toolchain'” w każdym kroku dtolnay (22 miejsca). Wykonano zgodnie z dispatchem; to nie zmienia wersji narzędzia.
  - Dodatkowa uwaga: nie dodano osobnego kroku CI dla workflows-sha-pin; test realnego repo działa w tools-testy.yml (glob tools/**/*.test.mjs).
RUNDY: 1/10
NASTĘPNY KROK: Evaluator (haiku/medium) sprawdza K1-K3 i diff; Final Control; integracja orkiestratora. Bez push/PR/merge.
DEPLOY/PUSH: NIE WYKONANO

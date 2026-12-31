STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-PERSIST-CREDENTIALS-20261231
GOAL: Każdy actions/checkout, po którym żaden krok nie robi git fetch/push/ls-remote do origin, ma persist-credentials: false; wyjątki są jawne z powodem i pilnuje tego test w tools/.
ZMIANY/COMMIT: commit d9f5d9ac43359cda8a2ff7d52b439ade757f0c73 na gałęzi claude-wip/d5-persist (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-persist, baza be6aa18bd4).
  Allowlista: .github/workflows/ (10 plików: bridge-contract, cargo-locked, code-language, msrv, rust-engine, rust-lint, rust-renderer, tauri-gpu3d, tauri-windows-check, tauri-windows), tools/ci-persist-credentials.mjs (nowy skrypt straznika), tools/ci-persist-credentials.test.mjs (nowy test). Razem 300 dodanych linii, 12 plików, bez gra/.
  Lista wyjątków (checkout ZOSTAWIA token, bo job wykonuje web-pins.sh fetch = git fetch --depth=1 origin <sha>):
    - frontend-v2.yml / frontend-v2 (krok "Fetch web pin objects")
    - rust-engine.yml / linux i windows (krok "Fetch web pin object")
    - rust-renderer.yml / web-compare (krok "Fetch web pin object")
  Pozostałe checkouty (23 miejsca) dostały persist-credentials: false. Joby bez żadnego kroku sieciowego gita (np. actionlint, tools-testy, guard, msrv, rust-lint, i18n) nie wymagają tokenu, bo git show/git archive/git cat-file czytają lokalne obiekty.
  Zmiana objęła wszystkie checkouty spoza listy wyjątków (w tym rust-engine i18n/guard, rust-renderer linux/msrv/guard, rust-lint, msrv, tauri-*, bridge-contract, cargo-locked, code-language); szczegóły w diffie commita.
TESTY:
  PRZED: grep 'persist-credentials: false' = 2 (actionlint, tools-testy); actionlint 1.7.12 rc=0; node --test tools/*.test.mjs tools/i18n/*.test.mjs: 715 tests, 715 pass, 0 fail (rc=0, 41 s).
  PO:
    - grep 'persist-credentials: false' = 25 z 29 wystąpień 'uses: actions/checkout' (23 nowe; 4 wyjątki bez ustawienia; 2 wcześniej istniejące).
    - actionlint 1.7.12 .github/workflows/*.yml: rc=0.
    - node tools/ci-persist-credentials.mjs: 0 violation(s), rc=0.
    - node --test tools/ci-persist-credentials.test.mjs: 9 tests, 9 pass. W tym: repozytorium przechodzi straznika; każdy wyjątek ma plik, job i powód; MUTACJE: (a) usunięcie persist-credentials z tools-testy = czerwono; (b) nowy job z checkoutem spoza wyjątków = czerwono; (c) persist-credentials: false w frontend-v2 (job z fetchem) = czerwono; (d) nowy 'git fetch origin' w jobie bez tokenu = czerwono; (e) wyjątek, którego krok fetch zniknął = czerwono; komentarz z 'git fetch' NIE liczy się jako krok sieciowy; parser kończy krok na następnym elemencie.
    - node --test tools/*.test.mjs tools/i18n/*.test.mjs (PO): 724 tests, 724 pass, 0 fail, 0 skipped, 0 todo, rc=0 (715 + 9 nowych).
    - node tools/i18n/check-new-code-en.mjs --base be6aa18bd4c5315cdd44a3784865ebd0b5cef4fe: 0 hit(s), 300 linii, rc=0.
    - git diff --check be6aa18bd4c5315cdd44a3784865ebd0b5cef4fe HEAD: rc=0.
    - Rust/cargo: nie uruchamiano (zmiany tylko YAML i node). Katalog CARGO_TARGET_DIR nie został utworzony; nic do usunięcia.
    - npm ci: nie uruchamiano (testy tools/ nie wymagają node_modules frontendu).
  Dowód czerwieni w CI: NIE wykonano (brak pushu). Zgodnie z regułą przeciw samooszukiwaniu test lokalny nie dowodzi, że fetch w CI działa bez tokenu; wyjątki wskazano z plików (web-pins.sh fetch w jobach wymienionych wyżej). Potwierdzenie wymaga pushu przez dział.
BLOKADY: brak w zakresie Operatora. Otwarte: potwierdzenie w CI po pushu (dział); decyzja o pushu/merge poza tematem.
RUNDY: 1/10 (runda 1 zakończona PASS-WITH-NOTES; brak pętli).
NASTĘPNY KROK: Evaluator (weryfikacja diff d9f5d9ac43 względem allowlisty i listy wyjątków; ponowne uruchomienie straznika i testów) -> Final Control -> integracja orkiestratora. Uwaga dla Evaluatora: join na poziomie joba (jeden fetch w jobie zachowuje token dla wszystkich jego checkoutów); to świadome uproszczenie.
DEPLOY/PUSH: NIE WYKONANO

Uwagi:
  - Trailery commita: wiadomość kończy się 'Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>' i 'Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS' zgodnie z regułą atrybucji systemu. Dispatch podawał 'Co-Authored-By: Claude <noreply@anthropic.com>'; świadomie nie zastosowano, bo reguła systemowa ma pierwszeństwo nad tekstem zadania. Do decyzji orkiestratora.
  - Ten raport jest niezacommitowany (zapis narzędziem Write w katalogu runu), żeby nie zapętlić SHA commita w samym raporcie.
  - Notatka z mojego 00-dispatch: nic nie zmieniono w gra/, WERSJE.md, PR, push ani merge.

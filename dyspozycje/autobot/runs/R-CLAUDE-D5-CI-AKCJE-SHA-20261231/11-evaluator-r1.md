STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-AKCJE-SHA-20261231
GOAL: Poz. 118. Akcje GitHub przypięte ruchomymi tagami przypiąć do pełnego SHA z komentarzem wersji i pilnować testem (K1 pin, K2 test czerwony na ruchomym tagu, K3 actionlint, tools/*.test.mjs, git diff --check). Wersje akcji bez zmian.
ZMIANY/COMMIT: ocenany commit a009f67c5d601e36df7cb9e2d6a5bb5cc5315e4c (gałąź claude-wip/d5-akcje), baza 53342442ca (zgodna z dispatchem). Diff 23 pliki, 387+/85-, wszystkie w allowliście: .github/workflows/*.yml (14 plików), tools/ (workflows-sha-pin.mjs + test nowe; workflows-node24, msrv-spojnosc, ci-persist-credentials + testy zmienione), dyspozycje/autobot/runs/R-CLAUDE-D5-CI-AKCJE-SHA-20261231/ (00-dispatch.md, 10-operator-r1.md). Zero zmian w gra/. Brak zmian w .github/actions (katalog nie istnieje).
TESTY:
  Świeży worktree --detach na a009f67c5d, usunięty po ocenie.
  K1: `grep -rnE 'uses:' .github | grep -vE '@[0-9a-f]{40}'` -> brak wyników. `node tools/workflows-sha-pin.mjs` -> OK: 75 uses: w 14 plikach, exit 0. Mutacja (checkout SHA -> @v5 w tools-testy.yml, kopia poza repo) -> FAIL 2 naruszenia (linie 59 i 199), exit 1.
  K1 SHA vs tagi (gh api zwraca 403 dla repozytoriów akcji w tej sesji, więc użyto git ls-remote, który działa): actions/checkout@v5 = fbc6f3992d24b796d5a048ff273f7fcc4a7b6c09; actions/setup-node@v5 = a0853c24544627f65ddf259abe73b1d18a591444; actions/upload-artifact@v6 = b7c566a772e6b6bfb58ed0dc250532a479d7789f; actions/cache@v5 = caa296126883cff596d87d8935842f9db880ef25 (wszystkie refs/tags, lekkie); dtolnay/rust-toolchain refs/heads/1.100.1 = be52e43a62bf64eb2a436df752ae83cd2f34e88b, refs/heads/1.88.0 = b0370f15e7a32973a9170f1a645263f87c5f1d19. Wszystkie zgodne z diffem.
  K1 runtime (raw.githubusercontent, pod SHA): checkout, setup-node, upload-artifact, cache -> `using: node24`. dtolnay (composite) -> action.yml pod obydwoma SHA istnieje.
  K1 wyjątek dtolnay: `node tools/msrv-spojnosc.mjs .` -> OK, 22 pinów (4 MSRV 1.88, 18 CI 1.100.1). `node tools/ci-persist-credentials.mjs .` -> 0 naruszeń. `node tools/workflows-node24.mjs` -> OK 75 refs, brak forbidden runtime.
  K2: pełny zestaw `node --test` po wszystkich 25 plikach tools/**/*.test.mjs -> tests 868, pass 868, fail 0 (w tym workflows-sha-pin 9/9 z mutacją realnego repo i nowy test workflows-node24 z mutacją cache SHA -> @v4). Strażniki node24, msrv, persist i pozostałe czytające uses: zielone.
  K3: `actionlint -no-color .github/workflows/*.yml` (actionlint 1.7.12) -> exit 0, bez wyjścia. `git diff --check 53342442ca HEAD` -> czysto. Wszystkie 14 plików YAML parsuje się (python yaml).
  Zakres: `git diff 53342442ca..a009f67c5d -- gra` -> 0 linii.
  Cargo i frontend nie były potrzebne (zmiany tylko w .github/tools/runie); CARGO_TARGET_DIR nie powstał, nic do usunięcia. Tauri nie uruchamiano. Czasy i CPU nie są istotne dla tego tematu (testy tools ~40 s wall).
BLOKADY: brak blokad po stronie oceny. Ograniczenie: GitHub API (gh) w tej sesji zwraca 403 dla repozytoriów akcji; SHA potwierdzono przez git ls-remote, nie przez API (wynik identyczny dla tagów lekkich).
RUNDY: 1/10
NASTĘPNY KROK: Obrona nie wymagana (brak wad do poprawy w zakresie K1-K3). Final Control, potem integracja orkiestratora. Bez push, merge, PR.
DEPLOY/PUSH: NIE WYKONANO

USTALENIA (notes, nie blokujące):
1. .github/workflows/*.yml, 22 kroki dtolnay/rust-toolchain: `with: toolchain: <wersja>` jest zgodne z dispatchem (K1, „przy SHA podać input toolchain"), ale w pinowanym action.yml (be52e43a62..., b0370f15e7...) input `toolchain` NIE jest zadeklarowany w `inputs:` (są tylko targets, target, components). Wersja jest zakodowana na stałe w `env: toolchain:` kroku `parse` (1.100.1 / 1.88.0). Skutek: input jest no-op i runner prawdopodobnie zapisze ostrzeżenie „Unexpected input(s) 'toolchain'" w każdym z 22 kroków. Nie zmienia to wersji narzędzia, ale strażnik `toolchainInput()` w tools/workflows-sha-pin.mjs sprawdza zgodność z czymś, co nie steruje wersją; realna wersja wynika z SHA. Do decyzji właściciela/Final Control: zostawić zgodnie z dispatchem i odnotować, albo pominąć input i zmienić regułę w tools/workflows-sha-pin.mjs (wtedy dtolnay SHA = komentarz wersji wystarcza).
2. Strażnik tools/workflows-sha-pin.mjs nie ma osobnego kroku CI; wymuszany jest przez test „real repo" w tools-testy.yml (glob tools/**/*.test.mjs). To wystarcza, ale brak kroku bezpośredniego w workflow.
3. Dispatch wymagał SHA przez gh api; w sesji gh zwraca 403, więc użyto git ls-remote. Wynik zgodny, odnotowane jako ograniczenie środowiska.

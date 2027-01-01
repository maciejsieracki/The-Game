STATUS: BLOCK
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-PELNY-BIEG-20261231
GOAL: Poz. 197: jeden pełny zielony bieg bramek przed pushem z pomiarem czasu per bramka (po npm ci i pobraniu pinów).
ZMIANY/COMMIT: brak zmian kodu (allowlista tools/**, katalog runu nietknięte poza tym raportem). Worktree tematu: /tmp/claude-0/s/978716030049/scratchpad/wt-pbieg, gałąź claude-wip/d5-pbieg, HEAD 77c611dfe5 (commit dispatchu). Commit tego raportu: SHA w polu commit wyniku (tylko plik 10-operator-r1.md). Baza runu: 4351c79dff (wip, merge-base); gates liczone względem korzenia historii 9defa84658 (patrz NASTĘPNY KROK, wyjaśnienie wyboru bazy).
TESTY:
  Przygotowanie: git fetch origin rust-port-wip/civ3-claude-20261220 OK. Piny web (86d510c6, 9b019a7d, dde5e903, edb8fb56, 07d2fbd7) obecne lokalnie, bez fetchu. npm ci w src-tauri/frontend-v2 (worktree): exit 0, 0 vulnerabilities. Narzędzia: cargo 1.97.0, node v22.24.0, actionlint, shellcheck, flock obecne.
  Pomiar PRZED (jedyny bieg; brak zmian przed nim): node tools/bramki-przed-push.mjs --pelne --base 9defa84658e373cb79951e42cee6b4facb01e902 --cel-cargo <wt>/.target. Log: /tmp/claude-0/s/978716030049/scratchpad/pelny-przed.log. Plan: 49 bramek wybranych (37 uruchomionych, 12 nieuruchomionych przez przerwanie).
  Odchylenie od dispatchu: flaga --wszystkie nie istnieje w tools/bramki-przed-push.mjs (nieznana opcja, exit 2). Odpowiednik: --pelne, bo --pelne uruchamia wszystkie bramki wybrane przez plik/crate, a przy bazie domyślnej (4351c79dff) wybrana była tylko 1 bramka (git-diff-check dla pliku dispatchu). Dlatego baza ustawiona na korzeń historii, żeby plan objął wszystkie obszary repo.
  Wyniki (czas real / user CPU; te same warunki, obciążenie 1-12 na 4 rdzeniach, inne tematy działały równolegle):
    ZIELONE (36):
      bramki-testy 2.0 s / 1.5; bramki-dlugie-testy 0.1; web-pins-testy 0.7; web-compare-pin-testy 0.1;
      i18n-kod-en 0.4; i18n-kod-en-testy 15.3 / 10.7; actionlint 0.3; shellcheck-sledzone 0.8;
      cargo-locked 2.6 / 1.0; apt-install-test 4.6 / 0.5; clean-test-binaries-testy 11.9 / 7.1;
      test-sh-uruchomione-testy 0.1; msrv-spojnosc 0.2; cargo-lock-wersje 0.1; tauri-windows-check-straznik 0.1;
      rust-lint-coverage 0.3; ignorowane-testy 0.2; gpu3d-czasy-testy 0.3; rust-testy-po-lint 0.1;
      web-compare-high-straznik 0.0; web-compare-high-testy 0.3; web-compare-podsumowanie-skrypt 0.0;
      web-compare-podsumowanie-testy 0.3; web-compare-lokalnie-testy 0.2; gpu3d-filtr-testy 0.3;
      bridge-contract-engine 224.3 / 465.9; bridge-contract-listy-komend 0.0;
      frontend-v2-szybkie 114.4 / 110.8; frontend-v2-newgame-rust-path 3.1; frontend-v2-testy-node 255.0 / 278.0;
      frontend-ci-sciezki-testy 0.3; testdata-gen-testy 3.8; engine-grupy-testy 4.8; view-model-testy 21.2 / 26.2;
      engine-inputs-clippy 49.6 / 51.3; web-compare-lokalnie 74.4 / 98.9 (uwaga: Chromium 159.0.8154.112 vs pin playwright-core 149.0.7827.55, wynik orientacyjny).
    CZERWONE (1):
      git-diff-check 4.0 s: kod 2. Przyczyna: rust-port/engine/data/epoka-ludnosc-manpower.json:3 trailing whitespace (plik z historii, dodany w zakresie 9defa84658..HEAD). To artefakt bazy korzenia, nie defekt bieżących zmian; przy bazie 4351c79dff ta bramka była zielona. Nie naprawiano (poza allowlistą, historia).
    NIEURUCHOMIONE (12), przerwanie biegu przy limicie dysku:
      gpu3d-lokalnie (przerwana w trakcie, rustc/cargo), bridge-contract-cjs, engine-clippy, engine-testy, client-testy, view-model-clippy, client-clippy, i18n-clippy, i18n-testy, renderer-clippy, renderer-testy, src-tauri-clippy.
    Tylko CI (wg planu, NIE URUCHOMIONO): bridge-contract.yml, dependency-audit.yml, frontend-v2.yml, rust-engine.yml, rust-renderer.yml, tauri-gpu3d.yml, tauri-windows.yml, msrv.yml, tauri-windows-check.yml.
    Łącznie czas zmierzonych 37 bramek: ok. 797 s real (ok. 13,3 min); najdłuższe: bridge-contract-engine 224 s, frontend-v2-testy-node 255 s, frontend-v2-szybkie 114 s, web-compare-lokalnie 74 s, engine-inputs-clippy 50 s.
  K3 (tools/**/*.test.mjs zielone): zielone tylko testy podpięte do bramek uruchomionych w biegu (bramki-testy, bramki-dlugie-testy, web-pins, web-compare-pin, i18n-kod-en-testy, cargo-locked, msrv, cargo-lock-wersje, tauri-windows-check, rust-lint-coverage, ignorowane-testy, gpu3d-czasy, rust-testy-po-lint, web-compare-*, gpu3d-filtr, bridge-contract-listy-komend, frontend-ci-sciezki, testdata-gen-testy, engine-grupy, view-model-testy). Pełnego K3 nie potwierdzono: nie uruchomiono pozostałych tools/**/*.test.mjs spoza tych bramek.
  Dysk: wolne miejsce na / spadło z ok. 14 GB do 7,1 GB przy progu 8 GB (K3). Cel cargo .target (2,7 GB w chwili przerwania) usunięty; po usunięciu 9,4 GB wolne.
BLOKADY:
  1. Limit dysku z K3 (<8 GB): bieg przerwany przy gpu3d-lokalnie; 12 bramek cargo nieuruchomionych. Dysk jest wspólny z innymi tematami na tym hoście.
  2. Bramka git-diff-check czerwona przy bazie korzenia (artefakt historii, jak wyżej) — do wyjaśnienia przy biegu z bazą 4351c79dff albo zwolnieniem tej konkretnej bramki z korzenia.
  3. Przerwanie: polecenie pkill -f cargo w fazie przerwania mogło zabić procesy cargo innych tematów na hoście (w chwili sprawdzenia w ps widoczny był tylko rustc z tego worktree, pid 12983, który zniknął). Nie zweryfikowano tego przed wysłaniem sygnału — zgłaszam jako incydent.
  4. Flaga --wszystkie z dispatchu nie istnieje (odchylenie opisane wyżej).
RUNDY: 1/10 (runda 1; do limitu 10 pozostało 9)
NASTĘPNY KROK: Runda 2 (Operator, po decyzji orkiestratora o dysku): (a) dokończyć 12 nieuruchomionych bramek cargo, najlepiej jako osobne wywołania (--cel-cargo na katalog poza worktree, np. scratchpad, z czyszczeniem między bramkami i progiem 8 GB), albo po zwolnieniu miejsca na dysku; (b) zdecydować bazę pomiaru: 4351c79dff (realny zakres wip, 1 bramka) albo korzeń (37+12 bramek, git-diff-check czerwona przez historię); (c) potwierdzić pełny K3 przez uruchomienie wszystkich tools/**/*.test.mjs. Pomiar PO tylko po ewentualnych zmianach tools/** (allowlista). Bez pushu, merge, PR, gra/.
DEPLOY/PUSH: NIE WYKONANO

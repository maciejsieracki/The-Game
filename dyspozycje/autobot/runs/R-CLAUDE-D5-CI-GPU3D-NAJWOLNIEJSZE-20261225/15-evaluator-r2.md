STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-GPU3D-NAJWOLNIEJSZE-20261225 (rejestr D5 poz. 74), runda 2
GOAL: strona przebiegu gpu3d pokazuje 10 najwolniejszych testów z czasem i ostrzega, gdy test przekracza próg, zanim job zbliża się do limitu. Runda 2: krok zegara i podsumowanie działają bez katalogu src-tauri i bez checkoutu; strażnik tools/ wykrywa klasę błędu z rundy 1.
ZMIANY/COMMIT: oceniany commit d107102dff8a66c81253cf7300dea838544f059a (gałąź claude-wip/d5-gpu3d-wolne). Diff rundy 2 względem d0572f0a4 (dopisek dispatchu): 5 plików, wszystkie w allowliście rundy 2: .github/workflows/tauri-gpu3d.yml; tools/rust-testy-po-lint.mjs (trzecia reguła); tools/rust-testy-po-lint.test.mjs (6 nowych testów); tools/gpu3d-czasy.test.mjs (asercja workflow); katalog runu (14-operator-r2.md). Brak zmian w src-tauri/, rust-port/, gra/, tools/gpu3d-czasy.mjs, tools/bramki-przed-push.map.json, frontend-v2.yml.
Diff względem bazy dispatchu 9acda14d3 ma 37 plików (20 w katalogu runu, 17 poza nim). Sześć z 17 jest spoza allowlisty tematu (.github/scripts/web-pins.tsv, .github/workflows/msrv.yml, .github/workflows/rust-renderer.yml, dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md, rust-port/engine/tests/p6_forced_war_g2.rs, tools/web-compare-pin.test.mjs). Weszły merge'em wip w 7d6f06116 i są identyczne z tipem wip e26650494; temat ich nie zmienił (patrz ustalenie 3). Względem tipa wip różnice gałęzi to allowlista tematu oraz ZADANIA-DZIALOW.md, którego wip jest nowszy.
TESTY:
Świeży worktree na d107102df (/tmp/claude-0/s/978716030049/scratchpad/eval-D-NAJWOLNIEJSZE-20261225-r2, usunięty po ocenie). Cargo nie był uruchamiany (zmiana nie dotyka src-tauri ani rust-port); CARGO_TARGET_DIR nie powstał. Nie uruchamiano natywnej aplikacji Tauri ani rerunów CI.

Kryteria z dopisku rundy 2 (P1-P4), zmierzone samodzielnie:
- P1 (zegar przed checkoutem): tauri-gpu3d.yml:144-145 ma `working-directory: ${{ github.workspace }}`. Lokalnie: krok zegara z cwd=workspace bez src-tauri, exit 0, GITHUB_ENV zawiera GPU3D_JOB_START. Ten sam krok z cwd=src-tauri (stara konfiguracja): ENOENT, exit 127. SPEŁNIONE.
- P2 (podsumowanie odporne): tauri-gpu3d.yml:219-238 ma `if: always()`, `continue-on-error: true` (linia 221) i `working-directory: ${{ github.workspace }}` (linia 222). Lokalnie wszystkie przypadki exit 0: checkout padł (brak tools/gpu3d-czasy.mjs) -> jedno zdanie; brak node w PATH -> jedno zdanie; brak pliku czasów -> jedno zdanie; checkout ok i czasy są -> raport podsumuj z ostrzeżeniem budżetu. Stara konfiguracja z cwd=src-tauri: ENOENT. SPEŁNIONE.
- P3 (kontrola klasy w strażniku, z testem): tools/rust-testy-po-lint.mjs:61 (zbiór PRE_CHECKOUT_DIRECTORIES), :158 (jobDefaultWorkingDirectory), :172 (checkWorkingDirectory), :218 (podpięcie w checkJob). Strażnik na 12 plikach, 28 jobach: violations=0, rc 0. Strażnik na kopii z workflow z d0572f0a4 (przed poprawką): FAIL "Job clock start", violations=1, rc 1. Testy: 29/29, w tym 5 testów reguły (rust-testy-po-lint.test.mjs:303-327) i mutacja na prawdziwym pliku (:331: usunięcie working-directory z kroku zegara czerwieni strażnik). SPEŁNIONE w zakresie dispatchu (kroki run PRZED checkoutem). Granica: kroki po checkoucie z always()/failure() nie są objęte (test :322 to dokumentuje), patrz ustalenia 1-2.
- P4 (lokalne uruchomienie treści kroków): wykonane niezależnie w /tmp/claude-0/s/978716030049/scratchpad/ev-r2-p4 (extract.mjs, run.sh, p4-output.txt). Wyniki zgodne z tabelą 14-operator-r2.md (S1-S9) i z p4-output.txt operatora. Zastrzeżenie: w replay czasy testów są ~0 s, bo zmierz stempluje czas odbioru linii; sprawdzona jest struktura raportu i kody wyjścia, nie wartości czasów. SPEŁNIONE.

Pozostałe bramki z N7 i dispatchu:
- actionlint .github/workflows/*.yml (1.7.12): rc 0.
- node --test tools/rust-testy-po-lint.test.mjs: 29/29. node --test tools/gpu3d-czasy.test.mjs: 22/22. node --test tools/*.test.mjs tools/i18n/*.test.mjs: 387 pass, 0 fail. node --test tools/bramki-przed-push.test.mjs: 63/63.
- node tools/cargo-locked-check.mjs: workflow=12 komend-cargo=51 Cargo.lock=8 naruszeń=0.
- node tools/bramki-przed-push.mjs --plan --base 9acda14d3: plan wypisany, rc 0, nic nie uruchomiono (cargo i długie bramki nie były uruchamiane).
- node tools/i18n/check-new-code-en.mjs --base 9acda14d3: 0 trafień (947 linii w 9 plikach; operator podał 814 w 7; różnica wynika z zakresu diffu, wynik 0 jest zgodny).
- git diff --check 9acda14d3..HEAD: rc 0; git diff --check d0572f0a4..HEAD: rc 0.
- Atrybucja w commicie: Co-Authored-By: Claude Haiku 5.5 oraz Claude-Session, zgodnie z przypomnieniem sesji.

Runda 1 (zaakceptowana w 13-final-control-r1.md) nie była ponownie mierzona poza tym, co dotyka rundy 2. Skrypt tools/gpu3d-czasy.mjs nie został zmieniony w rundzie 2.

Sprawdzenie zgodności raportu operatora r2: wszystkie liczby z 14-operator-r2.md (testy 29/29, 22/22, 387 pass, violations 0 po poprawce / 1 przed, actionlint rc 0, git diff --check rc 0) odtworzone. Pozycja d) operatora (nazwa testu w rejestrze, poz. 74) jest już poprawiona na wip: e26650494:dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md:388 podaje window_frames_reach_the_screen_without_leaving_the_gpu.

BLOKADY: brak blokad tematu. Trzy zachowania GitHub Actions nie są do sprawdzenia lokalnie i potwierdzi je dopiero pierwszy przebieg tauri-gpu3d.yml na tym kodzie (bez rerunu przez agentów): (a) $GITHUB_WORKSPACE istnieje przed checkoutem (krok zegara); (b) always() uruchamia krok podsumowania po anulowaniu przez timeout-minutes; (c) always() uruchamia krok podsumowania po nieudanym checkoutie.
RUNDY: 2/5 (werdykt rundy 2: PASS-WITH-NOTES; nie ma wady w zakresie tematu wymagającej poprawki przed FC, defenseNeeded=false).
NASTĘPNY KROK: Final Control rundy 2. Decyzja orkiestratora w sprawie frontend-v2.yml:262 (ustalenie 1) i poza-tematowe kroki z ustalenia 2. Integracja z wip po FC; przy integracji zakres liczyć względem aktualnego wip (ustalenie 3).
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia (wszystkie nieblokujące, defenseNeeded=false)

1. .github/workflows/frontend-v2.yml:262-268 (krok "Check the reads of the node steps against paths", if: always(), bez working-directory). Job (linia 87-89) ma domyślny working-directory src-tauri/frontend-v2, który tworzy dopiero checkout (linia 93). Gdy checkout padnie, krok padnie na tym samym błędzie co zegar w rundzie 1. Poza allowlistą rundy 2 i poza literalnym P3 ("przed checkoutem"); strażnik świadomie tego nie łapie (test :322). Oczekiwana poprawka (decyzja orkiestratora, jak w 14-operator-r2.md blokada a): dodać `working-directory: .` (wzór: frontend-v2.yml:254, krok "Check the web pins") i ewentualnie rozszerzyć regułę o always() po checkoucie.

2. Pre-existing, poza zakresem tematu: kroki po checkoucie z warunkiem `success() || failure()` bez sprawdzenia steps.rust.outcome i z domyślnym working-directory, którego checkout nie utworzył, dają drugi, mylący błąd, gdy checkout padnie. Miejsca: .github/workflows/rust-engine.yml:103 (Clippy, linux), :107 (Benchmark profile compile, linux), :149 (Clippy (i18n)), :219 (Clippy, windows), :223 (Benchmark profile compile, windows); .github/workflows/rust-renderer.yml:337 (Web compare at quality high) i :354 (Missing llvmpipe driver is an error). Job i tak jest czerwony od checkoutu, więc to tylko szum w logu. Oczekiwana poprawka: osobny temat (nie ten), np. warunek steps.<checkout>.outcome albo working-directory: .; nie zmieniać w tej rundzie.

3. Zakres dla integracji (informacja): 6 plików spoza allowlisty tematu w diffie względem bazy 9acda14d3 pochodzi z merge wip 7d6f06116 i jest identyczne z tipem wip e26650494. W tym rust-port/engine/tests/p6_forced_war_g2.rs, które dispatch wyklucza ("bez zmian w rust-port/"). Przy zachowaniu pierwotnej bazy to będzie widoczne jako zmiana tematu. Oczekiwana poprawka: brak w temacie; orkiestrator przy integracji liczy zakres względem aktualnego wip.

4. .github/workflows/tauri-gpu3d.yml:170 i :212 oraz tools/gpu3d-czasy.mjs:9 mówią, że etap pomiaru "never fails (its exit code is 0)". FC r1 (uwaga a) pokazał, że przy zamknięciu odbiorcy stdout zmierz kończy się rc=1 (EPIPE). Nit, nie dotyczy rundy 2. Oczekiwana poprawka: poprawić komentarz albo obsłużyć błąd na process.stdout.

5. .github/workflows/tauri-gpu3d.yml:231: komunikat "node is not installed (Setup Node did not finish)". Ubuntu-latest zwykle ma node, więc przy nieudanym Setup Node podsumowanie i tak działa, a komunikat może mylić. Oczekiwana poprawka (opcjonalna): "node is not on PATH".

6. Przy kolejnym przebiegu CI sprawdzić: czasy testów (nagłówek workflow podaje wartości przewidywane, nie zmierzone) oraz czy krok "Timing summary" pojawia się w podsumowaniu joba.

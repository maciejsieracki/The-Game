STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-TESTY-CLIENT-VIEWMODEL-20261224
GOAL: Każdy push zmieniający client, view-model albo ich zależności uruchamia w CI wszystkie testy obu crate'ów, a czerwony test czerwieni CI.
ZMIANY/COMMIT: commit 5625bb113 (baza 151c165ac) na gałęzi claude-wip/d5-testy-client-vm, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-testy-client-vm. Allowlista: tools/rust-lint-coverage.mjs (reguła testów), tools/rust-lint-coverage.test.mjs (nowe testy), .github/workflows/rust-lint.yml (3 linie komentarza przy view-model-tests; nazwy jobów i kroki bez zmian). Razem +138/-4 w trzech plikach. Commit przez git add konkretnych plików, bez git add -A. Raporty 10-operator-r1.md, 12-obrona-r1.md, 14-operator-r2.md pozostają nieśledzone, poza commitem. Zmian w gra/ brak.

TESTY:
- Zarzut 1, mutacja PRZED poprawką (rust-lint.yml:170 zamienione na --no-run, dodany continue-on-error: true, cofane kopią pliku): strażnik pokazuje client jako TESTS OK.
- Zarzut 1, mutacja PO poprawce (ta sama mutacja): exit 1, linia `TESTS MISS   rust-port/client/Cargo.toml - no blocking step runs cargo test in this crate directory`, tests total covered=5 missing=1. Plik przywrócony (cmp identyczny), guard exit 0.
- node --test tools/rust-lint-coverage.test.mjs: 35/35 pass (było 24/24). Na starym tools/rust-lint-coverage.mjs 8 z nowych testów czerwieni się: --no-run, continue-on-error na kroku, continue-on-error na kroku zapisanym w linii myślnika, if: false na kroku, if: ${{ false }}, continue-on-error na jobie, if: false na jobie, warianty atrybutów. Testy zachowania (continue-on-error: false nadal pokrywa, --no-run obok pełnego kroku nie ukrywa pokrycia, cfg(test) nie jest testem) przechodzą na obu wersjach, zgodnie z zamiarem.
- Zarzut 2: git grep -nE '#\[(rstest|test_case)\b|#\[[A-Za-z_][A-Za-z0-9_]*::test\b' -- '*.rs' nie zwraca trafień. Wynik testCrates (hasTests) dla 8 sledzonych Cargo.toml jest identyczny przed i po zmianie wzorca (cmp dwóch zrzutów JSON).
- Zarzut 3, pomiar wariantu (view-model, jeden prywatny CARGO_TARGET_DIR, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0, kolejność clippy, potem test):
  - cargo +1.100.1 clippy --locked --all-targets -- -D warnings: exit 0, real 6,4 s, user 9,5 s, 9 linii Compiling.
  - cargo +1.100.1 test --locked --all-targets --no-fail-fast --no-run (ten sam target, po clippy): exit 0, real 6,8 s, user 14,2 s, 7 linii Compiling: serde_core, zmij, itoa, memchr, serde, serde_json i civ-view-model. Zależności zostały przekompilowane po clippy.
  - Wniosek: artefakty clippy (metadane check) nie są reużywane przez build testów; jeden job zbudowałby zależności dwa razy. Logi: /tmp/claude-0/s/978716030049/scratchpad/vm-clippy.log i /tmp/claude-0/s/978716030049/scratchpad/vm-testbuild.log.
  - Wariant dla client nie został zmierzony na zimno w tej rundzie (pełny przebieg ok. 11 min na obciążonym hoście). Z pomiaru rundy 1: clippy client po testach 30,2 s real. Dodatkowy koszt wariantu z jednym jobem to rząd pół minuty wobec 11 min testów; osobne joby dają równoległość.
- Mutacja strażnika z rundy 1 (usunięcie kroku cargo test) nie była powtarzana; zachowanie reguły dla kroków blokujących nie zmieniło się (testy 24 starych przypadków przechodzą).
- Bramki V8 na drzewie po commicie 5625bb113:
  - actionlint 1.7.12 (.github/workflows/rust-lint.yml): exit 0.
  - node --test tools/*.test.mjs tools/i18n/*.test.mjs: 262/262 pass, 0 fail (było 251).
  - node tools/rust-lint-coverage.mjs: exit 0; fmt: pokryte=7 wyjatki=1 brak=0 nieaktualne=0; testy: covered=6 exceptions=1 missing=0 stale=0.
  - node tools/cargo-locked-check.mjs: naruszeń=0, exit 0.
  - node tools/msrv-spojnosc.mjs: OK, exit 0.
  - KOD-EN (node tools/i18n/check-new-code-en.mjs --mode error --base 151c165ac --head HEAD): 0 trafień, 138 linii dodanych w 3 plikach, exit 0.
  - git diff --check 151c165ac HEAD: exit 0.
- Katalog CARGO_TARGET_DIR tematu usunięty po pomiarze (.target nie istnieje).

BLOKADY: brak blokad technicznych. Zarzut 5 wymaga treści ustalenia Final Control r1, której nie ma w repo (patrz odpowiedź 5).

Uwagi:
- Stopka commita: użyto linii `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z regułą atrybucji sesji, a nie `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu. Ta sama rozbieżność jest w 14-operator-r2.md. Do decyzji Orkiestratora; jeśli wymagana jest dosłowna linia z dispatchu, trzeba ją poprawić przez amend przed integracją.
- Obserwacja, nie naprawiana w tej rundzie: reguła fmt/clippy (tools/rust-lint-coverage.mjs:161-162, wspólna analyzeJob) nadal liczy krok z continue-on-error. Zmierzone: continue-on-error: true na kroku clippy w view-model daje guard exit 0. Zmiana objęła tylko regułę testów, bo fmt/clippy należy do innego tematu (R-CLAUDE-D5-FMT-CLIPPY-WSZYSTKIE-20261223). Propozycja: osobny temat.
- Nie użyto 13-final-control-r1.md z tematu R-CLAUDE-D5-CI-TESTY-WOLNE-20261223 (inny temat, inna gałąź origin).

RUNDY: 2/5 (ostatni werdykt: zarzuty Evaluatora r1, pkt 1-5; ta runda odpowiada na pkt 1-5).
NASTĘPNY KROK: Evaluator r2 na commicie 5625bb113 (pkt 1-4 do weryfikacji; pkt 5 wymaga treści ustalenia FC r1 pkt 2 od Orkiestratora), potem Final Control. Integracja i push tylko po READY_FOR_DEPLOY i osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO

Odpowiedzi na zarzuty Evaluatora (runda 2):

1. PRZYJMUJĘ — tools/rust-lint-coverage.mjs:52 (CARGO_TEST_NO_RUN), :104 (isNonBlockingKey: continue-on-error z wartością innym niż false oraz if: false), :130 (jobBlocking, klucze jobu), :153 (stepBlocking, klucze kroku), :163 (warunek testu: CARGO_TEST i !CARGO_TEST_NO_RUN i jobBlocking i stepBlocking). Dowód: mutacja z zarzutu przed poprawką dawała client jako TESTS OK; po poprawce exit 1 z `TESTS MISS rust-port/client/Cargo.toml`; plik przywrócony, guard exit 0. Testy: tools/rust-lint-coverage.test.mjs:307-368 (8 czerwieni na starym kodzie). Zakres: reguła testów; fmt/clippy bez zmian (patrz uwaga o luce).

2. PRZYJMUJĘ — tools/rust-lint-coverage.mjs:55: TEST_ATTR = /#\[(?:[A-Za-z_][A-Za-z0-9_]*::)?test\b|#\[(?:rstest|test_case)\b/ obejmuje #[tokio::test(...)], #[async_std::test], #[rstest] i #[test_case(...)]; nie łapie #[cfg(test)] ani #[testing_helper]. Testy: tools/rust-lint-coverage.test.mjs:369 (warianty dają hasTests true) i :380 (cfg(test), testing_helper, rstest_helper dają false). Dowód na repo: git grep wariantów w *.rs bez trafień; hasTests dla 8 sledzonych Cargo.toml identyczne przed i po zmianie.

3. PRZYJMUJĘ — pomiar wariantu wykonany (view-model, ten sam target, clippy potem test --no-run): clippy exit 0, real 6,4 s, user 9,5 s; test build exit 0, real 6,8 s, user 14,2 s, 7 linii Compiling z przekompilowanymi serde i innymi zależnościami (logi w /tmp/claude-0/s/978716030049/scratchpad/vm-clippy.log i vm-testbuild.log). Komentarz uzasadnienia dodany w .github/workflows/rust-lint.yml:124-126 (przy view-model-tests). Nazwy jobów, timeouty i kroki bez zmian. Wariant dla client nie zmierzony na zimno w tej rundzie (ok. 11 min na obciążonym hoście); z pomiaru rundy 1 clippy client po testach 30,2 s real. Wybór jobów zostaje do potwierdzenia przez Orkiestratora.

4. PRZYJMUJĘ (obserwacja potwierdzona, bez zmiany w tej rundzie) — git grep -c '#\[test\]' rust-port/engine/src/bridge.rs = 35; '#[path = "../../engine/src/bridge.rs"]' występuje w 6 plikach rust-port/client/tests (advance_turn_cpu_snapshot.rs, bunt_oblezenie_silnik.rs, engine_bridge_renderer.rs, r3d_bitwa_dto_playback.rs, save_load_client.rs, siege_battle_client.rs), czyli 6 x 35 = 210 z 293 wykonań. Poza zakresem tej zmiany; nie zmieniano. Propozycja osobnego tematu, nie zakładana tutaj.

5. DO DECYZJI CZŁOWIEKA — Nie mogę zweryfikować treści ustalenia pkt 2 z Final Control r1 ani sprawdzić, czy była to wada. Dowody braku: `find /` po 13-final-control-r1.md zwraca tylko pliki innych tematów; `git log --all -- 'dyspozycje/autobot/runs/R-CLAUDE-D5-CI-TESTY-CLIENT-VIEWMODEL-20261224/*'` zwraca wyłącznie commit 74b79bc0f (00-dispatch.md); w katalogu runu fraza 'pkt 2' występuje tylko w 14-operator-r2.md, bez treści ustalenia. Treść pkt 2 musi dostarczyć Orkiestrator. Nie przyjmuję i nie odrzucam tego punktu; jeśli pkt 2 był wadą, należy go wskazać przed Final Control.

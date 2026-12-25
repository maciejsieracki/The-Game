# 15-evaluator-r2 — R-CLAUDE-D5-CI-WINDOWS-GPU3D-KOMPILACJA-TESTOW-20261225

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-WINDOWS-GPU3D-KOMPILACJA-TESTOW-20261225
GOAL: Kontrola Windows (tauri-windows-check.yml) kompiluje także kod testów src-tauri dla cech domyślnych i gpu3d; testów nie uruchamiamy i nie wyłączamy.
ZMIANY/COMMIT: oceniany commit `a2c136fe19de8f9de5e54240c1a32af387e8dedf` (gałąź claude-wip/d5-windows-testy), baza f5337bf88d3c351f3cd22cc577733320babde293. Diff względem bazy: 4 pliki, wszystkie na allowliście (workflow +16, tools/bramki-przed-push.map.json +17/-2, nowy tools/tauri-windows-check.test.mjs +275, katalog runu 00-dispatch.md). Runda 2 zmienia wyłącznie tools/tauri-windows-check.test.mjs (cf91395..a2c136: 183+/10-). Brak zmian w gra/, src-tauri/, Cargo.toml, Cargo.lock. Ewaluator nie zmieniał kodu i nie commitował; worktree oceny (detached a2c136) do usunięcia po raporcie.
TESTY: patrz sekcja „Kryteria” i „Ustalenie 1” niżej. Najważniejsze: node --test tools/tauri-windows-check.test.mjs 24/24 zielone; node --test tools/*.test.mjs tools/i18n/*.test.mjs 383/383; bramki K2/map 81/81; actionlint rc 0; KOD-EN rc 0 (0 hit, 0 warning); git diff --check rc 0; cross msvc --all-targets rc 0 dla obu zestawów cech.
BLOKADY: brak blokad technicznych. Windows nie jest zielony: zweryfikowano kompilację krzyżową i strażnik tekstowy, nie CI; rozstrzyga przebieg na windows-latest po wypchnięciu przez dział.
RUNDY: 2/5
NASTĘPNY KROK: Operator, runda 3, ten sam ID: poprawka ustalenia 1 (strażnik czyta klucze if/continue-on-error także w cudzysłowie i w wartości w następnej linii) plus mutacje czerwone dla tych form. Potem Evaluator i Final Control. Bez pushu i deployu.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

1. tools/tauri-windows-check.test.mjs:28-29 (keyValues, wzorzec `^${prefix}(?:- )?${key}:[ \t]*(.+?)[ \t]*$`) oraz :76-77 (stepRuns, if/continue-on-error z bloku kroku) i :53-54 (klucze joba). Strażnik rozpoznaje tylko klucze bez cudzysłowu i wartość w tej samej linii. Poprawne YAML, które wyłącza wymagany krok, zostawia strażnik zielonym (ten sam zarzut, który Final Control w rundzie 1 uznał za FAIL dla luki A). Zmierzone na kopii workflow (prawdziwy plik, przywrócony przez kopię, cmp OK), `node --test tools/tauri-windows-check.test.mjs` i test „workflow: default and gpu3d steps …” zielony w każdym przypadku:
   - (a) `"if": false` na kroku gpu3d (przed `run:`): zielony (fail 0). GitHub Actions honoruje klucz w cudzysłowie, krok zostaje pominięty.
   - (b) `'continue-on-error': true` na kroku gpu3d: zielony (fail 0).
   - (c) `if:` z wartością w następnej linii (`if:` / `          false`): zielony (fail 0). YAML daje wartość „false”, krok pominięty.
   - (d) `"continue-on-error": true` na poziomie joba `check` (po `runs-on:`): zielony (fail 0).
   Dla kontrastu zielone poprawnie (czerwone): `if: false` ZA `run:` (fail 2), `if: false  # komentarz` (fail 2), `if: ${{ false }}` (fail 2), styl flow `- { …, if: false, … }` (fail 6), cudzysłów w `run:` (fail 6).
   Oczekiwana poprawka: w regexach kluczy dopuścić opcjonalne cudzysłowy, np. `["']?if["']?` i `["']?continue-on-error["']?` (w keyValues, stepRuns i dla kluczy jobu). Wartość pusta `if:` lub `continue-on-error:` z wartością w następnej wcięciowo głębszej linii liczyć jako blokadę (fail closed), a `continue-on-error: false` pozostaje dozwolone. Dodać mutacje oczekujące czerwieni: `"if": false`, `'continue-on-error': true`, `if:` z wartością w następnej linii, `"continue-on-error": true` na poziomie joba. Komentarz w raporcie 14-operator-r2 (ograniczenie (a)) należy poprawić: zapis „w tym drugim przypadku czerwień” dotyczy tylko stylu flow; cudzysłowy dają zieleń, a nie czerwień.

2. Nit, 14-operator-r2.md, sekcja „Weryfikacja wykonana w tej rundzie”: liczba „217 dodanych linii w 2 plikach” jest nieaktualna. Obecnie `node tools/i18n/check-new-code-en.mjs --base f5337bf88d3c351f3cd22cc577733320babde293` raportuje 291 linii w zakresie w 2 plikach (test 275 + workflow 16), 0 hit, 0 warning, rc 0. Poprawić liczbę w raporcie; wynik bramki bez zmian.

## Kryteria E1–E8 (pomiar własny, świeży worktree /tmp/claude-0/s/978716030049/scratchpad/eval-MPILACJA-TESTOW-20261225-r2 detached a2c136fe19)

- E1 (PRZED, tylko odczyt gh api, zgodne z 10-operator-r1 i 11-evaluator-r1): run 51736651034: default 06:06:14→06:08:59 = 165 s, gpu3d 06:08:59→06:09:49 = 50 s, job 06:05:13→06:09:52, success. Run 51730479993: default 05:20:26→05:22:34 = 128 s, gpu3d 05:22:34→05:23:13 = 39 s, success. Run 51729646498: default 05:10:28→05:12:12 = 104 s, gpu3d 05:12:12→05:12:43 = 31 s, success. Czas CPU (user) z logów CI niedostępny. Spełnione (wall-clock).
- E2: workflow :103-109 (kroki plain zostają), :115-121 (kroki --all-targets, src-tauri, --locked). Uzasadnienie w komentarzu :111-114. `grep dev-dependencies src-tauri/Cargo.toml` rc 1, brak sekcji. Zestaw cech identyczny. Spełnione.
- E3 (cross, własny pomiar, toolchain 1.100.1, target x86_64-pc-windows-msvc, CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usunięty po bramkach): `cargo +1.100.1 check --locked --target x86_64-pc-windows-msvc --all-targets` rc 0 (1m34s real, 2m28s user; log scratchpad/eval-r2-default.log). `… --all-targets --features gpu3d` rc 0 (36 s real, 56 s user; log scratchpad/eval-r2-gpu3d.log). Jednostka testów biblioteki civ-desktop jest objęta kontrolą: mutacja `const EVAL_MUT_R2: u32 = "not a number"` w `#[cfg(test)]` w src-tauri/src/lib.rs dała rc 101 `could not compile civ-desktop (lib test)`; plik przywrócony przez kopię, cmp OK. Ostrzeżenie „GNU compiler is not supported for this target” z build scriptu to nie błąd. To jest kontrola kompilacji, nie CI; Windows nie jest tym dowiedziony. Spełnione jako kompilacja krzyżowa.
- E4: brak błędów w kodzie testów pod msvc dla obu zestawów cech; brak poprawek w src-tauri. Spełnione.
- E5: własny spis (grep include_str!/include_bytes!/include!/#[path]/env!/option_env! w src-tauri): wszystkie odczyty przy kompilacji leżą w src-tauri/src/** (testdata/*.json, runtime.rs), w src-tauri/capabilities/** (panel_window.rs:746), w src-tauri/frontend-v2/public/map3d/input.js (camera.rs:967, dodany do paths push i pull_request) lub w rust-port/engine/src/** (#[path] lib.rs:11). env!("CARGO_MANIFEST_DIR") (siege_tests.rs:1563, render_payload.rs:584) to wartość stała lub odczyt w czasie uruchomienia testów, nie przy kompilacji. Brak src-tauri/tests, benches, examples. Spełnione. Uwaga poza ustaleniem: src-tauri/icons nie jest w paths (odczyt przez tauri-build, nie przez kod testów), jak w 13-final-control-r1.
- E6: timeout-minutes: 60 bez zmian (workflow :86). Dodatkowy czas to szacunek operatora (+30–90 s), nie pomiar. Spełnione jako szacunek oznaczony jako szacunek.
- E7: `node --test tools/bramki-przed-push.test.mjs tools/cargo-locked-check*.test.mjs` 81/81 (w tym K2); `tools/bramki-przed-push.map.json` parsuje się jako JSON; bramka `tauri-windows-check-straznik` w mapie i w `lokalne` workflow. Mutacje usunięcia `--all-targets` z obu kroków dają czerwień (testy mutacji w pliku przechodzą). Gap-y z rundy 1 (FC): luka A (klucze joba za `steps:`) zamknięta: mutacja J (`    if: false` za ostatnim krokiem joba) → czerwień (fail 2). Luka B (zielony duplikat w innym jobie): zamknięta: mutacja K (wyłączony krok gpu3d + zielony duplikat w shared-deps-guard) → czerwień (fail 2). Nit 4 (komunikat „is disabled”) potwierdzony testem. Pozostaje ustalenie 1. Spełnione dla kryteriów dispatchu; strażnik nie jest szczelny (ustalenie 1).
- E8: actionlint .github/workflows/tauri-windows-check.yml rc 0 (oraz wszystkie .github/workflows/*.yml rc 0). `node --test tools/*.test.mjs tools/i18n/*.test.mjs` 383/383, rc 0. KOD-EN `--base f5337bf88d3c351f3cd22cc577733320babde293`: rc 0, 0 hit, 0 warning. `git diff --check f5337bf88d…a2c136fe19`: rc 0. Spełnione.

## Ustalenia rundy 1 (Final Control, 13-final-control-r1.md) — status

- Zarzut 1, luka A: zamknięta (mutacja J czerwona, test „placed after its steps” obecny).
- Zarzut 1, luka B: zamknięta (mutacja K czerwona, filtr runs-on: windows-latest w findProblems :121).
- Mutacje oczekujące czerwieni: obecne (24 testy w pliku).
- Nit 4: zamknięty.

## Zakres i granice

- Allowlista: diff bazy zawiera wyłącznie pliki z allowlisty dispatchu. Brak zmian w gra/, src-tauri/, Cargo.toml, Cargo.lock. Brak pushu, merge, PR, uruchomienia aplikacji natywnej. npm ci nie był potrzebny.
- Mutacje wykonane na kopiach pliku workflow w worktree ewaluatora, przywrócone przez kopię (cmp OK). Worktree ewaluatora i katalog .target usunięte po raporcie.
- Odczyty CI tylko przez gh api (read-only).

## Werdykt

FAIL, runda 2/5. Kryteria E1–E8 z dispatchu są spełnione. Jedna realna luka w strażniku, który ten temat dodaje: poprawne YAML z kluczem w cudzysłowie albo z wartością w następnej linii wyłącza wymagany krok Windows, a strażnik zostaje zielony. Ta sama klasa co luka A z rundy 1, którą FC uznał za FAIL. Obrona powinna naprawić ustalenie 1 przed FC.

DEPLOY/PUSH: NIE WYKONANO

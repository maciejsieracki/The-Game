STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-DATA-REPIN-COUNTERS-20261225 (poz. 63 D6)
GOAL: rust-port/engine/data/counters.json bajt w bajt równy gra/data/counters.json z pinu 07d2fbd72; Falangite atakujący Spearman dostaje w walce silnika mnożnik 1.30 jak w webie.
ZMIANY/COMMIT: ocena commita bd528a8f23eb1d67562cdb17eb1bf16a657b7503 (runda 2). Zakres tematu (diff względem wip 8806a6b28f, bo f4c0746c3f scala wip): rust-port/engine/data/counters.json (+1 wiersz Falangite->Spearman), rust-port/engine/src/data/units_combat.rs (komentarz 18 reguł), rust-port/engine/tests/data_units_combat.rs (18), rust-port/engine/tests/p6_repin_counters.rs (nowy), tests/suites/g09-g12.rs i README.md (przeniesienie modułów, zgodne z generate.py --check), engine/Cargo.toml bez zmian, dyspozycje/autobot/runs/R-CLAUDE-D6-DATA-REPIN-COUNTERS-20261225/** (raporty). Poza allowlistą: brak. gra/ nietknięte. Uwaga: diff względem bazy 05d11581d obejmuje ~285 commitów wip (inne tematy); ocena dotyczy wyłącznie commitów D6-63.
TESTY (ewaluator, świeży worktree --detach bd528a8f23, CARGO_TARGET_DIR prywatny, cargo +1.100.1 --locked):
  - K1: cmp counters.json z `git show 07d2fbd72:gra/data/counters.json` = IDENTYCZNE; sha256 ebb07f4e554ae416f2b5a9a8be8cc00876e94ec1a34eb94eb245205ac094d129 (zgodny z EXPECT_COUNTERS_SHA256 w p6_counter_falangita.rs). 18 reguł.
  - K3 czerwony na starym pliku: counters.json z 05d11581d podmieniony lokalnie w worktree -> suite_g09 p6_repin_counters: 4 FAILED (left 17, right 18; got 1, expected 1.30). Plik przywrócony (git checkout).
  - K3 zielony na nowym: suite_g09 p6_repin_counters 4 passed; suite_g04 382 passed (4 ignored); suite_g09 408 passed; suite_guard 7 passed; suite_g01 536 passed; EXIT 0.
  - git diff --check (8806a6b28f..bd528a8f23): czysto.
  - python3 rust-port/engine/tests/suites/generate.py --check: OK.
  - Skan dodanych linii kodu pod kątem polskich liter: 0 trafień (jedyny hit to klucz JSON "Typ atakujący" w danych pinu, nie kod).
  - NIE uruchomiono: clippy, fmt, cargo +1.88.0 check, pełny cargo test, bramki-przed-push (patrz BLOKADY).
  - Ścieżki K2 zweryfikowane w kodzie: counter_multiplier_pin czyta wyłącznie rows z norm_counters(counters.json) (siege_battle_session.rs:235, :1013); derived counter_multiplier_value tylko w combat.rs:190-205; ai_turn_attack.rs (resolve_auto_battle_by_power) nie zawiera odwołań do counter*; ai_auto_siege.rs/city_capture_apply.rs bez odczytu przewag. Brak podwójnej premii: counter_multiplier zwraca bonus jawny LUB wartość tabeli, nie sumę.
BLOKADY:
  1. K4 niespełnione literalnie: rust-port/engine/data/derived/counter-multipliers.json NIE został wygenerowany własnym generatorem (gen-counter-web.mjs); operator (14-operator-r2.md, pkt 2) podaje uzasadnienie formatu (deny_unknown_fields w src/data/derived.rs:~655 wymaga pola `meta`), ale zmiana derived.rs jest poza allowlistą. Wartości 64/64 są zgodne z generatorem na pinie (weryfikacja operatora, nie powtórzona przeze mnie), a nagłówek meta.pin_web = edb8fb56 jest przestarzały. K4 wymaga regeneracji albo jawnej decyzji właściciela o wyjątku z listą plików i uzasadnieniem.
  2. Bramka: bramki-przed-push EXIT 2 (actionlint nieuruchomiony, brak narzędzia). Dispatch wymaga bramki; czerwona/niepełna bramka blokuje. Wymagane: uruchomić actionlint albo jawna decyzja właściciela o pominięciu kroku. Ewaluator nie potwierdził 23 zielonych kroków.
  3. Nie re-mierzono w tej rundzie: clippy -D warnings, fmt --check, cargo +1.88.0 check (MSRV), pełny cargo test silnika. Operator podaje EXIT 0 / 5832 passed po R2; zalecane powtórzenie przed Final Control.
RUNDY: 2/5 (ocena ewaluatora, runda 2)
NASTĘPNY KROK: (1) Operator: wykonać regenerację counter-multipliers.json własnym generatorem albo przedstawić właścicielowi decyzję o wyjątku K4 (z listą plików w allowliście lub zmianą derived.rs jako osobnym krokiem); (2) uruchomić actionlint albo uzyskać decyzję o pominięciu, potem ponowić bramki-przed-push na commicie; (3) powtórzyć clippy, fmt, MSRV check i pełny cargo test po zmianach. Następnie Final Control.
DEPLOY/PUSH: NIE WYKONANO

ZALECENIA NAPRAWCZE (ustalenia, każde do poprawki przez Operatora):
1. rust-port/engine/data/derived/counter-multipliers.json: regeneracja własnym generatorem (gen-counter-web.mjs) albo jawna decyzja właściciela o wyjątku K4 z uzasadnieniem i aktualizacją meta.pin_web (edb8fb56 -> 07d2fbd72) w zakresie allowlisty.
2. Bramka bramki-przed-push: actionlint uruchomić (lub zarejestrować decyzję właściciela o pominięciu) i potwierdzić EXIT 0 na commicie.
3. Raport K2 (14-operator-r2.md, wiersz „Podgląd siły”): oznaczyć jako brak produkcyjnego wywołania (combat::resolve_combat, combat.rs:321, bez wywołania poza testami/wrapperem), a nie jako ścieżkę walki w grze.
4. Powtórzyć clippy --all-targets -D warnings, fmt --check, cargo +1.88.0 check i pełny cargo test silnika po ostatniej zmianie kodu/danych.

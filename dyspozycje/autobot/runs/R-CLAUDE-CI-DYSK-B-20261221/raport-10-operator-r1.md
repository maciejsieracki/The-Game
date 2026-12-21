STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS
TEMAT: R-CLAUDE-CI-DYSK-B-20261221
GOAL: odczyt przebiegu rust-engine.yml dla SHA >= 01e04145c i poprawka w workflow, jesli mieści się w allowliście
ZMIANY/COMMIT: .github/workflows/rust-engine.yml (+6: krok "Disable autocrlf" przed Checkout w jobie Windows); commit w gałęzi claude-wip/ci-dysk-b
TESTY (odczyt CI, REST), run 50699123907, SHA 8ce529586 (potomek 01e04145c), completed/failure:
 Linux (job 156443665076): Free disk space OK (df /: wolne 86G -> 105G, uzyte 59G -> 40G); Checkout, Rust, Format check, Public parity OK; "All engine targets" FAILURE (00:14:58-00:23:15); Clippy/bench compile/bench smoke SKIPPED.
   Przyczyna: rust-port/engine/tests/p6_1d_civ_bonuses.rs:190 strip_diacritics_matches_web_function_cut_verbatim, hash BMP 12cc31aa31b5d688 != oczekiwany 5e5e4051ab607c5e (reszta testow ok, m.in. 220 unit). Hipoteza (NIE_ZMIERZONO): nowszy Unicode w stable Rust niz w ICU Node generujacym wektor; lista wyjatkow A7CE/A7D2/A7D4 (linia 170) niepelna. Wymaga zmiany kodu Rust/testu - poza allowlista.
 Windows (job 156443664764): Format check (batched) OK (brak bledu os 206); Public parity OK; "All engine targets" FAILURE (00:13:41-00:20:59); reszta SKIPPED. Przyczyna: rust-port/engine/tests/assets_manifest.rs:210:27 i :238 (12 z 13 testow) - manifest TSV ma CRLF ("...dest_rust_port_path\r") przez core.autocrlf=true na runnerze. Poprawka w workflow wprowadzona (nieweryfikowana - brak re-runu, zakaz). Uwaga: cargo test zatrzymuje sie na pierwszym padajacym binarium, wiec dalsze testy Windows moga ujawnic kolejne problemy; Clippy i bench w obu jobach nadal NIE_ZMIERZONO.
 Inne przebiegi (starsze SHA, nie >= 01e04145c): b502de5c6 run 50697350095 failure.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja commita i push (orkiestrator); nowy temat Rust: test strip_diacritics BMP (Linux) - rozstrzygnac zgodnosc wersji Unicode; potem ponowny odczyt CI (Clippy, bench).
DEPLOY/PUSH: NIE WYKONANO

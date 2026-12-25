# 11-evaluator-r1 — R-CLAUDE-D5-CI-WINDOWS-GPU3D-KOMPILACJA-TESTOW-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-WINDOWS-GPU3D-KOMPILACJA-TESTOW-20261225
GOAL: Kontrola Windows (tauri-windows-check.yml) kompiluje także kod testów src-tauri dla cech domyślnych i gpu3d; testów nie uruchamiamy i nie wyłączamy.
ZMIANY/COMMIT: ocenia commit `cf91395c93f6a2b5351f8c560958e1698c6c64c5` (gałąź claude-wip/d5-windows-testy), baza f5337bf88d3c351f3cd22cc577733320babde293. Diff względem bazy: 4 pliki, wszystkie w allowliście: `.github/workflows/tauri-windows-check.yml` (+16), `tools/bramki-przed-push.map.json` (+17/-2), nowy `tools/tauri-windows-check.test.mjs` (+102), `dyspozycje/.../00-dispatch.md` (katalog runu). Brak zmian w `gra/`, `src-tauri/`, Cargo.toml i Cargo.lock. Ewaluator nie zmieniał kodu i nie commitował. Worktree oceny (detached cf91395) usunięty, prywatny target usunięty.
RUNDY: 1/5

## Ustalenia

1. tools/tauri-windows-check.test.mjs:25-31 (stepRuns) i :51-60 (findProblems): strażnik sprawdza tylko obecność linii `run:` z dokładnym tekstem i katalogiem. Nie odrzuca kroku wyłączonego przez `if:` albo `continue-on-error:`. Zmierzone: w kopii workflow dopisanie `if: false` do kroku `cargo check --locked --all-targets --features gpu3d` (.github/workflows/tauri-windows-check.yml:119-121) daje `node --test tools/tauri-windows-check.test.mjs` 5/5 zielone, czyli krok po cichu przestaje kompilować testy gpu3d na Windows, a strażnik tego nie zauważa. Poprawka (Obrona): w stepRuns zbierać także klucze `if:` i `continue-on-error:` z bloku kroku; findProblems ma zgłaszać wymagany krok, który ma `if:` (inny niż brak) albo `continue-on-error: true`; dodać dwa testy mutacji (`if: false`, `continue-on-error: true`) oczekujące czerwieni. Waga: nie blokuje kryteriów E1–E8 (mutacja wymagana przez dispatch działa), ale strażnik ma chronić właśnie te kroki.

Brak innych ustaleń. Wykonane sprawdzenia nie wykazały błędów w kodzie testów pod Windows (E4), błędów w spisie ścieżek (E5) ani niezgodności map/strażników (E7).

## TESTY

E1 (pomiar PRZED, zweryfikowany niezależnie przez `gh api`, tylko odczyt; kroki z czasami z jobs API):
- run 51736651034 (head b7825f70): default 06:06:14→06:08:59 = 165 s; gpu3d 06:08:59→06:09:49 = 50 s; job success.
- run 51730479993 (head 9acda14d): default 05:20:26→05:22:34 = 128 s; gpu3d 05:22:34→05:23:13 = 39 s; success.
- run 51729646498 (head 1b696bfd): default 05:10:28→05:12:12 = 104 s; gpu3d 05:12:12→05:12:43 = 31 s; success.
- Zgodne z tabelą operatora. Jobs mają tylko dwa kroki `cargo check` (potwierdza stan PRZED). Rozrzut 104–165 s wynika z obciążenia współdzielonych rdzeni; czas CPU z logów CI niedostępny.

E2 (decyzja i uzasadnienie): potwierdzone. Kroki kodu głównego zostają (workflow:105, :109), `--all-targets` dochodzi jako dwa osobne kroki (:117, :121) w `src-tauri`, z `--locked`. Uzasadnienie zgodne z faktem: `src-tauri/Cargo.toml` nie ma `[dev-dependencies]` (zweryfikowane odczytem pliku), więc zestaw cech obu kroków jest identyczny. Komentarz po angielsku (:111-114).

E3 (cross-check przed CI; toolchain 1.100.1, target x86_64-pc-windows-msvc zainstalowany, na commicie cf91395, CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0):
- `cargo +1.100.1 check --locked --target x86_64-pc-windows-msvc --all-targets` → exit 0 (Finished, 1m30s real). Artefakty civ_desktop_lib (lib i test) obecne w targecie.
- `… --all-targets --features gpu3d` → exit 0 (27,9 s real). Krate windows i civ-renderer w logu.
- Ostrzeżenie `civ-desktop@0.1.0: GNU compiler is not supported for this target` (build script crate cc) to ostrzeżenie, nie błąd.
- Mutacja potwierdzająca, że kod testów jest kompilowany na celu msvc: wstrzyknięcie błędnego typu do `mod tests` w src-tauri/src/lib.rs (cfg(test), cechy domyślne) → rc 101, `could not compile civ-desktop (lib test)`. Ta sama mutacja w src-tauri/src/gpu3d/camera.rs (cfg(test), gpu3d) → rc 101. Pliki przywrócone przez kopię, `cmp` OK, git status czysty.
- To jest kontrola kompilacji krzyżowej, nie CI. Windows NIE jest tym samym zielony; rozstrzyga CI po wypchnięciu przez dział.

E4 (błędy w kodzie testów pod Windows): brak. Oba zestawy cech przechodzą na msvc z --all-targets (E3), więc nie ma czego poprawiać. Testów nie wyłączono.

E5 (spis odczytów przy kompilacji, niezależne grep po src-tauri, include_str!/include_bytes!/#[path]/env!/include!):
- src-tauri/src/gpu3d/**: include_str! testdata/*.json (23 pliki json w src/gpu3d/testdata, cfg(test)) i runtime.rs (build_ghost.rs:1237) → pokryte przez `src-tauri/src/**`.
- src-tauri/src/gpu3d/panel_window.rs:746 → `src-tauri/capabilities/battle-panels.json` → pokryte przez `src-tauri/capabilities/**`.
- src-tauri/src/gpu3d/camera.rs:967 → `src-tauri/frontend-v2/public/map3d/input.js` → dodane do paths obu zdarzeń (workflow:23, :52). Plik jest śledzony w git.
- src-tauri/src/lib.rs:11 `#[path = "../../rust-port/engine/src/bridge.rs"]` → pokryte przez `rust-port/engine/src/**`. bridge.rs nie ma własnych include.
- env!("CARGO_MANIFEST_DIR") w siege_tests.rs:1563 i render_payload.rs:584 → wartość zmiennej, nie odczyt przy kompilacji. Odczyt frontend-v2/src/rendering/fixtures (render_payload.rs:584) następuje dopiero w czasie uruchamiania testów (informacyjnie: nie jest częścią `cargo check`; gdyby job kiedyś uruchamiał testy, ścieżka trzeba by dodać).
- rust-port/engine/src/domain/unit_replace_wiring.rs:163 czyta ../../tests/p6_repin_unit_replace_vectors/ — w cfg(test) zależności engine; nie jest kompilowane przez src-tauri --all-targets (zależności nie kompilują cfg(test)).
- src-tauri/Cargo.toml: brak [dev-dependencies]. Pakiety path nie kompilują swoich dev-deps przy tym celu.
- Wniosek: zbiór ścieżek w paths jest kompletny dla compile-time reads. Zgodne z opisem operatora (jego liczba 23 testdata json jest poprawna).

E6: timeout-minutes: 60 bez zmian (workflow:86). Dodatkowy czas to szacunek operatora (+30–90 s), nie pomiar; zgodnie z dispatchem faktyczny czas poda CI.

E7 (mapa i strażniki):
- node --test tools/tauri-windows-check.test.mjs: 5/5. node --test tools/bramki-przed-push.test.mjs: 63/63 (w tym K2).
- Mutacja w kopii workflow: usunięcie `--all-targets` z kroku default → guard rc czerwony (4 pass / 1 fail); przywrócenie `cmp` OK. Usunięcie z gpu3d: czerwony w operatora (potwierdzone zapisem testów mutacji).
- Mutacja `if: false` na kroku gpu3d → guard 5/5 zielony (patrz ustalenie 1).
- tools/bramki-przed-push.map.json: poprawny JSON; bramka `tauri-windows-check-straznik` (szybka, node --test) i reguła wzorców są spójne; `tauri-windows-check.yml.lokalne` zawiera nową bramkę; wyjątek workflow usunięty (pokrywa go strażnik), input.js dodany do wyjątków.
- cargo-locked-check.mjs, msrv-spojnosc.mjs, rust-lint-coverage.mjs, cargo-lock-wersje.mjs: wszystkie rc 0.

E8 (bramki końcowe, na cf91395):
- actionlint .github/workflows/tauri-windows-check.yml: rc 0.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 364 pass, 0 fail.
- node tools/i18n/check-new-code-en.mjs --base f5337bf88d3c351f3cd22cc577733320babde293: rc 0, 0 hit, 0 warning, 118 linii w 2 plikach.
- git diff --check f5337bf88..cf91395: czysto.

## BLOKADY

- Brak blokad technicznych. Windows nie jest dowiedziony lokalnie: wynik msvc to kontrola kompilacji, nie CI (zgodnie z regułą przeciw samooszukiwaniu).
- Ustalenie 1 wymaga poprawki strażnika przed uznaniem E7 za w pełni szczelne.

## NASTĘPNY KROK

Obrona (runda 1): wprowadzić poprawkę ustalenia 1 w tools/tauri-windows-check.test.mjs (wykrywanie if:/continue-on-error: na wymaganych krokach + testy mutacji), bez zmiany kodu głównego, Cargo.* i gra/. Potem Final Control, po READY_FOR_DEPLOY osobna autoryzacja na push.

DEPLOY/PUSH: NIE WYKONANO

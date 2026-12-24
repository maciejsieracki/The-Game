# 00-dispatch — R-CLAUDE-D5-MSRV-DEKLARACJA-20261223

TEMAT: R-CLAUDE-D5-MSRV-DEKLARACJA-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 570ff363b683e39114cd78ea436a1739fb44fd2e
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-msrv, gałąź claude-wip/d5-msrv

## WYZWALACZ
Rejestr D5 poz. 37. src-tauri/Cargo.toml deklaruje rust-version 1.77.2, rust-port/engine nie deklaruje nic, a rust-port/engine/src/bridge.rs (allocate_session_generation) używa AtomicU64::try_update, stabilnego dopiero od nowego wydania Rust. Ostrzeżenie clippy::incompatible_msrv jest wyciszone w src-tauri/src/lib.rs:14. view-model, client, renderer, i18n, spike deklarują 1.87; CI (rust-renderer.yml) sprawdza 1.87.0 tylko dla renderera, reszta idzie na stable. Poz. 24 (rust-port/engine/Cargo.toml, blok celów testowych, rust-engine.yml) jest po Final Control i wejdzie na wip osobno: nie dotykaj bloku GENERATED TEST TARGETS.

## NAJPIERW — stan PRZED
1. Tabela: crate → rust-version → zależności lokalne → które CI go buduje i jaką wersją.
2. Pomiar, nie wnioskowanie: `cargo +<wersja> check --locked` dla każdego crate'a (engine, src-tauri z cechami domyślnymi i gpu3d, client, view-model, i18n, renderer), z podaną najniższą działającą wersją i pierwszym błędem o wersję niżej. Najwyższe rust-version wśród zależności zewnętrznych z Cargo.lock (cargo metadata).
3. Pełna lista miejsc w kodzie własnym wymagających Rust nowszego niż 1.87 (clippy incompatible_msrv z msrv 1.87).

## GOAL
Każdy crate deklaruje najniższą wersję Rust, na której naprawdę się buduje, i CI wykrywa, gdy kod zacznie wymagać nowszej.

## KRYTERIA KOŃCA (binarne)
- K1: jedna wspólna wersja dla crate'ów portu. Preferowane 1.87 (już zadeklarowana w pięciu crate'ach i wymagana przez wgpu). Miejsca wymagające nowszej wersji zastąp równoważnikiem dostępnym w 1.87 (np. fetch_update zamiast try_update), jeśli zachowanie jest identyczne i jest ich mało (do 10). Jeśli zależność zewnętrzna wymusza wyższą wersję, przyjmij najniższą zmierzoną i opisz pakiet, który ją wymusza.
- K2: rust-version ustawione w engine i src-tauri; wszystkie deklaracje zgodne; wyciszenie incompatible_msrv usunięte; clippy -D warnings zielone na stable dla wszystkich crate'ów.
- K3: `cargo +<MSRV> check --locked` zielone dla każdego crate'a z listy (wynik w raporcie per crate).
- K4: CI: krok sprawdzający MSRV dla engine i src-tauri (rozszerzenie istniejącego joba albo osobny lekki job), z --locked, permissions contents: read, concurrency, timeout z pomiaru; plus strażnik spójności deklaracji (skrypt node z testem), który czerwieni, gdy crate nie ma rust-version albo ma inną niż wspólna.
- K5: mutacje: ponowne użycie try_update → czerwony check na MSRV; usunięcie rust-version z jednego crate'a → czerwony strażnik.
- K6: zachowanie allocate_session_generation bez zmian (test monotoniczności i przepełnienia, jeśli go nie ma).
- K7: przebieg CI na gałęzi — po pushu przez dział; w raporcie NIE WYKONANO (nie jest powodem DECISION_REQUIRED).

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz pisania „buduje się na 1.87” bez wklejonej komendy z tą wersją i kodu wyjścia. Windows niezmierzony lokalnie: napisz to wprost.

## ALLOWLISTA
Cargo.toml crate'ów własnych (tylko rust-version i komentarz), Cargo.lock tylko jeśli zmiana jest konieczna i uzasadniona, miejsca w src wymagające nowszego Rust (K1), src-tauri/src/lib.rs (zdjęcie wyciszenia), .github/workflows/{rust-lint,rust-renderer,tauri-windows-check}.yml lub nowy msrv.yml, nowy strażnik w tools/ z testem, tools/rust-lint-coverage.* tylko gdy wymaga tego strażnik, raporty w runs/<ID>/. Nie zmieniaj rust-engine.yml ani frontendu. Komentarze w nowym kodzie po angielsku.

## BRAMKI
fmt, clippy -D warnings dla zmienionych crate'ów, testy engine dotyczące bridge (bridge_contract), testy client i view-model, tools/cargo-locked-check.mjs, tools/rust-lint-coverage.mjs, tools/cargo-lock-wersje.mjs z testami, actionlint, tools/i18n/check-new-code-en.mjs, git diff --check. Trailer commitu wyłącznie „Co-Authored-By: Claude <noreply@anthropic.com>”. Raport etapu zapisz jako plik .md w runs/<ID>/ (10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, 13-final-control-r1.md).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK DZIAŁU D5 (2026-12-23, przed rundą 2) — rozstrzygnięcia techniczne, R-PROC §10
Rozstrzyga dział D5; orkiestrator dostaje informację w meldunku.
- D1 (K1): wspólna wersja 1.88 przyjęta (wymuszają ją zależności zewnętrzne src-tauri: darling, plist, time, icu_*). Przypięcie ordered-float 5.4.0 w src-tauri/Cargo.lock przyjęte.
- D2 (K2): wariant (a). Allowlista rozszerzona o src-tauri/src/render_payload.rs i src-tauri/src/gpu3d/mod.rs, wyłącznie trzy miejsca manual_is_multiple_of (282, 399; 471), zamiana na is_multiple_of bez zmiany zachowania. Lint włączył się przez podniesienie rust-version, więc należy do tematu. Sprawdź też clippy src-tauri dokładnie tymi komendami, których używają rust-lint.yml i tauri-windows-check.yml (cechy domyślne i gpu3d) oraz testy src-tauri dotyczące render_payload i gpu3d, które da się uruchomić bez GPU.
- D3: kod testów silnika niekompilujący się na 1.88 (tests/p6_forced_war_g2.rs:151, E0716) zostaje poza bramką MSRV; bramka obejmuje kod biblioteki i bridge_contract. Zapisz to jawnie w msrv.yml i w raporcie.
- D4: przypięcie ordered-float ma być chronione: strażnik lub job MSRV z --features gpu3d musi czerwienić, gdy ktoś podniesie tę paczkę ponad wersję zgodną z 1.88. Pokaż to mutacją.
- D5: K7 robi dział po pushu, nie jest zarzutem. Nowe commity wyłącznie z „Co-Authored-By: Claude <noreply@anthropic.com>”; istniejących nie przepisujemy.

## DOPISEK DZIAŁU D5 — RUNDA 3 (2026-12-24, po CI 51473186963)
Wyzwalacz: CI używa stable 1.100 (kontener domyślnie 1.97). Po rust-version 1.88 clippy 1.100 zgłosił chunks_exact_to_as_chunks w rendererze, a `fetch_update` wprowadzone w rundzie 1 jest w nowym Rust oznaczone jako wycofywane na rzecz `try_update` (1.95+), więc żadne z nich nie buduje się czysto na 1.88 i 1.100. Poprawkę przygotował dział; ocenia ją Evaluator i Final Control.
- R3-1: rust-port/engine/src/bridge.rs, next_session_generation: pętla compare_exchange_weak, bez try_update i fetch_update; zachowanie (kolejne wartości, ostatnia reprezentowalna, przepełnienie bez zawinięcia i bez zmiany licznika) jak w testach.
- R3-2: chunks_exact_to_as_chunks wyłączony jawnie z powodem w [lints] renderera (23 miejsca) i src-tauri (34); kod D1/D2/D3 nieprzepisywany; w view-model (2 miejsca w teście) kod poprawiony.
- R3-3: engine_inputs (D1-5) we wspólnej wersji 1.88, w strażniku i zadaniu libs.
- R3-4: bramki na trzech wersjach: `cargo +1.100.1 clippy … -D warnings` (jak CI), domyślny stable, `cargo +1.88.0 check --locked`; dla wszystkich crate'ów, src-tauri także z gpu3d, renderer także z gpu. src-tauri wymaga katalogu frontend-v2/dist (npm run build w src-tauri/frontend-v2 albo pusty index.html, usunięty po bramkach).
Allowlista rundy 3: jak wyżej plus rust-port/view-model/tests/pin_vectors.rs, rust-port/renderer/tools/web_compare/engine_inputs/Cargo.toml, [lints] w Cargo.toml renderera i src-tauri. CI i atrybucja nie są powodem DECISION_REQUIRED.

## DOPISEK DZIAŁU — po Final Control rundy 3 (2026-12-24)
- Dołączono wip (konflikt w rust-port/engine/src/bridge.rs: dwa moduły testów w tym samym miejscu; zostały oba). Bramki po scaleniu: fmt, check 1.88.0 i clippy 1.100.1 dla 7 crate'ów, także z gpu i gpu3d, oraz bridge_contract: zielone.
- Uwaga o nieaktualnym „(1.87)” w trzech plikach .cargo/config.toml: poprawiona przez dział (tylko komentarz, po Final Control). „1.87.0” w renderer/Cargo.toml:60 i :72 zostaje: to opis pomiaru z P4-29/P4-30.
- Trailer Claude-Session jest dozwolony; commitów nie przepisujemy. Zakres przy integracji oceniać względem wip, nie bazy ze zlecenia. Dopisek rundy 3 dział wydał przed zmianami; wszedł jednym commitem z kodem.

# 00-dispatch — R-CLAUDE-D5-CARGO-LOCK-SPOJNOSC-20261223

TEMAT: R-CLAUDE-D5-CARGO-LOCK-SPOJNOSC-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 95a54afbbe09fe5a4c3abd611211b694bb30f7ab
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-cargo-lock, gałąź claude-wip/d5-cargo-lock

## WYZWALACZ
Rejestr D5 poz. 18. Recon na BAZIE: w .github/workflows komendy cargo bez --locked to rust-engine.yml:83, 87, 193, 197 (clippy, bench --no-run; Linux i Windows) oraz tauri-windows.yml:62 (`cargo tauri build`). Bez --locked cargo może po cichu przeliczyć lockfile i CI sprawdza inne wersje niż zapisane w repo.

## NAJPIERW — stan PRZED
1. Potwierdź listę własnym przeszukaniem wszystkich workflow (także komend wieloliniowych i wywołań przez skrypty z .github/scripts i tools/).
2. Dla każdego crate'a z Cargo.lock (rust-port/{client,engine,i18n,renderer,spike-gpu-embed,view-model}, src-tauri) uruchom `cargo metadata --locked --format-version 1 >/dev/null` i zapisz kod wyjścia. To tania kontrola: nie kompiluje.
3. Wypisz pakiety, które w różnych lockfile'ach mają różne wersje (co najmniej zależności bezpośrednie wspólne dla crate'ów linkowanych razem przez src-tauri).

## GOAL
Każda komenda cargo w CI, która rozwiązuje zależności, używa zapisanego lockfile'a, a nieaktualny Cargo.lock daje czerwone CI.

## KRYTERIA KOŃCA (binarne)
- K1: wszystkie komendy cargo w .github/workflows rozwiązujące zależności mają --locked (dla `cargo tauri build` przez argumenty przekazane do cargo; składnię potwierdź w pomocy/dokumentacji zainstalowanej wersji tauri-cli z tauri-windows.yml, nie z pamięci). Komendy, które zależności nie rozwiązują (cargo fmt), bez zmian.
- K2: strażnik `tools/cargo-locked-check.mjs` (Node, bez nowych zależności) kończy się kodem ≠ 0 i podaje plik:linia, gdy workflow zawiera komendę cargo bez --locked, oraz sprawdza `cargo metadata --locked` dla każdego śledzonego Cargo.lock z sąsiednim Cargo.toml. Wyjątki tylko jawne, z powodem w kodzie.
- K3: test strażnika `tools/cargo-locked-check.test.mjs`: przypadek poprawny i co najmniej: brak --locked w komendzie jednoliniowej, w bloku wieloliniowym, --locked tylko w komentarzu, --locked po `--` (nie działa dla cargo), nieaktualny lockfile w kopii tymczasowej. Test musi czerwienieć po zepsuciu strażnika (pokaż mutację).
- K4: strażnik uruchamiany w CI jako osobny, krótki workflow albo krok; wyzwalacze obejmują .github/workflows/**, **/Cargo.toml i **/Cargo.lock poza gra*. Uzasadnij wybór miejsca w raporcie.
- K5: raport różnic wersji między lockfile'ami. Same różnice opisz, NIE ujednolicaj wersji (podniesienie wersji to osobny temat). Lockfile zmieniaj tylko, gdy `--locked` na nim faktycznie zawodzi, i tylko minimalnie.
- K6: przebieg CI na gałęzi — po pushu przez dział, poza etapami agentów; w raporcie wpisz NIE WYKONANO.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz uznania strażnika za działający bez pokazania, że czerwienieje na BAZIE (przed poprawką K1) i na każdym złym przypadku z K3. Kody wyjścia wklejaj z uruchomienia.

## ALLOWLISTA
.github/workflows/rust-engine.yml, .github/workflows/tauri-windows.yml (tylko dopisanie --locked w istniejących komendach), nowy .github/workflows/cargo-locked.yml, tools/cargo-locked-check.mjs, tools/cargo-locked-check.test.mjs, Cargo.lock wymienionych crate'ów (tylko w granicach K5), raporty w runs/<ID>/.
Równolegle nad rust-engine.yml i tauri-windows.yml mogą pracować tematy 24 i 14, nad rust-renderer.yml inne działy: nie zmieniaj tam niczego poza tą listą.

## BRAMKI
Test strażnika, strażnik na repo (exit 0), `actionlint` na zmienionych workflow (jest w /usr/local/bin), `git diff --check`. Bez pełnego cargo test: temat nie zmienia kodu Rust.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

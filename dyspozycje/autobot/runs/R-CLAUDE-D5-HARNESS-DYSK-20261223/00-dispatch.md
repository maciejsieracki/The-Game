# 00-dispatch — R-CLAUDE-D5-HARNESS-DYSK-20261223

TEMAT: R-CLAUDE-D5-HARNESS-DYSK-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: f212debbe08d1492058f1038894b4a5455af9e79
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-harness-dysk, gałąź claude-wip/d5-harness-dysk

## WYZWALACZ
Rejestr ZADANIA-DZIALOW.md, D5 poz. 8 (Q42); poz. 2 czeka na decyzję, poz. 5–6 na zwolnienie rust-renderer.yml.

## STAN PRZED
Katalogi Cargo (target/debug/deps, .target w worktree, współdzielony CARGO_TARGET_DIR) zbierają stare binarki testowe tego samego testu z różnymi haszami. Sprzątanie robione ręcznie usuwało binarki w trakcie cudzego przebiegu („never executed”, raporty w runs/ z odwołaniem do Q42). W tools/ nie ma skryptu do tego.

## GOAL
Istnieje skrypt w tools/, który bezpiecznie usuwa przestarzałe binarki testowe z podanego katalogu target i nigdy nie rusza binarek w użyciu ani najnowszych.

## KRYTERIA KOŃCA — binarne
K1. Skrypt tools/clean-test-binaries.sh (bash, bez zależności poza coreutils/findutils) działa z dowolnego katalogu; katalog target podawany jawnie, bez wartości domyślnej typu / lub $HOME; ścieżka, która nie wygląda na target Cargo (brak CACHEDIR.TAG lub .rustc_info.json), jest odrzucana z kodem ≠ 0.
K2. Domyślnie tryb podglądu (lista + rozmiar), usuwanie dopiero z jawną flagą. Dla każdej pary nazwa-hasz w deps zostaje N najnowszych (domyślnie 1); usuwane są też pliki towarzyszące usuniętej binarki (.d). Biblioteki rlib/rmeta/so i fingerprinty nietknięte albo uzasadnione, dlaczego usunięcie jest spójne dla cargo.
K3. Pliki w użyciu (proces z /proc/*/exe na tej ścieżce) oraz młodsze niż próg wieku (domyślnie podany w pomocy) są pomijane; trwająca kompilacja (blokada .cargo-lock) → skrypt kończy się bez usuwania z jasnym komunikatem.
K4. Nie podąża za dowiązaniami poza katalog target; nazwy ze spacjami działają.
K5. Test tools/clean-test-binaries.test.sh (lub .mjs z node --test) na sztucznym target w mktemp -d: podgląd nic nie usuwa, usuwa tylko stare, zostawia używane, młode i blokowane, odrzuca zły katalog, symlink, spacje. Co najmniej 3 mutacje skryptu czerwienią test.
K6. Dowód na prawdziwym małym crate: dwa kolejne buildy testów z różnym haszem → skrypt usuwa starą binarkę → cargo test nadal działa bez błędu (bez „never executed”). Podaj odzyskane bajty.
K7. Pomoc (--help) z przykładem użycia; bash -n i shellcheck (jeśli da się zainstalować) bez błędów.

## ALLOWLISTA
tools/clean-test-binaries.sh, tools/clean-test-binaries.test.sh lub .test.mjs, katalog runs/ tematu. Bez zmian w .github/, rust-port/, src-tauri/.

## BRAMKI
Test z K5, K6, bash -n, git diff --check, zakres = allowlista.
UWAGA: skrypt testuj WYŁĄCZNIE na katalogach utworzonych przez siebie. Na maszynie działają inne tematy z własnymi .target — nie wolno ich dotykać.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz twierdzenia „nie rusza używanych” bez testu z realnie działającym procesem. Zakaz testu, który kopiuje logikę skryptu zamiast go uruchamiać.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK — ROZSTRZYGNIĘCIE K1 (2026-12-23, runda 2/5 trwa)
K1 (tylko coreutils/findutils) i K3 (wykrycie blokady .cargo-lock) się wykluczały: bez flock nie da się wykryć trwającej kompilacji. To sprawa techniczna (R-PROC §10), a błąd był w dispatchu. K1 brzmi teraz: bash, coreutils, findutils oraz flock z util-linux; brak flock → skrypt niczego nie usuwa i kończy się czytelnym błędem. Pozostałe kryteria bez zmian. Rundę kończy Final Control (start: final-control).

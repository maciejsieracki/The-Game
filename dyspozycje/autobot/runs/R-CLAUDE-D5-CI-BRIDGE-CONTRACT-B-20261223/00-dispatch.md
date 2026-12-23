# 00-dispatch — R-CLAUDE-D5-CI-BRIDGE-CONTRACT-B-20261223

TEMAT: R-CLAUDE-D5-CI-BRIDGE-CONTRACT-B-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: d945c4d2250462a238454d3927db2a1f7bdfe171
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-ci-bridge-contract-b, gałąź claude-wip/d5-ci-bridge-contract-b

## WYZWALACZ
Rejestr ZADANIA-DZIALOW.md, D5 poz. 4; zwolnione miejsce po WF-SCIEZKI. Przebieg jest zarazem dowodem K10 tematu R-CLAUDE-D5-WF-SCIEZKI-20261223 (nowy skrypt Workflow na prawdziwym temacie).

## STAN PRZED
Test tauri_shell_wires… w rust-port/engine/tests/bridge_contract.rs padał w okolicy linii 1520. Poz. 1 (runs/R-CLAUDE-D5-CI-ODCZYT-STAN-20261223) podaje naprawę w cc20afa96 i zielony wynik na Linux i Windows w przebiegu 51204577778. Od tego czasu na wip weszły zmiany silnika i src-tauri.

## GOAL
Jest dowiedzione logiem CI z najnowszego zakończonego przebiegu rust-engine na wip oraz lokalnym uruchomieniem na bazie, czy bridge_contract przechodzi po naprawie; jeśli nie — z przyczyną.

## KRYTERIA KOŃCA — binarne
K1. Najnowszy ZAKOŃCZONY przebieg rust-engine na wip w chwili Operatora (run id, SHA, data): wynik każdego testu binarki bridge_contract na Linux i Windows z logu jobów (gh api, tylko odczyt).
K2. Naprawa: commit cc20afa96 opisany (co zmienił, plik:linia) i potwierdzony jako przodek bazy przez API compare (klon jest płytki, lokalny merge-base bywa mylący).
K3. Czy od SHA przebiegu do bazy zmieniły się pliki, które bridge_contract czyta lub kompiluje (engine/src, view-model, src-tauri/src/lib.rs, locales — ustal z kodu testu).
K4. Lokalnie na bazie: cargo test --locked --test bridge_contract w rust-port/engine — pełny wynik (liczba passed/failed, wersja rustc).
K5. Wniosek jednym zdaniem: zamknięte / otwarte z przyczyną / kandydat.
Stan CI jest odczytem na jedną chwilę: podaj godzinę UTC. Późniejsze przesunięcie tipu nie jest wadą raportu.

## ALLOWLISTA
Wyłącznie katalog runs/ tematu. Bez zmian kodu.

## BRAMKI
K4, git diff --check, zakres = allowlista.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz przepisywania wyniku z raportu poz. 1 lub z tytułu commita: tylko własny odczyt logu i własne uruchomienie.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

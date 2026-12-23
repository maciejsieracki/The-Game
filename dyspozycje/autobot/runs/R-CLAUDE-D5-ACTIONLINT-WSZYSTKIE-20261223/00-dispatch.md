# 00-dispatch — R-CLAUDE-D5-ACTIONLINT-WSZYSTKIE-20261223

TEMAT: R-CLAUDE-D5-ACTIONLINT-WSZYSTKIE-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 855d6436d3de8a8e301d442a7c19c48cc14be062
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-actionlint, gałąź claude-wip/d5-actionlint

## WYZWALACZ
Rejestr ZADANIA-DZIALOW.md, D5 poz. 16; miejsce zwolnione po poz. 13. Nowy plik workflow, więc bez kolizji z poz. 3, 11 i 19.

## STAN PRZED
Żaden workflow nie sprawdza składni workflow. 2026-12-22 rust-renderer.yml był przez wiele pushów odrzucany przez GitHub (36 przebiegów z 0 jobów): kontekst runner w env na poziomie joba. actionlint wykrywa tę klasę błędów (do sprawdzenia).

## GOAL
Każda zmiana w .github/ jest w CI sprawdzana actionlintem, więc niepoprawny workflow jest czerwony od razu.

## KRYTERIA KOŃCA — binarne
K1. Nowy .github/workflows/actionlint.yml: push i pull_request z paths .github/** , workflow_dispatch, permissions contents: read, własna concurrency, limit do 5 min. actionlint w przypiętej wersji z weryfikacją sumy SHA-256 (bez skryptu pobieranego z gałęzi main).
K2. Sprawdza wszystkie pliki w .github/workflows (także przyszłe); wersja shellcheck z runnera opisana, żeby wynik nie zależał przypadkowo od środowiska.
K3. Wynik dla obecnych plików: 0 błędów. Istniejące ostrzeżenia: naprawić tylko, jeśli nie zmieniają działania i plik nie jest zajęty przez inny temat (rust-renderer.yml: poz. 3, frontend-v2.yml: poz. 19) — w przeciwnym razie jawny, uzasadniony wyjątek w konfiguracji.
K4. Dowód: historyczna wersja rust-renderer.yml sprzed naprawy (runner w env joba; commit z runs/R-CLAUDE-D5-CI-ODCZYT-STAN-20261223, naprawa d7116a5c7) czerwieni to samo polecenie; do tego 2 inne uszkodzenia (literówka w kluczu, nieistniejący needs). Jeśli actionlint nie wykrywa błędu runner → zapisać wprost i dodać osobną prostą kontrolę.
K5. Ograniczenie opisane: niepoprawny inny workflow nie blokuje uruchomienia actionlint.yml, ale błąd w samym actionlint.yml już tak.
K6. (dział, po pushu -fc) przebieg actionlint na gałęzi zielony.

## ALLOWLISTA
.github/workflows/actionlint.yml, .github/actionlint.yaml (konfiguracja, jeśli potrzebna), .github/workflows/rust-engine.yml i tauri-windows.yml tylko dla K3, katalog runs/ tematu.

## BRAMKI
K3, K4, git diff --check, zakres = allowlista. Narzędzie pobierać poza repo.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zielony wynik na poprawnych plikach nie dowodzi, że kontrola działa. Zakaz globalnego wyłączania reguł.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

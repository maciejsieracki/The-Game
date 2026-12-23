# 00-dispatch — R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223

TEMAT: R-CLAUDE-D5-CI-WINDOWS-ODCZYT-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: e6bc726a29e19706160e451352cd9590c6360f30
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-ci-windows-odczyt, gałąź claude-wip/d5-ci-windows-odczyt

## WYZWALACZ
Rejestr ZADANIA-DZIALOW.md, D5 poz. 14; miejsce zwolnione po poz. 3 (r3 po FC, czeka na CI). Poz. 5, 6, 12, 15–17, 23 czekają na pliki zajęte przez poz. 3, 10 lub 24.

## STAN PRZED
Poz. 1 (runs/R-CLAUDE-D5-CI-ODCZYT-STAN-20261223): rust-engine Windows czerwony przez jeden test edge_tax_for_work_amount_bitexact; tauri-windows zielony 2026-12-20 (50624195667, 659faae09), ale nieaktualny, bo push na wip go nie uruchamia. Od tego czasu D6 zintegrował naprawę znaku zera (WORK-TAX-ZERO), a na wip doszły zmiany src-tauri.

## GOAL
Znany jest aktualny stan obu ścieżek Windows (rust-engine i instalator Tauri) dla bieżącego wip, z przyczyną każdej czerwonej i z listą tego, czego CI na Windows w ogóle nie sprawdza.

## KRYTERIA KOŃCA — binarne
K1. rust-engine, job Windows: 5 ostatnich zakończonych przebiegów na wip — SHA, wynik, czas, padające kroki i testy z logu; czy ostatni obejmuje naprawę WORK-TAX-ZERO (API compare, klon jest płytki).
K2. Różnice Linux/Windows w ostatnim wspólnym przebiegu: testy, które przechodzą tylko na jednym systemie; porównanie list nazw testów z logów.
K3. tauri-windows.yml: ostatni przebieg, co się od niego zmieniło (pliki wg katalogów), które zmiany mogą wpłynąć na build Windows (zależności, cechy cargo, ścieżki, wgpu/gpu3d, zasoby bundla). Hipotezy oznaczone.
K4. Statyczna kontrola ryzyk Windows w src-tauri: cfg(target_os/unix), ścieżki z „/”, zależności tylko dla Linux, zasoby z tauri.conf.json istniejące w repo. cargo check --target x86_64-pc-windows-msvc lub -gnu, jeśli wykonalne w kontenerze; jeśli nie — dokładny błąd.
K5. Wniosek i rekomendacja: czy i kiedy uruchomić tauri-windows (workflow_dispatch, ok. 24 min) oraz czy dodać lekką kontrolę Windows na wip. Uruchomienie workflow i zmiana wyzwalaczy to decyzja orkiestratora — nie wykonywać.
Stan CI jest odczytem na jedną chwilę: podać godzinę UTC. Późniejsze przesunięcie tipu nie jest wadą raportu.

## ALLOWLISTA
Wyłącznie katalog runs/ tematu; ustalenia w RAPORT.md. Bez zmian kodu i workflow, bez rerunów i uruchamiania CI.

## BRAMKI
git diff --check, zakres = allowlista. GitHub tylko przez gh api (REST), odczyt.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz nazywania aktualnym przebiegu sprzed zmian w src-tauri. Zakaz przepisywania wyników z poz. 1 bez własnego odczytu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

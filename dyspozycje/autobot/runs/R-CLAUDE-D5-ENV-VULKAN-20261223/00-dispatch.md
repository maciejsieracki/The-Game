# 00-dispatch — R-CLAUDE-D5-ENV-VULKAN-20261223

TEMAT: R-CLAUDE-D5-ENV-VULKAN-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: d2d838efc9d26064b290a5962db3d19c51da1184
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-env-vulkan, gałąź claude-wip/d5-env-vulkan

## WYZWALACZ
Rejestr ZADANIA-DZIALOW.md, D5 poz. 3; dyspozycja orkiestratora o 3 równoległych tematach.

## STAN PRZED
.github/workflows/rust-renderer.yml: job web-compare instaluje mesa-vulkan-drivers i libvulkan1 (lavapipe), joby „linux” i „msrv” nie. W jobie linux log ma ok. 53 linie „SKIPPED … no GPU adapter”: testy GPU są zielone, choć nic nie sprawdzają. Czas joba linux ok. 11–14 min, msrv ok. 8 min, limit obu 20 min.

## GOAL
W CI renderera testy z feature gpu wykonują się na programowym adapterze Vulkan (lavapipe) zamiast być pomijane, a ciche pominięcie czerwieni job.

## KRYTERIA KOŃCA — binarne
K1. Pomiar PRZED: lista testów pomijanych bez adaptera (liczba linii SKIPPED lokalnie i z logu CI ostatniego przebiegu, gh api, tylko odczyt).
K2. Workflow: kroki z testami --features gpu mają zainstalowany lavapipe; jeśli msrv zostaje bez niego, uzasadnienie w raporcie. Po testach strażnik: linia „SKIPPED … no GPU adapter” → błąd kroku z czytelnym komunikatem. Kod wyjścia cargo nie może zginąć w potoku (pipefail).
K3. Pomiar PO lokalnie z lavapipe (instalacja apt mesa-vulkan-drivers libvulkan1 w kontenerze dozwolona): cargo test --locked --all-targets --features gpu — 0 linii SKIPPED z powodu braku adaptera, wynik każdego testu podany.
K4. Jeśli jakiś test GPU pada na lavapipe: nie wyłączać, nie zmieniać progu ani kodu renderera; opisać przyczynę i zwrócić DECISION_REQUIRED albo wskazać kandydata dla D1.
K5. Czas: oszacowanie joba po zmianie na podstawie pomiaru; mieści się w limicie 20 min albo zmiana limitu/podziału jest uzasadniona liczbami.
K6. Strażnik sprawdzony w obie strony: log z linią SKIPPED czerwieni, log bez niej przechodzi, a czerwony cargo test czerwieni krok.
K7. actionlint na zmienionym pliku bez błędów (narzędzie poza repo); komentarze w workflow mówiące o pomijaniu testów GPU zaktualizowane, jeśli przestały być prawdziwe.
K8. (dział D5, po pushu -fc) przebieg rust-renderer na gałęzi -fc zielony, bez linii SKIPPED w jobie linux.

## ALLOWLISTA
.github/workflows/rust-renderer.yml — wyłącznie joby linux i msrv oraz komentarz nagłówkowy (job web-compare i lista scen high należą do D1), katalog runs/ tematu. Kod rust-port/renderer/** bez zmian.

## BRAMKI
Testy renderera z K3, actionlint, git diff --check, zakres = allowlista.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zielony job z pominiętymi testami nie jest dowodem. Zakaz twierdzenia, że testy GPU biegły, bez nazwy adaptera (llvmpipe) w logu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

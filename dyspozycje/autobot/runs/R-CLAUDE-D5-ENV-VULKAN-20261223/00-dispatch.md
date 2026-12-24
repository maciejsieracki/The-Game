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

## DOPISEK — RUNDA 2/5 (2026-12-23, po FC r1 DECISION_REQUIRED na 2ead702b7)
Limit czasu joba to sprawa techniczna (R-PROC §10), a K5 dopuszcza zmianę limitu uzasadnioną liczbami. Rozstrzygnięcie działu:
R2-1. Job linux w rust-renderer.yml: timeout-minutes 20 → 30. Uzasadnienie: 13,5 min + ok. 1 min apt + 312–331 s testów GPU = ok. 19–20 min. Krótki komentarz z liczbami przy limicie. Job msrv: przeliczyć na tej samej podstawie; zmienić tylko, gdy margines jest poniżej 5 min.
R2-2. W raporcie r2 poprawić K5 na właściwej bazie (przyrost = pełny bieg testów GPU, nie różnica od biegu z błędami GL).
R2-3. actionlint, git diff --check i replay strażnika ponownie. Pełnego biegu 922 testów nie trzeba powtarzać, jeśli diff dotyczy tylko limitu i komentarza (kod i komendy testów bez zmian).
N1 i N3 idą do D1 jako kandydaci; nazwa joba bez zmian. Prawdziwy czas potwierdzi K8 po pushu -fc.

## DOPISEK — RUNDA 3/5 (2026-12-23, po czerwonym K8)
Przebieg 51294381557 (76f437d48): web-compare zielony; msrv zielony (922/922, 0 pominiętych, 10 min 12 s); linux CZERWONY: tests/gpu_units.rs zakończył się SIGSEGV (signal 11) bez żadnej nieudanej asercji, gdy kilka testów naraz miało własne urządzenie na llvmpipe. Runner: ubuntu 26.04, Mesa 26.2.4, LLVM 22.1.2; lokalnie Mesa 25.2.8. Log joba: gh api repos/maciejsieracki/the-game/actions/jobs/158453347046/logs. Dział uruchomił rerun padniętego joba, żeby ocenić powtarzalność (próba 2 tego samego przebiegu; odczyt przez API).
R3-1. Zbadać przyczynę: czy awaria zależy od równoległości (wiele przebiegów binarki gpu_units i całego zestawu gpu równolegle i z --test-threads=1), gdzie pada (backtrace, jeśli da się odtworzyć: gdb/coredump), czy w kodzie testu/renderera, czy w sterowniku. Hipotezę oznaczyć jako hipotezę. Liczby prób i awarii w tabeli.
R3-2. Naprawa w workflow, bez ukrywania awarii: np. testy gpu z jednym wątkiem (RUST_TEST_THREADS=1 lub -- --test-threads=1 tylko dla kroku gpu) w jobach linux i msrv. Zakaz automatycznego ponawiania testów i zakaz ignorowania sygnału. Jeśli przyczyna leży w rust-port/renderer/**, nie zmieniać kodu: opis i kandydat dla D1.
R3-3. Krok gpu z --no-fail-fast, żeby jedna awaria nie maskowała pozostałych binarek; strażnik SKIPPED i kod wyjścia nadal działają (replay).
R3-4. Czas po zmianie: pomiar lokalny równolegle i jednym wątkiem, przeliczenie joba linux względem limitu 30 min i msrv względem 20 min. Zmierzone w CI: linux do awarii 11 min 32 s, msrv 10 min 12 s.
R3-5. actionlint, git diff --check. K8 powtarza dział po pushu.

# 00-dispatch — R-CLAUDE-D5-CI-BRIDGE-PODZIAL-CACHE-20270101

TEMAT: R-CLAUDE-D5-CI-BRIDGE-PODZIAL-CACHE-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 3005c2cc2c516b33eb7febd418dc754b6d2b2ce5
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-cbpc, gałąź claude-wip/d5-cbpc

GOAL: Poz. 214: podział joba bridge contract (silnik / Tauri probe) i cache cargo, bez zmniejszania zakresu testów. Pomiar PRZED: przebieg 53128574614, job 993 s, krok testu 905 s (raport claude-d5-ciczp-fc). Pomiar PO dopiero po wejściu na wip (agenci nie uruchamiają CI).
KRYTERIA:
K1. Wszystkie sprawdzenia z tests/bridge_contract.cjs i kroki workflow nadal wykonywane (lista przed/po, mapowanie 1:1); kontrole czerwonych mutacji zostają. Czerwień dowolnej części czerwieni CI.
K2. Cache cargo tylko jeśli faktycznie zadziała: probe buduje w świeżym mkdtemp (tests/bridge_contract.cjs ok. linii 274-300), więc potrzebna stała, przekazywana ścieżka target (domyślne zachowanie lokalne bez zmian); klucz z Cargo.lock; akcje przypięte po SHA. Zmiana -j tylko z uzasadnieniem pamięci runnera.
K3. Strażniki (ci-wyzwalacze, ci-logi, cargo-locked, persist-credentials, bramki-przed-push map) i node --test tools/*.test.mjs zielone; actionlint 0; git diff --check czysto; bramka języka 0 trafień. Lokalny bieg mostu tylko jeśli wolnego > 10 GB, z prywatnym CARGO_TARGET_DIR usuwanym po bramce.
ALLOWLISTA: .github/**, tools/**, tests/bridge_contract.cjs (tylko parametr ścieżki target/podział, bez zmiany asercji), katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).

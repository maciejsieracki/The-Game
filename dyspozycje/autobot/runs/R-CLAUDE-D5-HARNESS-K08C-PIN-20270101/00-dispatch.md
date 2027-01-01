# 00-dispatch — R-CLAUDE-D5-HARNESS-K08C-PIN-20270101

TEMAT: R-CLAUDE-D5-HARNESS-K08C-PIN-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 2e961d752e46d950e6113c66f11c112cd5c1846a
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k8cp, gałąź claude-wip/d5-k8cp

GOAL: Poz. 205: harness run-k08c nie uruchamia się na dostępnych pinach (uwaga FC kodh): przywrócić go na pin web 07d2fbd72.
KRYTERIA:
K1. Odtworzyć błąd uruchomienia (podać komendę i komunikat) przed zmianą.
K2. Harness uruchamia się na pinie 07d2fbd72 i jest zielony; każda różnica web vs port rozstrzygnięta: zgodnie z webem albo jako zatwierdzone odstępstwo z tools/i18n-web-divergence.json. Bez osłabiania asercji, bez zmian gra/. Mutanty/kontrole negatywne harnessu nadal czerwienieją.
K3. Jeśli run-k08c jest w CI — krok i pin zgodne ze strażnikami; node --test narzędzi zielone; git diff --check czysto; bramka języka 0 trafień.
ALLOWLISTA: src-tauri/frontend-v2/tools/**, tools/**, .github/** (tylko pin/krok tego harnessu), katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).

## DOPISEK (runda 2, 2027-01-01) — zgoda orkiestratora: wariant A
Allowlista rozszerzona o src-tauri/frontend-v2/src/ui/cityPanel/k08b-owned.ts oraz potrzebne klucze locales i testy. Przenieść renderBuildingsOwned 1:1 z weba (pin 07d2fbd72, gra/src; m.in. etykieta buildingGroupDisplayLabel i upkeep z argumentem city). Potem owned-purchase zielony na 07d2fbd72. Bez zmian gra/. Jeśli brakujące API (upkeep z city) wymaga zmian silnika lub mostu — zgłosić BLOCK, nie obchodzić. Sprawdzić też, czy harnessy na pinie CI 9b019a7d nadal przechodzą po zmianie portu; jeśli nie, przełączyć pin tego harnessu w CI na 07d2fbd72 zgodnie ze strażnikami (.github/**, tools/** dozwolone).

## DOPISEK (runda 3) — zgoda orkiestratora na rozszerzenie (tylko frontend)
Allowlista dodatkowo: k01b-r.ts, k01b-reguly.ts, k08b-owned.ts, k08b-subs.mjs, gen-k08b-port.mjs i wygenerowany port (regeneracja generatorem, nie ręcznie), buildingGroupDisplayLabel i potrzebne locales/testy, verify-k08b-copies.mjs jeśli trzeba dopisać pin 07d2fbd72 (bez osłabiania). NIE ruszać Rusta (silnik, src-tauri/src, DTO/most). Jeśli port wymaga pola lub komendy po stronie Rusta: zrobić wszystko, co da się po stronie frontendu bez atrap udających zgodność, i zgłosić BLOCK z dokładną listą braków (pole/komenda, pin plik:linia, miejsce w porcie).

## DOPISEK (runda 4) — rozstrzygnięcie orkiestratora: wariant B
Temat zamyka się na trzech harnessach (wiring, praca-pin, podzial-pin) zielonych na 07d2fbd72 i 9b019a7d8. owned-purchase zostaje na pinie 9b019a7d8 do czasu wiringu src/controller (przekazany D3); to nie jest wada tego tematu. Naprawa czerwonego verify-k08b-copies jest osobnym zadaniem (poz. 208). K2 oceniać w tym zakresie.

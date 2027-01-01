# 00-dispatch — R-CLAUDE-D5-TESTY-DATA-STREFA-2-20270101

TEMAT: R-CLAUDE-D5-TESTY-DATA-STREFA-2-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: e699bf931b7a9cd7d81b56c3477f211ea24a1750
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-tds2, gałąź claude-wip/d5-tds2

GOAL: Poz. 204: wykonać pozostałe 31 z 45 kombinacji data/strefa czasowej z poz. 198 i naprawić testy/narzędzia zależne od daty lub strefy.
KRYTERIA:
K1. Z raportów poz. 198 (dyspozycje/autobot/runs/*TESTY-DATA-STREFA*, gałąź claude-d5-tdat-fc) wziąć listę 45 kombinacji i wskazać 31 niewykonanych; uruchomić je i podać tabelę pass/fail. Sprawdzić, że data i strefa faktycznie zadziałały.
K2. Naprawić różnice w teście lub narzędziu (nie w zachowaniu gry, nie w gra/), bez osłabiania asercji. Brak różnic = raport z dowodem bez zmian kodu. Nie zmieniać zegara systemowego maszyny.
K3. git diff --check czysto, bramka języka 0 trafień.
ALLOWLISTA: tools/**, testy node, src-tauri/frontend-v2/tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).

## DOPISEK (po Obronie r1) — rozstrzygnięcia techniczne (zarzut 5)
(a) Wymiar LANG mierzy się jak w poz. 198/203: zmienne LANG/LC_ALL i ICU w Node; instalacji locale glibc nie wymaga się. (b) Dodatnia kontrola czułości nie jest kryterium tego tematu. (c) Flake main.mapState (nieodtworzony) zgłaszany orkiestratorowi w meldunku; nie blokuje. Nie są to decyzje właściciela.

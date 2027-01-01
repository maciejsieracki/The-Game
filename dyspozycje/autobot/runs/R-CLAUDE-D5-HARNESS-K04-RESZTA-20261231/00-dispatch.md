# 00-dispatch — R-CLAUDE-D5-HARNESS-K04-RESZTA-20261231

TEMAT: R-CLAUDE-D5-HARNESS-K04-RESZTA-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 4351c79dff
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k04r, gałąź claude-wip/d5-k04r

## GOAL
Poz. 196: pozostałe harnessy k04* (w tym k04b z poz. 170): stan, naprawa i wpięcie w CI albo nazwana przeszkoda.

## KRYTERIA
K1: lista wszystkich run-k04*: w CI czy poza, kod wyjścia przy pinie harnessu, przyczyna czerwieni plik:linia.
K2: naprawy: błędy harnessu w tools; różnice portu od weba (pin harnessu) tylko spoza rejestru odstępstw: port 1:1; zatwierdzone odstępstwa przez k-odstepstwa.mjs, nigdy przez cofanie decyzji właściciela (REJESTR-RUST.md:4233). Wpięte kroki z run-logged.sh i bramką w bramki-przed-push.map.json, wpisy wyjątków usunięte.
K3: tools/**/*.test.mjs, frontend-v2 testy, check-dom-harness-ci, actionlint zielone; mutacja czerwieni.

## ALLOWLISTA
src-tauri/frontend-v2/tools/**, src-tauri/frontend-v2/src/ui/cityPanel/**, locales/**, tools/**, .github/workflows/frontend-v2.yml, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## Dopisek r2 (rozstrzygnięcie D5, po DECISION_REQUIRED z r1)
„Epoka 9” zostaje: zlecenie poz. 100 I18N-ERA-FORMA (ZADANIA-DZIALOW.md, od orkiestratora) nakazało usunąć podwójną etykietę w napisach zapasowych; web „Epoka Epoka 9” to ta właśnie podwójna etykieta. Dopisz odstępstwo do tools/i18n-web-divergence.json (reason: poz. 100, plik:linia pinu i portu, uczciwie: zlecenie orkiestratora, nie decyzja właściciela) i do tabeli k-odstepstwa; potem run-k04b-units zielony, wpięty w CI z run-logged.sh i bramką, wpis wyjątku usunięty. Bez zmian tekstu portu.

## Dopisek r3 (rozstrzygnięcie D5, po DECISION_REQUIRED z r2)
Bez zmian strażnika K4 i bez wpisu w rejestrze ani w k-odstepstwa. Użyj istniejącego w harnessach mechanizmu różnicy założonej (jak ROZNICA_ZALOZONA w run-k04-units): jeden jawny przypadek w run-k04b-units (epoka bez nazwy: pin „Epoka Epoka 9”, port „Epoka 9”, powód: poz. 100 I18N-ERA-FORMA, plik:linia), porównanie dokładne po obu stronach (inna wartość po którejkolwiek stronie czerwieni, martwe założenie czerwieni). Potem run-k04b-units zielony, wpięty w CI z run-logged.sh i bramką, wyjątek usunięty, mutacja czerwieni.

## Dopisek r4 (D5, przed oddaniem gałęzi)
1. `git merge --no-ff origin/rust-port-wip/civ3-claude-20261220` (konflikt w tools/bramki-przed-push.map.json: obie strony zachowane).
2. Bramka języka tools/i18n/check-new-code-en.mjs (--base = merge-base z wip) ma 11 trafień w run-k04b-units.mjs i in.: komentarze i komunikaty po angielsku; literały porównywane z webem/rejestrem: "i18n-allow: powód". Wynik 0 trafień.
3. Evaluator r3: mutate-k04b-units.mjs:52 celuje w zły fragment (pasek surowców miasta k04b-stock.ts:38 bez mutanta) — sprawdź, czy poprawione.
K: harnessy K-series i bramki jak przed, tools/**/*.test.mjs i frontend-v2 tools zielone, actionlint, merge-tree z wip czysty.

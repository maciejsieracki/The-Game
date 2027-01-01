# 00-dispatch — R-CLAUDE-D5-HARNESS-K05B-20270101

TEMAT: R-CLAUDE-D5-HARNESS-K05B-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: d868fea60262f64880cc3f5859218cda1a173763
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k05b, gałąź claude-wip/d5-k05b

GOAL: Poz. 171: naprawić czerwone harnessy k05b-dto i k05b-units (pozostałość D5-144).
KRYTERIA:
K1. Odtworzyć stan na bazie (komendy, wyniki, piny z CI/mapy bramek). Jeśli już zielone (naprawione wcześniej), raport z dowodem i bez zmian kodu.
K2. Naprawa wg weba (pin 07d2fbd72) bez osłabiania asercji; zatwierdzone odstępstwa z tools/i18n-web-divergence.json zostają. Mutanty/kontrole negatywne nadal czerwienieją. Potrzeba plików poza allowlistą (src/controller, Rust, gra/) = BLOCK z listą.
K3. node --test narzędzi i strażniki zielone; git diff --check czysto; bramka języka 0 trafień.
ALLOWLISTA: src-tauri/frontend-v2/tools/**, src-tauri/frontend-v2/src/ui/** (tylko jeśli port odbiega od weba), tools/**, .github/** (tylko krok tych harnessów), katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).

## DOPISEK (runda 2) — orkiestrator: wariant A, celem parytetu jest pin 07d2fbd72
Allowlista rozszerzona o locales/pl/ui-city2.ftl i locales/en/ui-city2.ftl (B-1: tytuł „Podział podatku”, 1:1 z weba) oraz re-pin kopii K05B 9b019a7d8 -> 07d2fbd72 (generatorem/bramką kopii, bez ręcznych wyjątków w kopiach ponad i18n-overlay; verify-k05b-copies zielona na 07d2fbd72; krok CI i lokalna bramka zgodnie ze strażnikami, .github/** i tools/** dozwolone). B-2 (appendTechDetailBlock/techDeadEffects) NIE w tym temacie (przekazane D3): opisać jako znane wyjątki z odnośnikiem (plik:linia pinu), tak by bramka nie była czerwona, a każda NOWA różnica nadal ją czerwieniła (test/mutacja na to). Bez src/controller, Rust, gra/.

## DOPISEK (runda 3) — rozstrzygnięcia techniczne BL-1 i BL-2
BL-1: wyjątek B-2 (appendTechDetailBlock) żyje w bramce/rejestrze, nie w kodzie kopii: kopia tego bloku zostaje treściowo bez zmian, bramka kopii i harness mają zapisaną DOKŁADNĄ oczekiwaną różnicę (linie pinu 07d2fbd72 vs port, z odnośnikiem: przekazane D3, plik:linia). Każda inna lub dodatkowa różnica czerwieni (test z mutacją). "Bez ręcznych wyjątków w kopiach" znaczy właśnie to.
BL-2: pełny re-pin pozostałych bloków do 07d2fbd72 w jednym kroku razem z B1, B2 (locales pl/en), B3 (humanizeId jako kopia z pinu) jest w zakresie; zaktualizować bramki i manifesty pinów, które tego wymagają (tools/**, .github/**), bez osłabiania. Sprawdzić też konsumentów pinu 9b wymienionych w raporcie r2.

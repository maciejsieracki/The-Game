STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-KOLEJKA-GALEZIE-20261231
GOAL: Poz. 186 (zgoda orkiestratora): push na gałęziach rust-port-wip/claude-* nie uruchamia pełnego CI. CI na rust-port-wip/civ3-claude-20261220 bez zmian; każdy workflow da się uruchomić ręcznie (workflow_dispatch).
ZMIANY/COMMIT: 9e18f5fcbc (gałąź claude-wip/d5-kgal, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-kgal; baza 7a578196ce; poprzedni tip bc75adce64). Allowlista zachowana: 13 plików .github/workflows/*.yml (po 2 linie komentarza każdy), tools/ci-wyzwalacze.mjs (4 komunikaty), tools/ci-wyzwalacze.test.mjs (nazwy testów i asercje). 15 plików, 33 wstawienia, 33 usunięcia, logika wyzwalaczy bez zmian. git diff --check czysto. Nie usunięto worktree. Nie zmieniano gra/. Raporty Operatora i Evaluatora (10-, 11-) pozostają untracked i nie zostały zmienione.
TESTY:
- Zarzut 1 (KOD-EN), po commicie 9e18f5fcbc:
  - node tools/i18n/check-new-code-en.mjs --base 7a578196ce --push --fallback-base origin/main --mode error: "new-code-en: 0 hit(s); 0 warning(s); 303 in-scope added line(s) in 15 file(s) checked; own commits 3; ... mode=error", rc=0.
  - dispatch (--base 0000000000000000000000000000000000000000 --head HEAD --fallback-base origin/main --mode error --own-branch claude-wip/d5-kgal --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*'): "new-code-en: 0 hit(s); 0 warning(s); 1134 in-scope added line(s) in 22 file(s) checked; own commits 19; merges not linted 2; moved 15; allowed 0; mode=error", rc=0.
  - Przed poprawką (bc75adce64, ta sama komenda push): 27 hits, 2 warnings, rc=1.
- node --test tools/ci-wyzwalacze.test.mjs: 11/11 pass, 0 fail.
- node tools/ci-wyzwalacze.mjs: rc=0 (guard OK).
- Zarzut 3, dokładne polecenie liczby testów: node --test $(find tools -name '*.test.mjs') → tests 902, pass 902, fail 0, rc=0 (27 plików; w tym tools/i18n/check-new-code-en.test.mjs, 122 testy). Samo node --test tools/*.test.mjs → tests 780, pass 780, fail 0, rc=0 (26 plików najwyższego poziomu). Oba wyniki zmierzone na 9e18f5fcbc.
- actionlint .github/workflows/*.yml (14 plików): rc=0.
- tools/ci-logi-guard.mjs: "ci-logi-guard: ok (14 workflows, 34 jobs)", rc=0.
- K4 frontend (cel: src-tauri/frontend-v2/tools/*.test.mjs, bez npm ci, diff nie dotyka frontendu): node --test tools/*.test.mjs w src-tauri/frontend-v2 → tests 215, pass 210, skipped 5, fail 0, rc=0 (20 plików, ok. 76 s). Log: /tmp/claude-0/s/978716030049/scratchpad/obrona-kgal/fe-tools.log.
- git diff --check 7a578196ce..9e18f5fcbc: czysto.
- Cargo: nie uruchamiano (brak zmian w Rust); brak CARGO_TARGET_DIR do usunięcia.

BLOKADY: brak blokad technicznych. Zarzut 4 wymaga decyzji właściciela (poniżej).

ODPOWIEDZI NA ZARZUTY:
1. PRZYJMUJĘ — Polskie komentarze, komunikaty i nazwy testów przepisane na angielski w commicie 9e18f5fcbc. Dowody: (a) 13 workflowów: linie komentarza z "gałęziach" zastąpione tekstem "a push to rust-port-wip/claude-* does not start this workflow (run it by hand: workflow_dispatch)." (np. .github/workflows/actionlint.yml:15; code-language.yml:11); (b) tools/ci-wyzwalacze.mjs:101 `no "on:" block`, :104 `no workflow_dispatch (cannot be started by hand)`, :106 `push covers branch ... (add branches-ignore: ...)`, :109 `push does not cover ... (integration CI must keep working as before)`; (c) tools/ci-wyzwalacze.test.mjs: nazwy testów w liniach 54, 70, 75, 83, 87, 107, 114, 120 przepisane; linia 90 `no workflow_dispatch`; asercje w liniach 98, 111, 126 `m.includes('covers branch')`/`x.includes('covers branch')`, linia 117 `m.includes('does not cover')`. Ostrzeżenia :101 i :90 też przepisane. Bramka: 0 trafień, 0 ostrzeżeń (patrz TESTY). i18n-allow nie użyto.
2. PRZYJMUJĘ — Nie odtworzyłem "831 linii w 17 plikach, exit 0" z raportu Operatora (ani dla przed-, ani po-poprawce; źródła tej liczby nie znam). Poprawne wyniki dla bieżącego commita: symulacja dispatchu 0 trafień, 1134 linie w 22 plikach, rc=0; symulacja pusha 0 trafień, 303 linie w 15 plikach, rc=0. Operator musi skorygować swój raport 10-operator-r1.md tymi wartościami (nie zmieniałem jego pliku).
3. PRZYJMUJĘ — Liczba testów: 902 w 27 plikach to wynik polecenia node --test $(find tools -name '*.test.mjs') (obejmuje tools/i18n/check-new-code-en.test.mjs). 780 w 26 plikach to node --test tools/*.test.mjs. Dokładne wyniki w TESTY. Operator ma podać wariant, którego użył.
4. DO DECYZJI CZŁOWIEKA — Wytwór nie rozstrzyga, czy bramka KOD-EN ma działać na pushach claude-*. Fakty: code-language.yml:10-12 ma push z branches-ignore rust-port-wip/claude-*, więc push na claude-* nie uruchamia tej bramki. Nagłówek tools/i18n/check-new-code-en.mjs (linie 13-15) mówi, że linie wniesione przez scalenie lub gałąź kandydata "were linted when that branch was pushed", więc linie claude-* scalone do civ3 nie są blokująco sprawdzane, jeśli ich push nie był sprawdzony. Łagodzą to baza zerowa i kandydaci (git diff z kandydatami), ale nie jest to pełna gwarancja. Wariantów jest kilka (zostawić jak jest, dopisać code-language tylko dla claude-* bez pełnego CI, albo sprawdzać przy scaleniu na civ3); wybór należy do właściciela/orkiestratora. Nie zmieniałem kodu w tej sprawie.

NASTĘPNY KROK: Evaluator r2 (ten sam ID, ta sama gałąź 9e18f5fcbc) ponownie mierzy bramkę KOD-EN (push i dispatch), testy tools (902/902 lub 780/780 wg wariantu), actionlint i ci-logi-guard; potem Final Control. Decyzja właściciela w sprawie zarzutu 4 przed integracją.
RUNDY: 1/10 (Obrona r1 zakończona; ostatni werdykt Evaluatora r1: FAIL).
DEPLOY/PUSH: NIE WYKONANO

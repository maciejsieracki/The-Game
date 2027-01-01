# 11-evaluator-r1 — R-CLAUDE-D5-BRAMKI-KROK-BEZ-PINU-20261231

STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-KROK-BEZ-PINU-20261231
GOAL: Poz. 188: strażnik K2 w tools/bramki-przed-push.test.mjs ma czerwienieć, gdy z łańcucha bramki zniknie krok CI bez --pin-dir (np. run-k09a-deps). Bez osłabiania istniejących testów.
ZMIANY/COMMIT: ocenany commit 8c1047fa3a5e3cc21048add8fdadb5d6cc0d40c1 (gałąź claude-wip/d5-kbp, baza 3356ee9635). Diff względem bazy: tools/bramki-przed-push.test.mjs (+58), tools/bramki-przed-push.map.json (+3), dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-KROK-BEZ-PINU-20261231/10-operator-r1.md (+29). Allowlista (tools/**, katalog runu) zachowana. Żadnych zmian w gra/. Żadnych usunięć istniejących testów (tylko dodania). `git diff --check` czysto. Map JSON poprawny składniowo. Znaki spoza ASCII w dodanych liniach testu: brak.
TESTY:
- K1 PRZED (baza 3356ee9635 testy+mapa, mutacja C: usunięty `node tools/dom-harness/run-k09a-deps.mjs && ` z łańcucha frontend-v2-harnesy-kb): rc=0, 79/79 pass. Luka potwierdzona.
- K1 PO (commit, mutacja C): rc=1, czerwony `not ok 48 - K2 harness: every CI dom-harness step is run by a local gate chain of its workflow, or is a justified exception`, komunikat: `frontend-v2.yml: CI step "node tools/dom-harness/run-k09a-deps.mjs" runs a harness that no local gate chain of this workflow runs`.
- K1 PO (commit, czysta mapa): rc=0, 81/81 pass.
- Mutacja E (usunięty run-k02-units --pin-dir z łańcucha harnesy-k): czerwone obie K2 (`K2 pin` i `K2 harness`). Strażnik działa też dla kroków z pinem, nie tylko k09a.
- Mutacja F (usunięty klucz wyjatkiHarness): czerwony `K2 harness` (tile-yield bez uzasadnienia w mapie). Wyjątek jest faktycznie potrzebny i testowany.
- K2 (zakres): obie listy rozbieznosci frontend-v2.yml zawierają 17 kroków dom-harness, zgodnie z 17 krokami `tools/dom-harness/run-*.mjs` w .github/workflows/frontend-v2.yml (linie 230-264 i 293). Jedyny krok bez łańcucha lokalnego to run-tile-yield.mjs, objęty wyjątkiem z powodem (frontend-v2.yml, map.json:705). Wyjątek nie jest martwy (test fixture i realne mapy przechodzą). Istniejące testy nietknięte (diff tylko dodaje).
- K3: `node --test` dla każdego z 25 plików tools/**/*.test.mjs w świeżym worktree 8c1047fa3a: 25/25 rc=0, łącznie 880 pass, 0 fail. Plik bramki: 81/81 pass.
- Cargo: nieuruchamiano. Zmiany wyłącznie w tools/ i katalogu runu; CARGO_TARGET_DIR nie powstał. Natywnej aplikacji Tauri nie uruchamiano.
- Worktree oceny eval-I-KROK-BEZ-PINU-20261231-r1 usunięty po ocenie (git worktree list: brak wpisu).
BLOKADY: brak.
UWAGI (nie blokują, bez wymaganej poprawki w tym temacie):
1. tools/bramki-przed-push.test.mjs:819-822 — strażnik `harnessStepGaps` iteruje tylko po kroki z wpisem w rozbieznosci. Kompletność wobec CI wynika z istniejącego testu `K2: every cargo, node and actionlint check...` (linia 757-783), który odrzuca każdy krok CI bez lokalnej bramki i bez odstępstwa. Łącznie pokrycie jest pełne, ale nazwa testu `every CI dom-harness step` sugeruje samodzielną gwarancję, której sam strażnik nie daje. Nieobowiązkowe: doprecyzować nazwę lub komentarz.
2. tools/bramki-przed-push.test.mjs:822 — sprawdzenie `localText.includes(skrypt)` dopasowuje nazwę skryptu, nie argumenty. Usunięcie kroku z pinem, gdy ten sam skrypt występuje w łańcuchu bez pinu, nie zostanie wykryte. Nie dotyczy obecnego CI (każdy skrypt występuje w łańcuchu raz). Poza zakresem poz. 188.
NASTĘPNY KROK: Final Control (r1) na commicie 8c1047fa3a5e3cc21048add8fdadb5d6cc0d40c1. Bez integracji, merge, PR i push.
RUNDY: 1/10
DEPLOY/PUSH: NIE WYKONANO

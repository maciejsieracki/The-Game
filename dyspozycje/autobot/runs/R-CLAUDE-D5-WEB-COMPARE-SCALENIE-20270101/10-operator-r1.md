STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WEB-COMPARE-SCALENIE-20270101
GOAL: PILNE: scalić bieżący wip (bb3a62e584) do galezi web-compare (claude-d5-wcmp-fc); konflikt w .github/workflows/rust-renderer.yml; jedno SHA po FC. Kryteria K1-K3 z 00-dispatch.md.
ZMIANY/COMMIT:
- Scalenie `git merge --no-ff bb3a62e584` w worktree /tmp/claude-0/s/978716030049/scratchpad/wt-wcms, gałąź claude-wip/d5-wcms, baza 50724eca92 (FC) + bba6468d56 (dispatch).
- Commit scalenia: 378ff31ca2 "D5 wcms: scalenie wip bb3a62e584 do galezi web-compare".
- Allowlista: .github/workflows/rust-renderer.yml (jedyny konflikt). Pozostałe zmiany z wip weszły czysto przez scalenie (rust-port/renderer/**, dyspozycje/**, ZADANIA-DZIALOW.md); ich treść nie była edytowana.
- Rozwiązanie konfliktu (rust-renderer.yml, linie 560-570 w stanie konfliktu): wip zmienił w jobie web-compare jedynie listę WEB_COMPARE_SCENES kroku high (124 -> 129 scen) i tytuł kroku. W podziale FC zostawiono bloki shard 1 i shard 2 bez zmian, a pięć nowych scen dopisano na końcu listy shardu 2 of 2 (linia 689), w kolejności z wip:
  battle_deploy battle_deploy_hover battle_deploy_blocked battle_deploy_drag battle_deploy_def
- Liczby linii workflow nie zmieniły się względem FC (943 = krok "Web compare summary", zgodnie z mapą bramek tools/bramki-przed-push.map.json, "linie 943-946").
- Dowód K1 (lista scen): zbiór scen high wip = 129 (unikalne), wynik = shard1 62 + shard2 67 = 129 (unikalne, rozłączne). Różnica wip vs wynik: pusta. Pięć scen battle_deploy* jest tylko w shardzie 2. Kolejność w każdym shardzie zgodna z listą wip.
- Commit raportu: SHA podany w polu commit (po zapisie tego pliku).

TESTY:
PRZED (baza 50724eca92, snapshot git archive w scratchpad/pre-wcms):
- tools/check-web-compare-high.mjs: 124 scen w SCENES, 124 w kroku high, 0 wyjątków, rc=0.
- node --test tools/*.test.mjs: 734 testów, 727 pass, 6 fail (bramki-przed-push, mutacja LOCAL, CLI na prawdziwym repo, test.sh w workflow, mutacja unrun test.sh, usage --plan). Snapshot nie ma katalogu .git, a te testy go wymagają, więc fail jest prawdopodobnie środowiskowy. Nie zweryfikowałem tego w worktree przed scaleniem.
- tools/i18n/check-new-code-en.test.mjs: 136 pass, 0 fail.
- actionlint .github/workflows/rust-renderer.yml: rc=0.
PO (worktree, po rozwiązaniu konfliktu, przed commitem scalenia):
- tools/check-web-compare-high.mjs: 129 scen w SCENES, 129 w kroku high (2 shardy), 0 wyjątków, rc=0.
- node --test tools/*.test.mjs: 822 testy, 822 pass, 0 fail (liczba wzrosła, bo wip dodał testy; porównanie liczbowe z PRZED nie jest 1:1).
- tools/i18n/check-new-code-en.test.mjs: 136 pass, 0 fail.
- actionlint .github/workflows/rust-renderer.yml: rc=0.
- git diff --check HEAD~1 HEAD: rc=0; git diff --cached --check przed commitem: rc=0.
- Bramka języka: node tools/i18n/check-new-code-en.mjs --base 50724eca92 --head HEAD --unlinted-ref 'origin/rust-port-wip/*' --base-candidate 'origin/rust-port-wip/*': 0 trafień, rc=0.
- Czas CPU/wall: nie mierzono (brak cargo i brak uruchomień renderera w tym temacie).
- Cargo: nie uruchamiano, CARGO_TARGET_DIR nie powstał (brak katalogu .target do usunięcia).
- Nie uruchamiano natywnej aplikacji Tauri ani npm run build/dev w gra/.

BLOKADY: brak. Uwaga: PRZED dla testów tools nie był wykonany w tym samym drzewie git co PO (patrz TESTY), więc różnica 6 fail -> 0 fail nie jest dowodem naprawy przez scalenie.

RUNDY: 1/10
NASTĘPNY KROK: Final Control (R1) i Evaluator: sprawdzić 378ff31ca2 względem K1-K3; orkiestrator decyduje o integracji z claude-d5-wcmp-fc (bez pushu z tego etapu).
DEPLOY/PUSH: NIE WYKONANO

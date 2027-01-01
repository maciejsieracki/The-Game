STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-KOLEJKA-GALEZIE-20261231
GOAL: Poz. 186 (zgoda orkiestratora): push na gałęziach rust-port-wip/claude-* nie uruchamia pełnego CI. CI na rust-port-wip/civ3-claude-20261220 bez zmian; każdy workflow da się uruchomić ręcznie (workflow_dispatch).
ZMIANY/COMMIT: ocena commita bc75adce644ffa2095bfd5ea031913e72679b398 (gałąź claude-wip/d5-kgal, baza 7a578196ce). Diff: 13 plików .github/workflows/*.yml, tools/ci-wyzwalacze.mjs, tools/ci-wyzwalacze.test.mjs (+303/-2 bez dispatchu). Allowlista zachowana. Nie zmieniano kodu, nie commitowano. Worktree oceny /tmp/claude-0/s/978716030049/scratchpad/eval-KOLEJKA-GALEZIE-20261231-r1 (usunięty po ocenie).
TESTY:
- Strażnik tools/ci-wyzwalacze.mjs na commicie: "ci-wyzwalacze: OK", rc=0.
- node --test tools/ci-wyzwalacze.test.mjs: 11/11 pass.
- actionlint .github/workflows/*.yml: rc=0.
- tools/ci-logi-guard.mjs: "ok (14 workflows, 34 jobs)", rc=0.
- node --test tools/*.test.mjs (26 plików najwyższego poziomu): 780 pass, 0 fail, rc=0. Operator podał 902 testy w 27 plikach; nie odtworzyłem tej liczby (inny zakres poleceń).
- Bramka KOD-EN (tools/i18n/check-new-code-en.mjs, blokująca; code-language.yml) NIE PRZECHODZI, rc=1, 27 trafień (szczegóły w ustaleniu 1). Symulacja dispatchu (BASE=0000…, fallback origin/main, kandydat rust-port-wip/civ3-*, --own-branch claude-wip/d5-kgal): 27 hits, 1134 linii w 22 plikach, rc=1. Symulacja pusha (BASE=7a578196ce, --push): 27 hits, 303 linie w 15 plikach, rc=1. Trafienia pochodzą wyłącznie z linii dodanych przez bc75adce.
- Nie odtworzono wyniku Operatora "831 linii w 17 plikach, exit 0".
- K4 frontend (src-tauri/frontend-v2/tools, po npm ci): nie uruchamiano; diff nie dotyka src-tauri/ ani frontendu.
- git diff --check 7a578196ce bc75adce…: czysto.
BLOKADY: brak blokad technicznych; jedyna blokada to ustalenie 1 (bramka KOD-EN).
RUNDY: 1/10. Ostatni werdykt: FAIL (ustalenie 1).
NASTĘPNY KROK: Operator (ta sama gałąź, ten sam ID) usuwa trafienia KOD-EN, ponownie mierzy bramkę (oba polecenia z sekcji TESTY, rc=0), po czym Evaluator r2.

## Zweryfikowane (zgodne z dispatchem)
- K1: każdy workflow ma pull_request i schedule bez zmian (brak schedule w repo). Push z branches-ignore: ["rust-port-wip/claude-*"] w 13 plikach; tauri-windows.yml ma push tylko na autobot/real24-staging i nie został zmieniony (poprawnie, nie obejmuje claude-*). Operatorowe tabele plik:linia "przed" zgadzają się z diffem.
- K2: workflow_dispatch jest w 14/14 workflowach. code-language.yml dostał workflow_dispatch i fallback BASE_SHA na zerową rewizję (event.before nieobecne przy dispatchu). Ścieżka zerowej bazy w check-new-code-en.mjs działa (wynik liczbowy, bez błędu użycia). Kroki warunkowe (rust-renderer.yml: if push, tauri-gpu3d.yml: if workflow_dispatch && testy_ignorowane) nie dają fałszywej zieleni.
- K3: guard i testy mutacyjne (11 testów) przechodzą; guard czerwieni brak workflow_dispatch, push obejmujący claude-*, brak wykluczenia civ3.

## Ustalenia
1. [ważne] Kod po polsku w nowych liniach, bramka KOD-EN blokuje (27 trafień, rc=1). Dotyczy samego commita, nie historii. Allowlista obejmuje .github/** i tools/**, a code-language.yml sprawdza te ścieżki blokująco. Oczekiwana poprawka: przepisać na angielski komentarze, literały i nazwy testów (albo dopisać "i18n-allow: <powód>" na tej samej linii, jeśli to literał potrzebny jako tekst), a potem ponownie uruchomić bramkę i testy:
   a) komentarz w każdym z 13 workflowów, linia z "gałęziach" (komentarz R-CLAUDE-D5-CI-KOLEJKA-GALEZIE-20261231): .github/workflows/actionlint.yml:15, bridge-contract.yml:41, cargo-locked.yml:18, code-language.yml:11, dependency-audit.yml:21, frontend-v2.yml:45, msrv.yml:19, rust-engine.yml:13, rust-lint.yml:17, rust-renderer.yml:20, tauri-gpu3d.yml:101, tauri-windows-check.yml:45, tools-testy.yml:41. Przykład: "# R-CLAUDE-D5-CI-KOLEJKA-GALEZIE-20261231: a push to rust-port-wip/claude-* does not start this workflow (run it by hand with workflow_dispatch)."
   b) tools/ci-wyzwalacze.mjs:104, :106, :109 (literały komunikatów po polsku, np. "brak workflow_dispatch", "push obejmuje gałąź", "CI integracji ma działać jak przedtem"). Ostrzeżenie (nieblokujące) tamże :101 ("brak bloku"). Przetłumaczyć na angielski.
   c) tools/ci-wyzwalacze.test.mjs: nazwy testów w liniach 54, 70, 75, 83, 87, 107, 114, 120 (opisy po polsku); literały w liniach 98, 111, 126 (asercje "obejmuje gałąź"; muszą zgadzać się z nową wersją komunikatu z pkt b). Ostrzeżenie tamże :90 ("brak workflow_dispatch").
   Po poprawce: node tools/i18n/check-new-code-en.mjs (jak w symulacji) ma dać rc=0 i 0 trafień; test-guard i mutacje nadal zielone.
2. [do skorygowania w raporcie Operatora] Raport 10-operator-r1.md podaje symulację bramki KOD-EN "0 trafień, 831 linii w 17 plikach, exit 0" po poprawce komentarza. Nie odtworzono: dla tych samych argumentów wynik to 27 trafień, 1134 linie, 22 pliki, rc=1. Operator musi zmierzyć ponownie na commicie po poprawce i podać wynik dokładnie.
3. [drobne] Liczba testów tools: Operator podał 902 testy w 27 plikach; ocena dała 780 w 26 plikach (tools/*.test.mjs). Operator ma podać dokładne polecenie.
4. [uwaga, nie wada diffu] Zgodnie z uwagą 1 Operatora: push na claude-* nie uruchamia code-language, więc linie z claude-* scalone do civ3 nie są blokująco sprawdzane na pushu (mechanizm bazy zerowej i kandydatów to łagodzi; decyzja właściciela/orkiestratora, nie poprawka kodu).
5. [uwaga procesowa] Raport Operatora 10-operator-r1.md istnieje tylko jako untracked w worktree wt-kgal, nie w commicie. Zgodnie z jego notą to zamierzone.

DEPLOY/PUSH: NIE WYKONANO

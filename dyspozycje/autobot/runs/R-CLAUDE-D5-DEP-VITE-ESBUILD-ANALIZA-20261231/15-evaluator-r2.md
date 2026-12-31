# 15-evaluator-r2: R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231 (poz. 133 vite, poz. 139 esbuild)
GOAL: Niezależna weryfikacja commita 3f928186136658713b51016f374b4879fa474c07 (operator r2): zakres allowlisty, K1-K4 z dispatchu, odtworzenie pomiarów w świeżym worktree.
ZMIANY/COMMIT: Oceniany commit 3f928186 zmienia wyłącznie `dyspozycje/autobot/runs/R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231/14-operator-r2.md` (+126). Względem bazy ae7cf251dc cały zakres gałęzi = katalog runu (4 pliki: 00-dispatch, 10-operator-r1, 12-obrona-r1, 14-operator-r2). Allowlista zachowana. `git diff --check`: czysto. Ten raport nie jest commitowany. Worktree oceny (detached 3f928186) usunięty; wyniki prób w scratchpadzie, bez zmian w repo.
TESTY: (wszystkie odtworzone przez Evaluatora w świeżym worktree na 3f928186; `npm ci` w src-tauri/frontend-v2, Node v22.24.0)

- K1 (manifesty): ZGODNE. src-tauri/frontend-v2/package.json:70 esbuild 0.21.5, :73 vite 5.4.21 (exact); lock node_modules/vite 5.4.21 i node_modules/esbuild 0.21.5. gra/package.json:18 esbuild ^0.28.2, :24 vite ^5.4.10; gra/package-lock.json: top-level esbuild 0.28.2, zagnieżdżony vite/node_modules/esbuild 0.21.5 (zgodnie z raportem). gra-robocza/konfigiKopiaMaster/package.json:23 vite ^5.4.10, brak esbuild bezpośrednio. Tauri: src-tauri/tauri.conf.json:16 frontendDist = frontend-v2/dist.
- K2 (audyt): ZGODNE. `npm audit` na bazie: total 3 (critical 1 vite, moderate 1 esbuild, high 1 parse5). Vite: 9 zgłoszeń (GHSA-p4f5-76q4-ffq7 critical RCE, GHSA-4w7w-66w2-5vf9, GHSA-v6wh-96g9-6wx3, GHSA-698v-4r3x-3vcv, GHSA-r825-w8mm-5pxw, GHSA-587h-7wmj-h5pm, GHSA-9jrq-w75r-8gcw, GHSA-rq7h-c2jc-7f22, GHSA-fx2h-pf6j-xcff) — zgodne z raportem. Esbuild: GHSA-67mh-4wv8-2f99. Dystrybucja: w `dist` zbudowanym z baza, A i B `@vite/client` = 0 trafień, `import.meta.hot` = 0, `__vite__mapDeps` = 6 w każdym (potwierdzone grep-em).
- K3 (próby): ZGODNE z raportem (odtworzone):
  - baza: typecheck 0, check 0, test:i18n 0, node --test 207/202 pass/0 fail/5 skipped, vite build do katalogu poza repo 0 (59 plików), harness:newgame 0, harness pin (`run.mjs --pin-dir`) exit 1 `różnic=6` (ten sam zestaw co w raporcie; istnieje już na bazie).
  - wariant A (vite 6.4.6 + esbuild 0.25.12): install 0, typecheck 0, check 0, node --test 202 pass/0 fail, build 0 (9 plików .js), harness:newgame 0, harness pin exit 1 `różnic=6`, npm audit: total 1 (tylko parse5 high), vite/esbuild 0.
  - wariant B (vite 8.4.6 + esbuild 0.28.2): install 0, typecheck 0, check 0, node --test 202/0, build 0, harness:newgame 0, harness pin exit 1 `różnic=6`, audit: total 1 (parse5), engines vite 8 = `^20.19.0 || >=22.12.0`. ERESOLVE przy samym `vite@8.4.6` (esbuild zostaje 0.21.5) odtworzony: npm exit 1, `Could not resolve dependency ... esbuild "^0.27.0 || ^0.28.0"`.
  - Operator: nie pokazano ponownie ES2020-parse bundle (narzędzie acorn niedostępne w środowisku Evaluatora); pozostaje niezweryfikowane przez Evaluatora (nie oznacza błędu).
- K4 (rekomendacja): spójna z pomiarami; wariant A minimalny (zgodnie z ZADANIA-DZIALOW pozycje 133/139: "bez podbicia major; tylko analiza"). Decyzja właściciela wymagana, co raport oznacza poprawnie.
BLOKADY: Brak blokad technicznych. Harness pin wykonany na bazie też kończy się exit 1 (istniejące 6 różnic), więc bramka harness nie ma zielonej bazy — to stan wyjściowy, nie wynik tematu.
RUNDY: 2/10 wg zlecenia (sprzecznie z CLAUDE.md: format `<nr>/<5`, limit LIMIT-5-EXCEEDED; patrz ustalenie 2).
NASTĘPNY KROK: Operator r3 domyka ustalenie 1 (kryterium webview/MSRV) albo jawnie oznacza je jako niezbadane z uzasadnieniem; decyzja właściciela: wariant A/B/C i zakres gra/ oraz gra-robocza/konfigiKopiaMaster/; limit rund po stronie orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

1. Kryterium K3 z dispatchu wymaga: "wymagany Node i MSRV przeglądarek/webview". Raport podaje Node (vite 8 `^20.19.0 || >=22.12.0`, vite 6 `^18 || ^20 || >=22`), ale nie podaje minimalnej wersji przeglądarek/webview dla wariantów A i B. Raport sam przyznaje "brak weryfikacji webview". Oczekiwana poprawka: w raporcie operatora r3 podać wymagania przeglądarek wynikające z domyślnych targetów Vite (A: vite 6 `build.target` default; B: vite 8 default `baseline`) z ograniczeniem `build.target: 'es2020'` z `vite.config.ts:15`, albo wprost oznaczyć tę część kryterium jako niezbadaną i ująć ją w NASTĘPNY KROK. Severity: średnia (kryterium częściowo bez odpowiedzi).
2. Raport K3 (sekcja "Wariant B") podaje ES2020-parse wszystkich bundli jako zmierzony. Evaluator nie mógł tego odtworzyć (brak acorn w node_modules), więc to ustalenie niezweryfikowane niezależnie. Oczekiwana poprawka: w r3 dołączyć skrypt/log z parserem (np. esbuild z `target: es2020` lub acorn z pakietu zainstalowanego poza repo) albo zostawić z adnotacją "niezweryfikowane przez Evaluatora".
3. Pole RUNDY w raporcie operatora to `2/10` (wg zlecenia), a CLAUDE.md wymaga formatu `<nr>/<5` i limitu LIMIT-5-EXCEEDED, a `00-dispatch.md` ma `RUNDA: 1/5`. Operator oznaczył to poprawnie jako decyzję do podjęcia przez orkiestratora, więc nie jest to defekt tego operatora. Decyzja orkiestratora wymagana przed rundą 3: 5 czy 10.
4. Drobne: raport r2 stwierdza, że `10-operator-r1.md` "pozostaje bez zmian"; commit 2cecd57edc (obrona r1) zmienił go (22 linie, 2 usunięte). Nie wpływa na wynik; poprawić opis w r3.

## Podsumowanie dla orkiestratora

Commit 3f928186 mieści się w allowlist (katalog runu). Pomiary K1, K2, K3 (warianty baza, A, B, ERESOLVE) i K4 odtworzone niezależnie i zgodne z raportem. Otwarte pozostają: kryterium MSRV przeglądarek/webview (ustalenie 1), niezweryfikowany ES2020 (ustalenie 2) i decyzja o limicie rund (ustalenie 3).

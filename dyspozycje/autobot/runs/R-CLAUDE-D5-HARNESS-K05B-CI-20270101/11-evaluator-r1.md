STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K05B-CI-20270101
GOAL: Poz. 225: wpiąć harnessy K05B (dto, units, copies) w CI (frontend-v2) i lokalną bramkę.
ZMIANY/COMMIT: ocenany commit f951b7416b8a8e283c91c38ffdf617574f7f8eff (claude-wip/d5-k5ci, baza 0643efaac2). Diff względem bazy: 4 pliki = allowlista (.github/workflows/frontend-v2.yml; src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json; tools/bramki-przed-push.map.json; katalog runu 00-dispatch.md). Zakres poza allowlistą: brak. git diff --check: czysto. actionlint .github/workflows/*.yml: 0. Evaluator nie zmieniał kodu i nie commitował. Worktree oceny usunięty.
TESTY:
K1 (CI, kroki i pin):
- Pin repin-r4-07d2fbd7 = 07d2fbd72f758705f8e1d59cc4968027ffbafe75, wpis w .github/scripts/web-pins.tsv:9 z jobem frontend-v2 (bez zmian w tsv). Obiekt git obecny. Krok CI "K05B harnesses" (frontend-v2.yml:331-349) jest w jobie frontend-v2 (defaults: src-tauri/frontend-v2), przed krokiem Playwright; fetch pinów (frontend-v2.yml:146) obejmuje ten pin.
- run-k05b-dto.mjs (bez pinu): EXIT 0, "DTO K05A: sprawdzeń 16, błędów 0".
- run-k05b-units.mjs --pin-dir <07d2fbd72>: EXIT 0, comparisons 384, differences 0 (real 5.3 s, user 4.0 s).
- verify-k05b-copies.mjs --pin-dir <07d2fbd72>: EXIT 0, "VERIFY K05B: OK" (real 0.7 s).
- Guardy CI po harnessach z sondami NODE_OPTIONS: check-web-pins-ci --job frontend-v2: 3 procesy node, 0 nazwanych pinów spoza listy, exit 0. check-frontend-ci-paths --dynamic: 56 odczytów spoza frontend-v2, 0 niepokrytych, exit 0.
- Kontrola negatywna, czerwień: (a) mutate-k05b-dto.mjs: 8/8 zabitych, 0 przeżytych; (b) mutate-k05b-units.mjs --pin-dir: 91/91 zabitych, 0 przeżytych, 0 błędów (real 4m50 s, obciążenie równoległe); (c) na dysku, w kopii roboczej worktree, wstawiona zmiana w src/ui/cityPanel/k05b-chipy.ts:50 -> verify-k05b-copies EXIT 1 ("VERIFY K05B: FAIL (1)"); plik przywrócony z kopii, git status czysty.
- Wpisy wyjątków run-k05b-dto i run-k05b-units usunięte (dom-harness-ci-exceptions.json:5-6 w diffie); pozostałe wpisy nietknięte. Pliki JSON poprawne (json.parse OK).
- tools/check-dom-harness-ci.mjs (w src-tauri/frontend-v2/tools): ok; harness files reached from CI: 80; run-*.mjs poza CI z wpisem: 9. Jego test: 22/22 pass.

K2 (lokalna bramka):
- Wpis frontend-v2-harnesy-kc (bramki-przed-push.map.json:292-311) ma polecenia identyczne z krokiem CI (kolejność, argumenty, pin git archive 07d2fbd72, probe NODE_OPTIONS, guardy na końcu, k_rc jak w CI). Szybka: true, bez przeglądarki, zgodnie z D5-165. Wszystkie argv z bramki wykonane ręcznie w świeżym worktree: EXIT 0 i guardy EXIT 0.
- Wpis w workflowy["frontend-v2.yml"].lokalne (map:787) i trzy wpisy rozbieżności dla kroków CI (map:794-796) obecne.
- Mutanty nie są w CI (zgodnie z dispatchem).

K3 (testy i bramki):
- node --test tools/*.test.mjs tools/i18n/*.test.mjs (korzeń): 952 pass, 0 fail, 0 skipped.
- src-tauri/frontend-v2: node --test tools/*.test.mjs: 238 testów, 233 pass, 0 fail, 5 skipped. Pominięte są z góry zależne od środowiska (CIV_TESTDATA_EXTERNAL=1 lub wejście z testu cargo), to nie jest skutek tej zmiany.
- src-tauri/frontend-v2: node --test tools/i18n/*.test.mjs: 9/9 pass.
- src-tauri/frontend-v2: node --test $(find src -name '*.test.mjs'): 725 testów, 723 pass, 0 fail, 2 skipped (środowiskowe).
- Bramka języka: node tools/i18n/check-new-code-en.mjs --base 0643efaac2 --head HEAD --mode error: 0 trafień, 20 dodanych linii w 1 pliku, 2 własne commity.
- Plan bramek (--plan, baza 0643efaac): exit 0, 4 zmienione pliki, szybkie bramki wybrane; bramki testowe tools/bramki-przed-push.test.mjs zielone w pełnym biegu tools.
- Nie uruchomiono (poza zakresem zlecenia): cargo, natywnej aplikacji Tauri, realnego przebiegu GitHub Actions (wymaga push, zakazanego).

Zgodność z raportem Operatora (10-operator-r1.md): liczby dto (16 sprawdzeń), units (384 porównania, 91 mutantów), copies (OK), mutanty dto (8/8), testy 952/952 i bramka języka (0 trafień, 20 linii) zgadzają się z pomiarem Evaluatora. Różnica liczby testów frontend-v2 tools (247/242 u Operatora) wynika z dodania tools/i18n (9 testów): 238+9=247, 233+9=242. Zgodne.

BLOKADY: brak blokad technicznych. Jedyna niezweryfikowana na GitHubie rzecz to realny przebieg CI (wymaga push, którego nie wykonano). Pin 07d2fbd72 musi być osiągalny z origin w jobie CI; fetch pinów frontend-v2 to obejmuje, ale tego nie sprawdzono na zdalnym runnerze.
RUNDY: 1/10
NASTĘPNY KROK: Final Control R1 wobec commitu f951b7416b (opcjonalnie rozważenie uwagi 1 z findings). Bez push, merge i PR.
DEPLOY/PUSH: NIE WYKONANO

Findings (nity, bez wady blokującej w zakresie tematu):
1. tools/bramki-przed-push.map.json:292 (frontend-v2-harnesy-kc): przy --plan dla zakresu 0643efaac..f951b7416b bramka kc nie jest wybrana (ani żadna z frontend-v2-harnesy-k/-kb), choć zmieniony jest frontend-v2.yml i sama mapa. Jest tylko na liście lokalne (map:787). Oczekiwana decyzja: potwierdzić, że wybór bramek harnesów jest zamierzony (zachowanie istniejące dla k/kb), albo dodać regułę wyboru dla .github/workflows/frontend-v2.yml. Bez wpływu na wynik CI.
2. dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-K05B-CI-20270101/10-operator-r1.md: raport Operatora jest nieskomitowany (untracked) w worktree tematu, a commit zawiera tylko 00-dispatch.md z tego katalogu. Oczekiwana decyzja orkiestratora: czy raporty etapów mają trafiać do commitu tematu, czy zostają poza nim. Nie dotyczy kodu.
3. Operator zapisał, że przypadkowo uruchomił `git add -N .` przed commitem. Sprawdzone: commit f951b7416b zawiera dokładnie 4 pliki z diffu i nie ma śladu dodatkowych plików. Bez działania.

# 11-evaluator-r1 — R-CLAUDE-D5-HARNESS-K06B-OKOLICA-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K06B-OKOLICA-20261231
GOAL: Poz. 190: karta okolicy (buildOkolicaDetailCard) w run-k06b-units rzuca TypeError "trim" po obu stronach, więc harness porównuje ją tylko częściowo. Harness ma porównywać kartę w całości.
ZMIANY/COMMIT: ocena commita 44537978991937237112a0a17d9f7795076b17e8 (gałąź claude-wip/d5-okol, baza dispatchu 5a6e10c489 / 81fd6e6bdf). Diff względem 5a6e10c489: 2 pliki kodu w allowliście `src-tauri/frontend-v2/tools/**` (`dom-harness/run-k06b-units.mjs` +7/-2, `dom-harness/k-odstepstwa.mjs` +2) oraz katalog runu (`10-operator-r1.md`, `00-dispatch.md`). Poza allowlistą: brak. `gra/` i `src/ui/cityPanel/k06b-garnizon.ts` bez zmian w commicie. Wynik niezależnie zweryfikowany w świeżym worktree `--detach 44537978991937237112a0a17d9f7795076b17e8` (usunięty po ocenie). Brak commitów i zmian przez Evaluatora w gałęzi.
TESTY:
- K1 (przyczyna plik:linia): potwierdzona. Przyczyna to atrapa w harnessie, nie kod produkcyjny. `clickHint: string` wymagany w `src/ui/cityPanel/k06b-garnizon.ts:176`, użycie `clickHint.trim()` w `k06b-garnizon.ts:273`. Dawna atrapa opts w `run-k06b-units.mjs` (linie ~208-209 w bazie) pomijała `clickHint`. Zweryfikowano instrumentacją tymczasową (cofniętą): w commicie `pinErr=null v2Err=null` dla obu kart okolicy, `ret` zawiera pełny HTML karty (`okolica-detail-card`), dziennik `log` ma 41 i 42 wpisy po obu stronach. Brak TypeError.
- K1 (komplet porównania): `node tools/dom-harness/run-k06b-units.mjs --pin-dir <gra/src+gra/data z 9b019a7d8>` → EXIT 0, `comparisons 28, diffs 0, units 20`, bez komunikatu „MARTWE WPISY”. Wpis odstępstwa `k06b-garnizon-borderr-pierscien-e-poza` jest użyty (karta z borderR=1). Wpisy szablonowe bez pola pin/port są zgodne z konwencją `run-k07b-units` i `sprawdzTabele` (pin/port opcjonalne).
- K1 (ringsTiles): atrapa zastąpiona kopią pinu, zgodną dosłownie z `gra/src/ui/cityPanel.ts:9867` (`6*(R+k)` po k=1..rings). Użycie w portu: `k06b-garnizon.ts:212`.
- K2 (mutacja w dalszej części karty): mutant `clickHint.trim() + ' MUTANT-NOTE'` w `k06b-garnizon.ts:273`. Z poprawionym harnessem: EXIT 1, `diffs 2` (DIFF #5 i #6 buildOkolicaDetailCard, pola=log). Z harnessem bazowym (5a6e10c489): `diffs 0`, czyli mutant przeżywał, co zgadza się z raportem Operatora (PRZED). Port po mutacji przywrócony kopią (cmp z backupem), ponowny przebieg: EXIT 0.
- K3: `node --test tools/k-odstepstwa.test.mjs tools/check-dom-harness-ci.test.mjs` → tests 34, pass 34, fail 0, EXIT 0. `node --test tools/*.test.mjs` → tests 227, pass 222, fail 0, skipped 5, EXIT 0. `node tools/check-dom-harness-ci.mjs` → EXIT 0 (56 harness z CI, 25 poza CI z wpisem). `npm run check` → EXIT 0 (verify-pin-copies, verify-repin-ui2/ui3-copies, verify-repin-r4-exclusions `niezgodnych=0`, verify-port-completeness `bez_wpisu=0`). `git diff --check` → czysto.
- Zgodność z CI: `.github/workflows/frontend-v2.yml:251` uruchamia `run-k06b-units.mjs` z pinem `repin-ui3-9b019a7d` (ten sam pin 9b019a7d8, użyty w ocenie).
- Nie uruchamiano natywnej aplikacji Tauri ani cargo (zakres: harness DOM/node). Brak CARGO_TARGET_DIR do usunięcia. `npm ci` wykonano w tymczasowym worktree Evaluatora (usunięty wraz z nim).
BLOKADY: brak dla tematu.
UWAGI (nie blokują):
1. Fixture nie odzwierciedla produkcyjnej formuły dla drugiej karty — patrz findings 1.
2. Dispatch wskazuje pin web 07d2fbd72 jako punkt odniesienia; harness obsługuje tylko 9b019a7d8 (`repin-ui2g-rev.mjs`, `K_REV_WEB3`), a CI używa 9b019a7d8. Wybór Operatora jest zgodny z CI i udokumentowany w 10-operator-r1.md. To rozbieżność dispatchu z harnessem, nie wada commita.
3. Operator podał w raporcie, że mutacja sterowania „już przed poprawką czerwieniła”. Nie weryfikowano tego osobno, bo nie jest kryterium K2.
RUNDY: 1/10
ZNALEZISKA:
1. `src-tauri/frontend-v2/tools/dom-harness/run-k06b-units.mjs:208` (fixture city2: `clickHint: 'Pełny zasięg (~8 pól) na mapie świata. ...'`, `tilesInRange: 7`, `borderR: 1`, `Rwork: 1`). Produkcyjna formuła w pinie (`gra/src/ui/cityPanel.ts:10370-10378`) i porcie (`k07b-p1.ts:584`, `k06b-garnizon.ts:212`) daje dla tych danych 1 + 3·1·2 + ringsTiles(1,1)=6·2=12, czyli 19 pól, nie ~8. Oczekiwana poprawka: wyliczyć wartość fixture ze wzoru (`~19 pól`) albo zapisać wprost, że to dane testowe. Efekt: zły tekst w fixture nie ukrywa różnic (obie strony dostają te same dane), ale fixture nie jest wierny produkcji. Klasa: nit w zakresie tematu. Wymaga poprawki przed FC (defenseNeeded=true).
NASTĘPNY KROK: Obrona poprawia pkt 1 (fixture), ponownie zielone K1–K3 i mutacja K2. Następnie Final Control. Integracja przez orkiestratora. Bez deployu i pushu.
DEPLOY/PUSH: NIE WYKONANO

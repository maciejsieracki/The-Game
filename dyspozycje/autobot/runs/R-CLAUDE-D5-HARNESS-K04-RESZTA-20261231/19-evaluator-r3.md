STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K04-RESZTA-20261231
GOAL: Poz. 196: pozostałe harnessy k04* (w tym k04b z poz. 170): stan, naprawa i wpięcie w CI albo nazwana przeszkoda. Runda 3: jawna różnica założona „Epoka Epoka 9” → „Epoka 9” w run-k04b-units, bez zmian strażnika K4, bez wpisu w rejestrze i w k-odstepstwa, wpięcie w CI i bramkę, mutacja czerwieni.
ZMIANY/COMMIT: Ocenany commit 3e7e21272e (gałąź claude-wip/d5-k04r; kod w a5c981b00c, raport operatora w 3e7e21272e). Zakres diffu względem bazy 4351c79dff: 10 plików, wszystkie w allowliście (src-tauri/frontend-v2/tools/**, .github/workflows/frontend-v2.yml, tools/**, katalog runu). Brak zmian w gra/, locales/, src/ui/cityPanel/ (ani w k04b-stock.ts, ani w k-odstepstwa dla epoki). git diff --check: czysto.
TESTY (wykonane samodzielnie w świeżym worktree 3e7e21272e, npm ci w src-tauri/frontend-v2, pin = git archive edb8fb56 gra/src gra/data; worktree usunięty):
- run-k04b-units --pin-dir: rc=0, PRZYPADKI=98 OK=97 ROZNICA=0 ROZNICA_ZALOZONA=1 (zgodne z raportem operatora).
- Mutacja portu (k04b-stock.ts:100 `${input.epoch}` → `${input.epoch}X`): rc=1, ROZNICA=1 (zalozenie czerwieni). Przywrócono, git status czysty.
- Mutacja pinu (kopia cityPanel.ts:6240 `Epoka ${eraName}` → `Epoka ${eraName}.`): rc=1, ROZNICA=3 (w tym zalozenie czerwone). Kopia przywrócona; po przywróceniu rc=0, ROZNICA_ZALOZONA=1.
- mutate-k04b-units.mjs --pin-dir: MUTACJI=36 WYKRYTYCH=36 PRZEZYTYCH=0, rc=0 (zgodne z raportem).
- node tools/check-dom-harness-ci.mjs: ok, 62 plików z CI, rc=0.
- node --test tools/check-dom-harness-ci.test.mjs tools/dom-harness/k-odstepstwa.test.mjs: 22/22.
- node --test tools/bramki-przed-push.test.mjs tools/bramki-dlugie.test.mjs: 84/84.
- node --test tools/*.test.mjs: 780 pass, 0 fail (w tym i18n-ticket-number, strażnik K4 nietknięty).
- actionlint .github/workflows/frontend-v2.yml: rc=0.
- Weryfikacja pinu: pin cityPanel.ts:6237-6240 generuje „Epoka Epoka 9” dla epoki 9 (EPOCH_NUMBER_TO_NAME brak → `Epoka ${epoch}`, potem `Epoka ${eraName}`), więc założenie jest prawdziwe po stronie pinu.
- Nie uruchamiano cargo ani natywnej aplikacji Tauri (brak zmian w Rust). Brak katalogów .target do usunięcia.

ZNALEZISKA:
1. [tools/dom-harness/mutate-k04b-units.mjs:52] Mutant `strip-label-raw-key` celuje w `const label = stockResourceText(key, input.stockLabels);` (k04b-stock.ts:104, appendRecruitMilitaryResourceStripK04b). Jest to ten sam fragment co mutant `recruit-label-raw-key` (linia 61), więc oba mutanty testują tę samą linię. Ścieżka paska surowców miasta (k04b-stock.ts:38, appendCityResourceStockStripK04b: `const label = stockResourceText(e.k, stockLabels);`) nie ma już własnego mutanta. Poprawka: linia 52 → `['stock', 'strip-label-raw-key', 'const label = stockResourceText(e.k, stockLabels);', 'const label = e.k;']`. Sprawdzone w worktree: ta mutacja daje rc=1 (ROZNICA=3 w appendCityResourceStockStrip: mix, pusta, metale), więc harness ją wykrywa; liczba mutantów pozostaje 36. Jest to luka w mutacji, nie czerwona bramka.
2. (Nota, nie wada) Nota NOTE 2 w raporcie operatora twierdzi, że tools/bramki-przed-push.map.json jest poza allowlistą. Allowlista dispatchu zawiera `tools/**`, więc plik mieści się w zakresie. Zmiana w bramce jest dozwolona; raport należy poprawić.
3. (Nota dla właściciela, nie wada tej rundy) src-tauri/frontend-v2/tools/dom-harness/k-odstepstwa.mjs (linie 43-46, z rundy 1, febaafd9cb) nadal zawiera wpisy dla run-k04b-units (PODGLĄD, „Wymaga wpiecia onPurchaseBuilding”). Dopisek r3 zabrania wpisu epoki w k-odstepstwa i tego nie narusza; raport r3 pisze „nie zmieniono k-odstepstwa”, co jest prawdą tylko względem r3. Wpisy r1 są używane (brak BLAD ods.noDead) i wymagają świadomości właściciela, bo są odstępstwami od weba zatwierdzonymi w tabeli.
4. (Nota dla właściciela) Port nie jest 1:1 z webem w jednym miejscu („Epoka 9” zamiast „Epoka Epoka 9”). Zgodnie z dopiskiem r3 odstępstwo jest jawne i pilnowane w harnessie (ZALOZONE), a nie w rejestrze. Ocena tej decyzji nie należy do Evaluatora; rozstrzyga ją właściciel D5.

BLOKADY: Brak twardych blokad. Jedyna wada wymagająca poprawki to znalezisko 1 (mutant, nie czerwona bramka).
RUNDY: 3/10 (ocena rundy 3 Evaluatora; bez zmian w kodzie i bez commitów).
NASTĘPNY KROK: Obrona naprawia znalezisko 1 w tools/dom-harness/mutate-k04b-units.mjs (to samo ID, ta sama gałąź), sprawdza mutate-k04b-units.mjs --pin-dir (36/36) i dopisuje poprawkę raportu (nota 2); potem Evaluator ponownie przed Final Control. Integracja do wip, PR, deploy: NIE WYKONANO.
DEPLOY/PUSH: NIE WYKONANO

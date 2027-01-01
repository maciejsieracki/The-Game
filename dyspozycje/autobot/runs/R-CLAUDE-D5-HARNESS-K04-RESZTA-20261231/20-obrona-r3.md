STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K04-RESZTA-20261231
GOAL: Poz. 196: pozostałe harnessy k04* (w tym k04b z poz. 170): stan, naprawa i wpięcie w CI albo nazwana przeszkoda. Runda 3, obrona: odpowiedź na zarzuty Evaluatora (19-evaluator-r3.md) i naprawa zarzutu 1.
ZMIANY/COMMIT: Baza obrony: 3e7e21272e (gałąź claude-wip/d5-k04r, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k04r). Zmienione pliki (allowlista: src-tauri/frontend-v2/tools/**, katalog runu):
- src-tauri/frontend-v2/tools/dom-harness/mutate-k04b-units.mjs:52 — mutant `strip-label-raw-key` przepisany z `['stock', 'strip-label-raw-key', 'const label = stockResourceText(key, input.stockLabels);', 'const label = key;']` na `['stock', 'strip-label-raw-key', 'const label = stockResourceText(e.k, stockLabels);', 'const label = e.k;']` (cel: k04b-stock.ts:38, appendCityResourceStockStripK04b). Liczba mutantów bez zmian (36).
- dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-K04-RESZTA-20261231/18-operator-r3.md — korekta dwóch zapisów o allowliście (linia 12 i NOTE 2, linia 32): tools/bramki-przed-push.map.json mieści się w allowliście (`tools/**`).
- dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-K04-RESZTA-20261231/20-obrona-r3.md — ten raport.
Nie zmieniono: gra/, locales/, src/ui/cityPanel/, k-odstepstwa.mjs, i18n-web-divergence.json, run-k04b-units.mjs, strażnik K4, rejestr. Nie usunięto 19-evaluator-r3.md (plik Evaluatora, nieśledzony, poza commitem).
TESTY (wykonane w worktree tematu, pin = git archive edb8fb56115e9dec0a58614dfb23ca6173d60c9a gra/src gra/data do katalogu tymczasowego w scratchpad, usunięty po testach):
- `node tools/dom-harness/mutate-k04b-units.mjs --pin-dir <PIN>`: MUTACJI=36 WYKRYTYCH=36 PRZEZYTYCH=0, rc=0 (29,9 s real; user 32,2 s; sys 4,3 s). Mutanty label-raw-key po naprawie: `WYKRYTA strip-label-raw-key (harness EXIT 1)` oraz `WYKRYTA recruit-label-raw-key (harness EXIT 1)` — każdy ma teraz własny fragment kodu.
- Przed naprawą (dowód, że zarzut był trafny): ten sam fragment `const label = stockResourceText(key, input.stockLabels);` występował dwa razy w mutancie (linie 52 i 61), a linia 38 pasku surowców miasta (`const label = stockResourceText(e.k, stockLabels);`) nie miała mutanta. Po zmianie linia 38 ma mutanta, rc=1 (Evaluator: ROZNICA=3 w appendCityResourceStockStrip).
- `node tools/dom-harness/run-k04b-units.mjs --pin-dir <PIN>`: PRZYPADKI=98 OK=97 ROZNICA=0 ROZNICA_ZALOZONA=1, rc=0 (bez zmiany kodu harnessu; założenie epoki: run-k04b-units.mjs:186-188, ZALOZONE).
- `node tools/check-dom-harness-ci.mjs` (z src-tauri/frontend-v2): ok; harness files reached from CI: 62; run-*.mjs outside CI with an entry: 19; rc=0.
- `node --test tools/check-dom-harness-ci.test.mjs tools/dom-harness/k-odstepstwa.test.mjs`: pass 22, fail 0.
- `git diff --check`: czysto.
- Nie uruchamiano cargo ani natywnej aplikacji Tauri (brak zmian w Rust). Brak katalogów .target do usunięcia.
BLOKADY: Brak blokad technicznych. Otwarte do decyzji właściciela D5: zarzut 3 (wpisy k-odstepstwa.mjs:43-46) i zarzut 4 (odstępstwo „Epoka 9”), patrz ODPOWIEDZI.
RUNDY: 3/10 (obrona rundy 3; wynik do ponownej oceny Evaluatora przed Final Control).
NASTĘPNY KROK: Evaluator (ponowna ocena commita obrony, mutacja strip-label-raw-key, allowlista, odpowiedzi 3 i 4 jako decyzje właściciela); potem Final Control. Integracja do wip, PR, push, deploy: NIE WYKONANO (poza tematem).
DEPLOY/PUSH: NIE WYKONANO

ODPOWIEDZI NA ZARZUTY EVALUATORA (19-evaluator-r3.md):

1. PRZYJMUJĘ — mutant `strip-label-raw-key` celował w ten sam fragment co `recruit-label-raw-key`; pasek surowców miasta (k04b-stock.ts:38) nie miał mutanta. Poprawka: tools/dom-harness/mutate-k04b-units.mjs:52 zmieniona na `['stock', 'strip-label-raw-key', 'const label = stockResourceText(e.k, stockLabels);', 'const label = e.k;']`. Dowód: mutate-k04b-units.mjs --pin-dir → MUTACJI=36 WYKRYTYCH=36 PRZEZYTYCH=0, rc=0; `WYKRYTA strip-label-raw-key (harness EXIT 1)`; `WYKRYTA recruit-label-raw-key (harness EXIT 1)`.

2. PRZYJMUJĘ — zapis był błędny. Allowlista dispatchu (00-dispatch.md, sekcja ALLOWLISTA) zawiera `tools/**`, a tools/bramki-przed-push.map.json mieści się w tym zakresie. Poprawiono 18-operator-r3.md: linia 12 (Allowlista) i NOTE 2 (linia 32). Dowód: `git diff` pliku 18-operator-r3.md w commicie obrony; `git diff --check` czysto.

3. DO DECYZJI CZŁOWIEKA — wpisy src-tauri/frontend-v2/tools/dom-harness/k-odstepstwa.mjs:43-46 (run-k04b-units, z rundy 1, febaafd9cb) zostają bez zmiany. Dowody: (a) klucze `k04b-surowce-podglad-czeka-hak-getresourcea` i `k04b-queue-wymaga-wpiecia-onpurchasebuild` istnieją w tools/i18n-web-divergence.json (linie 1083 i 1147); (b) wpisy są używane: run-k04b-units rc=0 bez BLAD ods.noDead (PRZYPADKI=98 OK=97 ROZNICA=0); (c) opisywane różnice dotyczą hooków silnika, których port nie ma: k04b-surowce.ts:7 („brak hooka = undefined (placeholder „PODGLĄD”)”), k04b-queue.ts:81 (kontroler podaje, czy zakup jest podłączony). Dispatch K2 mówi „wpisy wyjątków usunięte” po wpięciu kroków z run-logged.sh i bramką; wpięcie kroku i bramki zostało wykonane, ale wpisy dotyczą brakujących hooków, nie samego kroku CI. Czy te wpisy są „wpisami wyjątków” do usunięcia, czy odstępstwami trwałymi do zatwierdzenia, rozstrzyga właściciel D5. Usunięcie bez zmiany portu zaczerwieniłoby run-k04b-units, więc nie wykonano go samodzielnie. Dopisek r3 nie jest naruszony (nie dodano wpisu epoki do k-odstepstwa).

4. ODRZUCAM (jako zarzut wobec wytworu) — odstępstwo „Epoka 9” zostało rozstrzygnięte przez właściciela D5 w dopisku r3 (00-dispatch.md, sekcja Dopisek r3); wytwór wykonuje to rozstrzygnięcie, nie podejmuje go sam. Dowód: run-k04b-units.mjs:186-188 (`ZALOZONE = { 'epoka 9 (brak nazwy)': { pin: 'Epoka Epoka 9', port: 'Epoka 9', powod: 'poz. 100 I18N-ERA-FORMA ...; k04b-stock.ts:100' } }`); pin cityPanel.ts:6237-6240 generuje „Epoka Epoka 9” (zweryfikowane przez Evaluatora, nieodtwarzane ponownie); wynik run-k04b-units: ROZNICA_ZALOZONA=1, rc=0. Akceptacja tej różnicy jako trwałej pozostaje decyzją właściciela D5, jak wskazano w zarzucie 4 Evaluatora; nie jest to ustalenie obrony.

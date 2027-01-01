STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K04-RESZTA-20261231
GOAL: Poz. 196: pozostałe harnessy k04* (w tym k04b z poz. 170): stan, naprawa i wpięcie w CI albo nazwana przeszkoda.
ZMIANY/COMMIT: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k04r, gałąź claude-wip/d5-k04r, baza 4351c79dff, start 5e2248bf01 (dispatch). Commit: SHA w polu summary wyniku (ostatni commit gałęzi). Allowlista: src-tauri/frontend-v2/tools/dom-harness/k-odstepstwa.mjs, src-tauri/frontend-v2/tools/dom-harness/run-k04b-units.mjs, src-tauri/frontend-v2/tools/dom-harness/mutate-k04b-units.mjs, src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json, katalog runu. Brak zmian w gra/, w .github/workflows/frontend-v2.yml i w tools/bramki-przed-push.map.json (k04b nie jest wpięty w CI, bo nadal czerwony).

## K1 — lista run-k04* (pin, kod wyjścia, wynik)

Pin: edb8fb56 = `git archive edb8fb56 gra/src gra/data` do katalogu tymczasowego (scratchpad, usuwany po teście).

| harness | CI (frontend-v2.yml) | pin | PRZED | PO |
|---|---|---|---|---|
| run-k04-units.mjs | job „K-series harnesses” krok dom-k04-units (l.236) | edb8fb56 | rc=0, przypadkow=22 OK=21 ROZNICA=0 ROZNICA_ZALOZONA=1 | bez zmian, rc=0 |
| run-k04-units-b2.mjs | ten sam job, dom-k04-units-b2 (l.237) | edb8fb56 | rc=0, PRZYPADKI=17 OK=17 | bez zmian, rc=0 |
| run-k04b-units.mjs | POZA CI (dom-harness-ci-exceptions.json) | edb8fb56 | rc=1, PRZYPADKI=98 OK=94 ROZNICA=4 | rc=1, PRZYPADKI=98 OK=97 ROZNICA=1 |
| run-k04c-units.mjs | job „K-series harnesses B”, dom-k04c-units (l.283), bez pinu | brak | rc=0, wektory=85 zielone=85 | bez zmian, rc=0 |
| run-k04d-units.mjs | ten sam job, dom-k04d-units (l.284), bez pinu | brak | rc=0, wektory=81 zielone=81 | bez zmian, rc=0 |

Czasy (czas rzeczywisty / CPU user; stan współbieżny maszyny, różnice rzędu szumu):
- run-k04c-units: PRZED 0,86 s / 1,06 s (dwa pomiary 0,86/1,09); PO 1,01 s / 1,02 s.
- run-k04d-units: PRZED 0,89 s / 1,05 s; PO 1,03 s / 0,79 s.
- run-k04-units i -b2: PO 0,30 s / 0,16 s i 0,13 s / 0,05 s (bez pomiaru PRZED; harnessy nie były modyfikowane).
- run-k04b-units: pomiar czasu PRZED nie wykonany (czerwony, poza CI).

Przyczyna czerwieni run-k04b-units (PRZED, plik:linia):
1. appendRecruitMilitaryResourceStrip, epoka 9 (brak nazwy): pin `gra/src/ui/cityPanel.ts:6237-6238` pisze „Epoka Epoka 9” (`'Epoka ' + (EPOCH_NUMBER_TO_NAME[9] ?? 'Epoka 9')`); port `src-tauri/frontend-v2/src/ui/cityPanel/k04b-stock.ts:100` pisze „Epoka 9”. Nierozstrzygnięte, patrz DECISION_REQUIRED niżej.
2. appendBuildActionButtons, brak wpięcia zakupu: pin „Wymaga wpiecia onPurchaseBuilding przez silnik”, port „Zakup wymaga obsługi przez silnik (w przygotowaniu)” — wpis rejestru `k04b-queue-wymaga-wpiecia-onpurchasebuild` (REJESTR-RUST.md:4233 poz. 4, D5-41 → D5-44).
3. renderSurowce compact=false i compact=true: pin „PODGLĄD — czeka hak getResourceAccess”, port „PODGLĄD — czeka na obsługę przez silnik” — wpis rejestru `k04b-surowce-podglad-czeka-hak-getresourcea` (ta sama pozycja 4).

## K2 — naprawy

1. Błąd harnessu (naprawiony): run-k04b-units.mjs nie korzystał z tabeli odstępstw (k-odstepstwa.mjs), w przeciwieństwie do k04c/k04d. Dodano import `applyOdstepstwa`/`martweWpisy`, przepuszczanie tekstu pinu przez tabelę i kontrolę martwych wpisów (ods.noDead).
2. Tabela odstępstw (k-odstepstwa.mjs): dodano sekcję `'run-k04b-units'` z DWOMA wpisami (pozycje 2 i 3 powyżej), oba klucze istnieją w tools/i18n-web-divergence.json, webValue = pin, value = port (sprawdzone przez sprawdzTabele). Nie zmieniono żadnego wpisu rejestru i nie cofano decyzji właściciela.
3. Błąd harnessu mutacji (naprawiony): mutate-k04b-units.mjs miał 3 stare fragmenty (strip-label-raw-key, recruit-label-raw-key, btn-missing-raw-label) odwołujące się do `stockLabels[...] ?? ...`, których nie ma od refaktoru na `stockResourceText` (k04-stock.ts:80). Fragmenty zaktualizowano do aktualnego kodu; mutacja `btn-missing-raw-label` ma nowy fragment `stockResourceText(k, ctx.stockLabels)` w k04b-queue.ts:130-131.
4. Pozycja 1 (epoka 9) NIE jest naprawiona — patrz DECISION_REQUIRED.
5. Wpis wyjątku run-k04b-units.mjs w dom-harness-ci-exceptions.json zaktualizowano (nie usunięto), bo harness nadal jest czerwony; nowy powód zawiera stan PO (ROZNICA=1) i przyczynę (plik:linia).

Nie wpinano run-k04b-units do CI ani do bramki (tools/bramki-przed-push.map.json): wpięcie czerwonego harnessu złamałoby krok CI. Ścieżka wpięcia po decyzji: dodać krok run-logged.sh z `--pin-dir "$pin_dir"` w jobie „K-series harnesses” (frontend-v2.yml po l.237), wpis wzorca w bramce frontend-v2-harnesy-k i usunięcie wpisu z exceptions.

## K3 — testy i mutacje

- `node --test tools/*.test.mjs tools/dom-harness/*.test.mjs` (frontend-v2): tests 332, pass 327, fail 0 (rc=0); po uwzględnieniu pominiętych brak niepowodzeń.
- `node --test tools/check-dom-harness-ci.test.mjs tools/k-odstepstwa.test.mjs tools/dom-harness/k-odstepstwa.test.mjs`: 34/34 pass.
- `node tools/check-dom-harness-ci.mjs`: ok; harness files reached from CI: 61; run-*.mjs outside CI with an entry: 20; rc=0.
- `node tools/dom-harness/mutate-k04b-units.mjs --pin-dir <pin>`: MUTACJI=36 WYKRYTYCH=36 PRZEZYTYCH=0 (rc=0). Przed naprawą fragmentów: rc=2 (błąd harnessu mutacji).
- actionlint: workflow frontend-v2.yml nie zmieniony w tym temacie; nie uruchamiano (brak zmiany pliku YAML).
- `git diff --check`: czysto.
- Nie uruchamiano cargo ani natywnej aplikacji Tauri. node_modules frontendu: npm ci w worktree (60 pakietów), poza commitem (gitignore).

## Dlaczego nie PASS

K04B nie jest zielony przy pinie edb8fb56 i nie może być wpięty w CI. Jedna pozycja (epoka 9) jest konfliktem dwóch rozstrzygnięć:
- WEB (pin cityPanel.ts:6237): „Epoka Epoka 9” — podwójne słowo z kodu webowego.
- PORT (k04b-stock.ts:100, tools/dom-harness/i18n-era-forma.test.mjs:136, i18n-resztki-46.test.mjs:258): „Epoka 9” — forma numeryczna ustalona przez D5-100 I18N-ERA-FORMA (komentarz: „liczby nie są nazwami epoki… web wypisuje numeryczny fallback jako 'Epoka ' + era (gra/src/game/era-gate-ui.ts:30)”). Test i18n-era-forma asercją wyklucza właśnie formę `t('k04b-stock-epoka')} ${input.epoch}`.
Zastosowanie zasady „port 1:1” zmieniłoby tekst gracza i złamałoby test ERA-FORMA (decyzja innego tematu). Dodanie wpisu do k-odstepstwa wymaga wpisu w tools/i18n-web-divergence.json (zatwierdzenie w REJESTR-RUST), którego ten temat nie ma prawa wpisać samodzielnie.

## DECISION_REQUIRED (tylko jedna pozycja; web rozstrzyga tekst pinu, nie rozstrzyga zasady)

Pytanie do właściciela: czy dla numerycznej epoki bez nazwy (epoka 9) port ma zostać przy „Epoka 9” (forma ERA-FORMA, zarejestrowana jako odstępstwo od webu w REJESTR-RUST, z wpisem w i18n-web-divergence.json), czy wiernie skopiować web „Epoka Epoka 9” (zmiana k04b-stock.ts:97-100 i testów ERA-FORMA)? Do czasu decyzji run-k04b-units pozostaje czerwony, poza CI, z wpisem wyjątku.

BLOKADY: brak wpięcia run-k04b-units w CI (czerwony: ROZNICA=1, decyzja właściciela nad epoką 9). Nie dotyczy: run-k04-units, run-k04-units-b2, run-k04c-units, run-k04d-units (zielone, w CI).

RUNDY: 1/10. Po decyzji właściciela następna runda: wpis rejestru albo zmiana portu, potem wpięcie run-k04b w CI (krok w frontend-v2.yml, wpis bramki, usunięcie wyjątku) i mutacja w CI.

NASTĘPNY KROK: decyzja właściciela w sprawie epoki 9 (DECISION_REQUIRED). Po decyzji: runda 2 tego samego ID, potem Evaluator i Final Control.

DEPLOY/PUSH: NIE WYKONANO

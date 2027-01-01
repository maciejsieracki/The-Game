# 24-obrona-r4 — R-CLAUDE-D5-HARNESS-K08C-PIN-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K08C-PIN-20270101
GOAL: Poz. 205: harness run-k08c na pinie 07d2fbd72 (wariant B z dopisku rundy 4: wiring, praca-pin, podzial-pin zielone na 07d2fbd72 i 9b019a7d8; owned-purchase na 9b019a7d8).
ZMIANY/COMMIT: commit 278e90c994effa4fb794dc6ba62a5f3c66f3ee55 (gałąź claude-wip/d5-k8cp, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k8cp). Względem f96e11e74d:
- src-tauri/frontend-v2/tools/dom-harness/mutate-k08c-wiring.mjs (1 linia: mutant order-stored-dropped)
- src-tauri/frontend-v2/tools/dom-harness/pin-relocate.mjs (unikalność literału startu)
- src-tauri/frontend-v2/tools/dom-harness/run-k08c-wiring.mjs (unikalność MIN/MAX)
- src-tauri/frontend-v2/tools/dom-harness/pin-relocate.test.mjs (nowy, 8 testów)
- dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-K08C-PIN-20270101/22-operator-r4.md (nowy, pomiary PRZED/PO)
- dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-K08C-PIN-20270101/24-obrona-r4.md (ten raport)
Bez zmian w gra/, src/, src-tauri/src, .github/. Plik 23-evaluator-r4.md pozostaje nieśledzony (nie jest mój).

## Odpowiedzi na zarzuty Evaluatora (23-evaluator-r4.md)

1. PRZYJMUJĘ — mutate-k08c-wiring.mjs:38 przepięty na aktualny literał: `['order-stored-dropped', 'stored: readStoredPodzialPracy(city),', 'stored: null,']`. Dowód: src/controller/k08cWiring.ts:115 `    stored: readStoredPodzialPracy(city),` (grep: 1 wystąpienie). PRZED na 07d2fbd72: `mutacje k08c-wiring: 13/14 ZABITA, przeżyło=0, błędy=1`, `BLAD-MUTANTA order-stored-dropped | from wystąpień=0`, rc=1. PO: 07d2fbd72 `14/14 ZABITA, przeżyło=0, błędy=0`, rc=0; 9b019a7d8 `14/14 ZABITA, przeżyło=0, błędy=0`, rc=0.

2. PRZYJMUJĘ — pin-relocate.mjs:30-36: literał startu musi wystąpić dokładnie raz także wtedy, gdy stoi na zapisanej linii (`const c = linesContaining(lines, start); if (c.length !== 1) return {... okStart:false ...}`). Komentarz nagłówka (linie 2-13) i opis funkcji zgodne z kodem. Dowód: ta sama kontrola na duplikacie `['// head','function f(a) {','function f(b) {','  x();','}','}']`, start na linii 2: PRZED `"okStart":true,"okEnd":true`; PO `"okStart":false,"okEnd":false` (wynik w scratchpad/obrona-r4-logs/dup-check.mjs, uruchomiony na kopii pliku z f96e11e i na pliku po poprawce).

3. PRZYJMUJĘ (nit) — run-k08c-wiring.mjs:59-61: `const minHits = pinCitiesLines.filter((l) => l === MIN_LINE).length; const minIdx = minHits === 1 ? pinCitiesLines.indexOf(MIN_LINE) : -1;`. Dowód: run-k08c-wiring na 07d2fbd72 i 9b019a7d8: `k08c-wiring: 28/28 zgodnych`, rc=0 (obie wersje).

4. PRZYJMUJĘ — dodano tools/dom-harness/pin-relocate.test.mjs (node:test, 8 przypadków): przesunięcie (+2), bez przesunięcia, duplikat na zapisanej linii, duplikat poza nią, zmiana długości (okEnd=false), brak literału (okStart=false), kotwica wewnątrz zakresu (przesunięta o delta), kotwica poza zakresem (bez zmiany). Dowód: `node --test tools/dom-harness/pin-relocate.test.mjs` -> `# pass 8`, `# fail 0`. Cały katalog `node --test tools/dom-harness/*.test.mjs` -> `# tests 109`, `# pass 109`, `# fail 0` (PRZED 101/101).

5. PRZYJMUJĘ — pomiary PRZED/PO i licznik rundy zapisane w 22-operator-r4.md (tabela w tym katalogu). Licznik: RUNDY 4/10.

Odstępstwo zaakceptowane przez Evaluatora (wariant B): owned-purchase na 07d2fbd72 pozostaje czerwony (rc=2, `BLAD-HARNESU: zakres renderBuildingsOwned 9504-9575 nie pasuje do pinu`). Nie zmieniano, zgodnie z dopiskiem rundy 4. Nie jest to zarzut; wpis tylko dla kompletności.

## Pozostałe bramki (PO, commit 278e90c99)

- run-k08c-wiring 07d2fbd72: 28/28 zgodnych, rc=0; 9b019a7d8: 28/28, rc=0.
- run-k08c-praca-pin 07d2fbd72: 26/26, rc=0; 9b019a7d8: 26/26, rc=0.
- run-k08c-podzial-pin 07d2fbd72: 20/20, rc=0; 9b019a7d8: 20/20, rc=0.
- run-k08c-owned-purchase-pin 9b019a7d8: 61/61, rc=0.
- node --test tools/dom-harness/*.test.mjs: 109/109.
- git diff --check f96e11e74d..HEAD: czysto (rc=0).
- tools/i18n/check-new-code-en.mjs --base f96e11e74d --head HEAD: 0 trafień, 87 linii w zakresie (rc=0). Przy pierwszym przebiegu trafiło słowo polskie w komentarzu run-k08c-wiring.mjs:61; poprawiono przed commitem (amend).
- Cargo i Tauri: nie uruchamiano (zmiany tylko JS w harnessie). Brak katalogu CARGO_TARGET_DIR do usunięcia.

## Zakres i granice

Zmiany w allowliście tools/** i katalogu runu. Bez push, merge, PR, deployu i zmian w gra/. Web tylko przez odczyt pinu 07d2fbd72 i 9b019a7d8.

BLOKADY: brak blokad technicznych.
RUNDY: 4/10 (obrona rundy 4; po tej obronie potrzebna ocena Evaluatora i Final Control).
NASTĘPNY KROK: Evaluator weryfikuje commit 278e90c99 (bramki jak wyżej); potem Final Control.
DEPLOY/PUSH: NIE WYKONANO

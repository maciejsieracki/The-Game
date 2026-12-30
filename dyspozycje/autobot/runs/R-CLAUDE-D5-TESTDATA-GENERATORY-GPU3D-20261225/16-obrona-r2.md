# 16 Obrona r2 — R-CLAUDE-D5-TESTDATA-GENERATORY-GPU3D-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTDATA-GENERATORY-GPU3D-20261225
GOAL: Nieaktualny plik danych testów 3D czerwieni CI z nazwą pliku i poleceniem, które go odtwarza.
ZMIANY/COMMIT: 45c18a7571 (gałąź claude-wip/d5-testdata-gen, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-testdata-gen). Pliki: src-tauri/frontend-v2/tools/testdata-gen.test.mjs (+6 −1; komunikat asercji „every JSON of the directory”). Ten raport: dyspozycje/autobot/runs/R-CLAUDE-D5-TESTDATA-GENERATORY-GPU3D-20261225/16-obrona-r2.md (commit osobny, po 45c18a7571). Plik 15-evaluator-r2.md pozostaje nieśledzony, nie jest częścią tej obrony.
TESTY:
- Poprawka zarzutu 1: `node --test tools/testdata-gen.test.mjs` w src-tauri/frontend-v2 (Node v22.24.0): 14 testów, 10 pass, 4 skipped (tryby three/browser działają tylko z CIV_TESTDATA_EXTERNAL=1), 0 fail.
- Dowód komunikatu na mutacji: w KOPII rejestru usunięto wpis manual „ui-focus.json”, test „every JSON” zwrócił: `ui-focus.json: must be the output of exactly one generator or a manual entry (0 found). Add an object to the "manual" list of src-tauri/frontend-v2/tools/testdata-gen.registry.json (the author of this JSON, not the test, makes the entry), with the reason why no generator writes it: {"file": "ui-focus.json", "reason": "<where the file comes from: ...>"}.` Rejestr przywrócony z kopii, `cmp` zgodny.
- `git diff --check`: czysto.
- Nie uruchamiano: cargo (poza planem D7), pełnego `node --test` frontend-v2 (zmieniony jest tylko jeden plik testu; pełną listę odtwarza krok CI „Testy frontend-v2”). Nie tworzono CARGO_TARGET_DIR, nie było czego usuwać. npm ci nie było potrzebne.
BLOKADY: brak blokad technicznych. Zarzut 3 wymaga decyzji (patrz niżej), nie zmiany kodu.
RUNDY: 2/5. Zarzuty Evaluatora r2: 1 (nit, nie blokuje), 2 (nit, procesowy), 3 (note, wymaga decyzji).

## Odpowiedzi na zarzuty Evaluatora r2

1. PRZYJMUJĘ — zarzut trafny. Komunikat asercji w testdata-gen.test.mjs:150 kończył się na „add it to the registry”. Dodano szablon wpisu manual, analogiczny do komunikatu dla generatora (linie 148–156 po zmianie): „Add an object to the "manual" list … {"file": "${file}", "reason": "<where the file comes from …>"}”. Dowód: wynik mutacji powyżej (komunikat zawiera `{"file": "ui-focus.json", "reason": "…"}`), testy 10 pass / 0 fail. Commit 45c18a7571.

2. PRZYJMUJĘ — zarzut dotyczy procesu, bez zmiany kodu (zgodnie z treścią zarzutu). Rozbicie diffu do bazy 525a321574 (168 plików) na pochodzenie, sprawdzone `git log --format=%h --diff-filter=AM -- <plik>` i `git show --stat`:
   - Commity operatora w zakresie tematu: 883ded8fbe (straznik, r1: .github/workflows/frontend-v2.yml, testdata-gen.registry.json, testdata-gen.test.mjs, tools/bramki-przed-push.map.json), 6daf910dec (r2: registry + test), 691c5c2369 (raport operatora r2), 45c18a7571 (ta obrona). Wszystkie pliki na allowliście.
   - `.github/scripts/web-pins.tsv` — z 013138d216 (wip 830f72046, „bez zmian treści”, wraz z msrv.yml, rust-renderer.yml, tauri-gpu3d.yml, tools/web-compare-pin.test.mjs i innymi).
   - `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md` — z f30e1aed91 (wip) i 2d45e9d1f4 („zmiana tylko w ZADANIA-DZIALOW.md”).
   - `src-tauri/src/gpu3d/testdata/gen-battle-minimap.cjs` i `battle-minimap.json` — z 28b68b3d5a (wip e5fad4d3f, scalone w 2fbd05a402).
   Ten zakres został wniesiony przez scalenia wip, a nie przez commity tematu. Zakres tematu oceniany po liście commitów operatora.

3. DO DECYZJI CZŁOWIEKA — zarzut zależy od intencji, której wytwór sam nie rozstrzyga. Fakty z wytworu:
   - Test wchodzi do CI bez zmiany yml: `.github/workflows/frontend-v2.yml:136` `files_list=$(find src tools -name '*.test.mjs' | sort)`, a krok „Testy frontend-v2 (node --test, wszystkie *.test.mjs)” uruchamia `node --test "${files[@]}"` (linie 133–145). Tools/testdata-gen.test.mjs jest tam objęty.
   - Zmiana yml w commicie 883ded8fbe dodaje krok „Generatory danych testow gpu3d (three, Chromium)” (linie 215–225, `CIV_TESTDATA_EXTERNAL: "1"`, `run: node --test tools/testdata-gen.test.mjs`) i pakiet `three@0.169.0` w kroku instalacji Playwright (linia 204). Krok ten uruchamia tryby three/browser, których zwykły krok node nie wykonuje.
   - Allowlista dispatchu dopuszcza yml „tylko gdy test nie wchodzi do CI sam”. Dla części node warunek jest spełniony (find, linia 136), a więc wyjątek nie ma podstawy literalnej. Dispatch D4 natomiast wymaga, by test działał „w CI w istniejącym, właściwym jobie (frontend-v2.yml …)”, a tryby three/browser bez tego kroku w CI nie działają wcale.
   - Decyzja, czy wyjątek dla kroku generatorów jest objęty allowlistą (zgodnie z D4), czy ma być usunięty (zgodnie z literą allowlisty), należy do właściciela lub Final Control. Nie zmieniałem yml w tej rundzie.

## Stan poza zarzutami (bez zmian w tej rundzie)
- Pozycje Q1–Q5 z dopisku działu i wynik rundy 1 nie były ruszane, zgodnie z dispatchem („Reszty wyniku rundy 1 nie zmieniaj”).
- Brak pushu, merge, PR, zmian w gra/, public/ i src-tauri/src/gpu3d/. Worktree nie usunięto.

NASTĘPNY KROK: Evaluator r3 weryfikuje odpowiedzi 1–3 i commit 45c18a7571. Dla zarzutu 3 potrzebna jest decyzja właściciela lub Final Control: czy krok „Generatory danych testow gpu3d” w frontend-v2.yml zostaje na podstawie D4, czy wyjątek allowlisty się nie obejmuje.
DEPLOY/PUSH: NIE WYKONANO

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-MINIMAPA-PIN-20270101
GOAL: Poz. 206 — 2 różnice wywołań canvas w minimapie (src-tauri/frontend-v2/src/ui/minimapHud.ts:315) na starym pinie edb8fb56; przełączyć harness na pin web 07d2fbd72 bez osłabiania asercji, mutanty nadal czerwienieją.
ZMIANY/COMMIT: commit 7b8c24fc9a (gałąź claude-wip/d5-mmap, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-mmap). Allowlista: tylko src-tauri/frontend-v2/tools/dom-harness/run.mjs (komentarze nagłówka, instrukcja git archive, komunikat użycia, rejestrator canvas). Brak zmian w minimapHud.ts, w testach, w .github/** i w gra/. Nie dodano ani nie zmieniono pinów w .github/scripts/web-pins.tsv ani w kroku CI (run.mjs nie jest wpięty w CI).
TESTY:
- K1 (PRZED, pin edb8fb56): run.mjs EXIT 1, dom-harness: różnic=2. minimapHud.ts: RÓŻNICA createMinimapHud(data) @8105 i createMinimapHud(data+layers) @8740. Pin rysuje fillRect tła, potem ścieżki heksów (moveTo/lineTo). Port rysuje drawImage({},0,0) z bazy (minimapHud.ts:315), a potem obrys viewportu.
- K2 (PO, pin 07d2fbd72): run.mjs EXIT 0, modułów=15, przypadków=3865, różnic=0, kolizji_kategorii=0, jsdomErrors=0. minimapHud.ts: różnice=0.
- Mutanty (mutate.mjs --pin-dir pin 07d2fbd72): przed zmianą rejestratora 13/14 wykryte, M8 „jasność mgły explored na minimapie” NIEWYKRYTA (EXIT 0, różnic=0). Przyczyna: rejestrator logował tylko kanwy w DOM, a mutacja siedzi w pętli budującej kanwę bazową poza DOM. Po poprawce rejestratora: 14/14 wykryte, mutate EXIT 0, pliki przywrócone bajtowo.
- Kontrola regresji: run.mjs na edb8fb56 po zmianie rejestratora nadal daje różnice=2 w minimapHud.ts (ten sam defekt, widoczny w logu bazy: canvas_globalAlpha_w_logu=16).
- node --test: dom-harness-run-helpers.test.mjs, check-dom-harness-ci.test.mjs, check-web-pins-ci.test.mjs, check-frontend-ci-paths.test.mjs: 40/40 pass.
- Bramka języka: node tools/i18n/check-new-code-en.mjs --base 92c0d6b7c6f4e62d7fcc0c81d3adc7072cb17d3b: 0 trafień, 12 linii w zakresie.
- git diff --check (zakres 92c0d6b7..HEAD): czysto.
- Cargo: nie uruchamiany (zmiana tylko w JS harnessie), więc brak katalogu CARGO_TARGET_DIR do usunięcia. Pomiar czasu PRZED/PO nie był wykonywany (kryteria K1–K3 dotyczą różnic, nie czasu); czas CPU nie zmierzony.
- npm ci w src-tauri/frontend-v2 worktree tematu (node_modules, nieśledzone przez git).
BLOKADY: brak blokad dla K1–K3. Uwagi poza zakresem: pozostałe harnessy K-serii w CI (krok „K-series harnesses”) i skrypty npm przypięte do edb8fb56 zostają bez zmian (allowlista tematu). Pin referencyjny w komentarzach i w kodzie tych harnessów nie był przepinany.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator (haiku/medium) weryfikuje commit 7b8c24fc9a: K1 przed/po, 14/14 mutantów, bramka języka, diff. Po PASS — Final Control; integracja orkiestratora dopiero po nim.
DEPLOY/PUSH: NIE WYKONANO

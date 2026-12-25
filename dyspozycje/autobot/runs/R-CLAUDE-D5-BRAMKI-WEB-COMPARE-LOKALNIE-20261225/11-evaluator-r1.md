# 11-evaluator-r1 — R-CLAUDE-D5-BRAMKI-WEB-COMPARE-LOKALNIE-20261225

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-WEB-COMPARE-LOKALNIE-20261225
GOAL: Kto zmienia renderer, może przed pushem jednym poleceniem porównać z webem wybrane sceny; gdy narzędzi brakuje, dostaje NIE SPRAWDZONO z gotowym poleceniem, nigdy zielone.
Oceniany commit: 8ff750306d5b86bb62a41c82ec69ca84bd42fa1c (claude-wip/d5-wc-lokalnie), baza 8732ae63d. Świeży worktree ewaluatora usunięty po pomiarach.

ZMIANY/COMMIT:
- Allowlista: zmiany tylko w tools/ (web-compare-lokalnie.mjs, web-compare-lokalnie.test.mjs, bramki-przed-push.mjs, bramki-przed-push.test.mjs, bramki-przed-push.map.json) i w katalogu runu. Diff: 7 plików, +657/-2. Brak zmian w gra/, rust-port/renderer, workflow i skryptach środowiska (wzorce w mapie wskazują renderer, nie zmieniają go). `git diff --check` exit 0.
- Zakres diffu zgodny z dispatchem. Odchylenia zaakceptowane: CARGO_TARGET_DIR poza worktree (scratchpad/wc-lokalnie-target, uzasadnione brakiem wpisu w .gitignore); trailer Co-Authored-By z modelem Haiku 5.5 zgodnie z instrukcją atrybucji sesji.

POMIARY EWALUATORA (świeży worktree, cargo w prywatnym katalogu poza repo, usunięty po bramkach):
- B1 przygotowanie bundla: 2,4 s (pierwszy raz), 0,2 s przy ponownym użyciu.
- B1 cały domyślny zestaw (terrain+cities, medium+high), zimny cargo: 63,7 s real / 83,6 s user; ciepły: 16,1 s real / 8,3 s user (medium 6,1 s, high 9,7 s wg skryptu).
- B1 pojedyncza scena cities: medium 3,97 s real / 2,05 s user; high 6,18 s real / 3,27 s user.
- B1 zgodność z CI (log runu 51719566092; terrain medium pierwszy FULL w logu, linia 8609):
  - terrain medium: lokalnie MAE 0,21 RMSE 2,27 BAD 0,08 SSIM 0,9954; CI 0,20 / 2,22 / 0,08 / 0,9955
  - cities medium: lokalnie 0,17 / 2,82 / 0,17 / 0,9913; CI 0,19 / 2,90 / 0,17 / 0,9913
  - terrain high: lokalnie 0,71 / 3,28 / 0,01 / 0,9876; CI 0,72 / 3,29 / 0,01 / 0,9875
  - cities high: lokalnie 0,64 / 3,22 / 0,03 / 0,9880; CI 0,66 / 3,32 / 0,03 / 0,9879 (CI tej sceny nie zmierzył operator)
  - największe różnice: MAE 0,02, RMSE 0,10, SSIM 0,0001; wszystko w progach compare.mjs.
  - różnice środowiska: lokalnie Mesa 25.2.8 / LLVM 20.1.2 (CI: Mesa 26.2.4 / LLVM 22.1.2); Chromium lokalnie 159.0.8154.112 (pin playwright-core 149.0.7827.55). Różnice nazwane w wyniku bramki (UWAGA-BRAMKI).
- Zielona ścieżka: standalone `node tools/web-compare-lokalnie.mjs` → WYNIK: ZIELONA, medium i high, wszystkie sceny RESULT frame=PASS roi=PASS reference=PASS.
- B7 mutacja: WEB_COMPARE_DROP_OBJECT=1, cities medium → standalone CZERWONA, exit 1 (MAE 0,93, RMSE 9,00, SSIM 0,9742, roi=FAIL); ta sama mutacja przez bramkę --pelne → [CZERWONA] web-compare-lokalnie, WYNIK CZERWONA.
- B4 NIE SPRAWDZONO (standalone, exit 3): CHROMIUM_PATH=/nonexistent/chrome; VK_ICD_FILENAMES=intel_icd.json (brak lavapipe); WEB_COMPARE_SCENES=nie (nieznana scena); WEB_COMPARE_JAKOSCI=low. Bramka --pelne z brakiem przeglądarki → [NIE SPRAWDZONO] web-compare-lokalnie z powodem i poleceniem.
- B4 brak pinu, gate: wymagaObiektowGit daje NIE SPRAWDZONO (test B3 w bramki-przed-push.test.mjs). Brak pinu, standalone: patrz ustalenie 1.
- Bramka `node tools/bramki-przed-push.mjs --pelne --base 8732ae63d`: 4 szybkie bramki ZIELONE, web-compare-lokalnie ZIELONA 61,2 s real; powód "uwaga: przegladarka Chromium lokalnie 159... wynik orientacyjny" przechodzi do wyniku (B5 spełnione).
- Domyślny plan (bez --pelne): web-compare-lokalnie NIE URUCHOMIONO; szybkich bramek 4 (dodana web-compare-lokalnie-testy, ok. 0,2 s).
- Wybór scen: zmiana uncommitted w rust-port/renderer/tools/web_compare/compare.mjs wybiera bramkę web-compare-lokalnie (zmiana cofnięta).

TESTY:
- node --test tools/web-compare-lokalnie.test.mjs: 18/18
- node --test tools/bramki-przed-push.test.mjs: 64/64
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 391/391
- actionlint (cały zakres): exit 0
- git diff --check 8732ae63d 8ff750306: exit 0
- node tools/i18n/check-new-code-en.mjs --base 8732ae63d --mode error: 0 blokad, 26 ostrzeżeń (polskie literały w wyjściu i asercjach, niezablokujące)

ZGODNOŚĆ Z DISPATCHEM:
- B1 PASS: czasy i metryki zmierzone, różnice od CI nazwane i zmierzone.
- B2 PASS z zastrzeżeniem (ustalenie 4): domyślnie terrain+cities, medium+high; sceny przez WEB_COMPARE_SCENES / WEB_COMPARE_JAKOSCI, tylko --pelne.
- B3 PASS: katalog roboczy domyślnie ~/.cache/civ-web-compare-lokalnie, poza repo; pierwszy przebieg przygotowuje go sam; nic globalnie.
- B4 FAIL w ścieżce standalone (ustalenia 1 i 2); PASS w bramce.
- B5 PASS.
- B6 n/a (B1 wykonalne).
- B7 PASS (mutacja czerwieni w skrypcie i w bramce; 18 testów klasyfikacji).
- B8 PASS.

USTALENIA (do poprawki przez Operatora, ten sam ID i gałąź):

1. [important] tools/web-compare-lokalnie.mjs:267-273 oraz :110-118 (classifyPrep) i :128-150 (preflight): brak pinu 07d2fbd72 w standalone daje CZERWONA zamiast NIE SPRAWDZONO. Odtworzone: `PIN=0000000000000000000000000000000000000000 WEB_COMPARE_WORK=<świeży katalog> node tools/web-compare-lokalnie.mjs` → "przygotowanie bundla web: 0.0 s", "WYNIK: CZERWONA", exit 1. Dispatch B4 wymaga NIE SPRAWDZONO z poleceniem przy braku pinu. Poprawka: w preflight sprawdzić `git cat-file -e <pin>^{commit}` (pin z build-web.sh, domyślnie 07d2fbd72f758705f8e1d59cc4968027ffbafe75) i zwrócić notChecked z podpowiedzią (np. `git fetch origin 07d2fbd72f758705f8e1d59cc4968027ffbafe75` albo `git fetch --unshallow`), plus test w web-compare-lokalnie.test.mjs.

2. [important] tools/web-compare-lokalnie.mjs:206-219 (finish), gałąź CZERWONA (linie 210-211): przy CZERWONEJ wypisywany jest tylko "WYNIK: CZERWONA ... (sceny z RESULT FAIL albo blad testu wyzej)", a powody z runs (`powod`) są pomijane. Przy błędzie przygotowania bundla (ustalenie 1 po poprawce innej przyczyny, np. npm bez sieci nie trafia do NC) użytkownik nie widzi przyczyny ani ścieżki logu, a komunikat odsyła do "blędu wyżej", którego nie ma. Poprawka: w gałęzi CZERWONA dopisać `powod` każdego runu CZERWONA oraz ścieżkę logu `${stamp}-prep.log` przy błędzie przygotowania.

3. [nit] tools/web-compare-lokalnie.mjs:93-98 (BROWSER_LAUNCH i NOT_REFERENCE_FRAME sprawdzane przed THRESHOLDS na linii 102): gdy jedna scena nie uruchomi przeglądarki, a inna przekroczy progi, wynik to NIE SPRAWDZONO (exit 3), nie CZERWONA. Odtworzone funkcją classifyRun na wyjściu z obiema sytuacjami: {"status":"NIE SPRAWDZONO","powod":"przegladarka Chromium nie uruchomila sie"}. Nie jest to zielone, ale czerwień powinna mieć pierwszeństwo, jak w overallVerdict. Poprawka: sprawdzać THRESHOLDS przed BROWSER_LAUNCH, gdy linia RESULT ... FAIL lub "scenes over the thresholds" występuje w logu.

4. [nit] Wskazówka wymagana przez B2 ("zostaje stały zestaw i wskazówka, jak podać sceny") jest tylko w nagłówku skryptu (tools/web-compare-lokalnie.mjs:18-25). Nie ma jej w wyjściu (linia 247 "web_compare lokalnie: sceny ..."), w komunikatach NC (linie 272, 304), w --plan ani w opis bramki w tools/bramki-przed-push.map.json. Poprawka: dopisać do opisu bramki i do linii 304 nazwy zmiennych WEB_COMPARE_SCENES i WEB_COMPARE_JAKOSCI (np. "zestaw: WEB_COMPARE_SCENES=all").

RUNDY: 1/5 (ewaluacja pierwszej rundy Operatora; limit nie zużyty)
NASTĘPNY KROK: Operator R2 (ten sam ID, gałąź claude-wip/d5-wc-lokalnie): poprawki 1-2 ( ważne) z testami, 3-4 (nit) wedle uznania z uzasadnieniem; po nich Evaluator R2 z tymi samymi pomiarami. Obrona i Final Control po zielonym Evaluatorze. Integracja i push wyłącznie po READY_FOR_DEPLOY i osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO

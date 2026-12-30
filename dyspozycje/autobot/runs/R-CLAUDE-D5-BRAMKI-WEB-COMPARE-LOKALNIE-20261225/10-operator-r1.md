# 10-operator-r1 — R-CLAUDE-D5-BRAMKI-WEB-COMPARE-LOKALNIE-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-WEB-COMPARE-LOKALNIE-20261225
GOAL: Kto zmienia renderer, może przed pushem jednym poleceniem porównać z webem wybrane sceny; gdy narzędzi brakuje, dostaje NIE SPRAWDZONO z gotowym poleceniem, nigdy zielone.

ZMIANY/COMMIT:
- Kod: commit `a0bfa77c4` (gałąź claude-wip/d5-wc-lokalnie, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-wc-lokalnie). Raport: osobny commit po nim (SHA w polu `commit` odpowiedzi).
- Allowlista (wszystko w `tools/` i katalogu runu; bez zmian w `rust-port/renderer`, workflow, `gra/`, skryptach środowiska):
  - `tools/web-compare-lokalnie.mjs` (nowy): uruchamia wybrane sceny przez `rust-port/renderer/tools/web_compare/run.sh` (ten sam skrypt, którego używa CI), dla jakości medium i high. Każdy przebieg klasyfikowany z kodu wyjścia i logu: ZIELONA tylko przy kodzie 0 i adapterze Mesa llvmpipe przez Vulkan (referencja CI); CZERWONA przy progach compare.mjs, błędzie kompilacji albo błędzie testu na referencyjnym adapterze; NIE SPRAWDZONO (kod 3 bramki) przy braku pakietów, Chromium, lavapipe, libEGL, adaptera GPU, klatki referencyjnej albo przy pominiętym teście GPU (SKIPPED).
  - `tools/web-compare-lokalnie.test.mjs` (nowy): 18 testów klasyfikacji na fragmentach prawdziwych logów.
  - `tools/bramki-przed-push.map.json`: dwie bramki (`web-compare-lokalnie` — długa, tylko `--pelne`, `cargo`, `kodNieSprawdzono: 3`, pin 07d2fbd72 wymagany w git; `web-compare-lokalnie-testy` — szybka), reguła dla plików `tools/web-compare-lokalnie*.mjs`, `rust-port/renderer/tools/web_compare/*` (bez podkatalogów, więc nie `engine_inputs`), `tests/gpu_web_compare.rs`, `rust-renderer.yml`; tekst `tylkoCI` kroku web_compare doprecyzowany (pełny zestaw zostaje w CI).
  - `tools/bramki-przed-push.mjs`: jedna zmiana w runnerze — linia `UWAGA-BRAMKI: ...` z zielonej bramki trafia do wyniku jako `uwaga:` (B5: różnica przeglądarki od CI jest nazwana w podsumowaniu, nie tylko w logu). Wpływ na inne bramki: tylko gdy wypisują taką linię; dziś żadna inna tego nie robi.
  - `tools/bramki-przed-push.test.mjs`: +1 test tej zmiany.
- Sceny domyślne: `terrain cities`, jakości `medium high` (stały zestaw + zmienne `WEB_COMPARE_SCENES`, `WEB_COMPARE_JAKOSCI`; pełny zestaw: `WEB_COMPARE_SCENES=all`). Wybór scen wg zmienionych plików nie wprowadzony: tabela byłaby zgadywaniem, a niedopasowany plik dawałby „nic do sprawdzenia”.
- Katalog roboczy poza repo: `WEB_COMPARE_WORK` albo `~/.cache/civ-web-compare-lokalnie` (bundle i `gra/node_modules` pinu, logi). Używany ponownie; pierwszy przebieg przygotowuje go sam (`build-web.sh`).

TESTY:

Pomiar PRZED (przed zmianami, commit a34539cbe; 4 rdzenie współdzielone, obciążenie 1–3):
- Przygotowanie bundla (`build-web.sh`, pin 07d2fbd72): 2,25 s real (pierwszy raz, npm z cache), 0,2 s przy ponownym użyciu.
- Cold `cargo test --locked --features gpu --test gpu_web_compare --no-run` (CARGO_INCREMENTAL=0, bez debug, CARGO_BUILD_JOBS=2): 43,6 s real, 68,0 s user, 6,3 s sys.
- Sceny (cargo już zbudowany), real / user:
  - terrain medium 2,4 s / 1,5 s; MAE 0,21, RMSE 2,27, BAD 0,08, SSIM 0,9954 (CI tego samego pinu, log run 51719566092: 0,20 / 2,22 / 0,08 / 0,9955)
  - terrain high 3,4 s / 1,7 s; MAE 0,71, RMSE 3,28, BAD 0,01, SSIM 0,9876 (CI: 0,72 / 3,29 / 0,01 / 0,9875)
  - cities medium 4,0 s / 1,8 s; MAE 0,17, RMSE 2,82, BAD 0,17, SSIM 0,9913 (CI: 0,19 / 2,90 / 0,17 / 0,9913)
  - cities high 6,1 s / 3,0 s; MAE 0,64, SSIM 0,9880 (CI tej sceny nie wyciągnięto)
- Zgodność z CI: różnice MAE do 0,02, SSIM do 0,0001 — w progach compare.mjs (MAE ≤ 8, BAD ≤ 12 %, SSIM ≥ 0,90) z dużym zapasem; nie wprowadzono własnej tolerancji.
- Różnice nazwane: adapter lokalny llvmpipe LLVM 20.1.2 / Mesa 25.2.8 (CI: LLVM 22.1.2 / Mesa 26.2.4); przeglądarka lokalna Chromium 159.0.8154.112 przy pinie playwright-core 149.0.7827.55 (chromium-1228). Pobranie pinowanej przeglądarki nie udało się: cdn.playwright.dev 403 przez proxy (nie testowano innych hostów). Wynik lokalny jest orientacyjny.
- Wiele scen i jakości jednym poleceniem (`WEB_COMPARE_SCENES`/`WEB_COMPARE_JAKOSCI`): nie mierzono wcześniej.

Pomiar PO (commit a0bfa77c4):
- Domyślny zestaw skryptu (terrain+cities, medium+high), cache: 15,2 s real, 7,4 s user; przy cold cargo w tymczasowym targecie bramki: 67,8 s real, 82,3 s user (`--pelne`, bramka `web-compare-lokalnie`, wynik ZIELONA).
- Pełny przebieg `node tools/bramki-przed-push.mjs --pelne --base 8732ae63d...`: wszystkie wybrane bramki zielone (bramki-testy, git-diff-check, i18n-kod-en, web-compare-lokalnie-testy, web-compare-lokalnie z notą o przeglądarce), łącznie 70,4 s real. Tymczasowy target bramki usunięty po przebiegu.
- Domyślny przebieg bramek (bez `--pelne`): 4 szybkie bramki ZIELONE w 3,9 s real; `web-compare-lokalnie` NIE URUCHOMIONO (długa).

Reguła przeciw samooszukiwaniu (B7), prawdziwe przebiegi:
- Zielona scena: `cities` medium bez mutacji → `RESULT frame=PASS roi=PASS reference=PASS → PASS`, MAE 0,17, SSIM 0,9913.
- Ta sama scena po mutacji `WEB_COMPARE_DROP_OBJECT=1` → `ROI city@10,8 ... MAE=22.59 ... SSIM=0.4767 → FAIL`, `RESULT frame=PASS roi=FAIL reference=PASS → FAIL`, `scenes over the thresholds or with a wrong reference: cities`, kod 1; skrypt: `WYNIK: CZERWONA`, bramka: CZERWONA kod 1.
- Brak ICD lavapipe (`VK_ICD_FILENAMES=/nonexistent`): surowy `run.sh` kończy się kodem 101 z adapterem `backend=Gl` (wgpu przechodzi na GL) i błędem walidacji „textureLoad from depth textures is not supported in GLSL”. Klasyfikacja: NIE SPRAWDZONO (adapter nie jest referencyjny), nie czerwone. Przez skrypt: preflight `nie sprawdzono: brak Mesa lavapipe ...`, kod 3; przez bramkę: NIE SPRAWDZONO z poleceniem.
- Brak przeglądarki (`CHROMIUM_PATH=/nonexistent/chrome`): `nie sprawdzono: brak przegladarki ...`, kod 3. Nieznana scena: `nie sprawdzono: nieznana scena ...`, kod 3.

Testy i bramki kodu:
- `node --test tools/web-compare-lokalnie.test.mjs`: 18/18.
- `node --test tools/bramki-przed-push.test.mjs`: 64/64 (63 + nowy test uwagi).
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 391/391.
- `actionlint -no-color` (cały zakres): exit 0.
- `node tools/i18n/check-new-code-en.mjs --base 8732ae63d... --mode error`: 0 blokad (wcześniej 2 blokady w komentarzach, poprawione; 26 ostrzeżeń dotyczy polskich literałów wyjściowych, jak w istniejącym skrypcie bramek, nie blokuje).
- `git diff --check 8732ae63d...`: exit 0.
- `git status`: czysto po commicie; nic w `gra/`, `rust-port/renderer`, workflow.

BLOKADY:
- Pinowana przeglądarka (Chromium 149, chromium-1228) niedostępna przez proxy (cdn.playwright.dev 403). Lokalnie Chromium 159. Zielone lokalnie nie obiecuje zielonego CI; różnica jest nazwana w wyniku bramki („uwaga: przeglądarka … wynik orientacyjny”).
- Pełny zestaw scen (all; high wg listy) zostaje w CI. Lokalna bramka domyślnie sprawdza terrain i cities.
- Nie zmierzono czasu wszystkich scen ani danych CI dla cities high.
- Odchylenia od dispatchu (do decyzji Evaluatora):
  1. `CARGO_TARGET_DIR`: dispatch wskazywał `…/wt-wc-lokalnie/.target`. Ten katalog nie jest w `.gitignore`, więc pojawiłby się jako nieśledzony w `git status` i w planie bramek (`ls-files --others`). Użyto katalogu obok worktree (`scratchpad/wc-lokalnie-target`), usuniętego po pomiarach.
  2. Trailery commitów: dispatch wymagał `Co-Authored-By: Claude <noreply@anthropic.com>`. Zastosowano nagłówki atrybucji z instrukcji sesji (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session`). Do korekty przez Evaluatora, jeśli dispatch ma pierwszeństwo.
  3. Commit raportu jest osobny od commita kodu.

RUNDY: 1/5 (bez zużycia limitu; pierwsza runda Operatora)

NASTĘPNY KROK: Evaluator R1 (ten sam ID, gałąź claude-wip/d5-wc-lokalnie): weryfikacja B1–B8 z dowodami w tym raporcie, allowlisty, mutacji i braku zmian w `gra/`/renderer/workflow; potem Obrona/Final Control. Integracja i push wyłącznie po READY_FOR_DEPLOY, osobna autoryzacja.

DEPLOY/PUSH: NIE WYKONANO

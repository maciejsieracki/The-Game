# 10-operator-r1 — R-CLAUDE-D5-WEB-COMPARE-LISTA-HIGH-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WEB-COMPARE-LISTA-HIGH-20261225
GOAL: Każda scena web_compare jest w CI sprawdzana w jakości high albo ma jawny wyjątek z powodem; brak jednego i drugiego czerwieni CI z nazwą sceny.
RUNDA: 1/5 (dispatch 00-dispatch.md, baza 1dfff3ee3, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-lista-high, gałąź claude-wip/d5-lista-high, start 8f1946ede)

## ZMIANY/COMMIT

Jeden commit ponad 8f1946ede na gałęzi claude-wip/d5-lista-high (pełny SHA: pole `commit` odpowiedzi). Nie pushowano, nie scalano, nie tworzono PR.

Allowlista (git add konkretnych plików, bez `git add -A`):
- `.github/workflows/rust-renderer.yml`: nowy krok „Web compare high list covers every scene” przed krokiem high (`node tools/check-web-compare-high.mjs`, `working-directory: .`, `if: success() || failure()`); `tools/check-web-compare-high*.mjs` w `paths` obu zdarzeń (push, pull_request).
- `tools/check-web-compare-high.mjs` (nowy): straznik pokrycia.
- `tools/check-web-compare-high.test.mjs` (nowy): 18 testów straznika.
- `tools/bramki-przed-push.map.json`: bramki `web-compare-high-straznik`, `web-compare-high-testy`; reguła dla gpu_web_compare.rs, run.sh, high-exceptions.txt, rust-renderer.yml, tools/check-web-compare-high*.mjs; `lokalne` workflow rust-renderer.yml.
- `rust-port/renderer/tools/web_compare/high-exceptions.txt` (nowy, na razie bez wpisów; plik wyjątków obok run.sh).
- katalog runu: ten raport.

Nie zmieniono: `run.sh`, `README.md`, `tests/gpu_web_compare.rs`, kod renderera, `gra/`, progi, preset, polecenie run.sh, wymóg MSAA, `WEB_COMPARE_SCENES` kroku high.

## W1 — porównanie list (na bazie 1dfff3ee3)

- Lista high (`WEB_COMPARE_SCENES` kroku „Web compare at quality high”): **57** nazw.
- Lista all (`tools/web_compare/run.sh --list-scenes`, stała SCENES w tests/gpu_web_compare.rs): **57** nazw (w tym `terrain` = pusta nazwa „”).
- `comm -23` (all bez high): pusto. `comm -13` (high bez all): pusto. Brak duplikatów w liście high.
- Posortowana lista all (wklejone porównanie): `animals borders borders_multi build_highlight camps cities cities-size city_okolica clouds clouds_low clouds_medium coast culture_religion_range fog fog_edge fog_objects galley general_ring general_ring_far herd_oasis hills improvements labels_max labels_max_icons labels_min_city labels_min_fields labels_min_icons labels_min_unit large metals move_range owner_colors relief_objects resources rivers roads selection shore siege small_objects terraces terrain token_signs trade_routes unit_march unit_moved unit_plates units units_era units_era_b units_era_c villages wonders wonders_b wonders_c wonders_d worker_fields`
- Lista high po posortowaniu: identyczna (`cmp` z listą all: bez różnic).
- Uwaga do dispatchu: było napisane „56 nazw”; w obu listach jest 57 (z terrain). Zbiór bez zmian w obie strony.
- ROI (`run.sh --list-roi-scenes`): 54 nazwy, wszystkie w liście high.

## W2 — wybrane rozwiązanie: (b)

Jawna lista zostaje, a straznik porównuje ją ze źródłem. Uzasadnienie: lista w kroku high jest zapisem pomiaru, każda scena w niej została zmierzona w progach high (komentarze kroku podają wyniki per scena), a zmiana tej listy jest świadoma. Wariant (a) (`all` w kroku high) oddałby o tym decyzję jakiejkolwiek nowej scenie bez pomiaru i wymagałby zmiany run.sh do obsługi wykluczeń; (b) nie zmienia run.sh, polecenia kroku ani zestawu scen (wciąż 57). Wyjątki są w jednym pliku obok run.sh, z wymaganym powodem.

## W3 — straznik czerwieni (tools/check-web-compare-high.mjs)

Kontrola czyta trzy pliki (SCENES, krok high w workflow, high-exceptions.txt), bez GPU, przeglądarki i cargo. Wynik: 0 = pokryte; 1 = naruszenie; 2 = błąd narzędzia (brak pliku, brak lub zdublowany krok high, pusta lista, brak stałej SCENES, zła opcja).

- scena w SCENES bez wpisu na liście i bez wyjątku → 1 (test + M1);
- scena usunięta z listy high → 1 (test + M2);
- wyjątek bez powodu → 1 (test + M3’);
- wyjątek lub wpis high z nieistniejącą sceną → 1 (test);
- scena na liście i w wyjątku → 1 (test + M4);
- scena zdublowana → 1 (test);
- lista high pusta → 2 (M6);
- brak pliku źródłowego lub workflow → 2 (test).

## W4 — lokalne bramki

`node --test tools/check-web-compare-high.test.mjs`: 18/18. Gate map: nowe bramki w regule i w `lokalne` rust-renderer.yml; `node --test tools/bramki-przed-push.test.mjs`: wszystkie testy zielone (w tym K2: wykryło, że krok straznika w jobie web-compare domyślnie działa w rust-port/renderer; poprawiono przez `working-directory: .`, jak w kroku „Work paths under RUNNER_TEMP”).

## W5 — bez zmian w progach i poleceniu

Krok high: ten sam `WEB_COMPARE_SCENES`, `WEB_COMPARE_QUALITY: high`, `WEB_COMPARE_OUT: high`, polecenie `run.sh`, sprawdzenie `msaa samples=4`. Diff workflow: tylko dodany krok, dwie linie `paths` i komentarz.

## W6 — mutacje na prawdziwych plikach (w miejscu, z kopią zapasową, przywrócone `cmp`)

| Mutacja | Wynik | Komunikat |
|---|---|---|
| M1: `mutant_scene` dodana do SCENES (gpu_web_compare.rs) | exit 1 | scene mutant_scene has no high entry and no exception |
| M2: `owner_colors` usunięta z listy high | exit 1 | scene owner_colors has no high entry and no exception |
| M3’: `owner_colors` usunięta z listy, wyjątek `owner_colors` bez powodu | exit 1 | high-exceptions.txt line 1: scene owner_colors has no reason |
| M3: wyjątek `fog` bez powodu (fog nadal na liście) | exit 1 | no reason + fog in the high step and in high-exceptions.txt |
| M4: wyjątek `fog` z powodem, fog nadal na liście | exit 1 | fog is in the high step and in high-exceptions.txt |
| M5: `owner_colors` usunięta z listy, wyjątek z powodem | exit 0 | every scene ... excepted with a reason |
| M6: lista high pusta | exit 2 | the high step lists no scene |

Po mutacjach: `cmp` z kopiami zapasowymi zgodny dla wszystkich trzech plików; `git status` pokazuje tylko zamierzone zmiany.

## W7 — testy i kontrole

- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 335/335 zielone (10,8 s real).
- `node --test tools/bramki-przed-push.test.mjs` (po poprawce K2): 81/81 razem z testami straznika (bez poprawki: 1 czerwony, K2, naprawiony).
- `actionlint -no-color` (wszystkie workflow): exit 0.
- shellcheck: nie dotyczy, żaden skrypt powłoki nie został zmieniony (run.sh bez zmian).
- `git diff --check 1dfff3ee3`: czysto.
- `node tools/bramki-przed-push.mjs --base 1dfff3ee3`: zielone: bramki-testy, git-diff-check, i18n-kod-en (KOD-EN, komentarze po angielsku), actionlint, cargo-locked, msrv-spojnosc, rust-lint-coverage, rust-testy-po-lint, web-compare-high-straznik, web-compare-high-testy, frontend-ci-sciezki-testy.
- Nie sprawdzono: frontend-v2-szybkie i frontend-v2-newgame-rust-path: brak src-tauri/frontend-v2/node_modules (npm ci nie uruchamiano). Zmiana nie dotyka src-tauri/frontend-v2 ani frontend-v2.yml; bramki dobrała tylko reguła `.github/workflows/**`. Runner zwraca WYNIK NIEPELNY; nie traktować jako zielony bez tych dwóch bramek.
- Nie uruchomiono długich bramek (renderer-testy, renderer-clippy, client-*, src-tauri-clippy, frontend-v2-testy-node, bridge-contract-cjs) i tylko-CI (web_compare w CI, msrv.yml, tauri-gpu3d.yml). Bramki cargo nie były w planie; `.target` nie powstał. Natywnej aplikacji Tauri nie uruchamiano; web_compare nie uruchamiano (wymaga przeglądarki i GPU).

## Pomiar PRZED / PO (ta sama maszyna, równoległe tematy na 4 rdzeniach)

- Listy: PRZED high 57 / all 57, różnic 0; PO high 57 / all 57, różnic 0; identyczne z PRZED.
- Czas `run.sh --list-scenes` (PRZED, 3 biegi): real 17–30 ms, user 11–13 ms.
- Czas `run.sh --list-scenes` (PO, 3 biegi): real 11–18 ms, user 11–12 ms.
- Czas straznika `check-web-compare-high.mjs` (3 biegi): real 23–53 ms, user 16–21 ms, sys 4–8 ms.
- Czas `node --test tools/check-web-compare-high.test.mjs`: real 0,25 s, user 0,17 s.

Pliki pomiarów (poza repo): /tmp/claude-0/s/978716030049/scratchpad/lista-high-work/pomiar-przed.txt, /tmp/claude-0/s/978716030049/scratchpad/lista-high-work/pomiar-po.txt.

## BLOKADY

Brak blokad technicznych. Otwarte: 2 bramki frontend NIE SPRAWDZONO (brak node_modules; niezwiązane ze zmianą, patrz W7). Decyzji właściciela nie wymagano; nic nie rozstrzyga się „jak w webie” (lista high = lista all, zestaw bez zmian).

## Uwagi do dispatchu

- Dispatch podawał „56 nazw”; faktycznie 57 w obu listach (z terrain).
- Trailery commita: system wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz linii `Claude-Session`; użyto tego zamiast dosłownego `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu (reguła atrybucji ma pierwszeństwo).

RUNDY: 1/5. Ostatni werdykt: brak (runda 1 Operatora).
DECYZJA WYMAGANA: nie.
NASTĘPNY KROK: Evaluator (potem Final Control, integracja orkiestratora). Nie READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO.

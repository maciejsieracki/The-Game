# EVALUATOR r3: R-CLAUDE-R3D-D1-CIENIE-HIGH-ROI-20261223

```text
STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-CIENIE-HIGH-ROI-20261223
GOAL: cienie miast i jednostek w high porównane z webem na poziomie ROI, ciemne pasy na cudach z dowiedzioną przyczyną i usunięte, wąski margines borders z dowiedzioną przyczyną
ZMIANY/COMMIT: oceniany eec72d508e0dbbe55f635ce21e7c5abece154eb2; Evaluator nic nie zmieniał ani nie commitował
TESTY: wszystkie bramki rc=0 na świeżym worktree, szczegóły niżej
BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
```

Ustaleń do naprawy nie ma. Poprawka rundy 3 zgadza się z pomiarem: `units_era*` w high mają MAE 0,6247-0,6298, SSIM 0,98712-0,98734, najgorsze ROI 0,9690 (`units_era` unit@12,5).

## Zakres

- Runda 3 (4ad9dce4..eec72d50): jeden plik, jedna linia komentarza, `.github/workflows/rust-renderer.yml:224`.
- Od bazy rundy 2 (32fc0a70): yml, dispatch, `gpu_shadow_flags.rs`, `gpu_web_compare.rs`, README. Cały temat wobec wip c39a9cad: 18 plików, wszystkie z allowlisty.
- `gra/`, `src-tauri` i `engine` bez zmian. Progi i lista SCENES bez zmian, parametry mapy cieni (bias, zakres, filtr) nie są w diffie.

## Kryteria, pomiary własne

| kryterium | pomiar | wynik |
|---|---|---|
| 1. ROI cieni z geometrii | `shadow_rois` rzutuje trójkąty modelu wzdłuż kierunku słońca i nie czyta obrazu. High: 9 ROI miast PASS (SSIM 0,9512-0,9985), 16 ROI jednostek PASS (0,9794-1,0000) | spełnione |
| 2. Negatywy miast | `off`: 9 z 9 FAIL. `shift` 0,1 w czterech kierunkach: 9 z 9 FAIL w każdym | spełnione |
| 2. Negatywy jednostek | Pin `units.ts` nie ma `castShadow` ani `receiveShadow`, więc cienia do usunięcia nie ma: `off` daje 1 z 16 FAIL (cień dekoru). Odwrotny negatyw `units`: 16 z 16 FAIL | spełnione w wersji wykonalnej, opisane w README |
| 3. Pasy na cudach | wonder@10,10, klatka wip i obecna wobec tego samego `web.png`: roquepertuse 3,14 / 0,9491 → 0,68 / 0,9847; aschaffenburg 1,52 / 0,9808 → 0,51 / 0,9869. Na powiększeniach pasy są tylko w klatce wip. Flagi zgodne z pinem `wonderModels.ts:38-39,49,59,278` | spełnione |
| 3. Inne modele | Obozy oblężnicze i wydma poprawione zgodnie z `siegeCampModels.ts` i `mapRenderStyle.ts:1935`; asercja flag przechodzi w 38 scenach | spełnione |
| 4. Margines borders | border0@11,8>11,9 w medium: SSIM 0,90275; 10 z 323 pikseli różni się o więcej niż 1, z tego 9 to zamiana dwóch odcieni trawy na krawędzi, 1 inny. Klatka portu identyczna z wip | spełnione; eksperymentu 1.0 zamiast 1.008 nie powtarzałem (raport 17: SSIM 0,9918) |
| 5. Testy po cofnięciu zmiany | Bez tagów cudów, bez tagów obozów, wydma z `receiveShadow`: trzy razy rc=101 w `gpu_shadow_flags` | spełnione |
| R2-1. Klatka główna i kolejność | W 25 przebiegach negatywów `web.png` identyczny bajtowo z pozytywem, 0 błędów renderu weba. W trybach `off`, `shift` i `units` czerwone tylko ROI `shadow:*` | spełnione |
| R2-2. Flagi nowych partii | `rangeOverlay.ts`, `cityOkolicaOverlay.ts` i `workerFieldOverlay.ts` w pinie bez flag cienia; test nakładek zielony | spełnione |
| R2-3. README i yml | 117 wierszy tabel README porównanych skryptem z własnymi metrykami, 0 rozbieżności. Liczby `wonders*`, `units_era*`, `labels_*` i cieni w yml zgodne | spełnione |
| R2-4. Regresja | medium i high rc=0, po 38 scen, `webOnly` 0 w każdej. Medium: 38 z 38 `rust.png` identycznych bajtowo z wip | spełnione |

## Akapit README „Not every single object is caught"

Raporty 15 i 16 zostawiły tę uwagę otwartą, bo liczby pochodziły sprzed poprawki flag. Zmierzyłem je tymczasową łatą testu, już cofniętą: 50 obiektów usuwanych pojedynczo w obu jakościach, 100 przebiegów. Akapit jest aktualny:

- high, sześć obiektów przechodzi z tymi samymi SSIM: ruda 0,9386, glina 0,9195, miedź 0,9006, owca 0,9881, owca na wzgórzu 0,9656, farma 0,9400;
- medium: ruda 0,7513 i miedź 0,8611 są wykrywane, pozostałe cztery nie;
- 36 z 36 jednostek i cudów wykrywanych w obu jakościach; najsłabszy wynik ma `units_era_b` unit@12,5: 0,8885 w high i 0,8819 w medium.

Przechodzi też `hidden_metal@15,7`, czyli złoże, którego żadna ze stron nie rysuje.

## TESTY

| bramka | wynik |
|---|---|
| run.sh all, medium i high | rc=0 i rc=0, 0 linii SKIPPED |
| check-reference.sh | rc=0 |
| cargo test bez cech | rc=0, 834 passed, 0 failed, 2 ignored |
| cargo test, cecha gpu, 1 wątek | rc=0, 961 passed, 0 failed, 3 ignored, 0 SKIPPED |
| clippy -D warnings, bez cech i z gpu; fmt --check | rc=0 |
| src-tauri: cargo test --features gpu3d --lib | rc=0, 178 passed, 0 failed, 2 ignored |
| actionlint 1.7.12 | rc=0, bez shellcheck, więc bloki `run:` niesprawdzone; diff ich nie zmienia |
| git diff --check wobec wip | rc=0 |
| DROP_OBJECT high: cities, units, wonders, wonders_b, units_era_b, borders | każda rc=1 z ROI |
| NO_RIVERS high | rc=1, 10 ROI FAIL |

## Czego nie powtarzałem

`shift` 0,2, DROP_OBJECT dla pozostałych scen, DROP_COAST, DROP_LABEL, porównania z wip klatek high innych niż cztery sceny cudów, audytu trójkątów według flag i renderu weba bez ROI cienia. Kod i testy od tych pomiarów w raportach 15 i 17 się nie zmieniły.

`.target`, klatki, kopia weba i własny worktree usunięte. Logi: `/tmp/claude-0/s/218333677448/scratchpad/tmp-cienie/ev3`.

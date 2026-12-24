# EVALUATOR r2: R-CLAUDE-R3D-D1-CIENIE-HIGH-ROI-20261223

```text
STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-CIENIE-HIGH-ROI-20261223
GOAL: cienie miast i jednostek w high porównane z webem na poziomie ROI, ciemne pasy na cudach z dowiedzioną przyczyną i usunięte, wąski margines borders z dowiedzioną przyczyną; runda 2: to samo po scaleniu z wip
ZMIANY/COMMIT: oceniany 93dc142897e3aa32e5b39effda61cd9d52e46700; Evaluator nic nie zmieniał ani nie commitował
TESTY: wszystkie bramki rc=0, szczegóły niżej
BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Obrona (3 liczby w README), potem Final Control
DEPLOY/PUSH: NIE WYKONANO
```

Kod i testy spełniają kryteria. Do poprawy są trzy nieaktualne liczby w README, czyli wada w zakresie R2-3.

## Ustalenia do naprawy

Plik `rust-port/renderer/tools/web_compare/README.md`. Wszystkie trzy to wartości high sprzed poprawki flag cienia, identyczne z wip c39a9cad.

1. Linia 180, tabela negatywów, `wonders` wonder@10,8, kolumna „high without the drop (SSIM)": jest 0.9927, pomiar daje 0.9951 (na wip 0,99265, po poprawce 0,99509).
2. Linia 181, ta sama kolumna, `wonders_b` wonder@10,8: jest 0.9820, pomiar daje 0.9817. Operator sam podaje 0,98173 w raporcie.
3. Linia 636, tabela `units_era*`, wiersz `units_era_b` high, MASKED MAE: jest 0.63, pomiar daje 0.62 (0,6247). Główna tabela w tym samym README ma już 0.62.

Raport 14 mówi, że tabela negatywów high została porównana z pomiarem i że innych rozbieżności nie było. To zdanie jest nieprawdziwe dla pozycji 1 i 2, a dla pozycji 3 README przeczy sam sobie.

## Zakres

- Runda 2 (32fc0a70..93dc1428): `gpu_shadow_flags.rs`, `gpu_web_compare.rs`, README i dopisek dispatchu. Cały temat wobec wip c39a9cad: 18 plików, wszystkie z allowlisty.
- `gra/`, `src-tauri` i `engine` bez zmian. Progi `THRESHOLDS` i lista SCENES bez zmian.

## Kryteria rundy 2

| kryterium | własny pomiar | wynik |
|---|---|---|
| R2-1, klatka główna i kolejność | Web wyrenderowany bez ROI warstwy cienia: `web.png` identyczny bajtowo z przebiegiem z warstwą dla cities, units i units_era_b. W 10 trybach negatywu `web.png` bez zmian. Punkty sortowania `drawOrder` równe we wszystkich; w trybie `units` zmieniają się tylko etykiety partii | spełnione |
| R2-1, źródło FAIL | Każdy FAIL w trybach `off`, `shift` i `units` pochodzi wyłącznie z ROI `shadow:*`; cała klatka i pozostałe ROI przechodzą, `webOnlyAllowed` nieustawione | spełnione |
| R2-2, flagi nowych partii | W pinie `rangeOverlay.ts`, `cityOkolicaOverlay.ts` i `workerFieldOverlay.ts` nie ma `castShadow` ani `receiveShadow`. Liczby trójkątów na parę flag w grafie weba dla culture_religion_range, city_okolica, worker_fields i shore są takie jak w terrain; dochodzą tylko siatki `MeshBasicMaterial`, przezroczyste i bez flag | spełnione |
| R2-3, opisy | Lista high w yml równa `run.sh --list-scenes` (38). Wartości high w tabelach README zgodne poza trzema wyżej; medium negatywów nie mierzyłem | częściowo, ustalenia 1-3 |
| R2-4, regresja | medium i high rc=0, po 38 scen. Medium: 38 z 38 `rust.png` i `scene.json` identycznych bajtowo z wip. High: 30 klatek zmienionych, 8 identycznych, wszystkie 30 par PRZED i PO zgodnych z tabelą Operatora | spełnione |

Pogorszenia ROI wobec wip są dokładnie trzy i Operator je wymienił: `rivers` river@16,5, `wonders_b` wonder@10,8 i wonder@15,7. Do tego `large` MAE +0,0001. Wszystkie są daleko od progów.

## Kryteria rundy 1

| kryterium | własny pomiar | wynik |
|---|---|---|
| 1. ROI z geometrii | Kod `shadow_rois` rzutuje trójkąty modelu wzdłuż kierunku słońca i nie czyta obrazu. ROI miast 9 z 9 PASS (SSIM 0,9512-0,9985), jednostek 16 z 16 PASS (0,9794-1,0000) | spełnione |
| 2. Negatywy miast | `off`: 9 z 9 FAIL, SSIM 0,0340-0,2108. `shift` 0,1 i 0,2 w czterech kierunkach: 9 z 9 FAIL w każdym; najsłabszy ma SSIM 0,9242 przy MAE 12,59. Tabela README zgodna | spełnione |
| 2. Negatywy jednostek | `units`: 16 z 16 FAIL, SSIM 0,0401-0,2579. `off`: 1 z 16, bo web nie rysuje cienia jednostek (`units.ts` bez flag) | niemierzalne w brzmieniu dispatchu, jak w rundzie 1 |
| 3. Pasy na cudach | roquepertuse 3,14 / 0,9491 → 0,68 / 0,9847; aschaffenburg 1,52 / 0,9808 → 0,51 / 0,9869. Na powiększeniach pasy widać na obu cudach w klatce wip; w webie i po poprawce ich nie ma. Flagi zgodne z `wonderModels.ts:38-39,49,59,278` | spełnione |
| 4. Margines borders | border0@11,8>11,9 w medium nadal 0,9028, klatka portu identyczna z wip, próg i ROI bez zmian. Dowodu przyczyny z rundy 1 nie powtarzałem, bo klatka się nie zmieniła | spełnione (dowód z rundy 1) |
| 5. Testy po cofnięciu zmiany | Tabela mutacji niżej | spełnione |

| mutacja | wynik |
|---|---|
| bez wiersza `dune#` | FAILED: 2 testy flag oraz scena terrain („no web shadow flags for dune#1") |
| bez wiersza `siege:` | FAILED: 2 testy flag |
| bez `tag_node_shadow` w `wonders.rs` | FAILED: test flag cudów |
| bez wyjątku `camp:` w nowej asercji | FAILED: scena camps, czyli asercja działa |

## TESTY

| bramka | wynik |
|---|---|
| run.sh all, medium i high | rc=0 i rc=0, po 38 scen, `webOnly` 0 i `wrong` 0 w każdej, 0 linii SKIPPED |
| check-reference.sh | rc=0 |
| cargo test bez cech | rc=0, 834 passed, 0 failed, 2 ignored |
| cargo test, cecha gpu, 1 wątek | rc=0, 961 passed, 0 failed, 3 ignored, 0 linii SKIPPED |
| clippy -D warnings, bez cech i z gpu; fmt --check | rc=0 |
| src-tauri: cargo test --features gpu3d --lib | rc=0, 178 passed, 0 failed, 2 ignored |
| actionlint, git diff --check | rc=0 |
| DROP_OBJECT high, 27 scen | FAIL z ROI w 26; `rivers` nie ma ROI obiektu do usunięcia i przechodzi, jego negatywem jest NO_RIVERS |
| NO_RIVERS high | FAIL w 10 z 14 ROI |
| DROP_COAST high, `waterPool` i `waterTongue` na coast i shore | FAIL w 3 z 4; `waterTongue` na coast przechodzi, tak jak opisuje README |

## Uwagi

- Nie powtarzałem: negatywów w medium, DROP_OBJECT dla scen `labels_*`, `clouds_low` i `clouds_medium`, trzech pozostałych warstw DROP_COAST, audytu trójkątów po stronie portu dla 38 scen ani mutacji „nakładki jako oświetlone".
- Wartości SSIM z akapitu README „Not every single object is caught" (usuwanie pojedynczych obiektów w high) pochodzą sprzed poprawki flag i nie były mierzone ponownie ani przeze mnie, ani w raporcie Operatora.
- `.target`, klatki, własne worktree i katalog roboczy usunięte.

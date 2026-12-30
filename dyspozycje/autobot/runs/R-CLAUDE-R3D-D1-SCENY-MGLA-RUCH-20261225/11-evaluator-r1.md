# 11 — Evaluator, runda 1

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENY-MGLA-RUCH-20261225
GOAL: obiekty przy mgle oraz jednostki po ruchu stosu, zaokrętowaniu i wejściu do miasta wyglądają w porcie jak w webie i pilnują tego stałe sceny.

Obraz portu jest zgodny z webem, a obie naprawy renderera są poprawne. FAIL dotyczy pokrycia cieni przy mgle: kryteria 2 i 3 nie są tam spełnione, a jedno zdanie raportu Operatora jest nieprawdziwe w high.

## ZMIANY/COMMIT

Oceniany commit: `b61b83fca74bd3164c4dcfc75d6d9977e7f2323f`. Przeczytałem cały diff względem dispatchu `b0428540b`: 28 plików, wszystkie z allowlisty, bez `gra/`, engine, view-model i client. Kodu nie zmieniałem. Mutacje robiłem we własnym worktree, już usuniętym.

## USTALENIA

1. **Dwa ROI cienia ukrytych miast nie mogą sczerwienieć.** Miejsce: `tests/gpu_web_compare/session_move.rs:846-854`, dane sceny `:153`.
   - W high tryb `fogless` rysuje miasta 9,5 i 6,10, a `shadow:city@9,5:hidden` i `shadow:city@6,10:hidden` dalej mają SSIM 1,0000 i 0 px cienia. Czerwienieje 18 z 20 ROI `:hidden`.
   - Powód: pod tymi miastami nie ma narysowanego gruntu, więc nie ma na co rzucić cienia.
   - Heks 9,5 jest odkryty, ale poznany tylko z trasy marszu. Web zmienia grunt wyłącznie tam, gdzie zmienił się zbiór `visible` (`scene.ts:3561-3572`), więc zostaje on czarny. Port to wiernie odtwarza.
   - Zdanie „każdy ROI `:hidden`" w raporcie i w README `:2254` jest więc w high nieprawdziwe. To przypadek z reguły dispatchu: zielone ROI bez czerwonego negatywu.
2. **Cień cudu nie ma ROI ani testu danych** (kryterium 3; wiersz „cień miasta i cudu" tabeli (a)). Mutacja: `wonder:` nie rzuca cienia, `fog_sight` high. Klatka się zmienia, a wynik to rc 0 i 0 czerwonych ROI; najsłabszy ROI cudu 0,9813.
3. **Tabela (a) pomija cień lasu i dżungli.** W webie rzucają cień (`scene.ts:1884`, `:1896`, `castShadow = true`), także na heksie odkrytym, bo tam macierz zostaje (`scene.ts:3315-3329`). Mutacja: `las:` i `djungla:` bez cienia, `fog_sight` high. Klatka się zmienia, rc 0, 0 czerwonych ROI.

Ta sama mutacja dla `city:` czerwieni oba widoczne ROI cienia (0,3944 i 0,4268), więc metoda pomiaru działa.

Uwaga bez wymogu naprawy: jednostka 7,8 i dżungla 8,4 też stoją na odkrytych heksach bez gruntu. Ich ROI działają, ale obraz „odkryty" wygląda tam jak „nieznany". Raport i README powinny o tym powiedzieć.

## KRYTERIA KOŃCA

| kryterium | ocena |
|---|---|
| 1. Do 4 scen, medium i high, rc 0, stan z reguł gry | spełnione; progi bez zmian, `scene.json` niesie stan sprzed rozkazu, strona webowa liczy swoje i porównuje |
| 2. ROI i negatywy czerwone w obu jakościach | spełnione poza cieniami (ustalenie 1) |
| 3. Każdy wiersz tabeli (a) ma ROI albo test danych | niespełnione (ustalenia 2 i 3) |
| 4. Różnice naprawione, pomiar przed i po | spełnione |
| 5. 66 dotychczasowych scen bajtowo jak w bazie | spełnione: 132 z 132 klatek, baza df08a153c zbudowana osobno |

Kolejność grup sprawdziłem w webie: `renderOrder` na grupie mają tylko żeton na heksie miasta (`units.ts:6001`) i znacznik oblężenia z obozem (`siegeMarker.ts:107`, `:208`). Tabliczka i medalion leżą w podgrupach z kolejnością 0, więc `group_order: 0` w `plates.rs` jest poprawne.

## POMIARY SCEN

MAE / BAD% / SSIM oraz najgorszy ROI; zgodne z raportem Operatora:

| scena | medium | high |
|---|---|---|
| fog_sight | 0,12 / 0,07 / 0,9944; unit@11,6 0,9619 | 0,16 / 0,02 / 0,9961; unit@12,7 0,9703 |
| stack_moved | 0,28 / 0,25 / 0,9852; plate@12,7 0,9185 | 0,30 / 0,11 / 0,9882; stack@12,7 0,9449 |
| unit_embarked | 0,35 / 0,18 / 0,9926; stack@13,7 0,9542 | 0,28 / 0,07 / 0,9937; stack@13,7 0,9459 |
| city_entered | 0,57 / 0,28 / 0,9863; stack@11,7 0,9325 | 0,46 / 0,15 / 0,9871; stack@11,7 0,9295 |

Obejrzałem klatki obu stron w high dla czterech scen: zgodne, różni się tylko krój cyfr.

## NEGATYWY

Uruchomiłem 7 trybów `WEB_COMPARE_MOVE` i 21 pominięć obiektu, każde w medium i high: 56 z 56 rc 1. Pominięcia nie objęły wszystkich obiektów scen.

| negatyw | medium / high |
|---|---|
| undimmed: las 6,5; dżungla 8,4 | 0,7854 / 0,7930; 0,7329 / 0,7277 |
| fogless, czerwone ROI `:hidden` | 18 z 18 / 18 z 20 (ustalenie 1) |
| no-boat | 0,4210 / 0,4381 |
| bez ×N | 0,37-0,45 |
| behind: miasto 11,7 | 0,3091 / 0,3176 |
| mover | 0,5848 / 0,6015 |
| forest-kept | 0,7824 / 0,7587 |
| flat-order | 25 złych par / 25 |
| bez miasta za jednostką | 0,8848 / 0,8889 |
| bez obwódki | kontrola kolejności, `webOnly` 2 / 2 |

Mutacje kodu: cofnięcie naprawy głębi czerwieni `gpu_materials.rs`; `group_order = 0` dla etykiet czerwieni `label_zoom_web.rs`.

## TESTY

| bramka | wynik |
|---|---|
| `run.sh all` medium / high (70 scen) | rc 0 / rc 0 |
| renderer cargo test bez cech / z gpu | 856 / 1001 zaliczonych, 0 błędów |
| fmt, clippy 1.100.1 (oba), engine_inputs fmt i clippy | rc 0 |
| cargo +1.88 check renderer (gpu) | rc 0 |
| src-tauri gpu3d: clippy; test --lib | rc 0; 310 zaliczonych, 0 błędów, 10 ignorowanych |
| rust-port/client cargo test | rc 0, 293 zaliczone |
| actionlint (rust-renderer.yml), check-web-compare-high.mjs, git diff --check | rc 0 |
| `bramki-przed-push.mjs` szybkie | 1 czerwona: `web-compare-high-testy` |

Czerwona bramka jest zastana: `tools/check-web-compare-high.test.mjs:183` wymaga listy zakończonej na `owner_colors`, a w bazie df08a153c kończy się ona na `map_forest`. Plik jest poza allowlistą.

Nie sprawdzono: frontend-v2 (brak node_modules, diff go nie dotyka), cargo +1.88 check dla src-tauri, client z `--all-features`, `--pelne` jako całość, pięć mutacji danych opisanych przez Operatora oraz pomiar MAE i SSIM „przed" na kodzie bez napraw.

BLOKADY: brak dla tematu. Do decyzji orkiestratora poza tematem: zastana czerwona bramka oraz plakietka świeżo odsłoniętego obcego miasta (uwaga 3 Operatora, nie mierzyłem).
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenia 1-3), potem Evaluator rundy 2
DEPLOY/PUSH: NIE WYKONANO

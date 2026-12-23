# 10 OPERATOR, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-REFERENCJA-HIGH-LLVMPIPE-20261223
GOAL: Referencja web_compare w high jest renderowana na llvmpipe zamiast SwiftShadera, a scena animals wraca na listę high, bez zmiany progów i kodu renderera.

## Wynik

Referencja high powstaje na Mesa llvmpipe z MSAA 4x. Wszystkie 17 scen przechodzi w high, w tym `animals` (ROI animal@10,8: SSIM 0,8597 -> 0,9522), i `animals` jest na liście high w CI. Metryki całej klatki poprawiły się w każdej scenie high. 46 ROI ma co najmniej jedną metrykę minimalnie gorszą (lista niżej), wszystkie mieszczą się w progach. Medium jest bez zmian co do bajtu.

Uwagi, przez które status ma dopisek NOTES:
1. Workflow nie był uruchomiony na GitHub. CI instaluje Chromium 149 (playwright-core pina), a lokalnie sprawdziłem Chromium 153, bo pobranie wersji 149 blokuje polityka sieci.
2. Bramka nie wykrywa w high braku 6 pojedynczych obiektów. Na SwiftShaderze nie wykrywała tych samych 6.
3. Zgodność na llvmpipe nie jest dowodem zgodności na fizycznym GPU. Rust rysuje na lavapipe, czyli na tym samym rasteryzerze Mesa.

## ZMIANY/COMMIT

Commit `84f871f7f7596e5b1f33bf4ffda4b2ae16c3e4b6` (baza af03efe8 = dd75ebd3 + dispatch). 9 plików, wszystkie z allowlisty. `src/**`, `tests/gpu_web_compare.rs`, progi (`maeMax 8, badPctMax 12, ssimMin 0.9`), src-tauri, engine i gra/ bez zmian.

- `reference.mjs` (nowy): jedna definicja referencji. High = `gl-egl`, llvmpipe, 4 próbki; pozostałe = SwiftShader, 0 próbek.
- `entry.ts`: po narysowaniu klatki odczytuje z tego samego kontekstu WebGL nazwę renderera i `SAMPLES`.
- `render-web.mjs`: wybiera sterownik według jakości, zapisuje `web-gl.json`, kończy się błędem przy innym rasteryzerze. W high usuwa `--enable-unsafe-swiftshader`, także z domyślnych argumentów Playwrighta.
- `compare.mjs`, `run.sh`: sprawdzają odczyt i zapisują go w `metrics.json` pod `reference`; niezgodność = FAIL sceny. `WEB_COMPARE_ANGLE` zostaje do diagnozy: metryki są drukowane, ale scena high na SwiftShaderze ma FAIL.
- `check-reference.sh`, `reference.test.mjs` (nowe): test reguły i test z ukrytym sterownikiem.
- `rust-renderer.yml`: pakiet `libegl1`, `animals` na liście high (17 scen), krok z testem brakującego sterownika, `web-gl.json` w artefaktach, nowe komentarze.
- `README.md`: opis referencji i wszystkie tabele wyników z własnego pomiaru.

## Kryterium 1: PRZED/PO w high

Format: MAE / BAD% / SSIM. PRZED = SwiftShader, PO = llvmpipe, klatki Rust identyczne. Kolumna FULL różni się od MASKED o mniej niż 0,002 MAE i 0,0001 SSIM, więc podaję MASKED (obie są w README).

| scena | PRZED klatka | PO klatka | PO najgorsze ROI (wg SSIM) | wynik |
|---|---|---|---|---|
| terrain | 0,93 / 0,13 / 0,9818 | 0,78 / 0,11 / 0,9862 | - | PASS -> PASS |
| rivers | 0,78 / 0,03 / 0,9824 | 0,63 / 0,01 / 0,9879 | - | PASS -> PASS |
| fog | 0,73 / 0,12 / 0,9875 | 0,64 / 0,11 / 0,9898 | - | PASS -> PASS |
| cities | 0,78 / 0,05 / 0,9808 | 0,65 / 0,03 / 0,9880 | city@10,8 1,41 / 0,02 / 0,9821 | PASS -> PASS |
| units | 0,77 / 0,05 / 0,9804 | 0,63 / 0,02 / 0,9871 | unit@12,5 1,60 / 0,00 / 0,9692 | PASS -> PASS |
| large | 2,57 / 0,70 / 0,9591 | 2,24 / 0,62 / 0,9634 | - | PASS -> PASS |
| improvements | 0,71 / 0,03 / 0,9811 | 0,58 / 0,02 / 0,9878 | improvement@10,8 1,68 / 0,00 / 0,9513 | PASS -> PASS |
| resources | 0,71 / 0,04 / 0,9809 | 0,57 / 0,02 / 0,9881 | resource@12,5 0,39 / 0,00 / 0,9677 | PASS -> PASS |
| villages | 0,75 / 0,04 / 0,9804 | 0,60 / 0,02 / 0,9877 | village@13,10 1,48 / 0,00 / 0,9714 | PASS -> PASS |
| coast | 0,76 / 0,03 / 0,9829 | 0,65 / 0,02 / 0,9884 | coast@15,8 1,18 / 0,00 / 0,9803 | PASS -> PASS |
| clouds | 0,93 / 0,13 / 0,9818 | 0,78 / 0,11 / 0,9862 | cloud@174#0 0,81 / 0,00 / 0,9800 | PASS -> PASS |
| selection | 0,76 / 0,04 / 0,9818 | 0,62 / 0,03 / 0,9881 | route 1,07 / 0,02 / 0,9821 | PASS -> PASS |
| borders | 0,75 / 0,04 / 0,9808 | 0,59 / 0,03 / 0,9880 | border1@13,5>13,6 2,28 / 0,35 / 0,9309 | PASS -> PASS |
| metals | 0,72 / 0,03 / 0,9810 | 0,58 / 0,02 / 0,9878 | metal@12,5 0,71 / 0,00 / 0,9796 | PASS -> PASS |
| animals | 0,71 / 0,04 / 0,9810 | 0,57 / 0,02 / 0,9882 | animal@10,8 0,66 / 0,00 / 0,9522 | FAIL -> PASS |
| camps | 0,75 / 0,03 / 0,9808 | 0,59 / 0,02 / 0,9880 | camp@10,8 1,99 / 0,03 / 0,9729 | PASS -> PASS |
| hills | 0,80 / 0,04 / 0,9823 | 0,69 / 0,02 / 0,9880 | hill@17,8 1,84 / 0,20 / 0,9664 | PASS -> PASS |

Pełne wartości każdego ROI PRZED i PO: `python3 tab.py przed/high-ss przed/high-lp` w `/tmp/claude-0/s/218333677448/scratchpad/tmp-referencja` (klatki `przed/high-lp` i `po/high` są identyczne, 34 z 34 plików PNG).

## Kryterium 2: pogorszone ROI

Kolumna „odwrócona” to eksperyment przyczynowy: strona web narysowana na llvmpipe do góry nogami i odwrócona z powrotem, Rust bez zmian. Eksperymentu nie ma w commicie.

| ROI | PRZED | PO | odwrócona |
|---|---|---|---|
| cities city@13,10 | 1,12 / 0,00 / 0,9893 | 1,20 / 0,02 / 0,9925 | 0,92 / 0,02 / 0,9956 |
| improvements improvement@10,8 | 1,65 / 0,28 / 0,9456 | 1,68 / 0,00 / 0,9513 | 0,21 / 0,00 / 0,9992 |
| resources resource@10,8 | 0,83 / 0,13 / 0,9769 | 0,89 / 0,00 / 0,9760 | 0,01 / 0,00 / 1,0000 |
| resources resource@13,10 | 0,57 / 0,00 / 0,9862 | 0,59 / 0,00 / 0,9852 | 0,01 / 0,00 / 0,9999 |
| selection highlight | 1,02 / 0,01 / 0,9820 | 0,84 / 0,02 / 0,9853 | 0,07 / 0,00 / 0,9987 |
| borders border0@11,8>12,7 | 0,96 / 0,00 / 0,9903 | 1,19 / 0,00 / 0,9863 | 0,02 / 0,00 / 1,0000 |
| borders border0@9,8>9,7 | 0,48 / 0,00 / 0,9959 | 0,62 / 0,00 / 0,9927 | 0,04 / 0,00 / 1,0000 |
| borders border0@9,8>8,8 | 0,51 / 0,00 / 0,9937 | 0,45 / 0,00 / 0,9930 | 0,14 / 0,00 / 0,9999 |
| borders border0@9,9>9,10 | 0,94 / 0,00 / 0,9906 | 1,14 / 0,00 / 0,9962 | 0,80 / 0,00 / 0,9891 |
| borders border1@13,5>14,4 | 0,97 / 0,00 / 0,9792 | 0,91 / 0,00 / 0,9784 | 0,22 / 0,00 / 0,9941 |
| borders border1@13,5>13,6 | 2,57 / 0,35 / 0,9409 | 2,28 / 0,35 / 0,9309 | 0,05 / 0,00 / 0,9998 |
| borders border1@13,4>14,3 | 0,91 / 0,00 / 0,9803 | 0,79 / 0,00 / 0,9800 | 0,04 / 0,00 / 1,0000 |
| borders border1@13,4>13,3 | 0,91 / 0,00 / 0,9844 | 0,79 / 0,00 / 0,9825 | 0,06 / 0,00 / 0,9998 |
| borders border1@11,5>10,6 | 1,26 / 0,00 / 0,9847 | 1,20 / 0,00 / 0,9837 | 0,04 / 0,00 / 0,9999 |
| animals animal@13,10 | 0,96 / 0,25 / 0,9682 | 1,15 / 0,25 / 0,9652 | 0,00 / 0,00 / 1,0000 |
| camps camp@12,5 | 2,21 / 0,05 / 0,9682 | 1,90 / 0,10 / 0,9730 | 0,77 / 0,00 / 0,9950 |
| hills hill@17,8 | 2,30 / 0,00 / 0,9717 | 1,84 / 0,20 / 0,9664 | 0,28 / 0,00 / 0,9980 |

Dodatkowo 29 ROI sceny `clouds` ma gorsze samo SSIM, najwyżej o 0,0022 (cloud@49#0: 0,9876 -> 0,9854); MAE wszystkich spadło.

Przyczyna: bufor ramki WebGL jest zapisany od dołu, więc wzór próbek MSAA na obrazie jest odbity w pionie względem Rust. Po wyrównaniu orientacji MAE klatki spada do 0,05-0,13 w 10 sprawdzonych scenach.

Nie wyjaśnia to do końca trzech ROI z tabeli: city@13,10, border0@9,9>9,10 i camp@12,5 zachowują MAE 0,77-0,92. Również border0@10,9>10,10 (nie pogorszone) ma po odwróceniu SSIM 0,9767. Przyczyny tej reszty nie zmierzyłem.

## Kryterium 3: dowód rasteryzera i brak sterownika

- Odczyt w 17 scenach high: `ANGLE (Mesa, llvmpipe (LLVM 20.1.2 256 bits), OpenGL ES 3.2)`, samples = 4. W 17 scenach medium: SwiftShader, samples = 0. Wartości są w `web-gl.json` i `metrics.json`.
- Ukryty sterownik EGL: `Error creating WebGL context`, kod 1. `check-reference.sh`: rc 0 (najpierw przebieg kontrolny ze sterownikiem, potem wymagany błąd).
- High wymuszony na SwiftShaderze (`WEB_COMPARE_ANGLE=swiftshader`, terrain): klatka PASS, `reference=FAIL`, `run.sh` rc 1.
- Ryzyko było realne: w czystym systemie bez EGL Chromium z domyślną flagą Playwrighta sam przeszedł na SwiftShader z 4 próbkami. Odczyt renderera to wykrył (kod 3), a po usunięciu flagi kontekst w ogóle nie powstaje.

## Kryterium 4: medium

34 z 34 plików PNG (web i Rust, 17 scen) są identyczne co do bajtu PRZED i PO. 17/17 PASS.

## Kryterium 5: negatywy

`WEB_COMPARE_DROP_OBJECT=1`, wszystkie 13 scen z ROI. Każda ma FAIL (rc 1) przez ROI, choć cała klatka nadal przechodzi. Margines = 0,90 - SSIM.

| scena | ROI | high MAE / BAD% / SSIM | margines high | margines medium |
|---|---|---|---|---|
| cities | city@10,8 | 22,80 / 30,14 / 0,4756 | 0,4244 | 0,4233 |
| units | unit@10,8 | 4,45 / 7,41 / 0,7011 | 0,1989 | 0,2215 |
| improvements | improvement@10,8 | 6,32 / 10,62 / 0,7366 | 0,1634 | 0,1859 |
| resources | resource@10,8 | 4,16 / 8,30 / 0,7551 | 0,1449 | 0,1349 |
| villages | village@10,8 | 12,45 / 21,00 / 0,5102 | 0,3898 | 0,4029 |
| coast | coast@15,8 | 10,05 / 15,67 / 0,8071 | 0,0929 | 0,0909 |
| clouds | cloud@0#0 (2 ROI) | 11,18 / 10,42 / 0,7554 | 0,1446 | 0,1511 |
| selection | selection | 9,06 / 10,88 / 0,6477 | 0,2523 | 0,2504 |
| borders | border0@11,8>12,8 (24 ROI) | 26,43 / 53,12 / 0,7721 | 0,1279 | 0,1059 |
| metals | metal@10,8 | 2,96 / 3,90 / 0,8291 | 0,0709 | 0,0766 |
| animals | animal@10,8 | 2,18 / 2,11 / 0,3407 | 0,5593 | 0,5188 |
| camps | camp@10,8 | 10,99 / 20,90 / 0,4828 | 0,4172 | 0,4548 |
| hills | hill@15,8 | 6,02 / 6,35 / 0,7700 | 0,1300 | 0,1684 |

Granice czułości. Dodatkowo usuwałem po kolei każdy pozostały obiekt scen improvements, resources, villages, metals, animals i hills (tymczasowa mutacja testu, cofnięta z kopii). Niewykryte w high:

| obiekt | SSIM llvmpipe | SSIM SwiftShader | medium |
|---|---|---|---|
| resources ruda @12,5 | 0,9386 | 0,9214 | wykryte (0,7513) |
| resources glina @13,10 | 0,9195 | 0,9206 | niewykryte (0,9018) |
| metals miedź @12,5 | 0,9006 | 0,9014 | wykryte (0,8611) |
| animals owce @12,5 | 0,9881 | 0,9848 | niewykryte (1,0000) |
| hills owce @14,12 | 0,9656 | 0,9615 | niewykryte (0,9749) |
| hills farma @12,12 | 0,9400 | 0,9342 | niewykryte (0,9366) |

Zmiana referencji nie zmieniła więc zbioru wykrywanych braków. ROI animal@12,5 ma te same metryki z owcami i bez nich, więc niczego nie pilnuje; przyczyny nie badałem. Usunięcie rzek (`WEB_COMPARE_NO_RIVERS=1`) też nie jest wykrywane: high SSIM 0,9877 (z rzekami 0,9879). To kandydaci na osobne tematy.

## Kryterium 6: CI

Czysty Ubuntu 24.04 (debootstrap) z pakietami kroku CI i zależnościami Chromium z listy playwright-core, prawdziwy plik Chromium bez lokalnego wrappera:

- dzisiejsze pakiety CI, bez `libegl1`: high kończy się błędem;
- po dodaniu samego `libegl1` (dociąga `libegl-mesa0`, `libglvnd0`; `mesa-libgallium` jest już z `mesa-vulkan-drivers`): llvmpipe, 4 próbki, rc 0;
- dodanie `libgles2` i `libgl1-mesa-dri` daje identyczny plik PNG, więc nie są potrzebne.

Uruchomienia na GitHub nie było. Niesprawdzone: Chromium 149, konto inne niż root, inny procesor runnera.

## Kryteria 7 i 8: dokumentacja

README i komentarze workflow opisują nową referencję. Tabele z 2026-12-22 (Measurement, rzeki, antyaliasing, sceny, medaliony, ROI) zastąpiłem pomiarem własnym dla medium i high na tej bazie. Wartości „przed” ze starych stanów renderera usunąłem, bo nie da się ich odtworzyć na tej bazie; zostają w historii git. Opisy eksperymentów z 2026-12-23 zostały i są oznaczone jako pomiary z tamtej chwili.

Komentarz cities/units w workflow: high 0,65 / 0,9880 i 0,63 / 0,9871, medium 0,17 / 0,9913 i 0,14 / 0,9927 (MAE / SSIM).

## TESTY

| bramka | wynik |
|---|---|
| run.sh all medium, PRZED i PO | rc 0, 17/17 |
| run.sh all high PRZED (SwiftShader) | rc 1, FAIL tylko animals |
| run.sh all high PO (llvmpipe) | rc 0, 17/17 |
| negatywy high i medium | rc 1, 13/13 scen FAIL w obu |
| node --test reference.test.mjs | 4/4 |
| check-reference.sh | rc 0 |
| cargo test bez cech | 811 passed, 0 failed, 1 ignored |
| cargo test, cecha gpu | 922 passed, 0 failed, 2 ignored |
| clippy -D warnings (oba), fmt --check | rc 0 |
| actionlint, git diff --check | rc 0 |

Po pełnym przebiegu PO zmienił się w `run.sh` tylko tekst komunikatu o błędzie; końcową wersję sprawdziłem na animals/high (rc 0).

Klatki, metryki i logi: `/tmp/claude-0/s/218333677448/scratchpad/tmp-referencja` (`przed/`, `po/`, `exp/`, `gates/`; 44 MB). Target, node_modules i katalog czystego systemu usunięte.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO

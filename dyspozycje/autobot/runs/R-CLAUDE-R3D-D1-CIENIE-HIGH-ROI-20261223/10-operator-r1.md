# OPERATOR r1: R-CLAUDE-R3D-D1-CIENIE-HIGH-ROI-20261223

```text
STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-CIENIE-HIGH-ROI-20261223
GOAL: cienie miast i jednostek w high porównane z webem na poziomie ROI, ciemne pasy na cudach z dowiedzioną przyczyną i usunięte, wąski margines borders z dowiedzioną przyczyną
ZMIANY/COMMIT: 82aa2b4106a894b970c826b6015b591702ba3462 (12 plików, wszystkie z allowlisty)
TESTY: wszystkie bramki dispatchu rc=0, szczegóły niżej
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
```

## Do oceny w pierwszej kolejności

1. **Kryterium 2 nie da się spełnić dosłownie dla jednostek.** W pinie żadna jednostka nie rzuca cienia (`units.ts` nie ustawia `castShadow`). Nie da się więc usunąć ani przesunąć cienia, którego web nie rysuje. ROI jednostek pilnują odwrotnej wady: portu, w którym jednostki zaczęłyby rzucać cień. Dla miast kryterium jest spełnione.
2. **ROI cieni są mierzone na warstwie cienia, nie na samej klatce.** Progi (MAE 8, BAD% 12, SSIM 0,90) są te same. Na zwykłej klatce brak cienia przechodzi przez progi, bo pełny cień obniża grunt tylko o około 17 poziomów na kanał. Jeśli Evaluator nie uzna warstwy za zgodną z „niezmienionymi progami", ten punkt jest DECISION_REQUIRED z tabelą z sekcji A.

## A. Cienie miast i jednostek (high)

**ROI.** Trójkąty modelu są rzutowane wzdłuż kierunku słońca na górną płaszczyznę heksa, potem kamerą sceny. Odpadają piksele zasłonięte przez obiekty i leżące poza własnym heksem. Prostokąt jest zaokrąglony do okien 8 × 8. Lista SCENES bez zmian.

**Warstwa cienia.** `255 * (1 - (lit - klatka) / (lit - dark))`, gdzie `lit` to ta sama klatka bez cieni, a `dark` ze światłem słońca równym 0. Każda strona liczy ją z własnych klatek. Najmniejszy dzielnik to 24; wartości 12 i 36 dają te same werdykty.

**Stan PRZED.** Cienie miast były zgodne już na bazie: w ROI cieni zbiory pikseli zacienionych w webie i w porcie pokrywały się w 0,89-0,97 (IoU). Brakowało tylko bramki.

Wynik dla miast (MAE / SSIM; „przesunięcie" = najtrudniejszy do wykrycia z czterech kierunków; teksel mapy cieni to 0,137 jednostki):

| scena, ROI | pozytyw | px cienia web / port | zapas nad 0,90 | bez cieni | przesunięcie 0,2 | przesunięcie 0,1 |
|---|---|---|---|---|---|---|
| cities 10,8 | 2,77 / 0,9680 | 97 / 95 | 0,0680 | 28,27 / 0,0771 | 25,96 / 0,7789 | 13,88 / 0,8442 |
| cities 12,5 | 2,68 / 0,9512 | 98 / 98 | 0,0512 | 29,55 / 0,0687 | 24,08 / 0,8219 | 11,96 / 0,8384 |
| cities 13,10 | 1,18 / 0,9798 | 150 / 151 | 0,0798 | 29,66 / 0,1673 | 12,44 / 0,6547 | 7,47 / 0,8314 |
| cities-size 10,8 | 1,23 / 0,9679 | 42 / 40 | 0,0679 | 27,95 / 0,1691 | 11,83 / 0,7105 | 18,97 / 0,6732 |
| cities-size 12,5 | 2,14 / 0,9676 | 77 / 73 | 0,0676 | 23,25 / 0,1175 | 19,08 / 0,8103 | 10,21 / 0,8340 |
| cities-size 13,10 | 1,65 / 0,9848 | 225 / 225 | 0,0848 | 36,46 / 0,2108 | 19,30 / 0,8766 | 18,46 / 0,9124 |
| cities-size 15,7 | 2,86 / 0,9526 | 239 / 244 | 0,0526 | 36,28 / 0,0668 | 23,65 / 0,7160 | 11,75 / 0,8782 |
| cities-size 10,11 | 0,10 / 0,9985 | 38 / 38 | 0,0985 | 27,06 / 0,0835 | 11,01 / 0,8036 | 19,52 / 0,8450 |
| cities-size 12,2 | 2,77 / 0,9726 | 41 / 43 | 0,0726 | 33,56 / 0,0340 | 18,08 / 0,8134 | 12,59 / 0,9242 |

- Bez cieni: FAIL w 9 z 9 ROI, najmniejszy margines SSIM 0,6892.
- Przesunięcie o 0,2 i o 0,1, cztery kierunki: FAIL w każdym ROI. Przy 0,1 trzy przypadki padają wyłącznie na MAE (SSIM powyżej 0,90).

Te same ROI na zwykłej klatce, dla porównania (SSIM):

| | z cieniem | bez cieni | przesunięcie 0,2 |
|---|---|---|---|
| cities (3 ROI) | 0,9587-0,9848 | 0,9352-0,9666, wszystkie PASS | 0,9478-0,9722, wszystkie PASS |
| cities-size (6 ROI) | 0,9492-0,9984 | 0,9168-0,9731, 1 FAIL (12,2: MAE 8,07) | 0,9407-0,9845, wszystkie PASS |

**Jednostki** (`units`, `units_era`, `_b`, `_c`, po 4 ROI):

- Web ma 0 pikseli cienia w 15 z 16 ROI. W `units_era_b` 12,5 jest 35 pikseli i nie pochodzą od jednostki, bo ta cienia nie rzuca; to cień otoczenia.
- Port zgodny: SSIM 1,0000 w 15 ROI i 0,9794 w tym jednym.
- Negatyw `WEB_COMPARE_SHADOW=units` (jednostki rzucają cień): FAIL w 16 z 16, MAE 19,58-67,62, SSIM 0,0401-0,2579.
- Negatyw `off`: FAIL tylko w `units_era_b` 12,5.

## B. Pasy na cudach

**Przyczyna: wada portu, błędne flagi cienia.** Port nadawał całemu cudowi `castShadow` i `receiveShadow`. W webie obie flagi ma tylko `box` (`wonderModels.ts:38-39`). `cyl` i `cone` tylko rzucają cień (`:49`, `:59`), a arena Koloseum tylko przyjmuje (`:278`). Platformy obu cudów to `cyl`, więc nie powinny przyjmować cienia.

**Parametry cienia** odczytane z obu stron są identyczne i nie były zmieniane: bias 0, normalBias 0, near 0,5, far 500, zakres ±70, mapa 1024, PCFSoft.

**Dowody:**

- Web z włączonym `receiveShadow` dla `cyl` i `cone` (eksperyment poza repo) rysuje te same pasy. Zgodność ze starą klatką portu: 0,67 / 0,9855 i 0,51 / 0,9868. Mapa cieni i filtr są więc zgodne, błędne były same flagi.
- Udział pikseli pasów przyciemnionych, gdy cień rzucają tylko platformy: 66 % na roquepertuse (samozacienienie), 10 % na osadzie. Gdy tylko pozostałe części (palisada, chaty, brama): 79 % i 95 %.

| wonder@10,10, high | PRZED (MAE / SSIM) | PO | piksele pasów | kanał R płaskiej łatki 25 × 10: web, PRZED, PO |
|---|---|---|---|---|
| roquepertuse | 3,14 / 0,9491 | 0,68 / 0,9847 | 2393, średni spadek R o 7,5 | brak płaskiej łatki |
| osada_aschaffenburg | 1,52 / 0,9808 | 0,51 / 0,9869 | 2021, średni spadek R o 4,1 | 138, 129-138, 138 |

**Inne modele.** Porównałem liczbę trójkątów na parę flag w grafie sceny weba i w porcie dla 16 scen. Ta sama wada dotyczyła wydmy: w webie tylko rzuca cień (`mapRenderStyle.ts:1935`), w porcie także przyjmowała. Poprawione. Miasta, jednostki, ulepszenia, złoża, wioski, obozy, wybrzeże i oazy były zgodne.

**Testy po cofnięciu poprawki:**

- bez flag per siatka czerwienieje `wonder_batches_keep_the_flags_of_each_web_mesh` (19 cudów, liczby siatek policzone w module weba);
- bez wiersza wydmy czerwienieje `desert_batches_keep_the_web_flags`.

## C. Margines borders w medium (ROI border0@11,8>11,9, SSIM 0,9028)

**Nie jest to wada portu; niczego nie zmieniałem.** W ROI różni się 10 z 323 pikseli:

- **9 pikseli** leży w pasie nakładania się dwóch pryzm. Web poszerza pryzmy do 1,008 R (`scene.ts:1778`). Obie powierzchnie są na y = 0,46 i mają różne odcienie łąki, więc w pasie o szerokości 0,50 px o kolorze decyduje zaokrąglenie głębi.
- **1 piksel** (386,277) leży 0,009 px od krawędzi wstęgi granicy.

Eksperyment ze współczynnikiem 1,0 po obu stronach: te 9 pikseli się zgadza, a ROI ma SSIM 0,9918. Sam web, SwiftShader wobec llvmpipe bez MSAA, daje w tym ROI 0,9305. Próg i ROI bez zmian.

## Zmienione klatki

**Medium:** 35 scen, klatki weba i portu bajt w bajt jak PRZED.

**High:** klatki weba identyczne. Sześć scen `labels_*` bez zmian, 25 scen z listy CI zmienionych. MASKED MAE / SSIM wobec weba:

| scena | PRZED | PO |
|---|---|---|
| terrain, clouds | 0,7809 / 0,98623 | 0,7804 / 0,98624 |
| rivers | 0,6284 / 0,98792 | 0,6274 / 0,98793 |
| fog | 0,6383 / 0,98978 | 0,6382 / 0,98978 |
| cities | 0,6469 / 0,98795 | 0,6459 / 0,98796 |
| cities-size | 0,7111 / 0,98816 | 0,7100 / 0,98817 |
| units | 0,6322 / 0,98708 | 0,6315 / 0,98708 |
| units_era | 0,6305 / 0,98712 | 0,6298 / 0,98712 |
| units_era_b | 0,6254 / 0,98727 | 0,6247 / 0,98728 |
| units_era_c | 0,6268 / 0,98733 | 0,6261 / 0,98734 |
| large | 2,2445 / 0,96336 | 2,2446 / 0,96336 |
| improvements | 0,5838 / 0,98784 | 0,5831 / 0,98784 |
| resources | 0,5700 / 0,98813 | 0,5690 / 0,98814 |
| villages | 0,6050 / 0,98770 | 0,6039 / 0,98770 |
| coast | 0,6527 / 0,98836 | 0,6453 / 0,98839 |
| selection | 0,6234 / 0,98813 | 0,6148 / 0,98817 |
| borders | 0,5930 / 0,98802 | 0,5904 / 0,98803 |
| metals | 0,5829 / 0,98783 | 0,5821 / 0,98783 |
| animals | 0,5683 / 0,98824 | 0,5673 / 0,98825 |
| camps | 0,5933 / 0,98804 | 0,5907 / 0,98805 |
| hills | 0,6911 / 0,98799 | 0,6907 / 0,98799 |
| wonders | 0,5288 / 0,98892 | 0,4544 / 0,98977 |
| wonders_b | 0,4946 / 0,98959 | 0,4581 / 0,98979 |
| wonders_c | 0,4618 / 0,98971 | 0,4600 / 0,98972 |
| wonders_d | 0,4683 / 0,98942 | 0,4584 / 0,98951 |
| fog_edge (spoza listy CI high) | 0,5457 / 0,98859 | 0,5438 / 0,98860 |
| shore (spoza listy CI high) | 0,4999 / 0,99134 | 0,4971 / 0,99136 |

**Trzy drobne pogorszenia**, wszystkie daleko od progów:

- `large`: MAE +0,0001;
- `wonders_b` wonder@10,8: SSIM 0,98203 → 0,98173 i BAD% 0,063 → 0,122 (jeden piksel więcej), przy MAE 2,01 → 1,21;
- `wonders_b` wonder@15,7: SSIM 0,98159 → 0,98143, MAE 1,1199 → 1,1215.

Flagi są tam zgodne z webem. Przyczyny tych pikseli osobno nie mierzyłem.

## TESTY

| bramka | wynik |
|---|---|
| run.sh all, medium | rc=0, 35 scen |
| run.sh high, lista z rust-renderer.yml | rc=0, 31 scen |
| check-reference.sh | rc=0 |
| cargo test bez cech | rc=0, 829 passed, 0 failed, 2 ignored |
| cargo test, cecha gpu, 1 wątek | rc=0, 951 passed, 0 failed, 4 ignored, bez SKIPPED |
| clippy -D warnings, bez cech i z gpu | rc=0, rc=0 |
| cargo fmt --check, git diff --check, actionlint | rc=0 |
| src-tauri: cargo test --features gpu3d --lib | rc=0, 149 passed, 0 failed, 1 ignored |
| DROP_OBJECT high, 25 scen z ROI | FAIL w każdej, zgodnie z oczekiwaniem |
| DROP_OBJECT medium, 10 scen miast, jednostek i cudów | FAIL w każdej, zgodnie z oczekiwaniem |

Po bramkach zmieniłem tylko README i komentarze w rust-renderer.yml.

## Uwagi

- `clouds_low` i `clouds_medium` w high nie uruchamiałem (znany stan, poz. 36).
- Negatywów DROP_LABEL i LABEL_SCALE nie powtarzałem: klatki scen `labels_*` są identyczne jak PRZED.
- Przy audycie wyszła różnica spoza tematu: na scenie bazowej web rysuje 3 garby wzgórz więcej niż port. Kod portu pomija garb na heksach z tarasami, a `map.json` nie przekazuje tarasów do weba, więc wygląda to na różnicę wejścia testu, nie renderera. Nie sprawdzałem dalej.
- Negatyw przesunięcia zostawia widoczny model bez rzucania cienia i dodaje rzucającą kopię przesuniętą też o 40 jednostek w stronę słońca, poza kadr.
- `.target`, node_modules i klatki robocze usunięte. Zostały logi w `/tmp/claude-0/s/218333677448/scratchpad/tmp-cienie`.

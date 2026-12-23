# 14 OPERATOR, runda 2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-REFERENCJA-HIGH-LLVMPIPE-20261223
GOAL: Referencja web_compare w high jest renderowana na llvmpipe zamiast SwiftShadera, a scena animals wraca na listę high, bez zmiany progów i kodu renderera.

## Wynik

Na bazie d4580e9be wszystkie 24 sceny przechodzą w medium i w high na llvmpipe. Siedem nowych scen jest na końcu listy high w CI. Żadna scena nie wymaga decyzji.

Uwagi, przez które status ma dopisek NOTES:

1. **Rust rysuje w high ciemne ukośne pasy, których web nie ma.** Widać je na kamiennych platformach dwóch cudów: `roquepertuse` i `osada_aschaffenburg`. Mieści się to w progach, a naprawa wymaga zmian w `renderer/src`, poza allowlistą. Szczegóły niżej.
2. Workflow nie był uruchomiony na GitHub. Lokalnie działało Chromium 153, a CI zainstaluje 149.
3. W high bramka nadal nie wykrywa braku 6 pojedynczych obiektów, tych samych co w rundzie 1.
4. Zgodność na llvmpipe nie jest dowodem zgodności na fizycznym GPU, bo Rust też rysuje na Mesie (lavapipe).

## Odpowiedź na ustalenia Final Control

1. **Wykonane.** Zmierzyłem 7 scen w medium i high (PRZED na SwiftShaderze, PO na llvmpipe). Wszystkie są na liście high, która jest teraz równa `run.sh --list-scenes`. Nazwa kroku i README podają 24 sceny.
2. **Wykonane.** Tabele cudów i units_era w README mają liczby z llvmpipe oraz wyniki negatywów high, których wcześniej nie było. Starsze tabele medium, high, negatywów, medalionów i antyaliasingu porównałem skryptem z nowym pomiarem: każdy wiersz się zgadza. Poprawiłem nieaktualne liczby zbiorcze (niżej).
3. **Wykonane** na ed2239f4, wyniki w sekcji TESTY.

## ZMIANY/COMMIT

Commit `ed2239f45c984cfc1dad2631bf563929bba237b9` na 52db5cdd. Dwa pliki z allowlisty:

- `.github/workflows/rust-renderer.yml`: lista high, nazwa kroku i komentarz;
- `rust-port/renderer/tools/web_compare/README.md`.

Kod bramki, progi, `renderer/src`, src-tauri, engine i gra/ są bez zmian.

## Kryterium 1: PRZED/PO nowych scen w high

Format: MAE / BAD% / SSIM, klatka MASKED. Klatki Rust są te same w obu kolumnach. Najgorsze ROI to to z najniższym SSIM.

| scena | PRZED klatka | PO klatka | PRZED najgorsze ROI | PO najgorsze ROI | wynik |
|---|---|---|---|---|---|
| wonders | 0,65 / 0,04 / 0,9828 | 0,53 / 0,02 / 0,9889 | wonder@10,10 3,64 / 0,22 / 0,9348 | wonder@10,10 3,14 / 0,05 / 0,9491 | PASS -> PASS |
| wonders_b | 0,61 / 0,04 / 0,9836 | 0,49 / 0,02 / 0,9896 | wonder@10,10 1,88 / 0,28 / 0,9658 | wonder@10,10 1,52 / 0,00 / 0,9808 | PASS -> PASS |
| wonders_c | 0,57 / 0,03 / 0,9837 | 0,46 / 0,02 / 0,9897 | wonder@15,7 2,77 / 0,00 / 0,9506 | wonder@15,7 2,57 / 0,00 / 0,9572 | PASS -> PASS |
| wonders_d | 0,58 / 0,04 / 0,9834 | 0,47 / 0,02 / 0,9894 | wonder@10,10 2,18 / 0,00 / 0,9466 | wonder@10,10 1,67 / 0,04 / 0,9494 | PASS -> PASS |
| units_era | 0,77 / 0,05 / 0,9804 | 0,63 / 0,03 / 0,9871 | unit@15,7 1,63 / 0,00 / 0,9610 | unit@12,5 1,63 / 0,12 / 0,9690 | PASS -> PASS |
| units_era_b | 0,76 / 0,04 / 0,9806 | 0,63 / 0,03 / 0,9873 | unit@15,7 1,54 / 0,00 / 0,9641 | unit@15,7 1,36 / 0,03 / 0,9719 | PASS -> PASS |
| units_era_c | 0,76 / 0,04 / 0,9806 | 0,63 / 0,02 / 0,9873 | unit@15,7 1,61 / 0,05 / 0,9616 | unit@15,7 1,39 / 0,05 / 0,9702 | PASS -> PASS |

Wynik PRZED liczę z progów. `run.sh` oznacza wszystkie sceny high na SwiftShaderze jako FAIL z powodu niewłaściwej referencji, co jest zamierzone.

**17 starszych scen:** obrazy web i Rust są identyczne co do bajtu z rundą 1 w medium, w high i w high na SwiftShaderze. Tabela PRZED/PO z `10-operator-r1.md` pozostaje więc prawdziwa na nowej bazie, łącznie z animals@10,8 (0,8597 FAIL -> 0,9522 PASS).

**Medium nowych scen:** 7/7 PASS. Najniższe SSIM ROI to 0,9637 (units_era unit@15,7).

## Kryterium 2: pogorszone ROI

Żadna metryka klatki nie pogorszyła się w żadnej z 24 scen. Co najmniej jedną gorszą metrykę mają 53 ze 191 ROI, w tym 48 znanych z rundy 1. Pięć nowych:

| ROI | PRZED | PO |
|---|---|---|
| wonders_d wonder@10,8 | 0,51 / 0,00 / 0,9947 | 0,48 / 0,00 / 0,9945 |
| wonders_d wonder@10,10 | 2,18 / 0,00 / 0,9466 | 1,67 / 0,04 / 0,9494 |
| units_era unit@15,7 | 1,63 / 0,00 / 0,9610 | 1,40 / 0,03 / 0,9699 |
| units_era_b unit@10,8 | 1,13 / 0,00 / 0,9717 | 1,12 / 0,04 / 0,9748 |
| units_era_b unit@15,7 | 1,54 / 0,00 / 0,9641 | 1,36 / 0,03 / 0,9719 |

Główna przyczyna jest ta sama co w rundzie 1: wzór próbek MSAA na obrazie web jest odbity w pionie. Gdy web narysowano do góry nogami i odwrócono z powrotem, MAE klatki nowych scen spadło z 0,46-0,63 do 0,06-0,14. Po odwróceniu MAE pięciu ROI z tabeli wynosi od 0,00 do 0,57. Ten eksperyment nie jest w commicie.

### Pasy na platformach cudów

Po odwróceniu MAE powyżej 1 zostaje w czterech ROI cudów:

| ROI | cud | MAE / SSIM po odwróceniu |
|---|---|---|
| wonders wonder@10,10 | roquepertuse | 2,74 / 0,9609 |
| wonders wonder@15,7 | wyrocznia | 1,56 / 0,9768 |
| wonders_b wonder@10,10 | osada_aschaffenburg | 1,18 / 0,9902 |
| wonders_b wonder@10,8 | stupa_sanchi | 1,17 / 0,9968 |

Na wycinkach platform roquepertuse i osady widać w Rust ukośne ciemne pasy, a w web jednolitą powierzchnię. Fragment 10 × 25 px platformy osady, kanał czerwony:

| klatka | web | Rust |
|---|---|---|
| high, SwiftShader | 138 wszędzie | 129-136 |
| high, llvmpipe | 138 wszędzie | 129-136 |
| medium (bez cieni) | 138 wszędzie | 138 wszędzie |

Oba rasteryzery web dają to samo, więc nie jest to cecha referencji. Wygląda to na samocieniowanie w mapie cieni Rust, ale przyczyny nie zmierzyłem. Różnica jest opisana w README. To kandydat do D1-9 CIENIE-HIGH-ROI.

## Kryterium 3: rasteryzer

Wszystkie 24 sceny high mają odczyt llvmpipe i 4 próbki. Medium ma SwiftShader i 0 próbek. `check-reference.sh` rc 0: po ukryciu sterownika EGL render kończy się błędem.

## Kryterium 5: negatywy

W obu jakościach 20/20 scen z ROI czerwienieje, a cała klatka nadal przechodzi. Obrazy negatywów 13 starszych scen są identyczne co do bajtu z rundą 1, więc ich marginesy się nie zmieniły. Nowe sceny (margines = 0,90 - SSIM):

| scena | ROI | high MAE / BAD% / SSIM | margines high | medium SSIM | margines medium |
|---|---|---|---|---|---|
| wonders | wonder@10,8 | 17,76 / 28,73 / 0,5908 | 0,3092 | 0,5849 | 0,3151 |
| wonders_b | wonder@10,8 | 19,86 / 27,07 / 0,4403 | 0,4597 | 0,4178 | 0,4822 |
| wonders_c | wonder@10,8 | 13,64 / 21,81 / 0,6712 | 0,2288 | 0,6348 | 0,2652 |
| wonders_d | wonder@10,8 | 12,79 / 21,16 / 0,6463 | 0,2537 | 0,6444 | 0,2556 |
| units_era | unit@10,8 | 4,45 / 7,41 / 0,7011 | 0,1989 | 0,6785 | 0,2215 |
| units_era_b | unit@10,8 | 4,56 / 7,24 / 0,7005 | 0,1995 | 0,6761 | 0,2239 |
| units_era_c | unit@10,8 | 4,83 / 7,80 / 0,6918 | 0,2082 | 0,6681 | 0,2319 |

Dodatkowo usuwałem obiekty pojedynczo (tymczasowa mutacja testu, cofnięta z kopii pliku):

- **Cuda i jednostki** (`wonders*`, `units`, `units_era*`): wszystkie 36 obiektów jest wykrywanych w obu jakościach. Najmniejszy margines ma rydwan egipski (units_era_b unit@12,5): SSIM 0,8885 w high, 0,8819 w medium.
- **Starsze sceny:** w high niewykryte pozostają ruda, glina, miedź, owce w `animals`, owce i farma w `hills`. Wartości SSIM są takie same jak w rundzie 1. Na SwiftShaderze te same ROI też mieszczą się w progu.

## Kryteria 6, 7 i 8

- **CI (6):** kroki instalacji bez zmian od rundy 1. Próby w czystym Ubuntu 24.04 nie powtarzałem. Uruchomienia na GitHub nie było.
- **README (7 i 8), poprawione liczby zbiorcze:** 24 sceny zamiast 17; 53 ze 191 ROI zamiast 48 ze 159; eksperyment z odwróceniem dla 18 scen zamiast 10; akapit o niewykrywanych obiektach uzupełniony o cuda i jednostki.
- **Komentarz cities/units w workflow:** nadal prawdziwy, bez zmian.

## TESTY

Wszystkie bramki uruchomione na commicie ed2239f4. Lista scen high odczytana wprost z pliku workflow.

| bramka | wynik |
|---|---|
| run.sh high, lista z CI | rc 0, 24/24; `msaa samples=4` w 24 scenach, 0 pominięć |
| run.sh all medium | rc 0, 24/24 |
| negatywy high i medium | rc 1 (oczekiwane), 20/20 scen FAIL w obu |
| check-reference.sh (z reference.test.mjs) | rc 0 |
| cargo test bez cech | 814 passed, 0 failed, 1 ignored |
| cargo test, cecha gpu | 928 passed, 0 failed, 2 ignored |
| clippy -D warnings (oba), fmt --check | rc 0 |
| actionlint | rc 0 |
| git diff --check d4580e9be HEAD | rc 0 |

Powtarzalność: 176 obrazów z tych bramek (web i Rust) jest identycznych co do bajtu z pomiarem, z którego powstało README.

Obrazy, metryki, skrypty i logi: `/tmp/claude-0/s/218333677448/scratchpad/tmp-referencja/r2`. Target i node_modules usunięte.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO

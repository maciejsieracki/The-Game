# 11 EVALUATOR, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-REFERENCJA-HIGH-LLVMPIPE-20261223
GOAL: Referencja web_compare w high jest renderowana na llvmpipe zamiast SwiftShadera, a scena animals wraca na listę high, bez zmiany progów i kodu renderera.

## Wynik

Bramka działa zgodnie z celem. We własnym worktree odtworzyłem 17/17 PASS w high i medium, 13/13 negatywów w obu jakościach, błąd przy braku sterownika i działanie pakietów CI w czystym Ubuntu 24.04. Wady są w dokumentacji: jedno twierdzenie README nie ma pokrycia w pomiarze, jedno zaniża liczbę pogorszeń, a komentarze testu podają nieaktualne liczby. Obrona powinna to poprawić przed Final Control; kodu bramki nie trzeba zmieniać.

## Ustalenia do naprawy

1. `rust-port/renderer/tools/web_compare/README.md`, sekcja „Reference rasteriser” (akapit „Why”, za wierszem 56): „lowers the masked MAE from 0.57–0.78 to 0.05–0.13 in the ten scenes tried”. Zapis eksperymentu tego nie potwierdza. W `tmp-referencja/exp/flip` jest 10 katalogów, ale tylko 9 mieści się w zakresie (0,046-0,133). `terrain/metrics.json` ma masked MAE 32,61, SSIM 0,738 i FAIL. Obraz `terrain/web.png` jest błędnie narysowany. Powstał o 09:09:18, przed poprawką `flip.sh` z 09:10:10, a pozostałe 9 scen po niej.
   Poprawka: powtórzyć `terrain` poprawionym skryptem i wpisać wynik albo napisać „nine scenes” i je wymienić. To samo sprostować w raporcie („w 10 sprawdzonych scenach”), z jawną informacją o nieudanej próbie.
2. `rust-port/renderer/tools/web_compare/README.md:56`: „a few ROIs are slightly worse”. Pomiar daje 48 ze 159 ROI z co najmniej jedną gorszą metryką: 29 w `clouds`, 19 w pozostałych scenach. Raport Operatora podaje 46; brakujące dwa (`borders` border0@9,8>8,9 i `hills` hill@14,12) są gorsze poniżej czwartego miejsca SSIM.
   Poprawka: podać liczbę i podział, np. „46 of 159 ROIs (29 of them in `clouds`, SSIM only, by at most 0.0022)”, z zaznaczeniem zaokrąglenia do 4 miejsc.
3. `rust-port/renderer/tests/gpu_web_compare.rs:759-761` (plik na allowliście, kryterium 8): „tin 0.882 / 0.879, copper 0.924 / 0.936 = not caught” jest nieaktualne i sprzeczne z nowym README. Mój pomiar medium / high: złoto 0,8234 / 0,8291, cyna 0,8706 / 0,8637, miedź 0,8611 / 0,9006. Miedź jest więc wykrywana w medium, a niewykrywana tylko w high.
   Poprawka: wpisać te wartości i „copper is caught in medium only”.
4. `rust-port/renderer/tests/gpu_web_compare.rs:828`: „ROI SSIM 0.905” dla gliny jest nieaktualne. Mój pomiar: 0,9018 medium, 0,9195 high.
   Poprawka: wpisać obie wartości i odniesienie do tego tematu.

## Kryteria końca

| nr | ocena | dowód własny |
|---|---|---|
| 1 | spełnione | 17/17 PASS w high; animals@10,8 SSIM 0,8597 -> 0,9522; tabela PRZED/PO zgodna z raportem |
| 2 | spełnione z uwagą | żadna scena nie przestała przechodzić, każda metryka klatki lepsza lub równa; uwagi 1 i 2 |
| 3 | spełnione | 17 scen high: llvmpipe, samples 4; ukryty sterownik = błąd; SwiftShader wymuszony w high = FAIL, rc 1 |
| 4 | spełnione | 17 web.png medium identycznych co do bajtu z narzędziami bazy; 17/17 PASS |
| 5 | spełnione | 13/13 FAIL przez ROI w high i medium, wartości i marginesy zgodne z README |
| 6 | spełnione | czysty system: bez `libegl1` błąd, z nim llvmpipe i 4 próbki; brak uruchomienia na GitHub jest napisany wprost |
| 7 | częściowo | opis referencji zgodny z działaniem; uwagi 1 i 2 |
| 8 | częściowo | tabele README i komentarz cities/units zgodne z moim pomiarem; uwagi 3 i 4 |

### PRZED/PO klatki (high, MASKED, MAE / BAD% / SSIM)

PRZED: narzędzia z bazy (af03efe8) na tych samych klatkach Rust.

| scena | PRZED | PO | wynik |
|---|---|---|---|
| terrain | 0,93 / 0,13 / 0,9818 | 0,78 / 0,11 / 0,9862 | PASS -> PASS |
| rivers | 0,78 / 0,03 / 0,9824 | 0,63 / 0,01 / 0,9879 | PASS -> PASS |
| fog | 0,73 / 0,12 / 0,9875 | 0,64 / 0,11 / 0,9898 | PASS -> PASS |
| cities | 0,78 / 0,05 / 0,9808 | 0,65 / 0,03 / 0,9880 | PASS -> PASS |
| units | 0,77 / 0,05 / 0,9804 | 0,63 / 0,02 / 0,9871 | PASS -> PASS |
| large | 2,57 / 0,70 / 0,9591 | 2,24 / 0,62 / 0,9634 | PASS -> PASS |
| improvements | 0,71 / 0,03 / 0,9811 | 0,58 / 0,02 / 0,9878 | PASS -> PASS |
| resources | 0,71 / 0,04 / 0,9809 | 0,57 / 0,02 / 0,9881 | PASS -> PASS |
| villages | 0,75 / 0,04 / 0,9804 | 0,60 / 0,02 / 0,9877 | PASS -> PASS |
| coast | 0,76 / 0,03 / 0,9829 | 0,65 / 0,02 / 0,9884 | PASS -> PASS |
| clouds | 0,93 / 0,13 / 0,9818 | 0,78 / 0,11 / 0,9862 | PASS -> PASS |
| selection | 0,76 / 0,04 / 0,9818 | 0,62 / 0,03 / 0,9881 | PASS -> PASS |
| borders | 0,75 / 0,04 / 0,9808 | 0,59 / 0,03 / 0,9880 | PASS -> PASS |
| metals | 0,72 / 0,03 / 0,9810 | 0,58 / 0,02 / 0,9878 | PASS -> PASS |
| animals | 0,71 / 0,04 / 0,9810 | 0,57 / 0,02 / 0,9882 | FAIL -> PASS |
| camps | 0,75 / 0,03 / 0,9808 | 0,59 / 0,02 / 0,9880 | PASS -> PASS |
| hills | 0,80 / 0,04 / 0,9823 | 0,69 / 0,02 / 0,9880 | PASS -> PASS |

Największe pogorszenia ROI: MAE +0,22 (border0@11,8>12,7), BAD% +0,20 (hill@17,8), SSIM -0,0100 (border1@13,5>13,6). Zgodne z README.

### Czułość bramki

Usuwałem po jednym każdy dalszy obiekt scen resources, metals, animals i hills (mutacja we własnym worktree, cofnięta z kopii). Potwierdzam listę 6 obiektów niewykrywanych w high i ich SSIM: ruda 0,9386, glina 0,9195, miedź 0,9006, owce w animals 0,9881, owce w hills 0,9656, farma w hills 0,9400. W medium wykrywane są z nich ruda i miedź. Tych braków w high na SwiftShaderze nie powtarzałem.

Miedź mija próg w high o 0,0006, a ROI owiec w `animals` nie reaguje na ich brak. Obie rzeczy są jawnie opisane przez Operatora i nie powstały przez tę zmianę. Nadają się na osobny temat.

### CI w czystym systemie

Debootstrap noble z pakietami kroku CI i pełną listą zależności Chromium z playwright-core 1.61.0 dla ubuntu24.04. Bez `libegl1`: high rc 1 (brak kontekstu WebGL), medium rc 0. Po dodaniu samego `libegl1`: high rc 0, llvmpipe, 4 próbki, PNG identyczny z lokalnym; PNG medium bez zmian.

## ZMIANY/COMMIT

Oceniony commit `84f871f7f7596e5b1f33bf4ffda4b2ae16c3e4b6` względem af03efe8 (dd75ebd3 + dwa commity dispatchu). 9 plików, wszystkie z allowlisty; progi, `src/**`, src-tauri, engine i gra/ bez zmian. Evaluator niczego nie zmienił w kodzie i nie commitował.

## TESTY

| bramka | wynik |
|---|---|
| run.sh all high / medium | rc 0 / rc 0, 17/17 w obu |
| narzędzia bazy, high / medium | FAIL tylko animals / 17/17 PASS |
| negatywy high / medium | rc 1 / rc 1, 13/13 FAIL w obu |
| check-reference.sh (z reference.test.mjs) | rc 0 |
| high na SwiftShaderze (terrain) | rc 1, reference=FAIL |
| high bez MSAA (terrain, units), bez rzek (high, medium) | wartości zgodne z README |
| cargo test bez cech | 811 passed, 0 failed, 1 ignored |
| cargo test, cecha gpu | 922 passed, 0 failed, 2 ignored |
| clippy -D warnings (oba), fmt --check | rc 0 |
| actionlint, git diff --check | rc 0 |

Pierwszy przebieg odrzuciłem: mój TMPDIR przekraczał limit długości ścieżki gniazda Chromium. To błąd mojego uruchomienia; wyniki wyżej pochodzą z pełnego powtórzenia.

Czego nie sprawdziłem:
- eksperymentu z odwróceniem obrazu nie powtórzyłem; oceniłem go z plików Operatora (uwaga 1);
- Chromium 149 i konto inne niż root, jak u Operatora;
- workflow na GitHub nie był uruchomiony;
- zgodność na llvmpipe nie jest dowodem zgodności na fizycznym GPU.

Własny worktree, target i pliki robocze usunięte.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (uwagi 1-4), potem Final Control
DEPLOY/PUSH: NIE WYKONANO

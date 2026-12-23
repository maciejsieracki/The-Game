STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-MALE-OBIEKTY-20261223
GOAL: (a) przyczyna różnicy animals/high (artefakt referencji czy wada portu); (b) negatyw metals z wyraźnym marginesem; progi bez zmian.

ZMIANY/COMMIT: oceniany 4c61d44125452eba073b138365ef1c82a48664f9, baza 017eafde0. Kodu nie zmieniałem. Przeczytany cały diff, 4 pliki, wszystkie w allowliście: rust-renderer.yml (tylko komentarz), tests/gpu_web_compare.rs (kolejność METALS + komentarz), web_compare/README.md, web_compare/render-web.mjs (WEB_COMPARE_ANGLE, domyślnie swiftshader). src/, compare.mjs, progi i lista high bez zmian.

(a) TEZA O ARTEFAKCIE POTWIERDZONA własnym pomiarem (świeży build weba z pinu, własne klatki, własna łatka „do góry nogami” na kopii crate'a). ROI animal@10,8, high, SSIM / MAE:
- web SwiftShader – Rust: 0,8597 / 1,09 (FAIL)
- web SwiftShader – web llvmpipe, bez Rust: 0,8980 / 0,84 (FAIL)
- web llvmpipe – Rust: 0,9522 / 0,66
- web llvmpipe – Rust odwrócony w Y: 0,9998 / 0,15
Pomiar dodatkowy, którego Operator nie robił: klatka 2560x1600 (4x), web llvmpipe – Rust odwrócony: animals 1,0000 / 1,0000 / 0,9999 (MAE <= 0,01). hills 0,9975-0,9998, metals 0,9961-0,9999, camps 0,9933-0,9944. Geometria i kolory zwierząt są więc zgodne także w dużym powiększeniu; wady portu nie znaleziono.
Model CPU Operatora (jego skrypt i zrzut geometrii weba) na moich klatkach: Rust MAE 0,45, 0/15 px > 8; web SwiftShader 10/15 px > 8. Odtwarza się tylko z AMB=0.3 (AmbientLight 0,3 weba, scene.ts:3076).

(b) NEGATYW METALS POTWIERDZONY: metal@10,8 SSIM 0,8234 medium / 0,8293 high (rc=1). Bez cyny (stan poprzedni) 0,8818 / 0,8787; bez miedzi 0,9239 / 0,9357 (niewykrywane, luka sprzed tematu, opisana). Pozytyw metals PASS, najgorsze ROI 0,9871 / 0,9721.

USTALENIE DO NAPRAWY (dokumentacja diagnozy, nie kod):
1. rust-port/renderer/tools/web_compare/README.md, sekcja „Small objects in high”, trzeci punkt (SwiftShader / 1/16 px): podano tylko wynik „oba razem” = 0,9020. Pominięto, że SAMO zaokrąglenie do 1/16 px, bez odbicia, daje na animal@10,8 0,9466 / MAE 0,97, czyli PASS i SSIM wyższy niż oba razem. Operator miał tę liczbę (op/exp-out/snap4/high/animals/metrics.json: 0,94660), a nie ma jej ani w README, ani w raporcie. Odtworzyłem ją własną łatką. Wynik nie obala tezy: MAE spada najmocniej przy obu zmianach (animal@10,8 1,09 → 0,73; animal@12,5 1,33 → 0,35; hills: SSIM wszystkich 4 ROI rośnie do 0,980-0,9995), a dowód rozstrzygający (web – web bez Rust) od niej nie zależy. Pokazuje jednak, że SSIM tego ROI waha się 0,86-0,95 od pojedynczych próbek, i czytelnik diagnozy powinien to widzieć.
   Oczekiwana poprawka: dopisać do tego punktu 0,9466 / MAE 0,97 dla samego 1/16 px obok 0,9020 / MAE 0,73 dla obu, z jednym zdaniem interpretacji.
UWAGA BEZ WYMOGU (przy okazji tej samej edycji): „SUBPIXEL_BITS 4, llvmpipe 8 bits” sugeruje różnicę w zapytaniu GL. Zmierzone: oba backendy zgłaszają SUBPIXEL_BITS = 4. 8 bitów llvmpipe to jego faktyczne zachowanie (model: MAE 0,37 przy 8 bitach, 3,75 przy 4), nie wartość zgłaszana.

TESTY (własny worktree na ocenianym commicie):
- run.sh all medium rc=0 (17/17); all high rc=1, jedyny FAIL to animals; lista CI high rc=0, msaa samples=4 w 16/16
- negatywy metals / animals / camps / hills medium+high: 8/8 rc=1, wartości równe raportowi
- web.png i rust.png bajtowo równe klatkom PRZED Operatora we wszystkich scenach poza metals
- cargo test 806 passed / 0 failed / 1 ignored; --features gpu 916 / 0 / 2
- fmt, clippy CPU i gpu (-D warnings), actionlint, git diff --check: rc=0
- NIE uruchomiono: MSRV 1.87. Stanu PRZED nie budowałem od nowa, użyłem klatek Operatora.

BLOKADY: brak. „run.sh all high” pozostaje rc=1 przez animals; dispatch dopuszcza taki wynik dla (a), scena słusznie nie trafiła na listę high.
RUNDY: 1/5
NASTĘPNY KROK: Obrona (jedna poprawka README), potem Final Control
DEPLOY/PUSH: NIE WYKONANO

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-MALE-OBIEKTY-20261223
GOAL: (a) przyczyna różnicy animals/high (artefakt referencji czy wada portu); (b) negatyw metals z wyraźnym marginesem; progi bez zmian.

ZMIANY/COMMIT: oceniany 89809b4f0a032934e5fdea916f8d4c97582a9e8d, baza 017eafde0. Kodu nie zmieniałem. Przeczytany cały diff: 4 pliki, wszystkie w allowliście. rust-renderer.yml to tylko komentarz; src/, compare.mjs, progi i lista high bez zmian. Runda 2 zmienia wyłącznie README web_compare.

USTALENIA Z RUNDY 1: oba naprawione.
1. README podaje już wynik samego 1/16 px z interpretacją. Własna łatka, animal@10,8, high, wobec web SwiftShader (SSIM / MAE): bez zmian 0,8597 / 1,09; samo 1/16 px 0,9466 / 0,95; samo odbicie 0,8982 / 0,76; oba 0,9020 / 0,71. README ma MAE 0,97 i 0,73; różnica 0,02 pochodzi z mojej osobnej łatki (przyczyny nie badałem, możliwe inne zaokrąglanie), SSIM i wniosek te same.
2. SUBPIXEL_BITS: oba backendy zgłaszają 4 (własne uruchomienie zapytania Obrony). Faktyczne 8 bitów llvmpipe potwierdza model: MAE 0,37 przy 8 bitach, 3,75 przy 4.

(a) TEZA O ARTEFAKCIE POTWIERDZONA (świeży build weba z pinu, własne klatki; SSIM / MAE animal@10,8):
- web SwiftShader - web llvmpipe, bez Rust: 0,8980 / 0,84 (FAIL)
- web llvmpipe - Rust: 0,9522 / 0,66
- web llvmpipe - Rust odwrócony w Y: 0,9998 / 0,15; pozostałe zwierzęta 1,0000 i 0,9966; hills (4 ROI) 0,9980-1,0000
- model CPU (skrypt Operatora, moje klatki, AMB=0.3): Rust MAE 0,45, 0/15 px > 8; web SwiftShader 10/15 px > 8
- geometria (skrypt i zrzuty Operatora): max 6,7e-7 jednostki świata, 2,3e-5 px, kolor 0
Tabela README zgodna z pomiarem.

(b) NEGATYW METALS POTWIERDZONY: metal@10,8 SSIM 0,8234 medium / 0,8293 high, rc=1. Pozytyw PASS, najgorsze ROI metal@12,5 0,9871 / 0,9721. Wartości „bez cyny” i „bez miedzi” zmierzyłem w rundzie 1, teraz nie powtarzałem.

TESTY (własny świeży worktree na ocenianym commicie):
- run.sh all medium rc=0 (17/17); all high rc=1, jedyny FAIL to animals; lista CI high rc=0, msaa samples=4 w 16/16
- negatywy metals / animals / camps / hills, medium i high: 8/8 rc=1, wartości równe README
- web.png i rust.png bajtowo równe klatkom PRZED Operatora poza sceną metals
- cargo test 806 passed / 0 failed / 1 ignored; --features gpu 916 / 0 / 2
- fmt, clippy CPU i gpu (-D warnings), actionlint, git diff --check: rc=0
- NIE uruchomiono: MSRV 1.87. Stanu PRZED nie budowałem od nowa, użyłem klatek Operatora.

BLOKADY: brak. Stan znany, nie wada tej paczki: run.sh all high pozostaje rc=1 przez animals (dispatch to dopuszcza, scena słusznie poza listą high); brak samej miedzi nadal niewykrywany (opisane w README).
RUNDY: 2/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO

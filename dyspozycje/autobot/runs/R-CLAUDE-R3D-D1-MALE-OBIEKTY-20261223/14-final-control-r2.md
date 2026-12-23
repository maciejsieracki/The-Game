STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-MALE-OBIEKTY-20261223
GOAL: (a) przyczyna różnicy animals/high (artefakt referencji czy wada portu); (b) negatyw metals z wyraźnym marginesem; progi bez zmian.

ZMIANY/COMMIT: oceniany 89809b4f0a032934e5fdea916f8d4c97582a9e8d; merge-base = baza 017eafde0. Kodu nie zmieniałem, nic nie commitowałem.
Zakres 4 pliki, wszystkie w allowliście: rust-renderer.yml (tylko komentarz), tests/gpu_web_compare.rs (kolejność METALS + komentarz), web_compare/README.md, web_compare/render-web.mjs (WEB_COMPARE_ANGLE, domyślnie swiftshader). src/, compare.mjs, progi i lista high bez zmian.

(a) TEZA O ARTEFAKCIE REFERENCJI POTWIERDZONA. Świeży worktree, świeży build weba z pinu, własne klatki, własna łatka odbicia i 1/16 px na kopii crate'a (kopia bez zmiennych daje rust.png identyczny bajtowo). High, SSIM / MAE:
| para | animal@10,8 | animal@12,5 | animal@13,10 |
| web SwiftShader - Rust (bramka) | 0,8597 / 1,09 FAIL | 0,9848 / 1,33 | 0,9682 / 0,96 |
| web SwiftShader - web llvmpipe, bez Rust | 0,8980 / 0,84 FAIL | 0,9956 / 0,43 | 0,9883 / 0,57 |
| web llvmpipe - Rust | 0,9522 / 0,66 | 0,9881 / 1,10 | 0,9652 / 1,15 |
| web llvmpipe - Rust odwrócony w Y | 0,9998 / 0,15 | 1,0000 / 0,00 | 0,9966 / 0,07 |
- Ten sam test odwrócenia na innych scenach: hills 0,9980-1,0000 (4 ROI), metals 0,9968-0,9999 (4 ROI). Zgodność nie jest przypadkiem jednego ROI.
- Rust wobec web SwiftShader, animal@10,8: samo 1/16 px 0,9466 / 0,97; samo odbicie 0,8982 / 0,76; oba 0,9020 / 0,73. Zgodne z README po rundzie 2 co do ostatniej cyfry.
- Backendy sprawdzone zapytaniem GL: SwiftShader i Mesa llvmpipe, oba SUBPIXEL_BITS = 4, 4 próbki.
- Model CPU (skrypt Operatora, AMB=0.3, moje klatki): Rust MAE 0,45, 0/15 px > 8; web SwiftShader 10/15 px > 8; web llvmpipe z odbiciem 0,37 przy 8 bitach, 3,75 przy 4.
- Geometria (skrypt I zrzuty Operatora, nie generowałem ich od nowa): max 6,7e-7 jednostki świata, 2,3e-5 px, kolor 0.
- Medium: animal@12,5 i @13,10 bez różnic pikseli > 1; w animal@10,8 różnią się 4 piksele na obrzeżu ROI, w kolorach podłoża, poza środkowym obszarem 7x6 px modelu.
Pozostaje niewyjaśnione (README mówi to wprost): po obu zmianach Rust nadal nie pokrywa się w pełni ze SwiftShaderem.

(b) NEGATYW METALS POTWIERDZONY, metal@10,8, próg 0,90 (medium / high):
- bez złota (stan obecny): 0,8234 / 0,8293, rc=1; margines 0,077 / 0,071
- bez cyny (stan poprzedni): 0,8818 / 0,8787; margines 0,018 / 0,021
- bez miedzi: 0,9239 / 0,9357, niewykrywane (znana luka sprzed tematu, opisana w README)
- pozytyw PASS, najgorsze ROI metal@12,5 0,9871 / 0,9721

TESTY (na ocenianym commicie):
- run.sh all medium rc=0 (17/17); all high rc=1, 16/17 PASS, jedyny FAIL to animals; msaa samples=4 w 17/17
- listy CI high (16 scen) nie uruchamiałem osobno: wszystkie jej sceny mają PASS w przebiegu all high
- negatywy metals / animals / camps / hills, medium i high: 8/8 rc=1, wartości równe README
- web.png i rust.png bajtowo równe klatkom PRZED Operatora wszędzie poza metals (stanu PRZED nie budowałem od nowa)
- cargo test 806 passed / 0 failed / 1 ignored; --features gpu 916 / 0 / 2
- fmt, clippy CPU i gpu (-D warnings), actionlint, git diff --check: rc=0
- NIE uruchomiono: MSRV 1.87, workflow na GitHub

BLOKADY: brak.
DO INTEGRACJI:
1. origin/rust-port-wip/civ3-claude-20261220 poszedł do przodu (0ca5ba30) i zmienia rust-port/renderer/src/view* oraz tests/view_frame.rs. Próbne scalenie (git merge-tree) bez konfliktów, ale bramki trzeba powtórzyć na stanie scalonym; moje wyniki dotyczą samego 89809b4f.
2. „run.sh all high” zostaje rc=1 przez animals. Dispatch dopuszcza taki wynik (a); scena słusznie poza listą high.
RUNDY: 2/5
NASTĘPNY KROK: integracja orkiestratora (scalenie + bramki na stanie scalonym)
DEPLOY/PUSH: NIE WYKONANO

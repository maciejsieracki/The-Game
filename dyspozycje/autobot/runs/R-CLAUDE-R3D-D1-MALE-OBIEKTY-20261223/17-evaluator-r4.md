STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-MALE-OBIEKTY-20261223
GOAL: (a) przyczyna różnicy animals/high (artefakt referencji czy wada portu); (b) negatyw metals z wyraźnym marginesem; progi bez zmian. Runda 4: poprawka tabeli README i ważność liczb na bazie 20d43dc10.

ZMIANY/COMMIT: oceniany ee824d81cd944437ee49cd985159162de3e7efcd, baza (i merge-base) 20d43dc10. Kodu nie zmieniałem. Przeczytany cały diff: 4 pliki, wszystkie w allowliście. rust-renderer.yml to tylko komentarz; src/, compare.mjs, progi i lista high bez zmian. Runda 4 zmienia wyłącznie 8 wierszy README web_compare.

USTALENIE Z RUNDY 3: naprawione. Własny pomiar MASKED MAE / BAD% / SSIM zgadza się z README w 8/8 wierszy (metals, animals, camps, hills; medium i high). Pozostałe kolumny (najgorsze ROI, wynik, negatyw) też zgodne.

(a) TEZA O ARTEFAKCIE REFERENCJI POTWIERDZONA. animals/high nadal FAIL, więc scena słusznie poza listą high. SSIM / MAE:
| para (high) | animal@10,8 | animal@12,5 | animal@13,10 |
| web SwiftShader - Rust (bramka) | 0,8597 / 1,09 FAIL | 0,9848 / 1,33 | 0,9682 / 0,96 |
| web SwiftShader - web llvmpipe, bez Rust | 0,8980 / 0,84 FAIL | 0,9956 / 0,43 | 0,9883 / 0,57 |
| web llvmpipe - Rust | 0,9522 / 0,66 | 0,9881 / 1,10 | 0,9652 / 1,15 |
| web llvmpipe - Rust odwrócony w Y | 0,9998 / 0,15 | 1,0000 / 0,00 | 0,9966 / 0,07 |
- Tabela README zgodna co do ostatniej cyfry. Kontrola odwrócenia na innych scenach: hills 0,9980-1,0000, metals 0,9968-0,9999.
- animal@10,8 wobec web SwiftShader: samo 1/16 px 0,9466 / 0,97; samo odbicie 0,8982 / 0,76; oba 0,9020 / 0,73. Kopia z łatką, ale bez włączonych zmiennych, daje rust.png identyczny bajtowo.
- Model CPU (skrypt Operatora, AMB=0.3, moje klatki): Rust MAE 0,45, 0/15 px > 8; web SwiftShader 10/15 px > 8.
- Medium: animal@12,5 i @13,10 bez różnic pikseli > 1; w animal@10,8 różnią się 4 piksele podłoża na obrzeżu ROI.
- Geometria: 6,7e-7 jednostki świata, 2,3e-5 px, kolor 0. To przeliczenie zrzutów Operatora sprzed przebazowania; zrzutów nie generowałem od nowa.

(b) NEGATYW METALS POTWIERDZONY, metal@10,8, próg 0,90 (medium / high):
- bez złota (stan obecny): 0,8234 / 0,8293, rc=1; margines 0,077 / 0,071
- bez cyny (stan poprzedni): 0,8818 / 0,8787, rc=1; margines 0,018 / 0,021
- bez miedzi: 0,9239 / 0,9357, rc=0, niewykrywane (znana luka, opisana w README i komentarzu testu)
- pozytyw PASS, najgorsze ROI metal@12,5 0,9871 / 0,9721
Komentarze w gpu_web_compare.rs i rust-renderer.yml dotyczące metals i animals/high są aktualne.

TESTY (własny świeży worktree, świeży build weba z pinu, na ocenianym commicie):
- run.sh all medium rc=0 (17/17); all high rc=1, 16/17, jedyny FAIL to animals; msaa samples=4 w 17/17
- lista CI high (16 scen) nie uruchamiana osobno; wszystkie jej sceny PASS w przebiegu all high
- negatywy metals / animals / camps / hills, medium i high: 8/8 rc=1, SSIM równe README
- cargo test: 811 passed / 0 failed / 1 ignored; --features gpu 922 / 0 / 2
- fmt, clippy CPU i gpu (-D warnings), actionlint, git diff --check: rc=0
- Warianty bez cyny i bez miedzi: pierwsza próba rc=128 (moja kopia crate'a poza repo git), powtórzone w worktree, plik testu przywrócony z kopii.
- NIE uruchomiono: MSRV 1.87, workflow na GitHub

UWAGA POZA ZAKRESEM (sprzed tematu, bez wymogu naprawy): po DEKOR-PARYTET nieaktualne są starsze pomiary tła: README, tabele z 2026-12-22 (terrain 0,85 / 0,72 / 0,9573, teraz 0,28 / 0,18 / 0,9942) oraz „cities/units masked MAE ~1.3, SSIM ~0.97” w rust-renderer.yml (teraz 0,78 / 0,77 i 0,98).

BLOKADY: brak. „run.sh all high” rc=1 przez animals dopuszcza dispatch.
DO INTEGRACJI: origin/rust-port-wip/civ3-claude-20261220 jest już na 1fdb59a0; względem 20d43dc10 nie zmienia rust-port/renderer ani rust-renderer.yml, więc pomiary renderera powinny pozostać ważne.
RUNDY: 4/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO

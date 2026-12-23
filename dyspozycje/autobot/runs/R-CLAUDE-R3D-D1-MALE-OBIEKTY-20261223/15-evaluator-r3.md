STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-MALE-OBIEKTY-20261223
GOAL: (a) przyczyna różnicy animals/high (artefakt referencji czy wada portu); (b) negatyw metals z wyraźnym marginesem; progi bez zmian. Runda 3: ważność liczb i bramek po przebazowaniu.

ZMIANY/COMMIT: oceniany d91f136657411918b6cd6c67ded5e21dd48ce357, baza (i merge-base) 20d43dc10. Kodu nie zmieniałem. Przeczytany cały diff: 4 pliki, wszystkie w allowliście. rust-renderer.yml to tylko komentarz; src/, compare.mjs, progi i lista high bez zmian.

USTALENIE DO NAPRAWY (sama dokumentacja):
rust-port/renderer/tools/web_compare/README.md, tabela „Measurement” w sekcji „Scenes 3”, linie 224-231, kolumna „MASKED MAE / BAD% / SSIM”: wszystkie 8 wierszy jest nieaktualnych, bo wydmy i oazy zmieniły tło klatki Rust. Zmierzone na d91f13665:
| scena | jakość | README | zmierzone |
|---|---|---|---|
| metals | medium | 0.25 / 0.42 / 0.9851 | 0.10 / 0.12 / 0.9937 |
| metals | high | 0.89 / 0.33 / 0.9734 | 0.72 / 0.03 / 0.9810 |
| animals | medium | 0.34 / 0.59 / 0.9804 | 0.12 / 0.16 / 0.9913 |
| animals | high | 0.95 / 0.47 / 0.9713 | 0.71 / 0.04 / 0.9810 |
| camps | medium | 0.46 / 0.83 / 0.9752 | 0.09 / 0.10 / 0.9934 |
| camps | high | 1.15 / 0.75 / 0.9641 | 0.75 / 0.03 / 0.9808 |
| hills | medium | 0.25 / 0.30 / 0.9876 | 0.16 / 0.12 / 0.9929 |
| hills | high | 0.90 / 0.22 / 0.9775 | 0.80 / 0.04 / 0.9823 |
Poprawka: podmienić tę kolumnę w 8 wierszach. Pozostałe kolumny tabeli (najgorsze ROI, wynik, negatyw) są aktualne.

POZOSTAŁE LICZBY TEMATU AKTUALNE (zmierzone od nowa):
- Komentarz rust-renderer.yml: 0,8597 / 1,09 / 0,26 w high, 0,9992 w medium, web SwiftShader - web llvmpipe 0,8980. Zgodne.
- Komentarz METALS w gpu_web_compare.rs (medium / high): złoto 0,8234 / 0,8293, cyna 0,8818 / 0,8787, miedź 0,9239 / 0,9357 (niewykrywana, rc=0). Zgodne.
- README „Small objects in high”: cała tabela 4x3 i punkt o 1/16 px zgodne co do ostatniej cyfry. animal@10,8 wobec web SwiftShader: 1/16 px 0,9466 / 0,97; odbicie 0,8982 / 0,76; oba 0,9020 / 0,73. Model CPU: Rust MAE 0,45, 0/15 px > 8; web 10/15.
- Geometrii (6,8e-7 / 2,3e-5 px) nie generowałem od nowa; model na dawnym zrzucie geometrii dalej trafia w nową klatkę Rust, a ROI zwierząt się nie zmieniły.

(a) TEZA O ARTEFAKCIE REFERENCJI NADAL PRAWDZIWA. animals/high nadal FAIL (animal@10,8 SSIM 0,8597), więc scena słusznie poza listą high. Web llvmpipe - Rust odwrócony w Y: 0,9998 / 1,0000 / 0,9966; kontrolnie hills 0,9980-1,0000, metals 0,9968-0,9999.
(b) NEGATYW METALS: margines 0,077 medium / 0,071 high, rc=1. Pozytyw PASS, najgorsze ROI metal@12,5 0,9871 / 0,9721.

TESTY (własny świeży worktree i świeży build weba z pinu, na ocenianym commicie):
- run.sh all medium rc=0 (17/17); all high rc=1, 16/17, jedyny FAIL to animals; msaa samples=4 w 17/17
- lista CI high (16 scen) nie uruchamiana osobno; wszystkie jej sceny PASS w przebiegu all high
- negatywy metals / animals / camps / hills, medium i high: 8/8 rc=1; SSIM równe README
- cargo test: 811 passed / 0 failed / 1 ignored; --features gpu 922 / 0 / 2
- fmt, clippy CPU i gpu (-D warnings), actionlint, git diff --check: rc=0
- NIE uruchomiono: MSRV 1.87, workflow na GitHub

UWAGI POZA ZAKRESEM (sprzed tematu, bez wymogu naprawy): po DEKOR-PARYTET nieaktualne są też starsze pomiary tła w README: tabela „Measurement 2026-12-22” (np. terrain 0,85 / 0,72 / 0,9573, teraz 0,28 / 0,18 / 0,9942) oraz „cities/units masked MAE ~1.3, SSIM ~0.97” w rust-renderer.yml (teraz ok. 0,78 i 0,98). Pierwsza ma datę pomiaru.

BLOKADY: brak. „run.sh all high” rc=1 przez animals dopuszcza dispatch.
DO INTEGRACJI: origin/rust-port-wip/civ3-claude-20261220 jest już na 78785842e; moje wyniki dotyczą bazy 20d43dc10.
RUNDY: 3/5
NASTĘPNY KROK: Obrona (8 komórek README), potem Final Control
DEPLOY/PUSH: NIE WYKONANO

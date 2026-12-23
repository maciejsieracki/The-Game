# FINAL CONTROL r3

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-REFERENCJA-HIGH-LLVMPIPE-20261223
GOAL: referencja web_compare w high renderowana na Mesa llvmpipe zamiast SwiftShadera, animals na liście high, bez zmiany progów i kodu renderera.

ZMIANY/COMMIT: oceniony stan 4c2b5720cd5df9e552502a5725e00ce3c84d8c3a. FC nie zmieniał kodu i nie commitował.
- merge-base z d4580e9be0a110181d8323cea281fae2b0959965 = ta baza.
- 11 plików w diffie, wszystkie w allowliście: web_compare/**, gpu_web_compare.rs (tylko komentarze), rust-renderer.yml, 00-dispatch.md. Bez zmian w renderer/src, src-tauri, engine, gra/ i w progach compare.mjs.
- r3 względem ed2239f4: dwie linie README, Chromium 153 na 159. Zgodne z lokalną binarką: 159.0.8154.112.

## Zarzuty
Brak zarzutów, więc brak orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## Kryteria końca (pomiar własny w świeżym worktree)
1. SPEŁNIONE. High na llvmpipe: 24/24 scen PASS (rc 0), także animals. PRZED (ten sam Rust, SwiftShader): progi klatki i ROI spełniały 23 sceny, nie spełniała animals (animal@10,8 SSIM 0,8597). PO: 0,9522. Lista high w CI ma wszystkie 24 sceny.
2. SPEŁNIONE. Żadna maskowana metryka klatki w high się nie pogorszyła. Co najmniej jedną gorszą metrykę ma 53 z 191 ROI, w tym 29 w clouds, jak w README. Największe pogorszenia też się zgadzają: SSIM 0,9409 na 0,9309 (borders border1@13,5>13,6), MAE +0,22 (borders border0@11,8>12,7), BAD% +0,20 (hills hill@17,8). Wszystkie w progach.
3. SPEŁNIONE. Odczyt WebGL w każdej z 24 scen: llvmpipe, samples=4, zapisany w web-gl.json i metrics.json. Wymuszony SwiftShader w high: 24/24 scen FAIL na kontroli referencji. check-reference.sh: rc 0 (ze sterownikiem klatka powstaje, z ukrytym sterownikiem EGL jest błąd); reference.test.mjs 4/4.
4. SPEŁNIONE. Medium: 24/24 PASS, SwiftShader, samples=0. Klatki web z narzędzi bazy i z tego stanu są identyczne bajtowo w 24/24 scenach, a kod Rust się nie zmienił.
5. SPEŁNIONE. Negatywy high: 20/20 scen z obiektami FAIL przez ROI, klatka nadal PASS. Najmniejszy margines: metals 0,0709. Wartości high zgodne z README.
6. SPEŁNIONE lokalnie. Krok CI instaluje libegl1; actionlint rc 0. Workflow nie był uruchomiony na GitHub i README mówi to wprost.
7. SPEŁNIONE. README i komentarze yml opisują nową referencję.
8. SPEŁNIONE. 68 wierszy tabel README (24 medium, 24 high, 20 negatywów high) porównano skryptem z własnym pomiarem: 0 rozbieżności. Tabele scen cudów i units_era oraz liczby cities/units w yml są z nimi zgodne.

TESTY:
- cargo fmt --check, clippy -D warnings bez cech i z gpu: rc 0
- cargo test --locked --all-targets: 814 passed, 0 failed, 1 ignored
- cargo test --locked --all-targets --features gpu: 928 passed, 0 failed, 2 ignored
- actionlint rc 0; git diff --check czysto
- Pierwsze wywołanie check-reference.sh dało rc 1 z winy skryptu FC (katalog bez map.json); powtórzone z kompletnym katalogiem: rc 0.

Nie powtórzono w tej rundzie: negatywów medium, pominięć pojedynczych obiektów (poza pierwszym w scenie), eksperymentu z odwróceniem Y, pomiaru w czystym Ubuntu 24.04. Te liczby README nie są potwierdzone przez ten raport.

Granice dowodu:
- Rust (lavapipe) i referencja high (llvmpipe) to ten sam rasteryzer Mesa. Zgodność nie dowodzi zgodności na fizycznym GPU; README i yml to mówią.
- CI użyje Chromium 149 z playwright-core pina, lokalnie mierzono na 159. Pierwszy przebieg na GitHub trzeba sprawdzić po pushu, także czas zadania (limit 45 min, w high 24 sceny zamiast 16).

BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: integracja przez orkiestratora, potem sprawdzenie zadania web-compare na GitHub.
DEPLOY/PUSH: NIE WYKONANO

Sprzątanie: worktree FC, katalog roboczy i .target usunięte.

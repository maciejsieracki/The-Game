STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-MALE-OBIEKTY-20261223
GOAL: (a) przyczyna różnicy animals/high (artefakt referencji czy wada portu); (b) negatyw metals z wyraźnym marginesem; progi bez zmian.

ZMIANY/COMMIT: 4c61d44125452eba073b138365ef1c82a48664f9 (gałąź claude-wip/d1-male-obiekty, baza 017eafde0), 4 pliki:
- rust-port/renderer/tests/gpu_web_compare.rs: METALS = złoto, miedź, cyna, żelazo (negatyw usuwa złoto zamiast cyny) + komentarz.
- rust-port/renderer/tools/web_compare/render-web.mjs: opcjonalna zmienna diagnostyczna WEB_COMPARE_ANGLE (domyślnie swiftshader, czyli jak dotąd; CI jej nie ustawia).
- rust-port/renderer/tools/web_compare/README.md: sekcja „Small objects in high”, liczby metals.
- .github/workflows/rust-renderer.yml: tylko komentarz przy kroku high; lista scen BEZ ZMIAN.
Renderer (src/), compare.mjs i progi bez zmian.

(a) WYNIK: artefakt rasteryzera referencji, nie wada portu. animals/high NADAL FAIL (SSIM 0,8597), więc sceny NIE dopisano do listy high.
Dowody (ROI animal@10,8, o ile nie podano inaczej):
1. Geometria i kolory: wszystkie wierzchołki 444+384+144 trójkątów, ta sama kolejność; max |Δ| 6,8e-7 jednostki świata, 2,3e-5 px, kolor 0. W medium (bez MSAA) piksele modeli są równe.
2. MSAA i resolve: niezależny model CPU (4 standardowe próbki, 1/256 px, głębia, Lambert, resolve w sRGB) przewiduje 15/15 pokrytych pikseli klatki Rust (MAE 0,45; 0 px z błędem > 8). Na klatce web ten sam model myli się w 10/15.
3. Ta sama strona web na Mesa llvmpipe (WEB_COMPARE_ANGLE=gl-egl), SSIM / MAE dla animal@10,8 | @12,5 | @13,10:
   web SwiftShader – Rust (bramka):           0,8597/1,09 | 0,9848/1,33 | 0,9682/0,96
   web SwiftShader – web llvmpipe (bez Rust): 0,8980/0,84 | 0,9956/0,43 | 0,9883/0,57
   web llvmpipe – Rust:                       0,9522/0,66 | 0,9881/1,10 | 0,9652/1,15
   web llvmpipe – Rust rysowany „do góry nogami”: 0,9998/0,15 | 1,0000/0,00 | 0,9966/0,07
   Referencja nie osiąga 0,90 nawet sama ze sobą na innym rasteryzerze.
4. Mechanizm: SwiftShader zgłasza SUBPIXEL_BITS=4 (1/16 px), llvmpipe ma 8; bufor WebGL jest odwrócony w Y, więc wzór 4 próbek jest w obrazie odbity w pionie.
5. Cienie: wyłączenie ich w Rust pogarsza MAE (0,15 → 0,45 wobec web llvmpipe), nie są przyczyną.
Granica dowodu: odbicie + 1/16 px wprowadzone do Rust daje wobec SwiftShadera 0,9020, a nie ~1. Kilka pikseli bydła dalej różni się jedną próbką; reszty zachowania SwiftShadera nie wyjaśniono. Wiersz 4 tabeli i ten punkt to eksperyment na kopii poza repo, łatki nie ma w commicie.

(b) WYNIK: SSIM usuniętego obiektu metal@10,8 w negatywie (próg 0,90):
   medium 0,8818 → 0,8234; high 0,8787 → 0,8293 (margines 0,018/0,021 → 0,077/0,071).
   Pozytyw metals PASS: najgorsze ROI metal@12,5 bez zmian, 0,9871 medium / 0,9721 high.

TESTY (PRZED → PO):
- run.sh all medium: rc=0 (17/17) → rc=0 (17/17)
- run.sh all high: rc=1 (16/17, FAIL animals) → rc=1 (16/17, FAIL animals)
- lista CI high (16 scen): PO rc=0, msaa samples=4 w 16/16
- web.png i rust.png identyczne bajtowo przed/po we wszystkich scenach poza metals
- negatywy PO 8/8 rc=1 (SSIM medium / high): metals 0,8234/0,8293; animals 0,3812/0,4396; camps 0,4452/0,4857; hills 0,7316/0,7693. Dla metals wartości PRZED zmierzone na kopii; negatywów pozostałych scen ROI nie uruchamiano.
- cargo test: 806 passed, 0 failed, 1 ignored → tak samo; --features gpu: 916 passed, 0 failed, 2 ignored → tak samo
- fmt, clippy (CPU i gpu, -D warnings): rc=0 → rc=0; PO actionlint rc=0, git diff --check rc=0
- Po bramkach zmieniono już tylko jedną liczbę w README (metals medium SSIM 0,9852 → 0,9851).
Środowisko: doinstalowano mesa-vulkan-drivers 25.2.8, actionlint 1.7.12. Klon jest płytki i nie ma pinu 07d2fbd72, więc pobrano go do osobnego repo w scratchpadzie. MSRV 1.87 (job CI) NIE uruchomiono. CARGO_TARGET_DIR usunięty.

BLOKADY / UWAGI:
1. Bramka „run.sh all high” dosłownie niespełniona (rc=1 przez animals), jak przed zmianą. Do decyzji orkiestratora: przyjąć jako artefakt referencji albo osobnym tematem zmienić referencję high na web llvmpipe (tam Rust ma 0,9522 / 0,9881 / 0,9652 = PASS). Pozostałych scen high wobec takiej referencji i niezmienionego Rust nie oceniono.
2. Brak samej miedzi nadal nie jest wykrywany przez progi (SSIM 0,924 medium / 0,936 high); luka istniała wcześniej.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (runda 1)
DEPLOY/PUSH: NIE WYKONANO

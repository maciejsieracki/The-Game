# FINAL CONTROL r2 — R-CLAUDE-R3D-D1-CI-MAP-FLAT-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-CI-MAP-FLAT-20261230
GOAL: krok web compare w CI zielony, a ROI nadal wykrywa brak lub zły model złoża.
ZMIANY/COMMIT: stan końcowy 19625399fb34331731d1511908304e122903cbd5 (claude-wip/d1-ci-map-flat), baza 93d08ccf9fa1a8b99fbe2ecf1c37e2dbe0dec1f7 (merge-base zgodny). Zakres: 00-dispatch.md, `rust-port/renderer/tests/gpu_web_compare/catalog.rs` (heks soli w map_flat: łąka -> równina, plus komentarz), `rust-port/renderer/tools/web_compare/README.md`. Wszystko w allowliście; `src/`, `compare.mjs`, `.github/`, `gra/` bez zmian. FC nic nie poprawiał ani nie commitował.
BLOKADY: brak.
RUNDY: 2/10.
NASTĘPNY KROK: integracja przez orkiestratora, potem potwierdzenie zielonego CI po wypchnięciu -fc.
DEPLOY/PUSH: NIE WYKONANO.

## Zarzuty

**1. NAPRAW — wykonane w 19625399f; nic więcej do poprawy.** Zarzut był zasadny, odpowiedź jest prawdziwa.

Pomiar własny na klatce sprzed zmiany (katalog z 93d08ccf9, web medium). Piksele nakładki liczone geometrycznie (pryzmy 1.008 R, y = 0.46, kamera ze scene.json), luma według wzoru z compare.mjs:

| ROI soli | piksele łąka/równina i różnica luminancji |
|---|---|
| #0 | 9 px po 52.8 |
| #1 | 1 px po 52.8 |
| #2 | 6 px po 52.8 i 6 px po 38.4 |
| #3 | 0 |
| #4 | 13 px po 38.4 |

- README.md (akapit "Ground under a small object") ma teraz "against about 38 to 53 between meadow and plain at these ROIs before the move". Zgadza się z pomiarem.
- Po przeniesieniu znacznika żaden ROI soli nie ma piksela łąka/równina; zostają tylko pary odcieni równiny 6.2 / 8.3 / 14.5.
- Sprostowanie "45-53" jest w opisie commita 19625399f, z liczbami 38.4 i 52.8. Historii nie przepisano.

Pozostałe tezy tego akapitu, sprawdzone przy okazji:
- Mesa 26.2.4 rysuje 6 px ROI #2 inaczej niż web i Mesa 25.2.8: potwierdzone.
- Syntetyczne odwrócenie odcieni (50 px, obie wersje Mesa): najniższy #4 = 0.9353, zgodnie z "0.935".
- farma@15,8: 0.9391 (25.2.8) i 0.9573 (26.2.4): potwierdzone.
- Tylko ROI soli i rudy mają w map_flat 4-6 okien SSIM; pozostałe mają co najmniej 9: potwierdzone.

## Środowiska pomiaru

- Lokalnie: Mesa 25.2.8, Chromium 159.
- Jak w CI: kontener ubuntu:26.04 z `mesa-vulkan-drivers=26.2.4-1ubuntu1~26.04.1` (amd64v3), `libllvm22 22.1.2`, `libegl-mesa0 26.2.4`, czyli te same pakiety co w logu joba 163568838442. Klatki Rust z binarek testu zbudowanych na bazie i na stanie końcowym; web high rysowany w kontenerze (llvmpipe 26.2.4).

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1. Mechanizm udowodniony liczbami z obu środowisk albo odtworzony | Log CI (`gh api .../jobs/163568838442/logs`): #1 SSIM 0.8906. Kontener z bazą daje w medium i high wartości identyczne z logiem (medium: 0.9599 / 0.8906 / 0.9230 / 0.9949 / 0.9110; high: 0.9467 / 0.9508 / 0.9650 / 0.9710 / 0.9793). Lokalnie baza: #1 0.9973. Porównanie klatek Rust w ROI #1: różni się dokładnie 1 px (367,185): web i 25.2.8 luma 131.3, 26.2.4 luma 78.5; piksel leży w nakładce 16,6 (równina) i 16,7 (łąka) | spełnione |
| K2. Naprawa usuwa przyczynę; progi bez zmian, ROI nie usunięte ani nie rozmyte | `git diff 93d08ccf9..HEAD`: tylko teren heksa 16,7. map.json różni się jednym heksem; scene.json: 26 ROI o identycznych prostokątach, ta sama kamera; progi w metrics.json 8 / 12 / 0.90. Nakładek łąka/równina w ROI soli: przed 9/1/12/0/13 px, po 0 | spełnione |
| K3. Negatywy map_flat nadal czerwone (brak i podmiana złoża) | `WEB_COMPARE_DROP_LABEL=zloze_sol@16,7` i `WEB_COMPARE_SWAP_LABEL=zloze_sol@16,7={cyna,miedz,zelazo,zloto,glina}`, medium i high: 12/12 rc=1, we wszystkich czerwone wszystkie 5 ROI soli; najwyższe SSIM w tych przebiegach 0.6550 | spełnione |
| K4. `run.sh all` medium i high rc 0; margines podany; pozostałe klatki bez zmian albo wymienione | `WEB_COMPARE_SCENES=all run.sh`, medium i high: rc 0, po 66 scen, 0 czerwonych. Sól map_flat medium: 0.9948 / 0.9947 / 0.9878 / 0.9964 / 0.9422 (min. margines +0.042); high: 0.9749 / 0.9850 / 0.9717 / 0.9703 / 0.9812 (+0.070). Najniższy z 68 ROI złóż: medium zloze_rudy map_flat 0.9285, high zloze_zelazo map_hills 0.9149. Zmienione klatki: tylko map_flat (`FLAT_ITEMS` używa jedynie ta scena); farma@15,8 medium 0.9873 -> 0.9391, wymienione w README | spełnione |
| K5. Ryzyko środowiska CI opisane i sprawdzone; bez twierdzenia o zielonym CI przed wypchnięciem | Stan końcowy na pakietach Mesa z CI: map_flat PASS w medium i high. Medium: sól 0.9948 / 0.9947 / 0.9728 / 0.9964 / 0.9372 (min. margines +0.037), farma 0.9573. High: 0.9749 / 0.9850 / 0.9656 / 0.9703 / 0.9837, farma 0.9691. Najgorszy przypadek dla farma@15,8 (55 px nakładki w drugim kolorze, CI medium): 0.9366. Ostatnie czerwone runy wip (52839378888, 52863553585) padają tylko na map_flat. README opisuje mechanizm i regułę | spełnione |

GOAL "krok web compare w CI zielony": nie da się zmierzyć przed wypchnięciem (brak pusha); zastępczo pomiar z K5. Druga część GOAL (ROI wykrywa brak i zły model) zmierzona w K3.

## TESTY (bramki na stanie 19625399f)

- `cargo +1.100.1 fmt --check`: rc 0.
- `cargo +1.100.1 clippy --all-targets -D warnings`, bez cech i `--features gpu`: rc 0.
- `cargo +1.100.1 test --all-targets`: 854 zaliczone, 0 błędów.
- `cargo +1.100.1 test --features gpu -- --test-threads=1`: 999 zaliczonych, 0 błędów, 0 pominięć z braku adaptera.
- `cargo +1.88 check --all-targets --features gpu`: rc 0.
- `node tools/check-web-compare-high.mjs`: rc 0 (66/66).
- `node tools/bramki-przed-push.mjs --base 93d08ccf9` (`--plan` i szybkie): rc 0; długie i tylko-CI przez ten skrypt nieuruchomione.
- `git diff --check 93d08ccf9..HEAD`: rc 0.
- src-tauri i client: nie uruchamiane, bo `src/` bez zmian.
- actionlint: nie uruchamiany, `.github/` identyczne z bazą.

## Uwagi (bez poprawki przed integracją)

1. Zielone CI potwierdzi dopiero wypchnięcie. Chromium w CI to 149, tu 159; wartości bazy odtworzyły się mimo to co do czwartego miejsca. Artefaktów z runu CI nie pobrano (host blokowany przez proxy), porównanie opiera się na logu.
2. Gałąź wip przesunęła się do 8634842ed (nowe sceny, zmiany w run.sh, entry.ts, reference.mjs, README, workflow). `git merge-tree` z 19625399f jest czysty, ale nowych scen ta kontrola nie obejmuje.
3. farma@15,8 przejęła nakładkę łąka/równina (30 okien, margines w CI +0.057 medium). Zapisane w README; nie jest wadą.

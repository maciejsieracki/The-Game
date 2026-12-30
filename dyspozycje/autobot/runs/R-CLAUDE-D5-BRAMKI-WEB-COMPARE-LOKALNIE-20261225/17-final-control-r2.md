> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-WEB-COMPARE-LOKALNIE-20261225
GOAL: Kto zmienia renderer, może przed pushem jednym poleceniem porównać z webem wybrane sceny; gdy narzędzi brakuje, dostaje NIE SPRAWDZONO z gotowym poleceniem, nigdy zielone.
ZMIANY/COMMIT: Badany stan 91563c924ca083f36ae63aba7a4b65304ca3557d (gałąź claude-wip/d5-wc-lokalnie, baza 8732ae63d, merge-base zgodny). Zakres zgodny z allowlistą: tools/web-compare-lokalnie.mjs, tools/web-compare-lokalnie.test.mjs, tools/bramki-przed-push.mjs, tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs, katalog runu (5 plików). Brak zmian w rust-port/, gra/, .github/. Final Control nie zmienił kodu i nie commitował. Worktree FC (detached 91563c924) usunięty; katalogi robocze w scratchpad (cargo target, katalog roboczy web) usunięte.
TESTY: patrz tabela K1 poniżej. Skrót: node --test tools/*.test.mjs tools/i18n/*.test.mjs = 402 pass, 0 fail; node --test tools/web-compare-lokalnie.test.mjs = 28 pass; actionlint 1.7.12 .github/workflows/*.yml = exit 0; git diff --check 8732ae63d..HEAD = exit 0; KOD-EN --base 8732ae63d = 0 trafień blokujących (38 ostrzeżeń nieblokujących); prawdziwy web_compare lokalnie (terrain cities, medium i high) = ZIELONA; ta sama scena po mutacji WEB_COMPARE_DROP_OBJECT=1 = CZERWONA; bramka --pelne end-to-end = ZIELONA z notatką o Chromium.
BLOKADY: brak blokad wykonania. Jedyne ograniczenia: (a) porównanie z CI obejmuje tylko dwie sceny (terrain, cities) w medium i high, z logu jednego przebiegu CI (run 51729733267, job 159915709312, commit ac536f849; renderer, engine i gra są w tym commicie identyczne z 91563c924); (b) czasu jednej sceny nie mierzono osobno, tylko czas przebiegu dla dwóch scen na jakość; (c) Final Control nie czytał katalogu raportów (zgodnie z poleceniem), więc zarzut 4 oceniono po kodzie, nie po treści raportów.
RUNDY: 2/5
NASTĘPNY KROK: Brak kolejnej rundy kodu. Orkiestrator może przejść do integracji. Opcjonalnie (nieblokujące): nazwać w wyniku różnicę sterownika Mesa (lokalnie 25.2.8 / LLVM 20.1.2, CI 26.2.4 / LLVM 22.1.2); oraz obsłużyć CHROMIUM_PATH podany jako nazwa z PATH (N2). READY_FOR_DEPLOY wystawia orkiestrator po integracji, nie ten raport.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty (numer = numer zarzutu z dispatchu rundy 2)

Brak odpowiedzi na zarzuty w zleceniu, więc każdy zarzut liczy się jak PRZYJMUJĘ. Oceniono każdy punkt na faktycznym stanie 91563c924.

1. NAPRAW (już wykonane w gałęzi przed 91563c924; nie odtwarza się).
   - Stan z zarzutu (podpowiedź cargo/npm doklejana zawsze) dotyczy wcześniejszego stanu R1. Na 91563c924 w funkcji runGate `gate.podpowiedz` nie jest dopisywana w gałęzi brakujących wejść, a narzędzia dostają własną podpowiedź tylko wtedy, gdy są naprawdę brakujące (pole podpowiedziNarzedzi w mapie). W gałęzi kodNieSprawdzono podpowiedź nie jest dopisywana, gdy powód zawiera "co uruchomic:".
   - Reprodukcja 1 (CHROMIUM_PATH=/nonexistent/chrome, --pelne, --base 8732ae63d): wynik "nie sprawdzono: brak przegladarki /nonexistent/chrome; co uruchomic: ustaw CHROMIUM_PATH na Chromium (CI uzywa Chromium z pinu playwright-core)". Brak "brak cargo" i "brak npm" (cargo i npm są zainstalowane). Wynik NIEPELNY, exit 2.
   - Reprodukcja 2 (PATH bez ~/.cargo/bin, cargo brakuje): "brak narzedzia cargo; co uruchomic: cargo: zainstaluj Rust przez rustup (https://rustup.rs)". Tylko podpowiedź cargo.
   - Gałąź brakującego pinu: test w tools/bramki-przed-push.test.mjs (runner: a web-compare-lokalnie gate with cargo and npm present...) z fałszywym obiektem pinu i narzędziami na PATH: jedno "git fetch", bez rustup i bez "apt-get install -y npm". Test zielony.
   - Test mapy (tools/web-compare-lokalnie.test.mjs, gate map...) sprawdza narzedzia, podpowiedziNarzedzi i brak pola podpowiedz. Zielony. Zarzut 1(c) spełniony także przez test runnera, nie tylko przez test mapy.

2. NAPRAW (już wykonane; nie odtwarza się).
   - Na 91563c924 classifyRun w tools/web-compare-lokalnie.mjs (ok. l. 127-132) rozróżnia linię podsumowania run.sh bez RESULT FAIL/roi=FAIL. Sprawdzone bezpośrednim wywołaniem classifyRun: wyjście z "web render failed" i linią "scenes over the thresholds..." bez pomiaru daje CZERWONA z powodem "run.sh: sceny bez pomiaru (blad renderu) albo z bledna referencja; szczegoly w logu". Pomiar FAIL daje "sceny poza progami compare.mjs". Zielona próbka: ZIELONA. Wynik czerwony zostaje.

3. ODDAL (nieblokujące; numer linii i wyraz w zarzucie są nieścisłe).
   - tools/web-compare-lokalnie.test.mjs:311 nie zawiera słowa "brak". Ta linia to assert.doesNotMatch(plan.stdout, /przygotowanie bundla web|nie sprawdzono:/), czyli polskie literały, które muszą pasować do polskiego tekstu narzędzia.
   - Wynik KOD-EN (--base 8732ae63d, zestaw bramki): 0 trafień blokujących, 38 ostrzeżeń (nie 35), wszystkie to polskie literały w kodzie: bramki-przed-push.mjs 1, bramki-przed-push.test.mjs 4, web-compare-lokalnie.mjs 17, web-compare-lokalnie.test.mjs 16. Słowo "brak" jest w tools/bramki-przed-push.mjs:453 (literał "brak narzedzia"), nie w teście 311.
   - Polskie komunikaty narzędzi są konwencją istniejących bramek (np. "brak narzedzia" w bazowym bramki-przed-push.mjs), a komentarze w kodzie są po angielsku (KOD-EN przechodzi bez trafień). Ostrzeżenia nie wpływają na wynik.

4. NAPRAW w raporcie, nie w kodzie.
   - Kod: bramka (runGate) nadpisuje CARGO_TARGET_DIR katalogiem tymczasowym z os.tmpdir() (cargoTargetProvider, mkdtemp), usuwanym po przebiegu. Potwierdzone: po --pelne nie zostały żadne katalogi /tmp/bramki-cargo-*. Ustawiony w dispatchu CARGO_TARGET_DIR w worktree nie jest używany przez bramkę.
   - Samodzielny skrypt node tools/web-compare-lokalnie.mjs używa CARGO_TARGET_DIR z otoczenia, a gdy go nie ma, <WEB_COMPARE_WORK>/target (domyślnie ~/.cache/civ-web-compare-lokalnie/target). Ten katalog nie jest usuwany automatycznie.
   - Raporty mają podawać te faktyczne ścieżki. Final Control tej części nie potwierdza na treści raportów (nie czytał katalogu raportów).

## Tabela K1 (kryteria z dispatchu; pomiary na 91563c924)

Dopiski rund: w 00-dispatch.md (RUNDA 1/5) nie ma sekcji dopisków, więc kryteria pochodzą z całego dispatchu: B1-B8, ALLOWLISTA, PLAN TESTÓW, REGUŁA PRZECIW SAMOOSZUKIWANIU, GRANICE.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| B1: web_compare da się uruchomić w kontenerze | `node tools/web-compare-lokalnie.mjs` z WEB_COMPARE_WORK poza repo i CARGO_TARGET_DIR w scratchpad: WYNIK ZIELONA, medium i high, sceny terrain cities | spełnione |
| B1: czas przygotowania (raz) | "przygotowanie bundla web: 2,7 s" (zimny katalog roboczy, rozgrzany cache npm); ponowne użycie: 0,1 s | spełnione |
| B1: czas przebiegów, zimno (wall/user/sys całości) | 62,7 s / 76,9 s / 9,4 s; medium 51,1 s (z kompilacją renderera), high 8,9 s | spełnione |
| B1: czas przebiegów, ciepło (wall/user/sys całości) | 14,3 s / 7,8 s / 1,5 s; medium 5,3 s, high 8,8 s (dwie sceny na jakość, czas jednej sceny nie mierzony osobno) | spełnione z ograniczeniem (b) |
| B1: różnice od CI (Chromium, sterownik) | Chromium lokalnie 159.0.8154.112, pin playwright-core 149.0.7827.55. Sterownik lokalnie Mesa 25.2.8 / LLVM 20.1.2, CI Mesa 26.2.4 / LLVM 22.1.2. Adapter llvmpipe Vulkan w obu. Referencja medium: ANGLE SwiftShader w obu; high: ANGLE Mesa llvmpipe, samples=4, w obu | spełnione (sterownik nazwany tylko w logu, patrz N1) |
| B1: wynik sceny vs log CI, MAE/RMSE/BAD%/SSIM | CI run 51729733267 / job 159915709312. Medium terrain: lokalnie 0,21 / 2,27 / 0,08 / 0,9954, CI 0,20 / 2,22 / 0,08 / 0,9955. Medium cities: lokalnie 0,17 / 2,82 / 0,17 / 0,9913, CI 0,19 / 2,90 / 0,17 / 0,9913. High terrain: lokalnie 0,71 / 3,28 / 0,01 / 0,9876, CI 0,72 / 3,29 / 0,01 / 0,9875. High cities: lokalnie 0,64 / 3,22 / 0,03 / 0,9880, CI 0,66 / 3,32 / 0,03 / 0,9879. Różnice: MAE do 0,02, RMSE do 0,10, SSIM do 0,0001; BAD% i werdykt PASS identyczne. Tolerancja uzasadniona przez zgodność werdyktów compare.mjs i BAD% | spełnione |
| B2: tylko --pelne, zestaw domyślny, zmiana zestawu zmienną | Plan bez --pelne: "NIE URUCHOMIONO (dluga; zrobi CI albo --pelne)". Domyślnie terrain cities x medium high. WEB_COMPARE_SCENES i WEB_COMPARE_JAKOSCI widoczne w --plan. Brak tabeli zmienionych plików (zgodnie z dopuszczeniem) | spełnione |
| B3: katalog roboczy poza repo, używany ponownie, nic globalnie, wynik nie w repo | Katalog w WEB_COMPARE_WORK (domyślnie ~/.cache/civ-web-compare-lokalnie, poza repo). Drugi przebieg: przygotowanie 0,1 s (ponowne użycie). Instalacja tylko w $WORK/gra (git archive, npm install --no-save). git status w worktree FC pusty po przebiegach | spełnione |
| B4: brak Chromium, cargo, pinu, GPU, node: NIE SPRAWDZONO z poleceniem | Chromium: "brak przegladarki /nonexistent/chrome; co uruchomic: ustaw CHROMIUM_PATH..." (exit 3 narzędzia, exit 2 bramki). Cargo: "brak narzedzia cargo; co uruchomic: cargo: zainstaluj Rust..." (na żywo). Pin: test runnera z fałszywym obiektem (zielony). GPU/SKIPPED/libEGL: testy klasyfikatora zielone, bez odtworzenia na żywo (na tej maszynie GPU jest). node: gałąź run.error w kodzie, bez odtworzenia | spełnione (częściowo przez testy) |
| B5: różnica od CI nazwana w wyniku, ZIELONA nie obiecuje CI | Bramka --pelne: "[ZIELONA] web-compare-lokalnie ... powod: uwaga: przegladarka Chromium lokalnie 159.0.8154.112, pin playwright-core 149.0.7827.55: inna wersja niz w CI, wynik orientacyjny" | spełnione |
| B6: uczciwe zakończenie, jeśli B1 niewykonalne | Nie dotyczy: B1 wykonalne | nie dotyczy |
| B7: testy na próbkach; mutacja czerwieni bramkę w prawdziwym przebiegu | 28 testów web-compare-lokalnie zielone; testy runnera zielone. Zielona: cities medium, RESULT PASS, MAE 0,17, RMSE 2,82, BAD% 0,17, SSIM 0,9913. Mutacja WEB_COMPARE_DROP_OBJECT=1 (ta sama scena, medium): CZERWONA, "sceny poza progami compare.mjs", roi=FAIL, MAE 0,93, RMSE 9,00, BAD% 1,18, SSIM 0,9742. Mutacja z env, bez zmiany plików | spełnione |
| B8: actionlint, node --test, KOD-EN --base, git diff --check zielone | actionlint 1.7.12 .github/workflows/*.yml: exit 0. node --test tools/*.test.mjs tools/i18n/*.test.mjs: 402 pass, 0 fail. KOD-EN --base 8732ae63d: exit 0, 0 blokujących, 38 ostrzeżeń. git diff --check 8732ae63d..HEAD: exit 0 | spełnione |
| B8: domyślny przebieg bramek bez zmiany czasu | Domyślny przebieg (bez --pelne) na HEAD: exit 0, wall 5,6 s. Nowa szybka bramka web-compare-lokalnie-testy: 0,2-0,3 s. bramki-testy: 1,26 s na HEAD, 1,4-1,8 s na bazie (szum obciążenia). Wzrost ok. 0,3 s z nową bramką testów | spełnione z uwagą (+0,3 s) |
| ALLOWLISTA | git diff --stat 8732ae63d..HEAD: 10 plików, wszystkie w tools/ i katalogu runu. rust-port/ (renderer i engine), gra/ i .github/: brak zmian | spełnione |
| PLAN TESTÓW (B1, B7, B8) | Wykonane w całości, patrz wiersze B1, B7, B8 | spełnione |
| REGUŁA PRZECIW SAMOOSZUKIWANIU | Zielona scena (cities medium, RESULT PASS) i ta sama scena po mutacji (CZERWONA, roi=FAIL) wklejone wyżej | spełnione |
| GRANICE (R-PROC-AUTOBOT §9) | Bez push, merge, PR, deployu. Bez npm run build/dev w gra/ (build tylko na kopii w katalogu roboczym). Bez natywnej aplikacji Tauri. Katalog cargo tymczasowy usuwany przez bramkę (brak pozostałości). Wynik nie trafił do repo | spełnione |

## Uwagi Final Control (nieblokujące, bez rundy kodu)

- N1: Wynik nazywa różnicę Chromium, ale nie nazywa różnicy sterownika (Mesa 25.2.8 / LLVM 20.1.2 lokalnie, Mesa 26.2.4 / LLVM 22.1.2 w CI). Widoczna tylko w logu adaptera. Wymagane przez B1 jako pomiar, nie jako warunek B5. Ewentualna poprawka: dopisać notatkę o sterowniku do UWAGA-BRAMKI.
- N2: CHROMIUM_PATH podany jako nazwa z PATH (np. google-chrome, która jest zainstalowana w /usr/bin) daje "NIE SPRAWDZONO: brak przegladarki google-chrome". Preflight sprawdza existsSync na nazwie względnej, a nie na ścieżce z PATH. Potwierdzone uruchomieniem --plan. Obejście: podać ścieżkę bezwzględną. Nieblokujące (zachowanie jest bezpieczne: NIE SPRAWDZONO, nigdy zielone).
- N3: Zarzut 4 wymaga poprawki w raportach operatora (ścieżka katalogu cargo), nie w kodzie.

## Co sprawdzono i czego nie

- Sprawdzono: wszystkie punkty zarzutów na 91563c924, pomiary z tabeli K1 na tym samym stanie, zakres allowlisty względem merge-base, wynik bramki w trybie domyślnym i --pelne.
- Nie sprawdzono: treści raportów operatora i obrony (zgodnie z poleceniem, katalog raportów nie był czytany); odtworzenia na żywo braku GPU, node i pinu (pokryte testami).
- Zasoby: po pracy usunięte worktree FC i base, katalog cargo scratch (582 MB) i katalog roboczy web (229 MB). Brak pozostałości /tmp/bramki-cargo-*. Gałąź claude-wip/d5-wc-lokalnie bez zmian (91563c924).

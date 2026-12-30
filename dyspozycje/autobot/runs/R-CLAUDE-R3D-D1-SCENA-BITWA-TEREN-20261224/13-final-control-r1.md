# FINAL CONTROL r1: R-CLAUDE-R3D-D1-SCENA-BITWA-TEREN-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENA-BITWA-TEREN-20261224
GOAL: pusta plansza bitwy z kamerą bitwy weba wygląda w porcie tak jak w webie i pilnują tego stałe sceny web_compare
ZMIANY/COMMIT: oceniony stan af41d914075c361f58ba5394c93732533cf4c5c1; Final Control nie zmieniał kodu
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty
1. ODDAL (naprawione na ocenianym stanie). Kamera battle_siege to kółko −1300 (60 klatek), KeyA 8, KeyW 4 (tests/gpu_web_compare/battle.rs:77-81); krata bramy jest widoczna na obejrzanych klatkach obu stron. ROI gate ma 56x88 px. Negatyw gate, medium / high: SSIM 0.3937 / 0.3950, MAE 28.28 / 28.30, BAD 37.42 / 37.40 %, rc 1 w obu. Scena ma rc 0 i 21 ROI, w tym shadow:crown i water; klatka 0.79 / 0.03 / 0.9753 oraz 0.32 / 0.02 / 0.9852. README i opis yml mają te same liczby.
2. ODDAL (naprawione). siege_wall.rs:67 wskazuje battleScene.ts:2742, a wiersz 2742 pinu to `this.brickWallRed = opts.siege?.builtBuildingIds?.includes('mury') === true;`.

## Kryteria końca
| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| 1. Sceny battle_field, battle_desert, battle_siege w medium i high, rc 0, progi bez zmian | run.sh z WEB_COMPARE_SCENES=battle_*: rc 0 w obu jakościach. Medium: 0.40/0.00/0.9715, 0.47/0.01/0.9732, 0.79/0.03/0.9753, near 0.30/0.01/0.9901. High: 0.18/0.00/0.9895, 0.21/0.01/0.9824, 0.32/0.02/0.9852, near 0.17/0.01/0.9913. compare.mjs bez zmian (8 / 12 / 0.90) | spełnione |
| 1. Strefa rozstawiania ma ROI | battle_siege: zone-player, zone-line, zone-enemy, wszystkie PASS | spełnione |
| 1. Ten sam układ kafli, porównanie danych | battle_entry.ts porównuje tablicę kafli weba z tablicą portu: 10608 pól, 0 różnic; różnica przerywa scenę | spełnione |
| 2. Kamera: co najmniej 6 punktów, najwyżej 0,1 px, kadr domyślny i przybliżony | „web camera” w logu: 8 punktów, maxDeltaPx start 0 i end 0; sprawdzone wprost na field, desert i siege, strona przerywa scenę powyżej 0,1 px, wszystkie 4 sceny rc 0 | spełnione |
| 3. ROI na każdy rodzaj elementu i na cień słońca | listy ROI w metrics.json: kafle (równina, las, skała, rzeka, bród), korona, pień, wzgórze, krzew, woda, skała, trawa, kamyk, krzak, mur, brama, wieża, dom, dach dwuspadowy i płaski, strefy, margines, rama, podłoże, tło, shadow:crown / rock / house / tower | spełnione |
| 3. Negatywy: brak elementu | 29 uruchomień WEB_COMPARE_DROP_LABEL na jakość. Medium: wszystkie rc 1. High: rc 1 poza tile-river i tile-ford (dno pod wodą); te dwa łapie porównanie obiektów (WEB_COMPARE_BATTLE_DATA=1, rc 1), README to opisuje | spełnione (z opisanym wyjątkiem) |
| 3. Negatywy: inny kolor palety | WEB_COMPARE_BATTLE=palette: rc 1 w 4 scenach, medium i high | spełnione |
| 3. Negatywy: brak cienia | no-shadow: rc 1 w desert, siege i near, medium i high; battle_field nie ma ROI cienia (opisane) | spełnione |
| 3. Negatywy: brak mgły albo wyłączone fill | no-fog: rc 1 w battle_field w obu jakościach, pozostałe sceny przechodzą. no-fill: obraz nie łapie w żadnej scenie. Z WEB_COMPARE_BATTLE_DATA=1 oba dają rc 1 we wszystkich 4 scenach i obu jakościach („settings: 1 difference”). Powód w README | spełnione |
| 4. Różnice naprawione w kodzie używanym przez okno | MSAA: render_battle_field_texture bierze ctx.antialiased(); okno woła tę funkcję (src-tauri/src/gpu3d/battle.rs:412), a scena przez render_battle_field, które ją opakowuje. Test battle_is_antialiased_whatever_the_map_quality zielony; klatki portu 4 scen w medium i high identyczne (sha256). Czerwona cegła (brickRed) jest w SiegeWallOpts, a scena porównuje jej kolory z webem | spełnione |
| 4. Różnica poza allowlistą opisana z miejscem | README „Battle board”: okno nie dostaje brickRed, bo BattleFortDto nie ma tego pola | spełnione |
| 5. Kolejność rysowania i liczba obiektów | checkDrawOrder: wrong 0, webOnly 0 w 4 scenach (i w 61 scenach obu jakości). Obiekty porównane wiersz po wierszu: field 10623, desert 10621, siege 14135 = web | spełnione |
| 6. 57 dotychczasowych scen bez zmian | klatki portu z 6303c652a i af41d914 porównane sha256: 57 scen w medium i 57 w high plus 16 klatek warstwy cienia, razem 130 plików, 0 różnic | spełnione |
| Zakres = allowlista | merge-base = 6303c652a; 18 plików, wszystkie w allowliście (gpu/context.rs potrzebny do MSAA); bez gra/, src-tauri, engine, view-model, client | spełnione |

Nie do zmierzenia: zdanie README o 19 próbowanych kamerach (shadow:tower SSIM 0.8667-0.9408), bo lista tych kamer nie jest w repo. Wartości obecnej kamery (0.9408 / 0.9578) potwierdzone. Zdanie nie jest kryterium końca.

TESTY:
- run.sh all, 61 scen: medium rc 0, high rc 0.
- renderer: cargo test 854 passed, 0 failed; z gpu (--test-threads=1) 997 passed, 0 failed, 0 SKIPPED; clippy 1.100.1 -D warnings bez cech i z gpu rc 0; fmt rc 0; engine_inputs fmt i clippy rc 0; cargo +1.88 check z gpu rc 0.
- rust-port/client: 293 passed, 0 failed.
- src-tauri --features gpu3d: clippy --all-targets rc 0; test --lib 272 passed, 0 failed, 8 ignored.
- actionlint na rust-renderer.yml rc 0 (bez shellcheck, którego tu nie ma). bramki-przed-push: 6 szybkich zielonych, 0 czerwonych, wynik NIEPELNY (rc 2), bo actionlint wymaga tam shellcheck. git diff --check czyste.

## Uwagi (bez poprawki przed integracją)
1. README „Battle board”: liczby 77 i 3175 pikseli to piksele zmienione o ponad 8 poziomów w którymś kanale, a README nie podaje tego progu. Przy każdej różnicy jest ich 411 i 3595. Wniosek (brama była zasłonięta, teraz ją widać) się nie zmienia.
2. shadow:tower w medium ma najmniejszy zapas spośród cieni (0.9408 przy progu 0.90) i zależy od kamery; README to mówi.

WERDYKT: PASS-WITH-NOTES

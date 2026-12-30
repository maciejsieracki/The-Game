# OBRONA, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENA-BITWA-TEREN-20261224
GOAL: pusta plansza bitwy (bez oddziałów) z kamerą bitwy weba wygląda w porcie tak jak w webie, i pilnują tego stałe sceny web_compare.

Oba zarzuty są trafne i naprawione. Krata bramy jest teraz widoczna w kadrze, a negatyw bez bramy ma SSIM 0.39 przy progu 0.90.

## ODPOWIEDZI

1. PRZYJMUJĘ — nowa kamera `battle_siege` w `rust-port/renderer/tests/gpu_web_compare/battle.rs:77-81`: kółko −1300 (60 klatek), `KeyA` 8 klatek, `KeyW` 4 klatki.
   - Bez bramy zmienia się 3175 pikseli klatki portu (było 77). ROI `gate` ma 56x88 px (było 16x72).
   - Negatyw `gate`, medium / high: SSIM 0.3937 / 0.3950, MAE 28.28 / 28.30, BAD 37.4 % (próg 12 %).
   - Lista 21 ROI jest taka sama jak przedtem; `shadow:crown` i `water` zostały.
   - README ma nowe liczby sceny, negatywów i kamery oraz akapit o widoczności bramy. W opisie yml zmienił się zakres MAE: 0.17-0.32.
2. PRZYJMUJĘ — `rust-port/renderer/src/battle/siege_wall.rs:67` wskazuje teraz `battleScene.ts:2742`. W pinie ten wiersz to `this.brickWallRed = opts.siege?.builtBuildingIds?.includes('mury') === true;`.

## JAK WYBRANO KAMERĘ

Sprawdziłem w medium 19 ustawień kamery patrzących na mur od strony pola. W 9 z nich ROI `shadow:tower` schodzi poniżej progu 0.90 (zakres 0.8667-0.9408), także przy pierwszym moim wyborze (`KeyA` 12 klatek: 0.8708). Wybrałem ustawienie z najwyższym wynikiem tego ROI i pełną listą ROI, a nie pierwsze, które przeszło.

Przyczyna słabych wyników leży w pomiarze, nie w cieniu. Obejrzałem warstwę cienia przy `KeyA` 12 w medium i high: zarys cienia jest po obu stronach ten sam. Różni się szczelina między kaflami (0.5 % kafla, około 0.2 px), którą rasteryzatory próbkują inaczej, a warstwa cienia wzmacnia. Liczba pikseli w cieniu wieży różni się w sprawdzonych kamerach najwyżej o 1,4 %. Opis jest w README, progi bez zmian.

## ZMIANY/COMMIT

af41d914075c361f58ba5394c93732533cf4c5c1 (gałąź lokalna claude-wip/d1-scena-bitwa-teren), 4 pliki, wszystkie z allowlisty: `rust-renderer.yml`, `siege_wall.rs` (tylko komentarz), `tests/gpu_web_compare/battle.rs`, `web_compare/README.md`.

## TESTY

Scena `battle_siege`, MAE / BAD% / SSIM:

| jakość | przed rundą | teraz | najsłabszy ROI teraz |
|---|---|---|---|
| medium | 0.69 / 0.03 / 0.9785 | 0.79 / 0.03 / 0.9753 | grass, SSIM 0.9332 |
| high | 0.28 / 0.02 / 0.9858 | 0.32 / 0.02 / 0.9852 | shadow:tower, SSIM 0.9578 |

Klatki portu w medium i high są identyczne. Kamera: 8 punktów, największa różnica 0 px. Kafle (10 608) i obiekty (14 135) zgodne, 0 złych par w kolejności rysowania. Klatki obu stron w medium obejrzałem, różnic nie widzę.

Negatywy `battle_siege`, wszystkie uruchomione ponownie w medium i high:

| bez elementu | wynik ROI tego elementu, medium / high |
|---|---|
| wall, gate, tower | SSIM 0.6245 / 0.6300, 0.3937 / 0.3950, 0.6542 / 0.6570 |
| house, gable, flat-roof | SSIM 0.8164 / 0.8196, 0.1012 / 0.1065, −0.0241 / −0.0277 |
| zone-light, zone-tiles | MAE 9.93 / 9.82, 11.80 / 11.68 |
| zone-enemy, zone-enemy-grey, zone-line | MAE 19.72 / 19.91, 9.24 / 9.06, 14.14 / 14.70 |

- Czerwone też: `crown`, zła paleta, brak cienia, mgła 0.012, brak tonowania, brak wygładzania.
- Obraz nadal nie łapie w tej scenie braku mgły, wyłączonego fill i złego koloru tła, tak jak przed zmianą. Brak mgły i fill dają rc 1 w porównaniu ustawień. Złego tła w trybie danych nie uruchamiałem; w obrazie łapie je `battle_field`.
- Brak bramy daje rc 1 także w porównaniu obiektów.

Bramki:

- cztery sceny bitwy w medium i high: rc 0; trzy niezmienione mają te same liczby co w README;
- renderer: cargo test 854/0, z gpu 997/0 (`--test-threads=1`); clippy 1.100.1 bez cech i z gpu rc 0; fmt czysto; `git diff --check` czysto; yml się wczytuje.

Nie uruchamiałem ponownie: 57 scen spoza bitwy, src-tauri, client, cargo 1.88, actionlint (nie ma go w ścieżce) i szybkich bramek bramki-przed-push. Od wyników Evaluatora zmieniły się tylko skrypt kamery jednej sceny testowej, komentarze i opisy.

## UWAGI

- `shadow:tower` jest wrażliwy na kamerę. Kto zmieni kamerę `battle_siege`, może dostać czerwony wynik bez błędu w cieniu; README to opisuje.
- Najwęższy negatyw sceny to teraz `zone-enemy-grey`: MAE 9.06 przy progu 8 (było 9.42).
- Uwagi Operatora o murze z cegły w oknie i o rozdzielczości klatki bitwy pozostają aktualne; wymagają zmian poza allowlistą.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: ponowna ocena Evaluatora, potem Final Control
DEPLOY/PUSH: NIE WYKONANO

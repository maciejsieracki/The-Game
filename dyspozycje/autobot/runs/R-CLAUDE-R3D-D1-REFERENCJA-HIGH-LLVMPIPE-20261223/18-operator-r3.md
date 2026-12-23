# 18 OPERATOR, runda 3

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-REFERENCJA-HIGH-LLVMPIPE-20261223
GOAL: Referencja web_compare w high jest renderowana na llvmpipe zamiast SwiftShadera, a scena animals wraca na listę high, bez zmiany progów i kodu renderera.

## Odpowiedź na ustalenie Final Control

1. **Wykonane.** README web_compare podaje teraz Chromium 159 w obu miejscach:
   - **linia 80 (pomiar):** `/usr/bin/google-chrome`, domyślna przeglądarka `render-web.mjs`, to 159.0.8154.112;
   - **linia 384 (próba w czystym Ubuntu 24.04):** to ta sama binarka. W zapisie poleceń z rundy 1 Operator uruchamiał w chroot `/opt/pw-browsers/chromium-1243/real/chrome-linux64/chrome`, a Evaluator kopię tego katalogu. Plik zwraca dziś wersję 159.0.8154.112.

W kontenerze jest też Chromium 153.0.8010.12 (`/opt/pw-browsers/headless_shell_as_downloaded`), dlatego sprawdziłem zapis poleceń, zamiast zakładać wersję. Żadna z dwóch prób w czystym Ubuntu go nie używała. Skąd wzięło się 153 w README, nie ustaliłem.

Raporty `10-operator-r1.md`, `14-operator-r2.md` i `15-evaluator-r2.md` nadal podają 153. To zapis historyczny i go nie zmieniałem; obowiązuje 159.

## ZMIANY/COMMIT

Commit `4c2b5720cd5df9e552502a5725e00ce3c84d8c3a` na ed2239f4. Jeden plik z allowlisty, `rust-port/renderer/tools/web_compare/README.md`: 2 wiersze, w każdym tylko numer wersji.

## TESTY

- `git diff --check`: rc 0.
- Diff całego tematu względem d4580e9be: 11 plików, wszystkie z allowlisty.
- `run.sh`, negatywy, cargo test, clippy, fmt i actionlint: nie uruchamiałem. Zmienił się tylko tekst README, którego żaden test nie wczytuje. Ostatnie wyniki pochodzą z Final Control rundy 2 na ed2239f4 (24/24 PASS w high i medium).

## BLOKADY

Brak. Uwagi z rundy 2 pozostają aktualne: workflow nie był uruchomiony na GitHub (tam będzie Chromium 149), a zgodność na llvmpipe nie dowodzi zgodności na fizycznym GPU.

RUNDY: 3/5
NASTĘPNY KROK: Evaluator rundy 3, potem Final Control
DEPLOY/PUSH: NIE WYKONANO

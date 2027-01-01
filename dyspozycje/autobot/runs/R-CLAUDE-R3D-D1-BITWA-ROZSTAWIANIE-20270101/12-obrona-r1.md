# Obrona r1: R-CLAUDE-R3D-D1-BITWA-ROZSTAWIANIE-20270101 (D1 poz. 70)

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-ROZSTAWIANIE-20270101
GOAL: faza rozstawiania wygląda w porcie jak w webie i pilnuje tego stała kontrola.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — „SSIM 0.60–0.87” w `rust-port/renderer/tools/web_compare/README.md` to liczby sprzed przesunięcia ROI. Zmierzyłem sam: `src` z bazy 57f90fa57, zacommitowane ROI, 4 sceny z duchami. Medium 0,6355-0,8794, high 0,6442-0,8868. W każdej scenie i jakości padają 4 ROI krawędzi z 4, a cała klatka ma PASS. Wpisałem zakres osobno dla obu jakości (README.md:3044-3045): „every edge ROI (SSIM 0.64–0.88 medium, 0.64–0.89 high) and, in the page, the draw order (`webOnly: 1`).” Górna granica w high to 0,887 (`battle_deploy_blocked`, `outline@1/edge2`), więc wspólny zakres 0,64-0,88 z zarzutu byłby w high za wąski.

## ZMIANY/COMMIT

`412c0f486092b0c325c0beb803885fcdf231a645` (gałąź `claude-wip/d1-bitwa-rozstaw`, na 7bb2010a3f). Jeden plik: `rust-port/renderer/tools/web_compare/README.md`. Kod, sceny, ROI i progi bez zmian.

## TESTY

- Nowy renderer (7bb2010a3f), `run.sh` dla 4 scen z duchami: medium rc 0, high rc 0.
- Stary renderer (`gpu.rs`, `gpu/battle.rs`, `gpu/objects.rs` z 57f90fa57), `compare.mjs` wobec klatek weba z powyższego przebiegu:

| scena | medium, SSIM krawędzi 0-3 | high, SSIM krawędzi 0-3 |
|---|---|---|
| `battle_deploy_hover` | 0,7275 / 0,7896 / 0,8393 / 0,8049 | 0,7251 / 0,7904 / 0,8441 / 0,8051 |
| `battle_deploy_blocked` | 0,6699 / 0,7349 / 0,8794 / 0,6635 | 0,6754 / 0,7300 / 0,8868 / 0,6749 |
| `battle_deploy_drag` | 0,6484 / 0,6478 / 0,7218 / 0,6355 | 0,6582 / 0,6635 / 0,7306 / 0,6442 |
| `battle_deploy_def` | 0,7192 / 0,8340 / 0,8429 / 0,7081 | 0,7092 / 0,8313 / 0,8477 / 0,7064 |

- Po pomiarze przywróciłem źródła z kopii plików; `git diff HEAD -- rust-port/renderer/src` jest pusty.
- `git diff --check 57f90fa57 HEAD`: rc 0. `check-new-code-en --mode error`: rc 0, 0 trafień, 3 ostrzeżenia (nie blokują).
- Pełnych bramek (cargo test, clippy, `run.sh all`) nie powtarzałem, bo zmiana dotyczy tylko dokumentacji. Wyniki dla 7bb2010a3f są w raporcie Evaluatora.
- `.target` i katalog roboczy Obrony usunięte.

## BLOKADY
Brak.

## RUNDY
1/10.

## NASTĘPNY KROK
Final Control.

## DEPLOY/PUSH: NIE WYKONANO

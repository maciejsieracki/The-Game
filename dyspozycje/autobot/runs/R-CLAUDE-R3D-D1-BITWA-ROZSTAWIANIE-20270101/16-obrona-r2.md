# Obrona r2: R-CLAUDE-R3D-D1-BITWA-ROZSTAWIANIE-20270101 (D1 poz. 70)

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-ROZSTAWIANIE-20270101
GOAL: faza rozstawiania wygląda w porcie jak w webie i pilnuje tego stała kontrola.
Baza rundy: `d5fe0f99f8b4da374f6085848cb94d0d542979b3`, pin web `07d2fbd72f758705f8e1d59cc4968027ffbafe75`.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — zarzut trafny, poprawione. W pinie (`git show 07d2fbd72:gra/src/battle/battleScene.ts`) linia 16846 to `private _refreshDeployGhostsAt(col: number, row: number): void {`, a README podawał `:16847`. Teraz `rust-port/renderer/tools/web_compare/README.md:3149` ma `:16846`. Pozostałe numery z tego akapitu sprawdziłem w tym samym pinie i są poprawne: `_buildDeployZone` 12462, `_refreshDeployGhosts` 16750, `_addSelectionRing` 18876. Commit `ed4aab647c6039777451be7838a41eb339237e01`.

## ZMIANY/COMMIT

- `ed4aab647c6039777451be7838a41eb339237e01`: jedna linia w `rust-port/renderer/tools/web_compare/README.md` (allowlista).
- Osobny commit z tym raportem.
- Kod, sceny, ROI, progi, CI i `gra/` bez zmian.
- `:16847` zostaje w `11-evaluator-r1.md` i `13-final-control-r1.md`. To zapisy historyczne wcześniejszych etapów, nie przepisywałem ich.
- `15-evaluator-r2.md` jest nadal nieśledzony; to raport Evaluatora, nie dodawałem go.

## TESTY

- `git diff -U0` przed commitem: jedna zmieniona linia (`:16847` na `:16846`).
- `git diff --check`: rc 0.
- `node tools/check-web-compare-high.mjs`: rc 0 (129 scen w `SCENES`, 129 w kroku high, 0 wyjątków).
- Bramek cargo, `run.sh` i pozostałych w tej rundzie nie uruchamiałem: zmiana dotyczy tylko pliku Markdown, a odwołania do tego README w `rust-port/renderer`, `tools` i `.github` (wyszukane `git grep`) to same komentarze. Ostatni pełny pomiar kodu to raport Evaluatora r2 na `d5fe0f99f8`.
- `.target` w worktree nie istnieje (nic nie budowałem).

## BLOKADY

Brak.

## Do odnotowania (powtórzone z Evaluatora r2, poza zakresem zarzutów)

Okno gry nadal nie uruchamia fazy rozstawiania (`src-tauri`, poza allowlistą). Potrzebna osobna pozycja w rejestrze, inaczej gracz nie zobaczy efektu.

## RUNDY

2/10.

## NASTĘPNY KROK

Final Control.

## DEPLOY/PUSH: NIE WYKONANO

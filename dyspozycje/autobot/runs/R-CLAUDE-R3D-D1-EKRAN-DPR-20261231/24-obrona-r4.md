STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-EKRAN-DPR-20261231 (D1 RENDERER, poz. 63 EKRAN-SKALOWANIE-DPR)
GOAL: przy skalowaniu ekranu 1,25, 1,5 i 2 obraz portu ma te same rozmiary linii, etykiet i ikon co web i pilnuje tego stała kontrola.

# Obrona, runda 4

## Odpowiedź na zarzuty

1. PRZYJMUJĘ. Zdanie "at pixel ratio 1 (every other scene) three.js asks for 1 itself" było nieprawdziwe. Poprawiony sam komentarz, `rust-port/renderer/tools/web_compare/entry.ts:861-863`:

   > Held at 1 in the `hidpi_*` scenes only: at pixel ratio 1 three.js asks for 1 itself, the `zoom_*` scenes (`dpr` 2) draw no lines and `labels_max` (pixel ratio 0.75) passes its 0.75 through.

   Brzmienie jest szersze od proponowanego o `labels_max`: sonda pokazała, że to druga scena z liniami przy pixel ratio innym niż 1, więc bez niej komentarz nadal byłby niepełny.

## Dowód (sonda)

Tymczasowa sonda w `entry.ts` (liczba i wartości wywołań `gl.lineWidth`, pixel ratio, liczba widocznych obiektów liniowych), cofnięta z kopii przed poprawką. `run.sh all` medium: rc 0, 107 scen. High: 8 `zoom_*` i 3 `hidpi_*`, rc 0.

| Sceny | pixel ratio | wywołania `gl.lineWidth` | obiekty liniowe |
|---|---|---|---|
| 8 x `zoom_*`, medium i high | 2 / 1,7 / 1,7 / 1,3 / 1,3 / 1 / 1 / 0,75 | 0 | 0 |
| `labels_max` (medium) | 0,75 | `[0.75]` | 4 |
| `labels_max_icons` (medium) | 0,75 | 0 | 0 |
| pozostałe sceny `entry.ts` z liniami (medium) | 1 | `[1]` | 1-8 |
| `hidpi_*`, medium i high | 1,25 / 1,5 / 2 | `[1.25]` / `[1.5]` / `[2]` | 4 |

8 scen `battle_*` ma osobną paczkę (`battle_entry.ts`), sonda ich nie obejmuje, a `holdLineWidth` ich nie dotyczy. Komentarz nic o nich nie twierdzi. W `gra/src/render` na pinie nie ma `linewidth` materiału Three (`git grep -i linewidth`: tylko `ctx.lineWidth` płótna 2D).

README (`tools/web_compare/README.md`, "Display scale", "Line width") nie zawiera błędnego zdania, bez zmian.

## ZMIANY/COMMIT

- `a0bfabcc5959798f55521d54e6ff4a914fd7e7aa` (baza `4c4c42d421c53445c6ee139eda52e1ff1675227d`): 1 plik, `rust-port/renderer/tools/web_compare/entry.ts`, 3 linie dodane, 2 usunięte, sam komentarz.
- `renderer/src`, `src-tauri`, `gra/`, progi i workflow bez zmian.

## TESTY

| Kontrola | Wynik |
|---|---|
| `bundle.js` przed i po poprawce (`build-web.sh`, `cmp`) | identyczne, sha256 `b7d6a791e13da7de...` po obu stronach |
| `run.sh` `hidpi_quarter hidpi_half hidpi_double`, medium | rc 0, progi bez zmian |
| `run.sh` jw., high | rc 0 |
| w obu: rozmiary bufora i płócien | 800x500, 960x600, 1280x800; "90 buffer sizes and 18 badge tables equal" |
| `check-web-compare-high.mjs` | rc 0, 107/107, 0 wyjątków |
| `tools/i18n/check-new-code-en.mjs --base 8a8d6d0ba0` | rc 0, 0 trafień |
| `git diff --check 8a8d6d0ba0 HEAD` | rc 0 |

Przed poprawką wynik tych bramek na `4c4c42d421` był taki sam (raport Evaluatora r4). Nie uruchamiałem ponownie `cargo test`, clippy, fmt, `src-tauri` ani `client`: żaden plik Rust się nie zmienił.

## Uwagi (bez poprawki w tym temacie)

1. Wip jest teraz na `59ea481d0b`. `git merge-tree` z HEAD przechodzi bez konfliktów; po stronie wip od `8a8d6d0ba0` zmienił się `rust-renderer.yml` (`rust-port/renderer` bez zmian). Nie scalałem.
2. Okno `src-tauri` nadal maluje płótna plakietek miast w skali 1 (README, "Difference in the window"). Potrzebny osobny temat.
3. `shellcheck-sledzone` czerwony już na bazie (`.github/scripts/apt-install.sh:33`, poza allowlistą).

Sprzątanie: `wt-dpr/.target` i katalog budowania weba usunięte. Logi sondy i `run.sh` w `/tmp/claude-0/s/218333677448/scratchpad/tmp-dpr/obrona-r4/`. Raporty `22`, `23`, `24` są nieśledzone (dispatch).

BLOKADY: brak.
RUNDY: 4/10.
NASTĘPNY KROK: Final Control, potem integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO.

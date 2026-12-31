STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENA-CUDA-RUINA-20261230
GOAL: Ruina każdego cudu wygląda na mapie portu jak w webie i pilnuje tego stała scena.

## ZMIANY/COMMIT

Commit `a1b3949bfbc007b1c810089b0163b5df887ff979` (gałąź `claude-wip/d1-scena-cuda-ruina`, na `24ec95c3a`). Tylko testy i opisy, `src/` i `gra/` bez zmian, progi bez zmian.

- `rust-port/renderer/tests/gpu_web_compare/ruins.rs`: ROI `accent:` dla 18 cudów, asercja, że brak go tylko dla hamonga, negatyw `WEB_COMPARE_KEEP_BODY`.
- `rust-port/renderer/tests/gpu_web_compare.rs`: wpis o scenach ruin w osobnym akapicie.
- `rust-port/renderer/tools/web_compare/README.md`, `run.sh` (komentarz), `.github/workflows/rust-renderer.yml` (komentarz kroku high): opisy.
- `10-operator-r1.md` (nieśledzony, poza commitem): sekcja ROI i negatywów oraz uwagi 1-3 zaktualizowane.

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ. Stała scena nie pilnowała szarzenia korpusu. Odtworzyłem to przed poprawką: w medium i high czerwone były tylko `banner:wyrocznia`, `banner:petra`, `accent:osada_aschaffenburg`, `accent:koloseum`, `accent:brama_narodow`.
   - `ruins.rs:59` `ACCENTS` ma 18 wpisów (każdy cud poza hamonga), na materiale, który w ruinie zmienia barwę. Wycinek `part` dostały: piramidy, ziggurat, koloseum, dur_sharrukin, yerkapi, posag_peruna. palac_weiyang (cała największa partia materiału `Red`) wycinka nie potrzebował.
   - `ruins.rs:189` `keep_body` i `WEB_COMPARE_KEEP_BODY=<id|all>`: partie korpusu cudu stojącego, baner z ruiny.
   - Negatyw jest tym samym przypadkiem co zarzucona mutacja: `builders.rs:972` `mat(c, ruin)` zmienione na `mat(c, false)` daje klatki identyczne bajtowo z `KEEP_BODY=all` (3 sceny, medium i high) i czerwone `accent:` dla wszystkich 18 cudów. Mutację cofnąłem przez kopię pliku.
   - `KEEP_BODY=all`, medium i high: 20/56 ROI czerwonych (`accent:` 18, `banner:` 2), 18 z 19 cudów czerwonych, zielona tylko hamonga.
   - Hamonga: w tej mutacji żadne okno 8x8 w `ruin:hamonga` nie przekracza MAE 4.05 (medium) i 3.85 (high). Opisane w README i w doc modułu: korpus pilnuje test danych, baner `banner:hamonga`.

2. PRZYJMUJĘ. Wpis stał pod nagłówkiem `R-CLAUDE-R3D-CUDA-MODELE-ROI-20261223`. Teraz `gpu_web_compare.rs:75-79` to sama lista `wonders*`, a `:81-83` to osobny akapit „Scenes of R-CLAUDE-R3D-D1-SCENA-CUDA-RUINA-20261230” z `wonder_ruins*`.

## TESTY

### Poprawny przebieg

Trzy sceny ruin w medium i high: rc 0, 56/56 ROI zielonych. MAE, BAD% i SSIM całych klatek bez zmian wobec raportu Operatora.

### Negatywy (`all`, medium i high tak samo, każdy rc 1)

| negatyw | czerwone ROI | cudy bez czerwonego ROI |
|---|---|---|
| `KEEP_BODY` | 20/56 (`accent:` 18, `banner:` 2) | hamonga |
| `KEEP_INTACT` | 34/56 (`accent:` 18, `banner:` 16) | brak |
| `DROP_LABEL` | 56/56 | brak |
| `SWAP_LABEL=all=next` | 56/56 | brak |

### Bramki

| bramka | wynik |
|---|---|
| `cargo test` bez cech | rc 0; 859 zaliczonych, 0 błędów, 2 pominięte |
| `cargo test --features gpu -- --test-threads=1` | rc 0; 1003 / 0 / 3 |
| clippy 1.100.1 `--all-targets -D warnings`, bez cech i z gpu | rc 0 |
| `cargo fmt --check` (renderer, engine_inputs) | rc 0 |
| `cargo +1.88 check --features gpu --all-targets` (renderer) | rc 0 |
| `run.sh all` medium i high | rc 0; po 74 sceny, 0 pominięć (520 s i 673 s) |
| actionlint z shellcheck, `check-web-compare-high.mjs` (74/74), `git diff --check` | rc 0 |
| `check-new-code-en.mjs --base 91c8e5ac4` | 0 trafień, 2 ostrzeżenia nieblokujące na identyfikatorze danych `terakotowa_armia` |
| `bramki-przed-push.mjs --base 91c8e5ac4` | rc 2; uruchomione zielone, czerwonych brak |

Niesprawdzone:

- `frontend-v2-szybkie` i `frontend-v2-newgame-rust-path` (brak `node_modules`; frontendu diff nie dotyka);
- długie bramki client, src-tauri i bridge-contract (`src/` bez zmian);
- porównania bajtowego 71 klatek z bazą nie powtarzałem: ta poprawka zmienia tylko ROI scen ruin, a w `gpu_web_compare.rs` sam komentarz.

Katalogi `.target` i `tmp-ruina` usunąłem.

## UWAGI

- Najwęższe marginesy `accent:` (próg MAE 8, medium / high): yerkapi 8.67 / 8.65 (okno 8x9 px), koloseum 8.81 / 9.91, ziggurat 9.25 / 9.02 (17x8 px), dur_sharrukin 9.50 / 9.20. Szarzenie mało zmienia ich `earth`, `mud` i `sand`, więc większego zapasu przy tych progach nie znalazłem (ziggurat, yerkapi i dur_sharrukin przeszukane po siatce wycinków). Klatki są z programowych rasteryzatorów i deterministyczne. Negatywy nie działają w CI, więc wąski margines nie grozi czerwonym CI.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO

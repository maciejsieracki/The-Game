# FINAL CONTROL R-CLAUDE-R3D-D1-SCENY-4-20261223, runda 2

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENY-4-20261223
GOAL: bramka web_compare obejmuje obiekty na odkrytym, przygaszonym terenie, granice kilku państw i jednostkę po ruchu (klatka końcowa); po scaleniu z wip stan 42 scen bez regresji.
ZMIANY/COMMIT: oceniany ac505033892f0a004a35c702288fec8578318470. Final Control nie zmieniał kodu i nie commitował.

## Orzeczenie o zarzutach
Brak zarzutów i odpowiedzi, nie ma czego orzekać (NAPRAW: 0, ODDAL: 0, DO DECYZJI CZŁOWIEKA: 0).

## Zakres
- `git merge-base 8e6786c6 HEAD` = 8e6786c6c60e86a570c52f8d7d16230033e1c148 (baza rundy 2).
- Runda 2 zmienia 4 pliki: `00-dispatch.md`, `tests/gpu_web_compare.rs` (13 wierszy, same komentarze), `tools/web_compare/README.md`, `tools/web_compare/run.sh` (same komentarze). Wszystkie w allowliście.
- Runda 1 (033ca49c..bd77f902): 15 plików, wszystkie w allowliście, bez zmian w `renderer/src`. Zmiany `src/gpu/draw.rs` i `src/raster/atlas/gpu.rs` widoczne względem wip pochodzą ze scalonych D1-8 (08b7c271) i D1-25+36 (13a48f7a).
- `git diff --check`: rc 0. Świeży worktree po bramkach: `git status --short` pusty.

## Kryteria końca
Pomiar w świeżym worktree. Wartości ROI: MAE / BAD% / SSIM. „High” to lista scen z kroku high w yml.

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| 1a. Obiekty na heksach odkrytych, przygaszone jak w webie | `run.sh`, `fog_objects`: 5 obiektów na heksach odkrytych i 1 na widocznym, ROI od 600 do 3245 px. Test sprawdza asercją stan mgły każdego heksu. Web liczy przygaszenie własnym `fogBrightnessForHex` / `applyFogDimToObject3D`. PASS, najgorsze ROI fog_object@7,4: medium 0.48 / 0.60 / 0.9796, high 1.42 / 0.12 / 0.9566 | spełnione |
| 1b. Co najmniej trzy państwa, różne kolory, stykające się granice | `borders_multi`: 4 państwa, 42 ROI krawędzi stykowych; test wymaga co najmniej 4 par w styku. Terytorium i kolory każda strona liczy sama. PASS, najgorsze SSIM: medium 0.9733, high 0.9695. Klatka obejrzana | spełnione |
| 1c. Jednostka w klatce końcowej po ruchu wykonanym regułami | `unit_moved` (25 ROI, dotarła, bez trasy) i `unit_march` (5 ROI, zatrzymana w drodze, reszta trasy). Port: `engine_inputs` (civ-engine) i `MoveAnimation`; web: `executeMarchStep` z pinu i pętla animacji. Porównałem `runMarch` z `main.ts` pinu (:31387-31419, :31477-31544, :44084-44194): zgodne dla przypadku sceny. `scene.json` niesie rozkaz, nie wynik. unit_figure: medium 0.9597 i 0.9853, high 0.9418 i 0.9368. Klatka `unit_march` obejrzana | spełnione |
| 2. Negatywy czerwone w swoim ROI, z marginesem | 16 przebiegów (8 negatywów w 2 jakościach), w każdym FAIL z ROI (tabela niżej) | spełnione |
| 3. PASS w medium i high przy niezmienionych progach; sceny na liście high | `run.sh` medium rc=0, high rc=0. Progi w `compare.mjs`: MAE 8, BAD 12%, SSIM 0.9; diff od bazy rundy 1 nie zmienia progów. 4 sceny są na końcu listy high | spełnione |
| 4. fog_edge, clouds_low, clouds_medium w high | High PASS: fog_edge 0.55 / 0.39 / 0.9886, clouds_low 0.12 / 0.13 / 0.9978, clouds_medium 0.14 / 0.11 / 0.9980. Wiersze README zgodne, sceny na liście, nazwa kroku „42 scenes” | spełnione |
| 5. Różnica wykryta przez nową scenę: ustalona przyczyna | Nowe sceny mieszczą się w progach, `wrong` i `webOnly` = 0, więc nie ma wady portu do naprawy ani zgłoszenia. Koszt terenu strony web pochodzi z `terrain-movement.json` pinu, jak w `main.ts:1959-1965` | spełnione (brak różnicy) |
| 6. Dotychczasowe sceny bez regresji | 38 wcześniejszych scen PASS w medium i high | spełnione |
| R2-1. Cztery sceny z `checkDrawOrder`; negatywy z ROI, `webOnlyAllowed` | Kolejność: `webOnly` 0 i `wrong` 0; pary 0 / 32 / 131 / 51. `_DROP_OBJECT` ustawia `webOnlyAllowed`, `webOnly` 0 / 2 / 5 / 4, a FAIL daje `roi=FAIL`, nie render web. Kolor, relacja i orientacja: bez wyjątku, `webOnly` 0, `wrong` 0, FAIL z ROI | spełnione |
| R2-2. README, komentarze yml i nagłówki zgodne ze stanem | Skrypt porównał 66 wierszy tabel „Measurement” z moimi `metrics.json` (cała klatka, maska, najgorsze ROI): 0 różnic. Lista yml i `--list-scenes`: po 42 sceny, ten sam zbiór. `grep` nie znajduje starych zdań o FAIL referencji ani o scenach poza listą high. `cities-size` opisana; reguła ery i poziomu zgodna z `cities.ts:517-518` pinu | spełnione |
| R2-3. Pełny zestaw bramek | medium: 42 sceny, rc=0; high: 42 sceny, rc=0; `check-reference.sh` rc=0; pozostałe bramki w sekcji TESTY | spełnione |

### Negatywy (zmierzone, każdy rc=1)
Podane ROI o najniższym SSIM; margines = 0.90 − SSIM. Dla złej relacji ROI o najwyższym MAE; margines = MAE − 8.

| scena, zmiana w klatce Rust | medium | high |
|---|---|---|
| `fog_objects`, obiekty bez przygaszenia | 5/6, fog_object@14,5 0.4435, margines 0.4565 | 5/6, 0.4633, margines 0.4367 |
| `borders_multi`, brak granicy państwa 2 | 16/42, contact0-2@7,9>7,10 0.4817, margines 0.4183 | 17/42, 0.4885, margines 0.4115 |
| `borders_multi`, zły kolor cywilizacji | 17/42, contact2-3@12,10>12,11 0.3573, margines 0.5427 | 17/42, 0.3421, margines 0.5579 |
| `borders_multi`, zły kolor relacji | 16/42, contact2-3@12,10>13,10 MAE 17.91, margines 9.91 | 16/42, MAE 17.77, margines 9.77 |
| `unit_moved`, jednostka na starcie | 5/25, unit_figure 0.4806, margines 0.4194 | 5/25, 0.5753, margines 0.3247 |
| `unit_moved`, obrót o 90° | 3/25, unit_figure 0.5750, margines 0.3250 | 2/25, 0.6070, margines 0.2930 |
| `unit_march`, jednostka na starcie | 5/5, unit_figure 0.4132, margines 0.4868 | 5/5, 0.4812, margines 0.4188 |
| `unit_march`, obrót o 90° | 4/5, unit_figure 0.5335, margines 0.3665 | 4/5, 0.5793, margines 0.3207 |

Wszystkie wartości są zgodne z README. Dodatkowo, bo README zmienia ich opis w tej rundzie: negatyw `cities-size` (city@10,8: 0.1446 medium, 0.1643 high) i `shore` (3/3 ROI FAIL, najwyższe SSIM 0.8638 medium, 0.8588 high), też zgodne.

Kryteria niemierzalne: brak.

Nie powtarzałem jednego zdania README spoza kryteriów: „32 z 42 ROI pada co najmniej raz przy usuwaniu granicy każdego państwa po kolei”. Wymaga ono zmiany stałej `BROKEN_STATE`.

TESTY:
- `cargo fmt --check` (renderer i `engine_inputs`): rc 0
- `cargo clippy --locked --all-targets -- -D warnings`: rc 0; z `--features gpu`: rc 0; `engine_inputs`: rc 0
- `cargo test --locked --all-targets`: rc 0, 834 passed, 0 failed, 2 ignored
- `cargo test --locked --all-targets --features gpu --no-fail-fast -- --test-threads=1`: rc 0, 957 passed, 0 failed, 3 ignored; 0 wierszy „SKIPPED … no GPU adapter”
- `actionlint` na `rust-renderer.yml`: rc 0
- `run.sh` medium i high, `check-reference.sh`, negatywy: jak w tabelach

Pomiary na programowych rasteryzerach (lavapipe, SwiftShader, llvmpipe); fizyczne GPU nie było sprawdzane. `.target`, pliki robocze i worktree FC usunięte.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO

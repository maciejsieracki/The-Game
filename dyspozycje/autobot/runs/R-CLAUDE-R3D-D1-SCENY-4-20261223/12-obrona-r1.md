STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENY-4-20261223
GOAL: Bramka web_compare obejmuje obiekty na odkrytym, przygaszonym terenie, granice kilku państw oraz jednostkę po ruchu (klatka końcowa).
RUNDY: 1/5
DEPLOY/PUSH: NIE WYKONANO

## WNIOSEK

Jedyny zarzut Evaluatora był trafny i jest naprawiony. Scena `borders_multi` wykrywa teraz zły kolor relacji w medium i high, a poprawna scena przechodzi w obu jakościach.

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ. ROI sięgał tylko części pasa tożsamości.
   - Geometria w pinie: `gra/src/render/rangeOverlay.ts:506`, tożsamość 0–0,45 od krawędzi, relacja 0,45–0,675. Krawędź leży 0,866 od środka heksu, więc oba pasy zaczynają się w (0,866 − 0,675) / 1,732 = 0,11 drogi między środkami.
   - Poprawka: `rust-port/renderer/tests/gpu_web_compare.rs:1600`, `let (s, e) = (at(0.11), at(0.89));`, z poprawionym komentarzem nad tą linią.
   - Nowy negatyw: `WEB_COMPARE_WRONG_RELATION=1` (linia 2228) daje państwu 2 w klatce Rust relację `wojna` zamiast `sojusz`. Wynik: rc 1, 16 z 42 ROI czerwonych w medium i w high.
   - README: poprawione liczby ROI i krawędzi państwa 2, pomiary i negatywy sceny.

## ZMIANY/COMMIT

Commit `5b24bcf2a7af3cd758eaef19fa825edaa72b0606`, rodzic ea9ef629, gałąź lokalna claude-wip/d1-sceny-4.

- `rust-port/renderer/tests/gpu_web_compare.rs`: ROI, komentarze, negatyw koloru relacji.
- `rust-port/renderer/tools/web_compare/README.md`: pomiary i opis sceny.

Progi, `rust-port/renderer/src/**`, yml i lista scen high bez zmian.

## POMIARY BORDERS_MULTI (MAE / BAD% / SSIM)

| przypadek | medium | high |
|---|---|---|
| scena poprawna, cała klatka | rc 0; 0.16 / 0.13 / 0.9923 | rc 0; 0.78 / 0.03 / 0.9863 |
| scena poprawna, najgorszy z 42 ROI | contact1-2@11,8>12,8, SSIM 0.9733 | contact0-1@12,6>12,7, SSIM 0.9695 |
| brak granicy państwa 2 | rc 1; 16 z 42, margines SSIM 0.4183 | rc 1; 17 z 42, 0.4115 |
| zły kolor cywilizacji państwa 2 | rc 1; 17 z 42, margines SSIM 0.5427 | rc 1; 17 z 42, 0.5579 |
| zły kolor relacji państwa 2 | rc 1; 16 z 42, największy MAE 17.91 (próg 8) | rc 1; 16 z 42, największy MAE 17.77 |

Zły kolor relacji łamie próg MAE, w większości ROI także BAD%, ale nie SSIM (najniższy 0.9167 w medium, 0.9251 w high). Najsłabszy czerwony ROI, contact2-3@12,10>12,11, ma MAE 8.41 w medium i 8.48 w high, czyli tuż nad progiem. Pozostałe czerwone ROI mają MAE co najmniej 10.32.

## UWAGI DLA EVALUATORA

1. Państwo 2 ma w kadrze 19 krawędzi, nie 16. Trzy (12,8>12,9, 12,9>13,8, 12,9>13,9) leżą na heksach górskich, których skała zasłania pasy w obu klatkach. Pierwsza z nich czerwienieje tylko w części negatywów, stąd 16 albo 17.
2. Sprawdziłem też brak granicy każdego państwa po kolei (medium, mutacja tymczasowa, cofnięta z kopii pliku). 32 z 42 ROI czerwienieją przynajmniej raz, we wszystkich 5 parach państw. Pozostałe 10 zostaje zielone, więc błędu granicy w tych miejscach scena nie wykryje. Opisałem to w README.

## TESTY

- `run.sh all` medium: 31 scen, rc 0. High z listą z yml: 29 scen, rc 0, MSAA 4x we wszystkich.
- Wyniki wszystkich 60 pomiarów (cała klatka i najgorszy ROI) zgodne z tabelami README; dotychczasowe sceny bez regresji.
- `cargo fmt --all -- --check`: rc 0. Clippy `-D warnings` bez cech i z gpu: rc 0.
- `cargo test --locked --all-targets`: 817 passed, 0 failed, 1 ignored. Z gpu, `--test-threads=1`: 933 passed, 0 failed, 2 ignored, 0 pominięć z braku adaptera.
- `check-reference.sh`: rc 0. actionlint, `cargo-locked-check.mjs` i `git diff --check`: czysto.
- Nie powtarzałem negatywów `fog_objects`, `unit_moved` i `unit_march` (ich kod i ROI bez zmian) ani fmt i clippy dla `engine_inputs` (bez zmian).
- Nie uruchomiono: job na GitHub (brak push), kompilacja na Rust 1.87.

## BLOKADY

Brak.

## NASTĘPNY KROK

Ponowna ocena Evaluatora, potem Final Control. `.target`, bundle web i klatki usunięte; logi (`d-*.log`, `m-drop*.log`, `e-*.log`, `t-*.log`) są w `/tmp/claude-0/s/218333677448/scratchpad/tmp-sceny4`. Raport nie jest w commicie, zgodnie z dispatchem.

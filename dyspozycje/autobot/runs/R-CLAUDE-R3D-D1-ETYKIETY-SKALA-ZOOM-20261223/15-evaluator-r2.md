STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-ETYKIETY-SKALA-ZOOM-20261223
GOAL: Etykiety i plakietki na mapie 3D przy minimalnym i maksymalnym zoomie wyglądają w porcie jak w webie: rozmiar, położenie, widoczność i przezroczystość.

# Raport Evaluatora, runda 2

## Wynik

- Scalenie z wip `de31cf52` niczego nie zgubiło po żadnej stronie. Pełne bramki zmierzone od nowa dają oczekiwany wynik. Nie mam ustaleń do naprawy.
- 27 scen z wip ma na gałęzi klatki identyczne bajtowo z bazą, w medium i w high.
- `labels_max` w high nadal nie przechodzi (SSIM 0,8953). Kryterium 3 to dopuszcza: wynik jest zapisany, a scena jest poza listą CI high.

## Scalenie

- Porównałem linie dodane i usunięte przez temat przed scaleniem (`c52d09bc..3d77d9ac`) i po nim (`de31cf52..89d446bb`). Poza dispatchem różnią się tylko dwie linie: `const SCENES` w `tests/gpu_web_compare.rs` i `ROI_SCENES` w `run.sh`. To samo porównanie dla zmian wip (`rust-port/renderer` i `rust-renderer.yml`) daje te same dwie linie.
- Obie listy zawierają `fog_edge`, `clouds_low`, `clouds_medium`, a po nich sześć scen `labels_*`. Razem 33 sceny.
- README ma sekcje obu stron: presety chmur w tabeli scen, „Fog edge scene” i na końcu „Labels at the zoom limits”.
- Diff względem bazy `de31cf52`: 12 plików, wszystkie w allowliście. `src/view/**`, `gra/`, `src-tauri`, engine, `render-web.mjs` i `compare.mjs` bez zmian.
- W workflow, poza listą high, zmieniły się nazwa kroku i komentarz. Uznaję to za dopuszczalne, jak w rundzie 1.

## Kryteria końca

| # | Kryterium | Ocena |
|---|---|---|
| 1 | Tabela reguł, każda zgodna albo naprawiona | spełnione w zakresie z dopisku rundy 2; gwiazdki, odznaki, ikona właściciela i obwódka generała są poza zakresem |
| 2 | Test liczbowy, czerwony po mutacji | spełnione, 5 z 5 mutacji |
| 3 | Sceny min i max: medium PASS, high zmierzone | spełnione |
| 4 | Negatywy czerwienią bramkę | spełnione, z ograniczeniem z uwagi 2 |
| 5 | Dotychczasowe sceny bez regresji | spełnione: 108 z 108 plików PNG (Rust i web, 27 scen, 2 jakości) identycznych z bazą |

## Sceny etykiet (progi bez zmian: MAE 8, BAD 12 %, SSIM 0,90)

| Scena | Odległość web / Rust | Medium: najsłabszy SSIM ROI | High: najsłabszy SSIM ROI |
|---|---|---|---|
| `labels_min_city` | 2,6667 / 2,6667 | 0,9954 PASS | 0,9953 PASS |
| `labels_min_unit` | 2,6667 / 2,6667 | 0,9978 PASS | 0,9961 PASS |
| `labels_max` | 320 / 320 | 0,9643 PASS | 0,8953 **FAIL** (plate:101) |
| `labels_min_icons` | 2,6667 / 2,6667 | 0,9349 PASS | 0,9344 PASS |
| `labels_min_fields` | 2,6667 / 2,6667 | 0,9856 PASS | 0,9856 PASS |
| `labels_max_icons` | 320 / 320 | 0,9599 PASS | 0,9610 PASS |

- Liczby są takie same jak w raportach rundy 1.
- Położenie etykiet web–Rust różni się najwyżej o 0,0006 px (dopuszczalne 0,02). Równość odległości, poziomu LOD i liczby ukrytych części sprawdza `entry.ts`; żadna scena się na tym nie zatrzymała.
- Obejrzałem klatki obu silników dla `labels_min_icons` w medium: etykiety są w kadrze i w tych samych miejscach.

## Negatywy

| Negatyw | Wynik |
|---|---|
| Brak etykiety (`DROP_OBJECT`), 6 scen `labels_*`, medium i high | 6 z 6 FAIL w obu jakościach |
| Skala 0,8 i 1,25, 6 scen, medium | 6 z 6 FAIL dla każdej skali |
| Sam brak czaszki, medium | przy minimum FAIL (BAD 12,54 %), przy maksimum **niewykryty** |
| Sceny wip: `DROP_OBJECT` w `fog_edge`, `clouds_low`, `clouds_medium` | 3 z 3 FAIL |
| Zły preset chmur (`WEB_COMPARE_WRONG_CLOUDS`) w `clouds`, `clouds_low`, `clouds_medium` | 3 z 3 FAIL |

ZMIANY/COMMIT: brak zmian Evaluatora; oceniany `89d446bbc5635f551df42a203b1a0c91c36a196f` (scalenie `3043a4e1`)

TESTY (świeży worktree, llvmpipe):

| Bramka | Wynik |
|---|---|
| `cargo fmt --check`, `git diff --check`, actionlint | czyste |
| clippy `-D warnings` bez cech i z `gpu` | rc=0, rc=0 |
| `cargo test --locked --all-targets` | rc=0, 822 zaliczone, 0 błędów, 1 pominięty |
| to samo z `--features gpu`, seryjnie jak w CI | rc=0, 941 zaliczonych, 0 błędów, 2 pominięte; żadnego `SKIPPED` z braku adaptera |
| `run.sh all` medium | rc=0, 33 z 33 scen |
| `run.sh all` high | rc=1, 31 z 33; nie przechodzą `animals` (0,8597, znany artefakt) i `labels_max` (0,8953) |
| lista CI high | wszystkie 21 scen PASS |

Mutacje, które czerwienią `label_zoom_web`: próg plakietki 5,5 na 5,6; próg t 0,80 na 0,81; próg części 3 px na 2 px; skala ikony 0,85 na 0,7; pozycja Y licznika stosu 0,55 na 0,65.

## UWAGI (nie wymagają poprawki w tym temacie)

1. **Bramka „high: nie przechodzi wyłącznie `animals`”** nie jest spełniona dosłownie z powodu `labels_max`. Plakietka ma tam 3,2 × 1,1 px, a kryterium 3 wymaga tylko pomiaru i zapisu. Tak samo oceniono to w rundzie 1.
2. **Przy maksymalnym oddaleniu obraz nie wykrywa każdego błędu etykiety.** Uchodzi mu brak czaszki, a przy złej skali część ROI pozostaje zielona. Rozmiar i położenie pilnują tam `entry.ts` i test liczbowy. README to opisuje.
3. **Czaszka głodu wygląda inaczej niż w webie:** w porcie to cienki kontur, w webie gruby. Rozmiar, położenie i krycie są zgodne, ROI przechodzi. Przyczyną jest inny krój pisma, co opisuje README.
4. **Gracz nie zobaczy jeszcze tych zmian.** `src-tauri/src/gpu3d/scene.rs:890` i `:907` nadal wołają `city_batches` i `unit_batches`, a nowych etykiet nikt tam nie używa. Dopisek rundy 2 wyłącza to z zakresu; potrzebny jest osobny temat.

Nie kompilowałem `src-tauri` i nie uruchamiałem okna gry. Pomiaru „przed” ani weba na llvmpipe nie powtarzałem.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO

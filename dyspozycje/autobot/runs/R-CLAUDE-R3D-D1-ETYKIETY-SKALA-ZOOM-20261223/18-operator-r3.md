STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-ETYKIETY-SKALA-ZOOM-20261223
GOAL: Etykiety i plakietki na mapie 3D przy minimalnym i maksymalnym zoomie wyglądają w porcie jak w webie: rozmiar, położenie, widoczność i przezroczystość.

# Raport Operatora, runda 3

## Wynik

- Wszystkie 6 scen `labels_*` przechodzi w high na nowej referencji (Mesa llvmpipe, 4 próbki), bez zmiany progów. `labels_max` ma teraz SSIM 0,9401; wobec SwiftShadera miała 0,8953.
- `labels_max` jest dopisana na końcu listy CI high. Lista ma 30 scen.
- `run.sh all` w high kończy się rc=1 przez `clouds_low` i `clouds_medium` (uwaga 1). Te sceny domyka temat D1-5 SCENY-4. Wszystkie 30 scen listy CI przechodzi.

## Odpowiedź na ustalenia Final Control

| # | Ustalenie | Stan |
|---|---|---|
| 1 | Pomiar 6 scen w high, lista CI, liczby scen | wykonane; nazwa kroku: 30 scen, komentarz: 30 z 33, README: 30 zamiast 24 |
| 2 | Liczby high i opis `labels_max` w README i komentarzach workflow | wykonane; dopisane też negatywy w high |
| 3 | Pełne bramki na nowym SHA | wykonane na `f6ce5940`, wyniki w TESTY |

## Sceny etykiet, high (progi: MAE 8, BAD 12 %, SSIM 0,90)

| Scena | Okno / bufor | Cała klatka (MAE / BAD % / SSIM) | Najgorszy ROI (MAE / BAD % / SSIM) | Wynik |
|---|---|---|---|---|
| `labels_min_city` | 640×400 / 640×400 | 1,22 / 0,00 / 0,9946 | badge:7, cała klatka | PASS |
| `labels_min_unit` | 640×400 / 640×400 | 0,40 / 0,00 / 0,9962 | plate:101 2,50 / 0,00 / 0,9976 | PASS |
| `labels_max` | 3840×2160 / 2880×1620 | 0,02 / 0,00 / 0,9997 | plate:101 1,24 / 0,00 / 0,9401 | PASS |
| `labels_min_icons` | 640×400 / 640×400 | 1,39 / 1,38 / 0,9796 | stack:101 3,31 / 2,44 / 0,9327 | PASS |
| `labels_min_fields` | 640×400 / 640×400 | 0,60 / 0,22 / 0,9910 | worker:10,8 1,46 / 1,26 / 0,9821 | PASS |
| `labels_max_icons` | 7680×4320 / 5760×3240 | 0,01 / 0,00 / 0,9998 | yield:16,11 0,84 / 0,19 / 0,9761 | PASS |

- Odczyt z WebGL w każdej z 6 scen, także w oknach 4K i 8K: `ANGLE (Mesa, llvmpipe (LLVM 20.1.2 256 bits), OpenGL ES 3.2)`, `samples` 4. Klatka Rust: `msaa samples=4`.
- Odległość kamery jest równa w obu silnikach: 2,6667 w scenach `labels_min_*`, 320 w `labels_max*`. Położenie etykiet różni się najwyżej o 0,0006 px (dopuszczalne 0,02).
- Dwa pomiary, przed commitem i po nim, dały identyczne liczby we wszystkich ROI.
- Obejrzałem powiększony wycinek `labels_max` w high: trzy plakietki miast są w tych samych miejscach i mają ten sam rozmiar.
- Wyniki medium są takie same jak w rundach 1 i 2.

## Negatywy (tylko klatka Rust)

| Negatyw | Medium | High |
|---|---|---|
| Brak pierwszej etykiety każdego rodzaju (`DROP_OBJECT`) | 6 z 6 scen FAIL | 6 z 6 scen FAIL |
| Skala 0,8 | 6 z 6 FAIL | 6 z 6 FAIL |
| Skala 1,25 | 6 z 6 FAIL | 6 z 6 FAIL |
| Brak `badge:`, `plate:`, `stack:`, `gold:`, `worker:`, `yield:` | po 2 z 2 scen FAIL | po 2 z 2 scen FAIL |
| Brak `starving:` | FAIL przy minimum, **niewykryte** przy maksimum | tak samo |

Każdy przebieg ma rc=1. W żadnym logu nie ma błędu renderowania weba, więc czerwieni sam obraz.

ZMIANY/COMMIT: `f6ce59407d298b64a4b02c0ada91afc85dfd6c52`, gałąź lokalna `claude-wip/d1-etykiety-skala-zoom`. Runda 3 zmienia dwa pliki z allowlisty; kod Rust i skrypty bez zmian:
- `.github/workflows/rust-renderer.yml`: lista high, nazwa kroku, komentarz
- `rust-port/renderer/tools/web_compare/README.md`: tabele high, negatywy high, opis `labels_max`, liczba scen w sekcji CI

Diff względem bazy `f732fafad` nie zawiera pliku spoza allowlisty ani nic z `src/view/`.

TESTY (na `f6ce5940`, llvmpipe, Mesa 25.2.8):

| Bramka | Wynik |
|---|---|
| `cargo fmt --all -- --check` | rc=0 |
| clippy `-D warnings` bez cech i z `gpu` | rc=0, rc=0 |
| `cargo test --locked --all-targets` | rc=0, 823 zaliczone, 0 błędów, 2 pominięte |
| to samo z `--features gpu`, seryjnie jak w CI | rc=0, 943 zaliczone, 0 błędów, 4 pominięte; żadnego `SKIPPED` z braku adaptera |
| `run.sh all` medium | rc=0, 33 z 33 scen |
| `run.sh all` high | rc=1, 31 z 33; nie przechodzą `clouds_low` i `clouds_medium` |
| `check-reference.sh` | rc=0 |
| negatywy `labels_*`, medium i high | tabela wyżej |
| actionlint, `git diff --check` | czyste |

Pominięte testy mają w kodzie `#[ignore]`: pomiary czasu i jeden test wymagający fizycznej karty.

## UWAGI

1. **`clouds_low` i `clouds_medium` nie przechodzą w high z powodu próbek, nie obrazu.** Sceny te mają na stałe preset niski i średni, więc obie strony rysują bez MSAA (web 0 próbek), a referencja high wymaga 4. Skrypt zatrzymuje się przed porównaniem klatek. Sceny pochodzą z wip. `fog_edge` przechodzi w high; zgodnie z dopiskiem nie dopisałem jej do listy.
2. **Przy maksymalnym zoomie high słabiej niż medium wykrywa brak plakietki jednostki.** Plakietka ma 3,2 × 1,1 px. Po usunięciu wszystkich czterech medium czerwieni 101 i 104, a high tylko 104 (0,8421); brak samej 101 daje w high 0,9104 i przechodzi. Skali 1,25 high nie wykrywa na żadnej z czterech plakietek; scenę czerwienią wtedy plakietki miast. README podaje to jawnie. Położenie i rozmiar pilnują tam `entry.ts` i `tests/label_zoom_web.rs`.
3. **Zgodność w high nie dowodzi zgodności na fizycznej karcie.** Rust i web rysuje tu ten sam rasteryzer Mesa. Kroku high z tą listą nie uruchomiono jeszcze na GitHubie.
4. Gracz nie zobaczy jeszcze nowych etykiet: podłączenie w `src-tauri` jest poza zakresem według dopisku rundy 2.

BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO

Katalogi `.target` i roboczy bundle weba usunięte; worktree tematu zostaje.

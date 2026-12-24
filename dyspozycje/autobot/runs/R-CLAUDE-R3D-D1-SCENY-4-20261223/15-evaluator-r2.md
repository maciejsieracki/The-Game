# EVALUATOR, runda 2/5

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENY-4-20261223
GOAL: Bramka web_compare obejmuje obiekty na odkrytym, przygaszonym terenie, granice kilku państw oraz jednostkę po ruchu (klatka końcowa).
RUNDY: 2/5
DEPLOY/PUSH: NIE WYKONANO

## WNIOSEK

Kryteria rundy 2 są spełnione, a kryteria rundy 1 obowiązują nadal. Pomiary Operatora potwierdziły się we własnym worktree. Nie mam ustaleń do naprawy.

## ZMIANY/COMMIT

Oceniany commit `ac505033892f0a004a35c702288fec8578318470`, baza rundy 8e6786c6. Kodu nie zmieniałem.

- Diff rundy przeczytany w całości: 4 pliki, wszystkie w allowliście (dispatch, `tests/gpu_web_compare.rs`, `README.md`, `run.sh`). W teście i `run.sh` zmieniły się tylko komentarze.
- Scalenie: wobec strony D1-8 (ac0902f5) bez zmian w `renderer/src`, `compare.mjs`, `reference.mjs`, `gra/` i silniku, więc progi są te same. Linie dodane przez obie strony są zachowane, poza listami i zdaniami, które scalenie miało zaktualizować. Nowe sceny są na końcu list.

## KRYTERIA RUNDY 2

| nr | ocena | dowód |
|---|---|---|
| R2-1 | spełnione | Cztery sceny rc 0 w medium i high; `webOnly` 0, złych par 0. Negatywy rc 1, FAIL z ROI (tabela niżej) |
| R2-2 | spełnione | Lista high w yml = `run.sh --list-scenes`, 42 sceny. Nazwa kroku i komentarze poprawne; zdań o clouds poza listą ani „FAIL (reference)” już nie ma. Sekcja `cities-size` zgodna z kodem weba w pinie (`cities.ts:233-253`, `517-518`) i ze zmierzonymi rozmiarami ROI |
| R2-3 | spełnione | medium 42 sceny rc 0; high 42 sceny rc 0, 40 z MSAA 4x (`clouds_low` i `clouds_medium` bez MSAA, zgodnie z `reference.mjs`); `check-reference.sh` rc 0 |

Tabele „Measurement” w README: po 33 wiersze na jakość identyczne z moim pomiarem. Pozostałe 9 scen README opisuje w osobnych sekcjach, co samo podaje. Poprawiony wiersz high sceny `shore` (0.96–1.14 / 0.9857, negatyw najwyżej 0.8588) też się zgadza.

## NOWE SCENY

MAE / BAD% / SSIM całej klatki z maską; liczby kolejności takie same w obu jakościach.

| scena | medium | high | obiekty web | pary | złe |
|---|---|---|---|---|---|
| fog_objects | 0.11 / 0.10 / 0.9935 | 0.34 / 0.04 / 0.9918 | 1 | 0 | 0 |
| borders_multi | 0.16 / 0.13 / 0.9923 | 0.78 / 0.03 / 0.9863 | 9 | 32 | 0 |
| unit_moved | 0.26 / 0.21 / 0.9929 | 0.60 / 0.06 / 0.9884 | 42 | 131 | 0 |
| unit_march | 0.15 / 0.16 / 0.9905 | 0.68 / 0.07 / 0.9870 | 23 | 51 | 0 |

Ruch: ścieżka, koszt (4 i 3) i liczba klatek (34 i 26) takie same po obu stronach. Klatki high (web, Rust, negatyw) czterech scen i `cities-size` obejrzane obok siebie: przypadki są w kadrze i zgodne.

## NEGATYWY

Wszystkie rc 1. Cała klatka mieści się w progach, złych par 0, więc FAIL pochodzi z obrazu. Podana liczba czerwonych ROI i margines (0.90 − SSIM najgorszego ROI).

| scena, negatyw | medium | high | webOnly |
|---|---|---|---|
| fog_objects, DROP_OBJECT | 5 z 6, 0.4565 | 5 z 6, 0.4367 | 0 |
| borders_multi, DROP_OBJECT | 16 z 42, 0.4183 | 17 z 42, 0.4115 | 2 |
| borders_multi, WRONG_COLOR | 17 z 42, 0.5427 | 17 z 42, 0.5579 | 0 |
| borders_multi, WRONG_RELATION | 16 z 42, MAE 17.91 przy progu 8 | 16 z 42, MAE 17.77 | 0 |
| unit_moved, DROP_OBJECT | 5 z 25, 0.4194 | 5 z 25, 0.3247 | 5 |
| unit_moved, WRONG_FACING | 3 z 25, 0.3250 | 2 z 25, 0.2930 | 0 |
| unit_march, DROP_OBJECT | 5 z 5, 0.4868 | 5 z 5, 0.4188 | 4 |
| unit_march, WRONG_FACING | 4 z 5, 0.3665 | 4 z 5, 0.3207 | 0 |

## MOJE MUTACJE (cofnięte z kopii pliku)

| mutacja | wynik |
|---|---|
| `DROP_OBJECT` usunięty z `CHANGED_OBJECTS_ENV` (medium) | borders_multi, unit_moved i unit_march kończą się błędem „no Rust object for”; pole `webOnlyAllowed` jest potrzebne |
| odwrócona lista `drawOrder` (medium) | te same trzy sceny czerwone: 32, 130 i 50 złych par |
| zły wariant wszystkich sześciu miast w `cities-size` | czerwone 6 z 6 ROI w medium i high, także miasto 10,11 przy dolnej krawędzi kadru, zasłonięte w większości tabliczką (SSIM 0.7982 i 0.8208) |

## TESTY

- `cargo fmt --all -- --check` rc 0; clippy `-D warnings` bez cech i z gpu rc 0.
- `cargo test --locked --all-targets`: 834 passed, 0 failed, 2 ignored. Z gpu, `--test-threads=1`: 957 passed, 0 failed, 3 ignored, 0 SKIPPED.
- `engine_inputs`: fmt i clippy rc 0. actionlint i `git diff --check` czyste.
- Negatywy na nowych scenach oraz `cities-size` i `shore`. Nie powtarzałem DROP_OBJECT na pozostałych scenach, NO_RIVERS ani WRONG_CLOUDS.
- Nie uruchomiono: job na GitHub (brak push).

## BLOKADY

Brak.

## UWAGI BEZ WYMOGU POPRAWKI

- README podaje, że błędnego wariantu pozostałych pięciu miast w `cities-size` nie zmierzono. To było prawdą; mój pomiar wyżej pokazuje, że scena go wykrywa. Można to dopisać przy następnej zmianie README.
- Aktualna uwaga Operatora: workflow nie uruchamia się przy zmianach w `rust-port/engine/**`, więc zmiana API silnika może zepsuć `engine_inputs` bez czerwonego CI w tym samym PR. Decyzja orkiestratora.

## NASTĘPNY KROK

Final Control rundy 2. Worktree oceny, `.target` i pliki robocze usunięte. Raport nie jest w commicie.

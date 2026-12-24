# FINAL CONTROL, runda 1/5

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENY-4-20261223
GOAL: bramka web_compare obejmuje obiekty na odkrytym, przygaszonym terenie, granice kilku państw oraz jednostkę po ruchu (klatka końcowa).

## ZMIANY/COMMIT

- Stan oceniany: `5b24bcf2a7af3cd758eaef19fa825edaa72b0606`, świeży worktree. Kodu nie zmieniałem, nie commitowałem.
- Merge-base z bazą: `033ca49c864225d23a36c46f3ffeb026fe47f07c`, zgodny z dispatchem. Trzy commity liniowo: dispatch, sceny, poprawka ROI.
- Zakres: 11 plików (`.github/workflows/rust-renderer.yml`, dispatch, `rust-port/renderer/tests/gpu_web_compare.rs`, `rust-port/renderer/tools/web_compare/**`). Wszystkie w allowliście. `gra/`, `src-tauri`, silnik i `renderer/src` bez zmian; `compare.mjs` (progi) bez zmian.

## Zarzuty

**1. NAPRAW: zarzut zasadny, poprawka wykonana w ocenianym stanie, nic nie pozostaje do zrobienia.**

- Geometria: w pinie pas tożsamości zajmuje 0..0,45, a pas relacji 0,45..0,675 od krawędzi (`rangeOverlay.ts:506`). Dawny ROI 0,375..0,625 sięgał około 0,22 od krawędzi, więc pasa relacji nie obejmował. Obecny 0,11..0,89 (`gpu_web_compare.rs:1600`) sięga 0,675 po obu stronach.
- Scena poprawna: rc 0, 42 ROI, najgorszy SSIM 0.9733 (medium) i 0.9695 (high). Zgodne z odpowiedzią.
- `WEB_COMPARE_WRONG_RELATION=1`: rc 1, 16 z 42 ROI czerwonych w obu jakościach, największy MAE 17.91 i 17.77 przy progu 8. Zgodne. Najsłabszy czerwony ROI ma MAE 8.41 i 8.48, jak podaje README.
- Powtórzone negatywy: brak granicy 16 z 42 (medium) i 17 z 42 (high), zły kolor cywilizacji 17 z 42 w obu; wszystkie rc 1.
- README: 42 ROI, 19 krawędzi państwa 2 (przeliczone z etykiet ROI) i tabele zgodne z pomiarem. Zdanie „32 z 42 ROI czerwienieje co najmniej raz, we wszystkich 5 parach” sprawdzone mutacją `BROKEN_STATE` = 0, 1, 3 oraz stanem 2: 12, 16, 8 i 16 czerwonych, suma 32, 5 par.

## Kryteria końca (K1)

Skróty: medium = `run.sh` ze `WEB_COMPARE_SCENES=all`; high = `run.sh` z listą odczytaną z yml i `WEB_COMPARE_QUALITY=high`. Trójki liczb to MAE / BAD% / SSIM.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1a. Obiekty na heksach odkrytych, przygaszone jak w webie | `fog_objects`: 5 obiektów na heksach odkrytych i 1 na widocznym (asercja w teście), 6 ROI od 21x30 do 59x55 px. Medium 0.11/0.10/0.9935, high 0.34/0.04/0.9918. Web przygasza własnym `applyFogDimToObject3D`, zgodnie z `syncSettlementMeshFog` w pinie | spełnione |
| 1b. Co najmniej 3 państwa, różne kolory, stykające się granice | `borders_multi`: 4 państwa, 4 różne kolory cywilizacji, 5 par w styku, 42 ROI. Medium 0.16/0.13/0.9923, high 0.78/0.03/0.9863. Terytoria i kolory liczy osobno web i silnik | spełnione |
| 1c. Jednostka po ruchu wykonanym regułami obu stron | `unit_moved` i `unit_march`: log obu stron podaje tę samą ścieżkę, koszt (4 i 3), pozostały ruch (4 i 0) i liczbę klatek (34 i 26). ROI: 25 i 5, w tym figura, żeton, opuszczony heks, pierścień, zasięg albo trasa. Medium i high PASS; najgorszy ROI `unit_figure` 0.9368 (`unit_march`, high) | spełnione |
| 2a. Negatyw: obiekty bez przygaszenia | `WEB_COMPARE_DROP_OBJECT=1`: rc 1, 5 z 6 ROI; najniższy SSIM 0.4435 medium, 0.4633 high (margines 0.4565 i 0.4367) | spełnione |
| 2b. Negatyw: brak lub zły kolor granicy | Brak, zły kolor, zła relacja: rc 1 w medium i high; liczby przy zarzucie 1. Marginesy w README zgodne | spełnione |
| 2c. Negatyw: heks startowy albo zła orientacja | Heks startowy: 5 z 25 i 5 z 5 ROI w obu jakościach, SSIM figury 0.41-0.58. Obrót o 90 stopni: `unit_moved` 3 z 25 (medium) i 2 z 25 (high), `unit_march` 4 z 5 w obu; SSIM figury 0.53-0.61. Wszystkie rc 1 | spełnione |
| 3. PASS w medium i high przy niezmienionych progach; sceny na liście high | Medium: 31 scen rc 0. High: 29 scen rc 0, `msaa samples=4` w logu każdej z 29. `compare.mjs` bez zmian. Cztery nowe sceny są na liście high w yml | spełnione |
| 4. `fog_edge`, `clouds_low`, `clouds_medium` w high na llvmpipe; README, lista, liczby scen | `fog_edge` 0.55/0.39/0.9886, PASS, na liście. `clouds_low` 0.12/0.13/0.9978 i `clouds_medium` 0.14/0.11/0.9980 (z `WEB_COMPARE_ANGLE=gl-egl`): klatka i ROI (34 i 87) w progach, lecz referencja ma 0 próbek zamiast 4, więc rc 1 i słusznie poza listą. Wartości w README zgodne; nazwa kroku „29 scenes” i opis „29 of the 31” poprawne | spełnione |
| 5. Różnica wykryta przez nową scenę ma ustaloną przyczynę | Nowe sceny nie wykazują różnicy ponad progi, `renderer/src` nie wymagał zmian. Koszty terenu (pustynia 2 zamiast domyślnego 1) strona web bierze z danych jak `main.ts` w pinie; zasięgi zgodne w ROI | spełnione (brak wady portu) |
| 6. Dotychczasowe sceny bez regresji | 27 dotychczasowych scen PASS w medium, 24 z dotychczasowej listy oraz `fog_edge` PASS w high; `renderer/src` bez zmian | spełnione |
| Reguła przeciw samooszukiwaniu | Rozmiary ROI i czerwone negatywy jak wyżej; `scene.json` niesie rozkaz i miasta, nie wyniki. Klatki web i Rust trzech scen obejrzane obok siebie: przypadki są w kadrze i zgodne | spełnione |

Kryteria, których nie dało się zmierzyć: brak. Poza kryteriami: zdania README, że bez `WEB_COMPARE_ANGLE` sceny `clouds_low` i `clouds_medium` kończą się w `render-web.mjs` kodem 3, nie potwierdziłem osobnym uruchomieniem, tylko odczytem kodu (przy 0 próbkach i braku tej zmiennej skrypt ustawia `process.exitCode = 3`). Nie zmienia to wyniku kryterium 4.

## TESTY

| Bramka | Wynik |
|---|---|
| `cargo fmt --all -- --check` | rc 0 |
| `cargo clippy --locked --all-targets -- -D warnings`, bez cech i z `gpu` | rc 0, rc 0 |
| clippy `engine_inputs` | rc 0 |
| `cargo test --locked --all-targets` | rc 0, 817 testów, 0 błędów |
| `cargo test ... --features gpu -- --test-threads=1` | rc 0, 933 testy, 0 błędów, 0 pominięć `SKIPPED` |
| `check-reference.sh` | rc 0 |
| `actionlint` | rc 0 |
| `git diff --check` | rc 0 |

Granica dowodu: high porównuje lavapipe z llvmpipe, obie strony to Mesa; wynik nie mówi nic o fizycznym GPU. Przebieg w GitHub Actions nie był uruchamiany.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

Sprzątanie: worktree kontrolny, `.target` i pliki robocze kontroli usunięte.

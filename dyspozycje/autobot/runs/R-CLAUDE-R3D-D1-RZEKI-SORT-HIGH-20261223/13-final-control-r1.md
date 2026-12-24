# FINAL CONTROL r1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-RZEKI-SORT-HIGH-20261223
GOAL: rzeki i tabliczki w high porównane z webem na poziomie ROI, każda różnica ponad próg z dowiedzioną przyczyną, bramka wykrywa brak rzek bez zmiany progów.

Wszystkie sześć kryteriów końca jest spełnionych, zarzut 1 jest naprawiony. Uwagi z końca raportu nie wymagają poprawki przed integracją.

## ZMIANY/COMMIT

- Stan oceniany: d3aa26c73a576e171b971c05cb9d655220d711da (commity 08b7c271 i d3aa26c7), świeży worktree.
- `git merge-base` z commitem dispatchu e1ba52a5 = e1ba52a5; jego rodzicem jest baza 5f9cd9b6.
- `git diff --name-only 5f9cd9b6 HEAD`: `.github/workflows/rust-renderer.yml` (same komentarze), `src/gpu/draw.rs`, `tests/gpu_rivers.rs`, `tests/gpu_web_compare.rs`, `tools/web_compare/{README.md,entry.ts,run.sh}` i 00-dispatch.md. Wszystko w allowliście. Bez gra/, src-tauri i engine.
- `compare.mjs` (progi) bez zmian. Lista `SCENES` bez zmian (35 scen).
- Zmiana w `src/` ma dowiedzioną wadę portu (kryterium 5).

## ZARZUT 1: NAPRAW, wykonane w d3aa26c7, nic nie zostaje do zrobienia

Zarzut był zasadny, a odpowiedź zgadza się ze stanem repo.

- `entry.ts:431-440`: `webOnly > 0` bez `webOnlyAllowed` rzuca błąd sceny.
- `webOnlyAllowed` ustawia tylko pięć zmiennych celowych negatywów (`CHANGED_OBJECTS_ENV` w `gpu_web_compare.rs`).
- README („Draw order”), komentarz nad funkcją i opis w run.sh są zgodne z kodem.
- Moja mutacja `sort_center: None` w `plates.rs` i `rivers.rs`: run.sh rc=1 w medium i high. W obu jakościach webOnly wynosi 5 w rivers, 8 w units i 3 w labels_min_icons. Komunikat: „no Rust object for river renderOrder 50 at 25.6955,0.6000,20.4526”.
- Bez mutacji: webOnly 0 i wrong 0 w 35 scenach medium i 31 high.
- Zwolnione negatywy, które uruchomiłem, czerwienieją przez ROI, bez błędu kolejności (kryterium 6).

## KRYTERIA KOŃCA (K1)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. ROI rzek z rzutu geometrii wstęg, wyniki medium i high w README, bez nowej sceny | `run.sh` all medium i lista high: rivers ma 14 ROI, wszystkie PASS. `river_rois` liczy je z wierzchołków wstęg przez `project_to_pixel`. Najsłabszy: medium river@16,5 SSIM 0.9778, high river@8,9 SSIM 0.9791. Piksele weba zmienione przez rzeki (bundle z `riverStage` 0 wobec domyślnego): 1556 medium, 2063 high; w każdym ROI co najmniej 59 / 92, wszystkie 28 liczb jak w README. Port: 1554 / 2030, część wspólna 1546 / 2003. | spełnione |
| 2. `WEB_COMPARE_NO_RIVERS=1` czerwieni rivers w medium i high, z marginesami | rc=1 w obu, 10 z 14 ROI FAIL. Najmocniejszy negatyw: mouth@8,13 SSIM 0.7745 / 0.7796 (0.1255 / 0.1204 pod progiem). Najsłabszy pozytyw: 0.0778 / 0.0791 nad progiem. Cztery ROI nie łapią braku rzeki (river@8,7, 8,8, 16,6, 16,7) i README to podaje. Progi bez zmian. | spełnione |
| 3. Tabliczki w high: tabela ROI z istniejących scen, przyczyna każdej wartości ponad próg | README ma tabele units i labels_*. Pomiar high: 237 ROI we wszystkich scenach, 0 FAIL. Najsłabsze: units unit@12,5 0.9692; labels_min_unit plate:101 0.9976; labels_max plate:101 0.9401; labels_min_icons stack:101 0.9327; labels_min_fields worker:10,8 0.9821; labels_max_icons yield:16,11 0.9761; labels_min_city badge:7 0.9946. Żadna wartość nie przekracza progu, więc nie ma czego uzasadniać. | spełnione |
| 4. Kolejność rzeka/tabliczka zgodna z three r169, z testem czerwieniejącym po odwróceniu | `checkDrawOrder` porównuje z listami renderowania three 0.169.0: wrong 0 w każdej scenie. `WEB_COMPARE_RIVER_OVERLAY=1`: 238 par, w tym 45 rzeka × przezroczysty, wrong 0 w medium i high. Mutacja „przezroczyste przed nieprzezroczystymi”: overlay wrong 45, a `cargo test --test gpu_rivers` FAIL (`rivers_are_drawn_before_the_transparent_objects_over_them`). Mutacja „odwrócona głębia przezroczystych”: overlay wrong 77. W webie (pin, `scene.ts:2005-2029`) materiały rzek nie mają `transparent`. Lista weba w rivers to 5 rzek i 2 inne obiekty, więc woda i brzeg nie mają tam warstwy przezroczystej. | spełnione |
| 5. Wada portu naprawiona u źródła, różnica rasteryzatora dowiedziona pomiarem | Port sortował po `z / w`; three (`WebGLRenderer.projectObject`) po `_vector4.z` bez dzielenia. Po przywróceniu `z / w`: scena coast rc=1 (dwie pary chmur w złej kolejności), test `transparent_order_is_clip_z_also_behind_the_eye_plane` FAIL. Rasteryzator: overlay w medium ma river@8,10 SSIM 0.8962 na SwiftShader i 0.9857 na llvmpipe bez MSAA (`WEB_COMPARE_ANGLE=gl-egl`), przy tym samym wejściu portu. | spełnione |
| 6. Pozostałe sceny i negatywy bez regresji | medium 35 scen rc=0, high 31 scen rc=0. Wartości FULL z 48 wierszy głównych tabel README zgodne co do cyfry z pomiarem; wiersze poza rivers nie były w temacie zmieniane. Negatywy rc=1 przez ROI w medium i high: DROP_OBJECT (cities, units, selection, coast, borders, każda FAIL), DROP_LABEL=stack: (labels_min_icons), LABEL_SCALE=1.25 (labels_min_unit, labels_max_icons), WRONG_CLOUDS (clouds). | spełnione |

Dispatch nie ma dopisków kolejnych rund. Kryteriów niemierzalnych brak.

## TESTY

- `cargo fmt --check` rc=0; clippy `-D warnings` bez cech i z gpu rc=0.
- `cargo test --locked --all-targets`: 829 passed, 0 failed, 2 ignored.
- Z `--features gpu` (seryjnie): 951 passed, 0 failed, 4 ignored, bez SKIPPED.
- `check-reference.sh` rc=0, actionlint rc=0, `git diff --check` rc=0.
- Mutacje cofnięte przez kopię pliku; `git status --short` pusty przed clippy i testami.

## UWAGI (bez poprawki przed integracją)

1. Overlay w medium kończy się rc=1 przez rasteryzator (kryterium 5). To diagnostyka poza CI, opisana w README.
2. Odwrócenie samej głębi przezroczystych nie czerwieni scen units ani labels_min_icons w medium (rc=0): kolejność ich nakładających się obiektów wynika tam z renderOrder. Tę mutację łapie overlay, który nie działa w CI. Zmianę renderOrder obiektu powinien złapać `webOnly`, bo dopasowanie wymaga równego renderOrder; tego nie mutowałem.
3. Dwa obiekty na scenę w units, units_era* i labels_max mają status `ambiguous` (ten sam punkt sortowania), więc ich wzajemna kolejność nie jest sprawdzana. README to podaje.
4. README zostawia otwartą kolejność pierścienia zaznaczenia i trasy na płaskim lądzie (11 / 13 px, bez przekroczenia progu). Nie dotyczy rzek ani tabliczek. Tych liczb nie mierzyłem ponownie.
5. DROP_OBJECT uruchomiłem na pięciu scenach, nie na wszystkich scenach obiektowych.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO

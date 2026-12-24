STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENY-4-20261223
GOAL: Bramka web_compare obejmuje obiekty na odkrytym, przygaszonym terenie, granice kilku państw oraz jednostkę po ruchu (klatka końcowa).
RUNDY: 1/5
DEPLOY/PUSH: NIE WYKONANO

## ZMIANY/COMMIT

Commit `ea9ef62916a5a95ad82419727cb4fd33e72d225e` (gałąź lokalna claude-wip/d1-sceny-4, rodzic f4576887).

- `rust-port/renderer/tests/gpu_web_compare.rs`: sceny `fog_objects`, `borders_multi`, `unit_moved`, `unit_march` (dopisane na końcu listy), ich ROI i negatywy.
- `rust-port/renderer/tools/web_compare/entry.ts`: strona web tych scen z modułów pinu; `render-web.mjs` wypisuje w logu wynik reguł weba; `run.sh`: lista ROI.
- `rust-port/renderer/tools/web_compare/engine_inputs/` (nowy mały crate narzędziowy): ruch i terytoria liczone przez `civ-engine`.
- `rust-port/renderer/tools/web_compare/README.md`: pomiary, negatywy, opis scen.
- `.github/workflows/rust-renderer.yml`: lista high, liczba scen w nazwie kroku, komentarz.

`rust-port/renderer/src/**` bez zmian: nowe sceny nie wykryły wady portu. Progi bez zmian.

## STAN PRZED

- `fog`, `fog_edge`: sam teren pod mgłą, bez obiektów.
- `borders`: dwóch właścicieli, a kolory i heksy zapisuje do `scene.json` test Rust.
- `units`, `selection`: żeton, pierścień i trasa ustawione od razu, bez ruchu.
- Pomiar PRZED: 27 scen medium PASS (rc 0); 24 sceny z listy high PASS (rc 0); `fog_edge` w high PASS; `clouds_low` w high odrzucona przez kontrolę referencji (rc 3).

## NOWE SCENY

| scena | co sprawdza | kto liczy | ROI |
|---|---|---|---|
| `fog_objects` | farma, koń, kamieniołom, wioska i obóz na heksach odkrytych; drugi koń na heksie widocznym jako kontrola | web: `fogBrightnessForHex` + `applyFogDimToObject3D`; port: `MapObjectsLayer` + `apply_hex_fog` | 6, od 21x30 do 59x55 px |
| `borders_multi` | 4 państwa, 5 stykających się par, 3 kolory relacji | web: `collectTerritoryHexKeysByOwner`, `civColorForOwner`, `relationBorderColor`; port: silnik + `territory_border_group` | 45, po jednym na krawędź styku |
| `unit_moved` | jednostka dochodzi do celu, omijając wroga; zostaje ruch, więc zasięg na nowym heksie, bez trasy | web: `executeMarchStep` i pętla animacji; port: `execute_march_step_occ` + `MoveAnimation` | 25 (sylwetka 30x41, żeton z tabliczką, opuszczony heks, pierścień, każdy krążek zasięgu) |
| `unit_march` | ruch kończy się w drodze; dalsza trasa z etykietą tury od nowego heksu | jak wyżej | 5 (sylwetka 32x41, żeton, opuszczony heks, pierścień, trasa) |

`scene.json` zawiera tylko rozkaz oraz miasta, cywilizacje i relacje. Ścieżki, terytoria i kolory liczy każda strona sama; w logach ścieżka, koszt i liczba klatek weba i portu są takie same (np. `unit_moved`: 4 heksy, koszt 4, 34 klatki). Web przy ruchu nie obraca jednostki, ustawia tylko pozycję, i port robi to samo.

## WYNIKI PO (MASKED MAE / BAD% / SSIM; najgorszy ROI wg SSIM)

| scena | medium | najgorszy ROI | high | najgorszy ROI |
|---|---|---|---|---|
| fog_objects | 0.11 / 0.10 / 0.9935 | 0.9796 | 0.34 / 0.04 / 0.9918 | 0.9566 |
| borders_multi | 0.16 / 0.13 / 0.9923 | 0.9587 | 0.78 / 0.03 / 0.9863 | 0.9625 |
| unit_moved | 0.26 / 0.21 / 0.9929 | 0.9597 | 0.60 / 0.06 / 0.9884 | 0.9418 |
| unit_march | 0.15 / 0.16 / 0.9905 | 0.9772 | 0.68 / 0.07 / 0.9870 | 0.9368 |

## NEGATYWY (wszystkie rc 1; margines = 0.90 − SSIM najgorszego ROI)

| scena | błąd tylko w klatce Rust | medium | high |
|---|---|---|---|
| fog_objects | obiekty bez przygaszenia (`WEB_COMPARE_DROP_OBJECT=1`) | 5 z 6 ROI, margines 0.4565 | 5 z 6, 0.4367 |
| borders_multi | brak granicy państwa 2 (`WEB_COMPARE_DROP_OBJECT=1`) | 18 z 45, 0.5267 | 18 z 45, 0.5193 |
| borders_multi | zły kolor granicy państwa 2 (`WEB_COMPARE_WRONG_COLOR=1`) | 18 z 45, 0.7695 | 18 z 45, 0.7135 |
| unit_moved | jednostka na heksie startowym (`WEB_COMPARE_DROP_OBJECT=1`) | 5 z 25, 0.4194 | 5 z 25, 0.3247 |
| unit_moved | obrót o 90 stopni (`WEB_COMPARE_WRONG_FACING=1`) | 3 z 25, 0.3250 | 2 z 25, 0.2930 |
| unit_march | jednostka na heksie startowym | 5 z 5, 0.4868 | 5 z 5, 0.4188 |
| unit_march | obrót o 90 stopni | 4 z 5, 0.3665 | 4 z 5, 0.3207 |

Szósty ROI w `fog_objects` to obiekt na heksie widocznym, więc z założenia zostaje zielony. Najsłabszy wykryty obiekt tej sceny to koń 12,2: SSIM 0.7896 w medium, 0.8410 w high. W `borders_multi` państwa 2 dotyczy 18 krawędzi.

## FOG_EDGE, CLOUDS_LOW, CLOUDS_MEDIUM W HIGH (llvmpipe)

- `fog_edge`: PASS, 0.55 / 0.39 / 0.9886; negatyw FAIL. Dopisana do listy high.
- `clouds_low`, `clouds_medium`: nie przechodzą i nie są na liście. Mają na stałe `renderQuality` low i medium, a web włącza wygładzanie tylko w high, więc klatka web ma 0 próbek zamiast wymaganych 4 i odrzuca ją kontrola referencji. Zmierzone trybem diagnostycznym (`WEB_COMPARE_ANGLE=gl-egl`): 0.12 / 0.13 / 0.9978 i 0.14 / 0.11 / 0.9980, wszystkie ROI (34 i 87) w progach. W medium obie przechodzą.
- Lista high: 29 z 31 scen; nazwa kroku i README poprawione.

## RÓŻNICE WYKRYTE PRZEZ NOWE SCENY

1. Pierwsza wersja `unit_moved` pokazała w webie o jeden krążek zasięgu więcej (8,13). Przyczyna leżała w stronie testowej, nie w porcie: nie wołała `configureTerrainMovement` (`main.ts:1959-1965`), więc pustynia kosztowała 1 zamiast 2. Poprawione. Ta różnica mieściła się w progach dużego ROI całego zasięgu, dlatego zasięg ma teraz ROI na każdy krążek. Po ponownym usunięciu wywołania scena jest czerwona (`highlight@8,12`, BAD% 12.67).
2. Paski tabliczek jednostek różnią się w medium o 1 px. Wygląda to na znaną różnicę rasteryzatora opisaną w README („Health bars of the unit plates”); w tym temacie nie mierzyłem jej osobno.

## TESTY

- `cargo fmt --all -- --check`: rc 0. `cargo clippy --locked --all-targets -- -D warnings` bez cech i z gpu: rc 0.
- `cargo test --locked --all-targets`: 817 passed, 0 failed, 1 ignored. Z `--features gpu --test-threads=1`: 933 passed, 0 failed, 2 ignored, 0 pominięć z braku adaptera.
- `engine_inputs`: fmt i clippy `-D warnings` rc 0. `tools/cargo-locked-check.mjs`: 0 naruszeń.
- `run.sh all` medium: 31 scen, rc 0. High z listą z yml: 29 scen, rc 0.
- Regresja: `web.png` i `rust.png` wszystkich wcześniejszych scen (27 medium, 25 high) identyczne bajtowo PRZED i PO.
- `check-reference.sh`: rc 0. actionlint: czysto. `git diff --check`: czysto.
- Nie uruchomiono: job na GitHub (brak push), kompilacja na Rust 1.87.

## BLOKADY

Brak.

## UWAGI DLA EVALUATORA

1. Renderer nie może zależeć od silnika (B-DEP), a jego `Cargo.toml` jest poza allowlistą. Dlatego test uruchamia `engine_inputs` jako osobny proces (`cargo run --locked`). Pierwsza taka scena buduje silnik, lokalnie około 1 minuty.
2. Workflow uruchamia się tylko przy zmianach w `rust-port/renderer/**`. Zmiana API silnika może więc zepsuć `engine_inputs` bez czerwonego CI w tym samym PR. Dopisanie `rust-port/engine/**` do wyzwalaczy wykracza poza allowlistę yml; do decyzji orkiestratora.
3. `fog_objects` nie obejmuje lasu, cudów ani miast.
4. Na czas negatywu orientacji obracana jest sama figurka z pierścieniem właściciela; tabliczka zostaje.
5. Scena ruchu nie obejmuje mgły, miast, zaokrętowania ani stosów kilku jednostek.

## NASTĘPNY KROK

Evaluator rundy 1. `.target` i katalogi robocze tematu (bundle web, klatki) usunięte; zostały logi i skrypty w `/tmp/claude-0/s/218333677448/scratchpad/tmp-sceny4`. Raport nie jest w commicie, zgodnie z dispatchem.

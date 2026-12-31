# Final Control r1: R-CLAUDE-R3D-D1-SCENA-MIASTO-BUNT-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENA-MIASTO-BUNT-20261230
GOAL: Znak buntu nad miastem wygląda na mapie portu jak w webie (położenie, zoom, zasłanianie) i pilnuje tego stała scena.
RUNDY: 1/5

## ZMIANY/COMMIT

- Stan oceniany: `c0f34350aeb79dd0eea9a0e365f26899cd78dd18`; merge-base z bazą to `91c8e5ac489e48d5f99ebbeaef3ee4b87573635e` (równy bazie z dispatchu).
- Commity: `76fea0df8` (dispatch) i `c0f34350a` (sceny i naprawa). Dispatch nie zmienił się po `76fea0df8`, dopisków rund brak.
- Zakres mieści się w allowliście: `src/cities/revolt/mod.rs`, `tests/**`, `tools/web_compare/**`, `rust-renderer.yml` (lista high i opis), katalog runu. Sceny są dopisane na końcu `SCENES`, `ROI_SCENES` i listy high. `gra/`, `src/gpu`, engine, view-model i client bez zmian.
- Naprawa: `city_overlay_scene` ustawia `depth_write &= depth_test`. Okno mapy idzie tą samą drogą (`src-tauri/src/gpu3d/scene.rs:722`).
- Nie zmieniałem kodu i nie commitowałem. Mutacje robiłem wyłącznie we własnym worktree i cofnąłem je przed jego usunięciem.

## Zarzuty

Brak zarzutów do rozstrzygnięcia, więc nie ma orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## Kryteria końca (K1)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Najwyżej 2 nowe sceny, medium i high, rc 0 | `run.sh` ze scenami `revolt revolt_far`, medium (SwiftShader) i high (llvmpipe, 4x): rc 0 i rc 0. FRAME PASS i 10/10 ROI PASS w każdej | spełnione |
| 1. Progi bez zmian | diff od bazy nie dotyka `compare.mjs`; progi w logu `maeMax 8, badPctMax 12, ssimMin 0.9` | spełnione |
| 1. Dane z silnika, miasta z buntem i bez | `engine_inputs` `revolt` woła `update_revolt_grace` i `load_revolt_params` z `society-params.json`; 3 miasta z buntem, 2 bez (scena asertuje oba) | spełnione (tylko ostrzeżenie o buncie; `bunt` migracyjny to zdarzenie losowe i nie jest rysowany) |
| 1. Co najmniej dwa zoomy, znak częściowo przesłonięty | dwie kamery (bliska i gry, dystans 24). Obejrzałem klatki web i Rust w medium i high: płomienie nad 31, 33, 34 po obu stronach, brak nad 32 i 35, dół pod tabliczką, pasy granic przechodzą przez płomień | spełnione |
| 2. Test danych: rozmiar, położenie, skala, kolejność równe webowi z pinu | `cargo test --features gpu --test cities_revolt_web`: 4/4. `gen_sprite.mjs <dir> --check`: `sprite_vectors.json matches the pin` | spełnione |
| 2. Bez ręcznie przepisanych liczb | oczekiwane wartości geometrii i materiału czytane z JSON; w kodzie tylko wejścia i stałe trywialne (biel, 0). Mutacje: brak naprawy, pozycja 1.25, skala 0.8, glif y=30, `render_order` 13 - każda czerwieni test | spełnione |
| 3. Negatyw: brak znaku | `WEB_COMPARE_REVOLT=none`, medium i high: rc 1, ROI FAIL 3/3 w obu scenach; `DROP_OBJECT=1`: 1 | spełnione |
| 3. Negatyw: znak nad złym miastem | `wrong-city`: ROI FAIL 5 w obu scenach i jakościach | spełnione |
| 3. Negatyw: złe położenie | `shift`: ROI FAIL 3 w obu scenach i jakościach | spełnione |
| 3. Negatyw: zła skala | `scale`: ROI FAIL 3 w obu scenach i jakościach | spełnione |
| 3. Negatyw: złe zasłanianie | `on-top`: 5 i 5; `depth-write`: `revolt` 3, `revolt_far` 2; obie jakości | spełnione |
| 4. Różnica portu naprawiona, pomiar przed i po | Przed (usunięta linia naprawy, ta sama scena): rc 1; medium SSIM ROI 0.82-0.87 (`revolt`), 0.80-0.82 (`revolt_far`); high 0.84-0.88 i 0.81-0.83. Po: rc 0, najniższy SSIM ROI 0.9866 (medium) i 0.9873 (high) | spełnione |
| 4. Różnice poza allowlistą opisane | dla znaku buntu nie znalazłem różnicy wymagającej zmiany poza allowlistą (patrz też uwaga 2) | spełnione |
| 5. 71 dotychczasowych scen bajtowo identycznych z bazą | binaria testu z bazy i z HEAD, 71 scen x medium i high: 142/142 `rust.png`, `map.json` i `scene.json` identyczne (`cmp`), wszystkie rc 0 | spełnione |

Kryteriów niemierzalnych brak. Wyglądu w natywnym oknie Tauri nie sprawdzałem (zakaz uruchamiania); drogę okna potwierdziłem z kodu i testami `src-tauri`.

Sprawdziłem też tezę z README, że płomień z testem głębi nie zmienia w tych scenach pikseli: po ustawieniu `depth_test = true` klatki są identyczne bajtowo w obu scenach i jakościach.

## TESTY

- `rust-port/renderer`: `cargo test` bez cech 861 przeszło, 0 błędów; z `--features gpu` 1006 przeszło, 0 błędów (oba `--test-threads=1`).
- `cargo +1.100.1 clippy --all-targets -D warnings` bez cech i z `gpu`: rc 0; `cargo fmt --check`: rc 0.
- `engine_inputs`: fmt i clippy rc 0.
- `cargo +1.88 check --locked --all-targets --features gpu` (renderer): rc 0.
- `rust-port/client`: `cargo test --locked` 293 przeszło, 0 błędów.
- `src-tauri`: clippy `--features gpu3d --all-targets` rc 0; `test --features gpu3d --lib` 364 przeszło, 0 błędów, 11 ignorowanych (z pustym zastępczym `frontend-v2/dist` w moim worktree).
- `actionlint` rc 0; `check-web-compare-high.mjs` rc 0 (73/73); `rust-testy-po-lint.mjs` rc 0; testy node strażników (check-web-compare-high, web-compare-pin, reference, check-web-pins-ci, rust-testy-po-lint, rust-lint-coverage) bez błędów.
- `check-new-code-en.mjs --mode error` od bazy: 0 trafień, 7 ostrzeżeń (człon `MIASTO` z ID tematu i nazwy `Miasto{}`), rc 0. `git diff --check`: czysto.
- Nie uruchomiłem: pełnego `run.sh all` ze stroną webową dla 73 scen. Dla 71 starych scen wejścia obu stron (`map.json`, `scene.json`) i klatki Rust są identyczne z bazą, a zmiana w `entry.ts` działa tylko przy kluczach `cityCiv` i `revolt`. Nie uruchomiłem też `bramki-przed-push.mjs` w trybie wykonującym (tylko `--plan`; bramki wyżej pojedynczo).

## Uwagi (nie wymagają poprawki przed integracją)

1. `rust-port/renderer/tools/web_compare/engine_inputs/src/main.rs:21-22`: zdanie „The web side computes the same from the same request (...); no result crosses from one to the other” nie dotyczy nowego rodzaju `revolt`. Strona webowa dostaje ID ocenione przez silnik Rust (`entry.ts`, `getRevolt: sc.revolt.includes`). `revolt.rs` mówi to poprawnie, więc to tylko nieścisłość komentarza. Regułę buntu web kontra Rust ta scena więc nie porównuje, porównuje obraz.
2. Obserwacja poza GOAL, niezweryfikowana obrazem: tabliczka miasta ma w porcie `depth_test: false` i `depth_write: true` (`rust-port/renderer/src/cities/overlay/mod.rs:134-140`), a potok zapisuje wtedy głębię (`src/gpu/draw.rs:820`), inaczej niż WebGL. To ta sama klasa różnicy co naprawiona. Może przycinać elementy rysowane po tabliczce (`renderOrder` powyżej 12) z testem głębi. Kandydat na osobny temat.

## BLOKADY

Brak.

## NASTĘPNY KROK

Integracja przez orkiestratora.

## DEPLOY/PUSH: NIE WYKONANO

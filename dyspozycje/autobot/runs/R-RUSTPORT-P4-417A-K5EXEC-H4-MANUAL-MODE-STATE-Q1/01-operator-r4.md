# #417A r4 — Operator

**STATUS** — PASS etapu Operatora

**DOMAIN** — GAME

**TEMAT** — `R-RUSTPORT-P4-417A-K5EXEC-H4-MANUAL-MODE-STATE-Q1`, r4/5. Zakres merytoryczny r3.

**BAZA I KANDYDAT** — `d013ce101673db788d3c6ae63d5b0135213d1d6c` → `3a8451ff11b595f439ecc0741e1f6ab9a9724ee8`. Drzewo `rust-port/engine` `10be131e015213a8ad131983015aec0613f91ff1`. Dispatch `5ac464f7ec290434a8613e93dfc8f0c253bc06b5`.

## Korekty zmierzone na bazie

- Kompilator zwrócił `E0271` przy `body.complete(unit_ref(&queue[idx]), &mut st)`. `awaiting` jest teraz `Option<usize>`, a identyfikator jawnie konwertuje się z `String` do `&str`. Oś i asercje kolejki pozostały takie same.
- Na bazie test `tryb_reczny_efekty_oblezenia_r3_zgodne_z_pinem` wykazał rozjazd `st_mur / safe-guarded-target`. `_siegeShooterThreats` w pinie przed odczytem zagrożenia woła `_applyTerrainRange`, które podwaja zasięg wyłącznie dla aktualnego `onWallWalkway` (`battleScene.ts:7467–7502,7924–7937`). Generator w `reset` nadaje `onWallWalkway:false`, a konsument po zmianie kafla pozostawiał flagę rozstawienia Rust. Migawka r3 zapisuje tę flagę wejściową dla wszystkich jednostek. Rust przywraca ją przed liczeniem zagrożeń przez istniejący port. Oczekiwany wybór bezpiecznego celu z pinu pozostał taki sam.
- Usunięcie tylko nowego klucza `onWallWalkway` z odtworzonego JSON przywraca pełną równość z fixturą z bazy. To 405 wartości logicznych z 27 scen. Korekta rundy 4 obejmuje wyłącznie dwa testy, generator i tę fixturę.

## Wyniki na kandydacie

| Bramka | Wynik |
|---|---|
| `cargo +1.97.0 test --offline --test p4_417a_manual_body_vectors --test p4_417a_manual_mode_state --no-fail-fast` | EXIT 0, ciało 5/5, stan i kolejka 42/42, 0 błędów |
| `cargo +1.97.0 fmt --all -- --check` | EXIT 0 |
| `cargo +1.97.0 clippy --offline --all-targets -- -D warnings` | EXIT 0 |
| `cargo +1.97.0 test --offline --all-targets --no-fail-fast` | EXIT 0, 563 zestawy, 4436 zaliczone, 0 błędów, 1 wcześniej ignorowany |
| Mutacje w produkcyjnym konsumencie, po przywróceniu źródeł | 5/5 wykrytych, EXIT 0 dla skryptu potwierdzającego mutacje i czysty diff |
| `git diff --check d013ce10..3a8451ff` | EXIT 0 |

Przed jedną sekwencją Cargo dostępnych było 8 822 370 304 B na `/workspace`. Użyto Rust 1.97.0, `CARGO_INCREMENTAL=0`, `CARGO_PROFILE_DEV_DEBUG=0`, `CARGO_PROFILE_TEST_DEBUG=0`, `CARGO_BUILD_JOBS=2`, wspólnego targetu operatora i zależności offline. Log bramki czystego kandydata SHA-256 `c9928c87cdd6321fb132a0e1ae8d86f9c4240b2bd1c706081e1c74fbf8a056da`.

## Pokrycie i odtworzenie pinu

Rust wykonał 1470 przypadków kroku ciała i 1170 marszu atomowego z r2, wcześniejsze 12 scen wejścia na mur i scenę marszu wieży oraz 27 nowych scen oblężenia w obu trybach. Nowe sceny sprawdzają taran i wyłom, pułapkę piechoty, dostępność bezpiecznego celu i jego zmianę pod ostrzałem na murze, rzece i w lesie. Cztery sceny kolejki ProdBody obejmują 10 punktów, w tym ponowne odroczenie, próg 39/40 ms, brak `acted` przed `done` i końcowe `refresh`.

Pin `07d2fbd72f758705f8e1d59cc4968027ffbafe75`. Pięć fixtur zregenerowano na Node `24.22.3` i TypeScript `5.9.3`. Wszystkie pięć `cmp` zwróciło 0. Pozostał strażnik źródła `3eeeb760bc0efdbb8108ac3dcf36efe5a202a8f1bec5583ede354abc0d4da34d`, bez override.

| Fixtura | SHA-256 |
|---|---|
| `manual_body_step_vectors.json` | `e2b9659cf9e6e5280ff695ce23a06d4445a6b2ad2025cc55035c8f6eed03f5e6` |
| `manual_body_climb_vectors.json` | `8eec8b07ed3e44e3e04e00e557bb0654d60f12480ac5b181787c04a552460f23` |
| `manual_body_siege_vectors.json` | `52daf0675611bf647d898220fa62bc0edcc7bf24c785148dcf75bb4347db7012` |
| `p6_player_order_queue_vectors/vectors.json` | `a680417fa4f0be605f821786ff3be681b8df8a4603ba953c87fce4923997c693` |
| `p6_player_order_queue_vectors/prod_body.json` | `4267d6f31de2933e399ecec49140f9a78260ce8510773dfb7a50cd675f821901` |

## Mutacje

Każdy mutant był kompilowany osobno. Po każdym teście przywrócono źródło. Wszystkie mutacje zakończyły się właściwą porażką asercji testu z kodem Cargo 101.

| Zmiana | Zaobserwowana rozbieżność | SHA-256 logu |
|---|---|---|
| Arbitralne użycie żądanego celu zamiast celu portu | wybór (36, 24) zamiast (33, 24) | `972010f8aa57761a43b70e1660b05d03feaed6dca8c1ff901f9167dea05076e9` |
| Pominięcie marszu piechoty pod wieżę | brak oczekującego marszu | `53eaeaaa340f38bf7f1ba40292e1bdee711f1d082b089242f8899f515da64d56` |
| Dodanie obrażeń do HP bramy zamiast odjęcia | niezgodność HP bramy | `1b51d2036dc2b00bc571b26dd990d548bbb3833a24b7d7441ff2d47cbf2a7e71` |
| Zamiana 40 ms na 41 ms | zdarzenie `schedule:41` zamiast `schedule:40` | `f6ef73c84d1d8aeec1115449f8245e161c659729e518b277ae6cf1be15d1735b` |
| Zaznaczenie `acted` przed callbackiem `done` | różnica flagi `acted` w punkcie oczekiwania | `9d47723c524862105a72ec727d2dcb9b2dd2ef1bb3eaefc6134b0f372397589a` |

Log całej sekwencji z mutacjami ma SHA-256 `91fb4e75df731a97b00ee4b7d26a7dd9a3692224de221342f52a46c39dc0269b`. `git diff --exit-code` potwierdził czyste źródła i testy po przywróceniu.

**PRZEKAZANIE** — kandydat jest gotowy do oddzielnego Evaluatora w tej samej rundzie.

#422 obejmuje wykonanie bezpiecznego marszu z tagu `reczny-oblezenie-bezpieczne-podejscie`, faktyczną ścieżkę UI → sesja → SiegeLoop i blokadę generała, po zamknięciu tego tematu. Zakres r3 porównuje decyzję bezpiecznego podejścia i jej argumenty.

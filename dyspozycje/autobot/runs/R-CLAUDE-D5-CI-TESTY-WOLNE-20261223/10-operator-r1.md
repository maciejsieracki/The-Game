# 10-operator-r1 — R-CLAUDE-D5-CI-TESTY-WOLNE-20261223

Uwaga (Obrona r1): raport poprawiony po zarzutach Evaluatora (`11-evaluator-r1.md`), zgodnie z `12-obrona-r1.md`. Zmienione sekcje: STATUS, ZMIANY/COMMIT, TESTY (PRZED, PO, K2, K4), BLOKADY, RUNDY, NASTĘPNY KROK. Kod testów nie zmienił się w tej rundzie.

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-TESTY-WOLNE-20261223
GOAL: Oba testy (p6_8i_pick, p6_k5loop_wiring_a_pin) wykonują się wyraźnie krócej, z tym samym pokryciem, bez #[ignore]. Wg K2' (dopisek orkiestratora, dc0badfc4): p6_8i_pick poniżej 60 s i co najmniej 2× szybciej niż PRZED (czas ścienny, te same warunki); p6_k5loop_wiring_a_pin bez zmiany kodu, z dowodem pomiarowym.

ZMIANY/COMMIT:
- Kod testu: `3189505d5` (`rust-port/engine/tests/p6_8i_pick.rs`: pętla scenariuszy `pick_auto_improvements_matches_pinned_web_vectors` na wątkach, `check_scenario`, asercje bez zmian).
- Dopisek K2 orkiestratora: `dc0badfc4` (decyzja K2'; bez zmiany kodu).
- Poprawka tego raportu (Obrona r1): commit SHA jest w polu `commit` wyniku StructuredOutput Obrony oraz w `git log` brancha `claude-wip/d5-ci-testy-wolne`. Nie da się go wpisać do pliku przed własnym commitem.
- Allowlista: `rust-port/engine/tests/p6_8i_pick.rs` (zmieniony w 3189505d5), `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-TESTY-WOLNE-20261223/10-operator-r1.md`, `12-obrona-r1.md`.
- Brak zmian w `src/**`, `Cargo.toml`, `p6_k5loop_wiring_a_pin.rs` i wektorach. Po mutacjach M1–M4 (cofane kopią pliku): `git diff --numstat -- rust-port/engine/src` pusty, plik testu identyczny z `dc0badfc4` (`cmp` OK).

TESTY:

Baza PRZED: `d2d838efc` (dispatch). Plik `p6_8i_pick.rs` jest identyczny w `d2d838efc` i `db191645b`. Pomiary na 4 rdzeniach wspólnych z innymi tematami, load 2–6.

PRZED — p6_8i_pick (wall = czas ścienny, CPU = user):

| Przebieg | Źródło | wall s | CPU s |
|---|---|---|---|
| P-1 | Operator r1, `time` | 83.68 | 83.59 |
| P-2 | Operator r1, `time` | 89.41 | 89.16 |
| P-3 | Ewaluator, libtest `finished in` (`eval-r1-out-p8-base-1.txt`) | 83.64 | 82.8 (raport Ewaluatora) |
| P-4 | Ewaluator, libtest (`eval-r1-out-p8-base-2.txt`) | 83.44 | 82.5 (raport Ewaluatora) |
| P-5 | Ewaluator, libtest (`eval-r1-out2-p8-base-3.txt`) | 85.28 | nie zmierzono |
| P-6 | Ewaluator, przebieg z `P6_8I_DUMP` (`eval-r1-dump-base.txt`) | 80.88 | nie zmierzono |

Mediana PRZED: 83.66 s (n = 6), min 80.88 s, max 89.41 s. Pojedynczy `pick_auto_improvements_matches_pinned_web_vectors`: 93.95 s (CPU 93.09 s; Operator, osobny przebieg, poza medianą). PRZED jest jednowątkowy: CPU ≈ wall we wszystkich przebiegach z podanym CPU.

Wąskie gardło (pomiar, nie domysł): instrumentacja czasu w pętli `check`: wywołania silnika `run_scenario` = 89.95 s z 90.24 s całości, 5128 scenariuszy; czas harnessu testu pomijalny.

- p6_k5loop_wiring_a_pin (19 testów), PRZED: wall 71.07 s / CPU 166.14 s (Operator, run 1); wall 88.44 s / CPU 178.28 s (Operator, run 2); wall 67.28 s (libtest, `eval-r1-out-k5-base-1.txt`) / CPU 155.0 s (raport Ewaluatora); wall 71.51 s (libtest, `eval-r1-out-k5-base-2.txt`) / CPU 142.2 s (raport Ewaluatora). Pliku logu `time` dla CPU z Ewaluatora nie ma w scratchpadzie.
- Najdłuższy pojedynczy test k5, `predkosc_bitwy_wektory_pinu_bajt_w_bajt`: 47.03 s (Operator, load wyższy); 37.86 s (Ewaluator, uruchomiony sam, load ok. 3.8).
- CI (odczyt, `gh run view 51204577778 --log`, commit f668ff23, który ma już `[profile.dev] opt-level=1`): Linux/Public: p6_8i_pick 66.57 s, p6_k5loop_wiring_a_pin 62.96 s; Windows: p6_8i_pick 81.72 s, p6_k5loop_wiring_a_pin 63.10 s.

PO — p6_8i_pick (kod `3189505d5` = `dc0badfc4`, 4 rdzenie):

| Przebieg | Źródło | wall s | CPU s |
|---|---|---|---|
| O-1 | Operator r1, `time` | 38.40 | 96.85 |
| O-2 | Operator r1, `time` | 37.53 | 90.64 |
| O-K | Operator, pomiar kontrolny (ten sam kod, pętla mutacyjna) | 31.39 | 86.29 |
| E-1 | Ewaluator, libtest (`eval-r1-out-p8-commit-1.txt`) | 48.84 | 99.1 (raport Ewaluatora) |
| E-2 | Ewaluator, libtest (`eval-r1-out-p8-commit-2.txt`) | 30.37 | 83.4 (raport Ewaluatora) |
| E-3 | Ewaluator, `time` (`eval-r1-time2.log`) | 42.58 | 90.30 |
| E-4 | Ewaluator, `time` (`eval-r1-time2.log`) | 34.91 | 87.13 |
| E-5 | Ewaluator, przebieg z `P6_8I_DUMP` (`eval-r1-dump-commit.txt`) | 24.01 | nie zmierzono |

Mediana PO: 36.22 s (n = 8), czyli 2.31× względem mediany PRZED (83.66 s). Najgorszy przebieg: 48.84 s, czyli 1.71× względem mediany PRZED. Przebiegów ≥2×: 6 z 8 (przebiegi 42.58 s i 48.84 s są poniżej 2×). Stosunki poszczególnych przebiegów do mediany PRZED: 24.01 → 3.48; 30.37 → 2.75; 31.39 → 2.67; 34.91 → 2.40; 37.53 → 2.23; 38.40 → 2.18; 42.57 → 1.97; 48.84 → 1.71.

Dwa rdzenie (`taskset -c 0,1`, load 5.8): PO 58.69 s (CPU 93.09 s). PRZED na 2 rdzeniach nie mierzono. Ponieważ PRZED jest jednowątkowy, stosunek 83.66/58.69 ≈ 1.43× jest szacunkiem, nie pomiarem. Margines do progu 60 s wynosi 1.3 s.

Zysk pochodzi z równoległości, nie z mniejszej pracy: CPU PO 83–99 s (wszystkie przebiegi z podanym CPU) wobec CPU PRZED 82–89 s.

- p6_k5loop_wiring_a_pin, PO (kod nietknięty, 19 passed): wall 90.55 s / CPU 164.29 s (Operator, load ok. 5); wall 59.21 s / CPU 143.3 s (Ewaluator, `eval-r1-out-k5-commit-1.txt`); wall 68.40 s / CPU 140.4 s (Ewaluator, `eval-r1-out-k5-commit-2.txt`).

K1 (PRZED): spełnione. Czasy wall i CPU, co najmniej 2 przebiegi na każdy target. Wąskie gardło p6_8i_pick zmierzone instrumentacją (engine 99.7%). Dla k5 wskazano czasy per test (sekcja K2).

K2 (PO):

- p6_8i_pick: SPEŁNIONE w medianie (36.2 s < 60 s; 2.31× względem mediany PRZED). NIE jest spełnione w każdym przebiegu: 6 z 8 przebiegów ≥2×, najgorszy 1.71×. Na 2 rdzeniach 58.7 s, czyli blisko progu 60 s. Stosunek 2× zależy od obciążenia maszyny (load 2–6). Przyjęte kryterium: mediana z przebiegów w tych samych warunkach.

- p6_k5loop_wiring_a_pin: bez zmiany kodu (K2' z dc0badfc4). Dowód pomiarowy:
  - Dolna granica wall = max(najdłuższy pojedynczy test; suma CPU / liczba rdzeni). Dla danych Ewaluatora (CPU 140–143 s): max(37.9 s; 35–36 s) = ok. 38 s. Dla danych Operatora (CPU 164–178 s): CPU/4 = 41–45 s, więc dolna granica to 41–45 s. Wcześniejsze „41–45 s” było samym CPU/4 przy wyższym CPU pod obciążeniem; poprawny zakres to 38–45 s.
  - Cel 2× względem PRZED (67.3–71.5 s) to 33.6–35.8 s, czyli poniżej dolnej granicy 38 s. Dwukrotne skrócenie jest nieosiągalne bez zmiany `src/**` albo podziału najdłuższego testu, a to wykracza poza K2'.
  - Dowód, że czas k5 to czas silnika. Jest to wniosek z treści testu i sumy CPU, a nie profil per test:
    - Treść: `predkosc_bitwy_wektory_pinu_bajt_w_bajt` (`rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs:1317–1422`; funkcja kończy się w linii 1422). Wywołuje `SiegeBattleSession::prepare_scene` (l. 1347), `frame_raf` (l. 1355–1367), `s.finish()` (l. 1381, 1390) oraz pętlę `while s.phase() != SessionPhase::Finished { check(&s.step(FRAME_MS).unwrap().actions); }` (l. 1385–1387). Wszystko to kod silnika z `src/**`.
    - Zmierzona część harnessu: `vectors()` (parsowanie JSON i asercje pinu) 0.012 s (instrumentacja Operatora).
    - Niezmierzone osobno: domknięcie `check`, `pin_session_data()`, parsowanie `SPEED_VECTORS`. Są w tym samym teście, ale ich czasu nie zmierzono. Wniosek „czas = silnik” nie jest więc pomiarem per test.
    - Suma CPU 140–178 s przy wall 59–90 s: testy biegną równolegle, a CPU jest w większości czasem symulacji.

K3 (pokrycie):
- p6_8i_pick: liczba testów 5 → 5; `assert` 30 → 30; `#[ignore]` 0. Programowo: zbiór przetworzonych scenariuszy (linie `P6_8I_DUMP=` z `got`/`want`, posortowane) identyczny PRZED i PO: 5128 scenariuszy, 3570 z niepustymi oczekiwanymi pikami; `cmp` bez różnic.
- p6_k5loop_wiring_a_pin: plik nietknięty (19 testów, bez zmian).

K4 (nietautologiczność). Mutacje cofane kopią pliku; po każdej `git diff --numstat -- rust-port/engine/src` pusty.

- M1: `rust-port/engine/src/domain/auto_improvements.rs:113` `JEDEN_NA_ILU_OBYWATELI` 10.0 → 11.0. Czerwony PRZED i PO wyłącznie `helper_constants_match_web` (`tests/p6_8i_pick.rs:454`, left 10.0, right 11.0). Zmieniony test `pick_auto_improvements_matches_pinned_web_vectors` pozostaje zielony (`eval-r1-mutrun-M1-commit.txt`).
- M2: `rust-port/engine/src/domain/auto_improvements.rs:119` `AUTO_ULEPSZENIA_PRACA_RESERVE` 30.0 → 31.0. Czerwony PRZED i PO wyłącznie `helper_constants_match_web`. Zmieniony test zielony (`eval-r1-mutrun-M2-commit.txt`).
- M3 (logika): `rust-port/engine/src/domain/auto_improvements/fort_claim.rs:228` `if gain < FORT_CLAIM_MIN_NEW_HEXES` → `<=`. Zmieniony test `pick_auto_improvements_matches_pinned_web_vectors` CZERWONY:
  - PRZED (test z `d2d838efc`): panic `tests/p6_8i_pick.rs:384:5`, 3 niezgodne scenariusze: `fort-146`, `r4b-fort-gain-one`, `r4b-fort-gain-one-staged`; rc 101, 78.53 s. Log Obrony: `obrona-r1-M3-PRZED.txt`.
  - PO (test z `dc0badfc4`): panic `tests/p6_8i_pick.rs:425:5`, te same 3 scenariusze; rc 101, 47.48 s. Log: `obrona-r1-M3-PO.txt`.
- M4 (stała używana w ścieżce pick): `rust-port/engine/src/domain/auto_improvements.rs:155` `FORT_CLAIM_MIN_NEW_HEXES: f64 = 1.0` → `2.0`. Zmieniony test CZERWONY:
  - PRZED: panic `:384:5`, te same 3 niezgodne scenariusze; 79.32 s. `helper_constants_match_web` też czerwony (`:439`). Log: `obrona-r1-M4-PRZED.txt`.
  - PO: panic `:425:5`, te same 3 scenariusze; 31.34 s. `helper_constants_match_web` też czerwony (`:480`). Log: `obrona-r1-M4-PO.txt`.

Wynik K4: zmieniony test wykrywa dwie mutacje logiki/stałych w ścieżce pick (M3, M4), zarówno PRZED, jak i PO. Target wykrywa M1–M4. Logi Ewaluatora dla M3: `eval-r1-mut2run-M3-base.txt` i `eval-r1-mut2run-M3-commit.txt`.

K5 (bramki zmienionego targetu):
- `rustfmt --check --edition 2021 tests/p6_8i_pick.rs`: OK (runda 1).
- `cargo clippy --locked --test p6_8i_pick -- -D warnings`: rc 0 (runda 1).
- Testy zielone lokalnie: p6_8i_pick 5 passed (PO); p6_k5loop_wiring_a_pin 19 passed (PO).
- `git diff --check`: OK.
- W Obronie r1 nie zmieniono pliku testu (`cmp` z `dc0badfc4` OK), więc fmt i clippy nie były ponownie uruchamiane.
- Brak uruchomienia pełnego „All engine targets” (zgodnie z dispatchem). Test `edge_tax_for_work_amount_bitexact` nie dotyczy tematu.

BLOKADY:
- Brak blokady technicznej.
- K2 p6_8i_pick: spełnione w medianie, nie w każdym przebiegu (6 z 8 ≥2×). Na 2 rdzeniach 58.7 s. Stabilność 2× zależy od obciążenia. Do rozstrzygnięcia przez Final Control, czy wystarcza mediana.
- K2 p6_k5loop_wiring_a_pin: zgodnie z K2' bez zmiany kodu. Skrócenie 2× wymaga zmiany `src/**` (profilowanie silnika) albo podziału najdłuższego testu. To osobna pozycja D6-22, poza allowlistą tego tematu.
- Rozbieżność attribution: dispatch żądał `Co-Authored-By: Claude <noreply@anthropic.com>`. Obowiązująca instrukcja sesji nakazuje `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Zastosowano wersję sesji (ten sam wybór w Obronie r1).
- `11-evaluator-r1.md` jest nieśledzony w worktree (artefakt Ewaluatora). Nie jest częścią commita Obrony.

RUNDY: 1/5 (werdykt Ewaluatora r1: PASS-WITH-NOTES; poprawki raportu w Obronie r1, patrz `12-obrona-r1.md`)

NASTĘPNY KROK: Final Control (R-CLAUDE-D5-CI-TESTY-WOLNE-20261223, runda 1, po poprawkach Obrony). Integracja dopiero po Final Control.

DEPLOY/PUSH: NIE WYKONANO

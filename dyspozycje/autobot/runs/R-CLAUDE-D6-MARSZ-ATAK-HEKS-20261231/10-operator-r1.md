STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-MARSZ-ATAK-HEKS-20261231 (D6-112)
GOAL: Marsz z rozkazem ataku na sąsiedniego wroga/wroga w zasięgu ma zostawiać atakującego (i stos) na tym samym heksie co web (pin 07d2fbd72).

## K1 — zachowanie weba (ustalone przed kodem, pomiar, nie domysł)

Źródło: `git show 07d2fbd72:...` oraz uruchomienie kodu web przez esbuild 0.24.0 na pinie. Artefakt pomiaru (runda 2, ponowny pomiar, wyniki identyczne z rundą 1): `dyspozycje/autobot/runs/R-CLAUDE-D6-MARSZ-ATAK-HEKS-20261231/k1-measure-web-07d2fbd72.txt`, skrypt `dyspozycje/autobot/runs/R-CLAUDE-D6-MARSZ-ATAK-HEKS-20261231/k1-measure-web-07d2fbd72.cjs` (bundle `gra/src/game/planned-march.ts` z `git archive 07d2fbd72 gra`, wywołanie `executeMarchStep`).

Konwencja cytatów: WSZYSTKIE poniższe numery linii dotyczą PINU `07d2fbd72`, a nie katalogu `gra/` w repo (repo ma inny plik `gra/src/units/setup.ts`: `computePath` w linii 884, pin: 1019).

Kod web (pin `07d2fbd72`):
- `07d2fbd72:gra/src/game/planned-march.ts:154` `isMarchAttackDest` — cel ataku nie jest przeszkodą na trasie (użycie: `:323`, `:343`).
- `07d2fbd72:gra/src/units/setup.ts:1019` `computePath` (wrapper) i `:1030-1035` `computePathImpl` (parametr `occupied` w :1035); cel przechodzi zawsze: `:1141-1153` gałąź `nKey === destKey` („Destination: always passable… do not block due to occupied”); blokada `occupied` dotyczy tylko niecelowych heksów: `:1157` `if (occupied.has(nKey)) continue;`. Uwaga: `:1077-1085` to `heapPop` (kolejka priorytetów), nie logika trasy.
- `07d2fbd72:gra/src/game/planned-march.ts:353` `executeMarchStep` — `arrived = last == dest`; `canOccupy` dla celu ataku: `07d2fbd72:gra/src/main.ts:31504-31506`.
- `07d2fbd72:gra/src/main.ts:31213` `planMarchTo` — dla wroga na celu ustawia `attackUnitId`; segment wykonywany tylko gdy `planningStackRuchLeft > 0` (warunek w tej funkcji).
- `07d2fbd72:gra/src/main.ts:31132-31143` `tryLaunchMarchAttack` — po dotarciu, `hexDistance <= 1` (dla celu = atakujący już na heksie wroga, odległość 0) → atak.
- `07d2fbd72:gra/tools/planned-march-test.cjs:124`: `assert(attackStep.ok && attackStep.arrived, 'occupied enemy dest reachable')` — zamierzone zachowanie potwierdzone testem web.

Pomiar web (movePath / arrived / stop / cost):
- A: sąsiad (1,0), ruch 2 → `["1,0"]`, arrived=true, cost 1 (atakujący STAJE na heksie wroga).
- A2: sąsiad, ruch 1 → `["1,0"]`, arrived=true, cost 1.
- A3: sąsiad, ruch 0 → nie wykonuje segmentu (`no_movement`), brak zmiany pozycji.
- B: wróg (2,0), ruch 4 → `["1,0","2,0"]`, arrived=true, cost 2 (atakujący i stos na heksie wroga).
- B2: wróg (2,0), budżet 2 → `["1,0","2,0"]`, arrived=true, cost 2.
- C: wróg (2,0), budżet 0 → `no_movement`, brak segmentu, plan zostaje.
- D: wróg (3,0), budżet 1 → `["1,0"]`, arrived=false (dojście w kolejnej turze).

Wniosek K1: web przy marszu+ataku wchodzi na heks wroga, gdy budżet pokrywa trasę (także dla sąsiada z minimum 1 MP, reguła MIN-MOVE). Bez zapasu ruchu nie rusza się.

## K2 / K4 — port (rust-port/engine) vs web

Port (`rust-port/engine/src/domain/playable_movement.rs:627-` `execute_march_segment_for_unit`, `:802-` `plan_march_to`) jest strukturalnie tym samym algorytmem: `can_occupy` dla celu ataku, `arrived`, `attack_pending` przy `hex_distance <= 1`, `clear_planned_march_for_unit(force=true)`, stos przesuwany na `last`.

Istniejący test `cel_wroga_w_zasiegu_konczy_na_granicy_bitwy` (`rust-port/engine/tests/p4_1h_move_q6.rs`, wiązany przez `tests/suites/g10.rs`) — PASS: atakujący na (1,0), bitwa na (1,0), plan usunięty. Zgodne z web A.

Dodane testy (K2, pokrycie brakującego przypadku „start dalej”):
- `cel_wroga_dalej_z_zapasem_wchodzi_na_heks_wroga` — wróg (2,0), ruch 3 → Moved{path [(1,0),(2,0)], cost 2, arrived, attack_pending}, bitwa (2,0). Zgodne z web B.
- `cel_wroga_dalej_bez_zapasu_zapisuje_plan_bez_segmentu` — wróg (2,0), ruch 0 → PlannedWithoutSegment, plan z `attackUnitId` zostaje, brak bitwy. Zgodne z web C.

Oba nowe testy są ZIELONE od razu. Nie było czerwonej wersji przed poprawką, bo NIE wprowadzono poprawki kodu silnika: port zgadza się z web (K4). Testy są charakteryzacyjne (utrwalają zgodność z webem).

Brak zmiany kodu silnika/DTO/renderu. Zmieniono tylko `rust-port/engine/tests/p4_1h_move_q6.rs` (allowlista: `rust-port/engine/tests/**`).

## TESTY
- `cargo test --test p4_1j_planned_march_pin_vectors` (CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0): 4 passed.
- Tymczasowa rejestracja `p4_1h_move_q6` w Cargo.toml (tylko do pomiaru, przywrócono z kopii; `git status` pokazuje tylko test): 25 passed.
- `cargo test --test suite_g10 cel_wroga`: 3 passed (w tym 2 nowe).
- `rustfmt --edition 2021 --check` na zmienionym pliku: rc=0.
- `git diff --check`: czysto.
- NIE uruchomiono: pełnych testów silnika, clippy, bridge_contract, szybkich bramek (K5) — to bramki kolejnej rundy/Evaluatora; w tej rundzie brak zmiany kodu produkcyjnego.
- Nie uruchomiono natywnej aplikacji Tauri, nie wykonano `npm run build/dev` w `gra/`.

## BLOKADY
Brak twardych blokad. Uwagi:
- K3 (okno bitwy, odwrót `cancel_field_battle`, wynik bitwy stawiają jednostki jak web) nie był badany w tej rundzie. Rozstrzygnięcie zależy od tego, jak web stawia atakującego na heksie wroga w oknie bitwy — do zbadania w rundzie K3.
- Objaw z dispatchu („przesuwa atakującego i stos na heks wroga”) jest ZGODNY z webem (K1), a nie rozbieżnością port–web. Jeśli właściciel uważa to zachowanie za błędne w obu implementacjach, to decyzja o zmianie reguły gry (nie wolno wymyślać zasady bez właściciela) — rekomendacja: DECISION_REQUIRED z pytaniem do właściciela, czy wejście na heks wroga przy marszu+ataku jest zamierzone (web: tak, wg komentarzy `isMarchAttackDest`/testów web).

## RUNDY
1/10 (poprawka wykonana: pomiar web + testy; bez zmiany kodu produkcyjnego, K4).

## NASTĘPNY KROK
Evaluator: zweryfikować K1 (pomiar web, scenariusze A–D) i K2 (2 nowe testy + istniejący). Następnie Final Control: decyzja, czy K4 wystarcza, czy wymagana rozgrywka właściciela (DECISION_REQUIRED) przed K3. Bramki K5 (pełne testy silnika, clippy, bridge_contract) przed integracją.

DEPLOY/PUSH: NIE WYKONANO

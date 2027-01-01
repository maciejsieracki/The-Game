STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-MARSZ-ATAK-HEKS-20261231 (D6-112)
GOAL: Marsz z rozkazem ataku na sąsiedniego lub dalszego wroga ma zostawiać atakującego (i stos) na tym samym heksie co web (pin 07d2fbd72).

ZAKRES OCENY: commit 065ef9edaee9e772ef23a77466538fd044863848 (gałąź claude-wip/d6-marsz-heks), runda 1/10. Ocena w świeżym worktree (detached, usunięty po ocenie). Nie zmieniano kodu, nie commitowano, nie pushowano.

## Zakres diffu (allowlista)
- Commit 065ef9edae zmienia dokładnie 2 pliki: `rust-port/engine/tests/p4_1h_move_q6.rs` (+66, tylko dwa nowe testy) oraz `dyspozycje/autobot/runs/R-CLAUDE-D6-MARSZ-ATAK-HEKS-20261231/10-operator-r1.md` (katalog runu). Oba w allowliście. Brak zmian w `gra/`, DTO, renderze, mapgen.
- `git diff --check` dla zmienionego pliku: czysto.
- Uwaga zakresu (nie dotyczy tej rundy): względem bazy z dispatchu 52bbb3d945 gałąź ma 141 plików, wszystkie wniesione przez merge b6d5f49ce2 (drugi rodzic 75c7ec5366, wip `rust-port-wip/civ3-claude-20261220`), m.in. `src-tauri/frontend-v2/src/ui/perfReport.ts`, `tools/*`, `.github/workflows/*`, `rust-port/engine/tests/village_rewards_web_vectors.rs`. Żaden z nich nie jest w allowliście D6-112. Commit tej rundy ich nie dotyka. FC powinien potwierdzić, że baza dispatchu to stan po merge wip (wtedy zakres jest czysty), albo wyjaśnić te pliki przed integracją.

## K1 — zachowanie weba (zmierzone niezależnie)
- Kod web na pinie 07d2fbd72 potwierdzony: `gra/src/game/planned-march.ts:154` (`isMarchAttackDest`), `:353` (`executeMarchStep`), `gra/src/main.ts:31132-31143` (`tryLaunchMarchAttack`), `:31213-31298` (`planMarchTo`, segment tylko gdy `planningStackRuchLeft(stack) > 0`, linia 31294), `:31504-31506` (`canOccupy` = cel ataku).
- Pomiar niezależny: `git archive 07d2fbd72 gra`, bundle esbuild 0.24.0 z `executeMarchStep`, ten sam map (Rownina), unit ruch = budżet, enemy z `attackUnitId`, `canOccupy` jak w web (`canOccupy || cel ataku`):
  - sąsiad (1,0), budżet 2 → path [(1,0)], cost 1, arrived=true, bez stop
  - sąsiad (1,0), budżet 1 → path [(1,0)], cost 1, arrived=true
  - wróg (2,0), budżet 3 → path [(1,0),(2,0)], cost 2, arrived=true
  - wróg (2,0), budżet 4 → path [(1,0),(2,0)], cost 2, arrived=true
  - wróg (2,0), budżet 2 → path [(1,0),(2,0)], cost 2, arrived=true
  - wróg (2,0), budżet 0 → ok=false, stop=no_movement, brak segmentu
  - wróg (3,0), budżet 3 → path [(1,0),(2,0),(3,0)], arrived=true
- Zgodne z pomiarem Operatora (A, A2, B, B2, C). Przypadku D (wróg (3,0), budżet 1) nie powtarzałem.
- Uwaga do cytatów Operatora: `gra/src/units/setup.ts:1080-1085` wskazuje na `heapPop`, a nie na `computePath` (ten jest w `setup.ts:1019`, logika `occupied` w `computePathImpl` od ok. `:1032`). Wniosek (cel nie jest blokowany przez `occupied`) jest poprawny, cytat jest błędny. Patrz ustalenie 1.

## K2 — testy silnika
- `rust-port/engine/tests/p4_1h_move_q6.rs:460-525` (nowe): `cel_wroga_dalej_z_zapasem_wchodzi_na_heks_wroga` (ruch 3, wróg (2,0): Moved{path [(1,0),(2,0)], cost 2, arrived, attack_pending}, bitwa (2,0)) oraz `cel_wroga_dalej_bez_zapasu_zapisuje_plan_bez_segmentu` (ruch 0: PlannedWithoutSegment, plan z attackUnitId, brak bitwy). Oba zgodne z pomiarem web (B, C).
- Istniejący `cel_wroga_w_zasiegu_konczy_na_granicy_bitwy` (sąsiad, zapas ruchu) — zgodny z web A.
- Pokrycie trzech przypadków K2 z dispatchu: sąsiad z zapasem (istniejący), dalej z zapasem (nowy), dalej bez zapasu (nowy). Komplet.
- Testy są charakteryzacyjne (zielone od startu, bo brak poprawki silnika zgodnie z K4). Warunek "czerwienieje przed poprawką" nie dotyczy, bo nie ma poprawki.
- Uruchomione w świeżym worktree: `cargo test --test suite_g10 cel_wroga` (plik jest włączony przez `tests/suites/g10.rs`, nie jako osobny target w Cargo.toml) — 3 passed. `cargo test --test suite_g10` — 502 passed, 0 failed, 1 ignored.

## K3 — okno bitwy, odwrót, wynik bitwy
- NIE ZMIERZONE w tej rundzie (Operator zaznaczył to jako przyszłą rundę K3). Commit nie dotyczy K3. To nie jest wada tej rundy, ale temat nie może zamknąć się na K1/K2/K4/K5 bez K3. Patrz ustalenie 2.

## K4 — brak zmiany kodu
- Potwierdzone dla scenariuszy A, B, C (sąsiad i dalej, z zapasem i bez): port (`rust-port/engine/tests/p4_1h_move_q6.rs` przez `playable_movement.rs`) daje ten sam wynik co web. Brak zmiany kodu produkcyjnego w commicie, zgodnie z K4.

## K5 — bramki
- `cargo clippy --all-targets -- -D warnings` w `rust-port/engine`: rc=0, bez ostrzeżeń.
- `cargo test --test bridge_contract`: 70 passed, 0 failed.
- `cargo test --no-fail-fast` (cały engine, świeży worktree): 5986 passed, 0 failed, 10 ignored, 52 bloki wyników.
- Nie uruchamiano natywnej aplikacji Tauri, nie uruchamiano `npm run build/dev` w `gra/`.

## Pytania do właściciela (DECISION_REQUIRED nie jest potrzebne)
- Operator zaznaczył, że zachowanie "wejście na heks wroga przy marszu+ataku" jest zgodne z webem (K1). Nie jest to rozbieżność port–web, więc nie wymaga pytania A/B/C, dopóki web jest źródłem prawdy.

## USTALENIA
1. `dyspozycje/autobot/runs/R-CLAUDE-D6-MARSZ-ATAK-HEKS-20261231/10-operator-r1.md`, sekcja K1: cytat `gra/src/units/setup.ts:1080-1085` jest błędny (to `heapPop`). Poprawka: zmienić na `gra/src/units/setup.ts:1019` (`computePath`) i ewentualnie `:1032` (`computePathImpl`, logika `occupied`). Plik w allowliście runu.
2. K3 (okno bitwy, `cancel_field_battle`, wynik bitwy stawiają jednostki jak web) nie został zmierzony. Do zrobienia w rundzie K3 przed READY_FOR_DEPLOY. Nie blokuje tej rundy, ale temat jest niezamknięty.
3. Zakres względem bazy 52bbb3d945 zawiera 141 plików z merge wip b6d5f49ce2, poza allowlistą D6-112. FC ma potwierdzić, że to baza dispatchu (scalony stan), zanim uzna zakres za zgodny. Nie dotyczy zmian tej rundy.

## BLOKADY
- K3 nieoceniony (patrz ustalenie 2). Brak innych blokad.

## RUNDY
1/10. Werdykt: PASS-WITH-NOTES dla rundy 1 w zakresie K1, K2, K4, K5. K3 otwarte.

## NASTĘPNY KROK
Obrona/Operator: poprawić cytat z ustalenia 1 w 10-operator-r1.md (bez zmiany kodu). Potem FC: potwierdzić bazę zakresu (ustalenie 3) i zaplanować rundę K3. READY_FOR_DEPLOY dopiero po K3 i integracji przez orkiestratora.

DEPLOY/PUSH: NIE WYKONANO

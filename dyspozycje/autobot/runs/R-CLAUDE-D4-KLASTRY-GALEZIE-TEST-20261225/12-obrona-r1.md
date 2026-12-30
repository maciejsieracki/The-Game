STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-KLASTRY-GALEZIE-TEST-20261225
GOAL: Każda osiągalna gałąź wyboru środka klastra gracza ma wektor z uruchomionego pinu, zgodny w porcie, a zepsucie tej gałęzi czerwieni test.
ROLA: Obrona, runda 1/5. Baza: 0fc89bdac970b9f74e206fd061c10209aad3e548

## ODPOWIEDZI NA ZARZUTY
1. PRZYJMUJĘ — oba wektory ze znacznikiem `klastry.quarterMovesPlayer` miały `states: 0`, więc pominięcie bloku web clusters.ts:3450-3454 było niewidoczne.
   - Poprawka: gen_cluster_center_branches.mjs:327-328, przypadki `quarters-move-capital-states` (fuzzCase 50175, 40x30, 1 miasto-państwo) i `quarters-move-capital-two-states` (fuzzCase 50162, 60x40, 2 miasta-państwa).
   - Osobny znacznik `klastry.quarterMovesPlayerStates` (generator :93, `BRANCHES` w p6_d4_cluster_center_branches.rs:58). Zapala się tylko wtedy, gdy web naprawdę zmienia `pendingStateSlots`: na przypadku 212 (`states: 0`) go nie ma, na 50162, 50175, 50287, 51307 i 200434 jest.
   - Dowód: port bez mutacji 4/4 zielone; pominięcie bloku w porcie czerwieni test na obu nowych przypadkach (port `[[19,25]]`, web `[[19,24]]` dla 50175).

## ZMIANY/COMMIT
89ce76ec7 (kod testu i raport Evaluatora); ten raport jest w następnym commicie.
- generator: 2 przypadki, 1 znacznik;
- wektory wygenerowane od nowa z uruchomionego pinu: doszły dokładnie 2 wiersze, 31 starych bez zmian co do bajtu;
- test: jeden wpis w `BRANCHES` (32 → 33). Istniejące asercje bez zmian.

`src/` i `Cargo.toml` są równe wip e5fad4d3f. Wszystkie pliki mieszczą się w allowliście.

## MUTACJE
Zmieniany był blok w `enforce_quarter_spread_on_klastry`, cofnięty przez kopię pliku. `src/` po cofnięciu bez różnic.

| Mutacja | Wynik |
|---|---|
| brak mutacji | 4/4 zielone |
| pominięte przeliczenie slotów gracza (z zarzutu) | czerwony, oba nowe przypadki |
| o jeden slot mniej | czerwony, oba nowe przypadki |
| odstęp gracza jak u obcych (`min_dist`) | zielony, mutacja równoważna |

Ostatnia nic nie zmienia w nowej grze: web :57 ustawia `MIN_DIST_FOREIGN_IN_CLUSTER = MIN_DIST_START_CITY_STATE`, a :3499 daje graczowi tę samą wartość domyślną. Inną wartość dałaby tylko stara opcja `minDystans`, której żaden kod w `gra/src` nie przekazuje.

38 mutacji Operatora nie powtarzałem: porównanie w teście i stare wektory się nie zmieniły.

## TESTY
RUSTUP_TOOLCHAIN=1.100.1, na plikach z 89ce76ec7:
- pełny `suite_g04`: 331 passed, 0 failed, 4 ignored (te same co w raporcie Operatora). Zawiera nowy test oraz p6_d4_player_cluster, p6_d4_start_hex, p6_d4_genopts_session;
- pełny `suite_g06` (z p6_m00_skeleton): 330 passed, 0 failed;
- `suite_guard`: 7 passed;
- `cargo clippy --locked --all-targets -- -D warnings`: 0; `cargo fmt --check`: 0;
- nowy test osobno: 0,4 s, bez `#[ignore]`;
- `tests/suites/generate.py`: „zapisano 0 plik(ów)”;
- `git diff --check` wobec e5fad4d3f: czysto;
- KOD-EN: 0 trafień, 1 ostrzeżenie nieblokujące (`.miasta`, jak wcześniej).

`.target` i pliki robocze usunięte, procesów w tle brak.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO

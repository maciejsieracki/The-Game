STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223
GOAL: Naprawić zarzut 1 Final Control (runda 3, K3): test zakończenia wycinki pod miastem ma przechodzić przez `advance_turn` i wykrywać brak hooka fazy AI. Kryterium przyjęcia: po zakomentowaniu `playable.rs:2452` test daje FAILED. Zarzut 2 (uwaga) odnotowany jako ograniczenie dowodu.
RUNDA: 4/5

ZMIANY/COMMIT:
- Commit: b20f1ca0d10fe6c70a0bf7bcf493f6f6cd65abfa (branch claude-wip/d6-ulepszenia, worktree /tmp/claude-0/s/681008379446/scratchpad/d6-ulep). Nie pushowano, nie mergowano.
- Allowlista: `rust-port/engine/src/domain/playable.rs` (tylko test `zalozenie_miasta_na_wycince_konczy_ja_bez_zwrotu_pracy` w module `clearing_city_tests` oraz jego komentarz doc) i `rust-port/engine/tests/p6_ulepszenia_budowa_r2.rs` (wiersz tabeli asercji o zakończeniu wycinki pod miastem). Kod produkcyjny nie zmieniony.
- Zmiana testu: wycinka startuje komendą `build_improvement("wyrab")`; miasto jest dokładane w stanie jak wcześniej; `turns_left` wycinki ustawione na 2 (synthetycznie, zob. odstępstwo niżej); zakończenie idzie wyłącznie przez `advance_turn()` (hook fazy AI). Asercje: `hex_clearing` puste, Praca bez zmian, teren Forest -> Plains, przyrost drewna w tej turze równy jednemu plonowi tury Economy (bez drugiego ticku).
- Raport zapisany w worktree poza commitem (żeby nie wpisywać SHA commita do jego własnej treści).

ODSTĘPSTWO OD POLECENIA (ważne dla Evaluatora i Final Control):
Polecenie zakładało, że samo `advance_turn` z danymi pinu (`turns_left = 1`) pokaże hook fazy AI. To nie działa, z przyczyn z kodu:
- Kolejność faz: `CANONICAL_PHASE_ORDER` (`rust-port/engine/src/domain/events.rs:25-35`) ma Economy przed Ai.
- Tick wycinek jest na fazie Economy (`playable.rs:2402`), a wycinka z `turns_left = 1` jest wygaszana w tym ticku, zanim dojdzie faza AI.
- Pin: `wyrab.wycinka.tury = 1` (`gra/data/terrain-improvements.json`, wpis `wyrab`). Jedyna wycinka w katalogu ma 1 turę.
- Wniosek (z kodu, nie zmierzony osobnym przebiegiem): przy danych pinu i przepływie komend hook `end_clearings_under_cities` po `run_ai_phase_session` nie ma czego zakończyć. Test z `turns_left = 1` przechodziłby też bez hooka, bo wycinkę wygasza Economy. Dlatego przypadek ustawia `turns_left = 2`; po pierwszym ticku Economy zostaje 1 tura, a zakończenie pochodzi z hooka AI.
- Konsekwencja do decyzji Final Control: hook w `playable.rs:2452` jest w obecnym pinie osiągalny tylko dla synthetycznego `turns_left >= 2` (albo dla założenia miasta przez AI na wieloturowej wycince, której pin nie generuje). Web `finalizeCityFounding` (`main.ts:16172`) dotyczy miast AI tak samo. Do rozstrzygnięcia: zostawić hook jako zgodność z webem i odnotować jako martwy w produkcyjnym przebiegu, czy zawęzić K3.
- Uwaga o białej skrzynce: test wpisuje `turns_left` wprost, ale sama wycinka, koszt, las i Praca pochodzą z komend. Evaluator ocenia, czy ta jedna zmiana mieści się w regule „wpisanie wycinki wprost niczego nie dowodzi”.

ZARZUT 2 (uwaga, nie blokuje): odnotowany jako ograniczenie dowodu, bez zmiany kodu. Test `tick_wycinki_trzy_tury_zgodny_z_wektorem_weba` (`playable.rs`, ok. 4341 po zmianie) pozostaje białoskrzynkowy; jego doc comment już mówi, że przypadek jest synthetyczny i komenda nie da tury > 1 przy danych pinu. Dowód wieloturowy przez zapis i `advance_turn` nie jest przeprowadzony przy danych pinu.

TESTY:
- Przed zmianą (wg zarzutu Final Control, nie powtarzane w tej rundzie): `clearing_city_tests` 3/3 PASSED przy zakomentowanym `playable.rs:2452`.
- Po zmianie, `cargo test --lib clearing_city_tests` (toolchain 1.97.0, CARGO_BUILD_JOBS=2): 3/3 ok (log: /tmp/claude-0/s/681008379446/scratchpad/d6-ulep-fix/run1.log).
- Mutacja: `playable.rs:2452` zakomentowane (`// MUTACJA: ...`), ten sam test: `zalozenie_miasta_na_wycince_konczy_ja_bez_zwrotu_pracy` FAILED, panic `playable.rs:4335`: „faza AI nie zakonczyla wycinki pod miastem”; pozostałe dwa testy ok. Kod przywrócony, `git diff` po mutacji czysty (log: .../d6-ulep-fix/mut.log).
- Pełny `cargo test --no-fail-fast` w `rust-port/engine`, 1.97.0: EXIT 0; suma z 604 bloków `test result`: passed 4875, failed 0, ignored 2 (log: /tmp/claude-0/s/681008379446/scratchpad/d6-ulep-fix/full.log). Obejmuje testy `p6_ulepszenia_budowa_r1`, `_r2` i testy `bridge_contract`.
- `cargo clippy --all-targets -- -D warnings`: EXIT 0 (log: .../d6-ulep-fix/clippy.log).
- `cargo fmt --check` (pliki `playable.rs` i `p6_ulepszenia_budowa_r2.rs`): EXIT 0.
- `git diff --check`: czysto.
- Nie uruchomiono w tej rundzie: toolchain 1.100.1 (kod produkcyjny się nie zmienił, ale bramka 1.100.1 nie była wykonana), front `frontend-v2` (nie dotknięty), natywna aplikacja Tauri (poza zakresem).
- Sprzątanie: katalog `.target` po bramkach usunięty; worktree tematu nie usunięto.

BLOKADY: brak blokad technicznych. Odstępstwo od polecenia opisane wyżej; nie blokuje kryterium, ale wymaga decyzji o hooku (zob. wyżej).

RUNDY: 4/5.

NASTĘPNY KROK: Evaluator r4 z tym samym ID i commitem b20f1ca0d; następnie Final Control r4. Do rozstrzygnięcia przez Final Control: status martwego hooka `playable.rs:2452` przy danych pinu oraz zakres dowodu zarzutu 2.

DEPLOY/PUSH: NIE WYKONANO

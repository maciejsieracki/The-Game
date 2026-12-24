# 18-operator-r3 — R-CLAUDE-D6-WOJNA-HAMULEC-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WOJNA-HAMULEC-20261223
GOAL: wojna wypowiedziana z hamulca dyplomatycznego w `advance_turn` ma te same skutki w stanie sesji co web (`processDiploCrisisQueue`, pin 07d2fbd72, main.ts:11650-11727): relacja obu stron = War, skutki dla traktatow, sojuszy i metadanych pary jak w webie. Runda 3 usuwa dwa ustalenia Final Control r2 (K4, K5); GOAL bez zmian.

ZMIANY/COMMIT:
- `rust-port/engine/tests/p6_wojna_hamulec.rs` (przepisany, allowlista: tests/p6_wojna_hamulec.rs):
  - K4 na sciezce produkcyjnej: `PlayableGame::new(params)` + `found_first_city(None)` (wzor `tests/p6_sesja_ai_b.rs`), ziarno 42, 40 tur, `advanced.city_state_difficulty_override = "off"`. Test `k4_deklaracje_hamulca_maja_relacje_war_produkcja_40_tur`: co najmniej jedna deklaracja; zbior par z `brake_phase.at_war` = zbior par o statusie War w `diplomacy.relations`; dwa przebiegi daja identyczny stan.
  - K5 integracyjnie: `k5_zapis_i_odczyt_sesji_w_trakcie_wojny_z_hamulca`. Pelny `save_json()` w turze z wojna z hamulca (po 40. przejsciu tury), `load_json()`, potem 5 tur na obu sesjach. Po kazdej turze: ta sama tura, `war` i pelny `PlayableState` rowne.
  - Usuniete: pomiar na `new_with_founded_start_city` i zdanie „start Rust nie zaklada miast AI” (nieprawdziwe, zob. nizej).
- `rust-port/engine/src/domain/playable.rs` (allowlista: domain/, zmiana tylko w testach): usuniety test proxy `zapis_i_odczyt_wojny_z_hamulca_daje_ten_sam_przebieg` (serde `WarTurnState` zamiast zapisu sesji). Zastapiony przez K5 w tests/. Logika silnika bez zmian (diff: 21 usuniec, 0 dodan).
- `dyspozycje/autobot/runs/R-CLAUDE-D6-WOJNA-HAMULEC-20261223/18-operator-r3.md` (ten raport).
- Commit: pelny SHA w polu `commit` odpowiedzi strukturalnej (gałąź `claude-wip/d6-wojna-hamulec`, worktree `/tmp/claude-0/s/681008379446/scratchpad/d6-wojna`).

POMIAR K4 (wlasny, ziarno 42, 40 tur, sciezka produkcyjna; sesja ma 35 graczy w stanie i 34 miasta poza graczem, plan klastra):

| Stan kodu | Deklaracje hamulca (`brake_phase.at_war`) | Relacje War | Pary deklaracji |
|---|---|---|---|
| baza 20d43dc10c92113721cf0ddbc8bdb1a827bd5f28 (przed tematem) | 4 | 0 | (1,9), (2,9), (9,16), (9,23) |
| ten commit (kod silnika jak po R2) | 4 | 4 | (1,9), (2,9), (9,16), (9,23) |

Deklaracje pojawiaja sie w 40. przejsciu tury (po 39 przejsciach `at_war` puste). Liczby z sondy na obu stanach oraz z testu K4 uruchomionego na bazie (czerwony: `left {(1,9),(2,9),(9,16),(9,23)} right {}`).

Sprostowanie zdan z R2: w `14-operator-r2.md` (BLOKADY pkt 1) i w opisie commita 41e94c9a stoi, ze „start Rust nie zaklada miast AI” i ze 0 deklaracji na pelnej grze. To jest nieprawdziwe. Pomiar 0/0 pochodzil ze scenariusza `new_with_founded_start_city`, ktory wg komentarza w `playable.rs` (ok. 1601-1603) pomija rywali i miasta-panstwa. Produkcyjna sciezka `new` + `found_first_city(None)` zaklada miasta AI z planu klastra (34 miasta poza graczem). Plik R2 pozostaje jako historia; korekta jest tutaj.

K1: test czerwony na bazie spelniony przez test K4 w `tests/p6_wojna_hamulec.rs` (ta sama sciezka, `advance_turn`). Testy skutkow w `src/domain/playable.rs` (modul `brake_war_advance_tests`) bez zmian w tej rundzie.

BLOKADY / OTWARTE (jawna lista, bez zmian poza K4/K5):
1. K1/K2 lokalizacja: testy skutkow (K1-K3, K6) siedza w `src/domain/playable.rs`, nie w `tests/p6_wojna_hamulec.rs`. Scenariusz wstrzykuje miasto AI i relacje w kryzysie (prywatny stan). Odstepstwo z R2 pkt 2, nie przebudowywane (dispatch R3: „reszty nie przebudowuj”).
2. K2 luki z R2 pkt 3, bez zmian: wezwanie sojusznika-czlowieka (skrzynka `pendingPlayer`, main.ts:23840-23860) bez magazynu w Rust; `clearTruceEndOffer` czysci tylko `truce_end_offer`; tempo wiarygodnosci dla par z graczem; moc obiektywna liczona raz na poczatku fazy (web: `refreshObjectivePowerCache` w kolejce); progi honoru z domyslnych wartosci modulu.
3. Pkt 5 z R2 (negocjacje, karta zdarzen: `recordWarDeclarationEvent` main.ts:10753, `pruneTributeNegotiationsBetween` main.ts:24481, `pruneInvalidNegotiations` main.ts:20315): brak odpowiednika w `DiplomacyState` i w `PlayableState`. Opisane, nie zaimplementowane.
4. K5 — zakres: dispatch jest poprawny. `cfg(not(test))` z `playable.rs:2616` i `2704` dotyczy testow wewnatrz biblioteki; test integracyjny linkuje biblioteke bez `cfg(test)`, a `save_json`/`load_json` wolaja juz inne testy (`tests/p4_save_load_bridge.rs`, `tests/p6_zapis_replay_migrate.rs`). K5 nie dowodzi samego skutku relacji: na bazie petla 5 tur tez przechodzi (stan zgodny), czerwony jest tylko koncowy assert relacji War. Zapis w trakcie bitwy oblezniczej jest odrzucany (DL-SLB-1), nie badany.
5. Wynik K4 zalezy od ziarna 42 i planu klastra w tej wersji silnika; zmiana planu (np. poza tym tematem) moze zmienic liczbe par. Test sprawdza zgodnosc zbiorow, nie stala liczbe 4.

TESTY:
- Pelny `cargo test --no-fail-fast` (engine), worktree po zmianie: passed=4846, failed=0, ignored=2. Runda 2: 4846/0. Usuniety test proxy, dodane K4 i K5 (wczesniej jeden test pomiaru w tym pliku): bilans 0. `edge_tax_for_work_amount_bitexact`: ok.
- `cargo test --test p6_wojna_hamulec`: 2 passed (`k4_...`, `k5_...`).
- Ten sam plik testu uruchomiony na bazie 20d43dc1: 0 passed, 2 failed. K4: zbior deklaracji != zbior relacji War (`right {}`). K5: ostatni assert relacji War (petla 5 tur na bazie przeszla).
- `cargo clippy --all-targets -- -D warnings`: exit 0, bez ostrzezen.
- `rustfmt --check --edition 2021` na `tests/p6_wojna_hamulec.rs` i `src/domain/playable.rs`: 0 roznic.
- `git diff --check`: czysto.
- Pelny przebieg bazy nie byl powtarzany w tej rundzie (jak w R2); porownanie bazy ograniczone do nowego pliku testu.
- Katalog `.target/` (CARGO_TARGET_DIR) usuniety po bramkach. Kopia bazy w scratchpad usunieta.

RUNDY: 3/5 (bez LIMIT-5-EXCEEDED). Ustalenia Final Control r2: pkt 1 (K4) i pkt 2 (K5) wykonane; pozostalych nie przebudowywano.

NASTEPNY KROK: Evaluator r3 na commit w `claude-wip/d6-wojna-hamulec` (sprawdzic: K4 na sciezce produkcyjnej, czerwony na bazie, K5 integracyjny; sprostowanie zdan o miastach AI), potem Final Control. Bez integracji i deployu w tym kroku.

DEPLOY/PUSH: NIE WYKONANO

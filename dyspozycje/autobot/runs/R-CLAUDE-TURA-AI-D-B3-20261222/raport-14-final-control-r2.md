# R-CLAUDE-TURA-AI-D-B3-20261222 — Final Control, runda 2

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-TURA-AI-D-B3-20261222
GOAL: (a) foundedBy i klasyfikacja odbitych miast jak web; (b) hasContactWith i at_war z właścicieli miast; (c) oblężenie i szturm AI; (d) dopuszczone do B4. 1:1 wg pinu 07d2fbd72.

ZMIANY/COMMIT: oceniany ee40a9496d3f4a753f70476783d03d692acafe0b, merge-base z d4a2c773c i z bieżącym main tematu (28597dcc0) = d4a2c773c. 18 plików, +2328/-36, wszystkie w rust-port/engine/src i rust-port/engine/tests (allowlista). Final Control nie zmieniał kodu w gałęzi i nie commitował.

## Ustalenie (jedno, blokujące) — blokada oblężenia przechodzi na obcą, nową jednostkę

Śmierć jednostki zablokowanej na oblężeniu nie usuwa jej wpisu z `oblega_city_by_unit`:
- `rust-port/engine/src/domain/ai_turn_attack.rs:437-441` (pętla `dead`: usuwa tylko `units` i `economy.units`);
- tak samo `siege_battle_apply.rs` `remove_unit` (ok. :1561) i `eliminacja.rs:68-74`.

Port nadaje id jako `max+1` (`first_city.rs` `next_unit_id`, `ai_turn_purchase.rs:559`, `ai_auto_siege.rs:508`), więc gdy padnie jednostka o najwyższym id, następna nowa jednostka dostaje to samo id i dziedziczy blokadę. Sprzątanie w `playable.rs` (reset tury) usuwa tylko wpisy miast nieobleganych, więc tu nie pomaga. Przed tym tematem nic w sesji nie tworzyło takich wpisów (tylko import), więc wada jest wniesiona przez tę zmianę. Web ma unikalne id i pole na samej jednostce, więc tego nie ma.

Pomiar (tymczasowy test, usunięty po pomiarze): `siege_state(1)` + 3 Włóczników AI 2 (id 100..102), `scan_auto_sieges_after_ai_turn`, `exec_ai_attack` AI 3 zabija 102 i 100 (101 dalej oblega), nowa jednostka człowieka o id 102 na (20,19), `advance_turn`. Wynik: ruch = 0.0, `locks={100,101,102 -> miasto 20}`, miasto nadal oblegane. Jednostka człowieka kilkanaście pól od oblężenia stoi, dopóki to oblężenie trwa (w sondzie odblokowała się dopiero po przejęciu oblężenia przez AI 3). Ten sam mechanizm: rekrut oblegającego z odziedziczonym id liczy się do `engine_army` i może stać się kotwicą zakupu machiny z dala od miasta (z lektury, nie mierzone).

Zakres występowania: wymaga, by padła zablokowana jednostka o najwyższym id w grze (machina nie ginie w bitwie polowej z lektury `field_battle_power`, więc chodzi o zwykłe jednostki). Rzadkie, ale osiągalne zwykłą ścieżką ataku AI.

Oczekiwana poprawka: usuwać wpis `oblega_city_by_unit` wszędzie, gdzie jednostka ginie (co najmniej `ai_turn_attack.rs` pętla `dead`, `remove_unit`, `eliminacja.rs`), albo czyścić wpis dla świeżo nadanego id we wszystkich trzech miejscach tworzenia jednostek (i pozostałych, jeśli są). Test: zabicie zablokowanej jednostki o najwyższym id przez `exec_ai_attack`, nowa jednostka, `advance_turn`, pełny ruch.

## Tezy raportów sprawdzone i potwierdzone

- Testy (własny świeży worktree): `cargo test --no-fail-fast` 601 celów, 4813 passed, 1 failed, 2 ignored; jedyny FAIL `bridge_contract::tauri_shell_wires_the_same_command_and_event_contract` (stan zastany). Zgodne z Obroną i Evaluatorem.
- `cargo clippy --all-targets -- -D warnings` exit 0; `cargo fmt --check` exit 0; `git diff --check` czysto.
- `tests/p6_tura_ai_db3.rs` 28/28.
- Wektory db3 przegenerowane z `git archive 07d2fbd72`: bajt w bajt identyczne.
- Lektura z pinem: `maybeAiAssaultAfterMachines`, `scanAutoSiegesAfterAiTurn`, `startMapSiege`/`commitBesiege`, `executeSilentSiegeStorm`, tick N3, `atWarWithCivFor`, `hasContactWith`/`tradeContactBetween`, `stampCityFounderOnCapture` — port zgodny poza jawnie opisanymi odstępstwami.
- Próbne scalenie z 28597dcc0 (bez commitu, przerwane): bez konfliktów, `cargo check --all-targets` przechodzi.
- Ustalenia r1 (ponowna decyzja AI, testy założyciela, przestrzeń id kontaktów, blokady po końcu oblężenia) naprawione.

## Uwagi nieblokujące (bez zmian wobec Evaluatora)

- N1: przyrost licznika limitu machin bez testu (mutacja Evaluatora przechodzi).
- Odstępstwa do B4 jawne: bitwa szturmu na obronione miasto, AI-AI bez bitwy, decideAIDiplomacy / forcedWar / decideDefensiveCopyTurn, producent kontaktu, foundedByOwner w limicie miast.
- Przy integracji zapisać raporty etapów B3 w runs/<ID>/.

## NIE_ZMIERZONO

Liczby bazy "przed", różnicowy test skanu i ticka oblężenia względem main.ts, mutacje (nie powtarzane, sprawdzony log Evaluatora), CI, aplikacja natywna.

BLOKADY: brak zewnętrznych.
RUNDY: 2/5
NASTĘPNY KROK: Obrona (runda 3) — poprawka blokady przy śmierci jednostki + test, potem Evaluator i Final Control.
DEPLOY/PUSH: NIE WYKONANO

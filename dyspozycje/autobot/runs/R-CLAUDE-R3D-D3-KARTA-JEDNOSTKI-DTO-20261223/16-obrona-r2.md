# OBRONA — R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223 — runda 2/5 (odpowiedzi na zarzuty Evaluatora)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223 (D3 SILNIK-DTO, poz. 25)
GOAL: Front dostaje z silnika, dla wskazanej jednostki, treść karty jednostki (atak, obrona, HP, pancerz, obrażenia, przebicie, szarża, pocisk, zasięg, odznaki) o wartościach bazowych i efektywnych identycznych z webem.
ZMIANY/COMMIT: gałąź `claude-wip/d3-karta`, worktree `/tmp/claude-0/s/895838939024/scratchpad/wt-karta`, baza `69d1b9516`. SHA commita obrony jest w polu `commit` wyniku (raport jest w tym samym commicie, więc nie podaje własnego SHA).
Allowlista obrony:
- `rust-port/engine/src/bridge.rs`: tylko doc wariantu `GetUnitCard` (linie 119-125) i doc `unit_card_for_unit` (linie 1126-1138, odstępstwo od weba wpisane wprost). Kod bez zmian.
- `rust-port/engine/src/domain/unit_card.rs`: import `apply_multiplier` (linia 19) i ciało `scaled` (linie 78-83). Zachowanie bez zmian.
- `src-tauri/frontend-v2/src/controller/bridgeTypes.ts`: doc `GetUnitCard` (linie 92-97), bez zmiany kodu.
- `dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223/14-operator-r2.md`: §2 (zamknięta), §3 (linie źródłowe, dopisek o Falandze), §7 (punkt o obserwacji web).
- `dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223/16-obrona-r2.md` (ten raport, nowy).
DEPLOY/PUSH: NIE WYKONANO

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ — Doc wariantu `GetUnitCard` mówił „a unit of another owner is rejected”, co przeczy kodowi i testom. Poprawiono `rust-port/engine/src/bridge.rs:119-125`: jednostka aktywnego fotela dostaje kartę; obca tylko wtedy, gdy reguła mgły silnika pokazuje ją temu fotelowi (przy wyłączonej mgle każda); ukryta, nieznana i bez wpisu na mapie dostają to samo odrzucenie (`engine_rejected`). Ten sam błąd był w `src-tauri/frontend-v2/src/controller/bridgeTypes.ts:92-97` (było: „jednostka obca = błąd engine_rejected”), poprawiono. Dowód: nowe zdania w bridge.rs:121-124 i w bridgeTypes.ts:93-96; testy `visible_foreign_unit_gets_its_card`, `fog_off_answers_a_foreign_unit_like_the_web_unit_list`, `hidden_foreign_and_unknown_units_get_the_same_rejection` (bridge.rs:2514, 2540, 2554) przechodzą: bridge_contract 43 passed, 0 failed. Front: `tsc --noEmit` EXIT 0, `unitCard.test.mjs` 8 pass.

2. PRZYJMUJĘ — Doc `unit_card_for_unit` (`bridge.rs:1126-1138`) przestał twierdzić parytet dla bramki widoczności; odstępstwo jest opisane wprost jako świadome (decyzja D2 dispatchu), nie parytet. Dowód z kodu weba (pin `07d2fbd72`, `git show`): klik trafia w `hit = pickMapTarget(...)` (`main.ts:32384`; `pickMapTarget` `main.ts:2184-2190` zwraca `pickHexAt`, czyste `pixelToHex`, bez bramki mgły); `cu = unitAtRepresentative(hit.q, hit.r, units, ...)` (`main.ts:32671`) na pełnej liście, a `unitAtRepresentative` (`armyMerge.ts:649`) filtruje tylko po `q`, `r` i `inGarnizon`; przy niezaznaczonej jednostce `offerForeignUnitInteraction(cu)` (`main.ts:32713`, definicja `main.ts:13308`) -> `onInfo: inspectForeignUnit(u)` (`main.ts:13322`, definicja `main.ts:7073`) -> `buildUnitContextPanelMessage` (`main.ts:6993`) bez `currentVisible()`. Jedyna bramka widoczności w tym łańcuchu to gałąź ataku (`main.ts:32692`, `Cel niewidoczny (mgła).`). Dzięki temu zamknięta jest otwarta obserwacja z sekcji 2 raportu Operatora (`14-operator-r2.md` §2 przepisana). Zastrzeżenie: wniosek z czytania kodu, weba nie uruchamiano w przeglądarce. Przejście na parytet wymagałoby decyzji właściciela; nie jest to poprawka w tym temacie.

3. PRZYJMUJĘ — Falanga: karta czyta `meleeAttack`, `meleeDefence`, `piercing` z `rust-port/engine/data/units.json` (`rust-port/engine/src/data/units_combat.rs:149-156`). Porównanie pinu `gra/data/units.json` (`git show 07d2fbd72`) z plikiem silnika (75 rekordów): jedyna rozbieżność to Falanga, `meleeAttack` 7 vs 5, `meleeDefence` 12 vs 10, `piercing` 4 vs 2. Kolumny legacy `Atak`, `Obrona`, `Przebicie` mają te same różnice (7/6, 12/10, 4/2); karta ich nie czyta. Dopisek w raporcie: `14-operator-r2.md` §3 (akapit „Dopisek do GOAL dla Falangi”) i §7 (D4). Dane nie są zmieniane. Rozbieżność jest sprzed tematu: `git log e8aefbbc0..69d1b9516 -- rust-port/engine/data/units.json` jest pusty, ostatnia zmiana pliku w bazie to `a53d46932`. Wektory pomijają Falangę (`rust-port/engine/tests/unit_card_web_vectors.rs:286`, `rust-port/engine/tests/unit_card_gen_web_vectors.mjs:103`). Ten sam plik czyta `GetFieldPower` (`field_power_for_units`, `rust-port/engine/src/bridge.rs:1018-1023`, `parse_units`), więc rozbieżność dotyczy też Mocy pola.

4. PRZYJMUJĘ — Uzupełniono `14-operator-r2.md` §3 o linie źródłowe: `inGarnizon` (`main.ts:6923`), `sentry` (`main.ts:6924`), `autoExplore` (`main.ts:6925`), `ufortyfikowanyWPolu` (`main.ts:6926`), `oblegaCityName` (`main.ts:6927`), głód/złoto i atrycja w `unitSufferingFields` (`main.ts:6884-6908`), `poziomTrudnosciLabel` (`main.ts:6892`), `combat.rangedDamageMult` (`game/unit-card-stats.ts:128`, funkcja `game/unit-power.ts:26`), `vitals.rng` (`main.ts:6940`), `label` (`main.ts:6937`). Dla pól statusu wpisano stan silnika: `in_garnizon` (`engine/src/domain/pathfinding.rs:833`), `oblega_city_id` (`engine/src/domain/recruitment.rs:412`), `sentry` (`recruitment.rs:413`), `ufortyfikowany_w_polu` (`recruitment.rs:415`); te same nazwy w `engine/src/domain/siege_sortie.rs:66-68`. Pola nie są w `UnitCardDto` i są kandydatami D6. Głód/złoto, atrycja i poziom trudności: „NIE SPRAWDZONO” w silniku, kandydaci D6 z linią. Zastrzeżenie: sprawdzono nazwy i typy pól, nie to, czy są trwałym stanem jednostki (to należy do D6).

5. PRZYJMUJĘ — `rust-port/engine/src/domain/unit_card.rs:81-83`: `fn scaled` to teraz `round_card_stat(apply_multiplier(base, frac))`, z importem `use crate::domain::civ_bonuses::apply_multiplier;` (linia 19). `apply_multiplier` (`rust-port/engine/src/domain/civ_bonuses.rs:375-377`) liczy `base * (1.0 + add_frac)`, czyli tę samą formułę co poprzednio; zachowanie bez zmian. Dowód: testy wektorów weba `unit_card_web_vectors` 3 passed, EXIT 0; `bridge_contract` 43 passed; `cargo clippy --all-targets -- -D warnings` EXIT 0 bez ostrzeżeń; `rustfmt --check` na `unit_card.rs` i `bridge.rs` EXIT 0. Wzór mnożnika nie jest już powielony w karcie.

## POZA ZARZUTAMI (bez zmian w kodzie)

- `bridgeTypes.typetest.ts` nie jest na allowliście rundy 2. Przyjmuję zarzut Evaluatora, że to plik testu typów `bridgeTypes.ts`. Nie zmieniano go.
- Luka `pancerzBonusProc` potwierdzona: `apply_city_visit_bonus_gain` (`rust-port/engine/src/domain/combat.rs:845`) nie ma wywołań w `rust-port/engine/src` poza definicją; `PlayableReplaceUnit` (`rust-port/engine/src/domain/playable.rs:578-600`) nie ma pola pancerza. Wpis `gaps` zostaje.

## TESTY (po poprawce; PRZED = stan Operatora r2, `69d1b9516`)

| Bramka | PRZED | PO |
|---|---|---|
| engine `cargo test --test bridge_contract` (w tym `unit_card_bridge_tests`) | 43 ok | 43 passed, 0 failed, EXIT 0 |
| engine `--test p6_5a_display` | 13 ok | 13 passed, EXIT 0 |
| engine `--test p6_heal_maxhp_wire` | 9 ok | 9 passed, EXIT 0 |
| engine `--test unit_card_web_vectors` | 3 ok | 3 passed, EXIT 0 |
| engine `cargo clippy --all-targets -- -D warnings` | EXIT 0 | EXIT 0, 0 ostrzeżeń |
| rustfmt `--check` (`unit_card.rs`, `bridge.rs`) | EXIT 0 | EXIT 0 |
| `git diff --check` | EXIT 0 | EXIT 0 |
| front `npx tsc --noEmit` | EXIT 0 | EXIT 0 |
| front `node --test src/controller/unitCard.test.mjs` | 8 ok | 8 pass, 0 fail |
| front `npm run check` | EXIT 0 | EXIT 0 |

Nie uruchamiano ponownie: view-model, client i src-tauri. Zmiana w engine to komentarze plus prywatna funkcja `scaled` na publicznej `apply_multiplier`, bez zmiany API. Katalog `.target` w worktree usunięto po bramkach.

Mutacje z rundy 2 (M6, M7 w raporcie Operatora) nie były powtarzane: zarzuty nie dotyczą zachowania kodu, a wektory weba przechodzą po zmianie `scaled`.

## BLOKADY

Brak blokad kodu. Decyzje otwarte, nie blokują tematu:
- Odstępstwo D2 (karta obcej jednostki we mgle): zostaje zgodnie z dispatchem. Zmiana na parytet z webem wymaga decyzji właściciela.
- Falanga: dane `units.json` w engine różne od pinu. Osobny temat synchronizacji danych (poza allowlistą).
- Luka `pancerzBonusProc`: kandydat D6 (poza allowlistą, wymaga zmiany stanu w `playable.rs`).

## UWAGI PROCESOWE

- Trailery commita: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i `Claude-Session: https://claude.ai/code/session_01Eq7NKEN6zBQ2EBXZQCQ7Pf`, wg atrybucji sesji. Dispatch podawał `Co-Authored-By: Claude <noreply@anthropic.com>`; wybrano wariant sesji, jak w rundzie 1.
- Wip zmienił się od raportu Operatora: `origin/rust-port-wip/civ3-claude-20261220` to teraz `4748059c5` (w rundzie 2 Operatora `5121f10f9`). Baza `e8aefbbc0` jest jego przodkiem. Wynik `git merge-tree` dla commita obrony podaje pole `summary` wyniku.

## NASTĘPNY KROK

Evaluator (ten sam ID, `R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223`, gałąź `claude-wip/d3-karta`), potem Final Control, potem integracja przez orkiestratora. Obrona i Operator nie integrują, nie pushują i nie tworzą PR.

RUNDY: 2/5 (obrona w tej samej rundzie)
DEPLOY/PUSH: NIE WYKONANO

# 20-obrona-r3 — R-CLAUDE-D6-WOJNA-HAMULEC-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WOJNA-HAMULEC-20261223
GOAL: wojna wypowiedziana z hamulca dyplomatycznego w `advance_turn` ma te same skutki w stanie sesji co web (`processDiploCrisisQueue`, pin 07d2fbd72, main.ts:11650-11727): relacja obu stron = War, skutki dla traktatow, sojuszy i metadanych pary jak w webie. Obrona rundy 3 wobec zarzutow Evaluatora r3 (`19-evaluator-r3.md`, FAIL), bez zmiany GOAL.

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ (z dwoma odrzuceniami w podpunktach) - gracz-sojusznik i odmowy AI.
   - Naprawione: honor liczony przed galezia gracza (`brake_war_effects.rs:495-507`: bramka R1/R2 `inter_civ_war_blocked_for_ai`, potem `ally_honors_obligation`, dopiero potem `if ally == facts.me_id { report.pending_player = true; }`). Finalizacja odmow nie jest juz pomijana: `brake_war_effects.rs:517` `report.refused = finalize_refusals(...)` bez guarda `if !pending_player`. Pole `AllianceReport::refused` dodane (`brake_war_effects.rs:~104`), `finalize_refusals` zwraca odmowcow (`:411`, `:456` `Ok(refused)`).
   - Naglowek i raport poprawione: `brake_war_effects.rs:28-40` (usuniete "odroczone finalizowanie odmow jest pominiete"; opisane, ze finalizacja jest synchroniczna jak web).
   - Test przez `advance_turn`: `playable.rs` `gracz_sojusznik_nie_gubi_odmowy_ai_sojusznika_przez_advance_turn` (~4089): gracz i ALLY sa pelnymi sojusznikami AI, AI-VICTIM w kryzysie, zaufanie ALLY do AI = 0. Asercje: wojna AI-VICTIM, ALLY nie w wojnie, gracz nie w wojnie, N4 ALLY = -15, brak N4 dla gracza, traktat AI-ALLY zerwany. Zielony.
   - Mutacja kontrolna: przywrocenie wczesnego `return` przy `pending_player` (stary zachowanie) -> test CZERWONY w asercji N4 (`playable.rs` ~4109). Plik przywrocony, `cmp` identyczny.
   - Testy jednostkowe `brake_war_effects.rs` `tests`: `honorujacy_gracz_daje_wezwanie_a_odmowa_ai_jest_zapisana` (pending=true, refused=[ALLY], jedna N4 -15, gracz bez N4) i `gracz_dostaje_wezwanie_niezaleznie_od_zaufania_jak_web` (zielone).
   - ODRZUCAM zdanie "Rust ustawia oczekiwanie, ktorego web by nie utworzyl": web `shouldHonorAllianceWarObligation` zwraca `true` dla `allyId === 0` przed wszystkimi progami (`gra/src/game/alliance-war-obligation.ts:40`: `if (inp.allyId === 0) return true;`). Gracz z obowiazkiem zawsze dostaje wezwanie w webie, takze w Rust (`web_owner_id` gracza = 0, `should_honor_alliance_war_obligation` ma ten sam skrot `ally_id == 0.0`). Stan wynikowy nie zmienia sie; zmienia sie tylko kolejnosc kodu.
   - ODRZUCAM zdanie "odroczone do kolejki gracza, jak web" (w obu wersjach): web `processPlayerQueue` (main.ts:23949, `processPlayerQueue(0)`) jest wywolywany synchronicznie i na koncu sam wola `finalizeAllianceObligationRefusals` - nic nie jest odraczane do odpowiedzi gracza. Rust robi to samo (od razu).
   - Zastrzezenie do parytetu (nie zarzut, do wiadomosci Final Control): web `treatiesBrokenByRefusal(obligations, joinedWarOwnerIds)` (`gra/src/game/diplomacy-treaties.ts:358-372`) nie wyklucza gracza, wiec traktat gracza z obowiazkiem zostaje zerwany w finalizacji, zanim gracz odpowie w skrzynce (`main.ts:23844`). Rust mirror: po zmianie `finalize_refusals` robi to samo. Web po zerwaniu wola tez `showHintMessage` i `syncRelationFromDeals(ME(), ally)`; Rust tego skutku nie ma (wpisane w BLOKADY w naglowku `brake_war_effects.rs`). Nie testowane w advance_turn (zalezy od rozstrzygniecia, czy to zamierzone w webie).

2. PRZYJMUJĘ - zrodlo zbioru deklaracji nie jest juz relacja.
   - `tests/p6_wojna_hamulec.rs`: `declared_pairs` (czytajace `brake_phase.at_war`) usuniete. Zbior zapisow = pary, ktorych `wojnaOdTury` w `diplomacyPairMeta` (klucz `KEY_PAIR_META`, zapisywany przez `set_war_start_meta`, `brake_war_effects.rs:142-151`) zmienil sie w danym `advance_turn`. Kontrola w tej samej turze: kazdy zapis musi miec relacje War (`bez_relacji_war`). Na koncu: zbior zapisow = zbior relacji War.
   - Uwaga: `charge_ally_declaration` (`brake_war_effects.rs:360`) tez zapisuje `wojnaOdTury`, ale sojusznik dolaczony ma relacje War, wiec zbior obejmuje takze jego wejscie. Nierownosc nie jest tautologia, bo zrodlem jest zapis meta, nie relacja.
   - Mutacja kontrolna (pominiecie DeclareWar dla jednej pary (1,9) w `apply_brake_war_declaration`): K4 CZERWONY, pomiar `zapisy_wojny=4 relacje_war=3`, panic w K4 (`tests/p6_wojna_hamulec.rs:139` przed rustfmt). Plik przywrocony z kopii, `cmp` identyczny.
   - Pomiar po poprawce (ziarno 42, 40 tur, `PlayableGame::new` + `found_first_city(None)`, dwa przebiegi): zapisy_wojny = 4 = relacje_war, pary {(1,9),(2,9),(9,16),(9,23)}, dwa przebiegi identyczne. Tabela 4/4 z `18-operator-r3.md` opierala sie na `at_war` (zsynchronizowanym z relacji) i jest zastapiona tym pomiarem.
   - K5: `k5_zapis_i_odczyt_sesji_w_trakcie_wojny_z_hamulca` zielony; zmieniono tylko warunki wstepne (zamiast `at_war` relacja War i `wojnaOdTury`) i usunieto koncowa asercje opierajaca sie na `at_war`.
   - Nie zweryfikowane na bazie 20d43dc1 w tej rundzie: spodziewany czerwony (na bazie hamulec nie zapisuje `wojnaOdTury`, `ai_diplomacy_turn.rs:254` tylko `at_war`), ale nie uruchomiony.

3. PRZYJMUJĘ z korekta tresci asercji. `playable.rs` `hamulec_war_sets_pair_meta_and_breaks_treaty_without_aggressor_flag` (~3793). Zmierzone: rejestr wiarygodnosci NIE jest pusty przed wojna. Debug (usuniety po pomiarze) pokazal dla obu stron zdarzenie `WieloletniPokoj` (sign Reward, turaWystapienia 30.0, wartosc 3.0) - nagroda z lat pokoju w pierwszych 39 turach, bez zwiazku z NAP. Asercja `events_of(HUMAN).is_empty()` bylaby falszywa. Zastapiona: dla obu wlascicieli nowe rekordy dopisane po `przed` (snapshot przed wojna) nie zawieraja `EventSign::Penalty` (`playable.rs` ~3817-3828). Test zielony. Zrodlo prawdy: web `breakTreatiesOnWar(..., {bezKary: true})` (`processDiploCrisisQueue`, main.ts:11698-11713).

4. PRZYJMUJĘ w czesci opisowej; ODRZUCAM potrzebe drugiego testu, bo test z wojna z innego zrodla juz istnieje.
   - Zmiana zachowania (opisana tu, dotad nieopisana): licznik R1/R2 (`turn_war_pipeline.rs:343-356`, `war_count` z `ctx.at_war`) liczy relacje War z kazdego zrodla (po synchronizacji `at_war` z relacji, `brake_war_effects.rs:565`). Zgodne z web: `countActiveWarsForOwner` (main.ts:23708-23715) liczy `getDiploRelation(...).status === 'wojna'` po wszystkich wlascicielach, nie tylko po hamulcu.
   - Test licznika z wojna z innego zrodla: `playable.rs` `bramka_r2_blokuje_wojne_z_hamulca_przy_wielu_wojnach_napastnika` (~4164): AI ma wojny z 910 i 911 ustawione relacja War (nie hamulcem), hamulec nie wypowiada wojny z graczem. Zielony w tej rundzie. Drugiego testu nie dodaje.

## ZMIANY/COMMIT

Commit w `claude-wip/d6-wojna-hamulec` (worktree `/tmp/claude-0/s/681008379446/scratchpad/d6-wojna`), baza `a1957fe68e70328a20fb0b60ea1c027083793c3b`. Allowlista zachowana. Zmienione pliki (git add konkretnych plikow):
- `rust-port/engine/src/domain/brake_war_effects.rs`: kolejnosc honoru, bezwarunkowa finalizacja, `AllianceReport::refused`, `finalize_refusals` zwraca odmowcow, naglowek; testy jednostkowe `tests` (2).
- `rust-port/engine/src/domain/playable.rs`: korekta asercji bezKary (NAP), nowy test `gracz_sojusznik_nie_gubi_odmowy_ai_sojusznika_przez_advance_turn` + pomocnicze `advance_pair_until_war`, `VICTIM`, `player_ally_game`.
- `rust-port/engine/tests/p6_wojna_hamulec.rs`: K4 na niezaleznym zbiorze zapisow `wojnaOdTury` z kontrola per tura; K5 bez asercji opartej na `at_war`.
- `dyspozycje/autobot/runs/R-CLAUDE-D6-WOJNA-HAMULEC-20261223/20-obrona-r3.md` (ten raport).
Nie zmieniano: `gra/`, `WERSJE.md`, `parity-v2`, `work_tax.rs`, plik `19-evaluator-r3.md` (nieśledzony w worktree, nie dodawany do commita).

## TESTY

- `cargo test --lib brake_war`: 16 passed, 0 failed (przed poprawka komentarza i po niej).
- `cargo test --test p6_wojna_hamulec`: 2 passed (k4, k5), K4 pomiar jak wyzej.
- Pelny `cargo test --no-fail-fast` (engine, `CARGO_TARGET_DIR` w worktree, po rustfmt): passed=4849, failed=0, ignored=2, 603 binarki. Bazowe 4846 z Operatora/Evaluatora + 3 nowe testy (2 jednostkowe, 1 advance_turn); `edge_tax_for_work_amount_bitexact` ok. Pierwszy przebieg przerwany (brak linii EXIT, procesy zniknely); powtorzony w calosci.
- `cargo clippy --all-targets -- -D warnings`: exit 0, bez ostrzezen.
- `rustfmt --check --edition 2021` na 3 zmienionych plikach: 0 roznic (po `rustfmt` na playable.rs i p6 test).
- `git diff --check`: czysto.
- Mutacje kontrolne: K4 (pominiecie DeclareWar dla (1,9)) czerwony; regresja odmowy gracza-sojusznika (wczesny return) czerwony w N4. Oba pliki przywrocone i zweryfikowane `cmp`.
- Nie wykonane w tej rundzie: pelny przebieg bazy 20d43dc1 (porownanie) i K1 czerwony na bazie dla nowych testow.

## BLOKADY

1. Skrzynka wezwan gracza (`enqueueAllianceWarCall`, main.ts:23936-23948): brak magazynu w Rust; honorujacy gracz zostaje tylko flaga `pending_player` w `AllianceReport`, bez wezwania w stanie (zgodnie z naglowkiem `brake_war_effects.rs`).
2. Parytet web do rozstrzygniecia (nie zarzut): web zrywa traktat gracza z obowiazkiem w finalizacji (`treatiesBrokenByRefusal` bez wykluczenia gracza), Rust tak samo; brak `showHintMessage` i `syncRelationFromDeals(ME(), ally)` po stronie Rust.
3. Pozostale luki z rund 2-3 bez zmian: `clearTruceEndOffer` tylko w meta, tempo wiarygodnosci dla par z graczem, `recordWarDeclarationEvent` (wpis karty zdarzen), `pruneTributeNegotiationsBetween` i `pruneInvalidNegotiations` (brak magazynu negocjacji), moc obiektywna liczona raz na poczatku fazy.
4. Wynik K4 zalezy od ziarna 42 i planu klastra w tej wersji silnika.

RUNDY: 3/5 (obrona rundy 3; bez LIMIT-5-EXCEEDED). Kolejna bramka: Evaluator r4 na nowy commit.
NASTĘPNY KROK: Evaluator (runda 4) na commit obrony, potem Final Control. Bez integracji i deployu.
DEPLOY/PUSH: NIE WYKONANO

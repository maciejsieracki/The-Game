# 14-operator-r2 — R-CLAUDE-D6-WOJNA-HAMULEC-20261223

STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WOJNA-HAMULEC-20261223
GOAL: wojna wypowiedziana z hamulca dyplomatycznego w `advance_turn` ma te same skutki w stanie sesji co web (`processDiploCrisisQueue`, pin 07d2fbd72, main.ts:11650-11727): relacja obu stron = War, skutki dla traktatow, sojuszy i metadanych pary jak w webie.

ZMIANY/COMMIT: nowy commit w `claude-wip/d6-wojna-hamulec` (SHA w odpowiedzi strukturalnej). Pliki (allowlista: `rust-port/engine/src/domain/` + testy silnika z uzasadnieniem):
- `src/domain/brake_war_effects.rs`: skutki hamulca i sojuszy. `apply_alliance_obligations_on_war` (= web `applyAllianceObligationsOnWar`, main.ts:23867), `join_ally_to_war` (= `joinAllyToWar`, main.ts:23797; `charge_ally_declaration` = `chargeWarDeclarationCredibility` z `skipN2AllianceDefense`, main.ts:12176), `finalize_refusals` (= `finalizeAllianceObligationRefusals`, main.ts:23829), `AllianceFacts` (fakty wejsciowe), `AllianceReport`. `apply_brake_war_declaration` wola sojusze miedzy `breakTreatiesOnWar` a `DeclareWar` (kolejnosc jak web). Zarejestrowanie przyczyny `wymuszona_inna` dla dolaczajacego, P5 `pomoc_sojusznikowi_realna` (+20), N4 `odmowa_obowiazku_sojuszu` (-15) z `diplomacy.json`.
- `src/domain/ai_turn_profile.rs`: `peaceful_archetype_for_owner` (= `peacefulArchetypeForOwner`, main.ts:23751; profil macierzy `agresywnosc <= 3 && sklonnosc_do_podboju <= 2`).
- `src/domain/turn_war_pipeline.rs`: (a) usuniety hak `note_war_declarations` dla deklaracji HAMULCA (patrz K3 pkt 3); (b) lista wlascicieli obejmuje gracza (`me`), gdy ma fakty. Bez tego bramka R1/R2 pomijala kazda pare z graczem bez miasta (patrz K3).
- `src/domain/playable.rs`: `run_diplomacy_war_phase` buduje `AllianceFacts` (`alliance_facts`) tylko przy faktycznej deklaracji; testy w module `brake_war_advance_tests` (14 testow: 13 przez `advance_turn`, 1 bezposrednio na `WarTurnState`).
- `tests/p6_wojna_hamulec.rs`: pomiar K4 na pelnej nowej grze (patrz K4).
- `tests/p6_cred_wojna.rs`, `tests/p6_credibility.rs`: testy UTRWALALY ODSTEPSTWO (zerowanie licznika P4 po wojnie z hamulca). Zmienione na parytet z webem: `processDiploCrisisQueue` nie wola `chargeWarDeclarationCredibility` (wola ja tylko w joinAllyToWar main.ts:23806, declare-paths 13168, 13205, 40441, 41931).
- `dyspozycje/autobot/runs/R-CLAUDE-D6-WOJNA-HAMULEC-20261223/14-operator-r2.md` (ten raport).

TESTY:
- Bramki po zmianach (worktree, CARGO_TARGET_DIR w scratchpad):
  - `cargo test --no-fail-fast` (engine): 4846 passed, 0 failed (runda 1: 4836 passed, 0 failed; +10 nowych testow). Przed formatowaniem; po rustfmt przeliczone ponownie cele: `--lib brake_war` 14/14, `--test p6_wojna_hamulec` 1/1, `p6_cred_wojna` 7/7, `p6_credibility` 15/15.
  - `cargo clippy --all-targets -- -D warnings`: exit 0.
  - `rustfmt --check --edition 2021` na zmienionych plikach: 0 roznic (`playable.rs` w bazie 20d43dc1 tez czysty, wiec formatowanie dotyka tylko moich linii).
  - `git diff --check`: czysto.
  - Nie zmierzono ponownie bazy 20d43dc1 (cargo test na bazie nie byl uruchamiany w tej rundzie); porownanie z runda 1 jak wyzej.
- Testy skutkow (module `brake_war_advance_tests`, wszystkie przez `advance_turn`, scenariusz od tury 40):
  - `hamulec_war_sets_relation_war_and_at_war_through_advance_turn`, `hamulec_war_sets_pair_meta_and_breaks_treaty_without_aggressor_flag`, `at_war_pair_is_not_declared_again_and_peace_clears_at_war`, `hamulec_declaration_run_is_deterministic_across_two_sessions` (z rundy 1, przeniesione na tura 40).
  - `sojusznik_ai_dolacza_do_wojny_przez_advance_turn`: sojusznik AI wchodzi w wojne, P5 +20, brak N2, sojusz dolaczajacego z deklarujacym zostaje.
  - `sojusznik_ai_odmawia_i_traktat_zostaje_zerwany`: zaufanie 0 < 20, odmowa: N4 -15, traktat zerwany, meta przewinienia `odmowa_obowiazku_sojuszu`.
  - `sojusznik_z_inna_wojna_nie_dolacza_r2`: sojusznik z wojna (R2 / limit epoki kamiennej) nie dolacza, N4.
  - `gracz_silniejszy_nigdy_nie_wypowiada_automatycznie`, `blokada_pokoju_nie_pozwala_na_wojne_z_hamulca`, `bramka_r1_blokuje_wojne_przed_tura_40`, `bramka_r2_blokuje_wojne_z_hamulca_przy_wielu_wojnach_napastnika` (+ kontrola `bramka_r2_kontrola_bez_wojen_napastnika_wojna_wybucha`).
  - `zapis_i_odczyt_wojny_z_hamulca_daje_ten_sam_przebieg` (K5, patrz nizej), `wojna_z_hamulca_nie_zmienia_rejestru_wiarygodnosci` (item 3).
- Pomiar K4 (p6_wojna_hamulec, dwa przebiegi, zgodne): `brake_phase.at_war=0 relacje_war=0`.

BLOKADY / ROZBIEZNOSCI (jawna lista, bez pominiec po cichu):

1. K4 NIE ZREPRODUKOWANE (DECYZJA WLASCICIELA). Sciezka: `PlayableGame::new_with_founded_start_city` z `StartGameParams { seed: 42, advanced.city_state_difficulty_override = Some("off"), .. }`, 40 tur. Wynik: 0 par w `brake_phase.at_war`, 0 relacji War; to samo przed poprawka (kod rundy 1 / baza) i po poprawce. Przyczyna: start Rust nie zaklada miast AI (29 graczy, 0 miast AI; `brake_phase.counters` puste przez 40 tur). Liczba „4 wojny” z dispatchu/D6-STAN dotyczy planu startu webu (35 miast), ktorego Rust nie materializuje. Nie da sie wiec wykazac „liczby zgodne ze soba” na tej sciezce. Do decyzji: (a) K4 mierzyc na scenariuszu z miastami AI (jak testy w module) albo (b) otworzyc osobny temat: materializacja miast AI na starcie (TURA-AI / plan startu).
2. K1 LOKALIZACJA: testy skutkow sa w `src/domain/playable.rs` (modul `brake_war_advance_tests`), nie w `tests/p6_wojna_hamulec.rs`. Powod: scenariusz wymaga prywatnego stanu (miasto AI, relacje, meta pary); publiczne API nie daje mutacji stanu. Testy nadal przechodza przez `advance_turn`.
3. K2 LUKI (opisane w `brake_war_effects.rs`, naglowek):
   - gracz jako sojusznik obowiazany (`pendingPlayer`, main.ts:23840-23860): web czeka na decyzje w skrzynce; Rust nie ma magazynu skrzynki. Gdy taki sojusznik jest, finalizacja odmow jest odroczona (jak web), ale decyzja gracza nigdy nie przychodzi. Wezwanie sojusznika-czlowieka: opisane, nie wymyslone.
   - `clearTruceEndOffer` czysci tylko `truce_end_offer` w meta; wpis skrzynki nie jest usuwany.
   - tempo wiarygodnosci `applyDiploEventTracked` dla par z graczem: Rust stosuje zdarzenie `zlamana_obietnica_ai` bez tempa.
   - `alliance_facts` liczy moc obiektywna i blokady pokoju raz na poczatku fazy; web przelicza je w trakcie kolejki (`refreshObjectivePowerCache`).
   - progi honoru (`aiSojuszObowiazekParam`) przyjete z domyslnych wartosci modulu (0.55 / 0.75 / 1 / 20); nie porownano z nadpisaniami z danych.
4. K5 CZESCIOWE: `save_json`/`load_json` i `save_snapshot` sa `#[cfg(not(test))]` w bibliotece, wiec pelny zapis sesji nie dziala w testach jednostkowych, a test integracyjny nie ma publicznej drogi do wojny z hamulca. Zrobiono proxy: serde `WarTurnState` w trakcie wojny, odtworzony przed kolejna tura, daje ten sam stan wojny i te sama kolejna ture. Pelna sciezka zapisu sesji w tej rundzie NIE przetestowana.
5. ITEM 6 (negocjacje i karta zdarzen) — opis, bez statusu BLOCK:
   - `recordWarDeclarationEvent` (main.ts:10753, wpis „Wojna z progu zaufania”): wpis karty to pole `PlayableState` wg dispatchu; w `PlayableState` nie znaleziono pola dziennika zdarzen. Nie zaimplementowano (brak miejsca w stanie).
   - `pruneTributeNegotiationsBetween` (main.ts:24481) i `pruneInvalidNegotiations` (main.ts:20315): brak magazynu negocjacji w `DiplomacyState`. Nie zaimplementowano.
   - `showHintMessage`, `updateDiplomacyPanel` i inne UI: poza zakresem silnika.
6. ODSTEPSTWO WEB→RUST ZAMKNIETE W TEJ RUNDZIE (zmiana zachowania, nie tylko test):
   - Lista wlascicieli nie zawierala gracza bez miasta, wiec bramka R1/R2 byla pusta dla par z graczem: AI wypowiadalo wojne graczowi w turze 6 (przed R1, tura 40). Po poprawce wojna z hamulca zalezy od R1/R2 jak w webie.
   - Hak `note_war_declarations` po hamulcu usuniety (parytet z webem). Pozostaje dla `war_turn_declare` (forced wars) i dla dolaczania sojusznika (web `joinAllyToWar` wola `chargeWarDeclarationCredibility`).

RUNDY: 2/5 (bez LIMIT-5-EXCEEDED). Ustalenia Final Control r1: punkty 1-6 uwzglednione; punkt 1 (K4) wymaga decyzji wlasciciela (patrz BLOKADY pkt 1).

NASTEPNY KROK: (1) decyzja wlasciciela w sprawie K4 (pkt 1 powyzej: scenariusz z miastami AI albo osobny temat materializacji miast AI); (2) Evaluator r2 na commit w `claude-wip/d6-wojna-hamulec`; po werdykcie Final Control. Nie wykonywac integracji ani deployu w tym kroku.

DEPLOY/PUSH: NIE WYKONANO

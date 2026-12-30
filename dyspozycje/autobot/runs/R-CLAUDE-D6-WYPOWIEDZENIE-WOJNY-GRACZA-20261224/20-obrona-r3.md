# R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224: obrona, runda 3/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224 (pozycja 52 D6)
GOAL: komenda `declare_war` gracza zmienia stan sesji jak web `playerDeclareWarOnOwner` (pin 07d2fbd72, `gra/src/main.ts:13152-13186`), z tymi samymi odmowami i kolejnością kroków; kontakty jak web. Ta runda: naprawa pięciu zarzutów Evaluatora r3 (numeracja webowa w zapisie i tabeli negocjacji, kontakty przy wczytaniu, test kary AI sojusznika, komentarz).

## ZMIANY/COMMIT

- Gałąź `claude-wip/d6-wojna-gracza`, worktree `/tmp/claude-0/s/681008379446/scratchpad/d6-wgracza`, baza `29ea868ee`.
- Commit kodu: `d7fd92bcf` (wiadomość po polsku, trailery Co-Authored-By i Claude-Session na końcu). Commit raportu jest kolejnym (ostatnim) commitem gałęzi; jego pełny SHA jest w polu `commit` wyniku.
- Pliki (allowlista D6, `git add` konkretnych plików, bez `git add -A`):
  - `rust-port/engine/src/domain/eliminacja.rs`: `read_eliminated` zwraca id Rust (`rust_owner_id`), `store_eliminated` zapisuje id webowe (`web_owner_id`), linie 47 i 64.
  - `rust-port/engine/src/domain/playable.rs`: `prune_tribute_between` dostaje id webowe (linia 3162); closures `is_at_war`, `is_city_state`, `is_eliminated` (linie 3195-3210) konwertują id webowe na Rust w jednym miejscu.
  - `rust-port/engine/src/domain/negotiation_prune.rs`: dokumentacja numeracji `NegotiationWorld` (closures dostają id webowe).
  - `rust-port/engine/src/domain/player_war_session.rs`: `migrate_contacts_on_load` (linia 257) jak web: pusta zapisana tablica = brak klucza; przy wczytaniu zapisanych odkrytych pomijani są wyeliminowani.
  - `rust-port/engine/tests/p6_wojna_gracza.rs`: fixtury negocjacji w numeracji webowej, nowe testy, rozszerzony scenariusz dołączenia sojusznika, poprawiony komentarz.
- Nie zmieniano: `gra/`, `tests/suites/**` (bez nowych plików testowych), frontu, `bridge.rs`, `diplo_list_view.rs`, `siege_battle_client.rs`.

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ — Numeracja `eliminatedOwners` naprawiona w jednym miejscu. `read_eliminated` (`eliminacja.rs:47`) czyta id webowe i zwraca id Rust przez `rust_owner_id`; `store_eliminated` (`eliminacja.rs:64`) zapisuje `web_owner_id`. Wewnętrzne użycie (`eliminate_owner`, lista `trwali`) pozostaje w numeracji Rust. Test `eliminated_set_survives_save` (`p6_wojna_gracza.rs:1235`) asertuje, że `state.war.opaque["eliminatedOwners"] == json!([web_owner_id(ai)])`, a po wczytaniu `read_eliminated` zwraca id Rust. Przed poprawką zapis zawierał id Rust, więc ta asercja by padła. Uwaga pozostaje (nie zmieniano): warunek `owner_id == 0` (`eliminacja.rs:98`) liczy w numeracji webowej. Jest to świadome, bo `tests/p6_eliminacja.rs:351` przypina wejście 0 jako no-op wektora, a produkcyjne wywołanie (`city_capture_apply.rs:790`, `old_owner != HUMAN_OWNER_ID`) nie podaje człowieka.

2. PRZYJMUJĘ — Konwersja web→Rust w jednym miejscu, przy budowie `NegotiationWorld` w `declare_war_steps` (`playable.rs:3195-3210`):
   - `is_at_war` konwertuje oba id przez `rust_owner_id` i zwraca `false`, gdy id nie mieści się w `u64`;
   - `is_city_state` i `is_eliminated` konwertują id przez `rust_owner_id`;
   - wpisy zostają w numeracji webowej.
   Przy okazji znaleziono ten sam błąd w `prune_tribute_between` (`playable.rs:3162`): wywołanie przekazywało id Rust (`me_i`, `target_i`) do tabeli z id webowymi, więc wpis trybutu między parą nigdy nie pasował. Poprawiono na `web_owner_id(me_i)`, `web_owner_id(target_i)`. Fixtury przerobione na numerację webową (gracz = 0): `tribute_prune_between_pair_as_web` (`p6_wojna_gracza.rs:848`), `invalid_negotiations_prune_as_web` (`:889`), `eliminated_negotiation_entry_removed_on_declaration` (`:1256`). Nowy test z przypadkiem gracz–AI w wojnie: `negotiation_entries_use_web_numbering_at_declaration` (`:1294`). Wpis `nap` pary gracz–AI wygasa po wypowiedzeniu, wpis trybutu tej pary zostaje usunięty, `ultimatum` zostaje. Dowód mutacją: cofnięcie konwersji w `playable.rs` (`is_at_war`, `is_city_state`, `is_eliminated`, `prune_tribute_between`) daje czerwony `negotiation_entries_use_web_numbering_at_declaration` oraz `eliminated_negotiation_entry_removed_on_declaration`. Pliki zostały przywrócone przed commitem.

3. PRZYJMUJĘ — Odwołanie w raporcie Operatora r3 (pkt 3) i r2 do `wypowiedzenie_zrywa_umowy_pary_i_stawia_wojne` jest błędne: w `rust-port/engine` nie ma takiego testu, a przed tą rundą nie było w testach `zlamana_obietnica_ai`. Istniejący test `declaration_breaks_pair_treaties_and_sets_war` (`p6_wojna_gracza.rs:1719`) pinuje karę gracza (`BrokenPromiseByPlayer`), nie AI. Poprawka: `ally_of_victim_joins_war_with_player_in_game` (`p6_wojna_gracza.rs:595`) dostaje pakt sojusznik–gracz (NAP, pokój, zaufanie 20, `:625-640`) oraz asercje (6) (`:741-770`):
   - pakt zostaje zerwany (brak deala NAP tej pary);
   - zaufanie relacji sojusznik–gracz = `apply(apply(przed, BrokenPromiseByAi), DeclareWar)`, a jest niższe niż przed;
   - oczekiwanie liczone funkcjami domenowymi, zgodnie z webem: `breakTreatiesOnWar(ally, must, isMe(ally) = false)` (`main.ts:23797-23803`), kara `zlamana_obietnica_ai` bez argumentu wiarygodności (`main.ts:23688-23702`).
   Test zielony. Mutacji dla tej pozycji nie wykonano.

4. PRZYJMUJĘ — `migrate_contacts_on_load` (`player_war_session.rs:257`):
   - (a) pusta zapisana tablica `diplomaticallyDiscoveredOwners` liczy się jak brak klucza (web `savedDiscoveredRaw.length`, `main.ts:46845`), więc formalne kontakty są przepisywane;
   - (b) zapisane odkryte przy wczytaniu pomijają wyeliminowanych (`!eliminatedOwners.has(aid)`, `main.ts:46849`);
   - (c) przepisanie z formalnych nie filtruje (`main.ts:46860-46867`), jak web.
   Testy: `empty_saved_discovered_array_counts_as_missing_on_load` (`p6_wojna_gracza.rs:1333`) i `saved_discovered_skips_eliminated_owner_on_load` (`:1348`). Dowód mutacją: przywrócenie starego warunku i braku filtra daje czerwone oba testy. Odchylenie zostaje świadomie: zapisany kształt inny niż tablica jest błędem (zasada modułu: zły kształt = błąd), a web takiego sejwu nie zapisuje.

5. PRZYJMUJĘ — Komentarz nagłówka `ally_of_victim_joins_war_with_player_in_game` (`p6_wojna_gracza.rs:595-603`) poprawiony: zaufanie sojusznika do strony wnioskującej, czyli ofiary, wartość 60. Odpowiada to webowi `trustToRequestingAlly = getDiploRelation(allyId, requestingAllyId).zaufanie` (`main.ts:23775-23776`), a próg `minTrustHonor` to 20 (`main.ts:23785`). Zmiana tylko komentarza.

## TESTY

Wszystko na commicie `d7fd92bcf` (kod) i po ostatniej zmianie kodu; logów nie commitowano.

- `cargo +1.100.1 fmt --check` (engine): EXIT 0. `cargo fmt` uruchomiono i zmieniono tylko pliki tematu.
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` (engine): EXIT 0.
- `cargo +1.100.1 test --locked --no-fail-fast` (engine, raz po ostatniej zmianie kodu, `CARGO_BUILD_JOBS=2`): 53 bloki wyników, **5853 passed, 0 failed, 8 ignored**, EXIT 0. Operator r3 podał 5850, a tu dochodzą 3 nowe testy.
- Celowane, zielone: `negotiation_entries_use_web_numbering_at_declaration`, `empty_saved_discovered_array_counts_as_missing_on_load`, `saved_discovered_skips_eliminated_owner_on_load`, `ally_of_victim_joins_war_with_player_in_game`, `eliminated_set_survives_save`, `eliminated_negotiation_entry_removed_on_declaration`, `invalid_negotiations_prune_as_web`, `tribute_prune_between_pair_as_web`, `tribute_prune_bad_table_shape_is_error`.
- Mutacja (cofnięcie konwersji w `playable.rs` i warunku oraz filtra w `player_war_session.rs`): 4 czerwone (`empty_saved_discovered_array_counts_as_missing_on_load`, `eliminated_negotiation_entry_removed_on_declaration`, `negotiation_entries_use_web_numbering_at_declaration`, `saved_discovered_skips_eliminated_owner_on_load`), 77 zielonych w `p6_wojna_gracza`. Pliki przywrócone z kopii.
- `python3 tests/suites/generate.py --check` (engine): EXIT 0 (bez nowych plików testowych).
- `cargo +1.100.1 test --locked --no-fail-fast` (`rust-port/client`): **293 passed, 0 failed**, EXIT 0.
- `cargo +1.100.1 check --locked --lib` (`src-tauri`): EXIT 0.
- `cargo +1.88.0 check --locked --lib` (engine, MSRV): EXIT 0.
- `node tools/i18n/check-new-code-en.mjs --base e5fad4d3f --mode error` (na commitach): 0 trafień, 0 ostrzeżeń. Jedno polskie słowo w komunikacie asercji zostało przepisane po angielsku przed zatwierdzeniem commita.
- `git diff --check 29ea868ee..HEAD`: OK.
- Nie uruchomiono: pełnego `node tools/bramki-przed-push.mjs` (uruchomiono osobno engine, client, src-tauri i krok i18n); clippy i fmt dla klienta (klienta nie dotknięto, a jego testy przeszły); testów frontu i `tsc` (brak zmian w TS); MSRV dla klienta.
- CARGO_TARGET_DIR `.target` usunięto po bramkach.

## BLOKADY

Brak blokad tego etapu. Uwagi, nie blokujące:

- U1: warunek `owner_id == 0` w `eliminate_owner` (`eliminacja.rs:98`) pozostaje w numeracji webowej, bo jest przypięty wektorem `p6_eliminacja.rs:351`. Produkcja go nie wywołuje dla człowieka (`city_capture_apply.rs:790`).
- U2: raport Operatora r3 (pkt 3 i BLOKADY 2) wskazuje nieistniejący test `wypowiedzenie_zrywa_umowy_pary_i_stawia_wojne`. Właściwym odniesieniem jest `declaration_breaks_pair_treaties_and_sets_war` (kara gracza), a kara AI jest teraz w `ally_of_victim_joins_war_with_player_in_game`.
- U3: zmiana numeracji `eliminatedOwners` na webową zakłada, że nie ma zintegrowanych ani wydanych sejwów z numeracją Rust z r1/r2. Gałąź `wip` nie jest zintegrowana. Orkiestrator powinien to potwierdzić.
- U4: `diplo_list_view.rs` (D3-55) nie zmieniano, zgodnie z dispatchem.

## RUNDY

3/5. Obrona w rundzie 3, bez zużycia kolejnej rundy.

## NASTĘPNY KROK

1. Evaluator r3 ocenia odpowiedzi 1-5 na commicie `d7fd92bcf` i commicie raportu.
2. Final Control po Evaluatorze.
3. Integracja wyłącznie przez orkiestratora po Final Control. Bez deployu i pusha.

DEPLOY/PUSH: NIE WYKONANO

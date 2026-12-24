# 24-obrona-r4 — R-CLAUDE-D6-WOJNA-HAMULEC-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WOJNA-HAMULEC-20261223
GOAL: wojna wypowiedziana z hamulca dyplomatycznego w `advance_turn` ma te same skutki w stanie sesji co web (`processDiploCrisisQueue`, pin 07d2fbd72, main.ts:11650-11727): relacja obu stron = War, skutki dla traktatow, sojuszy i metadanych pary jak w webie. GOAL bez zmian wzgledem dispatchu.

Obrona rundy 4 wobec zarzutow Evaluatora r4 (`23-evaluator-r4.md`, FAIL, commit 4e7d7b93). Baza tej rundy: 4e7d7b93.

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ — karta dolaczenia sojusznika naprawiona (K2, skutek `joinAllyToWar`).
   - `brake_war_effects.rs:105` `pub struct JoinedWar { ally, must, at_war_with_me }`; `:120` `AllianceReport::joined: Vec<JoinedWar>` (kolejnosc web); `:442` `join_ally_to_war` zwraca `JoinedWar` (koniec funkcji: `at_war_with_me: war_partners(war, facts.me_id)`); `:577-579` push w `apply_alliance_obligations_on_war`. `war_partners` (`:423`) wspolne z karta hamulca.
   - `playable.rs:2479-2492` (`run_diplomacy_war_phase`): `effects = apply_brake_war_declaration(...)`; dla kazdego `effects.joined` wolane `record_join_war_card` (`:2971`, zapis tylko gdy wymuszajacy = gracz, jak `isMe` w web), POTEM `record_brake_war_card` (`:2950`). Kolejnosc `unshift` jak w webie: karta hamulca nad karta dolaczenia. Wspolny zapis `record_war_card` (`:2987`) = `CaptureEventStore::record_war_declaration_event` (`siege_capture_events.rs:285`).
   - (a) lista dolaczen zwracana z `apply_alliance_obligations_on_war` w kolejnosci web: zrobione. (b) karta dolaczenia przed karta hamulca tej samej pary: zrobione przez kolejnosc wywolan. (c) test przez `advance_turn`: `playable.rs:4171` `sojusznik_dolaczajacy_do_wojny_z_graczem_dopisuje_karte_przed_karta_hamulca` (`alliance_game(50.0)`): `war_event_log` w kolejnosci `["war-<T>-1-0", "war-<T>-2-0"]`, tytul karty dolaczenia `owner2 wypowiedziało wojnę`, bez powodu „progu”, `kind = enemy`, `negative = false`. Zielony.
   - Mutacja: wylaczenie wywolania `record_join_war_card` (`let _ = join;`) -> test CZERWONY: `left: ["war-45-1-0"]`, `right: ["war-45-1-0", "war-45-2-0"]`. Plik przywrocony, `cmp` identyczny.
   - Podtytul karty dolaczenia liczony z wrogow gracza w chwili dolaczenia (`at_war_with_me` po ustawieniu wojny sojusznika, przed karta hamulca), tak jak web (`joinAllyToWar` main.ts:23817 wola karte po `setDiploRelation`, a `recordWarDeclarationEvent` czyta `diplomacyRelations` w tym momencie).
   - Alternatywa (wpis w naglowku) NIE uzyta.

2. PRZYJMUJĘ — bramka R1/R2 liczona na zywo dla kazdego wpisu kolejki (K3), z odstepstwem resztkowym opisanym w BLOKADY 2 (uzyty wariant alternatywny z zarzutu dla tej czesci).
   - `ai_diplomacy_turn.rs:155` `run_brake_phase` deleguje do `:167` `run_brake_phase_with_gate` (nowe); `:262` `if gate_blocked(&state.at_war, outcome.declarer, outcome.victim)`. Statyczny zbior `input.gate_blocked` zostaje dla `run_brake_phase` (wywolanie w `tests/p6_wire_war_diplo.rs` bez zmian).
   - `brake_inputs.rs:147` `war_count_excluding_barbarians` (web `countActiveWarsForOwnerExcludingBarbarians`, main.ts:23724), `:162` `live_crisis_war_gate_blocked` (web `diploCrisisWarGateBlocked`, main.ts:11632-11641).
   - `turn_war_pipeline.rs:437-448`: zamkniecie `live_gate` (fakty epok/roli z `gate_facts`, barbarzyncy z `owner_facts`, `multiwar`, `turn`) przekazywane do `run_brake_phase_with_gate`.
   - Test: `ai_diplomacy_turn.rs:331` `bramka_r2_liczona_na_zywo_blokuje_druga_pare_w_tej_samej_turze`: napastnik 2 (era 1, limit 1), pary (2,3) i (2,4) gotowe w tej samej turze -> 1 deklaracja (2,3), para (2,4) zostaje w kolejce. Kontrola `:372` `statyczna_bramka_z_startu_fazy_przepuszcza_obie_pary_kontrola`: statyczna bramka z startu fazy -> 2 deklaracje (dawne zachowanie, ten sam scenariusz).
   - SKUTEK DLA POMIARU K4 (wazne): ziarno 42, 40 tur, produkcyjna sciezka. Pomiar przed: `zapisy_wojny=4`, `relacje_war=4`, pary `{(1,9),(2,9),(9,16),(9,23)}` (r3/r4). Pomiar po: `zapisy_wojny=1`, `relacje_war=1`, pary `{(1,9)}`. Slad z tymczasowej instrumentacji (usunieta, plik przywrocony `cmp`), tura 40: kolejka (9,1) bez wojen -> deklaracja; (2,9) zablokowana (cel 9 ma 1 wojne); (9,16) i (9,23) zablokowane (napastnik 9 ma 1 wojne, era 1). Kolejnosc kolejki zgodna z web (`sortCrisisQueue`: rowne liczniki, najpierw nizszy min id). Dawne 4 wojny w jednej turze to artefakt statycznej bramki, ktora pomijala R2 miedzy wpisami tej samej tury.
   - Zmiana tego pomiaru wymaga zmiany asercji w tescie `tests/p6_wire_war_inputs.rs` `gate_r1_blocks_ai_ai_declaration_before_turn_40_in_isolation_from_peace_locks` (uzasadnienie wyjatku allowlisty: test utrwalal blad). Poprzednia asercja „para 2-3 deklaruje wojne od tury 40” wymagala dwoch wojen napastnika w jednej turze przy limicie 1 z epoki Kamienia; web nie deklaruje tej pary (`processDiploCrisisQueue` main.ts:11708 liczy bramke przy kazdym wpisie, liczniki zywe main.ts:23724). Test sam opisywal te roznice jako „ROZNICA B”. Nowa asercja: w turze 40 jest deklaracja z graczem (victim 1), a para 2-3 jest zablokowana R2 w turach 40-43. Test zielony.

3. DO DECYZJI CZŁOWIEKA — wygasanie karty wojny (zakres, nie naprawiono w tej rundzie).
   - Web: `expireInformationalEventsBeforeTurn` (main.ts:13532) obejmuje `warEventLog` (lista w main.ts:13534; regula `gra/src/game/event-lifetime.ts:43`, jedna tura). Rust: `trim_war_event_log` do 8 wpisow bez wygasania po turze (`siege_capture_events.rs:337-345`).
   - Wygasanie dotyczy calego magazynu `warEventLog`, takze kart zdobycia miasta. Zmiana zachowania innego zakresu (karty zdobycia miasta i ich testy), wiec wymaga decyzji, czy wchodzi w ten temat, czy w osobny (zalecenie Evaluatora: osobny temat). Nie wykonane.

4. DO DECYZJI CZŁOWIEKA — akceptacja zakresu K5 (porownanie bez dziennika kart). Dowody z pinu 07d2fbd72:
   - `warEventLog` jest zmienna modulu (main.ts:10536), zapisy `unshift` (10591, 10707, 10786), deduplikacja (10758), reset nowej gry (10950), wygasanie (13534).
   - `buildSaveGameSnapshot` (main.ts:37171): lista kluczy zwracanego obiektu zapisu (`wersja tura seed ... diplomacyCrisisCounters wiarygodnoscZdarzeniaByOwner ...`) nie zawiera `warEventLog` ani zadnego innego dziennika zdarzen. Zgodne z webem: dziennik kart nie jest czescia zapisu.
   - Rust: `save_snapshot`/odczyt zeruja `capture_events` dla wszystkich kart (stan sprzed tematu, nie tylko karta wojny). K5 porownuje stan bez dziennika kart po obu stronach i asertuje pusty `war_event_log` po odczycie.
   - Akceptacja zakresu K5 jest decyzja do wpisania w rejestrze decyzji (nie wpisuje jej samodzielnie).

5. PRZYJMUJĘ — test `wojna_z_hamulca_nie_zmienia_rejestru_wiarygodnosci` przepisany przez `advance_turn` (`playable.rs:4430`). Petla tur do relacji War; asercje: w turze wojny nie dopisano zdarzenia `Penalty` dla zadnej strony (zdarzenia po dlugosci przed wojna), licznik P4 `last_war_turn` przed == po, relacja War. Zielony. Stara wersja (bezposrednie `apply_brake_war_declaration`) usunieta.

6. PRZYJMUJĘ — naprawione. Progi honoru czytane z `rust-port/engine/data/ai-params.json` przez `parse_ai_params` (`brake_war_effects.rs:295` `honor_thresholds()`, wzor jak `ai_turn.rs:23`), przekazywane jako `Some(..)` w `:331-335` (`ally_honors_obligation`). Wartosci w pliku Rust: `ai_sojusz_obowiazek_min_ratio` 0.55, `_pokojowy` 0.75, `_max_wojny` 1, `_min_zaufanie` 20 — zgodne z `gra/data/ai-params.json` @07d2fbd72 (sprawdzone). Stale w `alliance_war_obligation.rs:30-33` zostaja jako wartosci domyslne dla wywolan bez progow; jedyny inny wywolujacy to `tests/p6_dyplomacja_truce_aggressor.rs` (bez zmian).

7. DO DECYZJI CZŁOWIEKA — skrzynka wezwan gracza (czesciowo naprawione).
   - Naprawione: lista dolaczen jest konsumowana w `playable.rs:2479-2492` (patrz 1), wiec wynik `AllianceReport` nie jest juz odrzucany przy dolaczeniach.
   - Nie naprawione: `pending_player` (wezwanie gracza, web `enqueueAllianceWarCall` main.ts:23940) nadal nie ma magazynu w Rust. Dodanie skrzynki wezwan to nowy element stanu, a dispatch wymaga „opisac, nie wymyslac”. Decyzja: czy skrzynka wchodzi w zakres tego tematu. Pola `refused` i `gate_skipped` nie sa czytane w `playable.rs`; skutki odmowy (N4, meta przewinienia, zerwanie traktatow) zapisuja sie w `finalize_refusals` na stanie.

8. DO DECYZJI CZŁOWIEKA — etykiety wlascicieli w kartach wojny. Sortowanie: ODRZUCAM jako rozbieznosc biezaca: etykiety maja postac `owner{n}` (ASCII, wspolny prefiks, same cyfry), wiec porzadek bajtowy = porzadek `localeCompare(..., 'pl')` (np. `owner10` przed `owner2` w obu). Rozbieznosc pojawi sie dopiero przy nazwach cywilizacji z polskimi znakami.
   - Etykiety: konwencja D-ZMB-7 (`city_capture_apply.rs:232`, `:641`; `playable.rs` `war_card_owner_label`, `:3023`). Stan ma juz cache nazw web (`playable_owner_labels.rs`, `state.owner_labels`, `ownerDiploLabel`), wiec przejscie na nazwy jest technicznie mozliwe, ale zmienia konwencje wszystkich kart wojny (takze karty zdobycia miasta). Decyzja.
   - Nowy wykryty brak (BLOKADA 3): producent kontaktow nie istnieje. `diplomaticallyDiscoveredOwners` jest tylko czytany (`turn_war_pipeline.rs:234`; klucz w `DIPLOMACY_RAW_META_KEYS`, `war_turn_state.rs:97`), `contacts_for` (`brake_inputs.rs:214`) nie ma wywolan w `src`. W nowej grze Rust zbior kontaktow jest pusty, wiec podtytul „W stanie wojny z:” nie pojawia sie, a web liczy go z kontaktow. Poza zakresem tego tematu.

## ZMIANY/COMMIT

Commit w `claude-wip/d6-wojna-hamulec` (worktree `/tmp/claude-0/s/681008379446/scratchpad/d6-wojna`), baza 4e7d7b93. Pelny SHA: pole `commit` wyniku obrony. Konkretne pliki (bez `git add -A`):
- `rust-port/engine/src/domain/brake_war_effects.rs`: `JoinedWar`, `AllianceReport::joined`, `war_partners` (pub(crate)), `join_ally_to_war` zwraca `JoinedWar`, `honor_thresholds` (ai-params), naglowek (karta dolaczenia, odstepstwo R1/R2).
- `rust-port/engine/src/domain/playable.rs`: petla `run_diplomacy_war_phase` (karty dolaczen przed karta hamulca), `record_brake_war_card` / `record_join_war_card` / `record_war_card` / `war_card_owner_label`, testy `sojusznik_dolaczajacy_do_wojny_z_graczem_dopisuje_karte_przed_karta_hamulca` (nowy), `wojna_z_hamulca_nie_zmienia_rejestru_wiarygodnosci` (przez `advance_turn`).
- `rust-port/engine/src/domain/ai_diplomacy_turn.rs`: `run_brake_phase_with_gate` (nowe), `run_brake_phase` deleguje; testy `bramka_r2_liczona_na_zywo_blokuje_druga_pare_w_tej_samej_turze`, `statyczna_bramka_z_startu_fazy_przepuszcza_obie_pary_kontrola`.
- `rust-port/engine/src/domain/brake_inputs.rs`: `war_count_excluding_barbarians`, `live_crisis_war_gate_blocked`.
- `rust-port/engine/src/domain/turn_war_pipeline.rs`: zywa bramka R1/R2 w `run_war_turn` (`live_gate`, `:437-448`), komentarz modulu.
- `rust-port/engine/tests/p6_wire_war_inputs.rs`: asercja `gate_r1_blocks_ai_ai_declaration_before_turn_40_in_isolation_from_peace_locks` (wyjatek allowlisty: utrwalala blad; uzasadnienie w ODPOWIEDZI 2); helper `declarations` obok `declared_2_3`.
- `dyspozycje/autobot/runs/R-CLAUDE-D6-WOJNA-HAMULEC-20261223/24-obrona-r4.md` (ten raport).

Nie zmieniano: `gra/`, `WERSJE.md`, `parity-v2`, `work_tax.rs`, `19-evaluator-r3.md`, `23-evaluator-r4.md` (nieśledzone, nie dodawane).

## TESTY

- `cargo test --no-fail-fast` (engine, pelny przebieg po ostatniej zmianie kodu, `CARGO_TARGET_DIR` w worktree): EXIT 0, passed=4855, failed=0, ignored=2. Baza 4e7d7b93 wg Evaluatora r4: passed=4852; +3 nowe testy (2 w `ai_diplomacy_turn`, 1 w `playable`). `edge_tax_for_work_amount_bitexact` ok.
  - Pierwszy pelny przebieg: 1 FAIL (`gate_r1_blocks_ai_ai_declaration_before_turn_40_in_isolation_from_peace_locks`, `tests/p6_wire_war_inputs.rs:561`), przyczyna i poprawka w ODPOWIEDZI 2. Drugi pelny przebieg czysty.
- `cargo test --lib -- brake_war`: 20 passed. `cargo test --lib -- ai_diplomacy_turn::tests`: 2 passed (w pelnym przebiegu).
- `cargo test --test p6_wire_war_inputs`: 16 passed.
- `cargo test --test p6_wojna_hamulec -- --nocapture`: k4 ok, k5 ok. POMIAR K4 (ziarno 42, 40 tur, produkcyjna sciezka): `zapisy_wojny=1 relacje_war=1 pary={(1,9)}` (przed zmiana bylo 4/4, patrz ODPOWIEDZ 2). Dwa przebiegi maja ten sam stan (test k4 porownuje zbiory).
- Mutacja karty dolaczenia (wylaczone `record_join_war_card`): test czerwony (`left`/`right` jak w ODPOWIEDZI 1), plik przywrocony, `cmp` identyczny.
- `cargo clippy --all-targets -- -D warnings`: exit 0.
- `rustfmt --check --edition 2021` na 6 zmienionych plikach Rust: 0 roznic.
- `git diff --check`: czysto.
- Nie wykonane: ponowna czerwien na bazie 4e7d7b93 dla nowych testow (test karty dolaczenia czerwony przez mutacje; test bramki na zywo kontrolowany przez wariant statyczny w tym samym pliku).

## BLOKADY

1. Skrzynka wezwan gracza (`enqueueAllianceWarCall`, main.ts:23940): brak magazynu w Rust; `pending_player` zostaje flaga w `AllianceReport`. Decyzja, czy w zakresie (ODPOWIEDZ 7).
2. Odstepstwo resztkowe R1/R2 (kolejka hamulca): dolaczenia sojusznikow z tej samej tury sa stosowane PO calej fazie hamulca (`playable.rs`, po `run_war_turn`), wiec nie wchodza do licznika wojen kolejnych wpisow. Web (main.ts:23797 + 11708) liczy je na zywo. Naprawa wymaga przeplecenia fazy hamulca ze skutkami sojuszy (zmiana architektury), poza tym tematem. Opisane w naglowku `brake_war_effects.rs`.
3. Podtytul kart wojny: brak producenta `diplomaticallyDiscoveredOwners` w Rust (ODPOWIEDZ 8). Dotyczy karty hamulca i karty dolaczenia.
4. Wygasanie `warEventLog` po turze (web main.ts:13532; Rust bez wygasania): ODPOWIEDZ 3, decyzja zakresu.
5. Zapis bez dziennika kart (ODPOWIEDZ 4): zgodne z pinem (save bez `warEventLog`); akceptacja zakresu K5 do decyzji.
6. Zerwanie traktatu gracza po odmowie: web wola `showHintMessage` i `syncRelationFromDeals(ME(), ally)`, Rust tego skutku nie ma (bez zmian od r3).
7. Bez zmian od r4 (zgloszone w BLOKADY 6 raportu 22): `clearTruceEndOffer` tylko w meta; tempo wiarygodnosci dla par z graczem (Rust: zdarzenie bez tempa); `pruneTributeNegotiationsBetween` i `pruneInvalidNegotiations` bez magazynu negocjacji; moc obiektywna i blokady pokoju liczone raz na starcie fazy (web przelicza w kolejce).
8. Wynik K4 po tej rundzie: 1 wojna (`{(1,9)}`), nie 4. Zgodne z R2 (Kamien) miedzy wpisami tej samej tury; wymaga przegladu Evaluatora i zapisu w raporcie 22/23 jako zmiany wyniku.
9. Wynik K4 zalezy od ziarna 42 i planu klastra w tej wersji silnika (bez zmian).

RUNDY: 4/5 (obrona rundy 4; bez LIMIT-5-EXCEEDED). Kolejny FAIL Evaluatora = runda 5/5; po niej LIMIT-5-EXCEEDED.
NASTĘPNY KROK: Evaluator r5 na nowy commit (ten sam ID, galaz `claude-wip/d6-wojna-hamulec`). Przed Final Control decyzje wlasciciela: ODPOWIEDZI 3, 4, 7, 8 (oraz zakres skrzynki wezwan i akceptacja zmiany wyniku K4). Bez integracji i deployu.
DEPLOY/PUSH: NIE WYKONANO

# 19-evaluator-r3 — R-CLAUDE-D6-WOJNA-HAMULEC-20261223

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WOJNA-HAMULEC-20261223
GOAL: wojna wypowiedziana z hamulca dyplomatycznego w `advance_turn` ma te same skutki w stanie sesji co web (`processDiploCrisisQueue`, pin 07d2fbd72, main.ts:11650-11727): relacja obu stron = War, skutki dla traktatow, sojuszy i metadanych pary jak w webie. Ocena rundy 3 (oceniany commit a1957fe68e70328a20fb0b60ea1c027083793c3b) wobec K1-K6 i dopiskow rund 2 i 3.

ZMIANY/COMMIT: Evaluator nie zmienia kodu i nie commituje. Diff commita wzgledem bazy 20d43dc10c92113721cf0ddbc8bdb1a827bd5f28: 13 plikow.
- Kod i testy w allowliscie: `rust-port/engine/src/domain/{brake_war_effects.rs (nowy), playable.rs, turn_war_pipeline.rs, turn_war_dipl_steps.rs, ai_turn_profile.rs, mod.rs}`, `rust-port/engine/tests/p6_wojna_hamulec.rs`.
- Istniejace testy zmienione: `tests/p6_cred_wojna.rs`, `tests/p6_credibility.rs`. Uzasadnienie web jest w raporcie r2 (`14-operator-r2.md`, sekcja ZMIANY). Sprawdzone w pinie: `processDiploCrisisQueue` (main.ts:11650-11727) nie wola `chargeWarDeclarationCredibility`; wywolania tej funkcji to tylko main.ts:13168, 13205, 23806, 40441, 41931; zapis licznika P4 (`wiarygodnoscOstatniaWojnaTuraByOwner.set`) tylko w main.ts:12223-12224. Zmiana jest zgodna z webem.
- Raporty `dyspozycje/autobot/runs/...` (00, 10, 14, 18): poza kodem, w allowliscie.
- Commit r3 sam (a1957fe6) zmienia 3 pliki: `18-operator-r3.md`, `playable.rs` (usuniety test proxy), `tests/p6_wojna_hamulec.rs`.

TESTY (wlasny swiezy worktree, detach na a1957fe6, usuniety po pomiarach; CARGO_TARGET_DIR w scratchpad, usuniety):
- `cargo test --no-fail-fast` (engine): 4846 passed, 0 failed, 2 ignored (zgodnie z raportem Operatora; suma po 603 binarkach testowych). `edge_tax_for_work_amount_bitexact` przechodzi.
- `cargo test --lib brake_war_advance_tests`: 13/13 ok.
- `cargo test --test p6_wojna_hamulec`: 2/2 ok (k4 ok, k5 ok).
- `cargo test --test p6_cred_wojna`: 7/7 ok. `--test p6_credibility`: 15/15 ok.
- `git diff --check` (20d43dc1..a1957fe6): czysto. `rustfmt --check --edition 2021` na zmienionych plikach rust: 0 roznic.
- NIE wykonane przeze mnie: `cargo clippy --all-targets -- -D warnings` (do potwierdzenia w nastepnej rundzie).
- NIE powtorzone przeze mnie: K1 czerwony na bazie (`tests/p6_wojna_hamulec.rs` na 20d43dc1). Rozumowanie z kodu: w bazie `run_brake_phase` tylko wpisuje `at_war` (`ai_diplomacy_turn.rs:254`) i nigdzie nie ustawia relacji War, wiec prawa strona K4 jest pusta. Raport Operatora podaje 0 passed / 2 failed; nie zweryfikowane niezaleznie.
- NIE wykonane: pelny przebieg bazy 20d43dc1 do porownania (dispatch wymaga porownania z baza). Operator tez go nie powtorzyl w tej rundzie.

WERYFIKACJA ZGODNOSCI Z WEBEM (pin 07d2fbd72, `git show`):
- Kolejnosc krokow `apply_brake_war_declaration` (brake_war_effects.rs:515-531) zgodna z processDiploCrisisQueue (main.ts:11698-11713): setDiploPairMeta(wojnaOdTury, n1Zastosowany) -> breakTreatiesOnWar(bezKary) -> applyAllianceObligationsOnWar -> setDiploRelation(wojna_wypowiedziana) -> zarejestrujWypowiedzenie('hamulec').
- `break_treaties_on_war` (diplomacy.rs:1690) nie stosuje zdarzenia kary: zgodne z bezKary.
- Brak N2 i brak zerowania licznika P4 dla deklaracji hamulca: zgodne (patrz wyzej).
- Bramka R1/R2 i blokada pokoju przy deklaracji: zgodne z diploCrisisWarGateBlocked (main.ts:11632) i isPeaceLockedBetween (main.ts:11817).
- Lista wlascicieli z graczem (turn_war_pipeline.rs:263-270): zgodna z allPowerOwnerIds zawsze zawierajacym gracza.

KRYTERIA KONCA:
- K1 (test czerwony na bazie, zielony na commicie): zielony na commicie. Czerwony na bazie nie powtorzony (patrz TESTY).
- K2 (osobne asercje kazdego skutku): czesciowo. Skutki z listy web maja asercje, ale brak asercji braku kary przy zerwaniu traktatu (pkt 3) i sciezka gracza-sojusznika jest niezgodna z webem (pkt 1).
- K3 (zasady wylaczajace, asercja kazdej): spelnione. Testy R1, R2 (z kontrola), blokada pokoju, gracz silniejszy i para juz w wojnie maja asercje przez advance_turn.
- K4 (pomiar 40 tur, ziarno 42, sciezka produkcyjna, dwa przebiegi zgodne): wykonany na sciezce produkcyjnej (`found_first_city(None)`), zielony. Warunek "kazda para z deklaracji ma relacje War" NIE jest mierzony niezaleznie (pkt 2).
- K5 (zapis i odczyt w trakcie wojny, kolejne tury identyczne): spelnione. `tests/p6_wojna_hamulec.rs` robi `save_json`/`load_json` i porownuje pelny `PlayableState` po 5 turach.
- K6 (jeden stan wojny, nie rozjezdza sie, takze po pokoju): spelnione w tescie (`at_war_pair_is_not_declared_again_and_peace_clears_at_war`), ale konstrukcyjnie: `at_war` jest odtwarzany z relacji (pkt 2 dotyczy tej samej zaleznosci).

USTALENIA:

1. [important] Gracz jako obowiazany sojusznik: odmowy AI-sojusznikow sa gubione na stale, nie odraczane.
   Miejsce: `rust-port/engine/src/domain/brake_war_effects.rs:480-484` (gałąź `ally == facts.me_id` ustawia `pending_player` przed sprawdzeniem honoru i bramka R1/R2 nie jest liczona), `:498-509` (`if !report.pending_player { finalize_refusals(...) }` pomija cala finalizacje), naglowek `:29-31`, `AllianceReport` `:89-97` (brak pola na odmowy).
   Web: `applyAllianceObligationsOnWar` (main.ts:23867): najpierw `aiHonorsAllianceWarObligation`, dopiero potem `if (isMe(allyId)) pendingPlayer.push(...)`; `finalizeAllianceObligationRefusals` jest wolane albo od razu (gdy `pendingPlayer` pusty), albo w `processPlayerQueue` po kolejce gracza (main.ts:23905-23940). Odmowy AI sa wiec stosowane (N4 -15, meta `ostatniePrzewinienieWobecNas`, `treatiesBrokenByRefusal`), tylko w innym momencie.
   Scenariusz: AI A deklaruje wojne V, gracz jest obowiazanym sojusznikiem A, a AI-sojusznik B ma zaufanie do A ponizej 20 i odmawia. Web: B dostaje N4 i traktat B-A zostaje zerwany. Rust: `pending_player=true`, `finalize_refusals` nie jest wolane, wiec B nie dostaje N4 i traktat zostaje.
   Dodatkowo: przy `pending_player` Rust nie sprawdza honoru gracza, wiec ustawia oczekiwanie, ktorego web by nie utworzyl. Naglowek (linia 30: "odroczone finalizowanie odmow jest pominiete (cala lista pozostaje w raporcie)") i raporty r2/r3 ("finalizacja odmow jest odroczona (jak web)") sa nieprawdziwe: nic nie jest odraczane, a lista odmow nie jest w raporcie.
   Oczekiwana poprawka: (a) przeniesc sprawdzenie honoru przed galaz `me` (kolejnosc jak web); (b) finalizowac odmowy AI-sojusznikow od razu (wykluczajac `me_id`) albo odroczyc je do konca kolejki gracza, nie pomijac; (c) dodac pole odmow do `AllianceReport`; (d) test przez `advance_turn`: gracz-sojusznik + AI-sojusznik z zaufaniem < 20 -> N4 -15 dla AI, traktat AI-sojusznik zerwany; (e) poprawic naglowek i raport r3.
   Weryfikacja: CONFIRMED czytaniem kodu obu stron (nie uruchamialem scenariusza).

2. [important] K4 nie mierzy niezaleznie "kazda deklaracja -> relacja War"; zbior "deklaracji" jest odtwarzany z relacji.
   Miejsce: `rust-port/engine/tests/p6_wojna_hamulec.rs:8-9` (definicja), `:44-53` (`declared_pairs` czyta `brake_phase.at_war`), `:100-103` (asercja rownosci). Zrodlo: `brake_war_effects.rs:510`, `:529` i `sync_brake_at_war_from_relations` `:546-558` (at_war := pary z relacja War); `playable.rs:2456` (sync na poczatku fazy).
   Po tej zmianie at_war jest zawsze rowny zbiorowi relacji War, wiec rownosc `declared == war_relations` nie moze sie nie udac przy czesciowym bledzie. Deklaracja, ktora nie ustawi relacji War (np. pominiete `apply_event(DeclareWar)` dla jednej pary), znika z at_war i testu nie czerwieni, dopoki wszystkie deklaracje nie zawioda (wtedy pada asercja niepustosci). Tabela "4 / 4" w `18-operator-r3.md` opiera sie na tym samym zbiorze, wiec nie dowodzi poprawnosci liczby deklaracji.
   Oczekiwana poprawka: zbior deklaracji brac z niezaleznego zrodla, np. pary z `diplomacyPairMeta.wojnaOdTury` ustawionego wylacznie w `set_war_start_meta` (`brake_war_effects.rs:131-142`) albo z listy deklaracji tury (`report.declarations`), i porownywac z relacjami War. Dodac mutacje kontrolna (pominiecie DeclareWar dla jednej pary) i potwierdzic, ze K4 czerwieni.
   Weryfikacja: CONFIRMED czytaniem kodu (nie uruchamialem mutacji).

3. [nit, test-coverage K2] Brak asercji "bez kary" przy zerwaniu traktatu przez hamulec.
   Miejsce: `rust-port/engine/src/domain/playable.rs:3793` (`hamulec_war_sets_pair_meta_and_breaks_treaty_without_aggressor_flag`) sprawdza usuniecie traktatu, meta i brak flagi agresora, ale nie sprawdza rejestru wiarygodnosci. `playable.rs:4078` (`wojna_z_hamulca_nie_zmienia_rejestru_wiarygodnosci`) wola `apply_brake_war_declaration` bezposrednio i nie ma traktatu, wiec nie pokrywa bezKary.
   Oczekiwana poprawka: w scenariuszu z NAP przez `advance_turn` asercja, ze `CredibilityRegistry::events_of(HUMAN)` jest puste (brak `zlamana_obietnica` i `zlamanie_paktu_nap`).

4. [nit, raport/zakres] Zmiana semantyki `at_war` wplywa na licznik bramki R1/R2 dla wszystkich wojen.
   Miejsce: `turn_war_pipeline.rs:343-356` (licznik wojen liczony z `brake_phase.at_war`), ktore po tej zmianie (sync z relacji, `brake_war_effects.rs:546-558`) obejmuje wojny z kazdego zrodla (np. wymuszone, z D-krokow), a nie tylko z hamulca. Zgodne z web (licznik relacyjny), ale nieopisane w raporcie r3 jako zmiana zachowania ani nietestowane poza testem pokoju. Oczekiwana poprawka: opisac w raporcie i dodac test licznika R2 z wojna z innego zrodla.

ZGODNOSC ALLOWLISTY: OK. Wszystkie pliki kodu w `rust-port/engine/src/domain/`; zmienione testy istniejace maja uzasadnienie web (r2). Brak zmian w `gra/`, `WERSJE.md`, `parity-v2`.

NASTEPNY KROK: Operator r4 (ten sam ID, gałąź claude-wip/d6-wojna-hamulec): pkt 1-4 powyzej; po poprawce Evaluator r4 i Final Control. Bez integracji i deployu.

RUNDY: 3/5 (bez LIMIT-5-EXCEEDED). Ten werdykt: FAIL, defenseNeeded=true.

DEPLOY/PUSH: NIE WYKONANO

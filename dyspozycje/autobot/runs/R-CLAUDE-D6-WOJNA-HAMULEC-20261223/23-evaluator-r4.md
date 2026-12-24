# 23-evaluator-r4 — R-CLAUDE-D6-WOJNA-HAMULEC-20261223

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WOJNA-HAMULEC-20261223
GOAL: wojna wypowiedziana z hamulca dyplomatycznego w `advance_turn` ma te same skutki w stanie sesji co web (`processDiploCrisisQueue`, pin 07d2fbd72, main.ts:11650-11727): relacja obu stron = War, skutki dla traktatow, sojuszy i metadanych pary jak w webie. GOAL bez zmian wzgledem dispatchu.
OCENIANY COMMIT: 4e7d7b9322c4aea607c0d61bf9829e4b6b197be0 (galaz claude-wip/d6-wojna-hamulec), baza 20d43dc10c92113721cf0ddbc8bdb1a827bd5f28, runda 4/5.

## WERDYKT

FAIL. Defekt w zakresie tematu (ustalenie 1), defenseNeeded=true.

- K1 (test czerwony na bazie, zielony na commicie): spelnione.
- K2 (osobna asercja kazdego skutku z listy web, skutki bez odpowiednika wypisane z linia web): NIE spelnione. Karta `recordWarDeclarationEvent` dla dolaczenia sojusznika (joinAllyToWar) jest pominieta po cichu, nie ma jej ani w kodzie, ani w liscie NIE zaimplementowane, ani w BLOKADACH r4.
- K3 (zasady wylaczajace, kazda z asercja): spelnione w testach. Wariant R2 (dwie deklaracje w jednej turze, napastnik w epoce kamienia) rozjezdza sie z webem, nie jest testowany (ustalenie 2, wada sprzed tematu).
- K4 (pomiar 40 tur, ziarno 42, dwa przebiegi identyczne): spelnione. Pomiar wlasny: zapisy_wojny=4, relacje_war=4, pary {(1,9),(2,9),(9,16),(9,23)}.
- K5 (zapis i odczyt w trakcie wojny, kolejna tura jak bez zapisu): spelnione z zakresem zaakceptowanym w ustaleniu 4 (dziennik kart poza porownaniem).
- K6 (jeden stan wojny, takze po pokoju): spelnione (at_war synchronizowany z relacji, test at_war_pair_is_not_declared_again_and_peace_clears_at_war).

## ZARZUTY EVALUATORA r3 (19-evaluator-r3.md) — ZAMKNIETE W KODZIE

1. Gracz-sojusznik i odmowy AI: honor liczony przed galezia gracza (brake_war_effects.rs:502-511), finalizacja odmow bezwarunkowa (brake_war_effects.rs:518-528), test przez advance_turn `gracz_sojusznik_nie_gubi_odmowy_ai_sojusznika_przez_advance_turn` (playable.rs:4243) zielony. Zgodne z web: main.ts:23867-23940, alliance-war-obligation.ts:40 (allyId === 0 -> true).
2. K4 na niezaleznym zrodle: zbior zapisow to pary ze zmienionym `wojnaOdTury` (tests/p6_wojna_hamulec.rs:50-69), nie `at_war`. Zamkniete.
3. Asercja bez kary przez advance_turn: playable.rs:3861-3905 sprawdza, ze nowe wpisy rejestru po wojnie nie zawieraja Penalty dla zadnej strony. Zamkniete.
4. Licznik R1/R2 z wojen z innych zrodel: opisane w naglowku i przetestowane (playable.rs:4318 `bramka_r2_blokuje_wojne_z_hamulca_przy_wielu_wojnach_napastnika`). Zamkniete.

## ZGODNOSC Z WEBEM — SPRAWDZONE W PINIE 07d2fbd72

- `chargeWarDeclarationCredibility` (zrodlo P4 `wiarygodnoscOstatniaWojnaTuraByOwner`, main.ts:12223-12224) nie jest wolane w `processDiploCrisisQueue` (main.ts:11650-11727). Usuniecie haka P4 po hamulcu jest zgodne z webem; zmiany w tests/p6_cred_wojna.rs i tests/p6_credibility.rs maja uzasadnienie w pinie.
- `breakTreatiesOnWar` z `bezKary` (main.ts:23688-23700) nie nalicza kary; Rust `DiplomacyState::break_treaties_on_war` (diplomacy.rs:1690) robi to samo, wlacznie z zloze-grants.
- `wojna_wypowiedziana` w web: status `wojna`, dZ = 0 (diplomacy.ts:929-934); Rust `DeclareWar` (diplomacy.rs:633) tak samo.
- Progi honoru: wartosci domyslne w alliance_war_obligation.rs:30-31 sa identyczne z gra/data/ai-params.json (ai_sojusz_obowiazek_*). Zgodne aktualnie, bez odczytu pliku (nit 6).
- `peacefulArchetypeForOwner` (main.ts:23751) i `resolveDiplomacyCivBias` (gra/src/game/ai.ts:6720): peaceful = agresywnoscRaw <= 3 && pod <= 2, false bez profilu. Rust (ai_turn_profile.rs:189-210) zgodny.
- `removeTreatiesById` nie zrywa grantow zloze (gra/src/game/diplomacy-treaties.ts:426); Rust `finalize_refusals` uzywa `deals.retain` (brake_war_effects.rs:457), zgodnie.
- `recordWarDeclarationEvent` (main.ts:10753-10797): warunek gracza, barbarzynca, deduplikacja po id, podtytul tylko przy wiecej niz jednym wrogu, `unshift` i `trimWarEventLog` — Rust (siege_capture_events.rs:281-335) zgodny poza etykietami wlascicieli (nit 8).

## USTALENIA

1. [important, K2] Brak karty wojny dla dolaczenia sojusznika (joinAllyToWar). Miejsce: `rust-port/engine/src/domain/brake_war_effects.rs:382-410` (`join_ally_to_war`), brak odpowiednika web `recordWarDeclarationEvent(allyId, mustDeclareWarOn)` (gra/src/main.ts:23817, pin 07d2fbd72). Web wola to po `zarejestrujWypowiedzenie(..., 'wymuszona_inna')` i przed P5; funkcja web (main.ts:10753) dodaje karte, gdy stroną jest gracz (np. AI-sojusznik dolacza do wojny przeciw graczowi). W Rust `playable.rs` karta powstaje tylko dla `report.declarations` (playable.rs:2477-2490), a dolaczenia sojusznikow nie sa nigdzie zapisywane jako karta. Pominiecie nie jest wypisane: nie ma go w naglowku „NIE zaimplementowane” (brake_war_effects.rs:32-44; naglowek mowi tylko o karcie hamulca) ani w BLOKADACH 1-7 raportu 22-operator-r4.md. Oczekiwana poprawka: (a) zwracac z `apply_alliance_obligations_on_war` liste dolaczen z parami (sojusznik, wymuszajacy) w kolejnosci web; (b) w `playable.rs` (run_diplomacy_war_phase, ok. 2477-2490) zapisywac karte `record_war_declaration_event` (bez reason_label, declarer = sojusznik, victim = wymuszajacy, barbarzynca pomijany) PRZED karta hamulca dla tej samej pary, bo web `unshift` daje karte hamulca na indeksie 0; (c) test przez `advance_turn`: AI-sojusznik dolacza do wojny z graczem -> w `capture_events.war_event_log` jest karta `war-<tura>-<sojusznik web>-<wymuszajacy web>` bez prefiksu powodu, we wlasciwej kolejnosci. Alternatywa tylko po swiadomej decyzji: wpis w naglowku i BLOKADACH z linia web main.ts:23817.

2. [pre_existing, K3] Bramka R1/R2 liczona raz na poczatku fazy, a web liczy ja przy kazdym wpisie kolejki. Miejsca: `rust-port/engine/src/domain/turn_war_pipeline.rs:362` (`gate_blocked_set` z `at_war` z poczatku fazy) oraz `rust-port/engine/src/domain/ai_diplomacy_turn.rs:245-257` (petla deklaracji sprawdza statyczne `input.gate_blocked`, choc w tej samej petli wstawia `state.at_war.insert(key)`). Web: `diploCrisisWarGateBlocked` wolane przy kazdym wpisie (gra/src/main.ts:11708), liczniki na zywo (`countActiveWarsForOwnerExcludingBarbarians`, main.ts:23724; bramka main.ts:11632-11641). Scenariusz: napastnik A w epoce kamienia (limit 1, `concurrent_war_limit_for_era`, diplomacy_multiwar_gate.rs:24-30), bez wojen, dwie gotowe pary (A,B) i (A,C) w tej samej turze. Web: pierwsza wojna, druga zablokowana (StoneLimitAttackerR2). Rust: obie deklarowane. Multiwar jest wlaczony w produkcji (turn_war_inputs.rs:80). Testy `bramka_r2_*` obejmuja tylko wojny sprzed tury, wiec ten wariant nie jest pokryty. Mechanizm potwierdzony czytaniem kodu, scenariusz nie uruchomiony (PLAUSIBLE). Nie wprowadzone przez ten commit (ai_diplomacy_turn.rs nie jest w diffie). Oczekiwana poprawka: przeliczac bramke dla kazdej deklaracji na biezacym `at_war` (albo sprawdzac ja w petli na zywo) i dodac test z dwiema gotowymi parami w jednej turze; alternatywnie jawnie opisac odstepstwo w BLOKADACH z linia web.

3. [nit, disclosed] Karta wojny zyje dluzej niz w webie. Web: `expireInformationalEventsBeforeTurn` obejmuje `warEventLog` (gra/src/main.ts:13534; regula gra/src/game/event-lifetime.ts:43, jedna tura). Rust: `trim_war_event_log` do 8 wpisow, bez wygasania po turze (siege_capture_events.rs:337-345). Regula dotyczy calego magazynu (karty zdobycia miasta tez), a wpis w BLOKADACH 3 raportu 22. Nie blokuje, do osobnego tematu.

4. [note, decyzja K5 do potwierdzenia przez orkiestratora] Porownanie K5 wyklucza `capture_events` po obu stronach (tests/p6_wojna_hamulec.rs:185-196) i asertuje pusty dziennik po odczycie. Uzasadnienie web: warEventLog nie wchodzi do obiektu zapisu (w pinie wystepuje tylko przy dodawaniu, resecie, wygasaniu i w UI, bez odwolania w zapisie). Zgodne z webem; akceptuje sie jako zakres K5 i prosze o jawna akceptacje w rejestrze decyzji. Wynik nie rozni sie od ustalen zapisu w calym magazynie (save_snapshot zeruje capture_events juz w bazie).

5. [nit, regula dispatchu] Test `wojna_z_hamulca_nie_zmienia_rejestru_wiarygodnosci` (playable.rs:4347-4378) wola `apply_brake_war_declaration` bezposrednio, nie przez `advance_turn`. Dispatch wymaga przejscia przez advance_turn. Brak asercji pustego licznika P4 (`last_war_turn`) przez advance_turn; pokrywa to tylko tests/p6_cred_wojna.rs na poziomie `run_war_turn`. Sugestia: dodac te asercje do testu przez advance_turn.

6. [nit] Progi honoru jako stale w alliance_war_obligation.rs:30-31 zamiast odczytu gra/data/ai-params.json. Wartosci zgodne z pinem; dryf niewykryty. Opisane w naglowku ally_honors_obligation (brake_war_effects.rs:268).

7. [nit, disclosed] Wynik raportu `AllianceReport` jest odrzucany w miejscu wywolania (playable.rs:2477, wynik `apply_brake_war_declaration` nieuzywany). Wezwanie gracza (pending_player) nie zostaje zapisane nigdzie w stanie. Opisane w BLOKADACH 1. Przy poprawce ustalenia 1 ten sam przeplyw wykorzysta liste dolaczen.

8. [nit, disclosed] Etykiety wlascicieli w karcie to `owner{idWebu}` (record_brake_war_card, playable.rs:2943-2990), nie nazwy cywilizacji z webu (ownerDiploLabel). Sortowanie podtytulu po bajtach, nie localeCompare('pl'). Opisane w BLOKADACH 4 raportu 22.

## ZAKRES I ALLOWLISTA

- Zmienione pliki kodu (Rust) sa w rust-port/engine/src/domain/ oraz w rust-port/engine/tests/. Brak zmian w gra/, WERSJE.md, parity-v2, work_tax.rs (potwierdzone git diff --name-only).
- Istniejace testy zmienione: tests/p6_cred_wojna.rs, tests/p6_credibility.rs — uzasadnienie web w ustaleniu zgodnosci (P4 nie jest zerowany przez hamulec).
- Pliki raportow w dyspozycje/autobot/runs/R-CLAUDE-D6-WOJNA-HAMULEC-20261223/ — w allowliscie.
- git diff --check (20d43dc1..4e7d7b93): czysto.
- rustfmt --check --edition 2021 na 9 zmienionych plikach Rust: 0 roznic.

## TESTY (wlasny swiezy worktree, detach na 4e7d7b93)

- `cargo test --no-fail-fast` (engine, CARGO_TARGET_DIR w scratchpad): EXIT 0, passed=4852, failed=0, ignored=2, 603 binarki. `edge_tax_for_work_amount_bitexact` ok.
- `cargo test --test p6_wojna_hamulec`: 2 passed (k4, k5).
- K4 z `--nocapture`: `POMIAR K4 ziarno=42 tury=40 zapisy_wojny=4 relacje_war=4 pary={(1, 9), (2, 9), (9, 16), (9, 23)}`.
- `cargo test --test p6_cred_wojna`: 7 passed. `--test p6_credibility`: 15 passed.
- `cargo test --lib -- brake_war war_pipeline_advance_tests`: 22 passed; `brake_war_advance_tests`: 16 passed (w tym karta, sojusze, R1/R2, blokada pokoju, gracz silniejszy, K6).
- K1 na bazie: nowy plik tests/p6_wojna_hamulec.rs skopiowany do worktree 20d43dc1: 0 passed, 2 failed (k4 przy asercji zapisow, playable: linia 137; k5 przy warunku wstepnym, linia 164). Czerwony zgodnie z K1.
- `cargo clippy --all-targets -- -D warnings`: EXIT 0.
- NIE wykonane: pelny przebieg bazy 20d43dc1 do porownania liczby testow (ok. 50 min; commit nie ma zadnych porazek, wiec nie wplywa na werdykt). Operator r4 tez go nie wykonal.
- Katalog .target (CARGO_TARGET_DIR) i worktrees ewaluacyjne usuniete po bramkach.

## BLOKADY

- Ustalenie 1 blokuje PASS (K2).
- Ustalenie 2 wymaga decyzji: poprawka albo jawne odstepstwo z linia web.
- Pozostale luki z raportu 22 (wezwanie gracza bez magazynu, clearTruceEndOffer tylko w meta, tempo wiarygodnosci dla par z graczem, pruneTributeNegotiationsBetween i pruneInvalidNegotiations bez magazynu negocjacji, moc obiektywna liczona raz na poczatku fazy, UI) zgodnie z naglowkiem brake_war_effects.rs. Uwaga: na liscie NIE zaimplementowane brak wpisu o karcie dolaczenia sojusznika (ustalenie 1).

RUNDY: 4/5 (bez LIMIT-5-EXCEEDED). Po tym werdykcie zostaje runda 5/5; kolejny FAIL oznacza LIMIT-5-EXCEEDED.
NASTEPNY KROK: Operator, runda 5 (ten sam ID, galaz claude-wip/d6-wojna-hamulec): usunac ustalenie 1 (karta dolaczenia sojusznika w kolejnosci web, test przez advance_turn), rozstrzygnac ustalenie 2 (poprawka albo jawne odstepstwo), dopisac decyzje K5 z ustalenia 4. Potem Evaluator r5 i Final Control. Bez integracji i deployu.
DEPLOY/PUSH: NIE WYKONANO

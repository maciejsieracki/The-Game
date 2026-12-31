STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ROZWIAZANIE-JEDNOSTKI-20261231 (pozycja 77 D6)
GOAL: Obrona runda 2: odpowiedź na zarzuty 1-5 Evaluatora z 15-evaluator-r2.md. Naprawa zarzutów 3, 4, 5 (kod, testy, dokumentacja). Zarzuty 1 i 2 zależą od decyzji właściciela i nie są rozstrzygane w kodzie. GOAL tematu NIE jest zamknięty jako pełny: zwrot 100% surowców werbunku (stockPaid) pozostaje lukę do decyzji właściciela.
ZMIANY/COMMIT: commit w gałęzi claude-wip/d6-rozwiazanie (worktree tematu), wiadomość po polsku, git add konkretnych plików (bez git add -A). Pliki:
  - rust-port/engine/src/domain/unit_disband/mod.rs: `epoka` -> `epoch` (linie 89, 92, 99, 228, 235; `grep -rn epoka` na pliku i testach daje 0 trafień); dopisek `// i18n-allow: fixture data from the game catalogue` przy `Some("Wojownik")` (linia 229); nagłówek linia 2 zakres `main.ts:7327-7388`.
  - rust-port/engine/src/domain/playable.rs: linia 2307 zakres `main.ts:7327-7388` (dotąd samo `main.ts:7327`).
  - rust-port/engine/tests/p6_rozwiazanie_disband.rs: linia 2 zakres `main.ts:7327-7388`; test `bridge_adapters_share_the_disband_contract`: migawki `civ_before` i `mock_before` pobrane przed wywołaniem `execute(unknown)` (linie 166-167), asercje po wywołaniu (linie 172-173).
  Kod gry, gra/, WERSJE.md, client/src, mapgen, renderer, DTO klatki: nietknięte. Nic poza trzema plikami nie zmieniono.

TESTY (worktree tematu, CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0, cargo +1.100.1; katalog .target usunięty po bramkach):
  - cargo fmt --check (rust-port/engine): rc=0.
  - cargo test --locked --lib unit_disband: 4 passed, 0 failed.
  - cargo test --locked --test suite_g09 p6_rozwiazanie_disband: 43 passed, 0 failed (plik p6_rozwiazanie_disband.rs jest włączony przez suite_g09, nie jako osobny target).
  - cargo test --locked --test bridge_contract: 66 passed, 0 failed.
  - cargo clippy --locked -p civ-engine --all-targets -- -D warnings: rc=0.
  - node tools/i18n/check-new-code-en.mjs --base 1e338101cb: 0 blokujących trafień, 6 ostrzeżeń (ID tematu „JEDNOSTK” w komentarzach, bez zmian), exit 0.
  - git diff --check: rc=0.
  - Nie uruchamiano ponownie pełnego cargo test engine ani frontu: zmiany są wyłącznie nazwą lokalnej zmiennej w module testowym/produkcyjnym, komentarzem, zakresem w dokumentacji i kolejnością migawki w teście. Pełny bieg zostaje do Evaluatora/Final Control.

ODPOWIEDZI NA ZARZUTY:

1. DO DECYZJI CZŁOWIEKA — zakres GOAL (zwrot 100% stockPaid przy werbunku). Wytwór tego nie rozstrzyga: port nie zapisuje stockPaid (ai_turn_purchase.rs:25-26 „not ported”, cytat wg zarzutu Evaluatora; nie zmieniano). Luka jest jawnie opisana w nagłówku rust-port/engine/src/domain/unit_disband/mod.rs:15-17 („stock refund ... refunds nothing”) i w 14-operator-r2.md (L1). Zrobiono tylko to, co wymagał zarzut: GOAL w raporcie 14 mówi o zakresie częściowym jako otwartej decyzji właściciela, a ten raport nie pisze „GOAL spełniony”. Właściciel wybiera: (a) rozszerzyć temat o zapis stockPaid przy werbunku (poza allowlistą, D6-29), albo (b) zawęzić GOAL i status do częściowego z wpisem w rejestrze orkiestratora. Do tej decyzji temat nie jest zamknięty.

2. DO DECYZJI CZŁOWIEKA — guard bitwy oblężenia. Guard jest w rust-port/engine/src/domain/unit_disband/mod.rs:75-82 (`refuse_during_siege_battle`), wywołany w rust-port/engine/src/domain/playable.rs:2312 (`PlayableGame::disband_unit`). Test odmowy: mod.rs, `disband_refused_during_siege_battle_leaves_state_unchanged` (linia 369), zielony (4/4 w unit_disband). Odchylenie od webu (main.ts:7327-7388 nie ma tego warunku) jest opisane w nagłówku mod.rs:20-22. Wybór (a) utrzymać guard jako zapisane odchylenie albo (b) usunąć guard i obsłużyć ActiveSiegeBattle przy usuwaniu jednostki, należy do właściciela. Nie rozstrzygnięto w kodzie.

3. PRZYJMUJĘ — identyfikator `epoka` zmieniono na `epoch` we wszystkich miejscach w unit_disband/mod.rs (dowód: `grep -rn epoka rust-port/engine/src/domain/unit_disband/ rust-port/engine/tests/p6_rozwiazanie_disband.rs` — 0 trafień, rc=1; `epoch` w liniach 89, 92, 99, 228, 235). Fixture `Some("Wojownik")` ma teraz dopisek `// i18n-allow: fixture data from the game catalogue` (linia 229). Uwaga do numerów linii zarzutu: Evaluator podał linie 124, 127, 134, 263, 264; w pliku z commita 7775d456c6 te identyfikatory są w liniach 89-235, a `Wojownik` w linii 229, nie 264.

4. PRZYJMUJĘ — tautologia usunięta. Migawki `civ_before` i `mock_before` pobrane przed `civ.execute(unknown.clone())` (tests/p6_rozwiazanie_disband.rs:166-167); asercje stanu po wywołaniu dla obu adapterów (linie 172-173) z komunikatami „state is unchanged”. Test `bridge_adapters_share_the_disband_contract` zielony (43/43 w suite_g09 p6_rozwiazanie_disband). Test cudzej jednostki bez zmian.

5. PRZYJMUJĘ — zakres poprawiony na 7327-7388 w trzech plikach: unit_disband/mod.rs:2, tests/p6_rozwiazanie_disband.rs:2 oraz playable.rs:2307. Uwaga do cytatu: zarzut wskazuje playable.rs:2305 z zakresem 7327-7392, a w pliku było tam tylko `main.ts:7327` (bez końca zakresu); linia to 2307. Zakres dopisano, żeby był spójny z pozostałymi plikami. Koniec funkcji webu sprawdzony: `git show 07d2fbd72:gra/src/main.ts` — linia 7388 to `    }` zamykające `disbandPlayerUnit`.

BLOKADY: zarzuty 1 i 2 wymagają decyzji właściciela (DECYZJA WŁAŚCICIELA w 14-operator-r2.md L1 i L5). Bez nich temat nie może dostać READY_FOR_DEPLOY. Poza tematem (orkiestrator, nie w allowliście tego tematu): wpis rejestru dla luki stockPaid (zależność D6-29), decyzja o allowliście dla domain/mod.rs i tests/bridge_contract.rs (L6, L7 w raporcie 14).
RUNDY: 2/10 (obrona runda 2; kolejna ocena: Evaluator, potem Final Control)
NASTĘPNY KROK: Evaluator (runda 3) ocenia commit obrony; właściciel rozstrzyga zarzut 1 (zakres GOAL) i zarzut 2 (guard bitwy); potem Final Control i integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

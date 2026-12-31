STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ROZWIAZANIE-JEDNOSTKI-20261231 (pozycja 77 D6)
GOAL: Obrona rundy 1 wobec zarzutów Evaluatora (11-evaluator-r1.md) względem commita 152843d99de59c70a9792602b1171687fa23a1b1. Pin web 07d2fbd72. Bez zmiany GOAL i bez zmiany allowlisty; decyzje orkiestratora oznaczone wprost.
ZMIANY/COMMIT: commit tematu z allowlistą tej rundy (git add konkretnych plików, bez git add -A):
  - rust-port/engine/src/domain/playable.rs: dopisana dokumentacja odchylenia w `PlayableGame::disband_unit` (linie 2307-2312) oraz test `siege_battle_exit_tests::rozwiazanie_w_trakcie_bitwy_oblezenia_odmowa_bez_zmiany_stanu` (linie 5157-5172). Kod guardu bez zmian.
  - rust-port/engine/src/domain/unit_disband/mod.rs: nowy punkt w sekcji luk nagłówka (linie 20-23): guard bitwy oblężenia jako świadome odchylenie od webu.
  - src-tauri/frontend-v2/src/controller/bridgeTypes.typetest.ts: alias `_TwentySixKinds` przemianowany na `_TwentySevenKinds` (linia 118); wartość 27 bez zmian.
  - dyspozycje/autobot/runs/R-CLAUDE-D6-ROZWIAZANIE-JEDNOSTKI-20261231/00-dispatch.md: usunięty pusty wiersz końcowy.
  - dyspozycje/autobot/runs/R-CLAUDE-D6-ROZWIAZANIE-JEDNOSTKI-20261231/12-obrona-r1.md: ten raport.
  SHA: commit tego etapu to HEAD gałęzi claude-wip/d6-rozwiazanie (pole commit w wyniku etapu). Poza allowlistą tej rundy nic nie zmieniono; gra/, WERSJE.md i pliki client nietknięte.

ODPOWIEDZI NA ZARZUTY:
1. DO DECYZJI CZŁOWIEKA — Obrona nie zmienia GOAL ani statusu tematu. Stan faktyczny: port nie zapisuje stockPaid per jednostka; dowód: rust-port/engine/src/domain/ai_turn_purchase.rs:26 ("The `stockPaid` bookkeeping on the spawned unit (web `main.ts` ~39870) is not ported") oraz unit_disband/mod.rs:15-17 (luka jawnie opisana). Zwrot surowców w porcie = 0, czyli GOAL "100% zwrotu surowców werbunku" nie jest spełniony. Naprawa wymagałaby zapisu stockPaid w ścieżce zakupu AI/rekrutacji, czyli zmiany poza allowlistą tematu (D6-29). Decyzja orkiestratora: (a) rozszerzyć temat o stockPaid, albo (b) jawnie zmienić GOAL na częściowy przed Final Control.
2. PRZYJMUJĘ — wybrano opcję "zostawić guard i opisać jako lukę/odchylenie". Dowody: playable.rs:2307-2312 (doc disband_unit: "Deliberate divergence from web (no guard there)"); unit_disband/mod.rs:20-23 (nowy punkt luk); test playable.rs:5157-5172 `rozwiazanie_w_trakcie_bitwy_oblezenia_odmowa_bez_zmiany_stanu` — start_siege_storm(CITY, 7001), disband_unit(7002) zwraca `SiegeBattleInProgress { city_id: CITY }`, `g.state == before`. Uzasadnienie: ActiveSiegeBattle (src/domain/siege_battle_apply.rs:609-620) trzyma `anchor_unit_id` oraz `atk_roster`/`def_roster`; usunięcie jednostki w trakcie bitwy zostawiłoby je bez jednostki w stanie gry. To jest decyzja projektowa: orkiestrator może zamiast tego usunąć guard, wtedy test trzeba usunąć i zmienić dokumentację.
3. PRZYJMUJĘ (częściowo) — korekta: K4 jest CZĘŚCIOWE, nie "typy frontu zgodne". Lista RUST_COMMAND_KINDS ma 27 pozycji (bridgeTypes.typetest.ts:98-116), EngineCommand ma 40 wariantów (tests/bridge_contract.rs COMMAND_KINDS [40]). Przemianowano alias na zgodny z liczbą: `_TwentySevenKinds` (bridgeTypes.typetest.ts:118); grep po `_TwentySixKinds` w repo: brak innych odwołań. Typecheck NIE uruchomiono (brak npm ci), więc zgodność typów frontu pozostaje niepotwierdzona. Rozbieżność 27 vs 40 jest sprzed commita (26 vs 39) i wymaga osobnego tematu na uzupełnienie union TS.
4. DO DECYZJI CZŁOWIEKA — bez zmiany kodu. Dowód: tools/i18n/check-new-code-en.mjs --base 1e338101cb z raportu Evaluatora: 0 blokujących, 6 ostrzeżeń, exit 0. Pełne ID tematu jest wymagane przez proces (CLAUDE.md, "Każdy temat ma pełne ID"), więc zmiana tokenu w komentarzach byłaby sprzeczna z procesem. Pozostawienie ostrzeżeń to świadoma decyzja, która wymaga akceptacji właściciela/orkiestratora.
5. DO DECYZJI CZŁOWIEKA — allowlista: domain/mod.rs (+1 linia rejestracji modułu) i tests/bridge_contract.rs (COMMAND_KINDS 39->40) są poza allowlistą, zgłoszone przez Operatora. playable.rs zawiera guard i wywołanie (playable.rs:2307-2313), a nie tylko wywołanie; ta logika musi zostać (guard ma dostęp do prywatnego pola siege_battle). Akceptacja tych odchyleń należy do orkiestratora przy integracji albo do zawężenia allowlisty w kolejnej rundzie.
6. PRZYJMUJĘ — usunięty pusty wiersz końcowy w 00-dispatch.md. Dowód: `git diff --check -- .../00-dispatch.md` rc=0; plik kończy się wierszem "... push robi to tylko z --pelne.\n" (bajt końcowy \n, bez pustej linii).

BLOKADY: decyzje orkiestratora w pkt 1 (zakres GOAL), 4 i 5. Techniczne blokady brak. Typecheck frontu nie był uruchomiony (wymaga npm ci w src-tauri/frontend-v2 własnego worktree).

TESTY:
  - `CARGO_TARGET_DIR=.../d6-rozwiazanie/.target cargo +1.100.1 test --locked --lib -- siege_battle_exit_tests::rozwiazanie unit_disband`: 4 passed, 0 failed (w tym nowy test odmowy w bitwie oblężenia i 3 testy unit_disband).
  - `cargo +1.100.1 test --locked --test suite_g09 p6_rozwiazanie_disband::`: 42 passed, 0 failed.
  - `cargo +1.100.1 fmt --check`: rc=0.
  - `git diff --check`: rc=0 (po commicie: czysto).
  - NIE SPRAWDZONO w tej rundzie: typecheck i harness frontu (npm ci nie uruchomiono), pełny cargo test engine, clippy, testy klienta, bramki-przed-push. Wyniki Operatora dla tych bramek nie są tu powtarzane.
  - Po bramkach usunięto katalog CARGO_TARGET_DIR (.target).

RUNDY: 1/10 (obrona rundy 1); kolejny krok: ponowna ocena Evaluatora.
NASTĘPNY KROK: orkiestrator rozstrzyga pkt 1, 4, 5; następnie Evaluator ponownie ocenia commit obrony przed Final Control.
DEPLOY/PUSH: NIE WYKONANO

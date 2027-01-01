STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WIOSKI-NAGRODY-20270101 (D6-111)
GOAL: Obrona rundy 5: odpowiedź na zarzuty 1-4 Evaluatora (27-evaluator-r5.md) i ich naprawa na commicie a57657f062. Zakres bez zmian (zawężenie z dopisku D6 po r4). Nie integrować, nie pushować, nie mergować, nie tworzyć PR.
ZMIANY/COMMIT: gałąź claude-wip/d6-wioski, worktree tematu, commit a57657f062111bc31ad472ec13f5d37a74114e44, baza f5ad18aeeec31b799a3360d2bfd67ba78cb77395.
  Allowlista commitu (jawnie, bez git add -A), 7 plików:
  - rust-port/engine/src/domain/playable_movement.rs (komentarz haku marszu, ok. linii 741-752; zarzut 1; linia 767 komunikat użytkownika bez zmiany, patrz BLOKADY pkt 2)
  - rust-port/engine/src/domain/village_rewards_session.rs (nagłówek modułu, komentarze, asercje testów; zarzuty 2 i 4)
  - rust-port/engine/src/domain/village_rewards.rs (nagłówek, komentarze; zarzut 2)
  - rust-port/engine/src/domain/player_research.rs (komentarze grant_village_science i is_primary_human_owner, w tym zlepione zdanie; zarzut 2)
  - rust-port/engine/src/domain/playable.rs (komentarze haku AI, linie ok. 3326-3327; zarzut 2)
  - rust-port/engine/tests/village_rewards_save_load.rs (nagłówek, komentarze, komunikaty asercji; zarzuty 2 i 3)
  - rust-port/engine/tests/village_rewards_web_vectors.rs (komentarz nagłówka testu portu; zarzut 2)
  Zmiana wyłącznie komentarzy, literałów komunikatów testów i nagłówka. Zero zmian logiki. cargo fmt zastosowany do tych plików (tylko formatowanie asercji wieloliniowych). gra/ nietknięte, src-tauri nietknięte, WERSJE.md nietknięte.
  Niezacommitowane raporty runu (23-, 24-, 26-, 27-evaluator/operator/obrona) pozostają nieśledzone; ten raport też. Decyzja o ich commicie należy do orkiestratora.
TESTY:
  - git diff --check: czysto.
  - cargo fmt -- --check: EXIT 0 (przed poprawką fmt: diff tylko w asercjach wieloliniowych, zastosowany cargo fmt).
  - cargo clippy -j 2 --lib --tests -- -D warnings: EXIT 0 (log: /tmp/claude-0/s/681008379446/scratchpad/d6-r5-obrona/logs/clippy.log).
  - cargo test -j 2 --lib village_rewards: 11 passed, 0 failed, EXIT 0.
  - cargo test -j 2 --test village_rewards_save_load: 36 passed, 0 failed, EXIT 0.
  - cargo test -j 2 --test suite_g06 (zawiera village_rewards_web_vectors): 527 passed, 0 failed, 1 ignored (ignorowany jak przed zmianą), EXIT 0.
  - Bramka i18n: node tools/i18n/check-new-code-en.mjs --base origin/rust-port-wip/civ3-claude-20261220 --mode error: 0 hit(s), 5 warning(s), EXIT 0 (przed tą rundą: 0 blokad, 5 ostrzeżeń; ostrzeżenia to identyfikatory Jednostka/jednostka i literał "jednostka" klucza wektorów, bez zmiany).
  - Pełnego pakietu cargo test nie powtarzano: zmiany są komentarzami, nagłówkiem i komunikatami asercji; objęte testy powyżej i clippy --all-targets pokrywają zmienione pliki.
  - Mutacje K3 w tej rundzie: nie wykonywano (patrz odpowiedź 3).
  - Uruchomienie aplikacji Tauri: NIE WYKONANO (zakaz w dispatchu). K2 pomiar web: NIE WYKONANO (dopisek D6 nie wymaga).
  - Zamknięte: prywatny CARGO_TARGET_DIR usunięty po bramkach. Worktree tematu nie usunięto.

ODPOWIEDZI NA ZARZUTY:
1. PRZYJMUJĘ — komentarz w rust-port/engine/src/domain/playable_movement.rs:744-745 był nieprawdziwy. Poprawiono na: "As in web: the route is the one trimmed to the stack limit (`move_path`, main.ts:31614-31617), and the hook runs after trimming (main.ts:31643)." Dowód pinu 07d2fbd72 (git show 07d2fbd72:gra/src/main.ts, 31607-31645): main.ts:31613-31615 przypisuje result.movePath = roomPathInstant i result.cost po przycięciu; main.ts:31643 `if (u.ownerId === humanOwnerId) hutCollected = checkVillageRewardsAlongPath(result.movePath);`. Kod portu nie zmieniony (move_path po przycięciu, zgodnie z webem).

2. PRZYJMUJĘ — polskie komentarze nowego kodu przetłumaczone na angielski we wszystkich wskazanych miejscach: village_rewards_session.rs nagłówek modułu (linie 1-26) i komentarze 45, 56, 59, 63, 65, 87, 101-102, 119 (cytat web zostaje), 136, 152, 211, 322-323, 425, 488, 501, 583, 618-619, 652, 719-721; testy w tym samym pliku (komunikaty asercji, nazwa fixtury "Second seat"); village_rewards.rs nagłówek linii 14-17 (w tym "era advance from research (D6-36)"), komentarz 22 ("Reward category"), komentarz 55 (wagi), komentarz sortowania 182, nagłówek 36; player_research.rs linie 378-379, 411-414 (zlepione zdanie naprawione: "adds `amount` to / the owner's research pool and runs `researchStep` at once ... / until the end of the turn)"), 414; playable.rs komentarze haku AI (linie ok. 3326-3327); playable_movement.rs komentarze 744-752; tests/village_rewards_save_load.rs nagłówek i komentarze 110, 119, komunikaty asercji 107-108, 136-140; tests/village_rewards_web_vectors.rs komentarz 430-432.
   Przegląd po poprawce (grep regexem na polskie słowa w dodanych liniach //, ///, //! i literałach w zmienionych plikach) zwraca wyłącznie pozycje wymienione poniżej jako DO DECYZJI / dług. Bramka i18n: 0 blokad.
   Pozostające, jawnie, z uzasadnieniem:
   (a) Identyfikatory i klucze danych, nie komentarze: `VillageRewardKind::Zloto` i `VillageRewardKind::Jednostka` (village_rewards.rs:25, 55, 61, 27, 65; village_rewards_session.rs:192), pole `record.jednostka` z units.json (village_rewards_session.rs:318; serde, dane gry), klucze wektorów web "jednostka"/"zloto" (tests/village_rewards_web_vectors.rs:249, 255), literał "Włócznik" (village_rewards.rs:104, i18n-allow: id typu jednostki z danych). Nazwy lustrzą web `VillageRewardKind` i dane; zmiana nazwy wariantu to osobna, mechaniczna praca, objęta długiem D6-122 I18N-ENGINE-KOMENTARZE. Nie ma ich w liście zarzutu 2.
   (b) Komunikat dla gracza w stanie gry: playable_movement.rs:767 "Nagroda z wioski nie wykonana ({error:?}); wioska pozostaje na mapie." Jest to tekst UI tej samej kategorii co istniejące komunikaty statusu w tym pliku (np. "Marsz przerwany: ..."), pisane po polsku. DO DECYZJI CZŁOWIEKA: czy komunikaty statusu gry zostają w języku gry (polskim), czy przechodzą na angielski. Wytwór tego nie rozstrzyga; nie zmieniono.

3. PRZYJMUJĘ — K3 jest częściowo spełnione i taki jest jego status w tej rundzie. Czerwienienie potwierdzone: mutacja haku marszu gracza (`if false && ...`, playable_movement.rs:748) daje FAILED looted_village_stays_looted (tests/village_rewards_save_load.rs:101-141, zarzut z 26-operator-r5.md TESTY a; potwierdzone przez Evaluatora). Test idzie przez most SaveGame/LoadGame (inna sesja startowa, seed 999), więc ścieżka zapisu i wczytania jest prawdziwa; 36 passed na tym commicie. Nie dowiedziono czerwienienia dla samej trwałości złupienia w serializacji: mutacja map.features/serde nie była wykonana w tej rundzie (brak poprawki zapisu w kodzie, bo map.features jest już serializowane). Status K3: częściowo spełnione; luka: mutacja serializacji złupienia nie wykonana (26-operator-r5.md TESTY c: NIE WYKONANO nadal aktualne).

4. PRZYJMUJĘ — dopisano do nagłówka village_rewards_session.rs:23-25 (nit): "AI hook in the harness without a session (`ai_turn_exec::execute_ai_commands_with`, `run_phase_with`) passes an empty set of explored hexes (the game path passes the real set, `playable.rs`): only the spawn-hex choice of the AI reward is affected (explicit gap, 22-operator-r4.md item 8)." Dowód: ai_turn_exec.rs:663 (`execute_ai_commands_inner(..., &HashSet::new())`), :768 i :785 (`run_phase_body(..., &HashSet::new())`); ścieżka gry przekazuje odkryte heksy: playable.rs (explored_ai z fog.explored_by_human). Numery linii Evaluatora (668-670, 779-780) odpowiadają starszemu układowi; w HEAD są wyżej podane.

RUNDY: 5/10 (obrona rundy 5; operator r5 = 5/10, evaluator r5 = 5/10)
NASTĘPNY KROK: Evaluator rundy 5 ponownie tylko dla zmienionych linii (commit a57657f062) albo Final Control. Decyzje dla orkiestratora: (1) komunikat gry w playable_movement.rs:767 po polsku czy po angielsku; (2) identyfikatory Zloto/Jednostka do D6-122; (3) K3 serializacja: czy wymagana mutacja zapisu przed READY, czy status "częściowo" jest akceptowalny; (4) decyzja o commicie raportów runu (nieśledzone 23-, 24-, 26-, 27-, 28-).
DEPLOY/PUSH: NIE WYKONANO

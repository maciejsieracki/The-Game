STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WIOSKI-NAGRODY-20270101 (D6-111)
GOAL: Ocena rundy 5 (Evaluator) na commicie f5ad18aeee, zakres zawężony dopiskiem D6 po r4 (AI G5, gracz, zapis/wczytanie, nagrody). Nie poprawiam kodu, nie commituję, nie pushuję.
ZMIANY/COMMIT: ocenione f5ad18aeee (gałąź claude-wip/d6-wioski). Baza wg dispatchu 72f2815d74 (wip z D5-154): 26 plików zmienionych, wszystkie w allowliście (szczegóły niżej). Worktree oceniającego usunięty, .target usunięty.
  Zakres diffu względem 72f2815d74 (przeczytany cały diff kodu):
  - rust-port/engine/src/domain/: ai_turn_exec.rs, playable.rs, playable_movement.rs, mod.rs, player_research.rs, village_rewards.rs (nowy), village_rewards_session.rs (nowy) — w allowliście (src/**, bez mapgen i render_frame).
  - rust-port/engine/tests/: village_rewards_save_load.rs (nowy), village_rewards_web_vectors.rs, suites/README.md, 4 fixtury JSON (tylko tekst flagi villageRewardsEnabled) — w allowliście (tests/**).
  - rust-port/engine/Cargo.toml (wpis [[test]] village_rewards_save_load, generowany) — w allowliście.
  - dyspozycje/autobot/runs/R-CLAUDE-D6-WIOSKI-NAGRODY-20270101/ — katalog runu.
  Poza allowlistą: brak. Brak zmian w gra/, bridge.rs, mapgen, render_frame, src-tauri, WERSJE.md. git diff --check: czysto.
  Zmiany rundy 5 (f5ad18aeee, diff przeczytany): tylko komentarze, literały, adnotacje i18n-allow, tekst flagi PARTIAL i fixtury z tym samym tekstem. Brak zmiany logiki.
TESTY (mierzone przeze mnie w świeżym worktree na f5ad18aeee, worktree usunięty):
  - cargo test -j2 --no-fail-fast (civ-engine, pełny pakiet): 53 binaria "test result", passed 6062, failed 0, ignored 10, EXIT 0. Log: /tmp/claude-0/s/681008379446/scratchpad/eval-r5-fulltest2.log
  - cargo clippy --all-targets -- -D warnings: EXIT 0. Log: /tmp/claude-0/s/681008379446/scratchpad/eval-r5-clippy.log
  - cargo test --lib village_rewards: 11 passed, 0 failed.
  - cargo test --test village_rewards_save_load: 36 passed (w tym looted_village_stays_looted_after_save_and_load_through_bridge, ścieżka SaveGame/LoadGame przez most, inna sesja startowa).
  - cargo test --test suite_g06 (włącza village_rewards_web_vectors): 527 passed, 0 failed, w tym 8 testów village_rewards_web_vectors (wektory z uruchomionego kodu web pinu 07d2fbd72, gen.mjs, PIN zgodny).
  - Nie powtarzałem: bramki node (tools/bramki-przed-push.mjs, tools/i18n/check-new-code-en.mjs), mutacji operatora (patrz niżej).
  - Web (K1) sprawdzony czytaniem pinu 07d2fbd72: checkVillageRewardAt main.ts:31794-31974 (kolejność: usunięcie wioski przed nagrodą, roll kategorii przed kwotą, fallback na złoto bez badań / bez miejsca, ruchLeft: 0), villageRewards.ts:79-150 i findVillageRewardSpawnHex 181-228 — zgodne z portem, odchylenia są jawnymi lukami (AI tech jako pula, wykluczenie terytorialne, UI, G6, G7, awans epoki z nauki, hot-seat).
  - Mutacje operatora (26-operator-r5.md, wykonane przez operatora, NIE powtórzone przeze mnie): (a) hak marszu gracza `if false && ...` -> FAILED looted_village_stays_looted; (b) movement = ruch -> FAILED unit_branch_spawns_era_unit_on_free_neighbour. Raportowane jako zrealizowane.
  - Uruchomienie aplikacji Tauri: nie wykonywane (zakaz). Pomiar K2 na webie: nie wykonywany (dopisek D6 tego nie wymaga).
BLOKADY: brak blokad technicznych. Luki zakresu jawne (zgodnie z dopiskiem D6 po r4): G6 zwiadowca, G7 marsz końca tury, awans epoki z nauki (D6-36), hot-seat (D6-33), wykluczenie terytorialne, komunikat UI, pula nauki AI, hook AI w harnessie bez sesji.
RUNDY: 5/10
NASTĘPNY KROK: Obrona rundy 5 usuwa ustalenia 1-3 (dokumentacja i dowód/jawny status K3), potem Evaluator ponownie tylko dla zmienionych linii albo Final Control. Nie integrować, nie pushować, nie mergować, nie tworzyć PR.
DEPLOY/PUSH: NIE WYKONANO

USTALENIA (do naprawy; żadne nie zmienia zachowania kodu):

1. playable_movement.rs:744-745 — komentarz twierdzi, że "web G4 uzywa trasy przed przycieciem", a port używa trasy po przycięciu. To jest nieprawda dla pinu: web przycina trasę przed hakiem nagród. main.ts:31607-31614 (instant) i 31518-31525 (animowany) przypisują `result.movePath = roomPath...` PRZED hakiem `checkVillageRewardsAlongPath(result.movePath)` w main.ts:31643; G7 (main.ts:43644) używa anim.pathHexes, czyli również trasy przyciętej. Port (move_path po przycięciu, playable_movement.rs:722-726) ZGADZA SIĘ z webem. Oczekiwana poprawka: przepisać komentarz na "jak web: trasa po przycięciu do limitu stosu (main.ts:31614-31625), hak po przycięciu (main.ts:31643)". Bez zmiany kodu. Zapobiega to błędnej "naprawie" w przyszłości.

2. Zobowiązanie "komentarze i literały nowego kodu po angielsku" (subject f5ad18aeee oraz 26-operator-r5.md: "w plikach modułu nie ma już polskich komentarzy wykrywanych przez bramkę") nie jest spełnione: bramka i18n jest heurystyczna i przepuszcza polski tekst. Nadal po polsku, przykłady:
   - village_rewards_session.rs:1-23 (nagłówek modułu, w tym "Pure functions ... sa w", "Bledy nagrody", "Known gaps" + polskie zdania),
   - village_rewards_session.rs:45-46 (strumień losowań, "pochodny od ziarna"), :56, :59, :82, :87, :101-102, :119, :136, :211, :322-323, :488, :501, :618, :652, :720-721 (komentarze w testach, np. "Sciezka save_json"),
   - village_rewards.rs:14-17 (nagłówek: "(G7, w porcie wykonywany jest tylko pierwszy odcinek ...), awans epoki z nauki (D6-36), hot-seat"), :22, :30,
   - player_research.rs:378-380 i 411-414 — tu dodatkowo zdanie zlepione z dwóch języków: "dolicza `amount` do / into the owner's research pool and runs ..." oraz "na koniec tury" w środku angielskiego zdania.
   Oczekiwana poprawka: przetłumaczyć wymienione komentarze na angielski (łącznie z naprawą zlepionego zdania w player_research.rs:411-414), albo zmienić subject i raport na prawdziwy stan ("bramka i18n zielona, komentarze częściowo po polsku"). Sprawdzenie: grep regexem na polskie słowa w liniach `//` zmienionych plików.

3. K3, dowód czerwienienia tylko częściowy. Dispatch wymaga "testy czerwienieją przed poprawką". Operator wykazał czerwienienie testu zapisu/wczytania mutacją haku marszu (FAILED looted_village_stays_looted), ale NIE mutacją samej trwałości złupienia w serializacji (26-operator-r5.md, TESTY c: NIE WYKONANO). Poprawka w kodzie nie była potrzebna (map.features już są serializowane), więc ta część kryterium nie jest do spełnienia w sensie "poprawki zapisu". Oczekiwana poprawka: w raporcie Obrony jawnie zapisać K3 jako "częściowo: czerwienienie potwierdzone dla haku marszu; dla serializacji nie dowiedzione (brak poprawki zapisu)", albo wykonać i zapisać mutację serializacji (np. pominięcie flagi village w map.features przy SaveGame) z wynikiem FAILED. Dotyczy: tests/village_rewards_save_load.rs:101-141, 22-operator-r4 sekcja K3.

4. Luka niewpisana do listy luk: ai_turn_exec.rs, funkcje execute_ai_commands_with (ok. linia 668-670) i run_phase_with (ok. 779-780) przekazują PUSTY zbiór odkrytych heksów do haku AI. Dotyczy tylko wyboru heksu spawnu jednostki-nagrody AI w harnessie bez sesji (gra przekazuje odkryte heksy przez advance_turn, playable.rs:3322-3330). Jest to opisane tylko w 22-operator-r4.md (pozycja 8), a nie w nagłówku village_rewards_session.rs:16-22 ani w stringu PARTIAL (playable.rs:510). Oczekiwana poprawka: dopisać tę pozycję do listy luk w nagłówku modułu (nit).

Co zweryfikowane i zgodne (krótko):
- Kolejność losowań jak web: roll kategorii -> (dla złota/fallbacku) roll kwoty; spawn liczony przed losowaniem (web main.ts:31823-31833 analogicznie).
- Wykluczenie jednostki: gałąź martwa zgodnie z luką (stan bez właściciela heksu), nie wpływa na wynik.
- Wioska usuwana przed nagrodą i cofana przy Err (port-only, bezpieczne), drugie miejsce ludzkie nie zbiera (guard w check_village_reward_at i haku).
- Zapis/wczytanie: złupiona wioska nie wraca (test przez most, inna sesja startowa).
- Allowlista i brak zmian w gra/: potwierdzone.

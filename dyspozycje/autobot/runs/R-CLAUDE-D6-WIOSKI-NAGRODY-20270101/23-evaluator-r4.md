STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WIOSKI-NAGRODY-20270101 (D6-111)
GOAL: Port wykonuje nagrody z wiosek 1:1 jak web (pin 07d2fbd72), zakres zawężony dopiskiem D6 po rundzie 4 (marsz gracza, AI, zapis/wczytanie, nagrody; zwiadowca, G7 i awans epoki poza tematem jako jawne luki).
ZMIANY/COMMIT: ocenione b229531ede (gałąź claude-wip/d6-wioski), baza 72f2815d74. Diff względem bazy: 22 pliki, +1818/-21. Wszystkie zmiany kodu w allowliście dispatchu (rust-port/engine/src/domain/{ai_turn_exec,playable,playable_movement,player_research,mod,village_rewards,village_rewards_session}.rs, rust-port/engine/tests/{village_rewards_save_load.rs,village_rewards_web_vectors.rs,suites/README.md}, rust-port/engine/Cargo.toml). bridge.rs, mapgen, render_frame, gra/, src-tauri nietknięte. git diff --check czysto. Pliki raportów runu (00..22) są w diffie jako historia procesu, poza kodem.
TESTY (pomiar własny w świeżym worktree na b229531ede, usunięty po badaniu):
  - cargo test --lib village_rewards: 10 passed, 0 failed, EXIT 0.
  - cargo test --test village_rewards_save_load: 36 passed, 0 failed (w tym looted_village_stays_looted_after_save_and_load_through_bridge).
  - Mutacja (wyłączony hak marszu gracza w playable_movement.rs, `if false && ...`): looted_village_stays_looted_after_save_and_load_through_bridge CZERWIENIEJE (panic tests/village_rewards_save_load.rs:107, pierwsza asercja zlupienia). Test jest wrażliwy na hak. Mutacja nie obejmuje ścieżki zapisu; zapis mapy jest sprzed tej rundy (brak poprawki do czerwienienia po stronie serde).
  - village_rewards_web_vectors: test NIE jest zarejestrowany w Cargo.toml (autotests=false), ale jest włączony przez tests/suites/g06.rs (#[path]). W logu operatora (/tmp/claude-0/s/681008379446/scratchpad/d6-wioski-fulltest-r4b.log) widoczne testy village_rewards_web_vectors::*, w tym port_functions_match_web_vectors w suite_g06 (nie powtarzałem całego pakietu; tymczasowo zarejestrowałem cel w moim worktree i 8/8 przeszło, po czym worktree usunąłem).
  - Pełny pakiet cargo test (operator, log d6-wioski-fulltest-r4b.log): 53 wyniki "test result: ok", EXIT=0, 6061 passed wg raportu operatora. Nie powtarzałem pełnego pakietu.
  - Nie wykonano: uruchomienie aplikacji Tauri (zakaz), pomiar web K2 (dopisek D6 go nie wymaga).

USTALENIA:

1. Jednostka-nagroda dostaje pełny ruch w turze pojawienia się; web ma ruchLeft: 0. Plik:linia: rust-port/engine/src/domain/village_rewards_session.rs:295 (`movement: ruch,` oraz `movement_max: ruch` w :296, ruch z :286). Web pin 07d2fbd72 gra/src/main.ts:31935 (`ruch,` i `ruchLeft: 0,` przy units.push jednostki-nagrody, :31926-31936). Skutek: jednostka nagrody gracza i AI może od razu iść w tej samej turze, w web nie może do odświeżenia ruchu w następnej turze. Oczekiwana poprawka: ustawić movement na 0 przy spawnie (zachować movement_max = ruch), dodać test asercji movement == 0 po spawnie i weryfikację, że w następnej turze ruch wraca do pełnej wartości. Wiersz K1 „jednostka, units.push: OK" w 22-operator-r4.md jest przez to nieprawdziwy. Wada w zakresie tematu (K1, jednostka), więc defenseNeeded=true.

2. Tekst NOT_IMPLEMENTED nie mówi prawdy o tym, czego brakuje. Plik:linia: rust-port/engine/src/domain/playable.rs:510 (`"villageRewardsEnabled:NOT_IMPLEMENTED"`) przy :502 `village_rewards_enabled: true` (ustawienie istniejące przed tą rundą). Dopisek D6 po r4 dopuszcza pozostawienie NOT_IMPLEMENTED tylko, jeśli jego tekst mówi prawdę o tym, czego brakuje. Obecny tekst mówi „nie zaimplementowane", a flaga jest włączona. Oczekiwana poprawka: zastąpić wpis wariantem opisującym luki, np. "villageRewards:PARTIAL (zwiadowca G6, marsz konca tury G7, hot-seat, wykluczenie terytorialne, awans epoki z nauki, komunikat UI)", albo usunąć wpis z listy po zaakceptowaniu luk w zakresie. Decyzja o wariancie należy do orkiestratora, ale obecny stan jest niespójny.

3. Zepsute komentarze w nowym kodzie (nit). Plik:linia:
   - rust-port/engine/src/domain/ai_turn_exec.rs:555-557: dwa zdania wymieszane (polski/angielski), wiersz 557 zaczyna się od urwanego fragmentu „miejsca), a gdyby wystapil, sesja cofnelaby zdjecie wioski." Oczekiwana poprawka: jeden spójny komentarz, np. „An error is impossible for AI (the science step applies only to the primary seat); if it happened, the session would roll back the village removal, so the discarded result is safe."
   - rust-port/engine/src/domain/village_rewards.rs:47-48: doc funkcji `pick_village_reward` rozbity, drugi wiersz „proporcjonalnie (50:30 -> 0.625 / 0.375)." bez początku. Oczekiwana poprawka: połączyć w jedno zdanie.
   - rust-port/engine/src/domain/village_rewards_session.rs:17-19: lista luk urwana w połowie („wykluczenia), komunikat/zdarzenie..."). Oczekiwana poprawka: przepisać listę luk jako jeden spójny akapit.
   Raport operatora r4 mówi, że komentarze nowego kodu są po angielsku; w diffie jest ok. 47 dodanych linii z polskim tekstem (mieszany styl bilingualny). Bramka i18n-kod-en przechodzi wg operatora, więc to nie jest łamanie bramki, tylko niezgodność opisu z kodem.

4. Dokumentacja modułu i testów nieaktualna (nit). village_rewards_web_vectors.rs, nagłówek (linie ~15-43) nadal mówi, że „port does NOT check" i że funkcje nie są podpięte, a w linii ~41-44 odwołuje się do „Planned for round 2" dla G10. Port_functions_match_web_vectors już istnieje. Oczekiwana poprawka: zaktualizować nagłówek. Nagłówek village_rewards_session.rs:16 i komentarz w ai_turn_exec.rs nie wskazują, że `explored` w harnessie (run_ai_phase_after_research bez sesji) jest pusty; to już jest luka 8 z raportu operatora, opisana w 22-operator-r4.md.

5. Ustalenia zgodne z dopiskiem, bez zastrzeżeń (dla porządku):
   - Kolejność losowań (kategoria, potem kwota lub jednostka; id jednostki poza kryterium) zgodna z web: village_rewards_session.rs:158 (pick), :160/:172/:204 (grant_gold po pick), web main.ts:31853, :31811-31819.
   - Bramka drugiego miejsca ludzkiego: village_rewards_session.rs:103 (guard przed zmianą stanu i przed losowaniem) i playable_movement.rs:744-760. Test check_village_reward_at_refuses_secondary_human_seat zielony.
   - Wykluczenie terytorialne, hot-seat, komunikat UI, G6, G7, awans epoki z nauki: zadeklarowane jako luki z plikiem i linią w 22-operator-r4.md i w nagłówkach modułów. Zgodne z zawężeniem.
   - AI: exec_move (ai_turn_exec.rs:554-563) i odkryte heksy glównego miejsca (playable.rs, run_ai_phase_after_research_explored). Pula nauki AI zamiast natychmiastowego runAiResearchForOwner (web main.ts:31908) jest luką 7 i jest jawnie zadeklarowana.

OCENA K1-K4 (zawężony zakres):
  K1 (tabela web -> port): CZĘŚCIOWO. Wiersz jednostki (ustalenie 1) jest błędny. Pozostałe wiersze zakresu są zgodne z kodem. Luki są jawne.
  K2 (sekwencja losowań): SPELNIONE wg dopisku (kolejność decyzji i rozkłady z wektorów; test port_functions_match_web_vectors w suite_g06 przechodzi).
  K3 (zapis i wczytanie): SPELNIONE w zakresie zlupienia przez most (test czerwienieje przy wyłączonym haku, ustalenie mutacji). Usunięcie NOT_IMPLEMENTED: NIE SPELNIONE, patrz ustalenie 2.
  K4 (pełne testy, clippy, bridge_contract, szybkie bramki): SPELNIONE wg raportu operatora (log EXIT=0, 53 wyniki ok). Nie powtórzyłem pełnego pakietu; lib i dwa cele integracyjne potwierdzone przeze mnie.

REKOMENDACJA: FAIL. Wymagana naprawa ustalenia 1 (parytet ruchu jednostki-nagrody z web), ustalenia 2 (tekst flagi lub usunięcie wpisu po decyzji orkiestratora) i komentarzy z ustalenia 3-4. Ustalenie 1 wymaga testu czerwieniejącego przed poprawką (asercja movement == 0 po spawnie). Nie integrować, nie pushować, nie mergować.

NASTĘPNY KROK: Operator rundy 5 na tym samym temacie (ID R-CLAUDE-D6-WIOSKI-NAGRODY-20270101), poprawka ustaleń 1-4 w allowliście, potem Evaluator i Final Control. Decyzja orkiestratora o wariancie tekstu flagi (ustalenie 2).
DEPLOY/PUSH: NIE WYKONANO
RUNDY: 4/10

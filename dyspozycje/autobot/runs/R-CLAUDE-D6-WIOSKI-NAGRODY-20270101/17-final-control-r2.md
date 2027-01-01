STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WIOSKI-NAGRODY-20270101 (D6-111)
GOAL: Port wykonuje nagrody z wiosek 1:1 jak web (pin 07d2fbd72). Ocena rundy 2 wzgledem zarzutow 1-3 i kryteriow konca K1-K4. Temat NIE jest zamkniety.
ZMIANY/COMMIT: brak zmian w kodzie (FC nie commituje). Badany stan: 1c8aa71b2a2607c6bd7e60240c5ac87a2b02bf24 (claude-wip/d6-wioski), baza 72f2815d74. Zakres diffu mieści się w allowliscie: rust-port/engine/src/domain/{mod,playable_movement,player_research,village_rewards,village_rewards_session}.rs, rust-port/engine/tests/village_rewards_web_vectors.rs, katalog runu. gra/ nietkniete. git diff --check: czysto. Worktree weryfikacyjny usuniety, .target usuniety.
TESTY (pomiar FC na 1c8aa71b2a):
- cargo test --lib village_rewards: 8 passed, 0 failed (w tym failed_science_step_keeps_village_on_map, move_unit_over_village_loots_it_and_serde_keeps_it_looted, spawn_search_skips_foreign_city_hex_g10, village_reward_gate_is_primary_human_seat_only).
- cargo test --test suite_g06 village_rewards: 8 passed, 0 failed.
- cargo test --test bridge_contract: 70 passed, 0 failed.
- cargo clippy --lib --tests -- -D warnings: EXIT 0.
- cargo test (pelny civ-engine): NIE ZMIERZONE do konca. Uruchomienie przerwane limitem czasu tla. Wynik operatora (6021 passed, 0 failed, 10 ignored) niepotwierdzony przez FC.
- Nie mierzono: testy czerwienienia mutacyjnego (operator podaje; FC nie powtarzal), pomiar web (K2).

TABELA KRYTERIOW KONCA (K1-K4 z dispatchu i dopiskow rund):
| Kryterium | Pomiar | Wynik |
| K1 tabela web->port (plik:linia na pinie), takze AI i hot-seat; rodzaje bez odpowiednika jako jawne luki | W raporcie operatora r2 (14-operator-r2.md) brak tabeli web->port z plik:linia; sa tylko punktowe luki (G5, G6, hot-seat, awans epoki, komunikat, wykluczenie terytorialne, G10 w gen.mjs). Luki sa jawne, tabeli nie ma. | NIESPELNIONE |
| K2 ta sama sekwencja losowania co web, pomiar uruchomionym kodem web (git archive pinu) | Nie wykonano. Operator potwierdza: brak pomiaru web z wstrzyknietym RNG. Zgodnosc kolejnosci wynika z kodu i testu gold_branch. | NIESPELNIONE (nie zmierzono) |
| K3 zapis/wczytanie: zlupiona wioska nie wraca; testy czerwieniejace przed poprawka; playable.rs ~510 NOT_IMPLEMENTED usuniete | Serde-test move_unit_over_village... przechodzi. Test zapisu przez save_json/load_json nie istnieje. grep: playable.rs:510 "villageRewardsEnabled:NOT_IMPLEMENTED" nadal obecny. | NIESPELNIONE |
| K4 pelne testy silnika, clippy, bridge_contract, szybkie bramki zielone | lib village_rewards 8/8; suite_g06 8/8; bridge_contract 70/70; clippy EXIT 0; pelny civ-engine niezmierzony (przerwany); "szybkie bramki" bez polecenia w dispatchu. | CZESCIOWO: zielone czesciowo, pelny pakiet i szybkie bramki niezmierzone |

Kryteria niemozliwe do zmierzenia w tej rundzie (wymienione osobno): pomiar web K2 wymaga harnessu poza gra/ (decyzja zakresowa, nie blad wykonania); "szybkie bramki" bez zdefiniowanego polecenia w dispatchu.

ODPOWIEDZI NA ZARZUTY: brak odpowiedzi od autora; zgodnie z §3c pkt 2 kazdy zarzut liczy sie jak PRZYJMUJE.

ROZSTRZYGNIECIE ZARZUTOW:

1. NAPRAW (wykonane w rundzie 2, zweryfikowane).
Teza zarzutu byla prawdziwa dla rundy 1. W 1c8aa71b2a: check_village_reward_at (village_rewards_session.rs:91-126) zdejmuje wioske, wywoluje apply_village_reward i przy Err przywraca village i village_population; Err propaguje przez check_village_rewards_along_path (:314-335) do playable_movement.rs:758, gdzie jest zamieniany na komunikat w state.status ("Nagroda z wioski nie wykonana ... wioska pozostaje na mapie"). Bledy pochodza tylko z grant_village_science, ktora jest atomowa (player_research.rs). Test failed_science_step_keeps_village_on_map wymusza Err przez test seam i asercja wioski na mapie przechodzi. Uwaga (nit, nie blokuje): test sprawdza check_village_reward_at, nie sam hak marszu; rollback dla kolejnych heksow po bledzie nie jest testowany (przy Err petla sie konczy, wczesniejsze nagrody zostaja, co jest poprawne).

2. NAPRAW (dostepna sciezka zamknieta bramka; latentne ryzyko pozostaje).
Teza zarzutu o zlym wlascicielu jest prawdziwa dla samej funkcji grant_village_science (hard-coded human_owner_id(), player_research.rs:415-432), ale w kodzie osiagalnym z silnika nie zachodzi: hak playable_movement.rs:748 bramkuje `is_human_owner(state, owner) && is_primary_human_owner(owner)`, wiec check_village_rewards_along_path dostaje tylko glowne miejsce (HUMAN_OWNER_ID). Drugie miejsce ludzkie (hot-seat) nie dostaje nagrod z wiosek; to jest udokumentowana luka (naglowek village_rewards_session.rs:18-23 zgodny z kodem), a nie falszywe przypisanie nauki. Nit (nie blokuje): check_village_reward_at jest publiczna i dla owner != HUMAN_OWNER_ID z is_human=true zaliczylaby nauke na glownym miejscu; test village_reward_gate_is_primary_human_seat_only testuje tylko predykat, nie hak. Zalecenie na runde 3: guard w check_village_reward_at (Err albo NoVillage dla nie-glownego wlasciciela ludzkiego) albo asercja.

3. ODDAL w tej rundzie (nie wada rundy 2, wpis na runde 3).
Teza prawdziwa: village_rewards_session.rs:~ wywolanie should_exclude_unit_reward(..., false) ma wartosc na sztywno; web main.ts:31850 uzywa isVillageRewardUnitMilitary(era) (main.ts:31764). Wartosc jest obojetna dopoki stan nie ma wlasciciela heksu (ma_wlasciciela=false, jak raportuje operator). Zmiana przy wprowadzeniu modelu terytorium, nie w tej rundzie.

OCENA OPERATORA: deklaracje luk i stan K1-K3 w 14-operator-r2.md sa zgodne z kodem (sprawdzone: brak NOT_IMPLEMENTED usunietego, brak tabeli, brak pomiaru web). Operator nie podal falszywej tezy. Temat pozostaje OTWARTY.

DO DECYZJI CZLOWIEKA:
- Czy hot-seat (D6-33), wykluczenie terytorialne (wymaga modelu wlasciciela heksu), awans epoki z nauki oraz komunikat/zdarzenie zostaja w tym temacie, czy ida do osobnych tematow (decyzja zakresowa, operator prosi FC o rozstrzygniecie).
- Czy pomiar K2 (sekwencja RNG na uruchomionym kodzie web) ma byc zrobiony harnessem poza gra/, czy zastapiony testem kolejnosci (wymaga decyzji wlasciciela, nie FC).

DEFENSE/FINDINGS (do rundy 3, zrodlo: ta ocena):
1. K1: dopisac tabele web->port z plik:linia na pinie 07d2fbd72 (AI i hot-seat jawnie), lub zawezic K1 decyzja wlasciciela.
2. K2: pomiar sekwencji losowan web albo decyzja wlasciciela o zastapieniu.
3. K3: test zapisu przez save_json/load_json (integracyjny z #[path]) wykazujacy, ze zlupiona wioska nie wraca; usunac villageRewardsEnabled:NOT_IMPLEMENTED (playable.rs:510) dopiero po podpieciu AI i zwiadowcy albo zmienic kryterium.
4. K4: pelny `cargo test` civ-engine zmierzony do konca (obecny pomiar przerwany limitem); zdefiniowac "szybkie bramki" poleceniem.
5. Nit z zarzutu 2: guard w check_village_reward_at dla nie-glownego wlasciciela ludzkiego + test haka.
6. Zarzut 3 na runde 3: wywolanie should_exclude_unit_reward z isVillageRewardUnitMilitary(era) przy wprowadzeniu modelu terytorium.

NASTEPNY KROK: Operator runda 3 (punkty 1-6 powyzej), potem Evaluator i Final Control. Temat nie jest gotowy do integracji; READY_FOR_DEPLOY niedopuszczalny.
RUNDY: 2/10 (FC ocenia runde 2; temat otwarty)
DEPLOY/PUSH: NIE WYKONANO

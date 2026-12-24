# DISPATCH R-CLAUDE-R3D-D2-BITWA-F-20261223 (dział D2 OKNO, pozycja D2-8)
TEMAT: R-CLAUDE-R3D-D2-BITWA-F-20261223 · RUNDA: 1/5 · DATA: 2026-12-23 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Orkiestrator odblokował pozycję 8 dnia 2026-12-23: D3-3 BITWA-DTO jest na wip, silnik podaje akcje i klatki walki, a okno 3D ich nie odbiera.

## KONTEKST
Żywą bitwę silnik prowadzi tylko dla szturmu miasta (StartSiegeStorm, StepSiegeBattle, SkipSiegeBattle, SetSiegeBattleSpeed, FinishSiegeBattle, AbortSiegeBattle); dane wracają w BridgeResponse.siege_battle (SiegeBattlePayload). Okno: gpu3d/battle.rs (BattleOverlay::sync, push_actions, push_frame, tick, set_speed_idx), runtime.rs (tick_frame, tick_battle, map_input, reload). Dziś te dane giną w src-tauri/src/lib.rs engine_command (okno budzone tylko przy niepustych zdarzeniach), overlay używa PlaybackOpts::default(), a sync(None) przy odświeżeniu mapy zamyka bitwę, bo RenderLayersDto.battle w silniku jest zawsze None. Nikt w porcie nie wysyła też StepSiegeBattle, więc sama walka nie rusza.
Kamera bitwy z klawiatury (D2-29) i zapamiętywanie klawiszy (D2-27) już są.

## NAJPIERW
Stan PRZED: gpu3d --lib, testy frontu. Przeczytaj dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-BITWA-DTO-20261223/10-operator-r1.md („Opis dla D2 poz. 8”) i rust-port/client/tests/r3d_bitwa_dto_playback.rs. Web, pin 07d2fbd72 (tylko git show): gra/src/battle/battleScene.ts:3490-3530 i 3680-3770 (podpięcie i zdjęcie klawiszy, skip, dispose), 9380-9535 (zegar, przewijanie, prędkość), 10865-10950 (V, H, I, P, M), 17400-17440 (Esc, R, spacja) oraz _onKeyManual i _onKeyMergeWounded; gra/src/main.ts:36980 (szturm).

## GOAL
Gdy silnik rozpocznie szturm miasta, okno 3D samo otwiera bitwę, odtwarza ją do końca z akcji i klatek silnika tak jak web i zamyka się po jej zakończeniu, a klawisze bitwy działają jak w web.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Odpowiedź StartSiegeStorm przez prawdziwe engine_command (albo tę samą funkcję, którą ono woła) otwiera bitwę w oknie: scena z setup, opcje odtwarzania z towerShooter i prędkości startowej (civ_client::playback_opts_of). Pierwszy strzał wieży nie daje MissingTowerProjectileKind (test).
2. Bitwa postępuje sama: jedno źródło kroków, delta przycięta jak w web (najwyżej 100 ms), zegar okna = frame.vNow po każdej odpowiedzi; bez drugiego równoległego krokującego. Raport mówi, który wątek wysyła kroki i jak długo trzyma blokadę silnika.
3. Każda odpowiedź odebrana w kolejności i raz: actions, frame, odtworzenie do vNow. Skip dodatkowo ustawia zegar na vNow i woła apply_snapshot. Test porównuje scenę okna z klatką silnika (jak assert_matches w r3d_bitwa_dto_playback.rs) w całej bitwie krokami i ze skip.
4. Odświeżenie mapy (StateChanged) w trakcie walki nie zamyka bitwy. Bitwa zamyka się na fazie applied lub aborted oraz przy zmianie sesji; potem mapa pokazuje stan po walce, a kamera mapy znów działa.
5. Koniec walki: kiedy web stosuje wynik (ekran końca, zamknięcie) i kiedy port wysyła FinishSiegeBattle, opisane i przetestowane; bitwa nie zostaje w fazie finished bez wyjścia dla gracza. Wynik walki zapisany w silniku dokładnie raz.
6. runs/<ID>/tabela-klawisze.md: V H I P M R, Ctrl+M, Esc, spacja: warunki w web (plik:linia, modyfikatory, faza, pole tekstowe) → port (plik:linia) → ZROBIONE / BRAK ŹRÓDŁA (czego brakuje i który dział to daje). Działają co najmniej V (prędkość, także w silniku i w odtwarzaniu), H (paski nad jednostkami) i P (pauza zatrzymuje zegar i kroki silnika, kamera dalej działa). Klawisz bez źródła nie robi nic i nie ma zastępczego działania.
7. Klawisz naciśnięty w bitwie nie uruchamia akcji mapy (koniec tury, następna jednostka), a klawisze D2-27, D2-28 i D2-29 działają jak dotąd.
8. Błąd komendy silnika lub odtwarzania w trakcie walki: zgłoszony raz w dzienniku, okno się nie zawiesza i gracz wraca na mapę lub walka idzie dalej; silnik nie zostaje z rozpoczętą bitwą, której nikt nie prowadzi (test).
9. Koszt: czas jednego kroku i klatki bitwy z testu, z nazwą karty (llvmpipe to nie karta gracza).
10. Test całej drogi: StartSiegeStorm → pętla okna → koniec → mapa, na bitwie z taranem i wieżami oraz z katapultą, z klatką GPU w trakcie, która różni się od klatki startowej. Nowe testy czerwienieją po cofnięciu poprawki. Bramki zielone.

## ALLOWLISTA
src-tauri/src/gpu3d/{battle.rs,runtime.rs,mod.rs,pacing.rs,window_keys.rs,camera.rs} (camera.rs tylko pola wejścia), wolno dodać najwyżej dwa nowe pliki w src-tauri/src/gpu3d/, src-tauri/src/gpu3d/testdata/**, src-tauri/src/lib.rs (tylko przekazanie siege_battle do okna), src-tauri/frontend-v2/public/map3d/input.js, src-tauri/frontend-v2/src/map3d/map3dInput.test.mjs, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-BITWA-F-20261223/**.
NIE: scene.rs, battle_camera.rs, present.rs, renderer, engine, client, frontend-v2/src/main.ts, .github/, gra/. Potrzebna zmiana poza listą: BRAK ŹRÓDŁA albo BLOCK z opisem.
Poza zakresem, tylko opis braku: przycisk szturmu w panelach, panele HTML bitwy (morale armii, statystyki, ekran końca, łup), ręczne sterowanie, dźwięk, bitwa polowa.

## IZOLACJA
Worktree i gałąź claude-wip/d2-bitwa-f, baza dc2b5e70a418c29495e635e37756d7bcb5cf7f5e (scalenie lokalne: wip 225018d66b273bf7355c28527c613dbadc5f476d i gałąź -fc D2-5 a5a0757b80e06df340d4a21a8ff1ac94c89dac05). Zakres liczony względem tej bazy; temat wejdzie na wip po D2-5. Równolegle D2-43 (map_click.rs, window_keys.rs, mod.rs, runtime.rs) i D2-6 (nowy plik testów, linia w mod.rs): wypisz wynik próbnego scalenia (git merge-tree) z claude-wip/d2-miasto-jednostka i claude-wip/d2-wyciek-resize.
Osobne tematy, nie rób ich tutaj: D2-37 (pole code dla kamery bitwy), D2-38 (mysz), D2-39 (paski do kamery), D2-41 (minimapa bitwy).

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), cargo test --lib bez cechy, clippy z cechą gpu3d i bez niej, cargo fmt --check. Z src-tauri/frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit. git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test, który sam woła push_actions, push_frame albo wysyła StepSiegeBattle, nie dowodzi, że okno prowadzi walkę. Główny test wysyła tylko StartSiegeStorm i kręci pętlą okna (tick_frame z zegarem), a resztę musi zrobić kod produkcyjny.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO). Decyzja produktowa: DECISION_REQUIRED.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-BITWA-F-20261223/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-bitwa-f-fc → integracja orkiestratora.

## DOPISEK, RUNDA 2 (2026-12-24): przebazowanie
Runda 1 zakończona oceną PASS-WITH-NOTES na beac8ed583fdcf6f553182aac19c4762c3e28a1c. Od bazy rundy 1 na wip weszły m.in. D2-43 (wybór miasto czy jednostka) i zmiany D1 w scene.rs; gałąź koliduje w src-tauri/src/gpu3d/runtime.rs (handle_cmd). Start tej rundy: Obrona, potem Final Control.
Nowa baza: 33fa75ce51589845c94d86b363d4b37ad6775f45 (scalenie lokalne: wip ea2614b494db084fbbfdda87e0baeea15afacab3 oraz gałąź -fc D2-30 a6a9674ea3e8b494e761529f321f72fbee94db2f; zawiera też D2-5 i D2-43). Ten temat wejdzie na wip po D2-30. Zakres tematu liczony jest względem tej bazy; allowlista bez zmian.
Kryteria dodatkowe (PRAWDA/FAŁSZ):
11. Gałąź przebazowana na tę bazę; w handle_cmd zostają zmiany obu stron: zamknięcie bitwy silnika przy nowej sesji (siege.session_changed) oraz covered = otwarta bitwa albo otwarte okienko wyboru miasta (D2-43). Każdy konflikt i sposób rozwiązania opisany w raporcie.
12. Start szturmu przy otwartym okienku wyboru miasta (D2-43): jest test, który pokazuje, co się wtedy dzieje; okienko nie przejmuje klawiszy ani kliku bitwy i nie zostaje otwarte po niej.
13. Testy D2-5, D2-27, D2-28, D2-29, D2-30, D2-34 i D2-43 zielone na nowej bazie; żaden test nie usunięty ani osłabiony.
14. Wszystkie bramki tematu powtórzone na nowej bazie; numery linii w tabela-klawisze.md zgodne z kodem.
15. Wynik bitwy przyjęty przez silnik (FinishSiegeBattle, także wysłany z okna) daje do main dokładnie jedno zdarzenie map3d://state-changed z generacją sesji (state_event.rs i MainEvent::state_changed z D2-30), więc panele main pokazują stan po bitwie. Kroki bitwy, zmiana prędkości i pauza nie dają zdarzeń. Dla startu, skip i Abort rozstrzygnij według tego, czy zmieniają stan pokazywany w main, i opisz to w raporcie. Komenda wysłana z main nie daje drugiego odświeżenia. Test czerwienieje po cofnięciu.
Allowlista rozszerzona o: src-tauri/src/gpu3d/state_event.rs i testdata/state-event.json, tylko w zakresie kryterium 15.

## DOPISEK, RUNDA 3/5 (2026-12-24): test kontraktu mostu
Wyzwalacz: zlecenie orkiestratora. Po scaleniu D2-8 na wip czerwony jest rust-port/engine/tests/bridge_contract.rs, test tauri_shell_wires_the_same_command_and_event_contract: szuka „.handle(” w ciele engine_command, a D2-8 przeniosło wywołanie do funkcji handle_request (src-tauri/src/lib.rs:198-213, wołana w :223). Bramki poprzednich rund nie obejmowały testów silnika.
Baza: 3fcf2b22022b6319ef071f735f9ef4462c6f4fc2 (wip). Zakres liczony względem niej. Gałąź claude-wip/d2-bitwa-f-r3. Start od Obrony, potem Final Control.
ALLOWLISTA tej rundy, wyłącznie: rust-port/engine/tests/bridge_contract.rs i katalog runu. Kod produkcyjny bez zmian.
Kryteria (PRAWDA/FAŁSZ):
16. Test sprawdza, że engine_command woła „handle_request(”, że „.handle(” jest w ciele handle_request, i że żadna inna komenda powłoki (#[tauri::command]) nie zawiera ani „.handle(”, ani „handle_request(”. Żadna asercja nie jest usunięta ani osłabiona; dotychczasowa gwarancja „jedno wejście komend do silnika” zostaje.
17. Test czerwienieje, gdy (na kopii, cofnięte przez kopię pliku): inna komenda powłoki woła „handle_request(”; inna komenda woła „.handle(”; engine_command nie woła „handle_request(”; „.handle(” znika z handle_request.
18. Przed zmianą: w engine cargo test --test bridge_contract ma dokładnie ten jeden czerwony test. Po zmianie: 57 zielonych, 0 czerwonych. cargo fmt --check i clippy tego testu czyste, git diff --check czyste.
19. Wyszukane inne testy w rust-port/ i src-tauri/, które czytają treść lib.rs, runtime.rs albo innych plików zmienionych przez D2-8 (include_str!, read_to_string); lista z wynikiem uruchomienia każdego. Inny czerwony test: opis w raporcie, bez naprawy poza allowlistą.
Bramki gpu3d i frontu z wcześniejszych rund nie są w tej rundzie potrzebne (kod produkcyjny bez zmian).

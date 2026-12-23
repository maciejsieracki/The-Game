STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KLIK-LEWY-MAPA-20261223
GOAL: lewy klik w mapę okna 3D ma ten sam skutek co w webie wszędzie tam, gdzie silnik ma dziś dane i komendę; pozostałe przypadki nic nie psują i są wypisane.

WYNIK: gałąź stoi na bad63c2bcef1484c0e1358c6fe8e204bce69f839, konflikty są rozwiązane z zachowaniem zmian obu stron, a bramki są zielone.
Zachowanie kliku się nie zmieniło.

ZMIANY/COMMIT: kod 8fa1194c3c0fd480314d95689e5812ccb7a0baed (claude-wip/d2-klik-lewy); raport w następnym commicie.
- Sześć commitów tematu przeniesionych przez git rebase. Według git range-diff pięć jest identycznych, zmienił się tylko commit z kodem kliku
  (8da7cf2301 -> d461baff21), właśnie o rozwiązania konfliktów.
- Nowy commit 8fa1194c3c, same testy w map_click.rs: testy kliku używają teraz prawdziwych funkcji z nowej bazy (Gpu3dHandle::take, handle_cmd,
  tick_frame) zamiast własnej kopii ich kolejności. Test kliku pod bitwą sprawdza też kamerę bitwy.
- Wszystkie pliki z allowlisty. gra/, battle.rs, battle_camera.rs i window_keys.rs bez zmian. Gałąź i worktree D2-28 nietknięte.

KONFLIKTY (wszystkie w commicie z kodem kliku):
1. mod.rs, impl Gpu3dHandle: D2-28 dodał `take`, ten temat `send_input`. Zostają obie: `take` oddaje klawisz gry do main i kończy,
   a każde inne wejście przekazuje do `send_input`, które rozwija mouseRelease (mod.rs:183-202).
2. mod.rs, accept_input: zostaje wywołanie `take` z D2-28, a rozwinięcie jest w środku `take`.
3. runtime.rs, opis funkcji map_input: tekst połączony (Escape przychodzi z main, klik wybiera lub wydaje rozkaz, w bitwie wejście idzie do kamery
   bitwy). Sam kod map_input scalił się bez konfliktu: najpierw klik z blokadą bitwy (runtime.rs:687), dalej kamera bitwy (runtime.rs:719).

ODPOWIEDZI:
1. PRZYJMUJĘ — naprawione: gałąź przebazowana na bad63c2bce, konflikty jak wyżej, bramki powtórzone. Dowody w kryteriach i testach niżej.

KRYTERIA RUNDY 2:
9. PRAWDA. Klawisze gry tylko do main: mod.rs:189-191; mutacja wysyłająca je także do pętli obala 2 testy window_keys. Inne wejścia przez
   rozwinięcie: mod.rs:192; mutacja bez rozwinięcia obala only_a_left_click_below_the_drag_threshold_selects. W bitwie klik nic nie zmienia,
   a klawisz W rusza kamerą bitwy: map_click.rs:1179-1207; mutacja bez blokady bitwy obala ten test, mutacja bez kamery bitwy obala testy
   battle_camera.
10. PRAWDA. Zielone: plate_pick 9 (D2-4), battle 8 (D2-27), window_keys 2 (D2-28), battle_camera 12 (D2-29), map_click 13. W diffie od bazy nie ma
    usuniętego testu ani asercji; dwie oczekiwane wartości i jeden wpis generatora mają mouseRelease zamiast mouseUp, tak jak w rundzie 1.
11. PRAWDA, wyniki niżej.

TESTY (nowa baza):
- cargo test --features gpu3d --lib, bez filtra: 161 passed / 0 failed / 1 ignored, w tym 13 testów tego tematu. Samej bazy osobno nie mierzyłem.
- node --test (src, tools): 310 / 0 failed. npx tsc --noEmit: czysto.
- clippy --lib --tests -D warnings, z cechą gpu3d i bez niej: czysto. Znany wcześniej incompatible_msrv w engine/bridge.rs na tej bazie nie występuje.
- cargo fmt --check, git diff --check od bazy: czysto.
- 4 mutacje miejsc scalenia: 4 wykryte.
- .target usunięty. Natywnej aplikacji nie uruchamiano: NIE_ZMIERZONO.

UWAGI:
1. W trakcie tej rundy D2-28 dostał dwa nowe commity ponad bazę (test w window_keys.rs i raporty, głowa b49d0899b6). Próbne scalenie z nimi
   (git merge-tree): bez konfliktów. Testów na tym scaleniu nie uruchamiałem; Final Control lub integracja powinny to zrobić.
2. Skróty commitów w raportach rundy 1 odnoszą się do historii sprzed przebazowania.
3. Uwagi 2-7 z raportu Operatora (m.in. brak okna „miasto czy jednostka”, marsz z atakiem bez startu bitwy, brak drogi zmiany stanu do main)
   pozostają aktualne, poza uwagą 7 o konflikcie z D2-29, która jest już rozwiązana.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO

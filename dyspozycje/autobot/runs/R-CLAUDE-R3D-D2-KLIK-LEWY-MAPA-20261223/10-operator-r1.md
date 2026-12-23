STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KLIK-LEWY-MAPA-20261223
GOAL: lewy klik w mapę okna 3D ma ten sam skutek co w webie wszędzie tam, gdzie silnik ma dziś dane i komendę; pozostałe przypadki nic nie psują i są wypisane.

WYNIK: w oknie 3D da się już kliknięciem zaznaczyć i odznaczyć jednostkę, wydać marsz (na pusty heks, do własnego stosu, do własnego
miasta), marsz z atakiem na widoczną jednostkę wroga, marsz pod obce miasto oraz założyć pierwsze miasto.
Przypadki, w których web otwiera okno (panel miasta, wybór ataku, wypowiedzenie wojny, obce miasto lub jednostka), nie wysyłają nic.

ZMIANY/COMMIT: kod 4c8e7876de16e61b298fefaa615cce943c4c40b8 (claude-wip/d2-klik-lewy); raport w następnym commicie
- gpu3d/map_click.rs (nowy, ok. 465 linii kodu, reszta testy): próg przeciągnięcia i wybór komendy w kolejności gałęzi web.
  Decyzja i komenda idą pod jedną blokadą silnika, najwyżej jedna komenda zmieniająca stan na klik.
- input.js, camera.rs, mod.rs: puszczenie przycisku niesie teraz przycisk i położenie (nowe wejście mouseRelease). Pętla dostaje je,
  a zaraz po nim zwykłe MouseUp dla kamery. MouseUp zostaje bez zmian, bo używa go battle.rs (poza allowlistą).
- runtime.rs: podpięcie w map_input. Zmiana stanu wraca zwykłym przeładowaniem, więc animacja i skok kamery działają bez nowego kodu.
- testdata/map-click.json: gesty DOM i to, co z nich wysyła strona; ten sam plik czyta test node i testy Rust.
- tabela-klik.md: 60 wierszy gałęzi handlera i osobno warunki planMarchTo.

KRYTERIA:
1. PRAWDA: tabela-klik.md.
2. PRAWDA: wszystkie wymienione przypadki zrobione. Wyjątek: jednostka stojąca we własnym mieście bez zaznaczenia (uwaga 2).
3. PRAWDA z wyjątkiem web (uwaga 1): 5,9 px to klik, 6 px to przeciągnięcie, w pikselach CSS, dla skali 1 i 1,5.
4. PRAWDA: animacja, otwarta bitwa, prawy i środkowy przycisk, puszczenie bez wciśnięcia, anulowane wciśnięcie.
5. PRAWDA, w dwóch połowach złączonych fixture: node (DOM -> input.js -> payload) i Rust (payload -> parse_input -> Gpu3dHandle -> pętla
   -> stan silnika -> następna klatka). Pętla w teście jest kopią kolejności z thread_main, jak w e2e_tests.rs. Klatka jest sprawdzana
   jako lista rysowania (test_draw_is_fresh), nie jako piksele.
6. PRAWDA: marsz bez trasy i miasto na morzu odrzuca silnik; stan i zaznaczenie bez zmian, następny klik działa.
7. PRAWDA dla komendy i skoku kamery. Zmiana stanu NIE dociera do okna main: okno 3D nie ma drogi do main. Zależność od D2-30.
8. PRAWDA, z jedną mutacją bez skutku (niżej).

TESTY PRZED -> PO:
- cargo test --features gpu3d --lib: 121 passed / 0 failed / 1 ignored -> 133 / 0 / 1 (12 nowych).
- node --test (src, tools): 238 -> 239, 0 failed. npx tsc --noEmit: czysto.
- clippy --lib --tests -D warnings: jedyny błąd to znany incompatible_msrv engine/bridge.rs:34; z wyłączonym tym lintem czysto,
  także bez cechy gpu3d.
- cargo fmt --check i git diff --check: czysto.
- 21 mutacji: 20 wykrytych. Trzy z nich przeszły w pierwszym przebiegu (przeciągnięcie zakładające miasto, wróg na sąsiednim heksie,
  miasto we mgle); poprawiłem testy i teraz są wykrywane. Niewykryta: MoveUnit bez attack_unit_id. Nie zmienia zachowania, bo silnik sam
  bierze za cel obcą jednostkę na heksie docelowym.
  Po mutacjach zmieniła się jedna linia kodu (zapis warunku zgodny z MSRV); pełne bramki są po niej.
- Próbne scalenie z D2-26 (0b929acf4): bez konfliktów; na scalonym drzewie cargo 136/0/1, node 243/0.
- .target i worktree scalenia usunięte. Natywnej aplikacji nie uruchamiano: NIE_ZMIERZONO.

UWAGI:
1. Kryterium 3 a web: przed pierwszym miastem web celowo traktuje także przeciągnięcie jak klik (main.ts:32364-32365). Port to powtarza:
   gest puszczony nad dozwolonym heksem w kręgu startu zakłada miasto. [Sprostowanie z Obrony r1: w web mapa się wtedy nie przesuwa,
   bo blockPointerAt (main.ts:2201-2205) nie pozwala _onMouseDown kamery (render/camera.ts:164-166) zacząć przeciągania. W tym commicie
   port mapę przesuwał; naprawione w rundzie Obrony, patrz 12-obrona-r1.md.]
2. Jednostki startowe stoją w stolicy, a web wybiera je przez okno „miasto czy jednostka”, którego port nie ma. Po założeniu miasta nie da
   się więc ich zaznaczyć w oknie 3D, dopóki nie wyjdą z miasta. Tego okna nie ma w żadnej pozycji ZADANIA-DZIALOW; warto je dodać.
3. Marsz z atakiem, gdy wystarcza ruchu: silnik stawia jednostkę na heksie wroga i nie zaczyna bitwy (playable_movement.rs, attack_pending).
   W web bitwa rusza od razu. Przed tym tematem nic w porcie nie wysyłało tego rozkazu, teraz gracz zobaczy ten stan. Naprawa w silniku (D6).
4. Dwa warunki web, których silnik nie sprawdza (jednostka oblega miasto; cel we mgle), sprawdza okno. Inny nadawca MoveUnit ich nie ma.
   Podobnie krąg startu przy zakładaniu miasta: okno 2D (panel) nadal pozwala założyć miasto poza nim.
5. Przy otwartym panelu miasta klik nic nie robi; web zamyka panel albo przypisuje pracownika.
6. Dwa przyciski myszy naraz: klik lewym przy trzymanym prawym działa w web, a w oknie 3D tylko, gdy lewy puszczono jako ostatni
   (zdarzenia pointer).
7. D2-29 (w toku, niezacommitowane) przenosi pętlę wejść w runtime.rs do handle_cmd, więc przy scaleniu możliwy konflikt w map_input.
   Nie mierzono.
8. Stopka commitów odbiega od zlecenia: ma nazwę modelu, bo tak nakazuje konfiguracja sesji. Link sesji jest taki jak w zleceniu.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO

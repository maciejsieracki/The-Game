STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KLIK-LEWY-MAPA-20261223
GOAL: lewy klik w mapę okna 3D ma ten sam skutek co w webie wszędzie tam, gdzie silnik ma dziś dane i komendę; pozostałe przypadki nic nie psują i są wypisane.

WYNIK: oba zarzuty przyjęte i naprawione. Przed pierwszym miastem przeciągnięcie nie rusza już mapy; tylko wskazuje heks, na którym po puszczeniu
powstaje miasto, tak jak w web. Kółko i klawisze działają. Po założeniu miasta przeciągnięcie przesuwa mapę i nic nie zakłada.

ZMIANY/COMMIT: kod 87e614c56fd4c05f078edd3aa55b6e4975ed95a8 (baza 303421794); ten raport jest w następnym commicie.
- camera.rs: blokada `MapGate` zamiast `NoGate` przy zdarzeniach okna. Wskaźnik blokuje tylko zakładanie miasta, kółka nic nie blokuje.
- scene.rs: `awaiting_first_city` czyta z silnika, czy gracz czeka na pierwsze miasto.
- runtime.rs: blokada jest ustawiana przy każdym przeładowaniu okna oraz od razu po kliku, który zmienił stan.
- map_click.rs, testdata/map-click.json: nowy test i nowy gest „long drag” (100 px CSS, skala 1 i 1,5). Ten sam gest sprawdza test node.
- tabela-klik.md, 10-operator-r1.md: poprawiony opis.
Wszystkie pliki z allowlisty.

ODPOWIEDZI:
1. PRZYJMUJĘ — naprawione: camera.rs:232-249 (`MapGate`: `block_pointer_at` = trwa zakładanie, `block_wheel_at` = false), camera.rs:356 (`&gate`),
   runtime.rs:858 (przeładowanie) i :679 (po kliku). Test przez pętlę okna map_click.rs:1059
   `long_drag_before_the_first_city_founds_it_and_moves_no_map`: przed miastem kółko i klawisz D ruszają kamerę, przeciągnięcie o 100 px
   nie rusza, a miasto stoi na heksie puszczenia. Po założeniu miasta (klikiem albo z panelu) przeciągnięcie rusza kamerę i miasto jest nadal jedno.
   Po przywróceniu `NoGate` test czerwienieje: x 272,798 -> 271,178.
2. PRZYJMUJĘ — naprawione: tabela-klik.md, wiersz 5 i uwaga 1, podają `blockPointerAt` (main.ts:2201-2205) i `_onMouseDown`
   (render/camera.ts:164-166) i opisują zachowanie po naprawie. W 10-operator-r1.md, uwaga 1, zdanie o decyzji właściciela usunięte,
   dopisane sprostowanie.

TESTY PRZED -> PO:
- cargo test --features gpu3d --lib: 133 passed / 0 failed / 1 ignored -> 134 / 0 / 1.
- node --test (src, tools): 239 / 0 failed (nowy gest wchodzi do istniejącego testu). npx tsc --noEmit: czysto.
- clippy --lib --tests -D warnings: jedyny błąd to znany incompatible_msrv engine/bridge.rs:34; z wyłączonym tym lintem czysto,
  także bez cechy gpu3d.
- cargo fmt --check, git diff --check: czysto.
- 4 mutacje, 4 wykryte: `NoGate`; kółko dziedziczące blokadę; brak ustawienia przy przeładowaniu; brak ustawienia po kliku.
- Próbne scalenie z D2-26 (0b929acf4): bez konfliktów. Testów na scalonym drzewie w tej rundzie nie uruchamiano.
- .target usunięty. Natywnej aplikacji nie uruchamiano: NIE_ZMIERZONO.

UWAGI:
1. Skutek opisany przez Evaluatora zostaje w części wspólnej z web: długi gest puszczony nad dozwolonym heksem nadal zakłada miasto.
   Różnica jest taka, że mapa pod kursorem stoi, więc gest nie wygląda na przesuwanie mapy.
2. Uwagi 2-8 z raportu Operatora pozostają bez zmian.
3. 11-evaluator-r1.md leży w worktree niezacommitowany; to nie mój plik, więc go nie dodałem.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (ponowna ocena)
DEPLOY/PUSH: NIE WYKONANO

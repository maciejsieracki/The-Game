STATUS: FAIL
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230
GOAL: Pełny spis (tylko etap 1, bez zmian kodu) tekstów po polsku na stałe w rendererze, kliencie i silniku Rust, widocznych w grze EN w 3D (D5 poz. 88), z K1-K4 z dispatchu.
ZMIANY/COMMIT: Oceniany commit 24e5004cf5fe7bc0aa2ecbf7744f73cb885e2c43 (gałąź claude-wip/d5-teksty-3d). Diff względem bazy dbfaf6865a1321d0d68dd3917aaf23a618ec077 (`git diff --name-only`), dla commitów 160009a2ec i 24e5004cf5 razem: 4 pliki, wszystkie w katalogu runu: `00-dispatch.md`, `10-operator-r1.md`, `SPIS.md`, `skan-teksty.py`. Allowlista: SPEŁNIONA. Zero zmian w `gra/`, `rust-port/`, zero zmian kodu. Nic nie pushowano, nie mergowano, nie tworzono PR.
TESTY:
- Świeży worktree `--detach 24e5004cf5` (usunięty po ocenie). `git status` czysty.
- Skrypt `skan-teksty.py` uruchomiony niezależnie z `rust-port/` (python3 -I): renderer/src = 43, client/src = 1, engine/src = 414. Zgodne z SPIS.md (K4 liczby: 43+1+414 = 458).
- Porównanie linia-w-linię wyjścia skryptu dla engine/src z tabelą B SPIS.md (414 wpisów `plik:linia`): brak różnic. Tabela A (renderer+client, 44 wpisy) zgodna z wyjściem skryptu.
- Liczby z tabeli A: widoczne 9 (wiersze 2,3,4,5,6,7,8,36,37), niewidoczne/nie tekst gry 5 (1,9,41,42,43), nierozstrzygnięte 30 (10-35, 38-40, 44). Zgodne z podsumowaniem K4 w SPIS.md.
- Spot-check odwołań liniowych (wszystkie OK): labels/style.rs:86,88,90; labels/layout.rs:397,399; upgrade_badges.rs:22-24,60; picking.rs:881,883,1001,1003; client/src/lib.rs:1311 (NIE 1310 jak w dispatchu; SPIS poprawnie podaje 1311); lib.rs:1652; siege_tactics_atk_b.rs:136 (wpis obecny w tabeli B, wiersz 167).
- BŁĄD FAKTYCZNY: SPIS.md wiersz 9 (labels/style.rs:90, `R4_REASON_DROGA`) twierdzi „brak odwołań w rust-port poza definicją (grep)”. To nieprawda: stała jest używana w `renderer/tests/labels_layout.rs:230`, `renderer/tests/labels_anchors.rs:267` i `:429`. Ocena „NIEWIDOCZNE obecnie” w runtime jest nadal trafna (brak użycia poza testami), ale uzasadnienie w SPIS jest błędne.
- Uwaga K2: wyjście skryptu nie obejmuje polskich słów bez diakrytyki spoza krótkiej listy; ręczny przegląd literałów (renderer/client/engine) wykazał m.in. głównie identyfikatory/serde/komentarze, a nie nowe napisy gracza, więc luka nie ma dziś skutku w rejestrze, ale metoda nie jest kompletna (SPIS to przyznaje).
- Nie uruchamiano cargo ani natywnej aplikacji (zgodnie z dispatchem; etap bez kodu). `.target` nie powstał.
BLOKADY:
1. K1 NIESPEŁNIONE. Dla 30 wpisów renderer/client (tabela A, wiersze 10-35, 38-40, 44) oraz dla wszystkich 414 wpisów engine (tabela B) widoczność jest „nierozstrzygnięta” / „nie prześledzono”. Dispatch wymaga: „czy gracz go widzi i którą drogą (łańcuch wywołań do ekranu, sprawdzony)”. Operator to przyznaje jawnie (BLOKADA 1), ale kryterium nie jest spełnione.
2. K1 (dział) NIESPEŁNIONE: w tabeli A i B kolumna „dział” = „do ustalenia” dla wszystkich 458 wpisów. Dispatch wymaga przypisania D1/D2/D6.
3. K3 NIESPEŁNIONE: brak oznaczenia per pozycja, czy tekst jest częścią parytetu bajtowego z webem lub fixtures. Operator deklaruje to na etap 2, ale dispatch wymaga tego w K3 dla tego etapu.
4. K2 CZĘŚCIOWO: (a) dispatch wymaga, aby logi były wykluczone z uzasadnieniem; SPIS nie wyklucza żadnych logów i nie podaje uzasadnienia, a w tabeli zostały wpisy eprintln/log-owe (np. engine/src/domain/playable.rs:2868 `[Oblezenie] Blad atrycji ...`, wieże `siege_towers.rs:351/490`), bez rozstrzygnięcia; (b) metoda nie łapie polskich słów bez diakrytyki spoza listy (ograniczenie przyznane w SPIS).
5. Błąd faktyczny w SPIS.md wiersz 9 (patrz TESTY).
RUNDY: 1/10. Ostatni werdykt: brak (pierwsza runda). Decyzja właściciela: nie wymagana; wszystkie wady mieszczą się w zakresie tematu (etap 1, bez zmian kodu).
NASTĘPNY KROK: Operator (ten sam ID, runda 2): (1) rozstrzygnąć widoczność i łańcuch wywołań do ekranu dla 30 wpisów renderer/client i dla 414 engine albo jawnie oznaczyć powód, dla którego nie da się rozstrzygnąć (K1); (2) przypisać dział D1/D2/D6 do każdego wpisu lub do pliku (K1); (3) dodać przy każdym wpisie flagę parytetu web/fixtures (K3), z przeszukaniem testów i fixtures; (4) w skrypcie lub w raporcie wyłączyć logi (eprintln!/println!) z uzasadnieniem albo je zaklasyfikować, i rozszerzyć metodę o polskie słowa bez diakrytyki lub opisać ograniczenie wprost (K2); (5) poprawić wiersz 9 SPIS.md (stała używana w testach renderer/tests/labels_layout.rs:230 i labels_anchors.rs:267,429). Potem Evaluator r2 na nowym commicie, z tym samym ID.
DEPLOY/PUSH: NIE WYKONANO

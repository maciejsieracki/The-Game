# DISPATCH R-CLAUDE-R3D-D1-OKNO-LISTA-PARTII-20261224 (dział D1 RENDERER, poz. 26 OKNO-LISTA-PARTII-KOPIA)
## WYZWALACZ
Uwaga Final Control D1-22 (lista partii obiektów kopiowana w całości) i uwaga D1-40 (400 ikon robotników kosztuje ok. 1,8 ms CPU na klatkę przez kopiowanie tekstur). Zależności D1-22, D1-23 i D1-40 są na wip.
## MODEL
Operator / Evaluator / Obrona / Final Control: OPUS, effort LOW (praca 3D). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/5.
## KONTEKST
MeshBatch (rust-port/renderer/src/gpu/draw.rs:340) trzyma geometrię, macierze i teksturę we własnych wektorach. Okno kopiuje partie kilka razy: z pamięci podręcznych do listy obiektów (src-tauri/src/gpu3d/scene.rs object_batches_with_units, world_batches), z listy obiektów do WorldDrawList (runtime.rs), a etykiety i ikony w każdej klatce (label_batches, with_frame). Zdarza się to przy zmianie stanu gry, najechaniu, zmianie poziomu zoomu i w animacji ruchu.
Wcześniejsze pomiary: 15,8 ms na kopię 3121 partii w release (D1-22), 33 ms w innym układzie, złożenie całej listy ok. 110 ms w kompilacji dev na mapie 168x120, w tym ok. 91 ms bez dekoru (D1-23). Web: grupy w scenie three żyją stale, nic się nie kopiuje.
## NAJPIERW
Stan PRZED: lista miejsc, w których partie są kopiowane (plik:linia, kiedy, ile partii i bajtów), i pomiar w release na mapie 168x120 z gęstymi obiektami: zmiana stanu, najechanie, zmiana poziomu zoomu, klatka animacji ruchu, zwykła klatka z 400 ikonami. Mediany z naprzemiennych serii, bo maszyna jest współdzielona. Na tej podstawie wybierz, co naprawdę kosztuje.
## GOAL
Okno map3d składa listę rysowania bez kopiowania danych partii, które się nie zmieniły, a obraz pozostaje taki sam.
## KRYTERIA KOŃCA
1. Niezmieniona partia nie jest kopiowana (geometria, macierze, tekstura) przy zmianie stanu, najechaniu, zoomie, w animacji ruchu ani w zwykłej klatce; test sprawdza to bez pomiaru czasu (np. ten sam bufor współdzielony) i czerwienieje po przywróceniu kopii.
2. Pomiar PO w tych samych scenariuszach, naprzemiennie z PRZED: spadek czasu w każdym scenariuszu, w którym kopia dominowała; żaden scenariusz nie jest wolniejszy poza szumem. Zużycie pamięci nie rośnie.
3. Lista okna po zmianie jest równa liście przed zmianą (etykiety, macierze, materiały, kolejność) w testach okna, a pamięć podręczna GPU (GpuFrameCache, mapa cieni) nie przesyła ponownie niezmienionych partii (liczniki).
4. Klatki web_compare identyczne bajtowo z bazą w medium i high dla całej listy scen.
5. Zmiana typu pól MeshBatch, jeśli będzie potrzebna, jest mechaniczna i kompletna: renderer, testy, engine_inputs, src-tauri i client się kompilują; raport opisuje, co muszą zmienić gałęzie równoległe.
## REGUŁA PRZECIW SAMOOSZUKIWANIU
Przeniesienie kopii w inne miejsce nie jest jej usunięciem: policz kopie na całej drodze od pamięci podręcznej do rysowania. Czas z jednego przebiegu na obciążonej maszynie nie jest dowodem.
## ALLOWLISTA
rust-port/renderer/src/** (typ partii, pamięci podręczne, eksport; bez zmiany wyglądu), rust-port/renderer/tests/** i tools/web_compare/** (tylko dostosowanie do typu i nowe testy tematu), src-tauri/src/gpu3d/scene.rs, runtime.rs, present.rs, plate_pick.rs i battle.rs (składanie i rysowanie listy; bez zmiany zachowania okna i bitwy), dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-OKNO-LISTA-PARTII-20261224/.
Równolegle trwają D1-29+32 (sceny oblężenia i budowy), D1-51 (kolory jednostek; view/frame.rs, map_units) oraz prace D2 w src-tauri/src/gpu3d: utrzymaj zmiany w plikach wspólnych najmniejsze, jakie wystarczą. Jeśli da się osiągnąć cel bez zmiany publicznych pól MeshBatch, wybierz tę drogę.
## IZOLACJA
Jeden worktree tematu, gałąź claude-wip/d1-okno-lista, baza b1e9b762c38a64031fd8ff3f67ce278a98494b9c (wip + D1-4+33+34+35, 52 sceny). Przed pracą git log -1 i git status --short; rozbieżność = BLOCK (nieśledzone raporty NN-*.md w katalogu runs/<ID>/ i .target są oczekiwane, nie commituj ich). Mutacje cofaj przez kopię pliku, nie przez git checkout.
## BRAMKI
Z rust-port/renderer: cargo test bez cech i z gpu (--test-threads=1), clippy -D warnings (oba), fmt --check; run.sh all medium i all high (rc=0) z porównaniem bajtowym z bazą; src-tauri --features gpu3d: clippy --all-targets i test --lib; rust-port/client cargo test; cargo +1.88 check obu crate'ów; node tools/bramki-przed-push.mjs --plan i bramki szybkie; git diff --check.
## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; kolejna runda na tym samym ID i gałęzi, najwyżej 5 rund, potem LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9; progi bez zmian; bez gra/, engine, view-model i client; bez push, merge, PR, deployu i natywnego uruchamiania aplikacji. Decyzja produktowa lub zmiana progu = DECISION_REQUIRED.
## ŚRODOWISKO
Równolegle działają inne tematy na tych samych 4 rdzeniach: pliki robocze i WORK_DIR trzymaj we własnym podkatalogu /tmp/claude-0/s/218333677448/scratchpad/tmp-lista, nie zmieniaj cudzych katalogów ani procesów. Ustaw CARGO_PROFILE_DEV_DEBUG=0 i CARGO_PROFILE_TEST_DEBUG=0; duże katalogi (target, node_modules, klatki) usuń po użyciu.

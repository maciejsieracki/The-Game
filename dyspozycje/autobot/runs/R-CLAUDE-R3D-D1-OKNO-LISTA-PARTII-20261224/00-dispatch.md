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

# RUNDA 2/5: dostosowanie po scaleniu (dopisek orkiestracji D1, 2026-12-24)
## WYZWALACZ
Runda 1: Final Control PASS na 3ba124eae, z uwagą „po scaleniu z wip trzeba skompilować renderer, src-tauri i client”. Po scaleniu z wip, D1-51 (kolory jednostek) i D1-52 (puls oblężenia, tryb budowy) kod się nie kompiluje, a nowe części listy okna nie korzystają ze współdzielonych partii.
## BAZA RUNDY
HEAD gałęzi claude-wip/d1-okno-lista (scalenie 7e91265b9649a0f8f2439b20d7f245463807f274 oraz ten dopisek). Konflikt tekstowy w src-tauri/src/gpu3d/scene.rs jest rozwiązany (zostały pola obu stron). Kod NIE kompiluje się i to jest oczekiwany stan wejściowy, nie BLOCK.
## GOAL RUNDY
Scalony kod działa: okno pokazuje puls oblężenia, tryb budowy i kolory właścicieli jak na gałęzi D1-52 (16b19a200), a niezmienione partie nadal nie są kopiowane.
## KRYTERIA KOŃCA RUNDY 2
R2-1. Renderer (z gpu i bez), src-tauri z gpu3d i bez, client oraz tools/web_compare/engine_inputs kompilują się; testy z dispatchu, z D1-51 i z D1-52 są zielone bez osłabiania ich warunków.
R2-2. Puls oblężenia: co klatkę powstają na nowo tylko partie pierścienia i mieczy, a modele obozu i pozostałe części zostają tymi samymi partiami (Arc::ptr_eq); bez oblężenia nic się nie przebudowuje. Test czerwienieje po skopiowaniu całego znacznika.
R2-3. Tryb budowy: duch i warstwa kopalni są tymi samymi partiami w kolejnych klatkach, dopóki nie zmieni się heks albo wybór. Test czerwienieje po kopiowaniu.
R2-4. Kolory właścicieli: zmiana relacji albo koloru właściciela daje nowe partie tylko dotkniętych jednostek i nie zostawia starych kolorów w pamięci podręcznej (test na zmianie relacji w oknie). Ukrywanie partii przez pamięć po starym kluczu jest tu głównym ryzykiem: sprawdź, czy klucz żetonu obejmuje kolor, relację, medalion i przyciemnienie.
R2-5. Tabliczki po D1-38 (oświetlone, z normalnymi) przechodzą przez pamięć podręczną bez zmian: lista okna równa się zwykłym eksportom.
R2-6. run.sh all medium i high: rc 0 i klatki identyczne bajtowo z klatkami gałęzi D1-52 (16b19a200).
R2-7. Krótki pomiar w tych samych scenariuszach: żaden nie jest wolniejszy niż w rundzie 1 poza szumem.
## ALLOWLISTA RUNDY 2
Jak w rundzie 1, a dodatkowo src-tauri/src/gpu3d/build_ghost.rs, mod.rs oraz testy D1-51 i D1-52, które trzeba dostosować do typu partii (rust-port/client/tests/engine_bridge_renderer.rs tylko w tym zakresie).
## ŚRODOWISKO I REGUŁY
Clippy i fmt jako cargo +1.100.1 (wersja z CI). Pozostałe zasady jak w rundzie 1.

## REGUŁA WEB ROZSTRZYGA (dyspozycja właściciela 2026-12-24, zasada 13 w CLAUDE.md na claude/rust-sivvrn)
Jeśli masz pytanie, najpierw sprawdź w kodzie gry webowej (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75, git show i git grep w gra/src), czy nie ma rozwiązania i konkretnego sposobu działania. Jeśli jest, przyjmij je tak jak w wersji webowej, bez pytania, i zapisz w raporcie z plik:linia. Pytanie (DECISION_REQUIRED) zgłoś dopiero, gdy widzisz konflikt, nierozwiązany problem albo coś w webie nie jest przedstawione, lub gdy sprawa jest spoza gry (allowlista, limit rund, uprawnienia, środowisko). Dotyczy to też uwag Final Control oznaczonych jako decyzja człowieka.

## REGUŁA KOD-EN (od wip 25752064e, blokuje CI: code-language.yml)
Komentarze i nazwy testów w kodzie po angielsku, bez polskich znaków. Dane gry w kodzie oznacz `i18n-allow: <powód>` albo wpisem w tools/i18n/kod-en-dopuszczenia.tsv (wpis tylko, gdy plik jest na allowliście). Sprawdź krokiem i18n-kod-en w node tools/bramki-przed-push.mjs. Raporty i commity zostają po polsku.

# RUNDA 3/5: scalenie z D2-35+56 (dopisek orkiestracji D1, 2026-12-30)
## WYZWALACZ
Runda 2: Operator i Evaluator PASS-WITH-NOTES na 2c0ff2329, a Final Control przerwał limit użycia (bez werdyktu). W tym czasie na wip weszło D2-35+56 (tryb budowy i stan mapy z main przez mapUi, chowanie plakietek przy panelu miasta).
## BAZA RUNDY
HEAD gałęzi claude-wip/d1-okno-lista: scalenie 272be17d4dadd14748626854efdf8f5891939eee z wip e5fad4d3f oraz ten dopisek. Konflikt w src-tauri/src/gpu3d/scene.rs rozwiązała ręcznie orkiestracja: city_alert_batches pomija ikony buntu miast schowanych przez city_shown, a shown_batches_with_units zwraca SharedBatch. Oceń to jak każdą inną zmianę. Znany błąd kompilacji testów: src-tauri/src/gpu3d/map_ui_tests.rs:229 (typ partii). To oczekiwany stan wejściowy, nie BLOCK.
## GOAL RUNDY
Scalony kod działa: chowanie plakietek i tryb budowy z D2-35+56 zachowują się jak na wip, a niezmienione partie nadal nie są kopiowane.
## KRYTERIA KOŃCA RUNDY 3
R3-1. Renderer (z gpu i bez), src-tauri z gpu3d i bez, client i engine_inputs kompilują się; wszystkie testy zielone, testy D2-35+56 bez osłabiania warunków.
R3-2. Otwarcie i zamknięcie panelu miasta oraz zmiana trybu budowy nie kopiują niezmienionych partii (Arc::ptr_eq); po zamknięciu panelu wracają te same partie. Test czerwienieje po skopiowaniu.
R3-3. Lista okna z panelem i bez panelu równa się zwykłym eksportom z tym samym filtrem; ikony buntu i plakietki schowanego miasta znikają jak na wip.
R3-4. Kryteria R2-1 do R2-7 nadal spełnione. Final Control ocenia je teraz pierwszy raz: pomiary Evaluatora rundy 2 można przytoczyć, ale kryteria R2-2, R2-3 i R2-4 zmierz mutacją na HEAD.
R3-5. run.sh all medium i high rc 0; klatki portu identyczne bajtowo z klatkami wip e5fad4d3f. Pomiar czasu: tylko najechanie, zoom i klatka ruchu, dla potwierdzenia rzędu wielkości.
## ALLOWLISTA RUNDY 3
Jak w rundzie 2 oraz src-tauri/src/gpu3d/map_ui_tests.rs (tylko dostosowanie typu).

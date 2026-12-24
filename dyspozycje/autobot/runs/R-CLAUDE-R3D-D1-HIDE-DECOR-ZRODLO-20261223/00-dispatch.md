# DISPATCH R-CLAUDE-R3D-D1-HIDE-DECOR-ZRODLO-20261223 (dział D1 RENDERER, poz. 3 i 6 w jednej paczce)
## WYZWALACZ
D3-1 jest na wip, a D1-23 (runda 2) przeszło Final Control; oba tematy czekały na nie. FC D1-23 przekazało tu różnicę: po usunięciu ulepszenia w trakcie sesji bryła wzgórza wraca od razu, a las nie; w webie nie wraca żadne z nich.
## MODEL
Operator / Evaluator / Obrona / Final Control: OPUS, effort LOW (praca 3D). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/5.
## KONTEKST
Web (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75, gra/src/render/scene.ts:3145, :3172-3216): decorHiddenHexKeys tylko rośnie, a wywołania są w gra/src/main.ts (:4312, :5264, :16158, :16201, :16211, :16801, :16884, :16891, :16944, :17014, :42967). Zbiór znika dopiero przy przebudowie sceny (main.ts:44769, wczytanie gry).
Port: rust-port/renderer/src/view/decor_hide.rs liczy zbiór z każdej klatki od nowa; TerrainScene::set_decor_hidden (src/terrain/mod.rs) przywraca bryły i brzeg, gdy heks wypadnie ze zbioru; DecorSync (src/decor/placement/sync.rs) ukrywa las, wydmy i oazy na stałe. Drugą drogą jest src/gpu/session_map.rs i src/session_map/objects.rs.
Poz. 3: jeden zbiór ukrytych heksów dla wszystkich dróg. Poz. 6: po zniszczeniu miasta web nie przywraca bryły ani lasu; port ma działać tak samo.
## NAJPIERW
Stan PRZED: (a) tabela wszystkich miejsc w porcie, które liczą, przechowują lub podają zbiór ukrytych heksów (plik:linia); (b) tabela zdarzeń: ulepszenie usunięte, miasto zniszczone, cud w ruinie, las wycięty (także na wzgórzu), wczytanie gry, zmiana seeda lub mapy: co w webie i co w porcie dzieje się osobno z bryłą, brzegiem i lasem. Zachowanie weba z kodu pinu, plik:linia; sprawdź też, czy web wywołuje przebudowę sceny przy którymś z tych zdarzeń.
## GOAL
Bryły, brzeg, las, wydmy i oazy znikają w porcie z jednego, wspólnego zbioru o takiej trwałości jak w webie: heks raz ukryty zostaje ukryty do przebudowy sceny, także po zniszczeniu miasta i usunięciu ulepszenia.
## KRYTERIA KOŃCA
1. Jest jedno wyliczenie warunku ukrycia i jedno miejsce, które trzyma trwały zbiór; bryły, brzeg i dekor dostają ten sam zbiór. Żadna droga (MapScene, SessionObjects, gpu/session_map) nie liczy go po swojemu.
2. Zniszczenie miasta i usunięcie ulepszenia w trakcie sesji: bryła, brzeg, las i pustynia zostają ukryte jak w webie. Testy przez MapScene::apply na ciągu klatek i test okna przez prawdziwe polecenia silnika, jeśli silnik je ma; jeśli nie ma, opisz lukę i sprawdź na DTO.
3. Las wycięty na wzgórzu lub górze: zachowanie bryły jak w webie (wywołania :16801, :17014, :42967), wyprowadzone ze zmiany klatki; przypadki, których z DTO nie da się odróżnić, wypisane z dowodem.
4. Wczytanie gry, nowa gra i zmiana mapy zaczynają od pustego zbioru; stan po wczytaniu równy klatce zbudowanej od zera (test).
5. Testy czerwienieją po powrocie do zbioru liczonego z każdej klatki od nowa oraz po rozdzieleniu zbioru brył i lasu.
6. Bez regresji: klatki run.sh all w medium identyczne bajtowo z bazą (sceny są jednoklatkowe), bramki zielone; koszt klatki bez zmiany zbioru nie rośnie (podaj pomiar PRZED i PO na mapie 168x120).
## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test jednej klatki nie dowodzi trwałości. Każde zdarzenie sprawdź na ciągu co najmniej trzech klatek (przed, zdarzenie, kolejna klatka) i pokaż stan bryły ORAZ lasu na tym samym heksie.
## ALLOWLISTA
rust-port/renderer/src/view/** , src/terrain/** , src/decor/** , src/session_map/** , src/gpu/session_map.rs, rust-port/renderer/tests/** , src-tauri/src/gpu3d/scene.rs (podpięcie i testy), dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-HIDE-DECOR-ZRODLO-20261223/.
Równoległe tematy D1-7, D1-9 i D1-28 zmieniają tests/gpu_web_compare.rs, tools/web_compare/** i src/gpu/**: tych plików nie ruszaj poza src/gpu/session_map.rs. Zmiana formatu DTO lub silnika = DECISION_REQUIRED.
## IZOLACJA
Jeden worktree tematu, baza 4e45d28323a37a1264d4a789a395d724b396a43a (wip + D1-23 runda 2). Przed pracą git log -1 i git status --short; rozbieżność = BLOCK (nieśledzone raporty NN-*.md w katalogu runs/<ID>/ i .target są oczekiwane, nie commituj ich). Mutacje cofaj przez kopię pliku, nie przez git checkout.
## BRAMKI
Z rust-port/renderer: cargo test bez cech i z gpu (--test-threads=1), clippy -D warnings (oba), fmt --check; run.sh all medium. Z src-tauri: cargo test --locked --features gpu3d --lib, clippy, fmt --check. git diff --check.
## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; kolejna runda na tym samym ID i gałęzi, najwyżej 5 rund, potem LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9; progi bez zmian; bez gra/ i engine; bez push, merge, PR, deployu i natywnego uruchamiania aplikacji.
## ŚRODOWISKO
Równolegle działają inne tematy na tych samych 4 rdzeniach: pliki robocze i WORK_DIR trzymaj we własnym podkatalogu /tmp/claude-0/s/218333677448/scratchpad/tmp-zrodlo, nie zmieniaj cudzych katalogów ani procesów. Duże katalogi (target, node_modules, klatki) usuń po użyciu.

## RUNDA 2, dopisana 2026-12-24
Wyzwalacz: runda 1 skończyła się BLOCK wyłącznie na allowliście; uwag do kodu nie było. Rozszerzenie allowlisty zatwierdził orkiestrator 2026-12-24: rust-port/client/tests/decor_hidden_improvements.rs, tylko oczekiwania trzech testów (engine_improvements_hide_solids_of_their_hex_only, map_object_rules_do_not_change_the_hidden_set, engine_farm_hides_the_forest_clump). Powód: testy zapisują powrót wzgórza i kępy po usunięciu ulepszenia, a web (scene.ts:3145) niczego nie przywraca do przebudowy sceny. Gotowa łatka: koniec raportu 10-operator-r1.md.
Baza rundy: 17d19bc725a3037c5b10dd65dc682a34b36dea97 = praca rundy 1 scalona bez konfliktów z wip, D1-9 (flagi cienia) i D1-28+31 (znaki żetonu); 46 scen.
Kryteria rundy 2 (kryteria rundy 1 obowiązują nadal):
R2-1. Trzy testy klienta oczekują zachowania weba; reszta pliku bez zmian; komplet testów klienta zielony, a mutacja przywracająca zbiór liczony z jednej klatki czerwieni je.
R2-2. Po scaleniu trwały zbiór nadal jest jeden na scenę, a nowe miejsca z wip nie czytają zbioru jednej klatki tam, gdzie web używa trwałego.
R2-3. Bez regresji: run.sh all medium i all high rc=0 (po 46 scen), klatki identyczne bajtowo z d329edf1c68d502d1fc0a4f44631b64a04f556f4 (ta sama baza bez tego tematu), komplet bramek z rundy 1 i cargo test klienta.
Równolegle działają D1-40+30 i D1-15+39. Ustaw CARGO_PROFILE_DEV_DEBUG=0 i CARGO_PROFILE_TEST_DEBUG=0, usuwaj target po każdym etapie.

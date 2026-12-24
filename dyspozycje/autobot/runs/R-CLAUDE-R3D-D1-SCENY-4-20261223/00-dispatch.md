# DISPATCH R-CLAUDE-R3D-D1-SCENY-4-20261223 (dział D1 RENDERER, poz. 5)
## WYZWALACZ
Zwolnione miejsce po D1-21 (FC PASS); kolejność 22 → 23 → 3/5 → 7 zatwierdzona przez orkiestratora, poz. 3 i 23 czekają na inne tematy (2026-12-23).
## MODEL
Operator / Evaluator / Obrona / Final Control: OPUS, effort LOW (praca 3D). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/5.
## NAJPIERW
Stan PRZED: co istniejące sceny już sprawdzają (fog, fog_edge, borders, units, selection), żeby nowe sceny nie powtarzały ich zakresu. Web w pinie 07d2fbd72f758705f8e1d59cc4968027ffbafe75: przygaszenie obiektów na heksach odkrytych (FOG_EXPLORED_BRIGHTNESS, applyFogDim), rysowanie granic wielu właścicieli, w tym stykających się, oraz stan jednostki i trasy po zakończeniu ruchu.
## GOAL
Bramka web_compare obejmuje trzy przypadki, których dziś nie sprawdza: obiekty na odkrytym, przygaszonym terenie, granice kilku państw oraz jednostkę po ruchu (klatka końcowa).
## KRYTERIA KOŃCA
1. Trzy nowe sceny (lub więcej, jeśli przypadek tego wymaga) z ROI: (a) obiekty mapy na heksach odkrytych, przygaszone jak w webie; (b) co najmniej trzy państwa z różnymi kolorami, w tym stykające się granice; (c) jednostka w klatce końcowej po ruchu wykonanym regułami ruchu weba i portu, a nie ustawiona od razu na celu, z położeniem, orientacją i stanem trasy jak w webie.
2. Każda scena ma negatyw czerwieniejący w swoim ROI, z podanym marginesem: (a) obiekty bez przygaszenia, (b) brak lub zły kolor jednej granicy, (c) jednostka na heksie startowym albo o złej orientacji.
3. PASS w medium (SwiftShader) i high (llvmpipe, MSAA 4x) przy niezmienionych progach; sceny przechodzące w high są na liście high CI.
4. Sceny fog_edge, clouds_low i clouds_medium, dodane na wip przed zmianą referencji high, zmierzone w high na llvmpipe: wyniki w README, przechodzące dopisane do listy high CI, liczby scen w nazwach kroków i opisach poprawne.
5. Różnica wykryta przez nową scenę: ustalona przyczyna. Wada portu w src/ renderera naprawiona 1:1 z webem; wada poza allowlistą zgłoszona z dowodem, bez zmiany progów.
6. Dotychczasowe sceny bez regresji.
## REGUŁA PRZECIW SAMOOSZUKIWANIU
Scena, w której przypadek zajmuje kilka pikseli albo leży poza kadrem, niczego nie dowodzi; pokaż rozmiar ROI i czerwony negatyw. Nie przepisuj wartości z portu do strony web: web ma policzyć je własnym kodem z pinu.
## ALLOWLISTA
rust-port/renderer/src/** z wyjątkiem src/view/**, src/gpu/label_sprites.rs, src/gpu/part_lod.rs i src/map_units/** (równoległe tematy); rust-port/renderer/tests/**, rust-port/renderer/tools/web_compare/**, .github/workflows/rust-renderer.yml (lista high, nazwy i komentarze kroków web_compare), dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-SCENY-4-20261223/.
Równoległy temat ETYKIETY-SKALA-ZOOM też dopisuje sceny: nowe wpisy dodawaj na KOŃCU list, istniejących nie przestawiaj.
## IZOLACJA
Jeden worktree tematu, baza 033ca49c864225d23a36c46f3ffeb026fe47f07c (wip ee57d680c scalony z -fc D1-21). Przed pracą git log -1 i git status --short; rozbieżność = BLOCK (nieśledzone raporty NN-*.md w katalogu runs/<ID>/ i .target są oczekiwane, nie commituj ich). Mutacje cofaj przez kopię pliku, nie przez git checkout.
## BRAMKI
Z rust-port/renderer: cargo test bez cech i z gpu, clippy -D warnings (oba), fmt --check; run.sh all medium i high (rc=0); negatywy; check-reference.sh; actionlint; git diff --check. Komendy jak w rust-renderer.yml. Niezależne części uruchamiaj równolegle tylko wtedy, gdy obciążenie 4 rdzeni na to pozwala.
## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; kolejna runda na tym samym ID i gałęzi, najwyżej 5 rund, potem LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9; progi bez zmian; bez gra/, src-tauri i engine; bez push, merge, PR, deployu i natywnego uruchamiania aplikacji. Decyzja produktowa lub zmiana progu = DECISION_REQUIRED.
## ŚRODOWISKO
Równolegle działają dwa inne tematy na tych samych 4 rdzeniach: pliki robocze i WORK_DIR trzymaj we własnym podkatalogu /tmp/claude-0/s/218333677448/scratchpad/tmp-sceny4, nie zmieniaj cudzych katalogów ani procesów. Duże katalogi (target, node_modules, klatki) usuń po użyciu.

## RUNDA 2 (kontrolna po scaleniu), dopisana 2026-12-23
Wyzwalacz: SCENA-STREFY jest na wip, a kolejka scaleń scen dopuszcza ten temat. Scalenie 8e6786c6c60e86a570c52f8d7d16230033e1c148 zawiera wip 2bd7c4077, D1-25+36 (referencja llvmpipe bez MSAA dla clouds_low i clouds_medium) oraz D1-8 (checkDrawOrder w entry.ts, ROI rzek). Konflikty rozwiązane przez zachowanie obu stron; nowe sceny są na końcu list. Baza rundy: 8e6786c6c60e86a570c52f8d7d16230033e1c148.
Kryteria rundy 2 (kryteria rundy 1 obowiązują nadal, a kryterium 4 w części o clouds_low i clouds_medium jest już spełnione przez D1-36):
R2-1. Cztery nowe sceny (fog_objects, borders_multi, unit_moved, unit_march) przechodzą w medium i high razem z checkDrawOrder; ich negatywy dają FAIL z ROI. Negatyw, który usuwa lub przesuwa obiekt portu, ma działać z polem webOnlyAllowed (CHANGED_OBJECTS_ENV w tests/gpu_web_compare.rs); FAIL ma pochodzić z obrazu, nie z kolejności.
R2-2. README, komentarze yml i nagłówki zgodne ze stanem: 42 sceny, wszystkie na liście high; usunięte nieaktualne zdania o clouds_low i clouds_medium poza listą high i o FAIL referencji. Opisana jest scena cities-size (brakujący opis w README).
R2-3. Dotychczasowe sceny bez regresji: run.sh all medium rc=0 i all high rc=0 (po 42 sceny), check-reference.sh, komplet bramek z rundy 1.
Allowlista jak w rundzie 1.

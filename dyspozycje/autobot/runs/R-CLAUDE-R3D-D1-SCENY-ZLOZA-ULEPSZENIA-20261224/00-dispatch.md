# DISPATCH R-CLAUDE-R3D-D1-SCENY-ZLOZA-ULEPSZENIA-20261224 (dział D1 RENDERER, poz. 43 SCENA-ZLOZA-KOMPLET + 44 SCENA-ULEPSZENIA-KOMPLET + 45 HILLS-OWCE-FARMA-ROI)
## WYZWALACZ
Obrazu części modeli złóż i ulepszeń nikt nie porównał z webem, a brak samych owiec albo samej farmy na wzgórzu nie czerwieni sceny hills w żadnej jakości (uwaga Final Control D1-7). Trzy pozycje łączymy, bo zmieniają te same listy scen i ten sam moduł testu.
## MODEL
Operator / Evaluator / Obrona / Final Control: OPUS, effort LOW (praca 3D). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/5.
## KONTEKST
Web (pin 07d2fbd72): złoża gra/src/render/resources.ts:137-177 (buildResourceOverlay, buildResourceOverlayFromZloze), ulepszenia gra/src/render/improvements.ts:339-379 (buildImprovement), :464 (układ w sektorach), :524 (stos), style robloxImprovements.ts:429; widoczność złóż wg epoki i zasady ze spawnImprovementMesh w main.ts.
Port: rust-port/renderer/src/models/improvements/** (registry.rs, zasoby.rs, zwierzeta.rs, kopalnie.rs), src/improvements/sync/**.
Sceny, które już są: improvements, resources, metals, animals, hills, small_objects, roads (sieć dróg), herd_oasis (świnie i oaza), terraces. Wzór tematu „komplet z ROI na model”: sceny wonders, wonders_b, wonders_c, wonders_d. Wzór bliższej kamery: small_objects.
## NAJPIERW
(a) Tabela wszystkich złóż i ulepszeń, które web potrafi narysować na mapie: klucz, wariant (teren, epoka, wzgórze, kolor właściciela, sektor), scena, która go dziś pokazuje, i czy brak tego modelu czerwieni ROI. Policz to z kodu weba i danych gry, nie z listy portu. (b) Dlaczego brak owiec albo farmy na wzgórzu nie czerwieni sceny hills: ile pikseli zajmują, co je zasłania.
## GOAL
Każdy model złoża i ulepszenia, który gracz może zobaczyć na mapie, ma dowód obrazowy zgodności z webem, a brak dowolnego z nich czerwieni bramkę.
## KRYTERIA KOŃCA
1. Każdy wiersz tabeli (a) ma ROI w jakiejś scenie w medium i high; wiersz bez ROI ma podany powód z kodu weba (np. klucz nigdy nie trafia na mapę) z plik:linia.
2. Dla każdego nowego i dopisanego modelu osobno: brak modelu czerwieni jego ROI w obu jakościach, poprawna scena przechodzi; progi bez zmian. Tabela marginesów w README.
3. Brak samych owiec i brak samej farmy na wzgórzu czerwienią bramkę w obu jakościach (poz. 45), progi bez zmian.
4. Zamiana modelu na inny z tej samej grupy czerwieni ROI co najmniej dla: czterech kopalń, zwierząt, fortu i posterunku. Gdzie obraz tego nie odróżnia, powiedz to i wskaż test danych, który to łapie.
5. Znalezione różnice portu względem weba są naprawione w rendererze; każda ma pomiar przed i po.
6. Liczba nowych scen jak najmniejsza (kilka modeli na scenę); dotychczasowe klatki identyczne bajtowo z bazą, poza scenami celowo zmienionymi i wymienionymi w raporcie. Czas web_compare w CI: podaj przyrost.
## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zielona scena nie dowodzi, że model widać: dowodem jest czerwony negatyw dla tego modelu. Nie dobieraj kamery ani heksu tak, by ukryć różnicę. Obejrzyj klatki obu stron.

## REGUŁA WEB ROZSTRZYGA (dyspozycja właściciela 2026-12-24, zasada 13 w CLAUDE.md na claude/rust-sivvrn)
Jeśli masz pytanie, najpierw sprawdź w kodzie gry webowej (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75, git show i git grep w gra/src), czy nie ma rozwiązania i konkretnego sposobu działania. Jeśli jest, przyjmij je tak jak w wersji webowej, bez pytania, i zapisz w raporcie z plik:linia. Pytanie (DECISION_REQUIRED) zgłoś dopiero, gdy widzisz konflikt, nierozwiązany problem albo coś w webie nie jest przedstawione, lub gdy sprawa jest spoza gry (allowlista, limit rund, uprawnienia, środowisko). Dotyczy to też uwag Final Control oznaczonych jako decyzja człowieka.

## REGUŁA KOD-EN (od wip 25752064e, blokuje CI: code-language.yml)
Komentarze i nazwy testów w kodzie po angielsku, bez polskich znaków. Dane gry w kodzie oznacz `i18n-allow: <powód>` albo wpisem w tools/i18n/kod-en-dopuszczenia.tsv (wpis tylko, gdy plik jest na allowliście). Sprawdź krokiem i18n-kod-en w node tools/bramki-przed-push.mjs. Raporty i commity zostają po polsku.
## ALLOWLISTA
rust-port/renderer/src/models/improvements/**, src/improvements/** i src/session_map/objects.rs (tylko znalezione różnice), rust-port/renderer/tests/** (sceny najlepiej w nowym module tests/gpu_web_compare/), rust-port/renderer/tools/web_compare/**, .github/workflows/rust-renderer.yml (lista high i opis), dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-SCENY-ZLOZA-ULEPSZENIA-20261224/.
Równolegle D1-41 dodaje sceny bitwy do tych samych list: dopisuj WYŁĄCZNIE NA KOŃCU listy SCENES, ROI_SCENES w run.sh i listy high w yml, a opis w README jako osobną sekcję.
## IZOLACJA
Jeden worktree tematu, gałąź claude-wip/d1-sceny-zloza-ulepszenia, baza 22658678eaffa568310da4b5e54a0108f8917391 (wip + D1-51, 57 scen). Przed pracą git log -1 i git status --short; rozbieżność = BLOCK (nieśledzone raporty NN-*.md w katalogu runs/<ID>/ i .target są oczekiwane, nie commituj ich). Mutacje cofaj przez kopię pliku, nie przez git checkout.
## BRAMKI
Z rust-port/renderer: cargo test bez cech i z gpu (--test-threads=1), cargo +1.100.1 clippy -D warnings (oba) i fmt --check (wersja z CI); run.sh all medium i all high z OSOBNYMI CARGO_TARGET_DIR, jeśli równolegle (klatka portu leży w $CARGO_TARGET_DIR/web_compare); po zmianie src także src-tauri --features gpu3d (clippy, test --lib) i rust-port/client cargo test; cargo +1.88 check; actionlint; node tools/bramki-przed-push.mjs --plan i bramki szybkie; git diff --check.
## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; kolejna runda na tym samym ID i gałęzi, najwyżej 5 rund, potem LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9; progi bez zmian; bez gra/ (web tylko z pinu), engine, view-model i client; bez push, merge, PR, deployu i natywnego uruchamiania aplikacji. Zmiana progu lub decyzja produktowa = DECISION_REQUIRED.
## ŚRODOWISKO
Równolegle działają inne tematy na tych samych 4 rdzeniach: pliki robocze i WORK_DIR trzymaj we własnym podkatalogu /tmp/claude-0/s/218333677448/scratchpad/tmp-zloza, nie zmieniaj cudzych katalogów ani procesów. Ustaw CARGO_PROFILE_DEV_DEBUG=0 i CARGO_PROFILE_TEST_DEBUG=0; duże katalogi (target, node_modules, klatki) usuń po użyciu.

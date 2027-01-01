# DISPATCH R-CLAUDE-R3D-D2-WETERAN-HOVER-20261231 (dział D2 OKNO, pozycja D2-71)
TEMAT: R-CLAUDE-R3D-D2-WETERAN-HOVER-20261231 · RUNDA: 1/10 · DATA: 2026-12-31 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: haiku, medium na wszystkich etapach (praca nie-3D)

## WYZWALACZ
Najechanie na gwiazdki weterana w oknie map3d nie pokazuje podpowiedzi.

## WZORZEC (web, pin 07d2fbd72, tylko git show / git grep gra/src)
gra/src/main.ts:32242-32260 i :32345 (kiedy, dla kogo, treść, wygląd, położenie). Spisz dokładnie z plik:linia i klucze tekstów.

## NAJPIERW
Zbadaj, jak okno wskazuje jednostkę pod kursorem (gpu3d/plate_pick.rs, pick jednostek), jak pokazuje warstwy nad mapą (gpu3d/hint.rs z D2-70, dymek heksa jeśli jest w wip) i skąd bierze gwiazdki weterana (veteranStars w ramce).

## GOAL
Najazd na gwiazdki weterana w oknie 3D pokazuje tę samą podpowiedź co web, dla własnych i obcych jednostek.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/R-CLAUDE-R3D-D2-WETERAN-HOVER-20261231/tabela.md: element → web plik:linia → port przed i po → ZROBIONE / RÓŻNICA / BRAK.
2. Test przez prawdziwą pętlę okna (ruch kursora), czerwieniejący po cofnięciu; jednostka ukryta we mgle nie zdradza się, jeśli web jej nie pokazuje.
3. Istniejące testy nie usunięte ani nie osłabione. Bramki zielone.

## ALLOWLISTA
src-tauri/src/gpu3d/** (bez scene.rs, siege_tests.rs), src-tauri/frontend-v2/src/battlePanels/**, locales/**, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-WETERAN-HOVER-20261231/**.
NIE: rust-port/, .github/, gra/.

## IZOLACJA
Worktree i gałąź claude-wip/d2-weteran, baza 95b4b156a637c32d4fe04391f78364c99ef6d7ae (wip). Równolegle D2-81 i D2-17 scalają gpu3d i front: zmiany małe, wypisz próbne scalenia. Nowe testy bez adaptera GPU: użyj test_gpu::no_adapter, jeśli jest w bazie.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test funkcji tekstu bez ruchu kursora przez pętlę okna niczego nie dowodzi. Natywne okno i Windows: NIE_ZMIERZONO.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib, clippy z cechą i bez, cargo fmt --check, git diff --check; frontend-v2: tsc, node --test, npm run check, harnessy i18n; node tools/bramki-przed-push.mjs; po zmianie lib.rs także bridge_contract.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; limit 10 rund.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji. Pliki pomocnicze tylko w worktree tematu lub w katalogu logów.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-WETERAN-HOVER-20261231/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).
Każde cargo test uruchamiaj z limitem czasu WEWNĄTRZ blokady: `flock <lock> timeout -k 10 900 cargo test …`; limit nałożony na sam flock zostawia osierocony test, który trzyma blokadę innym tematom.
Gdy temat zmienia src-tauri/src/lib.rs, bramką jest też: rust-port/engine, cargo test --test bridge_contract (test czyta treść lib.rs).
Nowa reguła wip (D5-24): po dodaniu, usunięciu lub zmianie nazwy pliku w rust-port/engine/tests/*.rs uruchom w rust-port/engine python3 tests/suites/generate.py i zatwierdź wynik; konfliktów w tests/suites/* nie rozwiązuj ręcznie.
Uwaga z wip (D1-15+39): nowe literały MeshBatch w rust-port/renderer wymagają pola sort_point.
Zasada z wip (D5-50): bramka przed zakończeniem rundy, z katalogu głównego worktree: node tools/bramki-przed-push.mjs (kod 1 = czerwone, 2 = niesprawdzone; wynik wpisz do raportu), o ile plik jest w bazie. Nowy krok lub ścieżka CI → wpis w tools/bramki-przed-push.map.json; nowy tools/dom-harness/run-*.mjs → do CI albo tools/dom-harness-ci-exceptions.json z powodem.
STAŁA DYSPOZYCJA WŁAŚCICIELA (2026-12-24): zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72, git show / git grep gra/src). Jeśli web rozstrzyga sprawę, zrób dokładnie jak w webie i zapisz to w raporcie z odnośnikiem plik:linia; świadomych różnic „bo lepiej” nie wprowadzaj. DECISION_REQUIRED tylko wtedy, gdy widzisz konflikt lub nierozwiązany problem, web sprawy nie pokazuje albo dotyczy ona rzeczy spoza gry (limit rund, uprawnienia, środowisko). Dotyczy też Final Control („DO DECYZJI CZŁOWIEKA”).
Gdy temat zmienia src-tauri/frontend-v2 lub locales/, bramkami są też kroki frontend-v2.yml: npm run harness:i18n, npm run typecheck:harness, npm run harness:i18n:mutate (bramki-przed-push ich nie uruchamia).
REGUŁA KOD-EN (wip od 25752064e, blokująca w CI): komentarze i nazwy testów w nowych liniach WYŁĄCZNIE po angielsku (bez polskich słów, także bez znaków diakrytycznych); w kodzie żadnych polskich znaków. Dane gry i oczekiwane teksty w kodzie: `i18n-allow: <powód>` w tej samej linii albo wpis w tools/i18n/kod-en-dopuszczenia.tsv (można go dopisać poza allowlistą). Sprawdzenie na zatwierdzonym commicie gałęzi, w każdej roli: node tools/i18n/check-new-code-en.mjs --base <baza z IZOLACJI> --head HEAD (kod 0). Opisy commitów i raporty zostają po polsku.
Rust: CI używa 1.100.1. Wszystkie polecenia cargo uruchamiaj z RUSTUP_TOOLCHAIN=1.100.1 (toolchain jest zainstalowany; nie zmieniaj domyślnego, bo pracują na nim inne tematy).
Od wip f054416f0 (D5-70) node tools/bramki-przed-push.mjs przy zmianie frontend-v2 lub locales uruchamia też kroki frontu, mutacje i18n i harness kreatora (ok. 2-3 min): ustaw limit czasu co najmniej 10 min. Kod 2 z powodu node_modules lub pinów weba to brak środowiska: wykonaj podane polecenie w worktree albo wpisz NIESPRAWDZONE.
Zasada z wip (D5-53): test lub narzędzie frontu, które czyta NOWY pin weba (inny niż już wpisane), wymaga wiersza w .github/scripts/web-pins.tsv, a dla frontend-v2 także wpisu w tools/bramki-przed-push.map.json i w FRONTEND_CI_PINS w jego teście. Pin 07d2fbd72 sprawdź w web-pins.tsv przed użyciem w nowym teście.
Zasada z wip (D5-72): zmiana w rust-port/client wymaga node tools/bramki-przed-push.mjs --pelne przed oddaniem rundy; nowy crate z testami wymaga kroku cargo test w CI.
Nowa reguła wip (D5-82): każdy nowy plik *.json i generator gen-* w src-tauri/src/gpu3d/testdata musi mieć wpis w src-tauri/frontend-v2/tools/testdata-gen.registry.json (generators albo manual z powodem, po angielsku); bramka: w src-tauri/frontend-v2 node --test tools/testdata-gen.test.mjs. Rejestr dopisz do allowlisty.
MODELE 2026-12-30 (zastępuje wcześniejsze przydziały): prace 3D = sonnet, effort high; pozostałe = haiku, effort medium; wszystkie role. Przy pracy nad grafiką dispatch zawiera dokładny opis wyglądu i wzorce (web na pinie, plik:linia, zrzuty).
LIMIT RUND 2026-12-30 (wip 204a9f119, decyzja właściciela): do 10 rund na jedno ID bez pytania (zastępuje wcześniejsze 5).
Po 5 nieudanych rundach Haiku rundy 6-10 robi Sonnet medium (skrypt sam; wip 93e2e7736).
Po D1-26 (claude-d1-okno-lista-fc@918de8e55, info D1 dot. D2-49): lista okna trzyma SharedBatch = Arc<MeshBatch>; nowe grupy okna muszą trafić do gpu/list_cache.rs i do testu exported_batches w scene.rs.

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-weteran-fc → integracja orkiestratora.

## DOPISEK, RUNDA 2/10
Runda 1 to sam pomiar (BLOCK) — teraz WDRÓŻ całość wg planu A-E z 10-operator-r1.md: pick gwiazdek w gpu3d, tekst jak gra/src/game/veteran.ts (ustal wins vs stars i pokaż plik:linia; czego ramka nie daje dla obcych, sprawdź, czy da się to dodać w src-tauri, inaczej RÓŻNICA), dymek przy kursorze w warstwie nad mapą (battlePanels, jak podpowiedzi D2-70), test przez prawdziwą pętlę okna, bramki. Możesz wywoływać publiczne funkcje rust-port/renderer; gdy naprawdę potrzebne jest udostępnienie istniejącej funkcji, rust-port/renderer/src/** jest w allowliście (tylko udostępnienie). Sam pomiar nie jest wynikiem rundy.

## DOPISEK, RUNDA 3/10 (blokada usunięta)
D2-99 jest na wip: gwiazdki weterana rysuje gpu3d/sign_list.rs. Wip scalono do gałęzi; wdróż podpowiedź wg kryteriów końca (test przez prawdziwy ruch myszy w oknie, własne i obce widoczne jednostki, nic we mgle i przy gwiazdkach odciętych przez LOD, tekst z locales). Bramka diff-check liczy się dla zmian tematu względem wip (3 kropki).

## DOPISEK, RUNDA 4/10 (po raporcie rundy 3)
„Zakres za duży na jedną rundę” nie jest blokadą: zbuduj punkty 1-7 z planu w 18-operator-r3.md w tej rundzie, po kolei, z commitem po każdej działającej warstwie (pick i test; tekst; dymek; wpięcie w ruch kursora), żeby praca nie przepadła. Czasu i kroków nie brakuje; uruchom bramki i opisz wyniki.

## DOPISEK, RUNDA 5/10 (po raporcie rundy 4)
Krok 1 (pick gwiazdek, commit „veteran_stars_unit_at”) jest zrobiony. Teraz kroki 2 i 5 oraz test pętli okna, potem 3-4 (dymek i moduł frontu z testem, tekst z locales) i tabela.md; commit po każdej działającej warstwie. Pełne bramki dopiero na końcu; na cudze białe znaki w runs innych tematów nie reaguj (git diff --check licz dla zmian tematu). Brak node_modules: zrób symlink do katalogu podanego w promptcie. Stopka commita bez nazwy modelu.

## DOPISEK, RUNDA 6/10 (Sonnet medium)
Zrobione: krok 1 (pick, plate_pick::veteran_stars_unit_at) i krok 2 (teksty w locales). Dokończ w tej rundzie całość: krok 5 (ruch kursora w runtime.rs), kroki 3-4 (dymek, moduł frontu z testem), test pętli okna (fixturę z jednostką z gwiazdkami zbuduj w teście), tabela.md i bramki. Czekanie na wspólną blokadę cargo jest normalne: uruchamiaj cargo z długim limitem w tle i nie kończ rundy z tego powodu.

## DOPISEK, RUNDA 7/10 (konflikt z wip po Final Control rundy 6)
Scalenie z bieżącym wip koliduje w src-tauri/src/gpu3d/runtime.rs. Scal origin/rust-port-wip/civ3-claude-20261220 przez merge --no-ff (bez rebase), rozwiąż konflikty tak, by zachować obie strony (zachowanie i wszystkie testy), pełne bramki na scalonym drzewie. Bez nowych funkcji. Zakres i git diff --check licz względem wip (3 kropki).

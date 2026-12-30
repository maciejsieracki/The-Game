# DISPATCH R-CLAUDE-R3D-D2-MINIMAPA-KAMERA-20261230 (dział D2 OKNO, pozycja D2-14)
TEMAT: R-CLAUDE-R3D-D2-MINIMAPA-KAMERA-20261230 · RUNDA: 1/10 · DATA: 2026-12-30 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: sonnet, high na wszystkich etapach (praca 3D)

## WYZWALACZ
W porcie minimapa (frontend-v2) i kamera okna 3D muszą działać razem jak w web: klik w minimapę przesuwa kamerę, a ramka widoku na minimapie pokazuje to, co widać. Zmierz, co z tego dziś nie działa w trybie okna map3d.

## WZORZEC (web, pin 07d2fbd72, tylko git show)
- gra/src/main.ts:26955-27000 (minimapLayers, onMinimapClick: kamera leci do heksu, zoom bez zmian; getMinimapData), :17431 i okolice (computeViewport).
- gra/src/map/minimap.ts (computeViewport, getMinimapData), gra/src/ui/minimapHud.ts, minimapLayout.ts (wygląd ramki, klik, przeciąganie jeśli web je ma).

## NAJPIERW
Stan PRZED: testy minimapy, cameraFocus i kamery gpu3d. Spisz każde zachowanie minimapy w web i jego odpowiednik w porcie (kto zna położenie, oddalenie i obrót kamery 3D). Zmierz, zanim zaczniesz zmieniać: część może już działać, wtedy tylko test.

## GOAL
W trybie okna 3D klik w minimapę przesuwa kamerę 3D w to samo miejsce co w web, a ramka widoku na minimapie pokazuje rzeczywisty widok kamery 3D po przesunięciu, przybliżeniu i zmianie rozmiaru okna.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-minimapa.md: zachowanie → web (plik:linia) → port przed i po → ZROBIONE / RÓŻNICA (dlaczego) / BRAK ŹRÓDŁA.
2. Klik w minimapę: cel kamery jak web, zoom bez zmian.
3. Ramka widoku zgodna z kamerą 3D (porównanie liczbowe z projekcją kamery) przy trzech oddaleniach, przy krawędzi mapy i po zmianie rozmiaru okna.
4. Ruch kamery z klawiatury, myszy i krawędzi w oknie 3D aktualizuje ramkę bez klikania w main; bez nadmiarowego ruchu zdarzeń co klatkę, gdy kamera stoi (zmierzone).
5. Test przez prawdziwą pętlę okna 3D i prawdziwy kod frontu, czerwienieje po cofnięciu. Istniejące testy nie usunięte ani nie osłabione. Bramki zielone.

## ALLOWLISTA
src-tauri/src/gpu3d/** (bez scene.rs), src-tauri/src/lib.rs i src-tauri/capabilities (tylko jeśli konieczne), src-tauri/frontend-v2/**, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-MINIMAPA-KAMERA-20261230/**.
NIE: scene.rs, renderer, rust-port/engine/src, .github/, gra/.

## IZOLACJA
Worktree i gałąź claude-wip/d2-minimapa-kamera, baza 7fe290dc01f277de2250f8f15be0781ef6560399 (wip). Zakres liczony względem niej. Równolegle D2-70 (map_click.rs, battle_panels.rs, panel_window.rs, frontend) i D2-78 (pętla okna gpu3d, frontend) mogą wejść na wip wcześniej, a D2-91 i D2-92 czekają na integrację (origin/rust-port-wip/claude-d2-esc-nakladki-fc, claude-d2-pixelratio-fc): wypisz próbne scalenie z nimi; zmiany w runtime.rs jak najmniejsze.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test funkcji computeViewport z ręcznie podaną kamerą niczego nie dowodzi, jeśli prawdziwa kamera 3D nie dociera do minimapy. Natywne okno i Windows: NIE_ZMIERZONO.

## BRAMKI
node --test obu testów, actionlint, tools/cargo-locked-check.mjs, git diff --check, własna kontrola w trybie blokującym na zmianach tego tematu. Kod i komentarze po angielsku. Linia Claude-Session w commicie jest dozwolona. Raport etapu zapisz jako plik .md w runs/<ID>/ (10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, 13-final-control-r1.md).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK DZIAŁU D5 — RUNDA 2 (24.12, rozstrzygnięcie techniczne po Obronie r1)

1. B7, baza lokalna: polecenie w mapie ma liczyć zakres tak jak CI dla nowej gałęzi: baza zerowa (40 zer) + te same kandydatury i fallback, zamiast `{BAZA}`. Wynik lokalny obejmuje wtedy wszystkie własne commity gałęzi. Przypadek dev2 z raportu Obrony (gałąź od main) ma dać ten sam kod wyjścia co CI; test na tymczasowym repozytorium. Jeżeli test mapy wymaga `{BAZA}`, dostosuj test z powodem. Opis rozbieżności bazy usuń albo popraw do stanu faktycznego (kolejny push w CI sprawdza tylko nowe commity, lokalnie cała gałąź).
2. B5, istniejące polskie nazwy: port ma wiele polskich nazw w kodzie i danych (np. `koszt_armii`, `ruchLeft`, klucze i18n). Nowa linia, która ich tylko używa, nie może czerwienić. Polskie słowa BEZ znaków diakrytycznych blokują wyłącznie w komentarzach i nazwach testów, i tylko jako zwykłe słowa: nie wewnątrz odwróconych apostrofów i nie jako część nazwy (snake_case, camelCase, kebab-case, ścieżka, wywołanie `nazwa(`, `obiekt.pole`). W kodzie, literałach i komunikatach są ostrzeżeniem, bez wpływu na kod wyjścia. Słowa ZE znakami diakrytycznymi blokują jak dotąd, z tym samym wyjątkiem w komentarzach dla cytatu w odwróconych apostrofach (nazwa z danych gry, np. `Włócznik`).
3. Powtórz pomiar z NAJPIERW oraz próbki 1266 pojedynczych pushów: ile trafień blokuje, ile ostrzega, w podziale na rodzaje; próbka co najmniej 60 blokujących trafień bez diakrytyków z oceną ręczną i przykładami linii. Próg z B5 (mniej niż 1 pomyłka na 20) dotyczy zbioru blokującego.
4. W raporcie r2 sprostuj zdanie „160/160 polskie, 0 pomyłek” z r1 i zaktualizuj propozycję 3 zdań dla działów (B8).
# DISPATCH R-CLAUDE-R3D-D2-MINIMAPA-KAMERA-20261230 (dział D2 OKNO, pozycja D2-78)
TEMAT: R-CLAUDE-R3D-D2-MINIMAPA-KAMERA-20261230 · RUNDA: 1/10 · DATA: 2026-12-30 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: sonnet, high na wszystkich etapach (praca 3D)

## WYZWALACZ
Przy otwartych oknach modalnych okno 3D nadal może reagować na najazd myszą, zmieniać kursor i przesuwać mapę krawędzią ekranu. W web mapa jest wtedy zablokowana.

## WZORZEC ZACHOWANIA (web, pin 07d2fbd72, tylko git show)
- gra/src/main.ts:6733-6753 isWorldMapUnitMode (panel miasta, pre-bitwa, bitwa, podsumowanie, łączenie/wybór/podział armii, oblężenie, wybór jednostki miasta).
- gra/src/main.ts:2180-2220 cameraControllerOpts: blockPointerAt, blockWheelAt (kółko działa także przy zakładaniu miasta i ulepszeń; blokowane tylko nad panelem), edgePanActive.
- Dalsze użycia tej bramki: main.ts :6789, :6994, :7139, :7313, :32243-32289, :32725, :43936, :44202. Sprawdź CameraController w gra/src, co dokładnie blokuje.

## NAJPIERW
Stan PRZED: testy gpu3d i frontu dotyczące najazdu, kursora, edge-pan i kółka. Spisz każdy stan z web i jego odpowiednik w porcie (które okna i panele istnieją, jak okno 3D się o nich dowiaduje).

## GOAL
Otwarte okna zatrzymują w oknie 3D najazd, kursor i przesuwanie krawędzią dokładnie w tych stanach co w web, a po zamknięciu wszystko wraca.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-blokady.md: stan → web (plik:linia; co blokuje: najazd, kursor, edge-pan, kółko, klik) → port przed i po → ZROBIONE / RÓŻNICA (dlaczego) / BRAK OKNA W PORCIE.
2. Każde istniejące w porcie okno z listy blokuje to samo co w web; nie blokuje więcej (kółko i klawisze jak web).
3. Po zamknięciu ostatniego okna (także kilku naraz, w dowolnej kolejności) blokada znika; nie zostaje zawieszona po zamknięciu bitwy, wczytaniu gry ani nowej grze.
4. Test przez prawdziwą pętlę okna 3D i prawdziwą drogę stanu z frontu, czerwienieje po cofnięciu. Istniejące testy nie usunięte ani nie osłabione. Bramki zielone.

## ALLOWLISTA
src-tauri/src/gpu3d/** (bez scene.rs), src-tauri/src/lib.rs i src-tauri/capabilities (tylko jeśli konieczne), src-tauri/frontend-v2/**, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-MINIMAPA-KAMERA-20261230/**.
NIE: scene.rs, renderer, rust-port/engine/src, .github/, gra/.

## IZOLACJA
Worktree i gałąź claude-wip/d2-blokada-okien, baza 0023b7f57fc450e8d93bbe953a53885e4e417437 (wip). Zakres liczony względem niej. Równolegle D2-92 (runtime.rs), D2-70 (map_click.rs, battle_panels.rs, panel_window.rs, frontend) i D2-91 (window_keys.rs, mapWindowKeys.ts) mogą wejść na wip wcześniej: wypisz próbne scalenie z claude-wip/d2-pixelratio, claude-wip/d2-podpowiedzi i claude-wip/d2-esc-nakladki; zmiany w runtime.rs jak najmniejsze.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test funkcji zwracającej flagę „zablokowane” niczego nie dowodzi, jeśli pętla okna jej nie czyta albo front jej nie wysyła. Natywne okno i Windows: NIE_ZMIERZONO.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib, clippy z cechą i bez, cargo fmt --check, git diff --check; frontend-v2: tsc, node --test, npm run check, harnessy i18n; node tools/bramki-przed-push.mjs; po zmianie lib.rs także bridge_contract.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; limit 10 rund.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji. Pliki pomocnicze tylko w worktree tematu lub w katalogu logów.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-MINIMAPA-KAMERA-20261230/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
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
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-minimapa-kamera-fc → integracja orkiestratora.

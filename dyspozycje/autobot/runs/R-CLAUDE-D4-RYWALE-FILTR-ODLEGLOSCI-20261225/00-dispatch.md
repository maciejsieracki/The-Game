TEMAT: R-CLAUDE-D4-RYWALE-FILTR-ODLEGLOSCI-20261225
RUNDA: 1/5
DATA: 2026-12-25
DOMAIN: GAME
ŚCIEŻKA: A (Workflow)
MODEL + EFFORT per rola: opus/low dla Operatora, Evaluatora, Obrony i Final Control (generator mapy pod 3D)

## WYZWALACZ
Pozycja 30 sekcji D4 w ZADANIA-DZIALOW.md: miasta rywali tego samego typu co gracz przechodzą do planu startu bez filtra odległości (start_position.rs:458, 512); sprawdzić z pinem, naprawa tylko przy różnicy.

## KONTEKST
Web: gra/src/game/cluster-start.ts:134-345 (sloty obce z filtrem odległości; pendingSameTypeRivalHexes przekazane bez filtra, użyte jako zajęte pola przy drugim fotelu), gra/src/main.ts:11057-11193 spawnPendingSameTypeRivals (komentarz przy zerowaniu listy: „Pre-plan z mapgen zostaje tylko do podglądu UI — nie używamy go do spawnu”; kandydaci liczeni od nowa wokół założonej stolicy, potem canFoundCity), gra/src/game/cities.ts:1296-1311 (progi 3 i 5).
Port: rust-port/engine/src/domain/start_position.rs (build_cluster_start_plan, pending_same_type_rival_hexes), rust-port/engine/src/domain/playable/first_city.rs:325-400 (spawn_pending_same_type_rivals, check_can_found), mapgen/cluster_rivals.rs. Uwaga: opis luki w render_frame.rs mówi, że podświetlenie budowy trzyma 5 heksów od każdego miasta, a web 3 od miasta-państwa; ustal, czy ta sama różnica dotyczy zakładania miast na starcie (check_can_found), i zmierz ją.

## GOAL
Po założeniu pierwszego miasta gracza sesja portu ma te same miasta-państwa typu gracza i te same miasta obcych cywilizacji (pozycje, właściciele, kolejność, nazwy, liczba odrzuconych) co web, a strzeże tego test z wektorami z uruchomionego pinu.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Ustalone z kodu pinu i portu, z plikiem i linią: czy lista bez filtra wpływa na założone miasta, czy tylko na podgląd i drugi fotel.
2. Pomiar web i port do stanu PO założeniu pierwszego miasta w miejscu startu: co najmniej 12 map (Malenki i Mały, 4 typy świata, co najmniej 3 seedy, domyślna i największa liczba miast-państw), w tym co najmniej 3, w których web odrzuca któregoś kandydata z powodu odległości. Porównane: pozycje, właściciele, nazwy, kolejność i liczba miast, lista odrzuconych.
3. Dodatkowo 3 mapy, na których gracz zakłada miasto na innym dozwolonym polu kręgu startu niż środek.
4. Kod webu uruchomiony naprawdę (funkcje pinu, także spawnPendingSameTypeRivals wyciągnięte z main.ts bez zmiany treści, sposób opisany), nie przepisany.
5. Każda różnica ma ustaloną przyczynę i jest naprawiona jak w webie; różnica w pliku poza allowlistą: BLOCK z nazwą pliku.
6. NOWY test tests/p6_d4_rival_distance.rs: co najmniej 5 konfiguracji, w tym odrzucenie z powodu odległości i inne pole założenia.
7. Nietautologiczność: co najmniej 3 mutacje (próg 3 → 5 i 5 → 3, pominięte sprawdzenie odległości, inna kolejność kandydatów) czerwienią test; cofnięte przez kopię pliku.
8. Zielone także: p6_d4_start_hex, p6_d4_start_city_names, p6_d4_genopts_session.

## ALLOWLISTA
rust-port/engine/tests/p6_d4_rival_distance.rs, rust-port/engine/tests/p6_d4_rival_distance_vectors/**; rust-port/engine/tests/suites/** i rust-port/engine/Cargo.toml wyłącznie jako wynik tests/suites/generate.py; tylko przy udowodnionej różnicy: rust-port/engine/src/domain/start_position.rs, rust-port/engine/src/domain/mapgen/cluster_rivals.rs; dyspozycje/autobot/runs/R-CLAUDE-D4-RYWALE-FILTR-ODLEGLOSCI-20261225/**
NIE zmieniasz playable*.rs ani playable/** (pozycja 7 w toku); różnica leżąca tam: BLOCK z opisem i zmierzonym zakresem.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Wektory wyłącznie z uruchomionego kodu pinu (07d2fbd72f758705f8e1d59cc4968027ffbafe75). Najpierw identyczność wejścia i mapy, potem algorytm. Konfiguracji niezmierzonej nie wolno opisać jako zgodnej. Limit 10 min na mapę webu; przekroczenie to NIE_ZMIERZONO. Brak różnicy jest poprawnym wynikiem: wtedy kodu gry nie zmieniasz.

## IZOLACJA
worktree /tmp/claude-0/s/130721666475/scratchpad/wt-rywale-odleglosc, gałąź claude-wip/d4-rywale-odleglosc, baza 025b4ea955b6bcf61e902c360512252ff4802871 (wip). Równolegle działają inne tematy D4 w osobnych worktree; nie dotykaj ich plików ani procesów. Procesy zatrzymuj WYŁĄCZNIE po PID zapisanym przy ich uruchomieniu ($!). Zakazane jest pkill, killall oraz kill z listy pgrep/ps po wzorcu. Na końcu etapu nie zostawiaj procesów w tle ani własnych worktree.

## BRAMKI
RUSTUP_TOOLCHAIN=1.100.1 (wersja z CI, zainstalowana; nie zmieniaj rustup default), CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR; najwyżej 2 ciężkie procesy naraz; niezależne pomiary równolegle w tym limicie, w tle, z zapisem po każdej mapie. Nowy test; PEŁNE suite, w którym on jest (nie filtr); suite z p6_m00_skeleton; suite_guard; python3 tests/suites/generate.py i zatwierdzenie wyniku; cargo fmt --check; cargo clippy --locked --all-targets -- -D warnings (w rust-port/engine); git diff --check; diff wobec bazy = allowlista. Nowy test do 90 s w profilu CI, bez #[ignore]. esbuild instaluj we własnym katalogu roboczym. W gra/ nie uruchamiaj npm run build ani dev. Pełny przebieg --pelne robi kierownik.
KOD-EN (blokuje CI): komentarze i nazwy testów po angielsku, bez polskich znaków w kodzie; dane gry z dopiskiem `i18n-allow: <powód>`. Kontrola z katalogu worktree, ma dać 0 trafień: node tools/i18n/check-new-code-en.mjs --mode error --base 0000000000000000000000000000000000000000 --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --push

## PROCEDURA NAPRAWCZA PRZY FAIL
Evaluator: ponumerowane zarzuty (plik:linia, oczekiwana poprawka). Obrona: PRZYJMUJĘ/ODRZUCAM z dowodem, poprawki na tej samej gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
Najpierw web: jeśli kod pinu rozstrzyga sprawę, robisz jak web, bez pytania, i podajesz plik:linia; DECISION_REQUIRED tylko wtedy, gdy web nie rozstrzyga albo jest konflikt.
Do katalogu src/domain/mapgen/ nie dodawaj nowych plików (test p6_m00_skeleton). Minimalna wersja Rust to 1.88: nie używaj nowszych API.
R-PROC-AUTOBOT.md §9. Bez zmian gra/, bez merge do wip, PR, push, parity-v2, deployu. Osłabienie, #[ignore] lub zmiana istniejących asercji tylko wtedy, gdy stara wartość jest udowodnionym odstępstwem od webu; wymień każdą. Trailer commitów z modelem wykonującym pracę jest poprawny.

## OBIEG
Operator → Evaluator → Obrona (gdy są zarzuty) → Final Control → push -fc przez kierownika działu → integracja orkiestratora.

## DOPISEK KIEROWNIKA DZIAŁU 2026-12-30 (wznowienie rundy 1)
Operatora przerwał limit użycia 2026-12-25, przed raportem. Jego niedokończona praca jest zapisana w commicie „praca przerwana” na tej gałęzi, a pliki robocze w /tmp/claude-0/s/130721666475/scratchpad/wf-rywale-odleglosc. To punkt wyjścia, nie dowód: sprawdź ją krok po kroku, w tym czy w src/ i testach nie została żadna mutacja próbna, i powtórz bramki. Dołączono wip e5fad4d3f; zakres sprawdzaj wobec niego. Ta sama runda 1.

## RUNDA 2 (2026-12-30, kierownik działu, po BLOCK rundy 1)
Web rozstrzyga, więc naprawiamy jak web. Allowlista rozszerzona o rust-port/engine/src/domain/playable/first_city.rs (pozycja 7 dodaje tam jedną linię w push_city, poza obszarem tej poprawki; nie ruszaj push_city). Dołączono wip 3c17d28ee; zakres sprawdzaj wobec niego.
1. Poprawka A: check_can_found używa progu webu MIN_CITY_DISTANCE_START_CITY_STATE = 3 (cities.ts:1119, 1303-1305), z istniejącej funkcji start_position::min_city_distance_start_city_state().
2. Poprawka B: właściciele miast-państw typu gracza są uznani za miasta-państwa od chwili ich założenia, także przy zakładaniu obcych klastrów i we wszystkich dalszych wywołaniach check_can_found (first_city.rs:460, 566, 618): sprawdź każde z nich w pinie i podaj plik:linia.
3. Test p6_d4_rival_distance: lista KNOWN_GAPS pusta i usunięta razem z obsługą; wszystkie założenia wymagane jako równe webowi. Mutacje: cofnięcie A, cofnięcie B oraz jedna własna czerwienią test.
4. Powtórz porównanie na 63 mapach z rundy 1: oczekiwane 0 różnic. Tabela przed i po.
5. Istniejące testy, które padną przez zmianę liczby miast (sesja, start, AI, render, client): każdą zmienioną asercję wymień i pokaż, że nowa wartość wynika z webu. Uruchom PEŁNY silnik podzielony na niezależne części i client.
6. rust-port/engine/tests/p6_d4_civ_capacity.rs ma kopię reguły zakładania z progiem portu (5). Dopasuj samą kopię reguły do poprawionej sesji, tak żeby test walidacji sesji był prawdziwy (uruchom go raz jako ignored). NIE przeliczaj danych CSV ani limitów (data/new-game-limits.json): na próbce co najmniej 6 komórek z tabeli limitów (po 5 seedów, w tym Malenki kontynenty 20% i wyspy 20%) policz, o ile rośnie liczba miast mieszczących się po poprawce, i podaj to w raporcie jako materiał do osobnej decyzji.
Allowlista rozszerzona także o: rust-port/engine/tests/p6_d4_civ_capacity.rs oraz istniejące testy, których asercje zmienia poprawka (wymień je). Reguły zakładania miast poza startem gry (playable.rs, render_frame.rs) nie zmieniasz; jeśli mają ten sam błąd, opisz go z linią jako kandydata.
Doprecyzowanie punktu 6: d4_capacity_control_cells porównuje zapisane CSV, zmierzone starym progiem 5, więc musi dalej liczyć tym progiem. Próg w kopii reguły zrób parametrem: „próg zapisanych danych” (5, nazwany wprost jako sprzed tej poprawki) dla testu kontrolnego i zapisanych danych, „próg sesji” (3) dla walidacji sesji i dla próbki z tego punktu.

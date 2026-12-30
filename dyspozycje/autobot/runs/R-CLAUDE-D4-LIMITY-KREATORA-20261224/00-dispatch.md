TEMAT: R-CLAUDE-D4-LIMITY-KREATORA-20261224
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: GAME
ŚCIEŻKA: A (Workflow)
MODEL + EFFORT per rola: haiku/high dla Operatora, Evaluatora, Obrony i Final Control (nie-3D)

## WYZWALACZ
Pozycja 28 sekcji D4 w ZADANIA-DZIALOW.md. Decyzje właściciela:
- 2026-12-23 (REJESTR-RUST.md na claude/rust-sivvrn, ABC pkt 2b): na mapach mniejszych niż „Normalna” (= Standardowy 168x120), czyli Malenki i Mały, kreator ogranicza wybór liczby cywilizacji i miast-państw; od Standardowego w górę limitu nie ma. To zatwierdzone odstępstwo od webu.
- 2026-12-24 (formularz w sesji D4): podstawą jest wariant „zapas”, czyli co najmniej 90% zmierzonych map mieści wszystko.

## KONTEKST
Dane: rust-port/engine/tests/p6_d4_civ_capacity_data/agregat-pomiar.csv (wiersz = rozmiar × typ × ląd × k_req × c_req; kolumna share_fits; tylko gen = 2). Tabela dla człowieka: TABELA-LIMITOW.md z pozycji 26. Typy zmierzone: kontynenty i wyspy; ląd 20-80% co 10.
Silnik: rust-port/engine/src/domain/mapgen/params.rs (miasta_panstwa_menu_for_map_label ok. 1270, civ_types_menu_for_map_label ok. 1297, land_fraction_percent_opts 962), bridge.rs GetNewGameCatalog i NewGameQueriesDto.
Frontend: src-tauri/frontend-v2/src/controller/{newGameCatalog.ts,newGameQueries.ts}, src/ui/newGameFlow.ts (syncMiastaPanstwaOptions, syncCivTypesOptions, syncAdvLandFromWorldType, wczytanie preferencji ok. 500, buildParams ok. 2272).
Web (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75): gra/src/map/newGameMapDefaults.ts:695-740, gra/src/ui/newGameFlow.ts. Web takich limitów nie ma.

## REGUŁA DO WDROŻENIA
1. Limit cywilizacji zależy od rozmiaru × typu świata × udziału lądu: największa liczba K taka, że dla najmniejszej liczby miast-państw oferowanej przez kreator dla tego rozmiaru KAŻDA oferowana liczba cywilizacji do K włącznie ma share_fits >= 0,90.
2. Limit miast-państw zależy dodatkowo od wybranej liczby cywilizacji: największe C takie, że każda oferowana liczba miast-państw do C włącznie ma dla tej liczby cywilizacji share_fits >= 0,90.
3. Dzięki temu każda para, którą da się wybrać, mieści się w zapasie. Najmniejsza opcja z menu zostaje zawsze, menu nigdy nie jest puste. Jeśli dla najmniejszej pary zapas nie jest spełniony, zgłoś to w raporcie.
4. Para bez pomiaru: przyjmij wynik najbliższej zmierzonej pary z większą lub równą liczbą cywilizacji i miast-państw; gdy takiej nie ma, para nie jest oferowana. Każde takie użycie wymień w raporcie.
5. Udział lądu między zmierzonymi wartościami: niższa zmierzona. Poniżej 20: wartość dla 20. Powyżej 80: wartość dla 80.
6. Pangea i Ziemia nie były mierzone: BEZ limitu, menu jak w webie; raport podaje to wprost jako NIE_ZMIERZONO. Standardowy i większe: bez limitu.
7. Epoki inne niż kamień: te same limity (pomiar był w epoce kamienia); zaznacz to w raporcie.
8. Bieżący wybór ponad limit schodzi do najwyższej dozwolonej wartości: po zmianie rozmiaru, typu świata, udziału lądu lub liczby cywilizacji oraz po wczytaniu zapisanych preferencji. Wartość domyślna ponad limit też jest obniżana.

## GOAL
W kreatorze nowej gry na mapach Malenki i Mały (kontynenty i wyspy) nie da się wybrać ani uruchomić pary „cywilizacje × miasta-państwa”, która w pomiarze mieści się na mniej niż 90% map; na pozostałych rozmiarach i typach wybór jest taki jak w webie.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Tabela limitów powstaje skryptem z agregat-pomiar.csv (dane w rust-port/engine/data/), nie ręcznie; test porównuje ją z CSV i czerwieni się przy rozjeździe.
2. Regułę liczy silnik; frontend tylko pyta i pokazuje. Zmiana mostu jest addytywna: stare żądania bez nowych pól działają i odpowiadają tak samo.
3. Test silnika przechodzi WSZYSTKIE oferowane pary dla 2 rozmiarów × 2 typów × wszystkich udziałów lądu z kreatora i sprawdza share_fits >= 0,90 w CSV (dla par bez pomiaru: reguła 4).
4. Test silnika: Standardowy, Duży, Ogromny, Super Huge oraz Pangea i Ziemia na każdym rozmiarze mają menu identyczne jak dziś.
5. Test frontendu na prawdziwym newGameFlow.ts: zmiana rozmiaru, typu świata, suwaka lądu i liczby cywilizacji obniża wybór do limitu; stare preferencje z wartościami ponad limit też; buildParams wysyła wartość obniżoną.
6. Uruchomiony kreator (harness DOM w Chromium: run-newgame-rust-path.mjs albo run-newgame-current.mjs) pokazuje na mapie Malenki, wyspy, 20% lądu skrócone menu; zrzut albo odczyt DOM w raporcie.
7. Harness newgame web vs port: nowe różnice są tylko skutkiem limitów, wpisane mechanizmem bazy (nie ręcznie) do expected-newgame-diffs.json z kategorią i powołaniem na decyzję właściciela; zero innych nowych różnic.
8. Nietautologiczność: co najmniej 3 mutacje (próg 0,90 → 0,50; pominięcie zależności miast-państw od liczby cywilizacji; brak obniżenia wartości z preferencji) czerwienią testy; cofnięte przez kopię pliku.

## ALLOWLISTA
rust-port/engine/src/domain/mapgen/params.rs, nowy moduł rust-port/engine/src/domain/mapgen/new_game_limits.rs i wpis w mapgen/mod.rs, nowy plik danych rust-port/engine/data/new-game-limits.json i jego wpis w loaderze danych, jeśli loader go wymaga; rust-port/engine/src/bridge.rs (tylko GetNewGameCatalog i jego DTO, addytywnie); rust-port/engine/tests/p6_d4_new_game_limits.rs i rust-port/engine/tests/p6_d4_new_game_limits_data/** (skrypt generujący); rust-port/engine/tests/bridge_contract.rs (tylko rozszerzenie o nowe pola); rust-port/engine/tests/suites/** i rust-port/engine/Cargo.toml wyłącznie jako wynik tests/suites/generate.py; src-tauri/frontend-v2/src/controller/{newGameCatalog.ts,newGameCatalog.test.mjs,newGameQueries.ts,newGameQueries.test.mjs}; src-tauri/frontend-v2/src/ui/newGameFlow.ts i nowy test obok; src-tauri/frontend-v2/src/newGameWizard.fixture.mjs; src-tauri/frontend-v2/src/viewmodel/types.ts (tylko typy nowych pól); src-tauri/frontend-v2/tools/dom-harness/{expected-newgame-diffs.json,run-newgame-current.mjs,run-newgame-rust-path.mjs}; src-tauri/frontend-v2/tools/repin-ui3-manifest.json (tylko wpis o tej różnicy, jeśli strażnik go wymaga); dyspozycje/autobot/runs/R-CLAUDE-D4-LIMITY-KREATORA-20261224/**
Potrzebny plik spoza listy: zakończ BLOCK z nazwą pliku i powodem. Nie zmieniasz ui-params.json (pozycja D6-65), locales (nowych tekstów nie ma), playable*.rs ani playable/** (pozycja 7).

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Limity wyłącznie z CSV pomiaru. Tabela w Markdown nie jest źródłem. Komórek niezmierzonych nie wolno opisać jako zmierzonych.

## IZOLACJA
worktree /tmp/claude-0/s/130721666475/scratchpad/wt-limity-kreatora, gałąź claude-wip/d4-limity-kreatora, baza b2ef3f4547f91cd5a9a9689e378ac2ec16e4e37c (wip). Równolegle działają inne tematy D4 w osobnych worktree; nie dotykaj ich plików ani procesów. Procesy zatrzymuj WYŁĄCZNIE po PID zapisanym przy ich uruchomieniu ($!). Zakazane jest pkill, killall oraz kill z listy pgrep/ps po wzorcu.

## BRAMKI
CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR; najwyżej 2 ciężkie procesy naraz, niezależne kroki równolegle w tym limicie. W rust-port/engine: nowy test, bridge_contract, p6_m02_new_game, p6_d4_genopts_session, suite_guard; python3 tests/suites/generate.py i zatwierdzenie wyniku; cargo fmt --check; cargo clippy --locked --all-targets -- -D warnings. We frontend-v2: wszystkie *.test.mjs, npm run check, harness newgame. git diff --check; diff wobec bazy = allowlista. W gra/ nie uruchamiaj npm run build ani dev.

## PROCEDURA NAPRAWCZA PRZY FAIL
Evaluator: ponumerowane zarzuty (plik:linia, oczekiwana poprawka). Obrona: PRZYJMUJĘ/ODRZUCAM z dowodem, poprawki na tej samej gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
Najpierw web: poza opisanym odstępstwem robisz jak kod pinu, bez pytania, i podajesz plik:linia; DECISION_REQUIRED tylko wtedy, gdy web nie rozstrzyga albo jest konflikt.
Minimalna wersja Rust to 1.88: nie używaj nowszych API.
R-PROC-AUTOBOT.md §9. Kod nowy i komentarze w kodzie po angielsku. Bez zmian gra/, bez merge do wip, PR, push, parity-v2, deployu. Osłabienie, #[ignore] lub zmiana istniejących asercji tylko wtedy, gdy stara wartość jest udowodnionym skutkiem tej decyzji; wymień każdą w raporcie.

## OBIEG
Operator → Evaluator → Obrona (gdy są zarzuty) → Final Control → push -fc przez kierownika działu → integracja orkiestratora.

## RUNDA 2 (2026-12-24, kierownik działu, po BLOCK rundy 1)
Brak main.ts na allowliście był przeoczeniem w dispatchu, nie sprawą dla właściciela. Allowlista rozszerzona o: src-tauri/frontend-v2/src/main.ts (wyłącznie prepareQueries i readCatalog: przekazanie nowych pól i klucz pamięci podręcznej) oraz istniejące testy src-tauri/frontend-v2/src/main.newgame-*.test.mjs albo jeden nowy test main.newgame-limits.test.mjs. Do gałęzi dołączono wip 037c0e9ee; zakres sprawdzaj wobec niego.
Część silnika z 03e040ccc zostaje; zmieniaj ją tylko, gdy wymaga tego frontend albo punkt 4. Zakres rundy:
1. Frontend według listy „Pozostała praca” z raportu rundy 1 i kryteriów 5, 6, 7 dispatchu. Klucz pamięci podręcznej katalogu (baseKey) musi zawierać nowe pola, inaczej po zmianie suwaka lądu lub liczby cywilizacji wróci stara odpowiedź; test ma to wykrywać na prawdziwym main.ts.
2. Domyślny udział lądu nowego typu świata przychodzi dopiero z odpowiedzią silnika (syncAdvLandFromWorldType): limit ma być policzony dla wartości obowiązującej, nie poprzedniej. Żadna droga (szybkie kliknięcie „Dalej”, wczytane preferencje, powrót z ekranu błędu) nie może przepuścić pary ponad limit do buildParams; przetestuj.
3. Mutacja frontendowa (brak obniżenia wartości z preferencji) oraz mutacja klucza pamięci podręcznej czerwienią testy; cofnięte przez kopię pliku.
4. KOD-EN (blokuje CI): komentarze, nazwy funkcji testów i identyfikatory po angielsku; dane gry z dopiskiem `i18n-allow: <powód>`. Przetłumacz polskie nazwy z rundy 1 (testy d4_limity_*, PROG_ZAPAS, pola pomiar/tabela w JSON i podobne). Kontrola z katalogu worktree, ma dać 0 trafień: node tools/i18n/check-new-code-en.mjs --mode error --base 0000000000000000000000000000000000000000 --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --push
5. Bramki na RUSTUP_TOOLCHAIN=1.100.1 (nie zmieniaj rustup default): testy silnika z dispatchu, bridge_contract, fmt, clippy; frontend: npm ci, npm run check, typecheck, wszystkie *.test.mjs, harness kreatora; na końcu node tools/bramki-przed-push.mjs --pelne --cel-cargo <prywatny target>. Kod 2 (niesprawdzone) opisz z powodem.

## DOPISEK KIEROWNIKA DZIAŁU 2026-12-25 (po BLOCK Operatora w rundzie 2)
- Allowlista rozszerzona o src-tauri/frontend-v2/tools/verify-repin-ui3-copies.test.mjs, wyłącznie liczby w oczekiwanych komunikatach M4 i M8 (commit 7b9b2e357). Wynikają z liczby wpisów onlyPort po dodaniu kodu limitów; siła asercji bez zmian.
- Pełny przebieg bramki --pelne wykona kierownik po dołączeniu aktualnego wip, przed -fc. Ocena w tej rundzie nie wymaga go: wystarczą bramki z dispatchu i z punktu 5 rundy 2 bez --pelne. Przerwany przebieg Operatora nie jest dowodem.
- Kryterium 6 wolno spełnić harnessem run-newgame-rust-path (dispatch: „albo”). Kryterium 7: harness bez limitów po stronie portu nie pokazuje różnic, więc brak nowych wpisów jest poprawny; ocenić, czy raport mówi to wprost.
- Obieg: ta sama runda 2, dalej Evaluator.

## RUNDA 4 (2026-12-25, kierownik działu, po BLOCK Obrony rundy 3)
Dołączono wip db5ed1e49; zakres sprawdzaj wobec niego. Funkcja jest oceniona; ta runda usuwa jedną blokadę. Decyzje:
- Blokada 1 (p6_m00_skeleton): wariant (c). Katalog src/domain/mapgen/ jest zarezerwowany dla modułów webu z planu P6-25, a limity są zatwierdzonym odstępstwem od webu. Przenieś new_game_limits.rs do rust-port/engine/src/domain/new_game_limits.rs, wpis pub mod w src/domain/mod.rs, usuń wpis z mapgen/mod.rs, popraw importy i odwołania (bridge.rs, params.rs, testy, generate.py, opis w JSON). Bez zmian p6_m00_skeleton.rs i plików planu P6-25; bez zmiany zachowania.
- Uwaga 2 (podwójne zabezpieczenie w buildParams): przyjęte jako obrona w głąb, bez osobnego testu.
- Uwaga 3 (różne piny harnessów): istniejący stan narzędzi D5, poza tematem.
- Uwaga 6 (reguła powtórzona w atrapie testowej): przyjęta; silnik jest związany z tabelą własnym testem.
- Trailer commitów z modelem wykonującym pracę jest poprawny.
Allowlista rozszerzona o: rust-port/engine/src/domain/new_game_limits.rs i rust-port/engine/src/domain/mod.rs (jeden wpis).
Bramki: PEŁNE suite_g04 i suite_g06 (nie filtry), suite z p6_m00_skeleton, bridge_contract, suite_guard, generate.py --check (oba), fmt, clippy --all-targets, KOD-EN 0 trafień; frontend tylko, jeśli zmienisz jego pliki, inaczej npm run check i main.newgame-limits.test.mjs po scaleniu wip. Bez --pelne (robi kierownik). Nie zostawiaj procesów w tle ani własnych worktree.

## RUNDA 5 (2026-12-30, kierownik działu, po FC PASS-WITH-NOTES rundy 4)
Powód: orkiestrator wstrzymał scalenie f36dde5bd, bo test limitów dopisany na końcu rust-port/engine/tests/bridge_contract.rs koliduje z równoległymi testami D3 w tym samym miejscu. Etap Operatora wykonał kierownik: test new_game_limits_request_is_additive_and_lowers_measured_menus przeniesiony bez zmiany treści i asercji do nowego rust-port/engine/tests/p6_d4_wizard_limits.rs; w bridge_contract.rs zostają tylko linie `new_game_limits: None` wymagane przez typ komendy; tests/suites z generate.py. src/, dane i frontend bez zmian wobec f36dde5bd.
Zakres oceny (krótki): (1) diff wobec f36dde5bd to wyłącznie to przeniesienie, treść testu ta sama; (2) nowy test naprawdę się uruchamia i mutacja progu w new_game_limits.rs go czerwieni; (3) zielone: suite z nowym testem, bridge_contract, suite_guard, suite z p6_m00_skeleton (filtr p6_m00_skeleton), generate.py --check, fmt, clippy --all-targets, KOD-EN 0 trafień, git diff --check. Nic więcej nie uruchamiaj ponownie: reszta jest oceniona w rundzie 4. RUSTUP_TOOLCHAIN=1.100.1. To ostatnia runda limitu 5: zgłaszaj jako FAIL tylko wady tego przeniesienia.
Allowlista rozszerzona o rust-port/engine/tests/p6_d4_wizard_limits.rs.

## RUNDA 6 (2026-12-30): czerwone testy danych na integracji
Orkiestrator: na scaleniu -fc 59870bb18 z wip padają 2 testy: data_compliance::all_29_data_files_parse_with_rust_modules (data_compliance.rs ok. :386, 30 vs 29) i data_loader::data_files_list_matches_directory_contents (data_loader.rs ok. :89). Przyczyna: engine/data/new-game-limits.json nie jest ujęty w probe parsowania i liście plików danych. Poprawka: ująć plik tak jak pozostałe pliki danych (loader/lista/probe), bez osłabiania asercji (aktualizacja liczby i nazwy testu, jeśli zawiera liczbę, jest dozwolona). Uruchom PEŁNE `cargo test --locked` w rust-port/engine (wszystkie testy, nie filtr) i podaj dokładne liczby. Allowlista rundy 6: rust-port/engine/tests/{data_compliance.rs,data_loader.rs}, pliki silnika z listą plików danych (tylko dopisanie pliku), tests/suites/** z generate.py, katalog runu. Modele: rundy 6-10 sonnet/medium (skrypt).

TEMAT: R-CLAUDE-D4-TERENY-8-20261223
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: GAME
ŚCIEŻKA: A (Workflow)
MODEL + EFFORT per rola: opus/low dla Operatora, Evaluatora, Obrony i Final Control (przydział działu D4)

## WYZWALACZ
Decyzja właściciela 2026-12-23: dział D4, co najmniej 3 tematy naraz. Pozycja 7 sekcji D4 (Q54 / MAPGEN-E1, luka L4 ze STAN-MAPGEN), po pozycji 6.

## KONTEKST
Generator portu zna 8 terenów i flagę lasu, a sesja rzutuje je na 4 warianty: PlayableTerrain w rust-port/engine/src/domain/playable.rs (ok. linii 279) i playable_terrain_of w playable_map_gen.rs. Skutek: Góry i Polarny są przejezdne, Pustynia, Łąka i Polarny to Równina, a las zastępuje teren pod nim.
Projekt i lista konsumentów: dyspozycje/autobot/runs/R-CLAUDE-MAPGEN-E1-ROZPOZNANIE-20261221/10-rozpoznanie.md (sekcje 3 i 5, numery linii nieaktualne) oraz STAN-MAPGEN.md w dyspozycje/autobot/runs/R-CLAUDE-D4-STAN-MAPGEN-20261223/ (sekcja 5, wiersz pozycji 7). Web: gra/src/types/hex.ts, units/setup.ts, game/ai.ts, dane terrain-movement.json (pin 07d2fbd72). To hipotezy, każdą potwierdź w kodzie.

## GOAL
Stan sesji przechowuje 8 terenów webu oraz las jako osobną nakładkę, a ruch, bitwa, AI, render i zapis gry używają tych danych tak jak web; stare zapisy nadal się wczytują.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. PlayableTerrain ma 8 terenów, kafel osobne pole lasu; rzutowanie z generatora jest bezstratne: NOWY test tests/p6_d4_terrain8_state.rs porównuje teren i las każdego kafla sesji z wynikiem generatora dla co najmniej 4 map (4 typy świata).
2. Przejezdność i koszt ruchu każdego z 8 terenów, z lasem i bez, są jak w webie: porównanie z wektorami z uruchomionego kodu pinu. Góry i Polarny są nieprzejezdne; start gracza i jednostki startowe nie stoją na nieprzejezdnym heksie.
3. Pełna tabela konsumentów PlayableTerrain i TerrainDto (plik:linia, co robi web, co port robił przedtem, co robi teraz). Każdy konsument jest poprawiony do zachowania webu albo opisany jako reszta z powodem i numerem pozycji (rzeki i złoża należą do pozycji 8, glina i konie do 21).
4. Zapis gry: nowy zapis zachowuje 8 terenów i las (round-trip). Zapis sprzed zmiany się wczytuje: „Forest” daje Równinę z lasem, pozostałe wartości zostają. Test na prawdziwym starym zapisie albo na fixture z repo. Utrata informacji, której w starym zapisie nie ma, jest wymieniona w raporcie.
5. Nietautologiczność: przywrócenie rzutowania Gór na przejezdne wzgórza i usunięcie migracji „Forest” czerwienią testy (każda mutacja osobno, cofnięta przez kopię pliku).
6. Złote skróty map i zapisy ze znacznikami generatora 0, 1 i 2 zachowują ten sam wynik generatora (p6_d4_genopts_session zielony). Zmiana istniejącej asercji tylko z dowodem z pinu, każda wymieniona.
7. Rozmiar odpowiedzi render_session dla mapy 168x120 przed i po; limit 500 000 bajtów (REJESTR-RUST, 2026-12-23) nie jest przekroczony przez ten temat.
8. Pełne cargo test silnika oraz testy client i src-tauri dotykające mapy są zielone; porażki istniejące na bazie potwierdzone na bazie.

## ALLOWLISTA
rust-port/engine/src/domain/{playable.rs,playable_map_gen.rs,playable_movement.rs,render_frame.rs,turn_war_inputs.rs,siege_battle_apply.rs,barbarians.rs,save_migrations.rs,save_load.rs,types.rs,ai_turn_core.rs,ai_turn_exec.rs,ai_turn_attack.rs,ai_auto_siege.rs,tile_yield_view.rs}, rust-port/engine/src/domain/playable/first_city.rs; rust-port/engine/tests/p6_d4_terrain8_state.rs i rust-port/engine/tests/p6_d4_terrain8_vectors/**; istniejące pliki w rust-port/engine/tests, rust-port/client/tests i src-tauri/src wyłącznie w miejscach, które używają zmienionego typu; dyspozycje/autobot/runs/R-CLAUDE-D4-TERENY-8-20261223/**
Frontend: tylko opis, jeśli czegoś wymaga (kandydat), bez zmian. Katalogu mapgen/ NIE zmieniasz.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Kompilacja po dodaniu wariantów nie dowodzi zachowania: ramię „_ =>” potrafi po cichu wchłonąć nowy teren, więc sprawdź każde dopasowanie. Wektory ruchu pochodzą z uruchomionego kodu pinu, nie z portu. Zielony test nie zastępuje porównania z webem.

## IZOLACJA
worktree /tmp/claude-0/s/130721666475/scratchpad/wt-tereny-8, gałąź claude-wip/d4-tereny-8, baza 5395904395af74801fcfa250b145f7a26cd9ec14 (wip połączone z gałęzią -fc pozycji 6). Równolegle działają inne tematy D4 w osobnych worktree; nie dotykaj ich. Procesy zatrzymuj wyłącznie po własnym PID; żadnego pkill ani killall po wzorcu.

## BRAMKI
CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0; ciężkie testy po jednym, długie dziel na niezależne części. cargo fmt --check; cargo clippy --locked --all-targets -- -D warnings (w rust-port/engine i w każdym zmienionym crate); git diff --check; diff wobec bazy = allowlista. Wzór generatora wektorów: rust-port/engine/tests/p6_d4_start_hex_vectors/gen_d4_start_hex_vectors.mjs (esbuild instaluj we własnym katalogu roboczym, nie w gra/).

## PROCEDURA NAPRAWCZA PRZY FAIL
Evaluator: ponumerowane zarzuty (plik:linia, oczekiwana poprawka). Obrona: PRZYJMUJĘ/ODRZUCAM z dowodem, poprawki na tej samej gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Kod nowy po angielsku. Bez zmian gra/, bez merge do wip, PR, push, parity-v2, deployu. Osłabienie, #[ignore] lub zmiana istniejących asercji tylko wtedy, gdy stara wartość jest udowodnionym odstępstwem od webu; wymień każdą w raporcie.

## OBIEG
Operator → Evaluator → Obrona (gdy są zarzuty) → Final Control → push -fc przez kierownika działu → integracja orkiestratora.

## RUNDA 2 (2026-12-24, kierownik działu)
Final Control rundy 1: PASS-WITH-NOTES na 6282b3a4e. Do gałęzi dołączono aktualne wip (09ee50f8a), które w międzyczasie dostało warstwę 3D czytającą teren sesji. Konflikt w render_frame.rs (import i improvement_build_state) rozwiązał kierownik: wersja wip z `build_terrain(tile)` z tego tematu; oceń to scalenie jak zwykłą zmianę. Zakres rundy:
1. Doprowadź testy silnika, client i src-tauri do kompilacji po scaleniu. Znane: rust-port/engine/tests/r3d_sejw_stan_3d.rs:677 używa usuniętego wariantu Forest. Asercje zmieniaj tylko na wartości wynikające z 8 terenów; każdą wymień w raporcie.
2. Test r3d_podswietlenie_budowy: generator wektorów rzutuje dziś teren webu na 4 rodzaje. Usuń to rzutowanie, żeby web liczył na swoim prawdziwym terenie, wygeneruj web.json od nowa z uruchomionego pinu i dopasuj test. Podaj liczby pól przed i po (np. glinianka: 118 w porcie, 72 w webie według D3). Jeżeli po zmianie terenu zostanie różnica, ustal przyczynę; gdy jest nią luka pozycji 8 lub 21, opisz ją z dowodem i nie maskuj.
3. Nowy kod z wip, który czyta teren sesji (render_frame.rs, dane sceny, src-tauri, client): sprawdź, czy nie zakłada 4 terenów, i popraw nieaktualne opisy (np. render_frame.rs:347 „teren tylko z 4 rodzajów”).
4. Kontrakt odpowiedzi mostu: jeżeli odpowiedź na starcie gry lub po ruchu ma nowe pole, dopisz je do RESPONSE_KEYS w tests/r3d_ruch_sciezka_kontrakt.rs; jeżeli nie ma, potwierdź to zielonym testem.
5. Pełny silnik, client i src-tauri zielone; fmt; clippy silnika; git diff --check. Zakres sprawdzaj wobec wip 09ee50f8a, nie wobec bazy rundy 1.
Allowlista rozszerzona o: rust-port/engine/src/domain/overlays_view.rs (jeden wiersz w module testowym, uwaga 1 z FC), rust-port/engine/tests/r3d_podswietlenie_budowy.rs, rust-port/engine/tests/r3d_podswietlenie_budowy_vectors/**, rust-port/engine/tests/r3d_ruch_sciezka_kontrakt.rs, rust-port/engine/tests/r3d_sejw_stan_3d.rs oraz inne testy, które bez zmiany typu się nie kompilują (wymień je).

## RUNDA 3 (2026-12-24, kierownik działu)
Final Control rundy 2: PASS-WITH-NOTES na 79f2e9060. Po dołączeniu aktualnego wip (c4626795912f85b108128533c1344d9b0827cd87) kod się NIE kompiluje: wip dostało wycinkę lasu, ulepszenia (D6-21) i kolejkę budowy gracza (D6-29a), napisane pod dawny teren Forest. Zakres tej rundy to tylko dostosowanie i reguła kodu po angielsku; reszta pracy jest już oceniona.
Konflikty rozwiązane przez kierownika, do oceny jak zwykła zmiana: playable.rs (cofnięcie nieudanej tury: migawka całej mapy z wip zastąpiła dwie osobne z tego tematu), render_frame.rs (połączony opis luki), src-tauri/src/gpu3d/testdata/state-event.json (przebieg z tego tematu + pole „arrives” z wip), testy src/gpu3d (scalone automatycznie).
1. Kod produkcyjny: playable.rs:3772, 3845, 3866, 4039 (warunek lasu przy wycince, wejście budowy, usunięcie lasu przez ulepszenie, koniec wycinki) oraz player_production.rs:231. Las to teraz pole forest kafla, teren pod nim zostaje (Łąka, Równina albo inny z lasem). Wycinka zdejmuje samą nakładkę. Zachowanie ma być jak w pinie; sprawdź, czego web wymaga od heksu (nakładka Las, teren), co zostawia po wycince i co robi z ulepszeniem; podaj plik:linia. Przejrzyj cały diff 09ee50f8a..c4626795912f85b108128533c1344d9b0827cd87 w rust-port i src-tauri/src pod kątem innych miejsc zależnych od 4 terenów, także porównań tekstowych i ramion „_ =>”.
2. Testy: playable.rs:5071, 5166 (moduł testowy), p6_ulepszenia_budowa_r1.rs:68, p6_ulepszenia_budowa_r2.rs:138, 184, 252, 301 i inne, które się nie kompilują lub padają po zmianie terenu. Porównanie z webem ma zostać co najmniej tak samo mocne; asercje zmieniaj tylko na wartości wynikające z 8 terenów i wymień każdą.
3. Nowy test: wycinka lasu na Łące i na Równinie zostawia ten sam teren bez lasu, a zapis i odczyt w trakcie wycinki to zachowuje. Mutacja (wycinka zmienia teren na Równinę) musi go czerwienić; cofnij przez kopię pliku.
4. Reguła KOD-EN (blokuje CI): polskie komentarze, nazwy testów i polskie znaki w nowych liniach. Znane 10 trafień: ai_turn_core.rs:1069, 1070, 1072, 1075 (nazwy terenów, dane gry: dopisz na linii `i18n-allow: <powód>`), playable_movement.rs:70, r3d_podswietlenie_budowy.rs:6, 11, 153, 237, 406 (komentarze: przetłumacz). Numery linii sprzed scalenia. Kontrola z katalogu worktree: node tools/i18n/check-new-code-en.mjs --mode error --base 0000000000000000000000000000000000000000 --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --push; ma dać 0 trafień.
5. Bramki na wersji Rusta z CI (zmienna RUSTUP_TOOLCHAIN=1.100.1, zainstalowana; nie zmieniaj rustup default): pełny silnik podzielony na niezależne części, w tym bridge_contract (na wip zielony, ma być zielony i tu), client, src-tauri z --features gpu3d, fmt, clippy --locked --all-targets -D warnings w silniku, client i src-tauri; generate.py --check; frontend: main.mapState.test.mjs; git diff --check. Zakres sprawdzaj wobec c4626795912f85b108128533c1344d9b0827cd87.
Allowlista rozszerzona o: rust-port/engine/src/domain/player_production.rs, rust-port/engine/tests/p6_ulepszenia_budowa_r1.rs, p6_ulepszenia_budowa_r2.rs, src-tauri/src/gpu3d/testdata/state-event.json, rust-port/engine/tests/suites/** i Cargo.toml (tylko wynik generate.py) oraz inne istniejące testy, które bez zmiany typu się nie kompilują (wymień je).

## DOPISEK KIEROWNIKA DZIAŁU 2026-12-30 (runda 3, wznowienie od Final Control)
Final Control rundy 3 przerwał limit użycia 2026-12-25; Evaluator zakończył PASS-WITH-NOTES bez ustaleń. Dołączono wip e5fad4d3f (konflikty tylko w tests/suites, rozwiązane przez generate.py). Oceniany jest stan po tym scaleniu, zakres wobec e5fad4d3f. Sprawdź też, czy kod z wip od c46267959 nie zakłada 4 terenów. Zmiana wzorca src-tauri/src/gpu3d/testdata/city-panel-march.json, opisana w raporcie Operatora, jest na allowliście.

## DOPISEK KIEROWNIKA DZIAŁU 2026-12-30 (runda 5, po scaleniu z wip)
Stan po scaleniu: baf49fed5. src-tauri z --features gpu3d: gpu3d::arrival::march_tests::a_finished_march_names_its_unit_once pada deterministycznie (3/3, src/gpu3d/arrival.rs:524). Test i fixture testdata/next-army.json przyszły z wip (D2: b091fc8a4, 75fbf96e4). Hipoteza, do potwierdzenia pomiarem: fixture zakłada dawny teren, jak w ustaleniu FC r3. Popraw tylko test (np. płaski teren w zapisie testowym), bez osłabiania asercji. Allowlista rozszerzona o src-tauri/src/gpu3d/arrival.rs (tylko moduł testów). Po poprawce pełne testy src-tauri z gpu3d. Pełny cargo test silnika uruchamiaj z CARGO_BUILD_JOBS=1 (przy 2 rustc dostał SIGKILL z braku pamięci).

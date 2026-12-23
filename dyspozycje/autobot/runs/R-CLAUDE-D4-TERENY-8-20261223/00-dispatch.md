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

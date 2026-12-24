TEMAT: R-CLAUDE-D4-BIOMY-KLIMAT-20261224
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: GAME
ŚCIEŻKA: A (Workflow)
MODEL + EFFORT per rola: opus/low dla Operatora, Evaluatora, Obrony i Final Control (generator mapy pod 3D)

## WYZWALACZ
Pozycja 18 sekcji D4 w ZADANIA-DZIALOW.md: „rozkład biomów/klimatu vs web (statystyka na seedach)”.

## KONTEKST
Web (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75): gra/src/map/generator.ts:165-251 (progi i szum pustyni), 344-425 (reapplyLandTerrain, relief, pasma, klimat), 612-740 (las, siatki pokrycia); gen-helpers.ts.
Port: rust-port/engine/src/domain/mapgen/{terrain_class.rs,relief.rs,coverage.rs,masks.rs,generate.rs}; sesja playable_map_gen.rs (session_generated_map, znacznik CURRENT = 2).
Równość pełnych map jest już strzeżona dla kilkudziesięciu ustawień (p6_d4_golden_maps*, p6_d4_genopts_session, p6_d4_relief_seeds). Pozycja 17 (R-CLAUDE-D4-KONTYNENTY-WYSPY-20261224, w toku, osobny worktree) bada skrajne udziały lądu i skrajne gęstości; tego nie powtarzaj. Tu chodzi o ustawienia domyślne na wielu nowych seedach i o rozkład terenów według szerokości geograficznej.
Wzorce generatorów wektorów: rust-port/engine/tests/p6_d4_relief_seeds_vectors/, p6_d4_golden_maps_vectors/. Kontynenty przy 60-80% lądu liczą się w webie do 60 min; ten temat ich nie obejmuje (pozycja 15).

## GOAL
Dla domyślnych ustawień kreatora rozkład terenów, lasu i klimatu w porcie jest taki sam jak w webie na wielu seedach, a strzeże tego szybki test ze statystyką z uruchomionego pinu.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Pomiar web i port na tych samych ustawieniach domyślnych kreatora (udział lądu, gęstości, liczby cywilizacji i miast-państw wzięte z kodu pinu, plik i linia): 4 typy świata × Malenki i Mały × co najmniej 10 seedów oraz Standardowy 168x120 × 4 typy × co najmniej 2 seedy. Seedy inne niż w istniejących testach.
2. Dla każdej mapy: liczba heksów każdego z 8 terenów, liczba heksów lasu osobno na łące, równinie i wzgórzach oraz te same liczby w co najmniej 8 pasach szerokości geograficznej (r). Dodatkowo skrót pełnej mapy: równość liczb bez równości map nie wystarcza.
3. Każda rozbieżność ma ustaloną pierwszą różniącą się fazę generatora i jest naprawiona jak w webie (linia pinu); jeśli wymaga to pliku spoza allowlisty, BLOCK z opisem. Brak rozbieżności jest poprawnym wynikiem.
4. NOWY test tests/p6_d4_biome_stats.rs z wektorami pinu: co najmniej 3 seedy na typ świata, liczby z kryterium 2 i skrót mapy, komunikat błędu wskazuje teren i pas; bez #[ignore]; łącznie do 3 min w profilu używanym przez CI.
5. Raport ma krótką tabelę rozkładu (średnio % lądu na teren i las, dla typów świata, web i port) oraz sprawdzenie sensu: polarny tylko w pasach, w których tworzy go web, pustynia jak w progach webu. Tabela opisuje web, nie jest propozycją zmian.
6. Nietautologiczność: co najmniej 3 mutacje portu (próg pustyni, granica pasa polarnego, próg lasu) czerwienią nowy test; cofnięte przez kopię pliku.
7. Zielone: nowy test, p6_d4_golden_maps, p6_d4_genopts_session, suite_guard.

## ALLOWLISTA
rust-port/engine/tests/p6_d4_biome_stats.rs, rust-port/engine/tests/p6_d4_biome_stats_vectors/**; rust-port/engine/tests/suites/** i rust-port/engine/Cargo.toml wyłącznie jako wynik tests/suites/generate.py; tylko przy udowodnionej rozbieżności: rust-port/engine/src/domain/mapgen/{terrain_class.rs,relief.rs,coverage.rs,masks.rs,generate.rs}; dyspozycje/autobot/runs/R-CLAUDE-D4-BIOMY-KLIMAT-20261224/**
NIE zmieniasz playable*.rs (pozycja 7).

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Wektory wyłącznie z uruchomionego kodu pinu. Najpierw identyczność wejścia, potem algorytm. Mapy niezmierzonej nie wolno opisać jako zgodnej.

## IZOLACJA
worktree /tmp/claude-0/s/130721666475/scratchpad/wt-biomy-klimat, gałąź claude-wip/d4-biomy-klimat, baza e0b9f0440f8a71dfa7f21541dca57a7d93dfb749 (wip c102d6819 z gałęzią -fc pozycji 25). Równolegle działają inne tematy D4 w osobnych worktree; nie dotykaj ich plików ani procesów. Procesy zatrzymuj WYŁĄCZNIE po PID zapisanym przy ich uruchomieniu ($!). Zakazane jest pkill, killall oraz kill z listy pgrep/ps po wzorcu: Final Control innego tematu zatrzymał tak dziś cudzy przebieg.

## BRAMKI
CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR; najwyżej 2 ciężkie procesy naraz; długie pomiary w tle z zapisem po każdej mapie. Po dodaniu testu w rust-port/engine: python3 tests/suites/generate.py i zatwierdzenie wyniku. Testy z kryterium 7; cargo fmt --check; cargo clippy --locked --all-targets -- -D warnings (w rust-port/engine); git diff --check; diff wobec bazy = allowlista. esbuild instaluj we własnym katalogu roboczym. W gra/ nie uruchamiaj npm run build ani dev.

## PROCEDURA NAPRAWCZA PRZY FAIL
Evaluator: ponumerowane zarzuty (plik:linia, oczekiwana poprawka). Obrona: PRZYJMUJĘ/ODRZUCAM z dowodem, poprawki na tej samej gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Kod nowy i komentarze w kodzie po angielsku. Bez zmian gra/, bez merge do wip, PR, push, parity-v2, deployu. Osłabienie, #[ignore] lub zmiana istniejących asercji tylko wtedy, gdy stara wartość jest udowodnionym odstępstwem od webu; wymień każdą w raporcie.

## OBIEG
Operator → Evaluator → Obrona (gdy są zarzuty) → Final Control → push -fc przez kierownika działu → integracja orkiestratora.

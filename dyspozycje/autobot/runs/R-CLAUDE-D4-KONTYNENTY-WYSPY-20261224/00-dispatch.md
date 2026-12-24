TEMAT: R-CLAUDE-D4-KONTYNENTY-WYSPY-20261224
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: GAME
ŚCIEŻKA: A (Workflow)
MODEL + EFFORT per rola: opus/low dla Operatora, Evaluatora, Obrony i Final Control (generator mapy pod 3D)

## WYZWALACZ
Pozycja 17 sekcji D4 w ZADANIA-DZIALOW.md: „tryby lądu (landFraction/worldDensity) — porównanie z webem dla skrajnych wartości”.

## KONTEKST
Web (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75): gra/src/map/generator.ts, gen-helpers.ts (pangea: 526-662, brzegi: 1231, 3531), newGameMapDefaults.ts:443-515 (resolveLandFraction obcina do 0,15-0,85, gęstości i poziom bazowy złóż).
Port: rust-port/engine/src/domain/mapgen/**, params.rs (resolve_land_fraction, land_fraction_percent_opts), sesja playable_map_gen.rs (session_generated_map ze znacznikiem CURRENT = 2).
Istniejące testy pełnej mapy: p6_d4_golden_maps*, p6_d4_genopts_session. Wzorce generatorów wektorów: rust-port/engine/tests/p6_d4_golden_maps_vectors/, p6_d4_genopts_vectors/.
Równoległa pozycja 25 (R-CLAUDE-D4-RELIEF-SEEDY-20261223, jeszcze niescalona) zbadała 20-80% lądu dla 4 typów na Malenkim i Małym oraz relief low/medium/high, i naprawia w generate.rs strumień losowy po ok. 4,9 mln wywołań (mapa Malenki/kontynenty/1548/80%). Tego nie powtarzaj: tu chodzi o wartości skrajne i pozostałe osie gęstości.
Kontynenty przy 60-80% lądu liczą się bardzo długo (Malenki do ok. 20 min w porcie, web do 60 min). Czasami zajmuje się pozycja 15, nie ten temat.

## GOAL
Dla skrajnych udziałów lądu i skrajnych gęstości świata mapa portu jest identyczna z mapą webu, a strzeże tego test z wektorami z uruchomionego pinu.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Raport podaje, z plikiem i linią pinu, pełny zbiór wartości dostępnych w kreatorze (udział lądu, każda oś worldDensity, typy świata) oraz granice obcinania w generatorze (0,15 i 0,85).
2. Test jednostkowy: resolve_land_fraction portu = resolveLandFraction webu dla wartości poniżej, na i powyżej granic oraz dla braku wartości, dla każdego typu świata.
3. Porównanie heks po heksie (teren, nakładka, rzeki, złoża, wioski) na Malenkim i Małym, co najmniej 40 konfiguracji: najmniejszy i największy udział z kreatora oraz granice generatora (15% i 85%) × każdy typ świata, a dla każdej osi gęstości osobno najniższy i najwyższy poziom, plus wszystkie osie naraz na minimum i na maksimum. Co najmniej 2 seedy na typ świata.
4. Limit 10 min na jedną mapę webu. Mapa ponad limit ma wpis NIE_ZMIERZONO z powodem i nie wchodzi do liczby 40; dla każdej takiej kombinacji zmierz mniejszy udział lądu albo inny seed.
5. Każda rozbieżność ma ustaloną pierwszą różniącą się fazę i jest naprawiona jak w webie (linia pinu). Jeżeli naprawa wymaga pliku spoza allowlisty, zakończ BLOCK z opisem. Rozbieżność znikającą po naprawie strumienia z pozycji 25 tylko opisz i udowodnij (licznik wywołań powyżej progu).
6. NOWY test tests/p6_d4_land_modes.rs obejmuje reprezentatywny podzbiór (każdy typ świata, oba skraje lądu, oba skraje każdej osi) i każdą naprawioną rozbieżność; bez #[ignore], łącznie do 3 min w profilu używanym przez CI. Pełna lista konfiguracji i wyników w katalogu runu.
7. Nietautologiczność: co najmniej 3 mutacje kodu portu (np. granica obcinania, próg gęstości, promień pangei) czerwienią nowy test; cofnięte przez kopię pliku.
8. Zielone: nowy test, p6_d4_golden_maps, p6_d4_golden_maps_108x74, p6_d4_genopts_session, mapgen_gen_opts.

## ALLOWLISTA
rust-port/engine/tests/p6_d4_land_modes.rs, rust-port/engine/tests/p6_d4_land_modes_vectors/**; tylko przy udowodnionej rozbieżności: rust-port/engine/src/domain/mapgen/{params.rs,landsea.rs,coast.rs,coverage.rs,relief.rs,deposits.rs,terrain_class.rs,masks.rs}; dyspozycje/autobot/runs/R-CLAUDE-D4-KONTYNENTY-WYSPY-20261224/**
NIE zmieniasz generate.rs (pozycja 25) ani playable*.rs (pozycja 7).

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Wektory wyłącznie z uruchomionego kodu pinu. Najpierw sprawdź identyczność wejścia (genOpts, etykieta rozmiaru, liczby cywilizacji), potem algorytm. Kombinacji niezmierzonej nie wolno opisać jako zgodnej.

## IZOLACJA
worktree /tmp/claude-0/s/130721666475/scratchpad/wt-kontynenty-wyspy, gałąź claude-wip/d4-kontynenty-wyspy, baza 07653f29fb85bab810c0cd27042e18257eb3e05e. Równolegle działają inne tematy D4 w osobnych worktree; nie dotykaj ich. Procesy zatrzymuj wyłącznie po własnym PID; żadnego pkill ani killall po wzorcu.

## BRAMKI
CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR; najwyżej 2 ciężkie procesy naraz; długie pomiary w tle z zapisem po każdej mapie. Testy z kryterium 8; cargo fmt --check; cargo clippy --locked --all-targets -- -D warnings (w rust-port/engine); git diff --check; diff wobec bazy = allowlista. esbuild instaluj we własnym katalogu roboczym, nie w gra/. W gra/ nie uruchamiaj npm run build ani dev.

## PROCEDURA NAPRAWCZA PRZY FAIL
Evaluator: ponumerowane zarzuty (plik:linia, oczekiwana poprawka). Obrona: PRZYJMUJĘ/ODRZUCAM z dowodem, poprawki na tej samej gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Kod nowy i komentarze w kodzie po angielsku. Bez zmian gra/, bez merge do wip, PR, push, parity-v2, deployu. Osłabienie, #[ignore] lub zmiana istniejących asercji tylko wtedy, gdy stara wartość jest udowodnionym odstępstwem od webu; wymień każdą w raporcie.

## OBIEG
Operator → Evaluator → Obrona (gdy są zarzuty) → Final Control → push -fc przez kierownika działu → integracja orkiestratora.

## DOPISEK KIEROWNIKA DZIAŁU (po FC r1)
Allowlista rozszerzona o wynik generatora zestawów testów po dołączeniu wip: rust-port/engine/Cargo.toml, rust-port/engine/tests/suites/** (tylko przez `python3 tests/suites/generate.py`).

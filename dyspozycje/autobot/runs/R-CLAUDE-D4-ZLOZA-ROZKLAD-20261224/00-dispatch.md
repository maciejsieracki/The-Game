TEMAT: R-CLAUDE-D4-ZLOZA-ROZKLAD-20261224
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: GAME
ŚCIEŻKA: A (Workflow)
MODEL + EFFORT per rola: opus/low dla Operatora, Evaluatora, Obrony i Final Control (generator mapy pod 3D)

## WYZWALACZ
Pozycja 19 sekcji D4 w ZADANIA-DZIALOW.md: „rozkład złóż vs web (statystyka na seedach)”.

## KONTEKST
Web (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75): gra/src/map/gen-helpers.ts:1833-2192 (siatka i pakiety złóż), 12224-12672 (placeDeposits, ensureDepositGridCoverage, stripDepositsFromWater), generator.ts (kolejność faz), deposit-era.ts.
Port: rust-port/engine/src/domain/mapgen/{deposits.rs,coverage.rs,params.rs,generate.rs}.
Równość pełnych map strzegą już p6_d4_golden_maps*, p6_d4_genopts_session, p6_d4_relief_seeds; skrajne ustawienia bada pozycja 17, tereny i las pozycja 18 (w toku, osobne worktree). Tu chodzi o złoża: ustawienia domyślne i trzy poziomy zasobów na nowych seedach.
Web zapisuje część złóż (glina, konie) tylko w nakładce, a nie w polu zloze: licz oba nośniki osobno. Przeniesienie ich do stanu sesji to pozycja 21, a ensureDepositEraMeta po generacji to pozycja 22; tutaj porównujesz wyjście generatora i niczego z nich nie naprawiasz.
Wzorce generatorów wektorów: rust-port/engine/tests/p6_d4_relief_seeds_vectors/, p6_d4_golden_maps_vectors/. Kontynenty przy 60-80% lądu liczą się w webie do 60 min; ten temat ich nie obejmuje (pozycja 15).

## GOAL
Rozkład złóż w porcie jest taki sam jak w webie na wielu seedach i na trzech poziomach zasobów, a strzeże tego szybki test ze statystyką z uruchomionego pinu.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Pomiar web i port na tych samych ustawieniach domyślnych kreatora (wzięte z kodu pinu, plik i linia): 4 typy świata × Malenki i Mały × co najmniej 5 seedów przy zasobach Normalnie oraz co najmniej 2 seedy przy zasobach Mało i Dużo; Standardowy 168x120 × 4 typy × co najmniej 1 seed. Seedy inne niż w istniejących testach. Limit 10 min na mapę webu; przekroczenie to NIE_ZMIERZONO z powodem, nigdy „zgodne”.
2. Dla każdej mapy: liczba złóż każdego rodzaju osobno w polu zloze i w nakładce, liczba każdego rodzaju według terenu heksu, rozkład epok (zlozeMinEra) oraz pokrycie siatki złóż. Dodatkowo skrót pełnej mapy: równość liczb bez równości map nie wystarcza.
3. Każda rozbieżność ma ustaloną pierwszą różniącą się fazę generatora i jest naprawiona jak w webie (linia pinu); jeśli wymaga to pliku spoza allowlisty, BLOCK z opisem. Brak rozbieżności jest poprawnym wynikiem.
4. NOWY test tests/p6_d4_deposit_stats.rs z wektorami pinu: co najmniej 2 seedy na typ świata i wszystkie trzy poziomy zasobów, liczby z kryterium 2 i skrót mapy, komunikat błędu wskazuje rodzaj złoża i teren; bez #[ignore]; łącznie do 3 min w profilu używanym przez CI.
5. Raport ma krótką tabelę rozkładu (średnia liczba każdego rodzaju na 1000 heksów lądu, dla typów świata i poziomów zasobów, web i port) oraz sprawdzenie sensu: brak złóż na wodzie, złoża tylko na terenach dozwolonych regułami webu. Tabela opisuje web, nie jest propozycją zmian.
6. Nietautologiczność: co najmniej 3 mutacje portu (np. rzadkość jednego złoża, warunek terenu, pokrycie siatki) czerwienią nowy test; cofnięte przez kopię pliku.
7. Zielone: nowy test, p6_m02_deposit_river, p6_d4_golden_maps, p6_d4_genopts_session, suite_guard.

## ALLOWLISTA
rust-port/engine/tests/p6_d4_deposit_stats.rs, rust-port/engine/tests/p6_d4_deposit_stats_vectors/**; rust-port/engine/tests/suites/** i rust-port/engine/Cargo.toml wyłącznie jako wynik tests/suites/generate.py; tylko przy udowodnionej rozbieżności: rust-port/engine/src/domain/mapgen/{deposits.rs,coverage.rs,params.rs,generate.rs}; dyspozycje/autobot/runs/R-CLAUDE-D4-ZLOZA-ROZKLAD-20261224/**
NIE zmieniasz playable*.rs (pozycja 7).

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Wektory wyłącznie z uruchomionego kodu pinu. Najpierw identyczność wejścia, potem algorytm. Mapy niezmierzonej nie wolno opisać jako zgodnej.

## IZOLACJA
worktree /tmp/claude-0/s/130721666475/scratchpad/wt-zloza-rozklad, gałąź claude-wip/d4-zloza-rozklad, baza 826b1c77bec6136061b2fb327b53d048004bd45b (wip). Równolegle działają inne tematy D4 w osobnych worktree; nie dotykaj ich plików ani procesów. Procesy zatrzymuj WYŁĄCZNIE po PID zapisanym przy ich uruchomieniu ($!). Zakazane jest pkill, killall oraz kill z listy pgrep/ps po wzorcu.

## BRAMKI
CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR; najwyżej 2 ciężkie procesy naraz; długie pomiary w tle z zapisem po każdej mapie. Po dodaniu testu w rust-port/engine: python3 tests/suites/generate.py i zatwierdzenie wyniku. Testy z kryterium 7; cargo fmt --check; cargo clippy --locked --all-targets -- -D warnings (w rust-port/engine); git diff --check; diff wobec bazy = allowlista. esbuild instaluj we własnym katalogu roboczym. W gra/ nie uruchamiaj npm run build ani dev.

## PROCEDURA NAPRAWCZA PRZY FAIL
Evaluator: ponumerowane zarzuty (plik:linia, oczekiwana poprawka). Obrona: PRZYJMUJĘ/ODRZUCAM z dowodem, poprawki na tej samej gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
Minimalna wersja Rust to 1.88: nie używaj nowszych API.
R-PROC-AUTOBOT.md §9. Kod nowy i komentarze w kodzie po angielsku. Bez zmian gra/, bez merge do wip, PR, push, parity-v2, deployu. Osłabienie, #[ignore] lub zmiana istniejących asercji tylko wtedy, gdy stara wartość jest udowodnionym odstępstwem od webu; wymień każdą w raporcie.

## OBIEG
Operator → Evaluator → Obrona (gdy są zarzuty) → Final Control → push -fc przez kierownika działu → integracja orkiestratora.

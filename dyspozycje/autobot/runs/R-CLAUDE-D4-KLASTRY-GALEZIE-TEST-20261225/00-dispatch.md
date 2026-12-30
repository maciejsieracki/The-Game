TEMAT: R-CLAUDE-D4-KLASTRY-GALEZIE-TEST-20261225
RUNDA: 1/5
DATA: 2026-12-25
DOMAIN: GAME
ŚCIEŻKA: A (Workflow)
MODEL + EFFORT per rola: opus/low dla Operatora, Evaluatora, Obrony i Final Control (generator mapy pod 3D)

## WYZWALACZ
Pozycja 39 sekcji D4 w ZADANIA-DZIALOW.md: gałęzie wyboru środka klastra gracza, których testy nie pilnują. W Final Control pozycji 29 przeżyły trzy mutacje: ścieżka awaryjna bez bramki masy lądu, pominięta lista strict, wymuszony środek, który nie tworzy stolicy.

## KONTEKST
Web: gra/src/map/clusters.ts:752-830 (pickPlayerClusterCenter: strict :762, dalsze kandydatury i ścieżki awaryjne), :2584 i :2660 (forced w układzie środków), :3788-3801 (forced przy pustym klastrze gracza).
Port: rust-port/engine/src/domain/mapgen/cluster_mass.rs (pick_player_cluster_center), cluster_layout.rs, cluster_compute.rs. Istniejący test: rust-port/engine/tests/p6_d4_player_cluster.rs i jego generator wektorów (wzór uruchamiania pinu); raport FC: dyspozycje/autobot/runs/R-CLAUDE-D4-GRACZ-BEZ-KLASTRA-20261224/13-final-control-r1.md, tabela mutacji.

## GOAL
Każda osiągalna gałąź wyboru środka klastra gracza ma wektor z uruchomionego pinu, zgodny w porcie, a zepsucie tej gałęzi czerwieni test.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Lista wszystkich gałęzi wyboru środka klastra gracza w webie (plik:linia) z odpowiednikiem w porcie i oznaczeniem: pokryta dziś, niepokryta, nieosiągalna.
2. Dla każdej niepokrytej gałęzi znaleziona konfiguracja, w której web naprawdę ją wykonuje (dowód: licznik lub ślad w kopii kodu pinu), albo wykazanie z kodu, że jest nieosiągalna w nowej grze. Dopuszczalne są małe mapy testowe podane wprost funkcji pinu i portu (te same heksy), gdy prawdziwa mapa jej nie wywołuje; oznacz je jako syntetyczne.
3. Port zgodny z webem na tych wektorach: środek klastra, liczba wywołań losowania, dalszy układ klastrów. Każda różnica ma przyczynę i jest naprawiona jak w webie.
4. NOWY test tests/p6_d4_cluster_center_branches.rs z tymi wektorami.
5. Trzy mutacje, które przeżyły w pozycji 29 (opis wyżej), czerwienią teraz test, oraz co najmniej jedna mutacja każdej nowo pokrytej gałęzi; cofnięte przez kopię pliku. Gałąź nieosiągalna: mutacja może przeżyć, z dowodem nieosiągalności.
6. Zielone także: p6_d4_player_cluster, p6_d4_start_hex, p6_d4_genopts_session.

## ALLOWLISTA
rust-port/engine/tests/p6_d4_cluster_center_branches.rs, rust-port/engine/tests/p6_d4_cluster_center_branches_vectors/**; rust-port/engine/tests/suites/** i rust-port/engine/Cargo.toml wyłącznie jako wynik tests/suites/generate.py; tylko przy udowodnionej różnicy: rust-port/engine/src/domain/mapgen/{cluster_mass.rs,cluster_layout.rs,cluster_compute.rs}; dyspozycje/autobot/runs/R-CLAUDE-D4-KLASTRY-GALEZIE-TEST-20261225/**
Jeśli funkcja portu nie jest publiczna i test nie może jej wywołać, wolno zmienić samą widoczność na pub w tych trzech plikach i wymienić to w raporcie. NIE zmieniasz playable*.rs ani playable/**.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Wektory wyłącznie z uruchomionego kodu pinu (07d2fbd72f758705f8e1d59cc4968027ffbafe75). Najpierw identyczność wejścia i mapy, potem algorytm. Konfiguracji niezmierzonej nie wolno opisać jako zgodnej. Limit 10 min na mapę webu; przekroczenie to NIE_ZMIERZONO. Brak różnicy jest poprawnym wynikiem: wtedy kodu gry nie zmieniasz.

## IZOLACJA
worktree /tmp/claude-0/s/130721666475/scratchpad/wt-klastry-galezie, gałąź claude-wip/d4-klastry-galezie, baza 025b4ea955b6bcf61e902c360512252ff4802871 (wip). Równolegle działają inne tematy D4 w osobnych worktree; nie dotykaj ich plików ani procesów. Procesy zatrzymuj WYŁĄCZNIE po PID zapisanym przy ich uruchomieniu ($!). Zakazane jest pkill, killall oraz kill z listy pgrep/ps po wzorcu. Na końcu etapu nie zostawiaj procesów w tle ani własnych worktree.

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
Operatora przerwał limit użycia 2026-12-25, przed raportem. Jego niedokończona praca jest zapisana w commicie „praca przerwana” na tej gałęzi, a pliki robocze w /tmp/claude-0/s/130721666475/scratchpad/wf-klastry-galezie. To punkt wyjścia, nie dowód: sprawdź ją krok po kroku, w tym czy w src/ i testach nie została żadna mutacja próbna, i powtórz bramki. Dołączono wip e5fad4d3f; zakres sprawdzaj wobec niego. Ta sama runda 1.
Rusztowanie mutacji (funkcja mutx w cluster_mass.rs i jej wywołania) usunął kierownik; src/ jest równe wip. Łatka do użycia wyłącznie w kopii roboczej: /tmp/claude-0/s/130721666475/scratchpad/wf-klastry-galezie/mutx-harness.patch. Nie może trafić do commita.

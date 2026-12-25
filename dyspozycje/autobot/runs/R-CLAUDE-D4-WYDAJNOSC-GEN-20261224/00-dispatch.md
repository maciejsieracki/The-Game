TEMAT: R-CLAUDE-D4-WYDAJNOSC-GEN-20261224
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: GAME
ŚCIEŻKA: A (Workflow)
MODEL + EFFORT per rola: opus/low dla Operatora, Evaluatora, Obrony i Final Control (generator mapy pod 3D)

## WYZWALACZ
Pozycja 15 sekcji D4 w ZADANIA-DZIALOW.md: czas generacji map vs web, regresje → przyczyna. Główny cel: przyczyna skoku czasu przy 60-80% lądu na kontynentach; web zmierzyć na tych samych ustawieniach, żeby rozstrzygnąć: parytet czy błąd portu.

## KONTEKST
Dane: rust-port/engine/tests/p6_d4_civ_capacity_data/mapy-czas-generacji.csv (kolumny size, typ, land, seed, gen, gen_ms, status; gen 2 = bieżący generator). Malenki kontynenty: przy 20-50% lądu kilka sekund, przy 60-80% część map przekroczyła 120 s, pojedyncze ok. 20 min. Kontynenty 80-85% z runs/R-CLAUDE-D4-KONTYNENTY-WYSPY-20261224/konfiguracje.tsv: web >10 min. Ten sam rozmiar i udział lądu potrafi trwać 2 s albo 20 min zależnie od seeda, więc podejrzana jest pętla powtórzeń albo koszt rosnący z wielkością masy lądu; to hipoteza do sprawdzenia, nie ustalenie.
Port: rust-port/engine/src/domain/mapgen/** (generate.rs, landsea.rs, masks.rs, relief.rs, rivers_*.rs, cluster_*.rs). Web (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75): gra/src/map/**, w tym generator.ts i mapGenProgress.ts (createMapGenTimer mierzy fazy).
Wzorce uruchamiania pinu: rust-port/engine/tests/p6_d4_relief_seeds_vectors/, p6_d4_golden_maps_vectors/. Narzędzia pomiaru z wcześniejszych tematów (tylko odczyt, kopiuj do siebie): /tmp/claude-0/s/130721666475/scratchpad/relief-web, /tmp/claude-0/s/130721666475/scratchpad/relief-tool, /tmp/claude-0/s/130721666475/scratchpad/relief-run.

## GOAL
Wiadomo, która faza i która pętla odpowiada za skok czasu generacji przy 60-80% lądu, czy web robi tę samą pracę, i port nie robi więcej pracy niż web ani nie jest od niego wolniejszy w tej fazie.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Pomiar port i web na identycznym wejściu (genOpts, seed, liczby kreatora wykazane jako równe): co najmniej 6 map kontynentów 60-80% (w tym co najmniej 3 wolne i 2 szybkie z CSV), 2 mapy kontrolne 20-50% i 2 mapy 168x120 z domyślnymi ustawieniami. Limit 30 min na mapę; przekroczenie to NIE_ZMIERZONO.
2. Dla każdej mapy: czas CPU procesu (user) i zegarowy obu stron, z podziałem na fazy, oraz liczniki pracy (iteracje pętli, próby, odwiedzone heksy) w fazie dominującej. Maszyna jest współdzielona, więc wnioski opieraj na liczniku pracy i czasie CPU, nie na zegarze.
3. Przyczyna skoku nazwana: faza, funkcja, plik:linia w porcie i w pinie, wielkość wejścia, od której zależy koszt, i dowód (licznik na mapie wolnej i szybkiej).
4. Rozstrzygnięcie dla każdej mapy: PARYTET (ta sama praca co web) albo BŁĄD PORTU (więcej pracy albo wolniej niż web na CPU w tej samej fazie).
5. Przy BŁĘDZIE PORTU: naprawa, po której mapy są bit w bit takie same jak przed zmianą i jak w webie; czas przed i po. Przy PARYTECIE: kodu gry nie zmieniasz, a w raporcie opisujesz kandydata na przyspieszenie bez zmiany wyniku (gdzie, oczekiwany zysk zmierzony prototypem poza repo, ryzyko).
6. Regresje: porównanie obecnego generatora ze znacznikiem 1 (FAITHFUL) na co najmniej 3 mapach 168x120; jeśli nowszy jest wolniejszy, podana przyczyna.
7. Strażnik bez zegara: jeśli kod się zmienił, test liczący pracę albo wykazujący niezmieniony wynik na mapie, która przed naprawą była wolna; do 60 s w profilu CI, z co najmniej jedną mutacją, która go czerwieni. Bez zmian w kodzie test nie jest wymagany.
8. Zielone: p6_d4_golden_maps (trzy rozmiary), p6_d4_relief_seeds, p6_d4_biome_stats, p6_d4_genopts_session, suite_guard.

## ALLOWLISTA
rust-port/engine/src/domain/mapgen/** (tylko przy BŁĘDZIE PORTU, bez zmiany wyniku generacji); rust-port/engine/tests/p6_d4_gen_work.rs i rust-port/engine/tests/p6_d4_gen_work_vectors/** (tylko gdy kryterium 7 tego wymaga); rust-port/engine/tests/suites/** i rust-port/engine/Cargo.toml wyłącznie jako wynik tests/suites/generate.py; dyspozycje/autobot/runs/R-CLAUDE-D4-WYDAJNOSC-GEN-20261224/** (raporty, skrypty pomiaru, surowe wyniki)
Instrumentacja pomiarowa portu i webu tylko w kopiach w katalogu roboczym, nigdy w commicie. NIE zmieniasz playable*.rs, playable/** (pozycja 7), params.rs w części menu kreatora (pozycja 28).

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Najpierw identyczność wejścia i mapy wynikowej, potem czas. Web uruchamiany z kodu pinu. Mapy niezmierzonej nie wolno opisać jako zgodnej. Przebieg z instrumentacją musi dać tę samą mapę co bez niej.

## IZOLACJA
worktree /tmp/claude-0/s/130721666475/scratchpad/wt-wydajnosc-gen, gałąź claude-wip/d4-wydajnosc-gen, baza d9025d09dce3d4c3ded16518d02fde42beaeaedd (wip). Równolegle działają inne tematy D4 w osobnych worktree; nie dotykaj ich plików ani procesów. Procesy zatrzymuj WYŁĄCZNIE po PID zapisanym przy ich uruchomieniu ($!). Zakazane jest pkill, killall oraz kill z listy pgrep/ps po wzorcu.

## BRAMKI
RUSTUP_TOOLCHAIN=1.100.1 (wersja z CI, zainstalowana; nie zmieniaj rustup default), CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR; najwyżej 2 ciężkie procesy naraz; pomiary niezależnych map prowadź parami w tle, z zapisem po każdej mapie. Testy z kryterium 8; cargo fmt --check; cargo clippy --locked --all-targets -- -D warnings (w rust-port/engine); git diff --check; diff wobec bazy = allowlista. esbuild instaluj we własnym katalogu roboczym. W gra/ nie uruchamiaj npm run build ani dev.
KOD-EN (blokuje CI): komentarze i nazwy testów po angielsku, bez polskich znaków w kodzie; dane gry z dopiskiem `i18n-allow: <powód>`. Kontrola z katalogu worktree, ma dać 0 trafień: node tools/i18n/check-new-code-en.mjs --mode error --base 0000000000000000000000000000000000000000 --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --push

## PROCEDURA NAPRAWCZA PRZY FAIL
Evaluator: ponumerowane zarzuty (plik:linia, oczekiwana poprawka). Obrona: PRZYJMUJĘ/ODRZUCAM z dowodem, poprawki na tej samej gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
Najpierw web: jeśli kod pinu rozstrzyga sprawę, robisz jak web, bez pytania, i podajesz plik:linia; DECISION_REQUIRED tylko wtedy, gdy web nie rozstrzyga albo jest konflikt.
Minimalna wersja Rust to 1.88: nie używaj nowszych API.
R-PROC-AUTOBOT.md §9. Bez zmian gra/, bez merge do wip, PR, push, parity-v2, deployu. Osłabienie, #[ignore] lub zmiana istniejących asercji zakazane.

## OBIEG
Operator → Evaluator → Obrona (gdy są zarzuty) → Final Control → push -fc przez kierownika działu → integracja orkiestratora.

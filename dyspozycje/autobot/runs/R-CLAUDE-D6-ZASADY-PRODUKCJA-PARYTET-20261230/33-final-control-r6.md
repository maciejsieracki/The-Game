# FINAL CONTROL, runda 6 — R-CLAUDE-D6-ZASADY-PRODUKCJA-PARYTET-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZASADY-PRODUKCJA-PARYTET-20261230
GOAL: Nauka z miast, produkcja i wzrost jak w web (pin 07d2fbd72). Ta runda obejmuje tylko etap A, czyli naukę z miast (dopiski rund 4 i 6).

## ZMIANY/COMMIT
Stan oceniany: 82efa17d798e509d3f70e3e19a2d869cd1b17769. Merge-base z bazą 6aa99e606d to 6aa99e606dc03a12d7060d4699e64a6bb750a592.
Poza katalogiem runs zmienionych jest 17 plików, wszystkie w allowliście: ai_turn_research.rs, player_research.rs, playable.rs, turn_economy_loop.rs, turn_economy_inputs_podzial.rs (turn_economy*.rs), p6_produkcja_nauka.rs, p6_produkcja_vectors/ (3 pliki), p6_badania_gracza.rs i p6_tura_ai_d.rs (K5), tests/suites/ (README.md, g08-g12; `generate.py --check` zgodny). Brak zmian w gra/.
Ten etap niczego nie commitował i nie zmienił kodu. Raport nie jest zacommitowany.

## Orzeczenia o zarzutach

1. **NAPRAW** (zarzut zasadny, naprawa już wykonana w adea95d4fe, nic więcej nie trzeba).
   - `state_owner_civ` ma teraz `.or_else(|| (owner == HUMAN_PLAYER_ID).then(|| "grecy".to_owned()))`.
   - Web main.ts:38249-38251 daje fallback wyłącznie dla HUMAN_OWNER_PRIMARY (human-owners.ts:21, wartość 0; w porcie fotel główny to PlayerId 1). Warunek na fotel główny zamiast `is_human` jest więc zgodny z webem.
   - Test `owner_civ_tests` przechodzi. Po tymczasowym usunięciu fallbacku w moim worktree pada (`left: None, right: Some("grecy")`), więc faktycznie go pilnuje.
   - Lib: 274 passed, 0 failed, jak w odpowiedzi.

2. **NAPRAW** (zarzut zasadny, uzupełnienie wykonane; jedna nieprecyzyjna linia, skorygowana niżej, bez nowej rundy).
   - Potwierdzone na pinie: recomputeTradeRoutesNow main.ts:38264 (definicja :18649), manualWorkTaxByCity main.ts:38337-38343 i :38390.
   - Uwaga: turn-economy.ts:2082 to rzeczywiste wywołanie `administratorEffectsFor`, ale w `previewCityEconomy` (od :1909). Dla ticku końca tury, który port i wyrocznia odwzorowują (`advanceCityEconomy`, od :2353), właściwa linia to **turn-economy.ts:2718**. Tę linię należy czytać zamiast :2082 (lub obok niej).
   - Obecności linii w 32-obrona-r6.md dowodzi tylko licznik `grep -c` (38264: 1, 38337: 2, 2082: 2, 2718: 0). Treści pliku nie czytałem.

## Kryteria końca (K1)

Dopisek rundy 4 (utrzymany w rundzie 6) zastępuje K2, K3 (część o produkcji i wzroście), K6 i K7. Mierzę obowiązującą wersję, a K6 dodatkowo.

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K2 (zakres: nauka): wektory z generatora .mjs z kodu pinu, bez ręcznej edycji, co najmniej 3 miasta, trudności | `node gen-nauka.mjs` na kopii w scratchpadzie: nauka-expected.json identyczny bajt w bajt (`cmp`); 4 scenariusze (Łatwy, Normalny, Trudny, rozbudowany); test `live_state_matches_the_oracle_inputs` ok | spełnione |
| K3: advance_turn na nowej grze, miasto z komendy, pula gracza rośnie o wartość web | `advance_turn_adds_the_web_science_to_the_human_pool_and_the_ai_pools` ok | spełnione |
| K3: badanie kończy się po właściwej liczbie tur bez wstawiania do stanu | `research_ends_from_city_science_alone` ok (cel ustawiany komendą `set_research_target`) | spełnione |
| K3: AI dostaje naukę ze swoich miast | ten sam test pul AI ok; `city_science_equals_the_web_for_every_city_and_owner` ok | spełnione dla dużych AI (uwaga A) |
| K4: właściciel bez miast jak web | `an_owner_without_cities_gets_no_science` ok | spełnione |
| K5: istniejące testy zielone bez łagodzenia, zmiany oczekiwań z linią web | pełny silnik: 5874 passed, 0 failed (lib, cele i g01-g11: 5378; g12: 496) plus doc 3; diff p6_badania_gracza, p6_tura_ai_d i playable.rs: nowe oczekiwania mają linie main.ts:38900, :39013, :38983 (sprawdzone na pinie), asercje nie są słabsze | spełnione |
| K6: sejw i dalsza tura jak bez zapisu | `a_loaded_save_continues_like_the_game_without_save` ok | spełnione |
| R4: test p6_produkcja_nauka.rs na nowej grze | `cargo test --test suite_g08 p6_produkcja`: 49 passed, 0 failed, 1 ignored (filtr obejmuje też kolejkę produkcji) | spełnione |
| R4: clippy, fmt, generator, commit | clippy `--all-targets -D warnings` rc=0; `fmt --check` rc=0; `generate.py --check` i `test_generate.py` rc=0; `git diff --check` rc=0; praca zacommitowana, worktree czysty | spełnione |
| Dispatch: testy rust-port/client | `cargo test --locked --no-fail-fast`: 293 passed, 0 failed | spełnione |
| Dispatch: bramki-przed-push --base 6aa99e606d | szybkie zielone: git-diff-check, i18n-kod-en, bridge-contract-engine, engine-inputs-clippy; czerwonych i niesprawdzonych brak; długie i tylko-CI nieuruchomione przez skrypt | spełnione (bez --pelne) |

### Kryteria niezmierzone w całości
- **K1** (tabela web kompletna z liniami) oraz **R4/K7** (wypisanie każdego wejścia z linią web, produkcja i wzrost jako następny krok): wytworem są raporty w katalogu runs, którego zgodnie z poleceniem nie czytałem. Zmierzyłem tylko: linie z zarzutu 2 oraz linie cytowane w kodzie i testach (main.ts:6212-6236, :38247-38252, :38896-38900, :38983, :39013; ai.ts:7634-7641). Kompletności tabeli nie potwierdzam.

## Uwagi (nie wymagają poprawki przed integracją)
- A. Kopie miast-państw typu gracza (`typ_city_copy_owners`) nie przechodzą przez turę AI w porcie, więc nie bankują nauki, choć web to robi (main.ts:38950 i dalej). Luka jest jawna w komentarzu testu. `ai_turn_exec.rs` jest poza allowlistą. Orkiestrator powinien ją zarejestrować.
- B. Linia administratora: 2718 zamiast 2082 (zarzut 2).
- C. Etap B (produkcja i wzrost) pozostaje do zrobienia. GOAL tematu nie jest jeszcze domknięty w całości.

## TESTY
Jak w tabeli, toolchain 1.100.1, własny CARGO_TARGET_DIR usunięty po bramkach. Pierwszy przebieg pełnego silnika przerwał limit 90 minut zadania w tle po g11; g12 i doc-testy uruchomiłem osobno. Nie uruchamiałem: MSRV, Windows, gpu3d, clippy client i src-tauri, bridge-contract-cjs.

## BLOKADY
Brak.

## RUNDY
6/10

## NASTĘPNY KROK
Integracja etapu A przez orkiestratora, potem osobna runda dla etapu B (produkcja i wzrost).

## DEPLOY/PUSH: NIE WYKONANO

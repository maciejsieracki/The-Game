STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-DATA-REPIN-JEDNOSTKI-20261223
GOAL: obrona rundy 3 wobec zarzutów Evaluatora z 19-evaluator-r3.md (ustalenia 1-3): dowód testu na toolchainie 1.100.1, doprecyzowanie zakresu testu p6_repin_jednostki wobec GetFieldPower, jednoznaczne nazwanie źródeł wektorów. Dane i formuły nie zmienione.
RUNDY: 3/5 (Obrona, Operator, Haiku 5.5). Baza: 429d4483b. Worktree: /tmp/claude-0/s/681008379446/scratchpad/d6-repin, gałąź claude-wip/d6-repin-jednostki.

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ. Brama, której brakowało w raporcie 18 (TESTY: "NIE uruchamiane (tylko clippy)"), została wykonana w rust-port/engine:
   `cargo +1.100.1 test --locked --no-fail-fast --test suite_g09 p6_repin_jednostki`
   rustc 1.100.1 (20ddd0171 2026-11-25), CARGO_BUILD_JOBS=2, wynik:
   - running 5 tests
   - p6_repin_jednostki::pin_falanga_combat_stats_match_web_pin ... ok
   - p6_repin_jednostki::pin_field_power_cache_matches_pin_values ... ok
   - p6_repin_jednostki::pin_horse_units_moved_to_iron_era ... ok
   - p6_repin_jednostki::pin_field_power_formula_matches_cache ... ok
   - p6_repin_jednostki::units_count_is_pin_count ... ok
   - test result: ok. 5 passed; 0 failed; 0 ignored; 0 measured; 338 filtered out
   - exit 0
   Log: /tmp/claude-0/s/681008379446/scratchpad/d6-r3-obrona-g09-1100.log. Bieg wykonany po ostatniej zmianie pliku testu (zmiany to komentarze; kod testu bez zmian).

2. PRZYJMUJĘ (wybrany wariant zawężenia, dopuszczony w zarzucie). Docstring tests/p6_repin_jednostki.rs:4-9 zmieniony: test wywołuje bezpośrednio `domain::unit_power::field_power`, a komenda `GetFieldPower` w tym teście NIE jest wołana. Dowód równoważności dla jednostki gracza bez weterana:
   - wejście w teście (tests/p6_repin_jednostki.rs:68-79) odpowiada polom `UnitPowerInput` budowanym przez `ArmyUnitDef::from_unit_record` (src/domain/brake_power_army.rs:52-62), które most bierze w bridge.rs:1136 (`let mut def = ArmyUnitDef::from_unit_record(record).power;`);
   - współczynniki: bridge.rs:1110 `UnitPowerCoeffs::from_params()` (ten sam konstruktor co test, tests/p6_repin_jednostki.rs:65);
   - wzór: bridge.rs:1180 `field_power(&def, &coeffs)`;
   - dodatki mostu, których test nie wykonuje: mnożnik weterana (bridge.rs:1138, `veteran_combat_bonus_frac`) oraz mnożnik trudności tylko dla właściciela innego niż gracz (bridge.rs:1156-1158, `if owner != HUMAN_OWNER_ID`). Dla jednostki gracza bez weterana oba nie wchodzą w wynik.
   Zakres K5: dosłowne „GetFieldPower" z K5 NIE jest pokryte testem p6_repin_jednostki (ścieżka mostu nie jest tu wykonywana). Test sprawdza wartości pinu i wzór field_power na tym samym wejściu. Czy K5 w tej formie wystarcza, to decyzja Final Control (patrz BLOKADY 2). Asercji przez most nie dodawałem w tej rundzie.

3. PRZYJMUJĘ (doprecyzowanie źródeł; wartości i pole `pin` bez zmian, zgodnie z dispatchem r3 pkt 2). Źródła wektorów q5.json, q6.json i empirefood.json, nazwane jednoznacznie:
   - units.json: 07d2fbd72 bajt w bajt. Ponownie sprawdzone w tej rundzie: `git show 07d2fbd72:gra/data/units.json | cmp - rust-port/engine/data/units.json` → identyczne.
   - Reszta drzewa generatora (wektory): hybrid2 = drzewo 1ec5ddd3b60807e9b8f43d2100d4265aaeb22759, czyli web 180c08305 + terrain-improvements.ts z 247f1ef2a + trade-routes.ts i buildings.json z 4bbef081d (nagłówek regen-ekonomia-r3.sh, linia 3; wstaw w liniach 16-18). Commit hybrid2 = 9d8d4d7a9ba756aeed0ca74c2c8dbe280c63782e, to on jest w polu `pin` trzech plików (linia 1 każdego pliku).
   - Osiągalność: obiekt 9d8d4d7a9 istnieje w tym klonie (`git cat-file -t` → commit), ale nie należy do żadnej gałęzi (`git branch -a --contains` → puste). Poza tym klonem etykiety nie da się rozwiązać. Wg 19-evaluator-r3.md jest to korzeń bez rodzica; regeneracja skryptem regen-ekonomia-r3.sh daje ten sam hash (deterministyczne daty autora i committera).
   - Dowód pochodzenia różnic (wariant mieszany, raport 18 pkt 3, potwierdzony przez Evaluatora): MIX == PIN bajt w bajt dla trzech wektorów, więc wszystkie różnice od KONTROLI pochodzą od Konnicy i Jeźdźca chińskiego (K1).
   - Korekta do raportu 18: sformułowanie „generator na pinie 07d2fbd72" w sekcjach ZMIANY i K4 było nieprecyzyjne. Prawidłowo: units.json z 07d2fbd72; pozostałe pliki drzewa generatora = hybrid2 (9d8d4d7a9). Ten raport jest źródłem prawdy dla tego doprecyzowania.
   - Pliki data/derived z polem `zrodlo` „generator uruchomiony na danych pinu 07d2fbd72" (unit-food.json:4, unit-gold-costs.json:4, unit-gold-states.json:4) nie były zmieniane w tej rundzie i nie zostały ponownie zweryfikowane. Dotyczą danych jednostek, nie wektorów z hybrid2.
   - Akceptacja etykiety 9d8d4d7a9 zamiast osiągalnego commita należy do Final Control (BLOKADY 1). Nie zmieniam pola `pin`, bo jest ono wynikiem generatora.

## ZMIANY/COMMIT
- rust-port/engine/tests/p6_repin_jednostki.rs: komentarz nagłówkowy (linie 4-9), komentarz zawężony do wzoru field_power i opisu mostu; bez zmian kodu, asercji i wartości. Poprawka literówki w tym samym komentarzu.
- dyspozycje/autobot/runs/R-CLAUDE-D6-DATA-REPIN-JEDNOSTKI-20261223/20-obrona-r3.md (ten raport).
- Nie dodano: 19-evaluator-r3.md (artefakt Evaluatora, pozostaje nieśledzony w worktree), q5/q6/empirefood, units.json, derived, gra/.
- SHA commita: w polu `commit` wyniku strukturalnego (raport nie może zawierać własnego SHA).

## TESTY
- cargo +1.100.1 test --locked --no-fail-fast --test suite_g09 p6_repin_jednostki: 5 passed, 0 failed, exit 0 (szczegóły w ODPOWIEDZI 1).
- cargo fmt --check (z plikiem tests/p6_repin_jednostki.rs): exit 0.
- git diff --check: exit 0.
- cmp units.json z 07d2fbd72: identyczne.
- NIE uruchamiane w tej rundzie: pełny cargo test; clippy (zmiany wyłącznie komentarze; clippy na 1.100.1 i 1.97.0 zielone w rundzie 3, raport 18); test na 1.100.1 poza p6_repin_jednostki; bramki długie i tylko-CI.
- Katalog .target (CARGO_TARGET_DIR) usunięty po bramkach. Worktree nie usunięty.

## BLOKADY
1. Etykieta pin 9d8d4d7a9ba756aeed0ca74c2c8dbe280c63782e (hybrid2) nieosiągalna poza tym klonem: DO DECYZJI FINAL CONTROL (akceptacja z adnotacją, wg rekomendacji Evaluatora, albo wymóg osiągalnego commita).
2. K5 dosłownie wymienia GetFieldPower; test pokrywa wzór field_power i wejście zgodne z mostem dla jednostki gracza bez weterana, a nie samą komendę mostu. DO DECYZJI FINAL CONTROL, czy to wystarcza, czy wymagana asercja przez most (nie dodana w tej rundzie).
3. Pozostałe z raportu 18 bez zmian: różnice pinów niepochodzące z jednostek (econ-params, rzeki, magazyn, utrzymanie, huta) poza tematem (D6-67 i dalsze); błąd E0716 na 1.88 przy `--tests` (tests/p6_forced_war_g2.rs, suite_g05) zastany, poza CI.

## NASTĘPNY KROK
Evaluator: ponowna ocena na tym samym ID i gałęzi, ze szczególnym sprawdzeniem ODPOWIEDZI 1-3 (dowód testu 1.100.1 w logu i zakres docstringu). Potem Final Control (BLOKADY 1-2). Integracja i READY_FOR_DEPLOY poza tą rolą.

DEPLOY/PUSH: NIE WYKONANO

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZASADY-PRODUKCJA-PARYTET-20261230 (pozycja 17 D6), Obrona, runda 6, etap A (nauka z miast)
GOAL: Nauka z miast, produkcja i wzrost miast w silniku liczą się jak w webie (pin 07d2fbd72). W tej rundzie tylko etap A (nauka).

ZMIANY/COMMIT: baza a857f98135b02ad27f7570934ce45545d95e3d63. Commit poprawki adea95d4fe170e02022ee77c9aeda8424cbe08b1 (kod i raport Evaluatora 31); ten raport w kolejnym commicie. Zmienione: turn_economy_loop.rs, playable.rs (tylko widoczność stałej HUMAN_PLAYER_ID na pub(crate)). gra/ bez zmian.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — `state_owner_civ` (turn_economy_loop.rs:1168) nie miał fallbacku, który obiecywał komentarz. Dodano `.or_else(|| (owner == HUMAN_PLAYER_ID).then(|| "grecy".to_owned()))` (turn_economy_loop.rs:1183). Doprecyzowanie wobec propozycji Evaluatora: warunkiem nie jest `is_human`, tylko fotel główny, bo web daje fallback wyłącznie dla HUMAN_OWNER_PRIMARY (main.ts:38249-38251: `if (!ownerCivMap.has(HUMAN_OWNER_PRIMARY)) ownerCivMap.set(HUMAN_OWNER_PRIMARY, (player.civType as string) || 'grecy')`). Kolejny fotel człowieka bez wpisu nie ma w webie cywilizacji. Komentarz opisuje teraz to zachowanie. Test `owner_civ_tests::primary_human_without_a_civilization_falls_back_like_the_web` (pusta cywilizacja, brak start_plan: fotel 1 daje "grecy", właściciel 2 daje None): ok.

2. PRZYJMUJĘ — „main.ts przed :38356” i „turn-economy.ts przed :2078” nie są liniami. Linie sprawdzone na pinie 07d2fbd72; poniższe wiersze zastępują odpowiednie miejsca z 30-operator-r6.md (tabela K1 i K7 pkt 4):

| wartość | funkcja webu (plik:linia) | wejście w porcie | wartość startowa |
|---|---|---|---|
| szlaki handlowe | `recomputeTradeRoutesNow` main.ts:38264 (definicja :18649) | `session_trade_route_cash()` = 0 | pusta lista (poz. 60) |
| podatek z Pracy | `manualWorkTaxByCity` main.ts:38337-38343, przekazany w :38390 | brak w stanie | 0 |
| administrator (redukcja korupcji) | `administratorEffectsFor` turn-economy.ts:2082 | brak w stanie | brak administratora |
| cywilizacja właściciela | `ownerCivMap` main.ts:38247-38252 | `state_owner_civ` | 'grecy' tylko dla fotela głównego |

K7 pkt 4 po poprawce: mnożniki Porządku (turn-economy.ts:2119), administrator (turn-economy.ts:2082), podatek z Pracy (main.ts:38337): brak w stanie (`turn_economy_loop.rs::city_science_by_city`).

## TESTY (na adea95d4fe, cargo +1.100.1)
- engine `--lib`: 274 passed, 0 failed (w tym nowy test).
- `suite_g08 p6_produkcja_nauka`: 6 passed, 1 ignored. `suite_g04 p6_badania_gracza`: 60 passed. `suite_g11 p6_tura_ai_d`: 77 passed. (Filtry obejmują też pokrewne moduły o tym przedrostku.)
- rust-port/client `test --locked`: EXIT 0, 0 failed. Pierwsza próba w tle została przerwana limitem czasu zadania (10 min); powtórzona z dłuższym limitem i przeszła.
- `clippy --all-targets -D warnings` (engine), `fmt --check`, `git diff --check`, `generate.py --check`, `test_generate.py` (7): zielone.
- `node tools/bramki-przed-push.mjs --base 6aa99e606d`: git-diff-check, i18n-kod-en, bridge-contract-engine, engine-inputs-clippy zielone; bramki długie i tylko-CI nieuruchomione przez skrypt.
- Pełnego `cargo test` silnika w Obronie nie powtarzano. Ostatni pełny przebieg to Evaluator na a857f98135 (5898 passed, 0 failed); po nim zmieniła się tylko ta poprawka.
- CARGO_TARGET_DIR usunięty.

BLOKADY: brak. Luki wobec webu z K7 (30-operator-r6.md) bez zmian.
RUNDY: 6/10.
NASTĘPNY KROK: Final Control etapu A; etap B (produkcja i wzrost) w osobnej rundzie.
DEPLOY/PUSH: NIE WYKONANO

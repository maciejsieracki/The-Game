STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZASADY-PRODUKCJA-PARYTET-20261230 (pozycja 17 D6), Evaluator, runda 6, etap A (nauka z miast)
GOAL: Nauka z miast, produkcja i wzrost miast w silniku liczą się jak w webie (pin 07d2fbd72). Oceniany jest etap A (nauka), w zakresie dopisków RUNDA 4-6.

ZMIANY/COMMIT: oceniany a857f98135b02ad27f7570934ce45545d95e3d63, baza 6aa99e606d. Evaluator nie zmieniał kodu i nie commitował. Jedyny zapis w worktree tematu to ten raport.

## Zakres diffu
Przeczytany cały diff kodu i testów. Zmienione: ai_turn_research.rs, playable.rs (tylko test), player_research.rs, turn_economy_inputs_podzial.rs, turn_economy_loop.rs, testy p6_produkcja_nauka.rs i p6_produkcja_vectors/**, p6_badania_gracza.rs i p6_tura_ai_d.rs (K5), tests/suites/** (generator) i raporty. Wszystko mieści się w allowliście. gra/, DTO, gpu3d, mapgen i renderer bez zmian. player_production.rs nie ruszony.

## Kryteria (etap A, pomiar własny we własnym worktree)
- K1: PRAWDA z zastrzeżeniem (ustalenie 2). Sprawdzone na pinie linie cities.ts:1369, turn-economy.ts:633/1214/2078/2117/2119/2125, economy.ts:832, ai.ts:7634, main.ts:38356/38900/38983/39013 wskazują na to, co mówi tabela.
- K2 (nauka): PRAWDA. gen-nauka.mjs uruchomiony ponownie z pinu (three ^0.169.0 doinstalowane w katalogu tymczasowym) dał plik identyczny z zacommitowanym. Wyrocznia woła prawdziwe foundCityAt i advanceCityEconomy. 4 scenariusze, 3 trudności, ponad 3 miasta. Tempo nie wpływa na dochód nauki. Pominięty ostatni argument getOwnerDifficulty dotyczy utrzymania, nie nauki.
- K3: PRAWDA. Test idzie przez PlayableGame::new, found_first_city i advance_turn; pula gracza równa wartości z webu, badanie kończy się bez wstawiania do stanu, pule AI = nauka + premia. Wyjątek: miasta-państwa-kopie typu gracza (luka 6 Operatora, ai_turn_exec.rs poza allowlistą).
- K4: PRAWDA (właściciel bez miast = 0).
- K5: PRAWDA. Zmiany oczekiwań mają uzasadnienie w main.ts:38900 i :38983. Scenariusz „bez nauki" przeniesiony na grę bez miasta i dodany test z jednym miastem; asercje nie zostały osłabione (kontrola premii w p6_tura_ai_d jest teraz dokładniejsza).
- K6 (nauka): PRAWDA.
- K7: PRAWDA (lista luk jest w raporcie Operatora).

## TESTY
- cargo +1.100.1 test --locked --no-fail-fast (engine), JEDEN CIĄGŁY przebieg: EXIT 0, 53 bloki wyników, 5898 passed, 0 failed, 9 ignored (102 min przy obciążeniu maszyny ok. 10-14). Domyka to brak ciągłego przebiegu po poprawkach u Operatora.
- cargo +1.100.1 test --locked (client): EXIT 0, 144 passed, 0 failed.
- clippy --all-targets -D warnings (engine): zielony. fmt --check: zielony.
- generate.py --check, test_generate.py (7 testów), git diff --check: zielone.
- node tools/bramki-przed-push.mjs --base 6aa99e606d: git-diff-check, i18n-kod-en, bridge-contract-engine, engine-inputs-clippy zielone. Bramki długie i tylko-CI nieuruchomione przez skrypt (msrv, gpu3d, Windows zrobi CI).
- Pomiar kosztu (release, nowa gra, 20160 kafli, 35 miast): city_economy_science 3,9 ms na właściciela, widok badań 2,8 ms, advance_turn 45-52 ms. Nie oceniam tego jako wady; mapa jest budowana od nowa dla każdego właściciela, więc jest to kandydat do D6-22 (profil silnika).
- Sprawdzianu czerwieni (przywrócenie 0.0) nie powtarzałem: test porównuje z dodatnimi wartościami webu, więc stub nie mógłby go przejść.
- Aplikacji Tauri i przeglądarki nie uruchamiałem (zmiana nie jest wizualna). CARGO_TARGET_DIR i oba tymczasowe worktree usunięte.

## Ustalenia (drobne, do poprawienia przed FC)
1. rust-port/engine/src/domain/turn_economy_loop.rs:1166-1180 (`state_owner_civ`): komentarz mówi „else (human only) the web fallback 'grecy'", a kod tego nie robi (dla człowieka z pustą cywilizacją i bez wpisu w start_plan zwraca None). Web: main.ts przed :38356, `(player.civType as string) || 'grecy'`. Oczekiwana poprawka: dopisać fallback "grecy" dla właściciela-człowieka (parametr już jest dostępny przez state.players[..].is_human), albo usunąć to zdanie z komentarza. Lepszy jest fallback, bo tak robi web.
2. 30-operator-r6.md, tabela K1 i K7 pkt 4: „main.ts przed :38356" i „turn-economy.ts przed :2078" to nie są linie, a dopisek rundy 3 pkt 2 wymaga linii dla każdego wejścia. Właściwe: recomputeTradeRoutesNow main.ts:38264, manualWorkTaxByCity main.ts:38337, administratorEffectsFor turn-economy.ts:2082. Oczekiwana poprawka: wpisać te linie w następnym raporcie.

## Uwagi bez akcji w tym etapie
- Luka 6 (nauka dla miast-państw-kopii typu) i luka 7 (kolejność ekonomii w turze) wymagają ai_turn_exec.rs spoza allowlisty; orkiestrator powinien przypisać im właściciela.
- Luka 8: stary podział AI 60/60/20 zostaje w init_owner_default_podzial_handlu i seed_city_owner_defaults_podzial (gra ich nie woła).

BLOKADY: brak.
RUNDY: 6/10.
NASTĘPNY KROK: Obrona poprawia ustalenia 1-2, potem Final Control etapu A; etap B (produkcja i wzrost) w osobnej rundzie. Temat jako całość nie jest zamknięty.
DEPLOY/PUSH: NIE WYKONANO

# 31 EVALUATOR r6 — R-CLAUDE-D6-ZAJECIE-MIASTA-SZTURM-20261230

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZAJECIE-MIASTA-SZTURM-20261230 (poz. 53 i 54 rejestru D6)
GOAL: (53) szturm na miasto bez obrońców przy gotowych machinach zajmuje je bez bitwy jak web (pin 07d2fbd72); (54) „miasto bez muru” ma własny kod odmowy w SiegeBattleErrorDto.
ZMIANY/COMMIT: oceniany 27b507e55259547d067f5b133ff9e1effc05e30d, baza 3b5257c767. Evaluator nie zmieniał kodu i nie commitował (tylko ten plik raportu). Diff: locales pl/en city-attack.ftl, engine (city_capture_apply.rs, playable.rs, siege_battle_apply.rs, dwa testy), frontend-v2/src/controller (cztery pliki), src-tauri/src/gpu3d (siege_tests.rs, city-attack.json; dopisek r3), katalog runs. Wszystko w allowliście i dopiskach. gra/ bez zmian. Runda 6 zmieniła tylko pliki .md w runs.

## Ustalenia

1. [wada kodu, istotna] Zdobycie bez bitwy zeruje punkty ruchu inaczej niż web.
   - Kod: `apply_capture_without_battle` (city_capture_apply.rs:1465) woła `apply_storm_capture`, a ten na początku `enter_city_hex_after_atk_win` (city_capture_apply.rs:1532). Ta funkcja zawiera `syncStackRuchLeft` = minimum po przeniesionym stosie (siege_battle_apply.rs, ok. 2282-2291). Potem pętla garnizonu odejmuje 1 (city_capture_apply.rs, ok. 1650-1681).
   - Web: `syncStackRuchLeft` jest tylko w `moveAtkRosterOntoBattleHex` (post-battle-map.ts:377, `applyPostBattleMap`), a więc tylko po bitwie. `captureCityWithoutBattle` (main.ts:36368) → `applyCityCaptureToMap` → `applyCityCaptureAfterBattle` (post-battle-map.ts:493-595) odejmuje 1 każdej jednostce osobno.
   - Pomiar (tymczasowy test przez komendę mostu, usunięty po pomiarze): na heksie kotwicy 7001 (ruch 3) i 7555 (ruch 1), gotowa wieża, brak obrońców. Po `StartSiegeStorm`: 7001 = 0, 7555 = 0. Web: 7001 = 2, 7555 = 0.
   - Skutek dla gracza: armia z jedną wolniejszą lub zmęczoną jednostką traci cały ruch po zajęciu pustego miasta.
   - Tę lukę zapisała 12-obrona-r1.md („ruch: syncStackRuchLeft ... Luka otwarta, numer D6-53 (ten temat); nie zamknięta”). Nie została naprawiona. Tabela K1 w 16-obrona-r2.md (wiersz 6) podaje ten skutek jako ODWZOROWANY.
   - Oczekiwana poprawka: ścieżka bez bitwy nie wykonuje minimum stosu (np. parametr lub rozdzielenie wejścia od konsumenta; ruch i pozycję robi istniejąca pętla garnizonu). Ścieżka po bitwie bez zmian. Test przez most z dwiema jednostkami o różnym ruchu (oczekiwane 2 i 0). Poprawić wiersz 6 tabeli.

2. [K1, raport] W tabeli K1 (16-obrona-r2.md) brakuje dwóch luk, które kod sam zgłasza w `notApplied`:
   - `wonderGateOk` (city_capture_apply.rs:1422-1423): web `sanitizeProductionQueue` (main.ts:5123-5135) usuwa z kolejki cud niedozwolony dla zdobywcy i zwraca Pracę; port przepuszcza. Wiersz 10 mówi ODWZOROWANY bez zastrzeżenia.
   - `naukaPool` i `spichlerz` przy łupie stolicy (city_capture_apply.rs:772-773, „łup” z K1). Wiersz 16 mówi ODWZOROWANY.
   - Oczekiwana poprawka: dwa wiersze LUKA z numerem pozycji rejestru (albo prośba do działu o wpis, albo wskazana decyzja), a wiersze 10 i 16 zawężone.

3. [K1, raport, drobne] Błędne linie weba w 16-obrona-r2.md: `settleWonderTransfer` to main.ts:36089 (jest 36181), `runCapitalCapturePlunder` main.ts:36221 (jest 36225), `endMapSiege` main.ts:36220 (jest 36222). Poprawić przy okazji.

## K1-K5 (pomiar własny na 27b507e55)

| Kryterium | Pomiar | Wynik |
|---|---|---|
| K1 | porównanie z main.ts / post-battle-map.ts @07d2fbd72, test-sonda | NIESPEŁNIONE (ustalenia 1-3) |
| K2 | suite_g06: 389 passed, 0 failed | spełnione (testy nie sprawdzają ruchu) |
| K3 | suite_g02: 508 passed, 0 failed; cityAttack.test 21/21 | spełnione |
| K4 | suite_g06 (zapis, odczyt, ponowny zapis) | spełnione |
| K5 | bridge_contract 66 passed; npm run typecheck EXIT 0 | spełnione |

## Porównanie z raportem 30
- `generate.py --check`: OK, zgodne.
- `bramki-przed-push.mjs --base 3b5257c767` (bez --pelne): EXIT 0, te same 8 zielonych bramek. Nie jest to zestaw pełny.
- i18n-kod-en: 0 trafień, 2 ostrzeżenia (cityAttack.test.mjs:337, :436); `git diff --check` bez dyspozycje/: EXIT 0.
- Ustalenia FC r5 (sprostowanie bramek, D-ZMA-4 w tabeli, D6-106/108 na wip) są obecne w plikach.
- Nie powtarzałem: pełny cargo test engine, cargo test client, harness DOM, gpu3d (kod bez zmian od c25fb1114a; wyniki FC r5 i raportu 30 przyjęte jako cudze, nie własne). Weryfikacja w przeglądarce: NIE WYKONANO.

## Uwaga poza zakresem (bez wymogu w tym temacie)
`ai_turn_attack.rs:598` i `ai_auto_siege.rs:382` wołają `apply_storm_capture`, więc dla wejścia AI do pustego miasta mają zapewne to samo minimum ruchu (nie mierzone; kod sprzed tematu). Do rejestru, jeśli dział potwierdzi.

BLOKADY: brak blokad infrastrukturalnych.
RUNDY: 6/10.
NASTĘPNY KROK: Obrona (runda 7, sonnet/medium), ten sam ID: ustalenia 1-3; potem Evaluator i Final Control.
DEPLOY/PUSH: NIE WYKONANO

Porządki: worktree eval-E-MIASTA-SZTURM-20261230-r6 usunięty, CARGO_TARGET_DIR (d6-zajecie/.target) usunięty.

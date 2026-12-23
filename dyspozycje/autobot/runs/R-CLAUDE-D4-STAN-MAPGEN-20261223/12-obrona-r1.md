STATUS: PASS
DOMAIN: GAME (tylko odczyt)
TEMAT: R-CLAUDE-D4-STAN-MAPGEN-20261223
GOAL: Istnieje aktualny na bazie 5aa0efdb94417e67f092d17a29505f7cdf74b92e dokument STAN-MAPGEN.md, z którego wynika, które funkcje generatora webu są wiernie przeniesione, które faktycznie wykonuje sesja, i jaka jest pełna lista luk z liniami web i port, przypisana do pozycji D4 2-20.
ZMIANY/COMMIT: b012e26ae783501bc902494a9a1cec45ec3903fc (claude-wip/d4-stan-mapgen); tylko dyspozycje/autobot/runs/R-CLAUDE-D4-STAN-MAPGEN-20261223/STAN-MAPGEN.md. Kod bez zmian.

## Odpowiedzi
1. PRZYJMUJĘ. Graf odwołań po 541 plikach gra/src (z main.ts, ui, render, game) wykazał wołających dokładnie dla 15 wskazanych wierszy; wpisano plik:linia. Pozostałe 64 wiersze z tą uwagą nie mają odwołań w grafie.
2. PRZYJMUJĘ. Graf z inicjalizatorami stałych pokazał dokładnie cztery brakujące funkcje na ścieżce generateMap; dodano wiersze z portem (params.rs:911, 689, 240; deposits.rs:263). Liczby: 38 zależności, 686 wierszy. Ścieżki G/S/K pozostałych wierszy bez zmian.
3. PRZYJMUJĘ. Pozycja 7 uzupełniona z grep PlayableTerrain::. Rozróżniono miejsca bez wołającego w sesji: barbarians.rs:151 (tylko testy) i ai_turn_exec.rs:150 (przez nieużywane build_ai_turn_input).
4. PRZYJMUJĘ. Dopisano hex_city_score i scout_step do pozycji 8, 9 oraz L6, L7. Korekta zarzutu: ai.ts:5523 to miasta-państwa; odpowiednikiem scout_step jest planScoutExploreStep ai.ts:1371 (wołane :4373). Dopisano też marsz jednostek bojowych (:4427, :4601). AiMap (ai_turn_exec.rs:193), wymieniona wcześniej jako luka sesji, nie jest przez sesję używana; poprawiono.
5. PRZYJMUJĘ. Pomiar 9 map z sekcji 4: 10-86 przy opcjach portu, 11-80 przy opcjach webu (stąd stary zakres). Wszystkie to cyna. Tabela w dokumencie.

## TESTY
- Kompletność: 646 funkcji (niezależny regex) = 646 wierszy + yieldMain + self.onmessage + 38 = 686; suma nagłówków 686; po poprawce 0 funkcji G bez wiersza, 0 rozbieżności ścieżki, 0 wierszy „bez wołających" z wołającym.
- L8: web z pinu w node. Pierwszy przebieg (9 map) przerwany limitem 10 min po 8 mapach; dziewiąta (Standardowy) zmierzona osobno, 86 / 80, zgodnie z pomiarem Evaluatora.
- git diff --check: czysty; diff od bazy: 00-dispatch.md i STAN-MAPGEN.md; status pusty.
- cargo: nie uruchamiano (zakaz w dispatchu).
NIE_ZMIERZONO: testy Rust; L1-L3 i L8 bezpośrednio w Rust.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-BIOMY-KLIMAT-20261224
GOAL: Dla domyślnych ustawień kreatora rozkład terenów, lasu i klimatu w porcie jest taki sam jak w webie na wielu seedach, a strzeże tego szybki test ze statystyką z uruchomionego pinu.

WYNIK: test, wektory i pomiar są poprawne. Jeden błąd do naprawy, tylko w raporcie Operatora: wskazane źródło liczb cywilizacji i miast-państw nie daje podanych wartości (kryterium 1 wymaga pliku i linii).

ZMIANY/COMMIT: oceniany a204907a22b9a2202f6c980e71db5dfa87a83e7a, baza e0b9f0440. Evaluator nie zmieniał kodu i nie commitował.

## Ustalenia
1. dyspozycje/autobot/runs/R-CLAUDE-D4-BIOMY-KLIMAT-20261224/10-operator-r1.md, sekcja 1, punkt „Typy cywilizacji / miasta-państwa”. Raport podaje 5/4, 6/6, 7/6 z e-start-params.json:11, 23, 35 przez newGameMapDefaults.ts:696 i 719. Te linie to nagłówki rozmiarów, a funkcje defaultMiastaPanstwaFromMapLabel i defaultCivTypesFromMapLabel dają dla epoki kamień 3/4, 4/5 i 5/6. Wartości 5/4, 6/6, 7/6 są prawdziwe, ale powstają inaczej:
   - start kreatora: data/ui-params.json:190-198 (typy „7”) i :153-161 (miasta-państwa „6”);
   - typy: ui/newGameFlow.ts:772-791 przycina 7 do maksimum rozmiaru (e-start-params.json:16, 28, 40: 5, 6, 7);
   - miasta-państwa: syncMiastaPanstwaOptions (ui/newGameFlow.ts, od ok. 753) zachowuje 6, gdy jest wśród opcji, a inaczej bierze wartość domyślną rozmiaru (e-start-params.json:13, 25, 37: 4, 5, 6).
   Oczekiwana poprawka: podać to źródło i dopisać, że to wynik kreatora, a nie wartości „default” z JSON. Wektorów i testu nie zmieniać.

## Kryteria końca (własny pomiar)
| nr | wynik | dowód |
|---|---|---|
| 1 | PRAWDA co do map, źródło liczb błędnie opisane (ustalenie 1) | TSV: 80 map Malenki i Mały (4 typy × 10 seedów) oraz 8 Standardowych. Kreator uruchomiony osobno dla każdego rozmiaru i w innej kolejności dał te same genOpts, więc stan nie przechodzi między mapami. |
| 2 | PRAWDA | 8 terenów, 3 kolumny lasu, 10 pasów, 9 skrótów części i skrót pełny. Własny skrypt policzył pasy i sumy od nowa z tekstów map webu: 29/29 zgodnych. |
| 3 | PRAWDA | Brak rozbieżności, src bez zmian. |
| 4 | PRAWDA | 17/17, 91,1 s w profilu CI, bez #[ignore], 4 seedy na typ. Komunikat podaje teren i pas. |
| 5 | PRAWDA | Tabela przeliczona z TSV: wszystkie liczby zgodne. Polarny 3474 i pustynia 9706 zgodne. Pustynia w wierszach 23-28 i 34-39, 1362 pustyni i 1517 równiny: zgodne. |
| 6 | PRAWDA | Trzy mutacje powtórzone, wszystkie czerwone (niżej). |
| 7 | PRAWDA | Wszystkie wymagane testy zielone. |

## Pomiar własny web i port
- Pin wyjęty od nowa przez git archive, osobna instalacja esbuild i jsdom. Zatwierdzony gen_biome_stats.mjs dał plik identyczny bajt w bajt z web-biome-stats.json.
- 13 nowych map, których Operator nie mierzył: Malenki 7340033 i 424243 (po 4 typy), Mały 990001 (kontynenty, pangea, ziemia), Standardowy 424243 (pangea, ziemia). Port = web dla liczb, części i pełnego skrótu: 13/13.
- 16 map wektorów w tym samym programie: 16/16.
- Pozostałych 72 map z TSV nie generowałem ponownie. Sprawdziłem spójność pliku: 88 wierszy EQUAL, równe skróty, sumy i pasy, pasy sumują się do map.
- Uwaga Operatora o suwaku pustyni: sprawdziłem jego pliki wynikowe. Skróty dla low, medium i high są równe na 4 mapach. Próby nie powtarzałem w webie; M4 w porcie powtórzyłem.

## Mutacje (własne uruchomienie)
| mutacja | wynik |
|---|---|
| M1 próg pustyni 0,50 → 0,45 | CZERWONY, 16 z 17 |
| M2 pas polarny 0,05 → 0,08 | CZERWONY, 14 z 17 |
| M3 udział lasu 0,58 → 0,55 | CZERWONY, 16 z 17 |
| M4 próg szumu pustyni −0,05 | ZIELONY, 17 z 17, jak w raporcie Operatora |

Pliki cofnięte przez kopię, worktree po mutacjach czysty.

TESTY:
- p6_d4_biome_stats: 17/17
- suite_g04, filtr p6_d4_golden_maps:: i p6_d4_genopts_session:: : 17/17
- suite_guard: 7/7; tests/suites/generate.py --check: OK
- cargo fmt --all -- --check: rc 0; cargo clippy --locked --all-targets -- -D warnings: rc 0
- git diff --check: czysto
- Zakres: 9 plików, wszystkie na allowliście. Cargo.toml i suites/README.md zgodne z wynikiem generate.py. Bez zmian w src, gra/, playable*.rs i istniejących asercjach.
- Nie uruchamiano: pełny zestaw engine, golden_maps 108x74 i 168x120 (kryterium 7 ich nie wymaga, src bez zmian).

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (poprawka ustalenia 1 w raporcie), potem Final Control
DEPLOY/PUSH: NIE WYKONANO

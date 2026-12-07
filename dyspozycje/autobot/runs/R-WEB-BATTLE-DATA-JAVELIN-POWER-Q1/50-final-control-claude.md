STATUS: PASS-WITH-NOTES
DOMAIN: GAME (dane jednostek; zero logiki bitwy)
TEMAT: R-WEB-BATTLE-DATA-JAVELIN-POWER-Q1
GOAL: siła rzutu wg Q92: Hastati 6, Thorakites 4, Drużynnik 4 (Evocati 6, Wojownik germański 4, Gaesatae 4 bez zmian)
ZMIANY/COMMIT: kandydat 144adf683d5e33882d3e1e8ef0bcca1b5ab1057e; merge-base --is-ancestor 011478ac6 -> 144adf683 = TAK. Diff vs baza: units.json (missileAttack/"Atak dystansowy" + cache fieldPower: Hastati 6 / 58.5, Thorakites 4 / 40, Drużynnik 4 / 34.5), 3 testy (tylko oczekiwania wartości), 2 raporty runu. Allowlista zachowana; brak zmian logiki, tekstów opisów, WERSJE.md. fieldPower zgodny z formułą (missileAttack/2).
TESTY (własny przebieg, surowe wyjście): tsc --noEmit exit 0; logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0; ranged-health-card-align 5/0; units-battle-rules-data 76/0; ai-army-composition-per-civ 295/0; unit-power-sort 13/0; unit-replace-full-cost 40/0. Mutacja własna: fieldPower Thorakites 40->41 (units.json l.4965) -> test 75/1 FAIL "Thorakites: fieldPower (cache)" (wykryta). Zarzut 1 Evaluatora (cache bez testu) domknięty przez obronę; zarzut 2 (teksty Top3/Historia) słusznie odrzucony - zakaz w dispatchu.
BLOKADY: brak. Dodatek orkiestratora nieobecny w gałęzi origin (zakres z 00-dispatch.md). Wyniki "baza vs po" nie mierzone osobno (baza nie była uruchamiana).
UWAGI-DLA-ORKIESTRATORA: teksty opisów/Top3/Historia 3 jednostek nieaktualne względem nowych wartości - paczka UNITTXT. Poziom maksymalny ustawień: nie dotyczy (testy danych).
RUNDY: FC po 2/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO

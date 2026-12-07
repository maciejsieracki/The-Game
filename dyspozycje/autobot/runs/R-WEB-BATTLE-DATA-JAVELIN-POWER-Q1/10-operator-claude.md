# R-WEB-BATTLE-DATA-JAVELIN-POWER-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (dane jednostek; zero logiki bitwy)
TEMAT: R-WEB-BATTLE-DATA-JAVELIN-POWER-Q1 (B1b: korekta siły rzutu wg Q92)
GOAL: wprowadzić siłę rzutu (pole „Atak dystansowy”) zgodnie z ustaleniem właściciela Q92: Hastati 6 (było 4), Evocati 6 (bez zmian), Thorakites 4 (było 6), Drużynnik 4 (było 7); Wojownik germański 4 i Gaesatae 4 bez zmian. Zsynchronizować missileAttack i fieldPower (cache) wg formuły gra/src/game/unit-power.ts. Dopasować testy zależne tylko w oczekiwaniach wartości.

## Zakres zmian (ZMIANY/COMMIT)

Baza: 011478ac6d19b22388b7476d3931bd1b73366345 (origin/main pochodzi z tej linii; checkout detach na bazę).

- `gra/data/units.json` (9 linii, tylko wartości liczbowe):
  - Hastati: Atak dystansowy 4→6, missileAttack 4→6, fieldPower 57.5→58.5
  - Drużynnik: Atak dystansowy 7→4, missileAttack 7→4, fieldPower 36→34.5
  - Thorakites: Atak dystansowy 6→4, missileAttack 6→4, fieldPower 41→40
- `gra/tools/units-battle-rules-data-test.cjs`: oczekiwania hybryd (Hastati 6, Thorakites 4, Drużynnik 4).
- `gra/tools/unit-power-test.cjs`: Hastati M_pole 57.5→58.5; suma armii 3 jednostek (Hastati, Hastati, Falanga) 175.5 = 58.5+58.5+58.5.
- `gra/tools/ranged-health-card-align-test.cjs`: oczekiwane missileAttack Hastati 6, Drużynnik 4, Thorakites 4.

Nie zmieniono: logiki bitwy, opisów tekstowych (pola „Top3”, „Historia” — np. Top3 Hastati wciąż mówi „Atak dystansowy 3”; to teksty, poza allowlistą, do paczki UNITTXT), WERSJE.md, gra-robocza, rust-port.

Formuła fieldPower: pole cache zweryfikowane skryptem na wszystkich 75 jednostkach — 8 niezgodności to wyłącznie jednostki z mnożnikiem pocisku (Procarz, Procarz (Huaracoc), Łucznik i warianty), zgodnie z opisem cache w unit-power.ts (cache bez mnożnika); żadna z 6 zmienianych/kontrolnych jednostek nie ma mnożnika (typ Swordsman/Spearman).

Dowód ręczny Hastati: meleeAttack 7 + weaponDamage 7 + piercing 3 + chargeBonus 7/2 + missileAttack 6/2 = 23.5 (atak); meleeDefence 7 + armor 9 + health 38/2 = 35 (obrona); total 58.5. Stare: 22.5 + 35 = 57.5.

Commit: patrz sekcja DEPLOY/PUSH (commit wykonany w worktree, nie pushowany).

## TESTY

Bramki (po zmianie, `gra/`, node/tsc z worktree):
- `npx tsc --noEmit`: exit 0
- logic-test: exit 0, LOGIC OK (213/213)
- tech-tree-test: exit 0, 20 pass / 0 fail
- research-test: exit 0, 33/33 PASSED
- unit-replace-test: exit 0, 21/21
- combat-test: exit 0, 6/6
- unit-power-test: exit 0, 6 pass / 0 fail (przed zmianą expectations: 4 pass / 2 fail — FAIL „Hastati M_pole=57.5 (got 58.5)” i FAIL „sumArmyFieldPower 3 units (got 175.5)”, oba oczekiwane wartości ze starych danych)
- ranged-health-card-align-test: exit 0, ALL GREEN (przed zmianą: 4 pass / 1 fail — FAIL trzy wartości missileAttack)
- ai-army-composition-per-civ-test: 295 passed / 0 failed
- unit-power-sort-test: 13 pass / 0 fail
- unit-replace-full-cost-test: 40 passed / 0 failed
- units-battle-rules-data-test: 70 pass / 0 fail

Mutacja na kopii pliku (units-mut.json: Hastati z powrotem na 4 przez UNITS_JSON): test daje 64 pass / 6 fail (FAIL Hastati Atak dystansowy i missileAttack oraz Thorakites/Drużynnik, bo kopia bazowa ma stare wartości dla wszystkich trzech) — mutacja wykryta.

Porównanie baza vs po zmianie (ten sam test z pliku po zmianie, dane z bazy): units-base.json + nowy test: 64 pass / 6 fail; units po zmianie + nowy test: 70 pass / 0 fail. Pozostałe bramki w bazie NIE ZMIERZONO osobno (uruchomione tylko po zmianie; spodziewany wynik zielony z powodu braku zmian w logice, ale nie uruchomiono ich na bazie).

Testy NIE uruchomione: pełny zestaw battle-* i combat/ranged w przeglądarce (poza allowlistą tematu, brak zmian logiki); auto-battle-loss-audit-test uruchomiony pomocniczo: 52/0 (jego fixture ma własne fieldPower 57.5 i jest niezależny od units.json).

## BLOKADY

- Plik DODATKU orkiestratora `dyspozycje/autobot/runs/R-WEB-BATTLE-DATA-JAVELIN-POWER-Q1/00-dispatch-DODATEK-claude.md` NIE istnieje w `origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0` (ani w origin/main). Zrobiono zadanie z `00-dispatch.md` (GOAL, allowlista, bramki, Q92) — to jest pełny zakres tematu w tym pliku. Brak DODATKU nie zablokował pracy.
- Miejsce na dysku: przy starcie 3.4 GB wolne, po `npm ci --ignore-scripts` (gra/) 2.2 GB wolne (próg web 4 GB przekroczony przed startem — odnotowane, nie wstrzymywano bo zmiana nie tworzy worktree Rust ani FC).
- Plik `gra/node_modules` jest ignorowany przez git; usunięty po pracy.

## RUNDY

1/5 (ta runda). Ostatni werdykt: brak (pierwsza runda). Decyzja wymagana: nie.

## UWAGI-DLA-ORKIESTRATORA

- Teksty opisów (Top3 Hastati „Atak dystansowy 3”, Thorakites/Drużynnik opisy oparte o stare pociski) są nieaktualne po zmianie — do paczki UNITTXT.
- `Atak dystansowy` Drużynnika w Top3 wzmiankuje wartości (7 pocisków vs 4) — jw.
- Brak DODATKU w repo: orkiestrator powinien zapisać go, jeśli miał zawierać coś ponad 00-dispatch.md.

## NASTĘPNY KROK

Evaluator (SONNET): zweryfikować diff (4 pliki, 20/20 linii), wartości z Q92 (Hastati 6, Thorakites 4, Drużynnik 4, Evocati 6 bez zmian), bramki powyżej, brak zmian w logice i allowlisty.

DEPLOY/PUSH: NIE WYKONANO

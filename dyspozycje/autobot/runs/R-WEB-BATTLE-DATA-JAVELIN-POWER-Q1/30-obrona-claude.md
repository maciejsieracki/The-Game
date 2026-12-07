# R-WEB-BATTLE-DATA-JAVELIN-POWER-Q1 — obrona Operatora (runda 2/5, odpowiedź na Evaluatora)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (dane jednostek; zero logiki bitwy)
TEMAT: R-WEB-BATTLE-DATA-JAVELIN-POWER-Q1
GOAL: siła rzutu (Atak dystansowy) wg Q92 — Hastati 6, Thorakites 4, Drużynnik 4 (bez zmian: Evocati 6, Wojownik germański 4, Gaesatae 4). Obrona domyka dwa zarzuty Evaluatora: pokrycie testem cache fieldPower oraz pozostawienie tekstów poza zakresem.

## Odpowiedzi na zarzuty

Zarzut 1 (nit): cache fieldPower Thorakites (40) i Drużynnika (34.5) nie chroniony testem z bramek.
Werdykt: PRZYJMUJĘ.
Poprawka: w `gra/tools/units-battle-rules-data-test.cjs`, sekcja (5), lista jednostek sprawdzanych formułą runtime rozszerzona o `Hastati`, `Thorakites`, `Drużynnik` (poprzednio tylko Gaesatae, Gwardzista z champi, Medżaj).
Dowód mutacji (kopia pliku z `fieldPower` +1 dla Thorakites i Drużynnika, uruchomienie przez `UNITS_JSON`):
```
Thorakites: 40 -> mutacja 41
Drużynnik: 34.5 -> mutacja 35.5
  FAIL: Thorakites: fieldPower (cache) = moc z formuly runtime (got 41, want 40)
  FAIL: Drużynnik: fieldPower (cache) = moc z formuly runtime (got 35.5, want 34.5)
units-battle-rules-data-test: 74 pass / 2 fail   (MUT_EXIT=1)
```
Wynik na właściwych danych: `units-battle-rules-data-test: 76 pass / 0 fail` (EXIT=0), wcześniej 70 pass.

Zarzut 2 (nit, poza zakresem): teksty Top3/Historia/opisy 3 jednostek nieaktualne.
Werdykt: ODRZUCAM z dowodem — zmiana tekstów jest jawnie zakazana w dispatchu tematu:
`ZAKAZ: logika bitwy, teksty opisów (osobna paczka UNITTXT)` (00-dispatch.md, sekcja ALLOWLISTA/ZAKAZ).
Allowlista nie obejmuje plików z tekstami, więc nie zmieniam ich w tej rundzie. Nieaktualność opisów pozostaje jawną uwagą dla orkiestratora (10-operator-claude.md, UWAGI-DLA-ORKIESTRATORA), do paczki UNITTXT.

## ZMIANY/COMMIT

- `gra/tools/units-battle-rules-data-test.cjs` (sekcja 5: rozszerzenie listy jednostek fieldPower).
- `dyspozycje/autobot/runs/R-WEB-BATTLE-DATA-JAVELIN-POWER-Q1/30-obrona-claude.md` (ten raport).
- Dane `gra/data/units.json` i pozostałe testy bez zmian w tej rundzie (zatwierdzone w bazie z 10-operator-claude.md).
- Commit: SHA w polu sha wyniku (czubek pracy), wykonany wyłącznie przez `git add <ścieżki>`.

## TESTY

- `node tools/units-battle-rules-data-test.cjs` (po poprawce, na właściwych danych): 76 pass / 0 fail, EXIT=0.
- Mutacja fieldPower Thorakites/Drużynnik: 74 pass / 2 fail, MUT_EXIT=1 (wykryta).
- Pozostałe bramki z 10-operator-claude.md nie były ponownie uruchamiane w tej rundzie: zmiana dotyczy wyłącznie oczekiwań jednego testu, nie danych ani logiki. NIE ZMIERZONO ponownie: tsc, logic, tech-tree, research, unit-replace, combat, unit-power, ranged-health-card-align i pozostałe testy zależne (wyniki z rundy 1 bez zmian).
- Uwaga środowiskowa: `gra/node_modules` nieobecne w worktree; test `units-battle-rules-data-test.cjs` jest samodzielny (tylko `fs`/`path`), uruchomiony bez npm ci.

## BLOKADY

- DODATEK orkiestratora (`00-dispatch-DODATEK-claude.md`) nadal nieobecny w `origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0`; zakres brany z `00-dispatch.md`.
- Podpis commita: wykonywany zwykłym `git commit` bez `--no-gpg-sign`; jeśli podpis nie działa, zakończenie STATUS: INFRA (bez obejścia).

## RUNDY

2/5 (ta runda; poprzednia 1/5). Ostatni werdykt Evaluatora: nit nr 1 (przyjęty), nit nr 2 (odrzucony z dowodem). Decyzja wymagana: nie.

## NASTĘPNY KROK

Evaluator (SONNET): zweryfikować commit obrony (jedna zmiana w teście + raport), uruchomić `units-battle-rules-data-test.cjs` i potwierdzić mutację; następnie Final Control.

DEPLOY/PUSH: NIE WYKONANO

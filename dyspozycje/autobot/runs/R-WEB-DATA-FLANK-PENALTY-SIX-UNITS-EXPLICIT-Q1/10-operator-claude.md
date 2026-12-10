# Raport Operatora — R-WEB-DATA-FLANK-PENALTY-SIX-UNITS-EXPLICIT-Q1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (dane jednostek; zachowanie bitwy BEZ ZMIAN)
TEMAT: R-WEB-DATA-FLANK-PENALTY-SIX-UNITS-EXPLICIT-Q1
GOAL: Sześć jednostek (Zwiadowca, Galera, Taran, Taran okuty, Katapulta, Wieża oblężnicza) zachowuje 50% kary obrony z flanki, wartość zapisana jawnie w gra/data/units.json zamiast domyślnej wartości zapasowej kodu (decyzja Q97=A, 2026-12-07).
ZMIANY-COMMIT: kod 233b7c1a9 (baza 1b739050f, origin/main)
- gra/data/units.json: pole "Kara obrony z flanki (%)" z "—" na 50 u 6 jednostek. Diff: dokładnie 6 zmienionych pól (6 linii), 0 innych pól, 0 zmian w fieldPower, 75 jednostek bez zmian poza tym.
- gra/tools/flank-penalty-explicit-six-units-test.cjs (nowy test).
- Plik raportu: ten plik (commit podawany w odpowiedzi).
- Poza allowlistą: nic. Brak zmian w gra/src, bundle (wikiBundle.json nie zawiera klucza tego pola, więc regeneracja nie była potrzebna), WERSJE.md, gra-robocza.
TESTY:
- node tools/flank-penalty-explicit-six-units-test.cjs: 6 passed, 0 failed (kandydat 233b7c1a9).
  - 75 jednostek w units.json; sześć nazwanych ma jawne 50.
  - Strażnik: 75/75 pól numerycznych.
  - Mutacja na kopii: jedna z sześciu zmieniona na "—" → strażnik wykrywa (test nie jest pusty).
  - Zachowanie przez combat.ts (esbuild-bundle): flankRearDefensePenalty(combatUnitFromDef(wiersz), 'flank') = 0.5 dla każdej z sześciu, zarówno dla jawnego wiersza, jak i dla starego wiersza z "—" (ten sam wynik); pozycja 'front' = 0.
- Czerwony na bazie: sprawdzono logicznie i skryptem: na bazie 6 jednostek ma "—", więc asercja jawnego 50 pada (RED). Strażnik 75/75 na bazie też pada (6 wartości tekstowych).
- Bramki (wszystkie exit 0):
  - npx tsc --noEmit: exit 0
  - tools/logic-test.cjs: LOGIC OK (213/213)
  - tools/tech-tree-test.cjs: 20 pass, 0 fail
  - tools/research-test.cjs: PASSED 33 / FAILED 0 / TOTAL 33
  - tools/unit-replace-test.cjs: WSZYSTKIE TESTY ZIELONE (21/21)
  - tools/combat-test.cjs: COMBAT TEST 6/6 pass
  - tools/unit-power-test.cjs: 6 pass, 0 fail
  - tools/wiki-rules-text-guard-test.cjs: GREEN 18 PASS, 3 PASS, 0 FAIL
- Porównanie danych: git show bazy vs kandydat: 6 różnic pól, wszystkie "—" → 50 w polu "Kara obrony z flanki (%)".
- Nie uruchamiano npm run build/dev/export-data w gra/ (zakaz). npm ci --ignore-scripts: exit 0.
BLOKADY: brak.
UWAGI-DLA-ORKIESTRATORA:
- Plik 00-dispatch-DODATEK-claude.md nie istnieje w gałęzi origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0 (git show zwrócił "does not exist"). Pracowano wg 00-dispatch.md (główny dispatch, który zawiera GOAL, TESTY, ALLOWLISTĘ i zakazy) oraz zapisu z zadania. Luka rozstrzygnięta założeniem: wartość 50 (Q97=A) i nazwa pola z units.json.
- Zasada testowania „maksymalny poziom” nie dotyczy tego tematu (dane jednostek, brak suwaków ani poziomów trudności).
- Dysk po pracy: około 9 GB wolnego na / (przed start); gra/node_modules zainstalowane przez npm ci w worktree.
RUNDY: 1/5 (runda 1, FC/integracja poza Operatorem)
NASTĘPNY KROK: Evaluator (SONNET) → Obrona (HAIKU) → Final Control (SONNET) → integracja orkiestratora (merge-tree, sprawdzić `git merge-base --is-ancestor 233b7c1a9 <SHA integracji>` i `git diff --stat`).
DEPLOY/PUSH: NIE WYKONANO

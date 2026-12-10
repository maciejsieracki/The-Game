STATUS: PASS-WITH-NOTES
DOMAIN: GAME (dane jednostek; zero zmian logiki bitwy)
TEMAT: R-WEB-BATTLE-DATA-HYBRID-RANGED-UNITS-Q1
GOAL: obrona Operatora po r1 Evaluatora (kandydat d54e27eb7, baza 032cc1cc5): usunąć rozjazd zbuforowanego fieldPower w danych dla 3 zmienionych jednostek i skorygować liczby asercji w raporcie.
ZMIANY/COMMIT: patrz sekcja „Zarzuty i odpowiedzi” niżej oraz SHA w polu sha (commit obrony na gałęzi wf_*-wip, tylko allowlista: gra/data/units.json, gra/tools/units-battle-rules-data-test.cjs, dyspozycje/autobot/runs/R-WEB-BATTLE-DATA-HYBRID-RANGED-UNITS-Q1/10-operator-claude.md, ten raport).
TESTY:
- units-battle-rules-data-test (nowa wersja z sekcją (5) fieldPower): na poprawionych danych 70 pass / 0 fail; na danych kandydata d54e27eb7 (przed poprawką) 67 pass / 3 fail (Gaesatae 29.5 vs 31.5; Gwardzista z champi 44.5 vs 42; Medżaj 64.5 vs 65) — test łapie regresję; na bazie 032cc1cc5 57 pass / 13 fail (czerwony jak przed zmianą danych).
- Stara wersja testu (64 asercje, bez sekcji (5)): na poprawionych danych 64 pass / 0 fail; na danych kandydata 64 pass / 0 fail (stara wersja nie łapie rozjazdu — dlatego dodano sekcję (5)); na bazie 51 pass / 13 fail.
- ranged-health-card-align-test: ALL GREEN.
- unit-power-sort-test: 13 pass / 0 fail. unit-power-test: 6 pass / 0 fail. unit-replace-full-cost-test: 40 passed / 0 failed. ai-army-composition-per-civ-test: 295 passed / 0 failed (po zmianie fieldPower; ai-army-composition.ts l. 163 czyta cache).
- Pomiar wartości po poprawce: formuła z unit-power.ts (mnożnik pocisku 1 dla tych jednostek) = cache w JSON dla Gaesatae 31.5, Gwardzista z champi 42, Medżaj 65 (zgodne z pomiarem Evaluatora na runtime).
- NIE ZMIERZONO w tej rundzie: testy renderowe, zestaw battle-*, unit-top3-player-language-test i recruitment-panel-compact-row-test (przedistniejący błąd loadera .webp, bez zmian wyniku).
- Nie uruchomiono npm run build/dev/export-data. Środowisko: `npm ci --ignore-scripts` w gra/ (wymagane przez esbuild w testach unit-power).

BLOKADY: brak.

RUNDY: 2/5 (r1 Operator + FC r1 = Evaluator PASS-WITH-NOTES; ta runda = obrona r2)

## Zarzuty i odpowiedzi

1. (gra/data/units.json, fieldPower) — PRZYJMUJĘ. Naprawiono: fieldPower Medżaj (Gwardia Faraona) 64.5 -> 65, Gaesatae 29.5 -> 31.5, Gwardzista z champi 44.5 -> 42. Wartości zgodne z formułą runtime unit-power.ts dla jednostek z mnożnikiem pocisku 1. Nie uruchomiono pełnej regeneracji gra/tools/unit_power.py (apply_power_cache) na całym pliku: zmieniłaby ona 8 jednostek strzeleckich (Procarz, Procarz (Huaracoc), Łucznik, Łucznik egipski/nubijski/sumeryjski/akadyjski/asyryjski), których cache jest świadomie nieaktualny wg komentarza w unit-power.ts (armyFieldPower liczy je na żywo z ranged_damage_mult). Zmiana poza zakresem tematu. Dodano sekcję (5) w units-battle-rules-data-test.cjs (asercja cache = formuła dla 3 jednostek), która łapie dokładnie ten rozjazd (67/3 na danych kandydata).
2. (liczby asercji w 10-operator-claude.md) — PRZYJMUJĘ. Skorygowano: test ma 64 asercje w wersji z d54e27eb7 (70 po dodaniu sekcji (5)); na bazie 51 pass / 13 fail (nie 46/10); na kandydacie 64/0 (nie 56/0 — liczba 56 była błędna).
3. (zasięg hybryd w danych = 2, informacyjnie) — bez zmiany. Zgodnie z dispatchem pkt 4 i sekcją „Zasięg hybryd” raportu Operatora. Potwierdzone przez Evaluatora (battleScene.ts l. 1444-1451: max(2, zasięg) dla Atak dystansowy > 0).

## Zmiany w plikach (ta runda)

- gra/data/units.json: 3 linie `fieldPower` (Medżaj, Gaesatae, Gwardzista z champi); reszta bez zmian.
- gra/tools/units-battle-rules-data-test.cjs: sekcja (5) fieldPower dla 3 jednostek.
- dyspozycje/autobot/runs/R-WEB-BATTLE-DATA-HYBRID-RANGED-UNITS-Q1/10-operator-claude.md: korekta liczb asercji i opis poprawki.

## Uwagi dla FC / orkiestratora

- Wiki/opisy (wikiBundle.json, units.ts l. ~2814, jednostki-z3-plemiona.ts l. 808) nadal wymagają osobnej paczki tekstów — bez zmian w tej rundzie (poza allowlistą).
- Zalecenie FC: sprawdzić `git diff -- gra/data/units.json` (6 linii: 3 usunięte + 3 dodane, tylko fieldPower).

NASTĘPNY KROK: FC (Sonnet) na commicie obrony r2; po PASS — integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

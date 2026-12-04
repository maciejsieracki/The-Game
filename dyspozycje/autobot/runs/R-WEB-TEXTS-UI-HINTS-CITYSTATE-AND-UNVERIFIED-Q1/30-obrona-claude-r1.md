# R-WEB-TEXTS-UI-HINTS-CITYSTATE-AND-UNVERIFIED-Q1 — obrona Operatora (runda 2, odpowiedź na raport FC c6c7ebd87)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (tylko teksty; ZERO zmian logiki gry)
TEMAT: R-WEB-TEXTS-UI-HINTS-CITYSTATE-AND-UNVERIFIED-Q1
GOAL: rozbieżne teksty poradnika i podpowiedzi UI zgodne z kodem (R16, R14); zarzuty Evaluatora rozstrzygnięte.
BAZA: c9b06c10a (kandydat), `git checkout --detach c9b06c10a`.

## Odpowiedzi na zarzuty

| Nr | Decyzja | Dowód / zmiana |
|---|---|---|
| 1 (R16) | PRZYJMUJĘ | Poradnik `docs/PORADNIK-GRACZA/03-pasek-zasobow.md:344` był ROZBIEŻNY. Kod: `gra/src/game/citizen-resource-upkeep.ts:257` (`growthPctDelta = missing.length * CITIZEN_UPKEEP_GROWTH_PCT_PER_MISSING`), wartość `gra/data/citizen-resource-upkeep.json` `_kara.rozwojPctZaBrakujacy = -1`; stan dla każdego miasta liczony z magazynu centralnego (`gra/src/main.ts:45998-46000`). Zdanie „nie z magazynu państwa” zastąpione zdaniem: brak surowców budowlanych obywateli (drewno/glina/ceramika; od Brązu kamień; od Żelaza cegła) w magazynie państwa obniża Rozwój każdego miasta o 1 pkt % za każdy brakujący surowiec. Lista surowców zgodna z `epoki` w `gra/data/citizen-resource-upkeep.json`. Fraza dodana do strażnika `gra/tools/wiki-rules-text-guard-test.cjs`; na bazowym bundle (`c9b06c10a`) strażnik daje RED (1 FAIL), na poprawionym GREEN. |
| 2 (R14 nota) | PRZYJMUJĘ | Poradnik `docs/PORADNIK-GRACZA/12-dyplomacja.md:84` już opisuje wzrost ORAZ limit ludności („rośnie i ma limit ludności bez premii cywilizacyjnych”) — bez zmiany. Podpowiedź UI w `gra/src/ui/newGameFlow.ts` (pozycja `cityStateDifficulty`, `hint`) miała tylko „Wzrost ludności miast-państw” — zmieniono na „Wzrost i limit ludności miast-państw” (reszta bez zmian). Limit potwierdzony w `gra/src/game/population-growth-v85.ts` `growthCivMapForSameTypeRivals` (komentarz: wzrost i LIMIT populacji liczone jak dla cywilizacji BEZ premii). Fraza dodana do `UI_WYMAGANE` strażnika. |
| 3 (R14 nota) | PRZYJMUJĘ jako notę, BEZ zmiany tekstu | `newGameFlow.ts:804` to opis GŁÓWNEJ trudności „Łatwy”, nie trudności miast-państw. „AI ×2 wolniej” dotyczy AI; czy wzrost miast-państw na Łatwym jest spowolniony — NIE ZWERYFIKOWANO. Brak dowodu błędu, tekst nie zmieniany. |
| 4 (R14 Trudny) | PRZYJMUJĘ — NIE ZMIERZONO | Pomiar wzrostu miast-państw na Trudnym wymaga przebiegu gry na żywo (harness); nie wykonano w tej rundzie. |
| 5 (R29 „zwykle”) | PRZYJMUJĘ | `docs/PORADNIK-GRACZA/17-zaawansowane.md:14`: usunięto „zwykle” („Slot quick **nadpisuje** ostatni szybki zapis”). Samo twierdzenie o nadpisywaniu pozostaje NIE ZWERYFIKOWANE (reguła slotu quick nie zlokalizowana). |

## Diff (przed → po)

- `docs/PORADNIK-GRACZA/03-pasek-zasobow.md:344`: „Wzrost miast nadal idzie z **lokalnego bufora**, nie z magazynu państwa.” → „Wzrost miast nadal idzie z **lokalnego bufora żywności**. Osobno brak **surowców budowlanych obywateli** (drewno, glina, ceramika; od Brązu także kamień; od Żelaza także cegła) w **magazynie państwa** obniża **Rozwój** każdego miasta imperium o **1 pkt %** za każdy brakujący surowiec.”
- `gra/src/ui/newGameFlow.ts` (string `hint` pozycji `cityStateDifficulty`): „Wzrost ludności miast-państw:” → „Wzrost i limit ludności miast-państw:”. Logika bez zmian.
- `docs/PORADNIK-GRACZA/17-zaawansowane.md:14`: „Slot quick zwykle **nadpisuje**” → „Slot quick **nadpisuje**”.
- `gra/tools/wiki-rules-text-guard-test.cjs`: +2 wymagane frazy (R16 w bundle; R14/limit w UI).
- `gra/src/data/wikiBundle.json`: wyłącznie regeneracja `node gra/tools/bundle-wiki-for-game.cjs` (na bazie regeneracja daje zero różnic — sprawdzone przed edycją).

## Ustalenia poza allowlistą (NIE edytowano — do orkiestratora)

- `gra/src/ui/empireDetailPanel.ts` (stopka „Magazyn centralny…”, ok. linii 3465): „Wzrost ludności zależy od racji i bonusów lokalnych — nie z nadwyżki centralnej.” Pomija karę za brak surowców w magazynie państwa (Rozwój −1 pkt % za brakujący surowiec). Plik poza allowlistą.
- `docs/PORADNIK-GRACZA-SPIS-TRESCI.md:657`: „Wzrost miast — z bufora lokalnego, nie z magazynu państwa” — ta sama nieaktualna teza. Plik poza `docs/PORADNIK-GRACZA/**`.

## Zakres niedokończony

- R03, R26, R30 (NIE ZWERYFIKOWANO w audycie) nie były przedmiotem zarzutów FC w tej rundzie i nie zostały rozstrzygnięte.

## TESTY

- `node gra/tools/wiki-rules-text-guard-test.cjs` → GREEN: 18 fraz PASS, 2 zakazane nieobecne PASS, 0 FAIL (po zmianach).
- Ten sam strażnik na bazowym bundle (`c9b06c10a`) → RED: 1 FAIL (R16).
- `node gra/tools/civpedia-glod-karencja-tekst-guard-test.cjs` → GREEN: 8 PASS, 0 FAIL.
- `node gra/tools/polish-language-audit-q1-guard-test.cjs` → 5430 ok / 1 fail; jedyny FAIL: `odmiana (esbuild): Cannot find module 'esbuild'` — brak `npm ci` w worktree (środowisko, nie treść).
- `git diff --check` → czysto.
- NIE URUCHAMIANO: tsc, logic, tech-tree, research, unit-replace, combat, unit-power, civpedia-okno-laski, diplo-trust-war-n6 (wymagają `npm ci`; nie wykonano w tej rundzie).

## BLOKADY

- Brak `npm ci --ignore-scripts` w gra/ — bramki zależne od esbuild/tsc nie uruchomione lub jedna nie uruchomiona (patrz TESTY).

## RUNDY

2/5 (obrona po FC r1).

## NASTĘPNY KROK

Evaluator r2 weryfikuje diff i bundle (regeneracja = cmp), potem FC. Przed FC: `npm ci --ignore-scripts` w gra/ i pełne bramki; R03/R26/R30 do rozstrzygnięcia.

## DEPLOY/PUSH: NIE WYKONANO

# 00 — Dispatch

TEMAT: R-WEB-MILITARY-CITY-CAPTURE-RING-Q1
RUNDA: 1/5
DATA: 2026-12-01
DOMAIN: GAME
ŚCIEŻKA: B (bez Workflow; delegacja przez bieżący runtime subagentów)
MODEL + EFFORT per rola: Operator: model/effort nie są ujawnione w metadanych delegacji; wymagany routing repozytorium `gpt-6-luna/high` do weryfikacji przez koordynatora. Evaluator: `gpt-6-luna/high`. Final Control: `gpt-6-luna/high`.

## WYZWALACZ

Zwolnił się slot po potwierdzonej publikacji ręcznych dróg w FALI 947. Orkiestrator wznowił najwyżej jeden nowy temat z oczekującej tabeli; kolejka na `codex/auto-infra-roads-frontier-intake` (`2e38f7ec`) wskazuje tę sprawę jako następny kwalifikujący się temat. Koordynator zlecił Operatorowi implementację i testy.

## GOAL

Przy zbrojnym zdobyciu miasta w wojnie, w tym kapitulacji oblężniczej, nowy właściciel przejmuje pola faktycznie należące do pierścienia zdobytego miasta oraz ulepszenia należące do poprzedniego właściciela na tych polach; rozstrzyganie nakładających się miast i fortów pozostaje zgodne z istniejącymi zasadami, a pokojowe założenie miasta, budowa fortu, cesja pokojowa i bunt nie dostają nowego mechanizmu przejęcia.

## KRYTERIA KOŃCA — binarne PRAWDA/FAŁSZ

- **PRAWDA/FAŁSZ:** test używa rzeczywistego rozstrzygnięcia zwycięskiego węzła `territoryOwnerAt` (odległość, kolejność, forty i osłony), nie samej geometrii promienia.
- **PRAWDA/FAŁSZ:** rzeczywisty zdobyty węzeł zachowuje przedzdobywczy promień, jeśli strata ludności zmniejszyłaby zasięg; zapis i odczyt miasta zachowują tę wartość.
- **PRAWDA/FAŁSZ:** ulepszenie na polu zdobytego miasta przenosi właściciela, a ulepszenia bliższej innej cywilizacji, innego miasta tego samego właściciela i osłanianego fortu nie zmieniają właściciela.
- **PRAWDA/FAŁSZ:** bitwa/szturm/puste miasto oraz osobna ścieżka kapitulacji głodowej używają wspólnego transferu; cesja i pokojowe założenie nie wywołują nowego hooka.
- **NOWE bramki tematu:** `node gra/tools/military-city-capture-ring-test.cjs`, istniejące testy `territory-improvement-owner`, `perf-territory-index-equiv`, `ai-founding-territory`, `siege-surrender-enter-city`, `city-capture-pop-loss`, `peace-city-cession-and-rewar`, TypeScript 5.9.3 oraz `git diff --check`.
- **Defensywne testy istniejące:** overlap/fort shields, pokojowa ochrona, wynik kapitulacji i save/load.

## ALLOWLISTA — nic poza tym

- `gra/src/map/territory.ts`
- `gra/src/game/cities.ts`
- `gra/src/game/city-capture-territory.ts`
- `gra/src/main.ts`
- `gra/tools/military-city-capture-ring-test.cjs`
- `dyspozycje/autobot/runs/R-WEB-MILITARY-CITY-CAPTURE-RING-Q1/00-dispatch.md`
- `dyspozycje/autobot/runs/R-WEB-MILITARY-CITY-CAPTURE-RING-Q1/10-operator.md`

Zakazane bezwzględnie: pliki z sekretami, `docs/decyzje/<ID>.md`, `.git/**`, `dyspozycje/WERSJE.md`, bundlowane artefakty oraz ścieżki `gra-robocza/` i `gra-kanon/`.

## IZOLACJA

Worktree: `/dev/shm/capture-city-ring`; gałąź `CAPTURE-RING-wip/operator`; baza jawna: świeży zdalny `origin/main` `9b1d15444b0a08234eacdf72dfbc4eab0abd854f` (FALA 947). Sparse checkout bez bundli; `gra/node_modules` jest symlinkiem do wspólnego drzewa zależności i nie może trafić do commita.

## REGUŁA PRZECIW SAMOOSZUKIWANIU

Nie wnioskuj z samego promienia ani z komentarza „pierścień zostaje”. Rozstrzygnij każdy przypadek istniejącą funkcją terytorium i identyfikacją wygrywającego miasta/fortu; sprawdź zarówno stan przed, jak i po zmianie ownera i utracie populacji. Nie uznawaj asercji strukturalnej za dowód transferu ulepszeń.

## PROCEDURA NAPRAWCZA PRZY FAIL

Evaluator niezależnie wskaże konkretny defekt (plik i linia) oraz minimalną poprawkę. Korekta wraca do Operatora na tym samym ID, tej samej gałęzi i worktree; nie poszerza zakresu. Nie przekraczać 5 rund. Przy konflikcie kontraktu zatrzymać kodowanie i zapisać pełne `decision-abc.md` zgodnie z C-018/C-054.

## GRANICE (naruszenie = FAIL)

Zakres z rejestru z `a9540b16`: wyłącznie zbrojny podbój i kapitulacja. Nie przenosić ulepszeń innej cywilizacji, nie usuwać istniejącej ochrony fortu/cudzego miasta, nie zmieniać pokojowej cesji, buntu, zakładania miast, ekonomii ani progów populacji. Zachować parytet gracza i AI oraz zgodność starych zapisów; nie integrować, nie publikować i nie pushować.

## OBIEG

Operator → niezależny Evaluator → warunkowa Obrona po ponumerowanych zarzutach → niezależny Final Control → integracja orkiestratora → `READY_FOR_DEPLOY` → osobna bramka deploy/push. Operator nie ocenia, nie integruje, nie deployuje i nie pushuje.

## NOTA PROCESOWA

We wstępnej analizie wykonalności w tej sesji pojawił się prototyp diffu przed zapisaniem tego pliku dispatchu. Artefakt zostaje jawnie oznaczony dla Evaluatora; nie przedstawiam go jako zgodności z wymogiem „dispatch przed pierwszą zmianą”. Baza, allowlista i GOAL są teraz zamrożone w tym dispatchu, a Operator raportuje dokładny zakres tego zdarzenia.

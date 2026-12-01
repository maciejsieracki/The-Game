TEMAT: R-WEB-MANUAL-ROAD-CITY-DRAG-Q1
RUNDA: 1/5
DATA: 2026-12-01
DOMAIN: GAME
ŚCIEŻKA: B (prompt)
MODEL + EFFORT per rola: Operator Codex gpt-6-luna/high / Evaluator Codex gpt-6-luna/high / Final Control Codex gpt-6-luna/high

## WYZWALACZ

Kolejka przejęcia AutoBot z 2026-11-30 wskazuje temat jako następny po potwierdzeniu integracji i readbacku FALI 945. Orkiestrator uruchomił Operatora po sprawdzeniu najnowszego `main` (9c67e2e7037861cf6b953dc3c83bf0a2bb45b9bc) i gałęzi kolejki (`f88aba6521847b5d86365e27074873562d115815`).

## GOAL

W trybie budowania ulepszenia Droga gracz może przeciągnąć lewym przyciskiem od jednego własnego miasta do drugiego, zobaczyć deterministyczny podgląd dozwolonej trasy i po zwolnieniu zlecić budowę jej odcinków zwykłą ścieżką walidacji, kosztu i zmiany stanu.

## KRYTERIA KOŃCA — binarne

1. Nowy czysty helper zwraca uporządkowaną trasę między dwoma miastami, z uwzględnieniem ograniczeń przechodniości; brak połączenia / wody / luki terytorium nie daje trasy. Sprawdzenie: `node gra/tools/manual-road-city-drag-test.cjs`.
2. UI uzbraja trasę wyłącznie po LPM na własnym mieście przy aktywnej Drodze, aktualizuje podgląd podczas przeciągania i po zwolnieniu na innym własnym mieście przesyła poszczególne heksy przez istniejące `createBuildRequest` + `applyBuildRequest`. Sprawdzenie: test mainguard i niezależny przegląd diffu.
3. Jednoklikowe stawianie drogi zachowuje istniejącą ścieżkę `handleHexClick`; drag jednostki i kamera zachowują dotychczasowe bramki. Sprawdzenie: test mainguard, typowanie i kontrola regresji.
4. `tsc --noEmit` i `git diff --check` przechodzą na stanie Operatora.

## ALLOWLISTA

- `gra/src/main.ts`
- `gra/src/game/road-network-plan.ts`
- `gra/tools/manual-road-city-drag-test.cjs`
- `dyspozycje/autobot/runs/R-WEB-MANUAL-ROAD-CITY-DRAG-Q1/00-dispatch.md`
- `dyspozycje/autobot/runs/R-WEB-MANUAL-ROAD-CITY-DRAG-Q1/10-operator.md`

Zakres wyklucza: inne typy ulepszeń, automatyczne drogi AI, koszt/kwalifikację drogi, nowe mosty lub przejścia wodne, panning/poruszanie kamerą, ruch jednostek, publikację Roboczej i integrację `main`.

## IZOLACJA

Worktree `/dev/shm/manual-roads`, branch `R-WEB-MANUAL-ROAD-CITY-DRAG-Q1`, baza `main` SHA `9c67e2e7037861cf6b953dc3c83bf0a2bb45b9bc`. Zmiany runu i kodu pozostają na branchu tematu; bez merge/deploy.

## REGUŁA PRZECIW SAMOOSZUKIWANIU

Nie uznawaj podobnego automatycznego planu dróg za dowód działania interfejsu ręcznego przeciągania. Sprawdzaj nowy trigger, preview, release i kosztową ścieżkę jako oddzielne warunki.

## PROCEDURA NAPRAWCZA PRZY FAIL

Evaluator wskazuje konkretne defekty i ich pliki/miejsca; poprawka trafia do Operatora w tej samej rundzie/ID, bez rozszerzenia zakresu. Po pięciu rundach bez pozytywnego Final Control wymagana blokada `LIMIT-5-EXCEEDED`.

## GRANICE

Nie omijać `buildApi` ani `applyBuildRequest`; nie stawiać dróg na heksach bez standardowej walidacji terytorium, terenu, technologii i kosztu; nie zmieniać klików ani obsługi kamery/jednostek poza rozpoznaniem dedykowanego city-to-city road drag. Dla niejednoznaczności w regule gry wrócić z `DECISION_REQUIRED`.

## OBIEG

Operator → niezależny Evaluator → (warunkowo) Obrona → niezależny Final Control → integracja orkiestratora po PASS. Operator nie integruje ani nie publikuje.

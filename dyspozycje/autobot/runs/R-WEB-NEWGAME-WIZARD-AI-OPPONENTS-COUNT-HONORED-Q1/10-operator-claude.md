# R-WEB-NEWGAME-WIZARD-AI-OPPONENTS-COUNT-HONORED-Q1 — raport Operatora (runda 1/5)

STATUS: DECISION_REQUIRED
DOMAIN: GAME (kreator nowej gry → tworzenie świata)
TEMAT: R-WEB-NEWGAME-WIZARD-AI-OPPONENTS-COUNT-HONORED-Q1
GOAL: (1) pomiar stanu obecnego liczby AI dla wyboru 3/7/14; (2) implementacja „liczba AI = wybór gracza”; (3) pomiar po zmianie.
BAZA: 032cc1cc5084c91d902ad5e943fb74f57e6dbb18 (origin/main), worktree odłączony od tej bazy, bez zmian w kodzie gry.
ZMIANY/COMMIT: tylko skrypty pomiarowe w `dyspozycje/autobot/runs/R-WEB-NEWGAME-WIZARD-AI-OPPONENTS-COUNT-HONORED-Q1/pomiary/` i ten raport. Zmian w `gra/src/**` NIE wykonano.

## Uwagi do wejścia (wykryte przed pracą)
- Plik `00-dispatch-DODATEK-claude.md` NIE istnieje na gałęzi `claude/sprawdzenie-funkcjonalnosci-ek4ra0` (ani na `main`). Pracowano wyłącznie wg `00-dispatch.md`.
- Pliki źródłowe podane w dispatchu (`FAKTY-2-ai-max-ignored.md`, `WIZREST`) nie istnieją w tym worktree; nie były czytane.
- Instalacja: `gra/node_modules` zainstalowane przez `npm ci --ignore-scripts` (71 pakietów); katalog nie jest częścią commita.

## Pomiar 1 — opcje suwaka „Cy” w kreatorze (czysta funkcja `civTypesMenuForMapLabel`, odczyt)
Menu pokazuje 3 opcje: min / domyślna / max, przycięte do liczby cywilizacji dostępnych w epoce startu (`clampTypyTripleToEpoch`).

| Epoka startu (cywilizacje wchodzące) | Standardowy | Duży | Ogromny |
|---|---|---|---|
| Kamień (8) | 4 / 5 / **7** | 5 / 6 / **8** | 6 / 7 / **8** |
| Brąz (14) | 5 / 6 / **8** | 8 / 9 / **11** | 10 / 11 / **13** |
| Żelazo (15) | 5 / 6 / **8** | 9 / 10 / **12** | 11 / 12 / **14** |

Wniosek: „do 14” jest osiągalne w kreatorze tylko dla Ogromnego w epoce Żelaza. Dla Standardowego max to 8 (7 AI), a w epoce Kamienia max to 8 we wszystkich rozmiarach. Dispatch zakładał „do 14” ogólnie — to nieprawda dla większości konfiguracji.

## Pomiar 2 — liczba klastrów (typów cywilizacji) z `computeClusters` (odczyt, esbuild + Node)
Mapa: Standardowy, typ Pangea, ustawienia rzek/lasów/pustyń/rzeźby = Normalne-Średnie (`worldDensity: medium`), skrypt `pomiary/count-entry.ts`.

| Epoka startu | Ziarno | Wybór 3 | Wybór 7 | Wybór 14 |
|---|---|---|---|---|
| Kamień | 42 | 3 | 7 | **8** (żądanie obcięte do rozmiaru rosteru epoki = 8) |
| Żelazo | 42 | — | 7 | 14 |
| Żelazo | 1337 | — | 7 | 14 (ostrzeżenie „Tylko 13/14 środków”, ostatecznie 14) |
| Żelazo | 4242 | — | 7 | 14 (ostrzeżenie „Tylko 13/14”, ostatecznie 14) |

Wniosek: na Standardowym w epoce Żelaza generator tworzy tyle klastrów, ile zażądano (dla 3 ziaren). Ucięcie do 8 pojawia się wyłącznie w epoce Kamienia, bo `nTypy = min(żądane, rosterCap)` z `rosterCap = długość rosteru epoki startu` (`gra/src/map/clusters.ts`, ok. l. 3523–3527). Liczba AI = typy − 1, więc „14 → 7” to dokładnie przypadek epoki Kamienia (8 typów → 7 AI).

Ścieżka w grze: `main.ts` przekazuje `startEpochId: _menuEpochId || 'kamien'` (l. 11836, 34228) oraz `aiOwnerIds`/`aktywneTypy` do `assignAiCivTypes` (l. 10456–10470). Wybrana epoka z kreatora trafia do świata (`newGameFlow.ts` l. 2457 `epochId: selEpoch`).

## Pomiar 3 — NIE ZMIERZONO
- Ogromny + Żelazo + żądanie 14 (największa możliwa konfiguracja z menu): przebieg w tle trwał ponad 30 min bez wyniku (generowanie mapy Ogromnej jest zbyt wolne dla tego harnessu). Proces zatrzymany. Brak danych o zachowaniu przy 14 na dużej mapie.
- Liczba AI w prawdziwym `main.ts` po starcie (tworzenie właścicieli, nie tylko klastrów) — nie uruchamiano przeglądarki ani pełnego startu gry.
- Czas generowania świata i czas tury AI 14 vs 7 (krok 3 dispatchu) — NIE ZMIERZONO: bez zmiany kodu nie ma czego porównywać, a pełny start świata w Node jest kosztowny.
- Krok 2 (implementacja) — NIE WYKONANO: opisana niżej decyzja musi zapaść przed zmianą.

## Ocena dla orkiestratora
1. Z kodu i pomiarów nie wynika „stała 7” w kodzie kreatora: limit 7 AI to skutek rosteru epoki Kamienia (8 cywilizacji) i menu, które w tej epoce nie oferuje więcej niż 8 typów.
2. Dla konfiguracji dostępnych w menu (Standardowy/Duży w epoce Żelaza lub Brązu) świat tworzy zażądaną liczbę klastrów (zmierzone do 14).
3. Nie zreprodukowano zgłoszonego „kreator pozwala 14, świat tworzy 7” w ścieżce, którą pokazuje kod menu. Możliwe źródła, których nie zmierzono: stan zapisany w ustawieniach przywracany przed `syncCivTypesOptions`, albo konfiguracja Ogromny+Kamień spoza menu. Wymaga odtworzenia na żywo.

## Decyzja wymagana (do właściciela przez orkiestratora, wg zasad ABC)
Sytuacja w grze: przy starcie w Epoce Kamienia na mapie jest najwyżej 8 cywilizacji (7 rywali AI), bo tylko tyle nacji istnieje w tej epoce. Pytanie: czy w Epoce Kamienia ma być dopuszczone więcej rywali?
- A (Rekomendowane): zostawić — w Epoce Kamienia max 7 rywali, jak dziś. Gracz widzi max 8 w suwaku. Konsekwencja implementacyjna: brak zmian w kodzie; tylko tekst pomocy w kreatorze. Konsekwencja testowa: istniejące testy kreatora bez zmian.
- B: dopuścić więcej rywali w Epoce Kamienia przez dodanie nacji do rosteru tej epoki. Konsekwencja implementacyjna: zmiana danych `civs.json` (pole `epokaWejscia`) i testów rosteru; wpływ na balans i wygląd epoki Kamienia.
- C: zostawić dane, a w kreatorze pokazać wprost „max 7 rywali w Epoce Kamienia” zamiast ukrytego ograniczenia. Konsekwencja implementacyjna: opis w UI; testy kreatora rozszerzone o napis.

Do decyzji wpływa też wynik pomiaru Ogromny+Żelazo+14 (NIE ZMIERZONO), którego nie udało się zamknąć w tej rundzie.

## Testy
- `tsc --noEmit`, logic-test, tech-tree-test, research-test, unit-replace-test, combat-test, ai-test: NIE URUCHAMIANO (brak zmian w kodzie gry, więc bez wartości dowodowej w tej rundzie).
- Nowy test czerwony→zielony: NIE WYKONANO (krok 2 nie wykonany).

## BLOKADY
- Decyzja właściciela wg sekcji „Decyzja wymagana” (A/B/C) przed implementacją.
- Pomiar Ogromny+Żelazo+14 NIE ZMIERZONO (zbyt długi przebieg w tym harnessie).

## RUNDY
1/5 — zużyta 1 runda; ostatni werdykt: brak (Operator); decyzja wymagana: tak.

## NASTĘPNY KROK
Zadać właścicielowi pytanie ABC z sekcji „Decyzja wymagana” (orkiestrator, wg zasad turnieju C-018). Po odpowiedzi: wariant A → zamknąć temat tekstem i testem napisu; B/C → osobna runda Operatora z implementacją i pomiarem 3/7/14 na ≥3 ziarnach.

## DEPLOY/PUSH: NIE WYKONANO

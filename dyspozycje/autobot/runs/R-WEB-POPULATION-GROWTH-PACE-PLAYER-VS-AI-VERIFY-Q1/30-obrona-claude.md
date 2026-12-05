STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-POPULATION-GROWTH-PACE-PLAYER-VS-AI-VERIFY-Q1
GOAL: odpowiedzieć na zarzuty Evaluatora (2956339e4) do r1: (1) pomiar na żywo z tabelą, (2) uzasadnienie blokady, (3) skrypt odtwarzalny, (4) scenariusze z (2), (5) werdykt (B) z dowodem, (6) werdykt (C) z liczbami, (7) numery linii. Zero zmian w gra/src i gra/data.
BAZA: e3463095e16619133f7e09ba83816f4103404f39 (origin/main, FALA 961); kandydat r1: 02f26b02b.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ (częściowo naprawione). Wykonano pomiar na żywo (Chromium, bundle vite zbudowany poza repo, harness `tools/ai-economy-measure-run.cjs`, 30 tur, dwa ziarna 4242 i 1337). Tabela: `31-tabela-live.md`, surowe dane: `31-live-seed4242.jsonl`, `31-live-seed1337.jsonl`. Ograniczenia: rekord tury zaczyna się od T2 (T2 = linia bazowa, każde miasto ma 1 obywatela; T1 nie ma osobnego rekordu); T30 ma mało jednomiastowych AI (n=8 i n=3), bo AI łączą się/znikają; tempo jest stałe ×1,50 (patrz pkt 4). Liczby w tabeli poniżej.
2. PRZYJMUJĘ. Blokada z r1 nie była uzasadniona: `npm ci --ignore-scripts` w gra/ (71 pakietów, OK), build `node ./node_modules/vite/bin/vite.js build --outDir /tmp/claude-0/pg-q1/dist` (OK, 19 s), /usr/bin/google-chrome obecny. Pomiar wykonany.
3. PRZYJMUJĘ. Skrypt pomiarowy z r1 nie powstał; własny runner (`population-growth-pace-measure.cjs`) zawisał w T2 (endTurnInProgress) i został usunięty z drzewa. Pomiar wykonano istniejącym, sprawdzonym harnessem. Dodany jest tylko narzędzie tabeli: `gra/tools/population-growth-pace-table.cjs` (odczyt jsonl, bez zmian gry). Odtworzenie: `node tools/ai-economy-measure-run.cjs --dist <dist> --profile <p> --out <o> --seed 4242 --turns 30 --every 10`, potem `node tools/population-growth-pace-table.cjs <o>`.
4. PRZYJMUJĘ (częściowo). Scenariusze 1–4 z GOAL (2) NIE zostały odtworzone na żywo. Powód: hak `__nnsMeasureDebug.startGame` (main.ts:35231) na sztywno ustawia `wzrostLudnosciPace: 'wysoki'`, a żaden hak nie ustawia 'wolny' ani nie przechodzi przez kreator; odtworzenie wymagałoby ścieżki UI kreatora i localStorage. NIE ZMIERZONO na żywo; poniżej dowód z kodu (linie).
5. PRZYJMUJĘ, werdykt (B) przeformułowany z dowodem (patrz sekcja werdyktów). Usunięto twierdzenie „NIE” bez dowodu.
6. PRZYJMUJĘ, pomiar liczbowy dodany (tabela). Wpływ progu żywności: ODRZUCAM założenie, że asymetria progu żywności zmienia wzrost. Dowód: `growthFoodStorageCap` (turn-economy.ts:1141) i `growthFoodThreshold` (turn-economy.ts:1126) nie mają żadnego wywołania poza własną definicją (`grep -rn growthFoodStorageCap\|growthFoodThreshold gra/src gra/tools` zwraca tylko turn-economy.ts). Łańcuch `applyPopulationGrowthThreshold` / `getPopulationGrowthThresholdMultiplier` (difficulty-cost.ts:118-134) jest martwy poza testami (tools/population-growth-tempo-test.cjs, tools/difficulty-cost-test.cjs). Asymetria AI x0,5 na hard w progu żywności NIE działa w grze.
7. PRZYJMUJĘ, numery zweryfikowane `grep -n` w tej rundzie: main.ts:15058 (`let gamePopulationGrowthPace … = 'normalny'`), main.ts:44452 (przekazanie gamePopulationGrowthPace do advanceCityEconomy), main.ts:46107 (`growthPace: gamePopulationGrowthPace`), population-growth-v85.ts:612 (`const paceMultiplier = WZROST_LUDNOSCI_PACE[growthPace]`, bez warunku na ownerId), population-growth-v85.ts:333-335 (trudnoscGracza, suma składników), population-growth-v85.ts:119-124 (premia trudności tylko dla gracza), newGameFlow.ts:313 (domyślnie 'normalny'), main.ts:51064 (fallback 'wysoki').

## Pomiar na żywo (T2 = linia bazowa; trudność 'Normalny' domyślna haka; tempo ×1,50 stałe)

Gracz = właściciel 0 (miasta / obywatele). AI z jednym miastem = właściciele AI z dokładnie 1 miastem w danej turze (populacja = suma obywateli).

Ziarno 4242:
| tura | gracz: miasta / obywatele | AI z 1 miastem: n | AI mediana | AI średnia | AI min–max | AI wszystkie: n / suma obywateli |
|---|---|---|---|---|---|---|
| T2 | 1 / 1 | 41 | 1 | 1.00 | 1–1 | 41 / 41 |
| T10 | 1 / 3 | 41 | 2 | 1.93 | 1–3 | 41 / 79 |
| T20 | 1 / 6 | 41 | 5 | 5.02 | 3–8 | 41 / 206 |
| T30 | 1 / 7 | 8 | 5.5 | 6.25 | 5–10 | 20 / 371 |

Ziarno 1337:
| tura | gracz: miasta / obywatele | AI z 1 miastem: n | AI mediana | AI średnia | AI min–max | AI wszystkie: n / suma obywateli |
|---|---|---|---|---|---|---|
| T2 | 1 / 1 | 41 | 1 | 1.00 | 1–1 | 41 / 41 |
| T10 | 1 / 2 | 41 | 2 | 2.02 | 1–3 | 41 / 83 |
| T20 | 1 / 4 | 41 | 5 | 5.46 | 2–10 | 41 / 224 |
| T30 | 1 / 6 | 3 | 5 | 6.00 | 5–8 | 16 / 400 |

Czytanie tabeli: przy tym samym tempie gracz nie rośnie wolniej niż typowe jednomiastowe AI (T10: 3 i 2 vs mediana 2; T20: 6 i 4 vs mediana 5). Próba gracza to jedno miasto na ziarno, więc to wskazówka, nie dowód statystyczny. Tabela nie mierzy wprost mnożnika (patrz pkt 4): mierzy populację przy stałym ×1,50.

## Werdykty (A) (B) (C) — z dowodem

(A) Czy AI ma ten sam mnożnik tempa co gracz: TAK, zgodnie z opisem kreatora („Dotyczy gracza i AI”, newGameFlow.ts:1941). Jedna zmienna `gamePopulationGrowthPace` (main.ts:15058) przechodzi do ekonomii wszystkich miast (main.ts:46107 → population-growth-v85.ts:612), bez warunku na ownerId. Potwierdzone także w tabeli: przy tym samym ×1,50 AI jednomiastowe rośnie tak samo jak gracz (T10–T20 w obu ziarnach).

(B) Czy gracz dostaje ×0,5 bez własnego wyboru: NIE MA ŚCIEŻKI KODU, która ustawia 'wolny' bez wyboru. Dowód: grep `'wolny'` w gra/src: newGameFlow.ts:461 (migracja z zapisanych ustawień), newGameFlow.ts:1945 i :1949 (wybór suwaka „Wolny”), newGameFlow.ts:2374 (etykieta), save.ts:745 (zapis pola), population-growth-tempo.ts:17 (odczyt zapisu). Wartość domyślna to 'normalny' (newGameFlow.ts:313; main.ts:15058); fallback 'wysoki' (main.ts:51064); brak pola w zapisie daje 'normalny' (population-growth-tempo.ts:17-22). Zatem ×0,5 pojawia się WYŁĄCZNIE, gdy wartość to 'wolny', a ta wartość pochodzi z suwaka „Wolny” w kreatorze, zapisanego w localStorage pod kluczem `civ-new-game-prefs-v1` (newGameFlow.ts:322, :382; odczyt :359, :522). Wniosek: ×0,5 jest zgodne z ustawieniem gry, jeśli właściciel kiedykolwiek wybrał „Wolny” (wybór przetrwa w localStorage do kolejnych gier). Czy tak było u właściciela, nie da się sprawdzić z tej sesji (brak dostępu do jego przeglądarki).

(C) Które asymetrie dają AI przewagę we wzroście: w procencie wzrostu (computeGrowthPercentV85, population-growth-v85.ts:322-335) jedyna asymetria zależna od właściciela to trudnoscGracza: gracz +1 pp na normal, +2 pp na easy, 0 na hard; AI 0 (population-growth-v85.ts:119-124, dane GROWTH_BONUS_PARAMS.difficultyBonus). To premia gracza, nie AI. Bonus cywilizacji (populationGrowthCivEraBonus, :111-116) zależy od civKey, nie od właściciela. Asymetria progu żywności (AI x0,5 na hard) NIE wpływa na wzrost (martwy kod, pkt 6). Wniosek: w kodzie wzrostu AI nie ma przewagi; jedyna asymetria działa na korzyść AI tylko pośrednio, przez brak premii gracza przy hard (0 pp dla obu).

## Cztery scenariusze z GOAL (2) — tylko kod (NIE ZMIERZONO na żywo)

1. Nowa gra z domyślnymi ustawieniami kreatora: 'normalny' (×1,00) — newGameFlow.ts:313; nie ×0,5.
2. Nowa gra po zmianie na „Wolny” i ponownym wejściu do kreatora: wybór zapisany w advOpts i localStorage (newGameFlow.ts:1949, :382); przy starcie advOpts odtwarzane z localStorage (:522), migrateAdvanced przyjmuje 'wolny' (:461). Kreator pokaże „Wolny” — zgodne z wyborem.
3. Zapis i wczytanie: zapis zapisuje pole `wzrostLudnosciPaceV85` (main.ts:42997, save.ts:745-748 zachowuje 'wolny'); wczytanie: main.ts:52857 przez resolvePopulationGrowthPaceFromSave (population-growth-tempo.ts:17-22) zachowuje 'wolny'; stary zapis bez pola → 'normalny' (×1,00), nie 'wolny'.
4. Menu → Nowa gra po wczytaniu: advOpts nie jest resetowany w tej ścieżce (reset tylko w newGameFlow.ts:877, funkcja resetu kreatora); start z params.advanced (main.ts:51064) bierze wartość z kreatora. Nie ma ścieżki przywracającej 'wolny' bez wcześniejszego wyboru.

## Ograniczenia (NIE ZMIERZONO)
- Mnożnik ×0,5 (wartość 'wolny') nie był mierzony na żywo: hak startGame ma na sztywno 'wysoki' (main.ts:35231). Zgodnie z zasadą testowania wlasciciela mierzono przy MAKSIMUM tempa (×1,50). Maksimum trudności uznano za 'trudny' w zasadzie, ale domyślny start haka to 'Normalny'; pomiar z trudnym nie był wykonany (zarzut 1 nie wymagał, ale zapisuję).
- T1 nie ma osobnego rekordu (linia bazowa T2).
- Scenariusze 1–4: tylko kod (pkt 4 powyżej).
- Próba gracza = 1 miasto na ziarno.

## Weryfikacja
- `npm ci --ignore-scripts` w gra/ (OK), vite build poza repo (OK, 19 s), `node tools/ai-economy-measure-run.cjs` seed 4242 i 1337, 30 tur (OK, 94 s i 97 s, bez blokad, counters zerowe).
- `node tools/population-growth-pace-table.cjs` (tabela z jsonl) — zgodna z plikiem 31-tabela-live.md.
- Zero zmian w gra/src i gra/data.

## Pliki w commicie
- dyspozycje/autobot/runs/R-WEB-POPULATION-GROWTH-PACE-PLAYER-VS-AI-VERIFY-Q1/30-obrona-claude.md (ten plik)
- dyspozycje/autobot/runs/R-WEB-POPULATION-GROWTH-PACE-PLAYER-VS-AI-VERIFY-Q1/31-tabela-live.md
- dyspozycje/autobot/runs/R-WEB-POPULATION-GROWTH-PACE-PLAYER-VS-AI-VERIFY-Q1/31-live-seed4242.jsonl
- dyspozycje/autobot/runs/R-WEB-POPULATION-GROWTH-PACE-PLAYER-VS-AI-VERIFY-Q1/31-live-seed1337.jsonl
- gra/tools/population-growth-pace-table.cjs (tylko odczyt)

TESTY: nie uruchamiano testów jednostkowych (zero zmian kodu gry; tylko nowe narzędzie odczytu). Bramka tsc nie była wymagana (gra/src bez zmian).
BLOKADY: pkt 4 (scenariusze 1–4 i mnożnik ×0,5 nie zmierzone na żywo, bo harness ma na sztywno 'wysoki').
RUNDY: 2/5 (obrona r1 → r2 w tej rundzie)
NASTĘPNY KROK: orkiestrator decyduje: (a) zamknąć temat na podstawie tabeli + dowodu z kodu (werdykt B: zgodne z ustawieniem, zależy od localStorage właściciela), albo (b) r3: pomiar przy ×0,5 przez ścieżkę kreatora (ustawienie „Wolny” w UI, nowa gra, 30 tur, dwa ziarna) — wymaga decyzji o ścieżce UI.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: TEMPOOPIS (#333) pozostaje osobnym tematem UI; sam tekst panelu nie wskazuje źródła (ustawienie 'Wolny' vs inne) — to zmiana UI, wymaga decyzji właściciela wg ZASAD ABC, jeśli wpływa na grę (tu: tylko napis).

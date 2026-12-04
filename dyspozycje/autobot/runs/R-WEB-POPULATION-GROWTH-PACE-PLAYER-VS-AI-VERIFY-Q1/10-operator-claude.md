STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-POPULATION-GROWTH-PACE-PLAYER-VS-AI-VERIFY-Q1
GOAL: ustalić, czy mnożnik „Tempo ×0,5” (Wzrost ludności: Wolny) dotyczy gracza i AI, skąd gracz go dostaje i czy AI ma inne asymetrie wzrostu. Runda 1: pomiar, zero zmian w gra/src i gra/data.
BAZA: e3463095e16619133f7e09ba83816f4103404f39 (origin/main, FALA 961).

ZMIANY/COMMIT: tylko ten plik raportu. Zero zmian w gra/src, gra/data, testach, WERSJE.md.

## 1. Wynik pomiaru na żywo

NIE ZMIERZONO. Pomiar w Chromium (harness live, T1/T10/T30, >=3 AI, 2 ziarna) nie został wykonany. Powody: gra/ nie ma node_modules w worktree, a bezpośredni import modułów TS w Node 22 zawodzi na importach bez rozszerzeń (np. `game/economy`). Dlatego poniższe liczby wynikają z odczytu kodu i z wzorów, nie z pomiaru.

## 2. Gdzie żyje mnożnik (łańcuch wywołań, pliki:linie)

- Definicja: `gra/src/game/population-growth-tempo.ts:7-10` — wolny 0,5 / normalny 1,0 / wysoki 1,5. Stosowany przez `applyPopulationGrowthPace` (linie 40-50) do dodatniego przyrostu, po wszystkich innych składnikach.
- Jedna zmienna globalna dla całej partii: `gra/src/main.ts:15058` `gamePopulationGrowthPace`. Nie ma wartości per właściciel.
- Przekazanie do ekonomii miast: `gra/src/main.ts:44452` (`advanceCityEconomy(... gamePopulationGrowthPace ...)`) i `gra/src/main.ts:46107` (`growthPace: gamePopulationGrowthPace`).
- Zastosowanie: `gra/src/game/population-growth-v85.ts:612-613` — pętla po miastach bez warunku na ownerId, więc gracz i AI dostają ten sam mnożnik.
- Panel miasta: `gra/src/ui/cityPanel.ts:1477-1484` czyta `cfg.getWzrostLudnosciPace?.()` (wired w `gra/src/main.ts:10228`) i pokazuje go w `cityPanel.ts:5737` jako „Tempo ×{mnożnik}”. Napis nie mówi, skąd wynika wartość (to jest TEMPOOPIS #333).
- Wartość „×0,5” w panelu znaczy więc wyłącznie, że `gamePopulationGrowthPace === 'wolny'` w chwili pokazania panelu. Dotyczy to każdego miasta, także AI.

## 3. Składniki wzrostu (wzór `computeGrowthPercentV85`, population-growth-v85.ts:322-340)

Suma: racje + maleMiasto + spichlerz + zdrowie + szczescie + cywilizacja + trudnoscGracza + zaopatrzenie. Potem mnożnik tempa (tylko dla dodatniej sumy).

| Składnik | Gracz (isHuman) | AI | Źródło |
|---|---|---|---|
| Tempo (pace) | ×0,5 / ×1,0 / ×1,5 wg wyboru | ta sama wartość | population-growth-tempo.ts:7 |
| Trudność (pp) | normal +1, easy +2, hard 0 | 0 (zawsze) | population-growth-civ-bonuses.json `difficultyBonus`; population-growth-v85.ts:119-124 |
| Bonus cywilizacji (pp, wg epoki 1/2/3) | np. egipt/sumer/chinczycy/harappa +2/+3/+4; grecy/rzymianie/celtowie itd. +1/+2/+3 | takie samo — zależy od civKey, nie od właściciela | population-growth-civ-bonuses.json `civilizations`; population-growth-v85.ts:111-116 |
| Racje, spichlerz, zdrowie, szczęście, zaopatrzenie | te same reguły | te same reguły | computeGrowthPercentV85 |

Próg żywności (`growthFoodThreshold`, turn-economy.ts:1126-1134, `difficulty-cost.ts:107-130`) z asymetrią (gracz x2 / AI x0,5 na hard; legacy-pace 1/2/4) wchodzi tylko do `growthFoodStorageCap` (turn-economy.ts:1138-1151). Nie wchodzi do procentu wzrostu. Czy ma wpływ na tempo wzrostu miasta, nie zmierzono.

Przykład (wyliczony ręcznie ze wzoru, nie zmierzony): ten sam bazowy wynik surowy T przy pace ×0,5 daje T/2 dla gracza i AI; różnica między nimi pochodzi wyłącznie z +1/+2 pp trudności gracza na normal/easy.

## 4. Cztery scenariusze z GOAL (2)

1. Nowa gra z domyślnymi ustawieniami kreatora: `newGameFlow.ts:313` ustawia `wzrostLudnosciPace: 'normalny'` = ×1,00. Kreator pokazuje „Normalny” (`newGameFlow.ts:1944`, getIdx 1). Nie daje ×0,5.
2. Nowa gra po zmianie na „Wolny” i ponownym wejściu do kreatora: wybór „Wolny” (`newGameFlow.ts:1945-1949`, idx 2 → `'wolny'`) jest zapisywany w `advOpts` i w localStorage w kluczu kreatora (`newGameFlow.ts:379`, `base = {...DEFAULT_ADVANCED}` w 400). Przy starcie aplikacji `advOpts` jest odtwarzany z localStorage (`newGameFlow.ts:522`), a `migrateAdvanced` przyjmuje `'wolny'` (`newGameFlow.ts:461-462`). Więc wybór „Wolny” przetrwa do następnych gier i kreator go pokazuje. Przy starcie gry `params.advanced.wzrostLudnosciPace` idzie do `main.ts:51064-51065`.
3. Wczytanie zapisu: zapis zapisuje pole `wzrostLudnosciPaceV85` (`main.ts:42997`, `save.ts:745-748`). Odczyt w `main.ts:52857` przez `resolvePopulationGrowthPaceFromSave` (`population-growth-tempo.ts:17-22`): wartość zachowana, a brak pola daje `'normalny'` (×1,00), nie `'wolny'`. Zapis zrobiony przy „Wolny” wczytuje się jako „Wolny”.
4. Menu → Nowa gra po wczytaniu: `advOpts` nie jest resetowany w tej ścieżce (reset tylko w `newGameFlow.ts:877`, funkcja resetu kreatora). Ścieżka startu z `params.advanced` (main.ts:51064) używa zwykłej wartości z kreatora. Brak ścieżki, która przywraca `'wolny'` bez wcześniejszego wyboru.

Wartości zastępcze (fallback) w kodzie: `'wysoki'` (×1,50) w `main.ts:51064`, `cityPanel.ts:1477`, `turn-economy.ts:2652`, `playerState.ts:152`; `'wysoki'` także w ścieżkach testowych `main.ts:32922`, `35231`, `35431`. `'wolny'` nigdy nie jest wartością zastępczą.

## 5. Odpowiedzi na pytania (A) (B) (C)

(A) Czy AI ma ten sam mnożnik pace co gracz: TAK, zgodnie z opisem kreatora „Dotyczy gracza i AI”. Jedna globalna wartość (main.ts:15058, 44452, 46107; v85:612-613). Wartość jest wspólna dla wszystkich właścicieli. Liczby dla T1/T10/T30 NIE ZMIERZONO.

(B) Czy gracz dostaje ×0,5 bez własnego wyboru: NIE według kodu. ×0,5 pojawia się tylko, gdy `gamePopulationGrowthPace === 'wolny'`, a to wymaga wyboru „Wolny” w kreatorze w tej sesji albo wcześniej zapisanego w localStorage, albo zapisu z polem `wzrostLudnosciPaceV85 = 'wolny'`. Nie znaleziono ścieżki, która ustawia `'wolny'` domyślnie. Stary zapis bez pola daje ×1,00. Nie mam dostępu do localStorage właściciela, więc nie mogę potwierdzić jego stanu. Jeśli wcześniej wybrał „Wolny”, wybór mógł przetrwać do obecnej gry, co wygląda na zgodne z ustawieniem.

Wniosek: zgodne z ustawieniem gry (wybór „Wolny”, zapisany w kreatorze lub w zapisie). Nie ma dowodu na błąd domyślnej wartości, zapisu ani wczytania. Ta ocena jest oparta na kodzie, nie na przebiegu gry.

(C) Asymetrie dające AI przewagę we wzroście: w procencie wzrostu AI nie ma przewagi z trudności (AI dostaje 0 pp, gracz +1/+2 na normal/easy). Bonusy cywilizacji są równe dla każdego właściciela z tym civKey (AI też). Asymetria progu żywności (AI x0,5 na hard) dotyczy tylko magazynu żywności (growthFoodStorageCap), nie procentu wzrostu — wpływ na tempo nie zmierzony. Nic nie zmieniono (zgodnie z GOAL).

## 6. Co zostaje do zrobienia (dla orkiestratora)

- Pomiar live (NIE ZMIERZONO): tabela właściciel × składnik × tura (T1/T10/T30, ≥3 AI, 2 ziarna). Wymaga gra/ z node_modules i harnessu Chromium; pomiar w ?playtest=mapa.
- TEMPOOPIS #333: tekst w panelu miasta powinien wskazywać źródło mnożnika (ustawienie „Wolny” vs. inne). To zmiana UI, wymaga decyzji właściciela wg zasad ABC, jeśli wpływa na grę.
- Jeśli właściciel pamięta, że nie wybierał „Wolny”, trzeba sprawdzić localStorage klucza kreatora w jego przeglądarce (pole `advanced.wzrostLudnosciPace`).

## TESTY
Brak uruchomionych testów (zmiany zero). Odczyt kodu i pliku JSON ze wskazanymi liniami.

BLOKADY: pomiar live nie wykonany (brak node_modules w worktree; brak uruchomionego Chromium w tej rundzie).
RUNDY: 1/5
NASTĘPNY KROK: orkiestrator decyduje, czy r2 ma wykonać pomiar live (wymaga npm ci --ignore-scripts w gra/ poza repo i harnessu), czy zamknąć temat jako odpowiedź na podstawie kodu.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: znaleziony wątek „próg żywności” (difficulty-cost.ts:107-130, turn-economy.ts:1126-1151) ma asymetrię gracz/AI tylko w magazynie żywności. Nie sprawdzano, czy ten magazyn wpływa na wzrost. To osobny temat, jeśli orkiestrator chce to zbadać.

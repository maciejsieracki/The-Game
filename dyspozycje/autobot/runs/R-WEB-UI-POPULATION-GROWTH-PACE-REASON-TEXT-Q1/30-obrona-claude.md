# R-WEB-UI-POPULATION-GROWTH-PACE-REASON-TEXT-Q1 — raport Operatora, obrona (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-UI-POPULATION-GROWTH-PACE-REASON-TEXT-Q1
GOAL: w panelu miasta przy „Tempo ×…” (sekcja WZROST ludności) podpowiedź mówi, skąd bierze się mnożnik: ustawienie gry „Wzrost ludności” (wspólne dla wszystkich cywilizacji), z wartościami Wolny = ×0,5, Normalny = ×1,0, Wysoki = ×1,5.
KANDYDAT r1: 51fc448c561ec7ca035d236e42e5fed35b6dcc8d (baza a806667b23b931eae230a6a28a1aa6697ec0bbe7)
BAZA OBRONY: 51fc448c561ec7ca035d236e42e5fed35b6dcc8d (checkout --detach, potem poprawki w tej rundzie)

## ZMIANY W TEJ RUNDZIE

- gra/src/ui/cityPanel.ts: wiersz „Tempo ×…” wydzielony do eksportowanej funkcji `growthPaceRowHtml(paceMultiplier, paceDelta)` (ten sam markup + atrybut title z `growthPaceReasonTitle`); renderMagazyn woła ją zamiast surowego HTML. Logika wzrostu, wartości, domyślne, kreator, dane: bez zmian.
- gra/tools/city-panel-growth-pace-reason-test.cjs: przepisany. Bundluje PRAWDZIWY cityPanel.ts (esbuild + stuby ikon/HUD z tools/.stubs, wzorzec citypanel-uwagi-hostcard-removed-real-render-test.cjs), renderuje wiersz w Chromium, asercje po DOM. Sprząta swoje pliki generowane (ENTRY, bundle .js/.css).
- Kod testu nie zmienia produkcyjnych eksportów poza growthPaceRowHtml.

## ODPOWIEDŹ NA ZARZUTY EVALUATORA (r1)

1. Zrzut Chromium panelu przy ×0,5 (kryterium 3) — PRZYJMUJĘ, CZĘŚCIOWO WYKONANE.
   - Zrobiono: zrzut wiersza „Tempo ×0,5” po najechaniu myszą: `/home/user/The-Game/.claude/worktrees/shots-pace/tempo-x05-hover.png`; po hoverze odczytany atrybut title (DOM) zawiera „Wzrost ludności: Wolny”.
   - Ograniczenia: (a) natywny dymek title rysuje system, więc nie jest na zrzucie headless — dowodem jest atrybut odczytany z DOM po hoverze; (b) zrzut pokazuje sam wiersz bez arkuszy stylów panelu (style panelu nie są w module cityPanel.ts) — NIE ZMIERZONO: zrzut całego panelu miasta w pełnej grze (harness live).

2. Test nie renderuje prawdziwego markupu — PRZYJMUJĘ, ZROBIONE.
   - Test bundluje prawdziwy cityPanel.ts i renderuje zwrócony HTML wiersza w Chromium; asercje po DOM (`getAttribute('title')`, `textContent`).
   - Dowód mutacji (wynik surowy, po każdej przywrócono kod z kopii):
     - M4a (helper bez atrybutu title): FAIL na asercjach title (odczytane `null`); w logu widoczne 8 pierwszych linii FAIL (wszystkie dotyczą title), końcowego podsumowania nie przechwycono (`head -8`).
     - M4b (w renderMagazyn surowy markup bez title zamiast wywołania helpera): 0 PASS / 2 FAIL (asercje źródłowe).
   - Zastrzeżenie: asercja źródłowa „renderMagazyn woła growthPaceRowHtml(bd.paceMultiplier ?? 1, bd.paceDelta ?? 0)” to jedna linia w kodzie; wykrywa usunięcie wywołania, ale nie cały renderMagazyn. Pełny render renderMagazyn wymagałby fixtur City/CityView — NIE ZMIERZONO.

3. Asercja „podpowiedź zawiera mnożnik ×X” była pusta — PRZYJMUJĘ, ZROBIONE.
   - Nowa asercja: wiodące zdanie podpowiedzi = dokładnie `Tempo wzrostu ludności ×<mnożnik> — ustawienie gry „Wzrost ludności: <nazwa>”`. Trzecia część (tabela Wolny=×0,5 …) jest sprawdzana osobno, nie jako dowód bieżącej wartości.
   - Dowód: M6 (usunięty bieżący mnożnik z wiodącego zdania): 13 PASS / 3 FAIL, FAIL na wszystkich trzech wartościach w asercji wiodącego zdania.

4. Brak przebiegu czerwony→zielony na bazie — PRZYJMUJĘ, ZROBIONE.
   - Nowy test na bazie a806667b2 (cityPanel.ts z bazy, test z tej rundy): `0 PASS / 2 FAIL` — FAIL „źródło: renderMagazyn wstawia wiersz przez growthPaceRowHtml…” oraz FAIL „brak surowego markupu „Tempo ×” w renderMagazyn”. Część DOM na bazie nie może się uruchomić, bo helper nie istnieje — to jest zgodne z tym, że poprawka dodaje helper.
   - Na kandydacie r2: `16 PASS / 0 FAIL`, ALL PASS.

5. Nazwa ustawienia wyprowadzana z mnożnika (nie z klucza) — ODRZUCAM z dowodem.
   - `gra/src/game/population-growth-tempo.ts:8-10`: `wolny: 0.5, normalny: 1.0, wysoki: 1.5` — trzy wartości są różne, więc odwzorowanie mnożnik→nazwa jest jednoznaczne dla obecnej tabeli. Zmiana tabeli wymagałaby zmiany tej funkcji — to jest zaznaczone w komentarzu funkcji. Nie zmieniam kodu.

6. Pozostałe bramki §6 niemierzone — PRZYJMUJĘ CZĘŚCIOWO.
   - Zmiana dotyka: funkcji tekstu podpowiedzi i jednego wiersza w renderMagazyn; brak zmian w logice, wartościach, danych (gra/data), wiki.
   - Uruchomiono po zmianie: tsc `--noEmit` → TSC_EXIT 0; logic-test → `LOGIC OK (213/213)`.
   - NIE ZMIERZONO (nie uruchamiane w tej rundzie): tech-tree, research, unit-replace, combat, unit-power, generator map, mgła, AI budynki i pozostałe bramki §6.

## KOREKTA RAPORTU r1

- Raport r1 pisał, że podpowiedź przy ×1,0 pokazuje „×1,0”. Błąd: `formatLiczbaPl(1.0)` daje „1”, więc wiersz pokazuje „Tempo ×1” (jak przed zmianą), a podpowiedź zaczyna się od „×1”. Zdanie objaśniające nadal pisze „Normalny = ×1,0”. Test i treść poprawione do tego zachowania; formatu liczb wiersza nie zmieniano (poza zakresem).

## TESTY (surowe wyniki w tej rundzie)

- `node tools/city-panel-growth-pace-reason-test.cjs --shots …` (kandydat obrony): `16 PASS / 0 FAIL` / `ALL PASS`, exit 0.
- Ten sam test na bazie a806667b2: `0 PASS / 2 FAIL`, exit 1.
- M4a / M4b / M6: opisane wyżej; kod przywrócony, `cmp` z kopią roboczą zgodny.
- `node node_modules/typescript/bin/tsc --noEmit` (w gra/): exit 0, bez wyjścia.
- `node tools/logic-test.cjs`: `LOGIC OK (213/213)`, exit 0.

## BLOKADY

Brak technicznych. Otwarte: pełny zrzut panelu miasta w grze (kryterium 3 w całości) — wymaga harnessu live z całym arkuszem stylów.

## UWAGI-DLA-ORKIESTRATORA

- Dla gracza wiersz „Tempo ×1” przy Normalnym i podpowiedź „Tempo wzrostu ludności ×1 — …Normalny…” różnią się zapisem (×1 vs ×1,0) — to istniejący format liczb (formatLiczbaPl). Do decyzji, czy ujednolicić; nie zmieniane w tej rundzie.
- Dyspozycja: podpowiedź pojawia się zawsze przy wierszu (nie tylko przy ×0,5), bo napis „Tempo ×…” jest stale widoczny. Zgodne z opisem r1.
- Surowe zrzuty i kopie poza repo: /home/user/The-Game/.claude/worktrees/shots-pace/, /home/user/The-Game/.claude/worktrees/scratch-pace/.

RUNDY: 2/5 (runda obrony po FAIL r1)
NASTĘPNY KROK: Evaluator (SONNET) — weryfikacja poprawek; decyzja o zrzucie całego panelu (kryterium 3) przed FC.
DEPLOY/PUSH: NIE WYKONANO

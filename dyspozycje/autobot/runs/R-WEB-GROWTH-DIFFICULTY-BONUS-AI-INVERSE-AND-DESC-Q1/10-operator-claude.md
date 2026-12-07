STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GROWTH-DIFFICULTY-BONUS-AI-INVERSE-AND-DESC-Q1
GOAL: (1) premia wzrostu ludności AI odwrotna do gracza (AI Łatwy 0 / Normalny +1 / Trudny +2; gracz bez zmian: +2 / +1 / 0); (2) opis premii wzrostu dla gracza i AI w kreatorze na każdym poziomie trudności (ui-params.json + tooltipy newGameFlow.ts); (3) poradnik zaktualizowany tam, gdzie opisuje wzrost zależny od trudności, wikiBundle regenerowany.
BAZA: 748be6143daa46aebc54dad847346b7afefb5fc7 (origin/main), worktree --detach.

ZMIANY-COMMIT:
- gra/data/population-growth-civ-bonuses.json: nowy klucz aiDifficultyBonus {easy 0, normal 1, hard 2}; difficultyRule opisuje obie premie.
- gra/src/game/population-growth-v85.ts: nowa eksportowana populationGrowthDifficultyBonus(isHumanOwner, difficulty, civKey). Człowiek: difficultyBonus; AI z kluczem cywilizacji z tabeli civilizations: aiDifficultyBonus; pozostali (brak civKey, klucz nieznany, city-states neutralne = null): 0. computeGrowthPercentV85 używa nowej funkcji. humanPopulationGrowthDifficultyBonus zostaje bez zmian (human-only).
- gra/data/ui-params.json i gra/src/ui/newGameFlow.ts: opisy trudności dopisują premię wzrostu ludności (gracz / AI) na każdym poziomie. Bez słowa „jednostki”, zachowane „budynki” i „badania” (strażnik difficulty-desc-no-unit-cost-test).
- docs/PORADNIK-GRACZA/14-ai-zagrozenia.md: akapit o wzroście ludności gracza i AI na 3 poziomach; gra/src/data/wikiBundle.json regenerowany przez gra/tools/bundle-wiki-for-game.cjs.
- Testy: nowy gra/tools/growth-difficulty-bonus-ai-inverse-test.cjs (21 asercji, realna funkcja, nie kopia tabeli); dostosowane oczekiwania w gra/tools/civ-matrix-difficulty-test.cjs (AI Hard = AI Easy + 2 zamiast „niezależny od trudności”) i gra/tools/population-growth-v85-bonus-test.cjs (AI listowana na Normalnym = +1; total 22 zamiast 21).
- Commit: tylko allowlista + ten raport. Bez WERSJE.md, bez gra-robocza/, bez rust-port/.

TESTY:
- Czerwony→zielony: nowy test przed zmianą nie ma eksportu populationGrowthDifficultyBonus, więc jest czerwony z konstrukcji. Mutacja: w kopii danych aiDifficultyBonus.easy ustawione na 2 → growth-difficulty-bonus-ai-inverse-test: 4 asercje FAIL; po przywróceniu danych: 21 passed, 0 failed.
- tsc --noEmit: exit 0, bez błędów.
- growth-difficulty-bonus-ai-inverse-test: 21 passed, 0 failed.
- population-growth-v85-bonus-test: 72 pass, 0 fail.
- population-growth-v85-test: 86 passed, 0 failed.
- population-growth-pace-save-migration-test: 10 passed, 0 failed.
- population-growth-tempo-test: ZIELONY.
- population-growth-citystate-neutral-test: exit 0, 0 FAIL.
- difficulty-desc-no-unit-cost-test: 14 ok, 0 FAIL.
- wiki-rules-text-guard-test: 18 fraz PASS, 3 zakazane nieobecne, 0 FAIL.
- logic-test 213/213; tech-tree-test 20/0; research-test ALL GREEN; unit-replace-test 21/21; combat-test: all sanity checks passed.
- civ-matrix-difficulty-test: 6 FAIL, WSZYSTKIE PRZEDISTNIEJĄCE, nie przez tę zmianę. Przyczyna: runPostCentral używa domyślnego tempa 'wysoki' (WZROST_LUDNOSCI_PACE 1.5), a oczekiwania zakładają 1.0 (wartości ×1,5: 17,25 vs 11,5; 15,75 vs 10,5; 14,25 vs 9,5; 18,75 vs 12,5; 15,75 vs 10,5). Ścieżki gracza Normalny/Łatwy/Trudny i AI Łatwy nie zmieniły wartości (AI Łatwy = 0 przed i po). Nie naprawiałem (poza allowlistą testu i nie moje). Do decyzji orkiestratora: osobny temat naprawy oczekiwań testu.
- Pomiar skutku (2 ziarna, 40 tur, AI przy Łatwym/Normalnym/Trudnym): NIE ZMIERZONO. Brak czasu w tej rundzie; sugestia do następnej rundy.
- Maksimum poziomu trudności: testy wartości liczone dla wszystkich trzech poziomów (Łatwy/Normalny/Trudny), bo test jednostkowy jest tani i nie ma innego zakresu.

BLOKADY:
- Brak DODATKU (00-dispatch-DODATEK-claude.md) w gałęzi origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0 ani w głównym checkoutcie. Pracowałem wg 00-dispatch.md (GOAL, ALLOWLISTA, TESTY są w nim). Do wyjaśnienia przez orkiestratora.
- Pytania do właściciela (luki rozstrzygnięte ZAŁOŻENIEM w tej rundzie):
  (a) Państwa-miasta i barbarzyńcy: założenie — AI dostaje odwróconą premię tylko, gdy jej klucz cywilizacji jest na liście civilizations. Barbarzyńcy i nieznane klucze: 0. Miasta-państwa tego samego typu co gracz: neutralne (null), więc 0 (zgodnie z Q52). Miasta-państwa innego typu z kluczem z listy dostają premię AI. Czy to zamierzone?
  (b) Etykieta w panelu miasta „Trudność gracza” (cityPanel.ts ok. l. 5760, 5828) jest teraz też pokazywana dla miast AI z premią AI. Zmiana etykiety NIE wykonana (poza allowlistą); pole breakdown trudnoscGracza zachowane.
- Nie zmieniałem: wiki i poradnik inne miejsca (SPIS-TRESCI, B.3.2) — pozostają zgodne z regułą (wzrost tylko zmienia się mniej).

RUNDY: 1/5
NASTĘPNY KROK: Evaluator (SONNET) — ocena allowlisty, testów i decyzji (a)/(b) w raporcie; po PASS Final Control.
DEPLOY/PUSH: NIE WYKONANO

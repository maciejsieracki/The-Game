# R-WEB-FULL-GAME-SMOKE-60T-MAX — Final Control (runda 3/5)

STATUS: FAIL
DOMAIN: GAME (pomiar; zero zmian gra/src i gra/data)
TEMAT: R-WEB-FULL-GAME-SMOKE-60T-MAX
GOAL: pełne 60-turowe partie na maksymalnych ustawieniach, kandydat vs baza, anomalie z dowodem; zero zmian gra/src.
ZMIANY/COMMIT: kandydat ebffc61b00f729e5cd8116d6b97bf7d0da02986b. `git merge-base --is-ancestor 7d3741240 ebffc61b0` = TAK. `git diff --stat 7d3741240 ebffc61b0` = 1 plik (30-obrona-claude.md, +85). `git diff --stat 7d3741240 ebffc61b0 -- gra` = pusty (gra/src, gra/data, gra/tools nietknięte). Allowlista: zgodna. Ten raport: 50-final-control-claude.md.
TESTY (własne, na ebffc61b0, w gra/, npm ci --ignore-scripts exit 0): tsc --noEmit exit 0 (0 błędów); logic-test 213/213; tech-tree-test 20/0; research-test 33/0; unit-replace-test 21/21; combat-test 6/6. Zielone, ale kod gry jest identyczny z bazą, więc bramki nic nie mówią o temacie (pomiaru nie było). Testów jednostkowych tematu brak (nie wymagane).
BLOKADY: brak pomiaru na maksimach (patrz werdykty).
RUNDY: 3/5 (FC wydaje werdykt na wynik rundy 3; poprzedni FC r1: FAIL)
DEPLOY/PUSH: NIE WYKONANO

## Werdykt per zarzut (bez etykiet ról)

| Nr | Zarzut | Obrona | Werdykt FC |
|---|---|---|---|
| 1 | 0/8 partii na maksimach; kryterium binarne niespełnione | przyjęty, niewykonany | NAPRAW (FAIL). Kryterium binarne dispatchu r2 (8 partii na maksimach, równy mapHash) jawnie niespełnione; obrona to potwierdza. |
| 2 | BLOCK bez próby obejścia (nowy smoke-*.cjs dozwolony) | przyjęty | NAPRAW (FAIL). Allowlista dopuszczała smoke-*.cjs z hakami civTest; w commicie brak pliku. |
| 3 | Brak npm ci i bundli | wykonano (npm ci, vite build obu wersji, JS identyczne) | ODDAL (zamknięty). Zgodne z moim pomiarem: gra/ identyczne, więc równość JS jest oczekiwana; to nie jest pomiar gry. |
| 4 | Tabela ustawień niepełna | tabela z kodu; pula Pracy zlokalizowana (0-50 %, domyślna = maksimum; automat 0-100 %, domyślnie 33 %) | ODDAL w części opisowej (zamknięty). Kolumna "wartość użyta" nadal pusta, gęstość świata i kultura/religia niezweryfikowane w kodzie; ta część wchodzi w NAPRAW razem z 1. |
| 5 | Nie ustalono zdobywcy miasta gracza (ziarno 7 T25, 2026 T32) | NIE USTALONO | NAPRAW (FAIL). Hak tylko do odczytu był w zasięgu; "NIE USTALONO" bez próby. |
| 6 | Ostrzeżenia konsoli NIE ZMIERZONO bez próby | przyjęty | NAPRAW (FAIL). Nowy runner był dozwolony. |
| 7 | Rozbieżność 4242 T56-57 bez analizy | przyjęty; tylko hipoteza z diffu ai.ts | NAPRAW (FAIL). Hipoteza nie jest pomiarem; brak logów T55-57. |
| 8 | Brak partii Q57=C / uzasadnienia liczbowego | przyjęty | NAPRAW (FAIL). Skutek Q57=C w pełnej partii pozostaje niezmierzony. |
| 9 | LASTCITY i DEFEATMAP nieprzeczytane | przeczytane, streszczone | ODDAL (zamknięty). Wniosek obrony trafny: reguła DEFEAT-LAST-CITY (przegrana po utracie ostatniego miasta) kontra partia r1, gdzie gracz z 0 miast gra do T60 = nowa anomalia do zbadania, nie "ten sam znany skutek". |
| 10 | BLOCK nieuzasadniony | przyjęty | NAPRAW (FAIL). Luki miały być rozstrzygnięte założeniem w raporcie, nie BLOCK-iem. |

Werdykt zbiorczy: NAPRAW dla 1, 2, 5, 6, 7, 8, 10; ODDAL dla 3, 9 i 4 (część opisowa). Jakakolwiek NAPRAW = FAIL.

## Ocena merytoryczna

- Zmierzone (r1, dowody w evidence/): 8 partii po 60 tur na konfiguracji "trudny + koszty jednostek wysokie + reszta domyślna", mapHash równy 4/4, 0 NaN/ujemnych zasobów/przerw tur, 0 błędów konsoli, KAND = BAZA na 1337/7/2026, rozbieżność 4242 T56-57. To nie jest pomiar na maksimach (zasada testowania właściciela 2026-11-26) i nie wystarcza do zdjęcia zastrzeżeń.
- NIE ZMIERZONO: maksima ustawień w partiach, Q57=C w pełnej partii, zdobywca miasta gracza, ostrzeżenia konsoli, przyczyna rozbieżności 4242.
- Nowa anomalia: 0 miast gracza i gra trwa do T60 mimo reguły DEFEAT-LAST-CITY. Wymaga zbadania (BŁĄD-GRY albo ARTEFAKT-HARNESSU), zanim pomiar r1 posłuży jako dowód "brak błędów". Wyniku nie wolno nazywać "brak błędów" (zakaz z dodatku do dispatchu).

## UWAGI-DLA-ORKIESTRATORA

1. FALA 959 jest już wdrożona na ROBOCZĄ (b719a211d); ten FAIL dotyczy kompletności pomiaru po fakcie i nie blokuje wdrożenia, ale pomiar po fakcie pozostaje niedomknięty.
2. Zalecenie: runda 4 (HAIKU, ten sam ID) z jednym zadaniem: nowy gra/tools/smoke-*.cjs ustawiający maksima przez haki civTest (budynki x4, ruch świata długi, barbarzyńcy trudny, udział lądu max, gęstość "Dużo", kultura/religia trudny, automat 100 %) + log zdarzeń przejęcia miasta + zbieranie console warning; 8 partii. Alternatywa: zamknąć temat z wynikiem "zarzuty kodowe przyjęte, pomiar NIE ZMIERZONO", a anomalię 0-miast-do-T60 i rozbieżność 4242 wydzielić do osobnych tematów (decyzja orkiestratora; to nie pytanie o grę do właściciela).
3. Komentarz newGameFlow.ts:270 o wzroście ludności niezgodny z kodem (wolny x0,5 / normalny x1 / wysoki x1,5): kandydat na mały temat dokumentacyjny.
4. Sprzątam tylko własne pliki (node_modules w worktree, /tmp/fc-*.log); /tmp/claude-r2 obrony nie jest mój.

NASTĘPNY KROK: runda 4 Operatora (HAIKU) wg UWAGI 2 albo decyzja orkiestratora o zamknięciu.
DEPLOY/PUSH: NIE WYKONANO

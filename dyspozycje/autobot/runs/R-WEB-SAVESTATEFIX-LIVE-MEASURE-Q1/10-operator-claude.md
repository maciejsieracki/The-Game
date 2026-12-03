# R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1 — raport Operatora (runda 2/5)

STATUS: PASS-WITH-NOTES (część A zmierzona; część B NIE_ZMIERZONO — patrz BLOKADY)
DOMAIN: GAME (pomiar, bez zmian gra/src i gra/data)
TEMAT: R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1
GOAL: Na żywo sprawdzić, czy wznowienie tury AI po wczytaniu zachowuje przebieg: (A) zapis z aktywnym licznikiem cudu AI i 6 tur po wczytaniu względem przebiegu bez zapisu; (B) zapis w oknie przedbitewnym w trakcie tury AI i wczytanie.

## Baza i środowisko
- Baza: origin/main 554a62e45d8f2d41fdd8ac4fc901e5391205a88b (FALA 951). Worktree wf_43305f18-7ac-1, detached HEAD od tej bazy.
- Bundle: `node ./node_modules/vite/bin/vite.js build --outDir /tmp/savestate-live-q1/dist --emptyOutDir` (13,4 s, index.html 15 061 813 B). `node_modules` dowiązane symbolicznie z worktree wf_4cde43bf-f46-3 (katalog ignorowany przez git, usunięty po pomiarze).
- Serwowanie: `page.route('http://measure.local/**')` z plików dystrybucji (lokalny HTTP bez procesu serwera, nie file://).
- Przeglądarka: headless Chromium (Playwright, `/usr/bin/google-chrome` przez `_chrome-path.cjs`), profil jednorazowy (kontekst Playwright), wszystkie procesy Chromium z tego przebiegu zamknięte. Pozostałe procesy `chrome` na maszynie należą do innego runnera (`diplomacy-harder-measure-run.cjs`, PID 2257) — nie ruszane.
- Ustawienia MAKSYMALNE, potwierdzone odczytem `__settingsLive.getSettings()` po starcie: difficulty = `hard` (Trudny), kosztJednostekPace = `wysoki` (x4), kulturaReligiaLevel = `trudny`, kulturaReligiaLevelAI = `trudny`, diplomacyWarLevel = `trudna`. Ustawione też: barbariansLevel `trudny`, worldDensity rivers = `Dużo` (najwyższy poziom dostępny w UI, tier `high`), civTypesCount = 14, cityStatesCount = 2, mapSize Standardowy.
- Uwaga o „rivers=9”: w tym kodzie gęstość rzek jest poziomem nazwanym (`high`/`medium`/`low`), nie liczbą; wartości numerycznej 9 nie ma w API ustawień. Zmierzono poziom najwyższy (`Dużo`). NIE_ZMIERZONO: wartość liczbowa 9.
- Ziarno: `?civTest=1` + `startNewGame` z seed 4242; `Math.random` seedowany przez addInitScript (ta sama procedura co ai-army-live-measure.cjs).

## Materiały Codexa
- Przeczytane: dispatch R-WEB-SAVESTATEFIX-AI-RESUME-RECOVERY-Q1 (origin/codex/auto-infra-roads-frontier-intake) oraz wpisy SAVESTATEFIX w KOLEJKA-PRZEJECIA-20261130.md (3e99b98c: starszy pomiar 6/6; brak odzyskanego nowszego commita wznowienia; brak naturalnego dowodu niepustego aiCmdResume).
- NIE przeczytane szczegółowo (poza zakresem tej rundy/czasu): runner pary i adapter HTTP z runów Codexa. Harness zbudowano na wzorach z gra/tools (ai-plus10-live-roundtrip-test.cjs, saveload-praca-pool-live-test.cjs, ai-army-live-measure.cjs). Brak wpływu na wynik, ale to odstępstwo od planu DODATKU.
- Kod: `aiCmdResume` jest w src/main.ts (deklaracja ~14973, konsumpcja i czyszczenie ~10548, ~39481, ~43645–43707); nie jest wystawiony w żadnym haku. Zgodnie z DODATKIEM oceniany jest wyłącznie efekt behawioralny.

## Plik harnessu
- gra/tools/savestate-live-measure.cjs (nowy, w allowliście `gra/tools/savestate-live-*.cjs`). Tryby: `smoke`, `ab`, `battle-control`, `battle-save`.
- Surowe dane: dyspozycje/autobot/runs/R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1/evidence/.

## Część A — wczytanie zapisu, 6 tur po wczytaniu (seed 4242, zapis w turze T=5)
Procedura: przebieg kontrolny bez zapisu i przebieg z `__settingsLive.saveRoundTrip()` (realne persistSaveToSlot + loadGameFromSlot) w tym samym punkcie (koniec tury 5). W obu przebiegach ten sam reseed `Math.random` po punkcie T (kontrola nie zapisuje, lecz też reseeduje), zatem różnica pochodzi wyłącznie z zapisu/wczytania.

| Tura | Miasta (kontrola / zapis) | Jednostki (kontrola / zapis) | Zgodność stanu (miasta+jednostki) |
|---|---|---|---|
| 5 (po wczytaniu) | 43 / 43 | 58 / 58 | ZGODNE |
| 6 | 43 / 43 | 63 / 63 | ZGODNE |
| 7 | 43 / 43 | 72 / 72 | ZGODNE |
| 8 | 43 / 43 | 73 / 73 | ZGODNE |
| 9 | 44 / 44 | 87 / 87 | ZGODNE |
| 10 | 49 / 49 | 90 / 90 | ZGODNE |
| 11 | 59 / 59 | 95 / 95 | ZGODNE |

- Wynik porównania: 7 / 7 tur zgodnych (pełne JSON-y cities+units). Zapis: `saved: true`, tura po wczytaniu 5. Brak pageerror w obu przebiegach.
- Co NIE jest objęte porównaniem (brak haka odczytu, NIE_ZMIERZONO): skarb AI, licznik cudu AI z meta zapisu, aiCmdResume, aiTurnAwaitingBattle w tej części (flaga była stale false, patrz B).
- Próba była kwalifikowana (wzrost AI widoczny: miasta AI 43→59, jednostki 58→95), ale jedna para seedów i jedna tura zapisu.

## Część B — zapis w oknie przedbitewnym tury AI — NIE_ZMIERZONO
- Próba: seed 4242, przebieg kontrolny (bez zapisu) z szukaniem okna przez `__truceTestDebug.wearDiagForTest(0,1).awaiting` w każdym `endTurn`.
- Wynik: flaga `awaiting` nigdy nie była true w turach 1–19 (wszystkie wywołania `seenAwait:false`). Okno przedbitewne nie wystąpiło, więc nie było czego zapisać.
- Blokada: przy próbie zakończenia tury 19 gra utknęła w tej samej turze (tura 19 → 19, 41 kolejnych prób bez postępu). Widoczny panel „Ważne 1” z przyciskami „Zwiększ podatek do 50%” i „Zmienię sam”, a także „WYKONAJ 1” i „ZAKOŃCZ TURĘ”. Kliknięcie „Zwiększ podatek do 50%” zakończyło panel, ale kolejne „Zmienię sam”/„WYKONAJ”/„OTWÓRZ” nie zwolniły końca tury. Próba przerwana po 41 nieudanych zakończeniach. Dowód: evidence/battle-kontrola-seed4242-log.txt i evidence/battle-kontrola-seed4242-stall-T19.json.
- Nie próbowano seedów 2 i 3 (dispatch wymaga min. 3). Próby: 1 seed (4242), 22 tury zamierzone, 19 tur faktycznie przeszło.
- Nie jest to wynik o grze: to ślad automatyzacji, który nie przeszedł decyzji ekonomicznej na poziomie maksymalnym. Czy ten panel jest celowym blokerem tury, czy błędem UI — NIE_ZMIERZONO.

## Interpretacja (nie wniosek o błędzie gry)
- Brak różnicy w części A w 7 turach i 1 seedzie nie dowodzi braku błędu: nie mierzono aiCmdResume, skarbu ani licznika cudu, a okno (B), które Codex wskazał jako ryzykowne, nie zostało osiągnięte.
- Nie stwierdzono BŁĘDU GRY (brak różnicy w porównaniu A). Brak kandydata poprawki gry.

## TESTY / BRAMKI
- Bramki gra/: NIE_ZMIERZONO (runda pomiarowa, bez zmian produktu; tsc/vite build nie były wymagane przez DODATEK).
- Pomiary: smoke 3 tury OK (13,2 s, 0 pageerror); A: 7/7 zgodne; B: NIE_ZMIERZONO (1 seed, 19 tur, blokada na turze 19).
- Build do /tmp: PASS (vite, 13,4 s).

## BLOKADY
1. Część B: blokada automatyzacji przy zakończeniu tury 19 (panel decyzji ekonomicznej „Ważne 1”), nie przeszła ręcznym sekwencjami przycisków; brak okna przedbitewnego.
2. Brak haka odczytu aiCmdResume i skarbu AI; licznik cudu nie w dumpState.
3. Poziom „rzeki = 9” nie istnieje jako liczba; zmierzono poziom `Dużo`.
4. Nie przeczytano runnera pary Codexa (odstępstwo od DODATKU).

## RUNDY
2/5 (runda 1 bez pomiaru — wg sprawdzenia Evaluatora). Ta runda: pomiar A wykonany, B zablokowane.

## UWAGI-DLA-ORKIESTRATORA
- Kandydat do osobnego tematu (NIE integrować w tej rundzie): „zakończenie tury blokowane panelem ‚Ważne’ z decyzją ekonomiczną (Zwiększ podatek do 50% / Zmienię sam)”, przy ustawieniach maksymalnych (seed 4242, tura 19). Trzeba ustalić, czy to zamierzona bramka (wtedy harness musi ją obsłużyć właściwym przyciskiem) czy błąd UI.
- Do zrobienia przed uznaniem SAVESTATEFIX za zamknięty: pomiar B na co najmniej 3 seedach z zapisem w oknie przedbitewnym; odczyt skarbu AI i licznika cudu (wymaga haka odczytu, nie zmiany gra/src w tej rundzie).
- Zasoby: /tmp/savestate-live-q1 (dist ~100 MB) do usunięcia po zapisie raportu; dowiązanie gra/node_modules do usunięcia.

NASTĘPNY KROK: orkiestrator decyduje o rundzie 3 (B na 3 seedach po rozstrzygnięciu panelu ekonomicznego albo ustaleniu, że to bramka).
DEPLOY/PUSH: NIE WYKONANO

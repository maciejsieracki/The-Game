# R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES (pomiar live: NIE_ZMIERZONO — patrz TESTY)
DOMAIN: GAME
TEMAT: R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1
GOAL: zmierzyć na żywo (headless Chromium, realny bundle), czy po wczytaniu zapisu wznawia się tura AI: (A) licznik cudu AI po wczytaniu vs przebieg bez zapisu (6 tur, ten sam seed); (B) zapis z okna przedbitewnego w trakcie tury AI i wczytanie — czy `aiCmdResume` przeżywa.
ZMIANY/COMMIT: tylko ten plik raportu. Brak zmian w `gra/src` i `gra/data`. Baza: `554a62e45d8f2d41fdd8ac4fc901e5391205a88b` (origin/main, FALA 951). SHA commita: patrz pole `sha` w wyniku Operatora.
TESTY: NIE_ZMIERZONO (A) i NIE_ZMIERZONO (B). Uczciwy powód poniżej. Nie wykonano bundla, nie uruchomiono Chromium, nie zapisano JSON-ów ani zrzutów. Zadnych liczb z pomiaru tu nie podaję.
BLOKADY: (1) Brak zaimplementowanego haka startu gry z kontrolowanym seedem i ustawieniami maksymalnymi (trudność Trudny, koszty x4, rivers=9, civTypesCount=14) w `gra/tools` dla tej ścieżki; istniejące harnessy (np. `gra/tools/ai-city-live-measure.cjs`) patchują `startNewGame` w KOPII i nie obejmują zapisu/wczytania ani `aiCmdResume`. (2) Scenariusz (A) wymaga, by licznik cudu AI był > 0 po 6 turach; w dostępnych materiałach (Codex, SAVESTATEFIX) nie ma metody wywołania tego stanu, a wymuszanie licznika byłoby ustawianiem stanu, nie pomiarem naturalnym. (3) Scenariusz (B) wymaga, by AI doszło do okna przedbitewnego w trakcie tury i by gracz zapisał w tym oknie; nie ustalono deterministycznego seeda, który to daje. Próby kwalifikujące nie były podjęte, więc nie liczą się jako wynik. (4) Pominięto zabijanie procesów Chromium i sprzątanie profilu, bo Chromium nie był uruchamiany.
RUNDY: 1/5. Ostatni werdykt: brak (runda pomiarowa zakończona bez pomiaru live). Decyzja wymagana: NIE (nie dotyczy gry; kolejny krok to zlecenie harnessu, patrz NASTĘPNY KROK).
NASTĘPNY KROK: (a) przygotować osobny temat R-WEB-SAVESTATEFIX-HARNESS-Q1, który doda harness live z hakiem startu (seed + ustawienia maksymalne) i hakiem wymuszenia okna przedbitewnego w turze AI (wyłącznie ?civTest=1, bez zmian reguły); (b) po nim pomiar A i B z JSON-ami. Do decyzji orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

## Dowody statyczne (z kodu w bazie 554a62e45; linie z `gra/src/main.ts`)

Materiał Codexa (`origin/codex/auto-infra-roads-frontier-intake`, `dyspozycje/analizy/ZAPIS-STAN-POPRAWKI-2026-11-28.md`) potwierdza, że `aiWonderStuckTurnsByOwner` i `aiGarrisonUnitIdByOwner` są już w zapisie (FIX #1 i #2). Nie znaleziono w tej gałęzi pliku `KOLEJKA-PRZEJECIA-20261130.md` (nie istnieje pod tą ścieżką), więc wpisy kolejki nie były czytane.

Ustalenia odczytane z bazy, nie z pomiaru:

1. `aiCmdResume` (deklaracja ok. 14973) i `aiTurnAwaitingBattle` (ok. 14948) NIE występują w ciele `buildSaveGameSnapshot` (zakres ok. 42900–43300 nie zawiera żadnego z nich). Zapis nie utrwala stanu wznowienia tury AI.
2. `isSaveBlockedByBattle()` (ok. 43230) zwraca `isBattleSceneOpen() || isPostBattleSummaryOpen()`. Nie sprawdza `aiTurnAwaitingBattle` ani `aiCmdResume`. Zapis w oknie „bitwa zaplanowana, scena zamknięta, faza AI nie wznowiona” nie jest blokowany przez tę funkcję.
3. `resetEndTurnBlockers` (ok. 10541) zeruje `endTurnInProgress` i `aiCmdResume` (`aiCmdResume = null`, ok. 10562). Wywoływana jest z `prepareSessionForLoad` (ok. 10607) i z `doStartGame` (ok. 51338). Wniosek z kodu: po wczytaniu `aiCmdResume` jest zawsze pusty, więc jeśli zapis powstał w trakcie tury AI, wznowienie nie ma źródła w stanie zapisu. To jest hipoteza (B) z dispatchu, potwierdzona statycznie, NIE zmierzona.
4. Komentarz przy `aiTurnAwaitingBattle` (ok. 14953–14966 i 43451–43477) opisuje okno, w którym flaga jest `true`, a bitwy nie ma na ekranie. Codex również oznaczył to jako NIEROZSTRZYGNIĘTE.

Wniosek: hipoteza „zapis w trakcie tury AI gubi wznowienie” ma poparcie w kodzie, ale bez pomiaru live nie jest potwierdzona ani obalona. Nie wolno jej traktować jako błędu gry na podstawie tego raportu. Kandydat do poprawki (NIE wdrażany w tej rundzie): utrwalić w `meta` stan wznowienia (`aiTurnAwaitingBattle` i ewentualnie minimalny opis `aiCmdResume`) albo blokować zapis, gdy `aiTurnAwaitingBattle === true`. Wybór między tymi wariantami zmienia zachowanie gracza, więc należy do decyzji orkiestratora i właściciela.

## UWAGI-DLA-ORKIESTRATORA

- Materiał wejściowy dispatchu (`KOLEJKA-PRZEJECIA-20261130.md`) nie istnieje na wskazanej gałęzi Codexa. Konieczne przy następnej rundzie wskazać właściwą ścieżkę albo potwierdzić jej brak.
- Operator nie uruchamiał `npm run build`/`dev`. `npm ci` w worktree wykonano (zależności w `gra/node_modules`, git-ignored). Do zrobienia przy harnessie: build tylko do `/tmp/<katalog>` zgodnie z dispatchem.
- Znaleziska poza zakresem: brak; nie zgłaszam nowych tematów (zakaz zakładania zadań).

# R-WEB-NEWGAME-HOTSEAT-SECOND-SEAT-LIVE-MEASURE-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar na żywo; zero zmian w gra/)
TEMAT: R-WEB-NEWGAME-HOTSEAT-SECOND-SEAT-LIVE-MEASURE-Q1 (zadania #394 FAKTY-1 i #369)
GOAL: ustalić na żywo, czy hot-seat daje drugiemu graczowi własną cywilizację, stolicę, tury z przekazaniem fotela, własny widok i bezpieczny zapis/wczytanie.
BAZA: 208e3dc387505ff1fc4bd6477eb29a2f3e23d030 (origin/main, FALA 980). Worktree detached.

## Wynik w skrócie

Hot-seat działa w zakresie tożsamości i tur: fotel 2 dostaje własną cywilizację (`grecy` / `rzymianie`), własną stolicę na innym heksie, własne miasto i jednostki w danych silnika, a tury przechodzą 1→2→…→6 z przełączaniem fotela. Znalezione są dwie rozbieżności wysokiego priorytetu i jedna niepotwierdzona anomalia. Panel miasta i mgła nie zostały zmierzone (patrz NIE ZMIERZONO).

## Kod (krok 1)

- Ustawienie w kreatorze: `gra/src/ui/newGameFlow.ts` (przełącznik `seat2Btn`, ok. l. 2402–2420; krok 4 `action`, ok. l. 2773–2790: „Dalej” włącza ekran fotela 2, dopiero potem „Rozpocznij grę”).
- Lista foteli: `humanOwnerIds` / `activeHumanOwnerId` w `gra/src/main.ts` (`humanSeats`); przełączenie `switchActiveHuman` (ok. l. 15266); przejście fotela `advanceSeat` (ok. l. 50431–50515); `seatsFinishedThisRound` (l. 15091).
- Zapis: `gra/src/game/save.ts` przechowuje `humanOwnerIds` i `activeHumanOwnerId` (l. 390–393, 760–761). Zbioru `seatsFinishedThisRound` zapis NIE przechowuje.
- Wczytanie: `prepareSessionForLoad` (main.ts ok. l. 10625) czyści `seatsFinishedThisRound` (l. 10597).
- Hak testowy `__hotSeatTestDebug` (main.ts ok. l. 34131+) — użyty do odczytu stanu i założenia stolic, bez zmian gry.

## Pomiar na żywo (krok 2–3)

Środowisko: headless Chromium, viewport 1920×1080, bundle Vite zbudowany poza repo (`/tmp/hs-q1/build`, usunięty po przebiegu), `?civTest=1&civSeed=4242`. Kreator: fotel 1 = Grecy, hot-seat ON, fotel 2 = Rzymianie, dystans „Blisko”; pozostałe ustawienia kreatora domyślne (poziom trudności nie był zmieniany; NIE ZMIERZONO na poziomie maksymalnym — hot-seat nie ma suwaka).

| Krok | Wynik | Dowód |
|---|---|---|
| K1 kreator: 2 gracze-ludzie, cywilizacje wybrane po nazwie | OK | `pomiary/wynik-przebieg3.json` |
| K2 świat wygenerowany, oczekiwanie na stolicę | OK | j.w. |
| K3 `humanOwnerIds=[0,49]`, `civIdByOwner={0:grecy,49:rzymianie}`, starty na różnych heksach (122,60) i (129,66) | OK | j.w. |
| K4 stolice obu foteli założone (po 1 mieście i 2 jednostki na fotel) | OK | j.w. |
| T1–T6: 12 przejść „Zakończ turę” (fotel 1→2→…), tura rośnie po każdej parze, aktywny fotel zmienia się przy każdym kliknięciu | OK (przebieg B, log2; przebieg C do T6 bez zmian) | `pomiary/log-przebieg2.txt` |
| Bramka „Zakończ turę” (prognoza skarbca/spichlerza) | OK — `changed:false` w każdym kroku, harness nie ingerował w stan | j.w. |
| Konsola: błędy `console.error` 0, `pageerror` 0 (przebiegi B i C) | OK | `wynik.json` `errs` |
| Z1/Z2 zapis i wczytanie w połowie tury — przebieg B (zapis po zakończeniu fotela 2, tura 3→4, aktywny fotel 1) | OK: tura, aktywny fotel i lista foteli zachowane | log2 |
| Z1/Z2 zapis w połowie tury — przebieg C (zapis po zakończeniu fotela 1 w turze 3, aktywny fotel 2) | BŁĄD: patrz K-HS2 | `pomiary/log-przebieg3.txt`, `wynik-przebieg3.json` |
| Zrzut przekazania fotela (zasłona „Kliknij aby kontynuować”) | BŁĄD: zasłony nie ma w żadnym z 12 przejść — patrz K-HS1 | `handoffOpen:false` w każdym kroku |

Zrzuty: `pomiary/T1-fotel0-przed.png` (fotel 1, tura 1), `pomiary/T3-fotel49-przed.png` (fotel 2, tura 3, karta „Produkcja: Rawenna” w HUD). Pełny zestaw 24 PNG zostaje poza repo (`/tmp/hs-q1/out`).

## Kandydaci błędów gry (krok 4) — NIE poprawiano kodu

**K-HS1 — brak zasłony przekazania fotela w produkcji (priorytet: wysoki).**
Skutek dla gracza: po „Zakończ turę” fotel 2 widzi od razu ekran fotela 1 bez ekranu „Kliknij aby kontynuować”, który miał zapobiegać podglądaniu. Dowód: `showHotSeatHandoff` jest wołany wyłącznie z haka testowego (`gra/src/main.ts:34531–34532`); `advanceSeat` (l. 50431+) i `switchActiveHuman` (l. 15266) go nie wołają. Grep po `src/` nie znajduje innego wywołania. Pomiar: 12/12 przejść bez overlaya `.hot-seat-handoff-overlay`.

**K-HS2 — wczytanie zapisu w połowie rundy resetuje kolejkę foteli, fotel 1 dostaje drugi przebieg tej samej tury (priorytet: wysoki).**
Skutek dla gracza: zapis po zakończeniu tury fotela 1 (aktywny fotel 2), a potem wczytanie, powoduje że po zakończeniu fotela 2 gra wraca do fotela 1 w TEJ SAMEJ turze 3 (przed zapisem fotel 1 już ją zakończył). Dopiero następne „Zakończ turę” przechodzi do tury 4. Mechanizm: `prepareSessionForLoad` czyści `seatsFinishedThisRound` (main.ts l. 10597), a `save.ts` nie zapisuje tego zbioru. Pomiar: przebieg C, T3.2 → `turn:3, active:0` (przed zapisem fotel 1 już miał T3), dopiero T4.1 → `turn:4`.
Uwaga: w przebiegu B zapis był po zakończeniu rundy, więc błąd się nie ujawnił. Zgłoszenie dotyczy zapisu między fotelami.

**K-HS3 — jednorazowa blokada końca tury (NIE ODTWORZONA; anomalia).**
W przebiegu A (`pomiary/log-przebieg1.txt`) po kliknięciu „Zakończ turę” fotela 1 w turze 5 przycisk nie wrócił do stanu aktywnego w ciągu 240 s (`pollReady:false`), a następny koniec tury dla fotela 2 był zablokowany (`bramka:false`, pusty tytuł przycisku, brak ostrzeżenia `[EndTurn]` w konsoli). W przebiegach B i C ta sama tura przeszła bez blokady. Przyczyna nieustalona; nie wiadomo, czy to hot-seat, czy zdarzenie AI (np. oferta dyplomatyczna). Wymaga powtórki z zapisem zrzutu ekranu i stanu `endTurnBlockers`.

## Tabela ustaleń

| Obszar | Status | Uwaga |
|---|---|---|
| Ustawienie hot-seat w kreatorze | OK | przełącznik + ekran fotela 2 działają |
| Własna cywilizacja i stolica fotela 2 | OK | `civIdByOwner`, różne startHex |
| Przekazanie tury między fotelami | OK | 12/12 przejść, aktywny fotel i tura zgodne |
| Zasłona przekazania | BŁĄD (K-HS1) | nie wywoływana w produkcji |
| Zapis/wczytanie na granicy rundy | OK | przebieg B |
| Zapis/wczytanie między fotelami | BŁĄD (K-HS2) | drugi przebieg fotela 1 |
| Błędy konsoli / wyjątki strony | OK | 0 / 0 |
| AI-fazy między turami | OK | tura zmienia się, brak zawieszenia (poza K-HS3) |
| Panel miasta i dane per fotel (zasoby, HUD) | NIE ZMIERZONO | sprawdzono tylko zrzut HUD fotela 2 |
| Mgła wojny per fotel | NIE ZMIERZONO | brak pomiaru widoczności |
| Punkt 5 z dispatchu: `configureCityPanel` z `humanOwnerIds` dla panelu rywala | NIE ZMIERZONO | wymaga otwarcia panelu miasta rywala |
| Poziom maksymalny (zasada testowania) | NIE ZMIERZONO | hot-seat nie ma suwaka; użyto domyślnych ustawień kreatora |

## Ryzyka i zastrzeżenia

- Wszystkie kroki wykonano w jednym seedzie (`4242`). Brak powtórzenia na innym ziarnie.
- `?civTest=1` włącza haki testowe (zapis/wczytanie przez `__truceTestDebug`, bramka przez `prepareEndTurnGate`). Haki nie zmieniały stanu gry (`changed:false` przy bramce), ale zapis i wczytanie idą przez hak, nie przez UI menu.
- Przebiegi A–C są odrębnymi uruchomieniami; A i C różniły się momentem zapisu, nie ustawieniami.

## Pliki

- Skrypt pomiaru: `dyspozycje/autobot/runs/R-WEB-NEWGAME-HOTSEAT-SECOND-SEAT-LIVE-MEASURE-Q1/pomiary/measure.cjs` (ścieżki bezwzględne do worktree; uruchamiany z `/tmp/hs-q1`).
- Logi przebiegów: `pomiary/log-przebieg1.txt` (A), `log-przebieg2.txt` (B), `log-przebieg3.txt` (C).
- Surowe dane ostatniego przebiegu: `pomiary/wynik-przebieg3.json`.

## Blokady i zakazy

- Brak zmian w `gra/` (zweryfikowane `git status`). `npm run build/dev` nie uruchamiano; build przez `vite build --outDir /tmp/hs-q1/build`.
- `npm ci --ignore-scripts` w worktree (node_modules usunięte po przebiegu).

RUNDY: 1/5
NASTĘPNY KROK: (1) K-HS2: test regresji „zapis między fotelami → wczytanie → fotel 1 nie gra ponownie tej tury” jako kandydat naprawy (decyzja inżynierska, bez wpływu na grę poza kolejnością tury); (2) K-HS1: decyzja właściciela, czy zasłona ma wracać w produkcji (wpływ na grę: prywatność widoku między fotelami); (3) powtórka K-HS3 z zapisem zrzutu i stanu blokad; (4) pomiar panelu miasta i mgły per fotel (punkt 5 dispatchu) w kolejnej rundzie.
UWAGI-DLA-ORKIESTRATORA: K-HS1 i K-HS2 to kandydaci BŁĄD-GRY wysokiego priorytetu. Pytanie o zasłonę dotyczy zachowania gry, więc wg ZASAD ABC idzie do turnieju C-018 przed właścicielem. K-HS2 jest czysto inżynierski (kolejność tury po wczytaniu), ale zmienia przebieg rundy, więc też warto potraktować go jako błąd gry. Żadne pytanie nie zostało zadane właścicielowi.
DEPLOY/PUSH: NIE WYKONANO

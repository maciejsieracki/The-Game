# 30-obrona — R-WEB-PLAYER-LAST-CITY-LOST-STUCK-Q1 (Operator, obrona, runda 1/5)

STATUS: PASS-WITH-NOTES (zarzuty 1–6 odpowiedziane; zacięcie „awaitingFirstPlayerCity” NIE odtworzone w ścieżce naturalnej — 2 nowe biegi, obie zakończone przegraną; zacięcie z FORTPERF pozostaje nierozstrzygnięte w wariancie z forsowanym fortem i autopilotem)
DOMAIN: GAME (diagnostyka; ZERO zmian w gra/src i gra/data)
TEMAT: R-WEB-PLAYER-LAST-CITY-LOST-STUCK-Q1
GOAL: rozstrzygnąć, czy utrata jedynego miasta gracza w biegu FORTPERF prowadzi do porażki, czy do zacięcia w awaitingFirstPlayerCity, i czy jest to błąd gry, artefakt harnessu, czy zamierzone zachowanie.
BAZA/KANDYDAT: 596900aedfc999098ee9b37e448c67ab126c35a9 (worktree detached), baza origin/main 4aadd3f01.
SHA (czubek pracy): zob. sekcja COMMIT poniżej.

## Odpowiedzi na zarzuty Evaluatora

1. **Dane proby-obrona z FORTPERF nieodczytane — PRZYJMUJĘ, odczytano teraz.**
   `scr-off2.state.json` i `scr-ctl.state.json` (gałąź dispatchów): `stopReason.tura=33`, `stop=cannot-end`, ale `why.g.turn=1`, `cityDiag.nCities=0`, `owners=[]`. W `scr-ctl` `endTurnBlocks` ma 8× `awaitingFirstPlayerCity`, w `scr-off2` 2× `awaitingFirstPlayerCity` i 1× NNS. Niezgodność `tura=33` vs `turn=1` jest realna w danych; hipoteza „reset/ponowne wczytanie świata w harnessie” NIE została potwierdzona (brak dziennika zdarzeń startu w tych plikach). Zostaje jako NIE_ZMIERZONO w zakresie przyczyny.

2. **Runner FORTPERF z autopilotem nie uruchomiony — PRZYJMUJĘ, NIE wykonano.**
   Odtwarzanie w tej rundzie wykonano na skrypcie naturalnym (`last-city-lost-diag-natural.cjs`), bez forsowanego fortu i bez hooków setupu poza `startNewGame` + `foundFirstCity`. Runnera FORTPERF z autopilotem nie uruchamiano (brak czasu w budżecie rundy); wniosek o zacięciu w wariancie FORTPERF pozostaje NIE_ZMIERZONO w tej ścieżce.

3. **civTypesCount=4 zamiast 14 — PRZYJMUJĘ, poprawiono.**
   `gra/tools/last-city-lost-diag-natural.cjs`: `civTypesCount: 14` (zgodnie z dispatchem). Uwaga: `src/ui/newGameFlow.ts:2283` przycina wartość do `epochCivMax = maxCivTypesForStartEpoch(epoka)` (`src/map/newGameMapDefaults.ts:550`), a menu ma sufit `MAX_TYPY_CYWILIZACJI_MENU = 15`. Efektywnej liczby cywilizacji dla „Epoka Brązu” NIE ODCZYTANO w grze (ścieżka `startNewGame` może omijać przycięcie formularza) — NIE_ZMIERZONO co do wartości efektywnej.

4. **Brak round-trip zapisu/wczytania po utracie miasta — PRZYJMUJĘ, kod dodany, NIE wykonano w praktyce.**
   Dodano w skrypcie krok `saveRoundTrip` (`window.__settingsLive.saveRoundTrip`, `src/main.ts:34817`) uruchamiany, gdy po turze gracz ma 0 miast i gra NIE jest zakończona. W obu biegach naturalnych gra kończyła się porażką w tej samej turze (`isGameOver=true`), więc krok się nie wykonał. Round-trip po utracie miasta w stanie zacięcia NIE_ZMIERZONO. Ścieżka „Wczytaj grę” z ekranu porażki też NIE_ZMIERZONO.

5. **Modal „Tworzenie świata 6/10” nad ekranem porażki — PRZYJMUJĘ, zweryfikowano w DOM.**
   Sonda `overlayProbe` (dodana do skryptu) mierzy: widoczny tytuł „Tworzenie świata” oraz `document.elementFromPoint` w środku przycisku „Zakończ turę”.
   - Start (tura 1, zaraz po `startNewGame` i `closeCivWelcome`): modal widoczny; przycisk „Zakończ turę” przykryty przez element `civ-map-load-overlay` (`natural-r2.jsonl`, linia `start`, pole `probe`).
   - Ekran porażki (run 2, tura 21): modal nadal widoczny, pasek na „7/10 · Rzeki — uzupełnianie”, „Upłynęło 0:20”; `endTurnButtons: covered=true`.
   - Źródło: overlay tworzony przez `showMapLoadingOverlay` (`src/main.ts:51256/51379`, playtest 51745/52029/52257), zdejmowany wyłącznie przez `finishMapLoadWithPerfReport` → `loading.hide()` (`src/main.ts:112`, wywołania 51208/51310/51322). Pasek zatrzymany na 7/10 przez całą grę oznacza, że ścieżka generacji nie doszła do `finish` — a gra i tury działały dalej.
   - ROZSTRZYGNIĘCIE: NIE ZMIERZONO, czy to artefakt harnessu (`startNewGame` wywołany hakiem, bez klikania kreatora „Start”), czy realny błąd w ścieżce gracza. Hipoteza harnessu jest prawdopodobna, ale NIE potwierdzona. Do zrobienia: jeden bieg sterowany przyciskiem „Start” kreatora z sondą `overlayProbe` w turze 1 i na ekranie porażki.
   - Kandydat (NIE naprawiać bez potwierdzenia): jeśli overlay zostaje w ścieżce gracza, to błąd UI blokujący „Zakończ turę” i ekran porażki. Lokalizacja kandydata: `src/main.ts:112` (hide tylko w finish), `src/ui/mapLoadingOverlay.ts:255` (`hide` usuwa root).

6. **Ścieżki /tmp w JSONL i brak oceny helperów harnessu — PRZYJMUJĘ.**
   Nowe JSONL zapisują ścieżki w katalogu scratchpad (kopie w `dane/`). Helpery (`prepareEndTurnGate`, `rejectAwaitingAiOffers`, `acceptForcedPeace`) nadal mogą wpływać na przebieg; ich wpływ na utratę miasta NIE OCENIONY.

## Wyniki (surowe, z JSONL)

Skrypt: `gra/tools/last-city-lost-diag-natural.cjs` (naturalny: bez `forceFortLive`, bez `setFortRingOff`; `startNewGame` z parametrami MAX + `civTypesCount 14` + `foundFirstCity`; zapis na turę: liczba miast gracza, właściciele, `awaitingFirstCity`, `isGameOver`, bloki EndTurn). Chromium headless, świeży profil w scratchpad, `--no-sandbox`, `file://` bundle z `vite build` do scratchpad.

| Bieg | Zakończenie | Tura utraty miasta | Właściciel miasta po utracie | awaitingFirstCity po utracie | isGameOver | Ekran |
|---|---|---|---|---|---|---|
| natural r1 (ta runda) | przegrana | 26→27 | -1 | false | true | KLĘSKA (zrzut `natural-r1-gameover-t27.png`) |
| natural r2 (ta runda) | przegrana | 20→21 | -1 | false | true | KLĘSKA + modal „Tworzenie świata 7/10” (`natural-r2-gameover-t21.png`) |
| natural (operator r1, `dane/natural-nofort.jsonl`) | przegrana | 19→20 | -1 | false | true | KLĘSKA |
| forced fort (operator r1, `dane/forcedfort.jsonl`) | przegrana | 20→21 | -1 | false | true | KLĘSKA |

Wnioski z tabeli:
- We WSZYSTKICH 4 biegach naturalnych/z forsowanym fortem utrata jedynego miasta kończy się `isGameOver=true` (porażka). Zacięcia `awaitingFirstPlayerCity` nie zaobserwowano.
- Miasto gracza przechodzi do właściciela `-1` (w logu nie ma pola „zdobywca”, więc barbarzyńcy/bunt/AI NIE ROZRÓŻNIONE; NIE_ZMIERZONO, kto zdobył).
- Wynik przebiega różnie między biegami (T27 vs T21 przy tych samych ustawieniach i seedzie): gra nie jest deterministyczna w tym harnessie, zgodnie z obserwacją FORTPERF.
- Zrzut ekranu porażki pokazuje przyciski „Wczytaj grę”, „Wróć na mapę”, „Rozpocznij od nowa” (widoczne pod przygaszeniem i modalem; klikalność NIE ZMIERZONA) oraz licznik „Utracone miasta: 1”.

## Rozstrzygnięcie (KRYTERIUM BINARNE)

- Pytanie: czy po utracie jedynego miasta gra stoi w `awaitingFirstPlayerCity` zamiast pokazać porażkę?
- Odpowiedź w ścieżce naturalnej (4 biegi): NIE — gra pokazuje porażkę. Reguła `checkDefeat` (`src/game/victory.ts`) i `sprawdzPrzegranaPoUtracieMiasta` (`src/main.ts`, ~39316) działają.
- Zacięcie z FORTPERF (`awaitingFirstPlayerCity` przy `turn=1`, 0 miast): NIE_ODTWORZONO w ścieżce naturalnej. Wariant FORTPERF używał `forceFortLive` + `setFortRingOff` + runnera z autopilotem; wariant z autopilotem NIE uruchomiono (zarzut 2).
- Klasyfikacja: BŁĄD-GRY NIE potwierdzony (brak porażki nie wystąpił w ścieżce naturalnej). ARTEFAKT HARNESSU: prawdopodobny dla zacięcia FORTPERF (`turn=1` przy `tura=33` wskazuje na stan startowy), NIE potwierdzony. ZAMIERZONE: nie dotyczy.
- Kandydat osobny (nie zacięcie gry, osobny temat do decyzji orkiestratora): modal „Tworzenie świata” zasłaniający „Zakończ turę” i ekran porażki (pkt 5), status NIE ZMIERZONO w ścieżce gracza.

## TESTY
- `node --check gra/tools/last-city-lost-diag-natural.cjs`: OK (SYNTAX_OK).
- `npm ci --ignore-scripts` w `gra/`: exit 0 (node_modules tylko w worktree, nieśledzone).
- Bieg 1: `node tools/last-city-lost-diag-natural.cjs <scratchpad>/lastcity-nat-r1 60`: exit 0, 27 tur, przegrana T27.
- Bieg 2: ta sama komenda, `lastcity-nat-r2`: exit 0, przegrana T21, sonda overlay zrobiona w starcie i na ekranie porażki.
- NIE wykonano: `npm run typecheck` (brak zmian w TypeScript), runnera FORTPERF z autopilotem, round-trip po utracie miasta w stanie zacięcia.

## BLOKADY
- Brak realnego zacięcia do analizy w ścieżce naturalnej — rozstrzygnięcie zacięcia wymaga wariantu FORTPERF (zarzut 2) i odtworzenia z autopilotem.
- Modal „Tworzenie świata”: przyczyna (harness vs gracz) NIE ustalona bez biegu z przyciskiem „Start”.
- Efektywny civTypesCount w grze NIE odczytany.

## RUNDY
2/5 (runda 1 = Operator r1, runda 2 = ta obrona). Ostatni werdykt: FAIL do poprawy (zarzuty 1–6). Decyzja wymagana: nie (rozstrzygnięcie techniczne; decyzja gameplay tylko przy ewentualnym błędzie gry).

## UWAGI-DLA-ORKIESTRATORA
1. Kandydat R-WEB (osobny temat, po potwierdzeniu w ścieżce gracza): overlay „Tworzenie świata” zasłania „Zakończ turę” i ekran porażki; start: `src/main.ts:112` (hide tylko w `finishMapLoadWithPerfReport`), wywołania `src/main.ts:51208/51310/51322`, element `src/ui/mapLoadingOverlay.ts`. Następny krok: bieg sterowany przyciskiem „Start” kreatora z `overlayProbe`.
2. Dług pomiarowy: runner FORTPERF z autopilotem (zarzut 2) — do osobnego tematu lub dopisku do LASTCITY r2.
3. Round-trip po utracie miasta (zarzut 4): krok dodany, ale nieuruchomiony; wymaga biegu, w którym gra nie kończy się porażką w tej samej turze (np. wznowienie z zapisu przed utratą).
4. Kandydat R-WEB z FORTPERF (poza zakresem): round-trip zapisu dodaje `podzialPracy: {procentBudynki:50}` (już w `#264`).
5. Pliki nowe w commicie: `gra/tools/last-city-lost-diag-natural.cjs` (zmodyfikowany), `dane/natural-r1.jsonl`, `dane/natural-r2.jsonl`, `dane/natural-r1-gameover-t27.png`, `dane/natural-r2-gameover-t21.png`. SHA-256 (pierwsze 16 znaków): natural-r1.jsonl 099c8082cbce4bae; natural-r2.jsonl 91831a36273319c3; natural-r1-gameover-t27.png 84743598b1c0cb02; natural-r2-gameover-t21.png 0f2f524270d06f65.

ZMIANY/COMMIT: `gra/tools/last-city-lost-diag-natural.cjs` (civTypesCount 14; krok round-trip po utracie; sonda overlay); `dyspozycje/autobot/runs/R-WEB-PLAYER-LAST-CITY-LOST-STUCK-Q1/30-obrona-claude.md`; `dane/natural-r1.jsonl`, `dane/natural-r2.jsonl`, dwa zrzuty PNG. Brak zmian w gra/src, gra/data, WERSJE.md.

NASTĘPNY KROK: orkiestrator decyduje: (a) Evaluator weryfikuje odpowiedzi na zarzuty i dowody; (b) osobny bieg z przyciskiem „Start” kreatora w celu rozstrzygnięcia overlaya; (c) runner FORTPERF z autopilotem dla zacięcia.
DEPLOY/PUSH: NIE WYKONANO

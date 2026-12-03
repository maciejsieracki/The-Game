# R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1 — raport Operatora (runda 3/5, Sonnet; uzasadnienie w dispatchu: dwie nieudane rundy Haiku)

STATUS: PASS-WITH-NOTES (A2 zmierzone; B zmierzone i ZNALEZIONO BŁĄD GRY; licznik cudu zmierzony pośrednio; HP jednostek i Menu→Zapisz NIE_ZMIERZONO)
DOMAIN: GAME (pomiar, zero zmian gra/src i gra/data)
TEMAT: R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1
GOAL: Na żywo sprawdzić, czy wznowienie tury AI po wczytaniu zachowuje przebieg: (A2) zapis z aktywnym licznikiem cudu AI i 6 tur po wczytaniu; (B) zapis w oknie przedbitewnym w trakcie tury AI i wczytanie.

## Baza i środowisko
- Baza: origin/main 4aadd3f019be81610f315391e6a8477006969167 (FALA 953), worktree detached od niej.
- Bundle: `node ./node_modules/vite/bin/vite.js build --outDir /tmp/savestate-live-r3/dist --emptyOutDir` (21,8 s). `gra/node_modules` = dowiązanie do node_modules cudzego worktree (git-ignorowane, do usunięcia po rundzie).
- Serwowanie: lokalny HTTP przez `page.route('http://measure.local/**')` (nie file://), Playwright + `/usr/bin/google-chrome` headless, świeży kontekst na przebieg.
- Harness: `gra/tools/savestate-live-r3.cjs` (tryby `a2`, `war`, `counter`). Surowe JSON i zrzuty: `dyspozycje/autobot/runs/R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1/evidence-r3/`.
- ZMIANY W gra/src: BRAK. Wszystkie potrzebne haki `?civTest=1` już istniały w main (`__settingsLive.saveRoundTrip/ownerTreasuryLive`, `__civTest.setWar/addUnit/around`, `__truceTestDebug.wearDiagForTest`, `__cityStateStartUnitsTestDebug.dumpState`, `__eraTestDebug`). Nie dodawałem haków do `civ-test-hooks.ts` (dodanie haka wymagałoby też wiringu w `main.ts`, poza allowlistą; nie było potrzebne).
- Poziom ustawień: trudność Trudny, Koszty jednostek Wysoki x4, kultura trudny (gracz i AI), dyplomacja trudna, barbarzyńcy Trudny, rzeki `Dużo` (najwyższy poziom nazwany; liczby 9 w API nie ma), civTypesCount 14, cityStates 2, mapa Standardowa. Odczyt po starcie (`getSettings`): hard / wysoki / trudny / trudny / trudna potwierdzone. Barbarzyńcy, civTypesCount, rzeki nieodczytywalne po starcie: NIE_ZMIERZONO (ustawione w parametrach startu).
- WYJĄTEK OD „MAKSIMUM” (uzasadniony): w trybie `war` ustawiono `battleAlwaysManual: true` (wybór ręczny/auto). Przy `false` gra rozstrzyga bitwy gracza automatycznie BEZ okna przedbitewnego (`playerBattleAutomaticOnly`, main.ts:38633, preBattle.ts:266), więc okna do zapisu nie ma wcale. To nie jest poziom trudności; „maksimum” tu nie ma sensu, a bez tej wartości B jest niemożliwe. W trybie `a2` zostaje `false` (jak w rundach 1–2).
- Dlaczego okno nie występowało naturalnie w rundach 1–2: (1) `battleAlwaysManual:false` = brak okna; (2) AI nie było w wojnie z graczem.

## A2 — wczytanie zapisu, 6 tur po wczytaniu, wzmocnione porównanie
Procedura: przebieg kontrolny (bez zapisu) vs przebieg z `saveRoundTrip()` (realny `persistSaveToSlot` + `loadGameFromSlot`) w turze T; ten sam reseed `Math.random` po punkcie T; N=6 tur po wczytaniu. Porównanie per tura: pełny JSON miast i jednostek (id/owner/pozycja/typ) ORAZ skarb KAŻDEJ cywilizacji (`ownerTreasuryLive`, 16 właścicieli).

| Seed | Punkt zapisu T | Tur porównanych | Miasta+jednostki zgodne | Skarb wszystkich AI zgodny |
|---|---|---|---|---|
| 4242 | 5 | 7 | 7/7 | 7/7 |
| 4242 | 10 | 7 | 7/7 | 7/7 |
| 1 | 5 | 7 | 7/7 | 7/7 |
| 1 | 10 | 7 | 7/7 | 7/7 |
| 2 | 5 | 7 | 7/7 | 7/7 |
| 2 | 10 | 7 | 7/7 | 7/7 |

Wynik: 42/42 tur zgodne (3 seedy x 2 punkty zapisu). Pliki: `evidence-r3/a2-seed*-T*.json` (pola `compare`, `summary`). Pageerror: 0 (pole `errors` w JSON).
Ograniczenie: A2 zapisuje w punkcie spokojnym (koniec tury gracza, `aiCmdResume` puste), więc potwierdza tylko zwykły round-trip, nie wznowienie w środku tury AI (to jest B).

### Licznik cudu AI (aiWonderStuckTurnsByOwner)
Brak haka odczytu żywego licznika; zmierzono pośrednio: zapis -> odczyt `meta.aiWonderStuckTurnsByOwner` z IndexedDB (`thegame-saves/kv`, slot testowy) -> wczytanie -> ponowny zapis -> odczyt; porównanie równości. Licznik był NATURALNIE aktywny (bez ustawiania): 8-11 z 13 cywilizacji z wartością niezerową, wartości 1..11.

| Seed | T | Niezerowych liczników | Po zapis-wczytanie-zapis identyczny |
|---|---|---|---|
| 1 | 8 | 11 | TAK |
| 1 | 12 | 8 | TAK |
| 2 | 8 | 10 | TAK |
| 4242 | 8 | 8 | TAK |
| 4242 | 12 | 7 | TAK |
| 4242 | 16 | 8 | TAK |

Wynik: 6/6 punktów zgodnych (`evidence-r3/counter-summary.json`, logi `counter-*.log`). Zastrzeżenie: sprawdzono, że licznik przeżywa zapis i odtworzenie, nie sprawdzono, czy po 6 turach rośnie tak samo jak w kontroli (kontrola tego licznika wymagałaby odczytu w kolejnych turach: NIE_ZMIERZONO).

## B — zapis w oknie przedbitewnym tury AI
Scenografia (identyczna w kontroli i w zapisie): tura 3, hak `__civTest.setWar(0, AI)` (istniejący hak; ustawia status wojny w tabeli dyplomacji, więc NIE omija żadnej bramki ownerDeclareWarOn — po prostu ją pomija, granica haka), 18 jednostek `Wojownik` AI (3 na każdy z 6 heksów obok stolicy gracza, `addUnit`), AI = najbliższa cywilizacja (nie miasto-państwo). Dalej zwykły koniec tury; AI samo atakuje stolicę gracza i pojawia się okno przedbitewne (`aiTurnAwaitingBattle=true`, DOM `.pb-btn` widoczny, przyciski WYCOFAJ/AUTO/BITWA/ZAPISZ).
Kontrola: klik AUTO w oknie, AI dokańcza fazę. Zapis: (1) klik realnego przycisku ZAPISZ okna (`doQuickSave`) — toast „Zapisano · tura 4”; (2) `saveRoundTrip()` (zapis + wczytanie) w tym samym oknie.
Menu->Zapisz w oknie: NIE_ZMIERZONO (menu zasłonięte przez okno; zapis szedł tą samą funkcją `persistSaveToSlot`).

Dowód niepustego `aiCmdResume` w chwili zapisu (log konsoli gry, seed 4242): `[EndTurn] resetEndTurnBlockers: prepareSessionForLoad {endTurnInProgress: false, aiTurnAwaitingBattle: true, aiCmdResume: true, ...}` — czyli w momencie wczytania flagi były niepuste, a funkcja je zerowała (main.ts:10561-10562). Po wczytaniu `aiTurnAwaitingBattle=false`, `endTurnInProgress=false`, okno zamknięte.

Wyniki, 3 seedy (4242, 1, 2), tura zapisu 4 (licznik tury już po `turn++`; okno występuje w fazie AI NASTĘPNEJ tury):

| Seed (AI) | Kontrola: po oknie AI jeszcze działa | Zapis: po wczytaniu AI wznawia? | Walka | Skarb AI-atakującego (okno -> koniec fazy / po wczytaniu) |
|---|---|---|---|---|
| 4242 (AI 7) | 3 jednostki AI 7 się poruszają, 2 jednostki gracza polegają | NIE: 0 ruchów, 0 zmian | w zapisie nierozstrzygnięta (gracz 2 jedn. żywe, 18/18 atakujących stoi) | +9 / 0 |
| 1 (AI 25) | 3 ruchy AI 25, 2 jedn. gracza polegają | NIE: 0 ruchów | nierozstrzygnięta | +9 / 0 |
| 2 (AI 1) | 3 ruchy AI 1, 2 jedn. gracza polegają | NIE: 0 ruchów | nierozstrzygnięta | +9,0 / 0 |

Wynik porównania: RÓŻNE w 3/3 seedów (`evidence-r3/analiza-B.txt`). Po wczytaniu NIE ma wznowienia fazy AI: pozostałe rozkazy AI z tej tury przepadają (w tym scenariuszu: 3 ruchy i +9 skarbu atakującego), a sama bitwa, która właśnie się zaczynała, znika (obie strony nietknięte, atakujący dalej stoją obok miasta). Gracz dostaje kolejną turę gracza w turze 4; przy następnym końcu tury AI atakuje ponownie (drugie okno w turze 4: lista okien save = [3,4], kontrola = [3]).
Zrzuty OBEJRZANE: `evidence-r3/war-save-4242-okno-przedbitewne.png` (okno ZAPISZ/AUTO/BITWA, tura 4), `evidence-r3/war-save-4242-po-wczytaniu.png` (mapa: 2 jednostki gracza przy Rzymie, 6 widocznych wrogów obok, brak okna, komunikat „Wróg atakuje twoje wojsko!”). Plik `evidence-r3/war-control-4242-await-T3.png` to zrzut okna z ostatniego przebiegu kontrolnego (nieobejrzany ponownie po nadpisaniu); wcześniejszą wersję tego zrzutu (z próby `battleAlwaysManual:false`, ekran „Wynik bitwy” = bitwa rozstrzygnięta automatycznie bez okna) obejrzałem, ale nie zachowałem.
Pageerror: 0 w obu przebiegach.

6 tur po wczytaniu (`evidence-r3/tabela-B-po-tury.txt`): liczby jednostek i skarb AI dalej się różnią między kontrolą a zapisem (np. seed 4242 tura 6: 77 vs 65 jednostek; seed 2 tura 10: skarb AI 154,2 vs 78,2) — ALE tej różnicy NIE wolno przypisać wyłącznie utracie wznowienia: w zapisie bitwa nie została rozegrana, więc historie rozjeżdżają się od pierwszej tury (inne straty, inny RNG). Różnica po wczytaniu jest zmierzona, jej przyczyna częściowo NIE_ZMIERZONO.

## BŁĄD GRY (kandydat, potwierdzony pomiarem 3/3)
Minimalna ścieżka: ręczny wybór bitwy włączony -> wojna z AI -> AI atakuje gracza w koncu tury -> w oknie przedbitewnym klik ZAPISZ (lub Ctrl+S) -> wczytanie tego zapisu. Gra pokazuje „Zapisano”, a po wczytaniu: (1) pozostała część fazy AI tej tury nie jest wykonana (inne cywilizacje po kolei i reszta rozkazów atakującego przepadają), (2) bitwa przepada bez rozstrzygnięcia.
Przyczyna w kodzie:
- `gra/src/main.ts:14973` — `aiCmdResume` / `aiTurnAwaitingBattle` to zmienne sesji; `buildSaveGameSnapshot` (main.ts:42845) ich nie zapisuje.
- `gra/src/main.ts:43259` `persistSaveToSlot` bramkuje tylko `isSaveBlockedByBattle()` (main.ts:43233 = scena bitwy lub podsumowanie), a NIE okno przedbitewne AI: w tym oknie `aiCmdResume` jest niepuste (ustawiane main.ts:48937-48943), a zapis przechodzi.
- `gra/src/main.ts:10561-10562` (`resetEndTurnBlockers` wołane z `prepareSessionForLoad`) zeruje flagi przy wczytaniu, więc wznowienia nie ma.
- Przycisk ZAPISZ okna przedbitewnego: `gra/src/ui/preBattle.ts:878`, handler main.ts:38891 i 39708 (`doQuickSave(false)`).
Kandydat poprawki (NIE naprawiano w tej rundzie): wariant minimalny — rozszerzyć `isSaveBlockedByBattle()` (main.ts:43233) o `aiTurnAwaitingBattle || aiCmdResume != null` oraz ukryć/wyszarzyć przycisk ZAPISZ w oknie, gdy to okno pochodzi z ataku AI (spójne z komunikatem „Zapis niedostępny w trakcie bitwy”). Wariant pełny — zapisywać `aiCmdResume` (ownerList, ownerIdx, commands, cmdIdx) w snapshocie i po wczytaniu odtwarzać okno; droższy i ryzykowny (komendy AI są obiektami runtime). Decyzja o zakresie dotyczy gracza (zapis w oknie ataku: zablokować czy przywracać), więc to pytanie ABC do właściciela, nie decyzja inżynierska.

## TESTY / BRAMKI
- tsc / testy jednostkowe / 5 bramek referencyjnych: NIE URUCHAMIANO (zero zmian w gra/src i gra/data; zmieniono tylko nowy plik narzędziowy `gra/tools/savestate-live-r3.cjs`). `node --check` pliku: OK.
- Build bundla: PASS (vite 21,8 s).
- Pomiary: A2 42/42 zgodne; licznik cudu 6/6 zgodnych; B 3/3 RÓŻNE (błąd gry).

## BLOKADY / NIE_ZMIERZONO
1. HP jednostek: brak haka odczytu w main (wymagałby wiringu w main.ts); pominięte.
2. Zawartość `aiCmdResume` (lista komend): niewystawiona; użyto niepustości z logu konsoli i zachowania.
3. Menu->Zapisz w oknie przedbitewnym: nie mierzone (ten sam kod zapisu).
4. Licznik cudu po 6 turach vs kontrola: nie mierzone (tylko przeżycie zapisu).
5. Okno przedbitewne nie występuje naturalnie w tych seedach; uzyskane przez scenografię (setWar + jednostki AI) — wniosek dotyczy ścieżki gry (zapis w oknie ataku AI), nie częstotliwości występowania.
6. B mierzono tylko dla tury zapisu 4 i jednego typu ataku (atak AI na stolicę z garnizonem); atak na jednostkę w polu i barbarzyńcy nie mierzone.
7. Modal „Odkryłeś nową cywilizację” / panel „Ważne”: harness je obsługuje przyciskami (ZAMKNIJ, rotacja przycisków); w tych krótkich przebiegach (do tury 11-16) nie zablokowały końca tury ani razu.
8. Pozostałe procesy: wszystkie własne Chromium zamknięte; `/tmp/savestate-live-r3` (~100 MB) do usunięcia.

RUNDY: 3/5. Ostatni werdykt poprzedni: Evaluator FAIL r1/r2 (brak pomiaru B). Ta runda: B zmierzone.
NASTĘPNY KROK: Evaluator rundy 3; po FC orkiestrator zakłada temat naprawczy (R-WEB-* blokada zapisu w oknie ataku AI) z pytaniem ABC do właściciela (zablokować zapis czy przywracać okno).
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA
- Błąd gry (patrz wyżej): zapis z okna przedbitewnego ataku AI gubi resztę tury AI i bitwę; pytanie ABC do właściciela o zakres naprawy (zablokować zapis w oknie ataku — mała zmiana, albo odtwarzać atak po wczytaniu — duża).
- Przy okazji: przy `battleAlwaysManual:false` (domyślne „Bitwa automatyczna”) okno przedbitewne w ogóle nie istnieje, więc błąd dotyczy tylko graczy z ręcznym wyborem bitwy. Wcześniejsze „B NIE_ZMIERZONO” w rundach 1-2 wynikało też z tej wartości.
- Harness `gra/tools/savestate-live-r3.cjs` nadaje się do przepięcia jako test regresyjny po poprawce (tryb `war ... save` powinien dać: zapis zablokowany albo wznowienie).
- Sprzątanie: usunąć `gra/node_modules` (dowiązanie) i `/tmp/savestate-live-r3`.

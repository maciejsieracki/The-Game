# R-WEB-FULL-GAME-SMOKE-60T-MAX — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar partii; zero zmian gra/src i gra/data)
TEMAT: R-WEB-FULL-GAME-SMOKE-60T-MAX
GOAL: 8 partii po 60 tur (ziarna 4242, 1337, 7, 2026 × kandydat e2c45b6ab vs baza dc4149b70), tabela, porównanie kandydat vs baza przy równym mapHash, lista anomalii z dowodem.
ZMIANY-COMMIT: tylko raport, dowody i nowe narzędzie analizy (patrz sekcja „Pliki”). Commit: patrz `git log -1` na gałęzi roboczej Operatora. gra/src, gra/data nietknięte.
DEPLOY/PUSH: NIE WYKONANO
RUNDY: 1/5

## 1. Ustawienia (co ustawiłem, czego nie da się ustawić hakiem)

Harness: `gra/tools/ai-economy-measure-run.cjs` + `gra/tools/live-harness-endturn.cjs` (skopiowane z gałęzi dispatchów; narzędzia nie są w main), uruchamiane z `--endturn-helper 1 --difficulty trudny --pace wysoki --hash 1 --turns 60 --stop-at 60 --every 10`. Start: `newgame` (domyślnie), bypass NNS włączony (domyślnie 1, dosypka gold/food 200/200).

Ustawione hakiem (zgodnie z kodem `gra/src/main.ts` i harnessem):
- Poziom gry: `difficulty: 'trudny'` (startGame). Enum w kodzie: latwy|normalny|trudny → trudny = maksimum.
- Tempo „Koszty jednostek”: `kosztJednostekPace: 'wysoki'` (multiplikator 2 w `newGameFlow.ts`) = maksimum.
- Tempo wzrostu ludności: hak ustawia `wzrostLudnosciPace: 'wysoki'` (maksimum).

Ustawione przez hak, ale NIE maksimum (zapisane w `main.ts` ~35195, `startGame`):
- `buildingCostPace: 'niski'` (maksimum to 'wysoki' — NIE ustawiane hakiem; wynika z zaszytej wartości).
- `ruchSwiataPace: 'krotki'` (wartość zaszyta; maksimum NIE zmierzone — nie sprawdzano, który wariant jest największy).
- `barbariansLevel: 'normalny'`, `cityStateDifficultyOverride: 'normal'`, `landFractionPercent: 30`, `cityLimitBase: 10`, `mapSize: 'Standardowy'`, `speed: 'Normalna'`, `cityStates: 2`, `civTypes: 15` — zaszyte domyślne; NIE są maksimum.
- `worldDensityLabels` = „Normalnie” dla surowców, rzek, pustyni, lasów, reliefu (`DEFAULT_WORLD_DENSITY`) — NIE maksimum; hak nie przyjmuje tych pól.
- `kulturaReligiaLevel` / `kulturaReligiaLevelAI` — nie przekazywane przez runner (undefined = domyślne).

Niezmierzone / brak hooka: suwak puli Pracy na ulepszenia (zasada 100%), poziomy buildingCostPace/ruchSwiata/worldDensity/landFraction na maksimum, barbarzyńcy i kultura/religia na maksimum. Nie zmieniałem tych ustawień, więc wyniki dotyczą konfiguracji „trudny + koszty jednostek wysokie + reszta domyślna”. Maksimum dla tej konfiguracji rozumiem jako: poziom trudny i tempo kosztów jednostek wysokie (zgodnie z opisem w dispatchu).

Bypass NNS (dosypka 200/200 złota i żywności, tylko gracz): to obejście harnessu, nie ustawienie gry. Wystąpienia: 4242 t20, t37, t54; 1337 t19, t37, t52; 7 t19; 2026 t20. Każda dosypka jest zapisana w logu (`endturn-blocker`).

Bundle: `vite build` poza repo, kandydat z worktree (`e2c45b6ab`), baza z `git archive dc4149b70 gra` (katalog tymczasowy). Oba bundle buduje ten sam vite; mapHash równy dla każdej pary ziaren (patrz tabela).

## 2. Tabela 8 partii (wszystkie doszły do T60, `stop: null`)

Kolumny: miasta gracza (owner 0) w T10/20/30/40/50/60; miasta AI (owner > 0 z miastem) w T10/20/30/40/50/60; wojny aktywne w T40/50/60 (T10–T30: 0 we wszystkich partiach); utrata jedynego miasta gracza; zdarzenia bramki NNS (t) i bitwy (t). Czas tury w s: mediana / max (dwa przebiegi równolegle na 4 rdzeniach, więc czasy są zaszumione).

| Ziarno | Wariant | mapHash | Miasta gracza T10..60 | Miasta AI T10..60 | Wojny T40/50/60 | Utrata miasta gracza | Blokady (typ@tura) | Czas tury med/max |
|---|---|---|---|---|---|---|---|---|
| 4242 | KAND | 4631ba1b022dbec5 | 1,1,1,1,1,1 | 15,15,15,15,15,15 | 8/7/6 | brak | nns@20, nns@37, nns@54 | 14,2 / 55,7 |
| 4242 | BAZA | 4631ba1b022dbec5 | 1,1,1,1,1,1 | 15,15,15,15,15,15 | 8/7/6 | brak | nns@20, nns@37, nns@54 | 15,6 / 53,9 |
| 1337 | KAND | 4c21347af979b7fe | 1,1,1,1,1,1 | 15,15,15,15,15,15 | 7/7/7 | brak | nns@19, nns@37, nns@52 | 15,8 / 45,8 |
| 1337 | BAZA | 4c21347af979b7fe | 1,1,1,1,1,1 | 15,15,15,15,15,15 | 7/7/7 | brak | nns@19, nns@37, nns@52 | 14,5 / 54,4 |
| 7 | KAND | ed653d7e00cff4a2 | 1,1,0,0,0,0 | 15,15,13,13,13,13 | 6/6/1 | T25 (miasto city0 znika, rekruci 6000→0, 1 jednostka→0) | nns@19, battle@25 | 21,1 / 43,0 |
| 7 | BAZA | ed653d7e00cff4a2 | 1,1,0,0,0,0 | 15,15,13,13,13,13 | 6/6/1 | T25 (identycznie) | nns@19, battle@25 | 18,6 / 41,9 |
| 2026 | KAND | e2265b284dfe37d5 | 1,1,1,0,0,0 | 15,15,14,13,13,13 | 6/5/3 | T32 (city0 znika, jak wyżej) | nns@20, battle@32 | 18,8 / 36,0 |
| 2026 | BAZA | e2265b284dfe37d5 | 1,1,1,0,0,0 | 15,15,14,13,13,13 | 6/5/3 | T32 (identycznie) | nns@20, battle@32 | 15,2 / 40,3 |

Zbiorczo dla wszystkich 8 partii: konsola przeglądarki — 0 błędów typu `error` i 0 `pageerror` (runner rejestruje tylko te typy; ostrzeżenia `warning` NIE ZMIERZONO). Brak NaN/undefined/Infinity w surowych danych, brak ujemnych skarbców i spichlerzy, brak przerw w numeracji tur (59 wierszy na partię, tury 2–60; tura 1 to rozgrzewka wyłączona z analizy). Pomocnik blokad obsłużył: 4242/1337 — 3 blokady NNS każda; 7/2026 — 1 NNS + 1 bitwa. Zero blokad typu oferta handlowa, pokój wymuszony, okno dyplomatyczne, armia, karta technologii (liczniki 0).

## 3. Porównanie KAND vs BAZA (mapHash równy we wszystkich 4 parach)

Wszystkie cztery pary mają ten sam mapHash, więc porównanie kierunkowe jest ważne.

- Ziarna 1337, 7, 2026: kandydat i baza są IDENTYCZNE w każdej turze (poza czasem i stateHash) — 59/59 wierszy.
- Ziarno 4242: identyczne do T55. Rozbieżność w T56 i T57 (potem tura 58–60 bez różnic w danych gracza i wojen): AI owner 1, miasto city99, garnizon 3 jednostki (kand) vs 1 (baza); `utrzymanieGarnizonuPieniadz` 320 vs 288. Powtórka kandydata (`kand-4242-rerun`, ten sam bundle i ziarno) daje identyczne wiersze w T2–T60 (bez czasu i stateHash) — różnica nie jest szumem uruchomienia. Mechanizm NIE ZMIERZONO (nie wyizolowano, który element FALI 959 zmienia zbiórkę AI w T56).
- Q57=C (AI przejmuje puste miasto gracza od razu, także w zbiórce generała) — w pełnych partiach NIE ZMIERZONO OSTATECZNIE: w żadnej z 8 partii nie wystąpiło „AI zajmuje puste miasto gracza” (miasto gracza miało zawsze 1 jednostkę, a utrata miasta w 7 i 2026 nastąpiła w bitwie, w tej samej turze w kandydacie i bazie). Porażka gracza NIE nastąpiła wcześniej na kandydacie (T25 i T32 identycznie). Wniosek: na tych 4 ziarnach scenariusz Q57=C nie został wywołany, więc skutek FALI 959 w pełnej partii pozostaje niezmierzony.
- Czas tury: różnice mediany (14–21 s) i maksimum (36–56 s) mieszczą się w szumie dwóch równoległych przebiegów; nie wnioskuję o wydajności.

## 4. Anomalie (z dowodem)

1. [do weryfikacji: BŁĄD-GRY lub ARTEFAKT HARNESSU] Po utracie jedynego miasta gracza (T25 ziarno 7, T32 ziarno 2026) tury idą dalej do T60 bez zatrzymania: gracz ma 0 miast i 0 jednostek, a harness nie zgłasza ekranu porażki (brak blokady w `events.log`, brak `stop`). Dowód: `runs/kand-7/seed7.jsonl` wiersze T24–T26 (miasta 1→0, rekruci 6000→0); `runs/kand-2026/seed2026.jsonl` T31–T33. Czy gra powinna w tym momencie zakończyć partię porażką — NIE ZMIERZONO (związane z #257 DEFEATMAP i #263 LASTCITY, zamknięte wcześniej; decyzja dla orkiestratora).
2. [do weryfikacji: BŁĄD-GRY lub ARTEFAKT METRYKI] Bitwa z gracza przy braku wykrytej wojny. Ziarno 7: bitwa w T25 (`endturn-blocker battle@25`), a metryka `wars` pokazuje `active: 0, withPlayer: 0` w T24–T25. Ziarno 2026: bitwa w T32, wojny 0 w T31–T32. Możliwe: wojna wypowiedziana i rozstrzygnięta w jednej turze (metryka czyta stan na końcu tury) albo bitwa bez wojny. NIE ZMIERZONO.
3. [KAND-RÓŻNICA, przyczyna NIE ZMIERZONA] Ziarno 4242, T56–T57: garnizon AI city99 (owner 1) 3 vs 1 jednostka. Dowód: `kand-4242` vs `base-4242`, `owner1.cjs` (wyjście w sekcji 3). Powtarzalne w `kand-4242-rerun`.
4. [ARTEFAKT HARNESSU] Gracz jest bierny: harness wykonuje tylko „Zakończ turę” i dosypki, nie steruje grą. Stąd gracz ma 1 miasto przez 60 tur na ziarnach 4242 i 1337 i nie rośnie. Wyniki dotyczą pasywnego gracza, nie gry prowadzonej przez człowieka.
5. [ARTEFAKT HARNESSU] Bramka NNS blokuje gracza (prognoza skarbca/spichlerza < 0) i wymaga dosypki 200/200 w 3–4 turach na partię. Dosypki są jawnie zapisane w logu; nie są częścią gry.
6. [NIE ZMIERZONO] Wojny AI: liczba aktywnych wojen rośnie do 6–8 w T40, potem spada. Nie badano, czy zgadza się to z limitem wojen (#259 WARLIMIT zamknięty wcześniej).
7. [OK] Brak NaN/undefined, ujemnych zasobów, zamrożonej tury i nieskończonych pętli (wszystkie 8 partii doszły do T60; `endTurn` postępował o 1 w każdej turze).

## 5. Pliki

- Raport (ten plik): `dyspozycje/autobot/runs/R-WEB-FULL-GAME-SMOKE-60T-MAX/10-operator-claude.md`
- Dowody (summary, events, stdout, analiza) w `dyspozycje/autobot/runs/R-WEB-FULL-GAME-SMOKE-60T-MAX/evidence/`
- Surowe wiersze tur (`seedN.jsonl`, ~3,5 MB na partię) nie są w repo; leżą w scratchpadzie Operatora: `/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/smoke60/runs/` (katalogi `kand-<ziarno>`, `base-<ziarno>`, `kand-4242-rerun`).
- Narzędzie analizy: `gra/tools/smoke-60t-analyze.cjs` (nowy plik, allowlista `gra/tools/smoke-*.cjs`). Wywołanie: `node gra/tools/smoke-60t-analyze.cjs <katalog-z-runs>`.

## 6. Bramki kryterium binarnego

- 8 partii doszło do T60 — SPEŁNIONE (summary `endTurn: 60`, 59 wierszy na partię).
- Tabela 8 partii — SPEŁNIONE (sekcja 2).
- Kandydat vs baza przy równym mapHash — SPEŁNIONE (wszystkie 4 pary mają równy mapHash).
- Lista anomalii z dowodem — SPEŁNIONE (sekcja 4).
- Zero zmian gra/src — SPEŁNIONE (w worktree zmieniono tylko gra/tools i dyspozycje; gra/tools/ai-economy-measure-run.cjs i live-harness-endturn.cjs zostały podmienione na wersje z gałęzi dispatchów na czas pomiaru i przywrócone/usunięte przed commitem).
- Raport zacommitowany — patrz sekcja „Commit” w odpowiedzi.

## 7. Następny krok (dla orkiestratora)

- Zweryfikować anomalie 1 i 2 (co powinno się stać po utracie jedynego miasta; skąd bitwa bez wojny) przed decyzją o FALI 959 w kontekście partii porażki.
- Jeśli Q57=C ma być sprawdzony w pełnej partii, potrzebny jest scenariusz z pustym miastem gracza (nie zmierzony tutaj) — osobny temat, nie ten.
- Harness nie steruje graczem; wynik pełnej partii „gracz aktywny” wymaga osobnego tematu (poza zakresem tej rundy).

---

# RUNDA 3/5 — Operator SONNET (po dwóch nieudanych rundach Haiku: r1 FC FAIL, r2 BLOCK bez pomiaru; uzasadnienie w dispatchu)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar partii; zero zmian gra/src i gra/data)
TEMAT: R-WEB-FULL-GAME-SMOKE-60T-MAX
GOAL: 8 pełnych partii po 60 tur na MAKSYMALNYCH ustawieniach kreatora nowej gry (ziarna 4242/1337/7/2026 x kandydat e2c45b6ab vs baza dc4149b70, FALA 959 wdrożona wcześniej — weryfikacja po fakcie), ustawienia z odczytem ze stanu gry, domknięcia (a)–(e) z dowodem.
ZMIANY/COMMIT: nowe narzędzia `gra/tools/smoke-maxsettings-driver.cjs` (driver ustawień maksymalnych + zbieranie dowodów) i `gra/tools/smoke-r3-summary.cjs` (analiza 8 partii); dowody w `evidence/r3/` (jsonl/log gzip, ~8 MB łącznie). Kod gry (gra/src, gra/data) bez zmian; istniejące narzędzia nietknięte. Commit: patrz `sha` w wyniku (czubek tej pracy).
TESTY: patrz sekcje 3–7 (liczby z surowych wierszy `seed<S>.jsonl`, `probe.jsonl`, `console.json`, `settings-readback.json`).
BLOKADY: brak blokujących. Zastrzeżenia (NIE ZMIERZONO / ograniczenia): sekcja 8.
RUNDY: 3/5. Poprzedni werdykt FC: FAIL (r2). Decyzja wymagana od właściciela: brak (wnioski o grze → sekcja 9 jako kandydaci tematów; Q57=C bez zmiany decyzji).
NASTĘPNY KROK: Evaluator r3 → Obrona → Final Control; orkiestrator decyduje o tematach z sekcji 9 (UWAGI-DLA-ORKIESTRATORA).
DEPLOY/PUSH: NIE WYKONANO

## 0. Wynik w skrócie (wszystko zmierzone, dowody niżej)

1. Wszystkie 8 partii doszło do T60 (stop: null) na maksimach; w każdej z 4 par mapHash kandydata = mapHash bazy, więc porównanie kierunkowe jest ważne. 0 błędów konsoli (typ `error`) i 0 `pageerror` w 8 partiach; 0 NaN/ujemnych skarbców/spichlerzy; 0 przerw w numeracji tur (59 wierszy na partię, T2–T60).
2. Kandydat = baza w KAŻDEJ turze (skrót stanu) na ziarnach 4242, 7, 2026. Na ziarnie 1337 rozbieżność od T52 — i jest to bezpośredni skutek reguły Q57=C (AI zajmuje puste miasto już w zbiórce/rekrutacji kampanii generała): kandydat zajął puste miasto barbarzyńców (T52, kampania w etapie „recruiting”) i puste miasto cywilizacji w wojnie (T53, etap „gathering”); baza tych zajęć nie wykonała. Zdarzenia nie dotyczyły miast gracza.
3. Miasto gracza (jedyne) zajęli BARBARZYŃCY (właściciel −1, ścieżka `applyCityCaptureToMap`): ziarno 4242 T19, ziarno 1337 T19, ziarno 7 T47 — identycznie na kandydacie i bazie; ziarno 2026: gracz przeżył do T60. Zdarzeń „AI zajmuje puste miasto gracza” w tych 8 partiach było 0 (w partiach 4242/1337 gracz zginął przed T20 z rąk barbarzyńców; w 7 i 2026 jego miasto nigdy nie było puste).
4. „Gracz z 0 miast gra do T60” = ARTEFAKT HARNESSU: runner wyłącza regułę zwycięstwa/porażki (`suppressVictoryForTest`). Dowód na żywo bez wyciszenia: ta sama mapa (ziarno 4242), T19: `[Victory] PRZEGRANA (tura 19)`, potem 40x `[EndTurn] blocked: gameOver` — gra blokuje koniec tury po porażce.
5. Rozbieżność z r1 (ziarno 4242, T56–57, garnizon city99 3 vs 1) ODTWORZONA (identyczny mapHash 4631ba1b022dbec5 i skrót stanu jak w r1 w T2/T30/T55) i wyjaśniona jednostkami: to skutek reguły Q57=C w AI-vs-AI (sekcja 5c).
6. Znalezisko gry (kandydat BŁĘDU, potwierdzone na poziomie funkcji): opcja „Dużo” w kreatorze (gęstość surowców/rzek/pustyń/lasów/gór) jest mapowana na „Normalnie” (`densityTierFromLabel('Dużo')` = medium, bo normalizacja etykiety nie zamienia „ż” na „z”). Dlatego maksimum gęstości ustawiłem wprost na poziom `high` (sekcja 2).
7. Przy maksimach 48–58% miast AI nie ma garnizonu w T50–T60 (miasto-tury AI; r1-konfiguracja: 28%).

## 1. Metoda i narzędzia

- Bundle vite BUDOWANE POZA repo (`node ./node_modules/vite/bin/vite.js build --outDir /tmp/smk3/dist-<wariant> --emptyOutDir`, po `npm ci --ignore-scripts`), w dwóch osobnych worktree `--no-checkout` + sparse (`gra/`): kandydat `e2c45b6ab52ad01a288f44250208b0bbd888b63f`, baza `dc4149b7037d5f6e1d639f82aeb4b228c5def46c`. Różnica logiki gry między nimi: wyłącznie `gra/src/game/ai.ts` (+45 linii, `findAdjacentEmptyEnemyCityForCampaign` w `appendAiGeneralCampaignOrders`; reszta to teksty: wikiBundle.json, empireDetailPanel.ts, newGameFlow.ts) — dlatego baza jest zarazem „mutantem” (reguła wyłączona) i A/B jest kontrolowane.
- Harness: `ai-economy-measure-run.cjs` + `live-harness-endturn.cjs` z gałęzi dispatchów (kopie obok narzędzi; nie są w main) z `--endturn-helper 1 --hash 1 --every 10 --pace wysoki --difficulty trudny`. Nowy `gra/tools/smoke-maxsettings-driver.cjs` ŁATA ZRÓDŁO runnera w pamięci (kilka łatek, każda musi się zastosować, inaczej błąd): (1) start gry `__settingsLive.startNewGame(params)` zamiast `__nnsMeasureDebug.startGame` (hak ?civTest=1 = REALNY `doStartGame`, ta sama funkcja co przycisk „Start” kreatora) z pełnym NewGameParams na maksimach; (2) odczyt ustawień z REALNEGO stanu po założeniu miasta; (3) agregacja WSZYSTKICH komunikatów konsoli (error/warning/pageerror + logi `[NewGame]`, `[Victory]`); (4) sonda per tura: nowe wpisy dziennika zmian właściciela miast (`__cityOwnerChangeLogDebug`: tura, miasto, stary→nowy właściciel, ścieżka kodu, stos) i stan kampanii generałów AI (`meta.aiGeneralWarCampaignByOwner` z zapisu); (5) `SMOKE_*` env do przebiegów diagnostycznych. Zmiana runnera = tylko nowy plik `smoke-*.cjs`.
- Pomiar nie zmienia reguł gry; harness: pasywny gracz (tylko „Zakończ turę”), bramka NNS gracza omijana dosypką 200/200 (liczone: ziarno 7: 3, ziarno 2026: 4, ziarna 4242/1337: 0), blokady obsłużone przez pomocnika wypisane w tabeli.
- Uruchomienia: max 2 równolegle, nohup, odpytywanie Bash ≤ 590 s; maszyna silnie obciążona (load 10–19 na 4 rdzeniach, inne agenty) — czasy tury (sekundy) nie niosą wniosków o wydajności.
- Co poszło nie tak po drodze (jawnie): (i) pierwszy bieg 4242 był przerwany/powtórzony przez błąd w mojej pętli zadania (sprawdzenie `"stop":null` bez spacji) → wznowienia z slotu T60 NADPISAŁY `console.json` i `summary.json` kandydata/bazy 4242; dane tur/sondy/zdarzeń są nienaruszone, mapHash odzyskany z `stdout.log` (pierwsze PODSUMOWANIE), a konsola 4242 pochodzi z POWTÓRKI (sekcja 7); (ii) ziarno 2026: start świata przekroczył 600 s w obciążonej maszynie (3 próby) — podniosłem czas oczekiwania łatką `SMOKE_GEN_TIMEOUT_MS` i powtórzyłem; bieg OK.

## 2. Tabela ustawień (pole | maksimum | użyta wartość | jak ustawiono | dowód odczytu)

Odczyt: `evidence/r3/main/*/seed<S>.settings-readback.json` (zapis gry `__detHarness.snapshotJson()` → `gracze[0]`, `meta`, `mapSnapshot`; `__settingsLive.getSettings()`; `__cityOwnerChangeLogDebug.settings()`), oraz własny wydruk gry `[NewGame] tempoGry = … · advanced={…}` w `console.json`. Odczyty identyczne we wszystkich 8 partiach (4 ziarna x 2 warianty).

| Pole | Maksimum (źródło) | Użyte | Jak ustawiono | Dowód odczytu |
|---|---|---|---|---|
| Poziom trudności | Trudny (enum Łatwy/Normalny/Trudny) | Trudny | `params.difficulty` | `getSettings().difficulty = "hard"` |
| Prędkość gry | Długa (4x koszt badań; ui-params.json) | Długa | `params.speed` | `gracze[0].tempoGry = "dluga"`; log `[NewGame] tempoGry = dluga` |
| Koszty budynków | Wysoki x4 (building-cost-tempo.ts:19-23) | wysoki | `advanced.buildingCostPace` | `gracze[0].buildingCostPace = "wysoki"` |
| Koszty jednostek | Wysoki x4 (unit-cost-tempo.ts) | wysoki | `advanced.kosztJednostekPace` + runner `--pace wysoki` (`setUnitCostPace` zwróciło „wysoki”) | `getSettings().kosztJednostekPace = "wysoki"`, `gracze[0]` |
| Zasięg ruchu (świat) | Długi x6 (ruch-swiata-tempo.ts:23-27) | dlugi | `advanced.ruchSwiataPace` | `gracze[0].ruchSwiataPace = "dlugi"` |
| Wzrost ludności | „Wysoki” x1,5 = najszybszy wzrost (population-growth-tempo.ts:7-11; dispatch r3 wskazuje „wysoki”). Uwaga: „Wolny” x0,5 byłby trudniejszy dla gracza — przyjęto wskazanie dispatchu | wysoki | `advanced.wzrostLudnosciPace` | `gracze[0].wzrostLudnosciPace = "wysoki"`, `wzrostLudnosciPaceV85 = "wysoki"` |
| Barbarzyńcy | Trudny (newGameFlow.ts:1838) | trudny | `advanced.barbariansLevel` | `__cityOwnerChangeLogDebug.settings() = {barbariansLevel:"trudny"}` |
| Udział lądu | 80 % (LAND_FRACTION_PERCENT_OPTS = [80…20]) | 80 | `advanced.landFractionPercent=80`, `landFractionCustom=true`, `params.landFractionPercent=80` | `meta.loadLandFraction = 80`; zmierzone z mapSnapshot: 16129 lądu / 20160 heksów = 0,80 |
| Gęstość: surowce, rzeki, pustynie, las, góry/wzgórza | „Dużo” = poziom `high` | `high` dla wszystkich 5 | `params.worldDensity` WPROST (`high`). Etykietą „Dużo” NIE DA SIĘ: `densityTierFromLabel("Dużo")` zwraca `medium` (błąd, sekcja 9, dowód `evidence/r3/density-label/`) | sonda porównawcza (ziarno 4242, kandydat, ta sama reszta, 2 bieganie T2): `high` vs `medium`: las 11653 vs 10044 heksów (+16 %), wzgórza+góry 5814 vs 3184 (+83 %), rzeki (heksy) 5558 vs 6077, pustynia 235 vs 294 — mapy się różnią, czyli `high` realnie działa; „Dużo rzek/pustyń” nie dało WIĘCEJ rzek/pustyni na tym ziarnie (NIE ZMIERZONO statystycznie, jedno ziarno) |
| Kultura i religia — gracz / AI | Duży wpływ (trudny) / (trudny) | trudny / trudny | `advanced.kulturaReligiaLevel[AI]` | `getSettings()`: `kulturaReligiaLevel="trudny"`, `kulturaReligiaLevelAI="trudny"` |
| Dyplomacja i wojna | Trudna (kary x3) | trudna | `advanced.diplomacyWarLevel` | `getSettings().diplomacyWarLevel = "trudna"` |
| Trudność miast-państw | Trudny (hard) | hard | `advanced.cityStateDifficultyOverride` | tylko echo parametrów w `[NewGame] … advanced={…}` (niezależny odczyt stanu NIE ZMIERZONO) |
| Limit miast zakładanych (baza) | opcje 10/15/20; baza 10 = najostrzejszy limit (przyjęte jako „max trudność”) | 10 | `advanced.cityLimitBase` | echo `advanced={…}` |
| Trafienia | Losowe (rzut na uderzenie; przyjęte jako wyższa zmienność/trudność) | losowe | `advanced.hitMode` | echo `advanced={…}` |
| Bitwy | brak pojęcia maksimum (auto / ręczna+auto) | automatyczna | `advanced.battleAlwaysManual=false` (wymóg harnessu: brak okien bitew) | echo |
| Wzrost surowców z epoką | domyślnie Wyłączone; „Włączone” = premia dla gracza, nie trudność | Wyłączone | `advanced.wzrostSurowcowZEpoka=false` | `getSettings().wzrostSurowcowZEpoka = false` |
| Rozmiar mapy / typ świata | Super Huge / dowolny (pominięte: wydajność, r1 miał to samo) | Standardowy / Kontynenty | `params.mapSize`, `typSwiata` | `[NewGame] Mapa: 168x120 …` (Standardowy przy 15 typach cywilizacji daje 168x120 = 20160 heksów; tak samo w r1) |
| Liczba cywilizacji | 15 = MAX_TYPY_CYWILIZACJI_MENU | 15 | `params.civTypesCount` | `[NewGame] … typy=15` |
| Miasta-państwa | wg opcji mapy (domyślnie 6) | 2 | `params.cityStatesCount` (jak r1) | `[NewGame] … rywale=2` — NIE maksimum (zachowana zgodność z r1; w sekcji 8) |
| Pula Pracy — udział budynków / pula imperium | pula imperium MAX 50 % (`MAX_PROCENT_PULI_IMPERIUM`, cities.ts:466) = domyślne | domyślne 50 % | bez zmiany (już maksimum) | `__workPoolTestDebug.state()`: `procentBudynki = 50` (przebiegi 2026, d*, e) |
| Suwak „automat ulepszeń” (0–100, domyślnie 33) | 100 % | NIE USTAWIONO | brak ścieżki bez Administratorów: opis opcji w ui-params.json („Administratorzy … tylko z nimi działa automatyczna budowa budynków i automatyczne ulepszenia”); w partiach Administratorzy wyłączeni jak w r1 (włączenie zmienia dynamikę gry i wymaga osobnej rundy) | NIE ZMIERZONO |

## 3. Tabela 8 partii (maksimum ustawień; wszystkie do T60, `stop: null`)

Źródło: `smoke-r3-summary.cjs` (wydruk w `evidence/r3/summary-8.md`). „Miasta AI” = właściciele > 0 z miastem (w tym miasta-państwa). Czas tury w s (mediana/max) przy obciążonej maszynie.

| Ziarno | Wariant | mapHash | Miasta gracza T10/20/30/40/50/60 | Miasta AI T10…T60 | Wojny T40/50/60 (max) | Utrata miasta gracza (tura, kto) | Blokady obsłużone | Czas tury med/max | Konsola: error / warning (unik.) |
|---|---|---|---|---|---|---|---|---|---|
| 4242 | KAND | e68e6e6f3c8a54ef | 1,0,0,0,0,0 | 15,15,15,15,15,15 | 6/4/6 (7) | T19 city0, barbarzyńcy | battle@19 | 19,7/52,4 (powtórka: 19/41,4) | 0 / 1156 (87, z powtórki) |
| 4242 | BAZA | e68e6e6f3c8a54ef | 1,0,0,0,0,0 | 15,15,15,15,15,15 | 6/4/6 (7) | T19 city0, barbarzyńcy | battle@19 | 19,1/48,5 (powtórka: 19,3/42,2) | 0 / 1168 (87, z powtórki) |
| 1337 | KAND | 8451994ec8227503 | 1,0,0,0,0,0 | 15,15,13,13,13,13 | 6/3/6 (6) | T19 city0, barbarzyńcy | battle@19 | 22,6/68,3 | 0 / 1075 (74) |
| 1337 | BAZA | 8451994ec8227503 | 1,0,0,0,0,0 | 15,15,13,13,13,13 | 6/3/6 (6) | T19 city0, barbarzyńcy | battle@19 | 23,7/77,2 | 0 / 1081 (73) |
| 7 | KAND | c328a10670d84282 | 1,1,1,1,0,0 | 15,15,15,15,14,14 | 8/5/7 (8) | T47 city0, barbarzyńcy | nns@17, nns@30, nns@43, battle@47 | 26,1/58,3 | 0 / 1362 (92) |
| 7 | BAZA | c328a10670d84282 | 1,1,1,1,0,0 | 15,15,15,15,14,14 | 8/5/7 (8) | T47 city0, barbarzyńcy | nns@17, nns@30, nns@43, battle@47 | 25,6/48,3 | 0 / 1357 (92) |
| 2026 | KAND | 110244e69ca63ccb | 1,1,1,1,1,1 | 15,15,15,15,15,15 | 9/7/8 (9) | brak | nns@17, nns@31, nns@44, nns@57 | 39,1/56,1 | 0 / 1349 (99) |
| 2026 | BAZA | 110244e69ca63ccb | 1,1,1,1,1,1 | 15,15,15,15,15,15 | 9/7/8 (9) | brak | nns@17, nns@31, nns@44, nns@57 | 36,1/55,2 | 0 / 1345 (99) |

Pozostałe pomiary zbiorcze (wszystkie 8): NaN/Infinity/null w metrykach liczbowych — 0 (jedyny wyjątek: owner −99 = frakcja rebeliantów w pierwszym wierszu, w którym się pojawia (ziarno 4242 T58, kandydat i baza), `spichlerz: null`; w następnej turze 0 — ARTEFAKT METRYKI przy pierwszym pojawieniu się rebeliantów, bez skutku w grze); ujemne skarbce/spichlerze 0; przerwy w numeracji tur 0; zamrożona tura/nieskończona pętla 0 (każda tura +1; maks. czas tury 77 s przy obciążeniu). Garnizony AI (miasto-tury AI w T50–T60; pusty = 0 jednostek wojskowych w mieście): 4242 47,6 %, 1337 57,9 % (kand) / 57,4 % (baza), 7 49,9 %, 2026 52,1 %; konfiguracja r1 (ziarno 4242, sekcja 5c) 28,2 %.

## 4. Porównanie kandydat vs baza (przy równym mapHash — wszystkie 4 pary)

| Ziarno | mapHash K = B | tur porównanych | pierwsza różnica skrótu stanu | wniosek |
|---|---|---|---|---|
| 4242 | e68e6e6f3c8a54ef | 59 | brak | KAND = BAZA w każdej turze (skrót stanu); te same 5 zajęć (applyCityCaptureToMap), te same 2 zajęcia pustych miast AI |
| 7 | c328a10670d84282 | 59 | brak | KAND = BAZA; utrata miasta gracza T47 w obu |
| 2026 | 110244e69ca63ccb | 59 | brak | KAND = BAZA; gracz przeżywa w obu |
| 1337 | 8451994ec8227503 | 59 | T52 | patrz niżej |

Ziarno 1337 (zmierzone, `evidence/r3/main/*-1337/seed1337.probe.jsonl`): różnice od T52 (315 różnic pól/garnizonów T52–T60: m.in. miasta owner 16 17 vs 16 w T52; owner 10 miasta 17 vs 16 w T53). Zdarzenia zajęć TYLKO u kandydata: T52 city155 (właściciel −1 barbarzyńcy → AI 16; kampania zdobywcy w etapie `recruiting`, cel owner 4), T53 city179 (AI 19 → AI 10; kampania zdobywcy `gathering`, gatherTurnsCompleted 2, cel owner 19, garnizon przed turą 0), T53 city155 (16 → barbarzyńcy, kontratak; garnizon 1) i T57 city203 (28 → barbarzyńcy). TYLKO u bazy: T59 city161 (barbarzyńcy → AI 28). Po T60 różnice nie rosną: miasta AI 13 w obu, miasta gracza 0 w obu, wojny 6 w obu. Czyli skutek Q57=C w pełnej partii jest REALNY, ale lokalny (kilka miast AI/barbarzyńców), bez wpływu na gracza i bez przyspieszenia porażki gracza (T19 w obu).

## 5. Domknięcia

### (a) KTO zajął miasto gracza — ZMIERZONE zdarzeniem, nie założeniem

Dziennik gry `__cityOwnerChangeLogDebug` (stan w momencie zmiany właściciela): w 3 partiach (4242 T19, 1337 T19, 7 T47) jedyne miasto gracza `city0` (populacja 1) przeszło z właściciela 0 na −1 = `BARBARIAN_OWNER_ID` (barbarians.ts:51), ścieżka kodu `applyCityCaptureToMap`, identycznie na kandydacie i bazie; w tej samej turze pomocnik obsłużył blokadę `battle` (podsumowanie bitwy) — czyli szturm barbarzyńców (poziom „Trudny”). Buntu (−99, `transferCityToRebelFactionWithLedger`) wobec miasta gracza: 0. Zajęć miasta gracza przez AI (właściciel > 0): 0. Ziarno 2026: brak utraty. NIE ZMIERZONO ponownie: tury T25 (ziarno 7) i T32 (ziarno 2026) z r1 (konfiguracja domyślna; w tej rundzie tych dwóch przebiegów w konfiguracji r1 nie powtarzałem) — klasa zdarzenia taka sama jak w LASTCITY r4 (0 → −1, t12/t16/t29).

### (b) Ostrzeżenia konsoli (page.on console: error, warning, pageerror + logi `[NewGame]`)

W 8 partiach: error 0, pageerror 0, crash 0 (suma `warning`: 4942 w 4 partiach kandydata, 4951 w 4 partiach bazy; 1075–1362 na partię, 73–99 unikalnych po normalizacji liczb; konsola 4242 z powtórki, sekcja 7). Zagregowane po normalizacji liczb (komunikaty różnych AI o tej samej treści łączone; K = suma 4 partii kandydata, B = suma 4 partii bazy), `evidence/r3/consolemerged.json`:
- ARTEFAKT HARNESSU / diagnostyka gry: `[EndTurn] blocked: endTurnInProgress` K 2338 / B 2346 (pomocnik ponawia „Zakończ turę” w trakcie tury); `[EndTurn] triggerPlayerEndTurn: START/DONE` po 236 (gra loguje start/koniec tury przez `console.warn`); `[EndTurn] blocked: prognoza skarbca/spichlerza < 0 (NNS)` 21 / 21 (reguła gry NNS dla gracza + dosypka harnessu); `[Autosave] pomijam -- stan porazki (brak miast gracza)` 95 / 95 (po porażce wyciszonej przez harness); `GL Driver Message … GPU stall due to ReadPixels` 16 / 16 (SwiftShader).
- Sygnały gry (NIE badane do przyczyny): `[AI N] Build blocked (epoka/tech): …` — AI wybiera produkcję niedostępną w jego epoce/technologii: razem (z `Build skipped (obce terytorium)`) 870 / 870, najczęściej Wojownik 224, Łucznik 214, Rydwan (woły) 167, kamieniarski 64, stolarnia 46, Oszczepnik 44 (kandydat BŁĘDU doboru produkcji AI albo zbyt gadatliwy log); `[NNS-AI N] … WYJĄTEK: brak dostępnych dźwigni: pozostało skarbiec=…` 131 / 132 — AI nie jest w stanie zbilansować ujemnego skarbca po ticku (np. `[NNS-AI 10] tura 43: skarbiec=-292`); końcowe wiersze metryk nie mają ujemnych skarbców, więc skutek NIE ZMIERZONY; `[Ekonomia] Deficyt! Utrzymanie=16 Dochod=4 Saldo=-12` 81 / 81 (pasywny gracz); `[ClusterStart] deferred foreign clusters: założono 28 z 39 (11 odrzuconych przez canFoundCity)` (informacja o starcie, raz na partię).
- Kandydat vs baza: te same komunikaty w tych samych liczbach (±kilka, różnice = efekt zdarzeń T52+ ziarna 1337).

### (c) Rozbieżność 4242 T56–57 (garnizon city99 3 vs 1) — ZMIERZONA i wyjaśniona

Powtórka konfiguracji r1 (domyślne ustawienia, hak `startGame` jak w r1; kand i baza do T58, pełny zrzut jednostek i miast `__detHarness.full()` w T54–T58; `evidence/r3/c/`): mapHash 4631ba1b022dbec5 (jak r1), skrót stanu kandydata równy r1 w T2, T30, T55 → przebieg odtwarzalny. Pierwsza różnica skrótu stanu K vs B: T56. Stan końca T55 identyczny (0 różnic jednostek, 0 różnic właścicieli miast). W T55: miasto city99 „Tharros” (96,61), właściciel 7, PUSTE (brak jednostki na heksie); kampania generała owner 1 w etapie `gathering` (gatherTurnsCompleted 4) z celem owner 7 (wojna); jednostki owner 1 `rec_9` (95,62), `rec_13` (95,63), `rec_16` (96,62) stoją obok pustego miasta. W T56: w OBU wariantach city99 zajęte przez owner 1 (`applyCityCaptureToMap`, 7→1; w obu rec_16 kończy na (96,61)), kampania przechodzi do `attacking`. RÓŻNICA: u kandydata także `rec_9` i `rec_13` kończą ruch na (96,61) (wewnątrz zdobytego miasta, ruch 0), u bazy zostają na (95,62)/(95,63) i dalej zbierają się do wodza → garnizon 3 vs 1 w T56 (`wojsko` 3 vs 1) i różnica pozycji jeszcze w T57–T58 (potem zbieżne liczby: miasta, wojny, jednostki bez zmian). To dokładnie scenariusz reguły Q57=C (`ai.ts` +45, jednostka zbiórki obok PUSTEGO miasta wroga w wojnie przejmuje je od razu); ponieważ baza = kandydat bez tej zmiany logiki, A/B jest kontrolowane (jedyna różnica logiki = ai.ts). Przyczynę potwierdza też ziarno 1337 na maksimach (sekcja 4). NIE wykonano mutacji linia-po-linii wewnątrz ai.ts (nie jest potrzebna: baza = wersja bez tej funkcji).

### (d) Q57=C w pełnej partii

- Zdarzenia „AI zajmuje puste miasto GRACZA” w 8 partiach (+ odtworzenie r1): 0. Powód liczbowy: gracz ginie (ziarna 4242, 1337) w T19 z rąk barbarzyńców (wojen AI–gracz wtedy 0; w 4242 pierwsza wojna z graczem dopiero w T41, gdy gracz już nie miał miasta), w ziarnie 7 w T47 (barbarzyńcy), w 2026 przeżywa do T60. Wojny AI–gracz zaczynają się ok. T40–T41 (metryka `wars.withPlayer`: ziarno 7 — do 2 wojen, 7 tur z miastem gracza i wojną; ziarno 2026 — do 2 wojen, 21 tur z miastem gracza i wojną; 4242 i 1337 — 0 tur z miastem i wojną), ale w żadnej turze żadnej partii jedyne miasto gracza nie miało 0 jednostek na końcu tury (`playerCityEmptyTurns` = [] we wszystkich partiach i w odtworzeniu r1; minimalny garnizon gracza w wojnie = 1 jednostka). Pasywny gracz nigdy nie opróżnia miasta, więc warunek reguły wobec gracza nie powstaje w zwykłej partii pasywnej; powstałby dopiero przy graczu wyprowadzającym garnizon.
- Zdarzenia „AI zajmuje PUSTE miasto” ogółem (garnizon przed turą = 0, zdobywca nie barbarzyńca): ziarno 4242: 2 (T49, T50; etap kampanii zdobywcy `attacking`) identycznie K=B; 1337: 4 (K) vs 3 (B); 7: 3 (K = B); 2026: 0; r1-konfiguracja 4242: 4 (K = B) + efekt T56 z 5c. Zdarzeń z etapem `gathering`/`recruiting` u zdobywcy (czyli tych, które reguła Q57=C zmienia): 2, oba w 1337 u kandydata (T52 recruiting, T53 gathering) + T56 w konfiguracji r1 (gathering, 4242).
- Skala zjawiska „puste miasto”: 48–58 % miast AI nie ma garnizonu w T50–T60 przy maksimach (28 % w konfiguracji r1), więc reguła AI-vs-AI/barbarzyńcy ma wiele okazji; skutek w pełnej partii = pojedyncze zajęcia na partię.
- Zakres reguły szerszy niż „miasto gracza”: kod (`findAdjacentEmptyEnemyCityForCampaign`) używa `aiCanEngageOwner` — dla właściciela −1 (barbarzyńcy) zawsze true, więc AI w zbiórce/rekrutacji zajmuje puste miasta barbarzyńców i innych cywilizacji w wojnie (zmierzone w 1337 T52/T53). Czy to zamierzone przy decyzji Q57=C — pytanie do orkiestratora (sekcja 9).
- Scenariusz „gracz z 2 miastami, jedno puste” (2 partie scenariuszowe): NIE wykonano jako partii live (brak haka tworzącego drugie miasto gracza i wyprowadzającego garnizon bez zmiany gra/src); zamiast tego: test jednostkowy `ai-gathering-empty-city-capture-test.cjs` na kandydacie: 14 passed, 0 failed (w tym przypadki kontrolne: mur/palisada/brak widoczności/brak wojny/trzecie miasto), scenariusz FAKTY z AIEMPTYCITY r2 (kandydat zajmuje puste miasto gracza w T5, baza do T13 nie) pozostaje jedyną demonstracją na żywo; w zwykłej partii warunek nie powstał (liczby wyżej).

### (e) „Gracz z 0 miast gra do T60” — ARTEFAKT HARNESSU, nie błąd gry

Dowód z kodu (kandydat e2c45b6ab): (1) `checkVictory` (victory.ts:228) zawiera przegraną (`checkDefeat`, victory.ts:214: brak miast gracza i gracz kiedykolwiek miał miasto) — osadnicy/jednostki nie ratują; (2) `sprawdzPrzegranaPoUtracieMiasta` (main.ts:39360) i końcowe `checkVictory` (main.ts:49941) są POMIJANE, gdy `truceTestSuppressVictory` jest true (main.ts:14053); (3) runner `ai-economy-measure-run.cjs` ustawia to w `openGame` (`suppressVictory`, linie 294–295, 321, 576, 671 wersji z gałęzi dispatchów: `__truceTestDebug.suppressVictoryForTest()`), więc porażka jest wyciszona na cały przebieg. (4) gra i tak wie, że jest w stanie porażki: `[Autosave] pomijam -- stan porazki (brak miast gracza)` (54 razy w partiach z utratą miasta; main.ts:43500).
Dowód live bez wyciszenia (`SMOKE_NO_SUPPRESS=1`, ziarno 4242, kandydat, maksima, `evidence/r3/e/`): ta sama mapa (mapHash e68e6e6f3c8a54ef), T19 szturm barbarzyńców; konsola gry: `[Victory] PRZEGRANA (tura 19) gracz=0 rodzaj=przegrana`; potem 40x `[EndTurn] blocked: gameOver` i pomocnik kończy z `endturn-helper:limit-prob` w T19 (gra NIE pozwala zakończyć tury po porażce). To zgodne z regułą DEFEAT-LAST-CITY (porażka po utracie ostatniego miasta) i z tematami ENDTURNMSG/DEFEATMAP. NIE sprawdzano w tej rundzie wyglądu ekranu porażki (poza zakresem). Wniosek dla pomiarów: przy utracie miasta gracza dane gracza po tej turze nie opisują prawdziwej gry; porównania K vs B dotyczą wyłącznie zachowania AI.

## 6. Anomalie — klasyfikacja

| # | Opis | Klasa | Dowód |
|---|---|---|---|
| 1 | Gracz z 0 miast gra do T60 | ARTEFAKT HARNESSU | 5e |
| 2 | Bramka NNS blokuje gracza co ~13 tur; dosypka 200/200 (4242:0, 1337:0, 7:3, 2026:4) | ARTEFAKT HARNESSU (reguła gry + obejście) | `endturn-blocker nns@…` |
| 3 | Pasywny gracz traci jedyne miasto (pop 1) do barbarzyńców „Trudny” w 3 z 4 ziaren (T19, T19, T47) | ARTEFAKT HARNESSU (brak sterowania) / skutek maksimów; nie regresja kandydata | 5a |
| 4 | Opcja „Dużo” gęstości świata działa jak „Normalnie” (`normQualityLabel` nie zamienia „ż”) | BŁĄD-GRY (kandydat; potwierdzone na poziomie funkcji `densityTierFromLabel`, kreatora nie klikano) | `evidence/r3/density-label/output-e2c45b6ab.json`: „Dużo” (U+017C) → medium, „Duzo” → high |
| 5 | Reguła Q57=C obejmuje też puste miasta barbarzyńców i AI-vs-AI w etapie recruiting/gathering | NIE BŁĄD per se — skutek uboczny do decyzji (zmierzony w 1337 T52/T53 i 4242-r1 T56) | 4, 5c |
| 6 | 48–58 % miast AI bez garnizonu w T50–T60 przy maksimach (28 % r1) | NIE ZBADANO przyczyny (zgodne z tematami AIEMPTY/GARRISON) | sekcja 3 |
| 7 | `[AI N] Build blocked (epoka/tech): …` setki razy; `[NNS-AI] … WYJĄTEK: brak dostępnych dźwigni` | NIE ZBADANO (kandydaci: dobór produkcji AI poza epoką; AI nie bilansuje deficytu) | 5b |
| 8 | Owner −99 (rebelianci) `spichlerz: null` w pierwszym wierszu | ARTEFAKT METRYKI | 3 |
| 9 | Niedeterminizm map: to samo ziarno i te same ustawienia dały różne mapy w różnych biegach (4242: e68e6e6f3c8a54ef w biegu A i w przebiegu bez wyciszenia, 6e45ee9232a35d03 w sondzie `high`; różnica 3 heksów terenu) | ZNANY (SEED1ND, kandydat poprawki 86932f8fd); pary K/B w 4 ziarnach miały równy mapHash | sekcja 7 |
| 10 | Zero błędów konsoli, NaN, ujemnych zasobów, zamrożeń | OK | sekcja 3 |

## 7. Powtórka 4242 (kompletna konsola + test determinizmu) i niedeterminizm map

Powtórka pary 4242 na maksimach (kandydat i baza, ten sam bundle, dane powtórki w `evidence/r3/main/*-4242/`, bieg pierwszy A w `evidence/r3/runA-4242/`): mapHash K i B = e68e6e6f3c8a54ef w obu biegach; skrót stanu RÓWNY w 59/59 turach A vs powtórka (dla kandydata i dla bazy) → przebieg w pełni odtwarzalny; liczba miast gracza i AI identyczna. Kompletna konsola 4242 pochodzi z tej powtórki: kandydat 1156 warning (87 unik.), baza 1168 (87), 0 error, 0 pageerror. Dodatkowo bieg diagnostyczny „bez wyciszenia porażki” (sekcja 5e) na tym samym ziarnie dał ten sam mapHash. ALE sonda gęstości `high` (identyczne parametry jak bieg główny, tylko T2) dała INNY mapHash 6e45ee9232a35d03 (różnica 3 heksów terenu: góry 2741 vs 2744, wzgórza 3073 vs 3072) — czyli niedeterminizm generowania map występuje sporadycznie (znany SEED1ND/WORKERDIFF); stąd warunek „równy mapHash w parze” był konieczny i w każdej z 4 par był spełniony. W żadnym biegu głównym nie wystąpił rozjazd K/B z powodu różnej mapy.

## 8. Ograniczenia i NIE ZMIERZONO (jawnie)

- Miasta-państwa 2 (jak r1) i rozmiar mapy Standardowy (168x120) — nie maksima; „automat ulepszeń 100 %” nie ustawiony (wymaga Administratorów); „Trudność miast-państw”, „Limit miast”, „Trafienia” potwierdzone tylko echem parametrów, nie niezależnym odczytem stanu.
- Maksimum „Wzrost ludności” przyjęte jako „wysoki” (najszybszy) wg dispatchu; wariant „wolny” (x0,5) nie mierzony.
- Gracz pasywny: wyniki opisują AI i skutek maksimów na pasywnego gracza, nie grę prowadzoną przez człowieka.
- Ziarna 7/2026 z r1 (T25/T32) w konfiguracji domyślnej nie powtórzone (tylko 4242 w konfiguracji r1).
- Czasy tury zaszumione obciążeniem maszyny.
- Gęstość „Dużo rzek/pustyń” nie zwiększyła liczby heksów rzecznych/pustynnych na jednym ziarnie (statystyka NIE ZMIERZONO).
- Żadnego wniosku o jakości gry dla gracza aktywnego; żadnej zmiany reguł; progi nietknięte.

## 9. UWAGI-DLA-ORKIESTRATORA (poza zakresem; ja nie zakładam tematów)

1. Kandydat BŁĘDU: „Dużo” w gęstości świata = „Normalnie” (`gra/src/map/newGameMapDefaults.ts` `normQualityLabel` ~146–151: brak `ż→z`; dotyczy `densityTierFromLabel` → kreator `newGameFlow.ts:2226` i `playtestMapaSwiata.ts`). Poprawka jednowierszowa + test, ale zmienia mapy graczy wybierających „Dużo”.
2. Q57=C: reguła zajmuje też puste miasta barbarzyńców i AI w wojnie (nie tylko gracza) — do rozstrzygnięcia, czy to zamierzone (wpływ lokalny, zmierzony: 1337).
3. 48–58 % miast AI bez garnizonu (maksima) — wsparcie dla tematów AIEMPTY/GARRISON (nie zmierzono wpływu na utratę miast).
4. Ostrzeżenia `[AI N] Build blocked (epoka/tech)` i `[NNS-AI] … brak dostępnych dźwigni` — kandydaci tematów diagnostycznych.
5. Harness: pomocnik nie wywołuje `isEndTurnInProgress`-guard (setki `blocked: endTurnInProgress`), a wyciszenie porażki zniekształca dane gracza po utracie miasta — rozważyć flagę „stop po porażce” w pomiarach gracza.

## 10. Pliki

- `gra/tools/smoke-maxsettings-driver.cjs` — uruchomienie: skopiuj `ai-economy-measure-run.cjs` i `live-harness-endturn.cjs` z `origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0:gra/tools/` obok, potem `node smoke-maxsettings-driver.cjs --dist <abs> --profile <abs> --out <abs> --seed 4242 --turns 60 --stop-at 60 --endturn-helper 1 --hash 1 --every 10 --pace wysoki --difficulty trudny --pw <katalog z node_modules/playwright>`; `--print-params <ziarno>` wypisuje parametry nowej gry; `SMOKE_NO_SUPPRESS=1`, `SMOKE_DEFAULT_SETTINGS=1`, `SMOKE_FULLDUMP=a-b`, `SMOKE_DENSITY_TIER`, `SMOKE_GEN_TIMEOUT_MS`.
- `gra/tools/smoke-r3-summary.cjs <root> [--json plik] [--seeds …]` — tabele i pary K/B.
- Dowody: `dyspozycje/autobot/runs/R-WEB-FULL-GAME-SMOKE-60T-MAX/evidence/r3/` (`main/` 8 partii bez 4242 + `runA-4242/`; `c/` odtworzenie r1 z zrzutami T54–T58; `e/` bieg bez wyciszenia porażki; `dmed/`, `dhigh/` sondy gęstości; `density-label/`; `summary-8.md`, `summary-8.json`, `consolemerged.json`).

## 11. Bramki kryterium binarnego

- Driver zacommitowany + tabela ustawień z odczytem: SPEŁNIONE (sekcja 2; 2 pozycje jawnie „NIE USTAWIONO/echo”).
- 8 partii na maksimach do T60 z równym mapHash w parach: SPEŁNIONE (sekcja 3–4).
- (a)–(e) z dowodem: SPEŁNIONE (sekcja 5); w (d) scenariusze live „2 miasta” zastąpione uzasadnieniem liczbami + testem jednostkowym (dozwolone w dispatchu: „albo uzasadnienie liczbami”).
- Zero zmian gra/src: SPEŁNIONE (zmiany tylko w `gra/tools/smoke-*.cjs`, `dyspozycje/…`).
- Raport zacommitowany: SPEŁNIONE (SHA w wyniku).

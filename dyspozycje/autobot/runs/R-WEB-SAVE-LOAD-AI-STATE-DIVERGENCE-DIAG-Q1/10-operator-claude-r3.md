STATUS: PASS-WITH-NOTES (przyczyna POTWIERDZONA mutacją i naprawą; uwaga DECISION_REQUIRED: naprawa odwraca zapis w komentarzu modułu "stan licznika nie jest w SaveGame (decyzja ABC)" — orkiestrator potwierdza z właścicielem przed integracją/deployem)
DOMAIN: GAME
TEMAT: R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-DIAG-Q1
GOAL: ustalić, czy po wczytaniu zapisu AI zachowuje się inaczej niż bez zapisu (K3: egipt s4242, zapis T25, od t27 skarb AI właścicieli 4 i 7 = 936/260 kontrola vs 1010/332 zapis) i które pole stanu AI nie jest zapisywane
ZMIANY/COMMIT: baza 3795da882 (origin/main-kandydat r2). Commity r3: b82956407 (dowody evidence-r3 + opcje runnera), 50a2dea22 (naprawa w gra/src/main.ts), plus commit raportu (czubek). Allowlista: gra/src/main.ts (zapis/odtworzenie stanu AI, ~35 linii), gra/tools/saveload-matrix-q2-runner.cjs, runs/.../evidence-r3 i ten raport. NIE zmieniano gra/src/game/diplomacy-zero-trust.ts (poza allowlistą) — użyto jego istniejących eksportów (zeroTrustCount, zeroTrustAdvancePair, resetZeroTrustSession).
RUNDY: 3/5 (Operator SONNET wg dispatchu)

## WYNIK W JEDNYM ZDANIU
PRZYCZYNA ROZJAZDU: liczniki "zerowego zaufania" AI (AI→partner, próg 5 tur, `gra/src/game/diplomacy-zero-trust.ts`, `licznikZera`) żyją tylko w pamięci modułu i NIE są w zapisie (`resetZeroTrustSession()` przy wczytaniu) — po wczytaniu AI startuje licznik od 0 i zrywa umowę handlową pary z zaufaniem 0 o tyle tur później, ile miał licznik w chwili zapisu. W egipt s4242 T25 umowa Szlaków AI 4↔7 (zawarta t20, wygasa t35) w grze ciągłej jest zrywana w t26, a po wczytaniu trwa do t30 → inne trasy handlowe → inny dochód → inny skarb AI od t27.

## H-DIFF (hipoteza rundy 3: trudność nie przywracana) — OBALONA POMIAREM
- Kod: `applyMenuParams` (main.ts ~50854) ustawia `_menuDifficulty`; `loadGameFromSlot` wywołuje `applyMenuParams({...newGameParamsForLoad(saved)})` (gałąź bez przebudowy mapy, ~52607) albo `regenerateWorldForLoad` (gałąź z przebudową; ta sama funkcja menu). `meta.newGameParams` jest w zapisie (`buildSaveGameSnapshot`, `_lastNewGameParams`), więc trudność JEST zapisywana i przywracana.
- Pomiar żywy (hak diagnostyczny __aiDivSettings.get(), build poza repo; egipt s4242 T25; MATRIX_TOPUP=300; poziom maksymalny): `menuDifficulty` = 'hard' tuż przed zapisem i tuż po wczytaniu, = 'hard' w kontroli; `lastNewGameParams.difficulty` = 'Trudny'. Dla WSZYSTKICH pól tabeli niżej: kontrola(pre) = zapis(pre) = zapis(post) (porównanie JSON, zero różnic; evidence-r3/r3-*-settings-trade.json.gz).
- Ścieżka Menu→Wczytaj z przebudową mapy (fromInGamePause=true): NIE ZMIERZONO żywo w tej komórce (runner używa `saveRoundTrip` = `persistSaveToSlot` + `loadGameFromSlot(slot,false)`); w kodzie obie gałęzie wołają `applyMenuParams`.

TABELA USTAWIEŃ SETUPU (zapisywane w snapshocie? / przywracane po wczytaniu? / zmierzone pre vs post):
| ustawienie | w zapisie | przywracane | pomiar pre=post |
|---|---|---|---|
| poziom trudności (_menuDifficulty) | tak (meta.newGameParams.difficulty) | tak (applyMenuParams) | równe ('hard') |
| trudność miast-państw / oś vs gracz / wsparcie PM | tak (advanced.cityStateDifficultyOverride + difficulty) | tak | równe |
| cywilizacja gracza, rozmiar mapy, typ świata, epoka, liczba cywilizacji (14), liczba miast-państw, limit miast, gęstość świata (rzeki=Dużo), lista cywilizacji AI | tak (newGameParams, meta.load*) | tak | równe |
| tempa: koszt budynków/jednostek (Wysoki), wzrost ludności, ruch świata, tempo gry | tak (gracze[] + newGameParams.advanced) | tak | równe |
| poziom wojny dyplomatycznej, kultura/religia człowiek+AI, wzrost surowców z epoką, tryb trafień | tak (advanced) | tak (restoreGameFromSave) | równe |
| aiOwnerCivMap (przydział cywilizacji AI), trudność efektywna per właściciel | tak (meta.aiOwnerCivMap) | tak | równe |
WNIOSEK: żadne ustawienie setupu nie jest gubione przy wczytaniu; poprawka "zapis trudności" NIE jest potrzebna.

## KOLEJNOŚĆ DOWODU (eliminacja → przyczyna)
1. Reprodukcja: kontrola skarb AI t27 owner 4/7 = 936/260; zapis = 1010/332 (ten sam przebieg powtórzony 4×: out, out2, out3, out4, out5 — zawsze 936/260 vs 1010/332). Surowe: evidence-r3/*.json.gz.
2. Pierwszy różniący się składnik (z r2): trasy handlowe t26→t27. Lista tras identyczna w t26, różna w t27 (kontrola: trasy wewnętrzne 4→4, 7→7; zapis: 16 tras międzywłaścicielskich 4→7).
3. Wejścia generatora tras: technologia handlu wszystkich właścicieli = true w obu; kontakt AI↔AI zawsze true; relacja (4,7) status 'neutralni', zaufanie 0, respekt 30 w obu. RÓŻNICA: lista umów Szlaków (`activeDeals`). t25: identyczna w obu (11 umów, w tym `umowa_szlakow_aiai_4_7_t20`, wygasaTura 35). t26: kontrola 10 umów (umowa 4-7 ZNIKNĘŁA), zapis 11 (umowa 4-7 jest). Umowa 4-7 w zapisie trwa t26–t29, znika dopiero w t30 (kontrola: t26) — różnica dokładnie 4 tury = wiek licznika w chwili zapisu.
4. Kto zrywa: wygaśnięcie wykluczone (wygasaTura 35 w obu); trace formAiAiTradeAgreementsIfEligible (t26: identyczne wpisy w obu, zawarto (1,7)) wyklucza tworzenie; pozostaje zerwanie `tickZeroTrustTreaties` → `zeroTrustBreakOrders` (próg `zeroZaufaniaProgTur` = 5, relacja 4-7 zaufanie 0 od t21).
5. Komentarz modułu (diplomacy-zero-trust.ts nagłówek): "Stan w pamięci modułu; reset przy nowej grze i wczytaniu ... NIE jest w SaveGame (decyzja ABC)"; `prepareSessionForLoad` woła `resetZeroTrustSession()`.
6. MUTACJA M10 (kopia diagnostyczna, evidence-r3/diag-hook-aidivsettings-r3.patch): tuż przed zapisem zrzut liczników (24 niezerowe pary, 4>7 = 4), po wczytaniu odtworzenie tych samych wartości → skarb wszystkich właścicieli identyczny z kontrolą w t25–t31 (różnica 0 tur; bez mutacji: różne t27–t31), umowa 4-7 znika w t26 jak w kontroli. PRZYCZYNA POTWIERDZONA.

## NAPRAWA (minimalna, kompatybilna wstecz) — commit 50a2dea22
- `buildSaveGameSnapshot`: `meta.zeroTrustCounters: Array<[ai, partner, licznik]>` dopisywane TYLKO gdy flaga zero-trust włączona i są liczniki > 0 (inaczej brak pola = bajty zapisu jak dziś).
- `restoreGameFromSave`: `restoreZeroTrustCountersFromSave(meta.zeroTrustCounters)` = `resetZeroTrustSession()` + walidowane odtworzenie (`zeroTrustAdvancePair` n razy); brak pola/zły kształt = puste liczniki jak dotąd (stare zapisy bez zmian).
- Test żywy CZERWONY→ZIELONY (egipt s4242 T25, MATRIX_TOPUP=300, poziom maksymalny): baza (build przed naprawą): skarb t27 owner 4/7 = 1010/332 (kontrola 936/260), różnice t27–t31. Po naprawie (build /tmp/aisd3-fix): skarb 4/7 t27..t31 = 936/936, 756/756, 161/161, 168/168, 169/169 i 260/260, 157/157, 149/149, 151/151, 118/118; summary runnera: `zgodne:true, pierwszaRoznica:null, roznice:{}` dla miast, jednostek, skarbu i żywności wszystkich właścicieli, 7 tur, saved:true, 0 błędów strony (evidence-r3/r3-FIX-*.json.gz).
- Mutacja naprawy = baza przed naprawą (ten sam kod bez odtworzenia licznika daje czerwony wynik 1010/332), oraz M10 (odtworzenie liczników przez hak) daje ten sam zielony wynik niezależną drogą.

## BRAMKI NA TIPIE (po naprawie; surowe wyjścia)
- tsc --noEmit: 0 błędów (brak wyjścia)
- logic-test: LOGIC OK (213/213)
- tech-tree-test: 20 pass, 0 fail
- research-test: PASSED 33 / FAILED 0
- unit-replace-test: 21/21
- combat-test: 6/6
- unit-power-test: 6 pass, 0 fail
- save-block-pre-capital-test: PASS=26 FAIL=0
- battle-save-disabled-test: 8 PASS / 0 FAIL
- population-growth-pace-save-migration-test: 10 passed, 0 failed
- ai-test: 297 passed, 0 failed
- diplomacy-zero-trust-unit-test: PASS=44 FAIL=0; diplo-war-declare-zero-trust-test: 45 OK, 0 FAIL

## BLOKADY
brak. Chromium stabilny w 5 par przebiegów (po 2 równolegle, ~7–9 min każdy).

## NASTĘPNY KROK
Evaluator → obrona → Final Control. Przed integracją orkiestrator ustala z właścicielem (zasady ABC, język skutku dla gry): wczytanie zapisu ma dziś inny skutek niż gra ciągła — AI zrywa umowy handlowe z zerowym zaufaniem później o tyle tur, ile wynosił licznik; naprawa czyni wczytanie wiernym grze ciągłej (komentarz modułu mówił, że stan licznika celowo nie jest w zapisie — decyzja ABC z R-WEB-DIPLO-ZERO-TRUST-TREATY-BREAK-PROTECTOR-Q1; nie znalazłem tam uzasadnienia, tylko stwierdzenie).

UWAGI-DLA-ORKIESTRATORA:
1. Ta sama klasa: `resetNeighborTenureSession()` (licznik sąsiedztwa, A1 R-WEB-DIPLO-HARDER) też jest zerowany przy wczytaniu i nie ma go w zapisie — NIE ZMIERZONO, czy daje własny rozjazd (w tej komórce M10 sam usuwa cały rozjazd, więc nie wpływa na K3). Kandydat na osobny pomiar.
2. Pola AI niezapisywane z r1/r2 (aiGoldIncomeByOwner, aiFoodTickNetByOwner, cityOrderState itd.) NIE są przyczyną K3 (mutacje M1–M5 z r1 nie usuwały rozjazdu; M10 usuwa). Różnice w obiektach relacji (brak pól relacjaOgolna/traktaty/urazy w kontroli, uzupełnione po wczytaniu) są skutkiem treaty/sync, nie przyczyną.
3. Hak diagnostyczny (`__aiDivSettings`: get, gate, trace, zeroSnap/zeroRestore, setDifficulty) żyje WYŁĄCZNIE w patchu evidence-r3/diag-hook-aidivsettings-r3.patch i kopiach build; w grze go nie ma. Runner ma opcje MATRIX_SETTINGS/GATE/TRACE/ZERO/TRADEDUMP/MUTATE_DIFF/MUTATE_ZERO (działają tylko ze zbudowanym hakiem; domyślnie wyłączone).
4. Poprawka nie zmienia gry ciągłej ani nowej gry; zmienia tylko wczytanie zapisu z niezerowymi licznikami (po wczytaniu AI zachowuje się jak bez zapisu).
DEPLOY/PUSH: NIE WYKONANO

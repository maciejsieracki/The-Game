# R-WEB-OLDSAVES-MAP-REGEN-SCALE-Q1 — raport Operatora (runda 1/5)

STATUS: BLOCK (częściowy: części (a) i (c) zrobione z dowodem w kodzie i git; część (b) — eksperyment na żywo — NIE WYKONANA)
DOMAIN: GAME (pomiar; zero zmian w gra/src i gra/data)
TEMAT: R-WEB-OLDSAVES-MAP-REGEN-SCALE-Q1
GOAL: ustalić, które zapisy gracza odtwarzają mapę z ziarna po poprawce generatora (kandydat 86932f8fd, SEED1ND r3) i jaki jest skutek dla gracza.
BAZA: origin/main dc4149b7037d5f6e1d639f82aeb4b228c5def46c; KANDYDAT: 86932f8fd7e1c6b3a2aff5e194562f3fb84f0d66 (worktree na kandydacie; zero zmian plików gry)

## (a) Od której wersji zapis niesie mapSnapshot — DOWÓD W GIT
- Commit 8458ac743 (2026-08-10, "P-WCZYTYWANIE-REGENERUJE-MAPE-OD-ZERA=A") dodaje pole `mapSnapshot` (opcjonalne) do SaveGame. W tym commicie `SAVE_VERSION = 2` (gra/src/game/save.ts, `git show 8458ac743^:gra/src/game/save.ts` oraz `git show 8458ac743:gra/src/game/save.ts`, linia 53 / 63). Pole NIE podbiło wersji formatu.
- Commit 67f20587b (2026-09-08, R-HOTSEAT-ETAP7-SAVELOAD-Q1) podbija `SAVE_VERSION` do 3.
- `deserializeGame` (gra/src/game/save.ts ok. l.719–721) odrzuca każdy zapis `wersja < 3` rzutem `IncompatibleSaveFormatError` (ABC-4, bez migracji). Zapis v1/v2 NIE da się wczytać na kandydacie niezależnie od mapy.
- Wniosek: pola mapSnapshot nie ma w zapisach v1 (sprzed 2026-08-10) ani w części v2. Wszystkie zapisy v3 (od 2026-09-08) powstają w jedynej ścieżce `buildSaveGameSnapshot` (gra/src/main.ts ok. l.42889), gdzie `mapSnapshot: serializeMapForSave(map)` (gra/src/main.ts ok. l.43267) jest BEZWARUNKOWE.

## (b) Co robi wczytanie, gdy mapSnapshot jest nieobecny/niepoprawny — ANALIZA KODU (bez pomiaru na żywo)
- Kształt sprawdza `isValidMapSnapshot` (gra/src/map/mapSnapshot.ts ok. l.365: fmt===2, długości kolumn === n, rzadkie kolumny jako pary).
- `loadMapForSave` (gra/src/game/load-map-source.ts): snapshot poprawny kształtowo -> mapa BUDOWANA ZE SNAPSHOTU, generator nie jest wołany. Snapshot niepoprawny kształtowo (brak/zła struktura) -> `genFn()` = generator z `saved.seed` (NOWY generator = inna mapa). Snapshot poprawny kształtowo, ale build rzuca -> twardy błąd z komunikatem (decyzja N1), bez cichego fallbacku.
- `regenerateWorldForLoad` / `loadNeedsMapRebuild` (gra/src/main.ts ok. l.10645, ok. l.51328): przebudowa wymagana, gdy `fromInGamePause` jest false (wczytanie z menu) albo seed/rozmiar/typ różnią się. Przy `loadParams` null lub `loadSeed <= 0` przebudowy nie ma.
- `liveMapDiffersFromSave` (main.ts ok. l.10668): dla snapshotu niepoprawnego zwraca false, więc przy wczytaniu z pauzy żywa mapa zostaje i generator nie jest wołany.
- Zatem generator z ziarna jest wołany WYŁĄCZNIE przy wczytaniu z menu zapisu v3 z NIEPOPRAWNYM mapSnapshot. Zapis taki nie powstaje w obecnym kodzie.

## (c) Inne zapisy odtwarzające mapę z ziarna
- Jedyny pisarz zapisu: `buildSaveGameSnapshot` -> `serializeGame` (gra/src/game/save.ts l.549, `wersja: SAVE_VERSION`) -> IDB/localStorage (save.ts ok. l.844) oraz autozapis FSA (gra/src/game/fsa-autosave.ts ok. l.397). Wszystkie mają mapSnapshot.
- Autozapis i Menu->Wczytaj korzystają z tego samego `deserializeGame` (wersja < 3 odrzucana) i tego samego `regenerateWorldForLoad`. Nie znaleziono trzeciej ścieżki generującej mapę z ziarna przy wczytaniu.
- Komentarz przy `migrateLegacyFarmsOnForestInSave` (save.ts ok. l.557) wspomina zapisy "sprzed mapSnapshotu"; w kodzie ładowalnym są one nieosiągalne (wersja < 3 -> odrzut).

## SKALA (wniosek w słowach gry)
- Zapisy gracza, które dziś da się wczytać (v3), NIE są narażone: zawierają mapę, więc zmiana generatora ich nie rusza (ani przy wczytaniu z menu, ani z pauzy).
- Zapisy v1/v2 (także te z mapą w v2 po 2026-08-10) są odrzucane komunikatem "stary format". Poprawka generatora nie zmienia tego, co gracz widzi.
- Jedyne narażone zapisy to ręcznie edytowane lub uszkodzone pliki v3 bez poprawnego mapSnapshot. Liczba generowanych przez grę: 0. Liczba u graczy: NIE ZMIERZONO (brak telemetrii).
- Skutek dla gracza w tym wąskim przypadku (miasto w morzu, inne rzeki pod starymi miastami): NIE ZMIERZONO na żywo.
- Migracja lub ostrzeżenie: wg tej analizy niepotrzebne dla zapisów ładowalnych; ewentualne ostrzeżenie dotyczyłoby tylko uszkodzonych plików. Warianty nie są wybierane przez Operatora.

## (b) EKSPERYMENT NA ŻYWO — NIE WYKONANO
- Kryterium wymaga tabeli (zapis bez mapSnapshot na kandydacie vs kontrola, liczby różnic heksów, zrzuty). Nie wykonano: w worktree brak node_modules (potrzebne npm ci --ignore-scripts i vite build dwóch wariantów), a w tym drzewie nie ma runnera zapisu bez mapSnapshot (saveload-matrix-q2-runner.cjs nie występuje w gra/tools).
- Uzasadnienie: eksperyment symuluje zapis v3 bez pola, którego obecny pisarz nie produkuje; zapisy v1/v2 są odrzucane przed dotarciem do mapy. Wynik nie zmieniłby wniosku skali, ale pozostaje brakiem wobec kryterium (b).
- Następny krok (runda 2): zbudować bazę i kandydata, zrobić zapis v3 z pauzy, usunąć `mapSnapshot` z JSON, wczytać z menu na kandydacie, zebrać różnice heksów (q,r,terenBazowy,nakladka,ulepszenie,wlasciciel) i zrzuty; kontrola z mapSnapshot. Porównywać z mapSnapshot zapisu, nie z drugą generacją bazy (niedeterminizm SEED1ND).

## TESTY
- Zero zmian w gra/src i gra/data; brak uruchomionych bramek (runda dokumentacyjno-analityczna). NIE ZMIERZONO: eksperyment live, testy jednostkowe.

## BLOKADY
- Brak eksperymentu live (b): brak zainstalowanych zależności i runnera w worktree.

## ZMIANY/COMMIT
- Plik: dyspozycje/autobot/runs/R-WEB-OLDSAVES-MAP-REGEN-SCALE-Q1/10-operator-claude.md

## RUNDY
1/5. Ostatni werdykt: BLOCK (częściowy). Decyzja właściciela: nie wymagana dla tej części (Q59 dotyczy poprawki generatora, nie tego pomiaru).

## NASTĘPNY KROK
Runda 2: eksperyment (b) wg listy powyżej albo akceptacja wniosku z (a)+(c) przez Evaluatora jako PASS-WITH-NOTES.

## UWAGI-DLA-ORKIESTRATORA
- Zapisy v1/v2 są nieosiągalne od 2026-09-08 (ABC-4). Ich wsparcie to osobna decyzja (migracja v2->v3), nie część tego tematu.

DEPLOY/PUSH: NIE WYKONANO

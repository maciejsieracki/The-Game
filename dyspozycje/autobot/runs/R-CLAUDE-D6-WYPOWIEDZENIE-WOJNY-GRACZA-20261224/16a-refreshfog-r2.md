# refreshFog na pinie 07d2fbd72: lista wywolan z decyzjami (obrona r2, zarzut 5d, rozstrzygniecie 4)

Zrodlo: `git show 07d2fbd72:gra/src/main.ts`, wywolania `refreshFog(` poza komentarzami i definicja (linia 13475): 56.
Decyzje: P = port ma te chwile i odswieza kontakty; K = port ma zdarzenie, kontakty bez zmian (nie zwieksza widzenia ani nie przenosi obcych); B = w porcie nie ma tej funkcji (poza zakresem, do wdrozenia z komenda); D = dev, test, UI bez wplywu na gre.

Widzenie w porcie (state.rs:1313 `owner_visibility`) to suma zasiegow jednostek, miast (populacja, kultura) i fortow. Kontakty rosna wiec tylko przy ruchu, zalozeniu lub zdobyciu miasta, zmianie kultury/populacji lub powstaniu jednostki (koniec tury). Usuniecie lub scalenie nie moze zwiekszyc widzenia.

| linia pin | funkcja (najblizsza nazwana) | zdarzenie | decyzja | uzasadnienie / port |
|---|---|---|---|---|
| 3277 | runDeferredResourceOverlaysAfterHide | UI nakladki po ukryciu panelu | D | tylko UI, bez wplywu na widzenie i pozycje |
| 4354 | completeWonderBuilt | cud zbudowany (D6-32) | K | cud nie jest zrodlem widzenia: owner_visibility czyta jednostki, miasta, forty (state.rs:1313) |
| 4393 | enforceArmyStackLimit | limit stosu armii (zdjecie jednostek) | K | usuwa jednostki, widzenie moze tylko zmalec |
| 7376 | disbandPlayerUnit | rozwiazanie jednostki gracza (disbandPlayerUnit) | K | usuwa zrodlo widzenia, nie tworzy kontaktu; port: komenda D6-77 poza zakresem |
| 8172 | performUnitReplace | wymiana jednostki (performUnitReplace) | B | port: AI-zamiana jednostek nie wykonuje nic (playable.rs, P6-UNIT-REPLACE-L3); komenda wymiany D6-78 |
| 9361 | kulturaSuma | kultura miast (kulturaSuma) | P | zasieg miasta zalezy od kultury (state.rs:1313, PlayerVisibilityCity.kultura); port: kultura w fazie tury -> koniec tury (playable.rs:2978) |
| 9380 | kulturaSuma | kultura miast (kulturaSuma) | P | jak wyzej: koniec tury (playable.rs:2978) |
| 11008 | applyClusterStartPlan | nowa gra: start (applyClusterStartPlan) | P | playable.rs:1970 init_diplomatic_discovery przed migawka (tracked=false), jak web 11008-11009 |
| 13581 | toggleDevFogFull | dev: przelacznik mgly F (toggleDevFogFull) | D | przelacznik deweloperski (dev-UI) |
| 13596 | toggleDevRevealAllLand | dev: przelacznik odkrycia calego ladu M (toggleDevRevealAllLand) | D | przelacznik deweloperski (dev-UI) |
| 14025 | switchActiveHuman | zmiana aktywnego fotela (switchActiveHuman) | B | port ma jeden fotel gracza; przelaczanie foteli D6-33 HOT-SEAT (poza zakresem); po wdrozeniu odswiezyc |
| 14849 | applyMerge | scalanie armii (applyMerge) | K | scalenie nie zwieksza sumy zasiegow (widzenie = suma jednostek i miast); port: komenda D6-76 poza zakresem |
| 14920 | applyMerge | scalanie armii (applyMerge) | K | jak wyzej |
| 15151 | openSplitPanelForSelected | panel podzialu, obóz zniszczony (openSplitPanelForSelected) | K | obozy barbarzyncow poza portem (PlayableState ich nie ma) |
| 15233 | openMergePanelForSelected | panel scalania (openMergePanelForSelected) | K | UI; odswiezenie bez zmiany widzenia |
| 15283 | openMergePanelForSelected | panel scalania (openMergePanelForSelected) | K | UI; odswiezenie bez zmiany widzenia |
| 16134 | sweepFortCaptures | zdobycie fortu (sweepFortCaptures) | B | forty odroczone w porcie (playable.rs commit_improvement_build: fort/posterunek odrzucone) |
| 16504 | tryFoundPlayerCityAt | zalozenie stolicy (tryFoundPlayerCityAt) | P | playable/first_city.rs:152 refresh_diplomatic_discovery po zalozeniu miasta |
| 16576 | undoPendingBuildRequest | cofniecie zlecenia fortu (undoPendingBuildRequest) | B | forty odroczone w porcie |
| 16808 | prev | zmiana zlecenia fortu (prev) | B | forty odroczone w porcie |
| 17875 | isCapitalOnlyBuildingSurrender | zmiana wlasciciela miasta po szturmie lub kapitulacji (funkcja z najblizsza nazwa: isCapitalOnlyBuildingSurrender) | P | szturm: playable.rs:2452 (finish_siege_battle); kapitulacja i zmiana wlasciciela w fazie tury -> koniec tury (playable.rs:2978) |
| 24583 | revealsTerritoryOnSign | traktat podpisany z graczem (revealsTerritoryOnSign) | K | dodaje tylko explored (addExplored), widzenie bez zmian, kontakty bez zmian; port: odkrywanie terytorium przy traktacie poza zakresem |
| 24875 | revealsTerritoryOnSign | traktat podpisany z graczem (revealsTerritoryOnSign) | K | jak wyzej |
| 24904 | revealsTerritoryOnSign | traktat podpisany z graczem (revealsTerritoryOnSign) | K | jak wyzej |
| 25959 | handleSelectedUnitHudAction | akcja HUD wybranej jednostki (handleSelectedUnitHudAction) | K | akcje jednostki bez zmiany pozycji; zakladanie fortu to forty odroczone (B) |
| 25974 | handleSelectedUnitHudAction | akcja HUD wybranej jednostki (handleSelectedUnitHudAction) | K | jak wyzej |
| 26021 | handleSelectedUnitHudAction | akcja HUD wybranej jednostki (handleSelectedUnitHudAction) | K | jak wyzej |
| 28009 | rel | hak testowy markExploredAndRefreshFog | D | tylko test, nie gra |
| 28010 | rel | hak testowy refreshFogNow | D | tylko test, nie gra |
| 30754 | put | start gry: mgla poczatkowa, przed migawka | P | playable.rs:1970 (init); web 30750-30755: refreshFog, potem initDiplomaticContactSnapshot |
| 31657 | applyMarchSegmentInstant | ruch jednostki i odcinek marszu (applyMarchSegmentInstant) | P | playable.rs:2351 refresh po MoveUnit (marsz i chatka w ruchu) |
| 31946 | grantGold | nagroda ze wioski, zloto (grantGold) | K | zloto nie zmienia widzenia; chatka wykryta przy ruchu: P (playable.rs:2351) |
| 32019 | checkBarbCampDestroyedAt | obóz barbarzyncow zniszczony (checkBarbCampDestroyedAt) | K | obozy barbarzyncow poza portem; kontakty z barbarzyncami nie powstaja |
| 32196 | d | wsiadanie na statek (funkcja z najblizsza nazwa: d) | B | port: brak komendy wsiadania; zmiana pozycji na wode zmienia widzenie, po wdrozeniu dodac odswiezenie |
| 32881 | exitGallery | wyjscie z galerii (exitGallery) | D | galeria UI |
| 33461 | clearBattleUiState | czyszczenie UI bitwy (clearBattleUiState) | K | UI; pozycje po bitwie zmienia szturm (playable.rs:2452) |
| 34168 | finishIncomingBattleUi | koniec bitwy przychodzacej (finishIncomingBattleUi) | P | ataki AI w fazie AI; odswiezenie na koncu tury (playable.rs:2978) |
| 35290 | annexCityStateToOwner | anektowanie miasta-panstwa (annexCityStateToOwner) | B | port: brak komendy anektowania miast-panstw (poza zakresem) |
| 35363 | eliminateOwner | eliminacja wlasciciela (eliminateOwner) | K | usuwa wlasciciela z obu zbiorow (eliminacja.rs, forget_discovered_owner); nie dodaje kontaktu |
| 36285 | refreshMapAfterCityCapture | zdobycie miasta (refreshMapAfterCityCapture) | P | playable.rs:2452 refresh (tracked) po finish_siege_battle |
| 36486 | transferCityByTreaty | przejecie miasta traktatem (transferCityByTreaty) | B | port: siege_transfer bez komendy traktatowej (poza zakresem) |
| 36533 | clearMapBattleUiState | czyszczenie UI bitwy na mapie (clearMapBattleUiState) | K | UI |
| 36659 | afterSiegeUi | po szturmie (afterSiegeUi) | P | zdobycie: playable.rs:2452; czesc UI bez zmiany widzenia |
| 36667 | afterSiegeUi | po szturmie (afterSiegeUi) | P | jak wyzej |
| 36685 | afterSiegeUi | po szturmie (afterSiegeUi) | P | jak wyzej |
| 36906 | clearBattleUiState | czyszczenie UI bitwy (clearBattleUiState) | K | UI |
| 38616 | ownerStockForTradeFlow | uszkodzenie jednostek gracza (ownerStockForTradeFlow) | K | zmiana HP, nie widzenia |
| 39144 | aiSkarb | uszkodzenie jednostek gracza (aiSkarb) | K | zmiana HP, nie widzenia |
| 43546 | barbCanEngageOwner | atak barbarzyncow (barbCanEngageOwner) | K | barbarzyncy poza portem; kontakty z nimi nie powstaja |
| 43709 | endActiveHumanTurn | koniec tury gracza (endActiveHumanTurn) | P | playable.rs:2978 (po fazach, w tym AI i produkcji) |
| 44155 | renderLoop | petla renderu: chatka zebrana w animacji | P | port nie ma animacji; zbieranie chatki w ruchu obsluguje refresh po MoveUnit (playable.rs:2351) |
| 45230 | doStartGame | start gry (doStartGame) | P | playable.rs:1970 init (nowa gra) |
| 45454 | playtestSeed | playtest (seed) | D | narzedzie testowe, nie gra |
| 45723 | doStartPlaytestMiastoEkonomia | playtest (miasto i ekonomia) | D | narzedzie testowe, nie gra |
| 45969 | doStartPlaytestMapaSwiata | playtest (mapa swiata) | D | narzedzie testowe, nie gra |
| 46152 | saveLabel | wczytanie gry (saveLabel = wczytanie) | P | playable.rs:3648 init_diplomatic_discovery po migracji (main.ts:46152-46153, 46820-46867) |

# refreshFog na pinie 07d2fbd72: lista wywołań według zdarzeń (runda 3, dopisek RUNDA 3 pkt 4)

Następca `16a-refreshfog-r2.md`. Ta sama metoda, poprawione etykiety funkcji (r2 podawał kilka błędnych nazw) i podział według zdarzeń.

Źródło: `git show 07d2fbd72:gra/src/main.ts` (zapisane do pliku poza repo, grep po linii). Port: `rust-port/engine`, stan HEAD tej rundy.

## 1. Liczby: 56 wobec 69

Pin zawiera 72 wystąpienia tekstu `refreshFog(` (po jednym w każdej z 72 linii):

| zbiór | liczba | co to jest |
|---|---|---|
| wystąpienia `refreshFog(` razem | 72 | wszystko, co tekstowo zawiera nazwę |
| w liniach komentarza (`//`, `/*`, `*`) | 15 | opisy, nie wywołania |
| definicja `function refreshFog(` (l. 13475) | 1 | nie wywołanie |
| wywołania w kodzie | 56 | w tym 2 opakowania w haku testowym (l. 28009, 28010) |

- **56** = wywołania w kodzie (tabela 16a i ta tabela): 54 wywołania właściwe + 2 opakowania hooków testowych.
- **69** = 72 − 1 (definicja) − 2 (opakowania hooków), czyli wywołania właściwe (54) + wzmianki w komentarzach (15). Liczba 69 z dyspozycji r2 to więc policzenie wzmianek w komentarzach, nie wywołań. Wywołań w kodzie jest 56.

## 2. Zdarzenia i decyzje

Legenda kolumny „port”: P = port ma to zdarzenie i w tej chwili odświeża kontakty (`refresh_discovered` / `refresh_diplomatic_discovery`); K = port ma zdarzenie, ale kontakty się nie zmieniają (usunięcie, UI, tylko `explored`); B = w porcie nie ma tej komendy (poza zakresem, do wdrożenia z komendą); D = dev, test, galeria, playtest, hak debugowy.

Odświeżenia w porcie (wszystkie w `rust-port/engine/src`): `playable.rs:1970` (init, nowa gra, `tracked=false`), `playable.rs:2351` (ruch `move_unit_with_attack`), `playable.rs:2452` (koniec szturmu `finish_siege_battle`), `playable.rs:2978` (koniec tury `advance_turn`, po całej kolejce faz), `playable.rs:3658` (wczytanie, `init_diplomatic_discovery`, `tracked=false`), `playable/first_city.rs:152` (założenie stolicy). `render_layers` i `render_frame` (`bridge.rs:2226`, `:2245`) NIE odświeżają kontaktów.

### 2.1 Start (3 pozycje, P)

| linia pin | funkcja (z kontekstu na pinie) | decyzja | port i uwagi |
|---|---|---|---|
| 11008 | start gry (`applyClusterStartPlan`, gałąź `skipRenderRefresh`) | P | `playable.rs:1970` init przed migawką; web: refreshFog, potem `initDiplomaticContactSnapshot` (`main.ts:11008-11009`). Odkrycie bez formalnego kontaktu, bo `diplomaticContactTrackingReady` jest jeszcze fałszem (`main.ts:22597`). |
| 30754 | start gry: mgła początkowa w `boot` | P | jak 11008 (`main.ts:30750-30755`) |
| 45230 | `doStartGame` | P | `playable.rs:1970` |

### 2.2 Wczytanie (1 pozycja, P)

| linia pin | funkcja | decyzja | port i uwagi |
|---|---|---|---|
| 46152 | `loadGameFromSlot` | P | `playable.rs:3658` `init_diplomatic_discovery`, potem migawka (`main.ts:46152-46153`). Migracja formalnych kontaktów (`main.ts:46820-46867`) przed odświeżeniem. Test identyczności sejwu: `p4_save_load_bridge.rs` (oczekiwany `[[0,[100]]]`). |

### 2.3 Założenie i zdobycie miasta, szturm, kapitulacja (P, B)

| linia pin | funkcja | decyzja | port i uwagi |
|---|---|---|---|
| 16504 | `tryFoundPlayerCityAt` (zał. stolicy) | P | `playable/first_city.rs:152` |
| 36285 | `refreshMapAfterCityCapture` | P | `playable.rs:2452` (`finish_siege_battle`) |
| 36659 | `afterSiegeUi`, gałąź szturm zablokowany | P | `playable.rs:2452` |
| 36667 | `afterSiegeUi`, gałąź wygrana obrońcy | P | `playable.rs:2452` |
| 36685 | `afterSiegeUi`, gałąź remis | P | `playable.rs:2452` |
| 17875 | `resolveSiegeSurrender` (kapitulacja miasta) | P | w porcie kapitulacja jest w fazie `SIEGE_TICK` (`siege_surrender::run_siege_turn`), odświeżenie na końcu tury (`playable.rs:2978`). Web odświeża w chwili kapitulacji. Równoważne tylko, jeśli nikt nie zmienia widzenia między tymi momentami. Nieprzetestowane osobno. |
| 35290 | `annexCityStateToOwner` | B | brak komendy anektowania miast-państw (poza zakresem) |
| 36486 | `transferCityByTreaty` | B | brak komendy przejęcia miasta traktatem (poza zakresem) |
| 16134 | `sweepFortCaptures` (zdobycie fortu, warunek `evs.some`) | B | forty odroczone w porcie |

### 2.4 Ruch (P, K, B)

| linia pin | funkcja | decyzja | port i uwagi |
|---|---|---|---|
| 31657 | `applyMarchSegmentInstant` (odcinek marszu) | P | `playable.rs:2351` |
| 31946 | `checkVillageRewardAt` (chatka; `skipVeteranEducation`) | P | `playable.rs:2351`. Część „weterani” to UI, poza zakresem. |
| 44155 | koniec animacji marszu (`hutCollected`, `campDestroyed`) | P | `playable.rs:2351`, ruch już zrobiony w porcie |
| 32019 | `checkBarbCampDestroyedAt` | K | obozy barbarzyńców poza portem; kontakty z barbarzyńcami nie powstają |
| 15151 | `onSplit` (`campDestroyed`) | K | podział stosu, jednostki stoją na miejscu |
| 4393 | `enforceArmyStackLimit` (przesunięcie nadmiarowych jednostek) | B | port nie ma wymuszenia limitu stosu (D6-76); przesunięcie zmienia widzenie |
| 9361 | `onLeaveGarrison` (zejście z garnizonu) | B | port nie ma komendy zejścia z garnizonu |
| 9380 | `onLeaveAllGarrison` | B | jak wyżej |

### 2.5 Koniec tury, faza AI, uszkodzenia (P)

| linia pin | funkcja | decyzja | port i uwagi |
|---|---|---|---|
| 43546 | `runWorldEndTurn`, bezwarunkowe „Refresh fog after end-turn” (po fazie AI i barbarzyńcach) | P | `playable.rs:2978` na końcu `advance_turn` |
| 43709 | `runWorldEndTurn`, ruch zwiadowcy na koniec tury (`movedUnitIds > 0`) | P | `playable.rs:2978` |
| 38616 | `runWorldEndTurn`, uszkodzenia jednostek gracza (`playerDamagedCount > 0`) | P | `playable.rs:2978`; RESZTKA: moment w trakcie tury (patrz 3.1) |
| 39144 | `runWorldEndTurn`, uszkodzenia (`gdPlayerDamagedCount > 0`) | P | jak 38616 |
| 34168 | `finishIncomingBattleUi` (koniec bitwy przychodzącej w fazie AI) | P | `playable.rs:2978`; RESZTKA: patrz 3.1 |

Uwaga do zmian etykiet z r2: 9361 i 9380 w 16a figurowały jako „kulturaSuma” (P), a to są `onLeaveGarrison` i `onLeaveAllGarrison` (B). 43709 w 16a to `endActiveHumanTurn`, a w pinie to ruch zwiadowcy w `runWorldEndTurn`. 43546 w 16a to `barbCanEngageOwner`, a w pinie to odświeżenie po zakończeniu tury.

### 2.6 Inne (K, B, D)

| linia pin | funkcja | decyzja | uzasadnienie |
|---|---|---|---|
| 4354 | `completeWonderBuilt` | K | cud nie jest źródłem widzenia |
| 7376 | `disbandPlayerUnit` | K | usuwa źródło widzenia, nie tworzy kontaktu |
| 8172 | `performUnitReplace` | B | port: wymiana jednostek (D6-78) poza zakresem |
| 14025 | `switchActiveHuman` | B | przełączanie foteli (D6-33 HOT-SEAT) |
| 14849 | `applyMerge` | K | scalenie nie zwiększa widzenia |
| 14920 | `applyMerge` (`onSeparate`) | K | jak wyżej |
| 15233 | `onMerge` (panel) | K | UI |
| 15283 | `onMerge` (panel) | K | UI |
| 16576 | `undoPendingBuildRequest` (fort) | B | forty odroczone |
| 16808 | zmiana zlecenia fortu | B | forty odroczone |
| 24583 | `revealsTerritoryOnSign` (traktat z graczem) | K | dodaje tylko `explored` (`addExplored`), kontakty z widzenia bieżącego bez zmian |
| 25959 | `handleSelectedUnitHudAction`, `unfortify-all` | K | akcja bez zmiany pozycji |
| 25974 | `handleSelectedUnitHudAction`, garnizon | K | jak wyżej |
| 26021 | `handleSelectedUnitHudAction` | K | jak wyżej |
| 33461 | `clearBattleUiState` | K | UI |
| 36533 | `clearMapBattleUiState` | K | UI |
| 36906 | `clearBattleUiState` | K | UI |
| 35363 | `eliminateOwner` (`removedUnitCount > 0`) | K | usuwa właściciela z obu zbiorów; nie dodaje kontaktu |
| 3277 | `boot`, `setTimeout` po ukryciu nakładek | D | UI |
| 13581 | `toggleDevFogFull` | D | przełącznik dev |
| 13596 | `toggleDevRevealAllLand` | D | przełącznik dev |
| 28009 | `markExploredAndRefreshFog` (hak testowy) | D | opakowanie testowe |
| 28010 | `refreshFogNow` (hak testowy) | D | opakowanie testowe |
| 32881 | `exitGallery` | D | galeria UI |
| 32196 | `__civEmbarkDebug` (hak debugowy) | D | hak debugowy, nie ścieżka gry (wsiadanie statku: B, bez komendy) |
| 24875 | `window.__mglaSciezkaTestDebug.spawnPlayerScout` | D | hak testowy |
| 24904 | `window.__mglaSciezkaTestDebug.resetFogToCurrentlyVisible` | D | hak testowy |
| 45454 | `doStartPlaytestWalkaMapy` | D | playtest |
| 45723 | `doStartPlaytestMiastoEkonomia` | D | playtest |
| 45969 | `doStartPlaytestMapaSwiata` | D | playtest |

### 2.7 Podsumowanie

| decyzja | liczba | pozycje |
|---|---|---|
| P | 18 | 11008, 30754, 45230, 46152, 16504, 36285, 36659, 36667, 36685, 17875, 31657, 31946, 44155, 43546, 43709, 38616, 39144, 34168 |
| K | 16 | 4354, 7376, 14849, 14920, 15151, 15233, 15283, 24583, 25959, 25974, 26021, 32019, 33461, 35363, 36533, 36906 |
| B | 10 | 4393, 8172, 9361, 9380, 14025, 16134, 16576, 16808, 35290, 36486 |
| D | 12 | 3277, 13581, 13596, 28009, 28010, 32881, 32196, 24875, 24904, 45454, 45723, 45969 |
| razem | 56 | |

Zmiana względem 16a: P 16 → 18 (dodano 31946 i 43546, 38616, 39144 jako koniec tury, usunięto błędne 9361, 9380 z P, dodano 43709 jako koniec tury zamiast endActiveHumanTurn). Razem nadal 56.

## 3. Rozbieżności z dyspozycji r3 pkt 4

### 3.1 Rozbieżność (a): sprawdzenie odmowy przed odświeżeniem

Stan: `PlayableGame::declare_war` (`playable.rs`, ok. 3002-3049) sprawdza kontakt na zbiorze zapisanym w stanie (`build_war_inputs` → `read_discovered`), bez odświeżenia przed odmową. Komentarz w kodzie (r2, zarzut 7) to opisuje. Stan zgodny z webem (`main.ts:13158-13165` czyta `getDiplomaticContacts()` = zbiór z ostatniego `refreshFog`). Rozbieżność usunięta w r2, potwierdzona w tej rundzie grepem.

### 3.2 Rozbieżność (b): zapytanie o klatkę

Stan: `render_layers` (`bridge.rs:2226`) i `render_frame` (`bridge.rs:2245`) nie wołają odświeżenia kontaktów. Chwile z listy, w których web odświeża przy rysowaniu, to 44155 (koniec animacji marszu). Port ma dla niej ruch (`playable.rs:2351`). Zapytanie o klatkę nie zmienia kontaktów, a chwile z listy je pokrywają. Brakującej chwili dla tej rozbieżności nie ma.

### 3.3 Brakująca chwila: walka w fazie AI i uszkodzenia w trakcie tury (NIE DOMKNIĘTA)

Web odświeża kontakty po zdarzeniach w trakcie tury: 34168 (bitwa przychodząca w fazie AI), 38616 i 39144 (uszkodzenia jednostek gracza). Port odświeża tylko raz, na końcu `advance_turn` (`playable.rs:2978`). Różnica pojawia się tylko wtedy, gdy właściciel wszedł w widzenie gracza w środku tury (np. w walce), a przed końcem tury z widzenia zniknął. Port wtedy go nie zapisze, a web tak.

Dlaczego nie dodano odświeżenia: faza AI w porcie wykonuje się jednym wywołaniem `ai_turn_exec::run_ai_phase_session` (`playable.rs`, faza `TurnPhase::Ai`), bez punktu po poszczególnych walkach. Dodanie punktu oznacza zmianę egzekutora AI, poza zakresem tej rundy i bez testu, który by tę chwilę przypinał. Odświeżenie po każdej fazie zmieniłoby tylko przybliżenie (nie równoważność), więc nie zrobiono go pół na pół. Ograniczenie zgłoszone do decyzji orkiestratora (patrz raport główny, blokady). Wpływ oceniony jakościowo, nie zmierzony.

### 3.4 Pozostałe ograniczenia listy

- Kapitulacja 17875 jest w porcie w fazie `SIEGE_TICK`, z odświeżeniem na końcu tury. Web odświeża w chwili kapitulacji. Nieprzetestowane osobno.
- Tabela opiera się na nazwach funkcji z kontekstu linii na pinie (skrypt: najbliższy nagłówek funkcji wyżej). Dla 4393, 24875, 24904, 32196 nazwy są opisowe, bo kontekst jest anonimowy (obiekt hooków).

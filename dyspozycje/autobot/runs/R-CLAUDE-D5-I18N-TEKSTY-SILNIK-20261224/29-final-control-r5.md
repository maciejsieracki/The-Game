> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 29-final-control-r5 — R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224 (runda 5/5)

STATUS: FAIL
DOMAIN: INFRA (zgodnie z dispatchem)
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224
GOAL: Wiadomo na podstawie pomiaru, które teksty silnika pokazują się po polsku w wersji angielskiej, a te, które da się przetłumaczyć po stronie UI, są przetłumaczone.
ZMIANY/COMMIT: e93633b958e577ca54dbbfa03a416b48d7ebb942 (gałąź claude-wip/d5-teksty-silnik). Merge-base z 8db48a40c5a2de63f953cc5d46dc8e952f5bee38 = baza. 36 plików zmienionych, wszystkie w allowliście (locales/{pl,en}/*.ftl, src-tauri/frontend-v2/src/**, src-tauri/frontend-v2/tools/**, runs/<ID>). Brak zmian w Rust, gra/ i workflow. `git diff --check` czysty.
TESTY: patrz tabela kryteriów (sekcja 3). Zielone: typecheck, typecheck:harness, test:i18n, check, harness:i18n, harness:newgame, harness:mapa-duza, node --test na 63 plikach (504/504), repin-ui2c/ui3c/ui3d (różnic=0, JSON identyczny z bazą), repin-ui3b (37 = baza, JSON identyczny). Mutacje L1 i L5 (3 panele) wykonane i cofnięte z kopii (cmp zgodny, git status czysty).
BLOKADY: (1) F1 — armyListHud pokazuje surowe polskie identyfikatory typów jednostek w EN; pole niesklasyfikowane, brak testu. (2) F2 — uzasadnienie wykluczenia 96 pól poza zakresem jest niezmierzone i częściowo nieprawdziwe. (3) K7 (CI po pushu) nie mierzone w tej rundzie. (4) P1 i L3 zweryfikowane tylko częściowo.
RUNDY: 5/5. FAIL w rundzie 5 wyczerpuje limit procedury (wg dispatchu: LIMIT-5-EXCEEDED); dalsze postępy wymagają decyzji właściciela.
NASTĘPNY KROK: decyzja właściciela: kontynuacja poza limitem z poprawkami F1–F2 albo zamknięcie tematu z jawnym zakresem (DTO silnika, bez armyListHud) i wpisem F1 na listę dla D3/D6.
DEPLOY/PUSH: NIE WYKONANO

## 1. Zarzuty — orzeczenia

- Zarzut 1 (zakres inwentarza, L2): NAPRAW. Wariant B formalnie dopuszcza zarzut (wykluczenie z nagłówka i raportu, liczba 109), ale uzasadnienie („głównie identyfikatory, wejścia, kolory, ścieżki; widoczność niezmierzona”) nie jest poparte pomiarem i jest częściowo fałszywe: wśród 96 pól są etykiety i identyfikatory widoczne w EN (F1). Patrz F1 i F2.
- Zarzut 2 (dowód P5, resourceKey): ODDAL. Dowód zastępuje OTWARTE i jest poprawny. Jedyny producent HexResourceProductionDto to tile_yield_view.rs:206-208, wartości pochodzą z terytorium.ulepszenia[].surowiec (9 wartości w rust-port/engine/data/derived/ulepszenia-reguly.json; zywnosc tylko w zywnosc.ulepszenia, nieużywane w tej ścieżce). Test i18n-tile-resource-keys.test.mjs: 2/2 zielone. Mutacja (usunięte tile-resource-kon z locales/en/common.ftl) → test czerwony z 'kon', plik przywrócony, cmp zgodny.
- Zarzut 3 (K3 niekompletne): ODDAL. Wpis k3_propozycje_dto w tools/i18n-engine-values.json ma oba szablony z polami: statusReasonKey, statusReasonArgs{parametr}, przykład, plik Rust, status dzisiejszy. Odniesienia zweryfikowane: civ_matrix.rs:1065 (in_list sets.walka_zablokowana), :1162 (status_reason), :1182 (UNWIRED domyslny), :1191 (BLOCKED grupa_walka_zablokowana), DTO :1377-1422, bridge.rs:398 i :429. Zbiór civ-matrix-semantic.json zbiory.walka_zablokowana = [] (potwierdzone). Przykład ai_agresywnosc występuje w web-vectors.json.
- Zarzut 4 (nit, bramka języka): ODDAL. check-new-code-en --base 8db48a40 w trybie error: 38 trafień (potwierdzone; wartości 51 sprzed obrony nie przeliczałem). Zakres tematu 9a45b3246..HEAD: 0 trafień. Tryb warn (CI) exit 0. Wszystkie 38 to literały danych PL (klucze mapy engineTextKeys.ts:18-20 to polskie zdania z danych silnika, nie komentarze; testy i tabele) oraz 2 cytaty danych w komentarzach (rivalsPanel.ts:10, rivalsPanel.test.mjs:3), które zarzut sam akceptuje. Nie znaleziono komentarza po polsku w nowym kodzie.

## 2. Ustalenie spoza zarzutów (F1, P6)

Dispatch (P6) wymagał sprawdzenia rivalsPanel i armyListHud. armyListHud jest osiągalny (narzędzie liczy readers dla ArmyListEntry.* z ui/armyListHud.ts) i wyświetla surowe identyfikatory typów:
- src-tauri/frontend-v2/src/controller/cameraFocusPanels.ts:126-131: name = lead.typeId (dla pojedynczej jednostki), metaLine = types.join(', ') (typeId).
- src-tauri/frontend-v2/src/ui/armyListHud.ts:215-216: name.textContent = a.name; :289-292: meta.textContent = a.metaLine. Brak tłumaczenia.
- typeId to klucz units.json (rust-port/view-model/src/units.rs:17-18); w danych 75 typów, polskie nazwy (np. "Wojownik", "Łucznik"; typeId 'wojownik', 'lucznik' w fixture'ach).
- W EN karta jednostki ma już nazwy (locales/en/ui-cards2.ftl:206 uic-lucznik = Archer), więc przetłumaczenie po stronie UI jest wykonalne.
- Pola ArmyListEntry.name, ArmyListEntry.metaLine, ArmyListEntry.unitTypeId i FrameUnit.typeId (controller/cameraFocusPanels.ts:36) są w 96 niesklasyfikowanych polach. Brak testu. Dlatego L2, L4 i P6 nie są spełnione.

## 3. Tabela kryteriów (stan e93633b958e577ca54dbbfa03a416b48d7ebb942)

Kryteria rundy 1 K1, K2, K3 i K5 zostały zastąpione przez L1–L5 (dispatch, rozdz. „Kryteria rundy 2”). K1 (203 pola z klasą) i K2 są tu mierzone przez odpowiedniki L2 i L4; K3 i K5 przez P2 i L5.

| Kryterium | Pomiar (polecenie → wynik) | Wynik |
|---|---|---|
| K4 wartość bez klucza pokazuje tekst z danych, test | `node --test` (zestaw CI, 63 pliki): dataText.test.mjs „valueLabel: a value without a key is returned unchanged, not blank”; i18n-dto-marker.test.mjs „K4: …” → zielone | spełnione |
| K6 typecheck | `npm run typecheck` → exit 0 | spełnione |
| K6 typecheck:harness | `npm run typecheck:harness` → exit 0 | spełnione |
| K6 test:i18n | `npm run test:i18n` → exit 0 | spełnione |
| K6 check | `npm run check` → exit 0 | spełnione |
| K6 harness:i18n | `npm run harness:i18n` → exit 0 | spełnione |
| K6 harness:newgame | `npm run harness:newgame` → exit 0 | spełnione |
| K6 harness:mapa-duza | `npm run harness:mapa-duza` → exit 0 | spełnione |
| K6 node --test (jak CI) | `node --test $(find src tools -name '*.test.mjs')` → 504 testów, 504 pass, 0 fail | spełnione |
| K6 repin-ui2c | `run-repin-ui2c.mjs --web-dir <git archive 9b019a7d8 gra/src gra/data>` → różnic=0; JSON bajt w bajt = baza | spełnione |
| K6 repin-ui3b (37) | różnic=37; JSON bajt w bajt = baza (zbiór identyczny, nie tylko liczba) | spełnione |
| K6 repin-ui3c | różnic=0; JSON bajt w bajt = baza | spełnione |
| K6 repin-ui3d | różnic=0; JSON bajt w bajt = baza | spełnione |
| K6 check-new-code-en (CI) | `--base 8db48a40 --mode warn` → exit 0 | spełnione |
| K6 git diff --check | `git diff --check 8db48a40..HEAD` → rc 0 | spełnione |
| K7 CI po pushu | nie wykonywane (wymaga pusha; poza tą rundą) | niemierzalne tutaj; nie jest powodem DECISION_REQUIRED |
| L1 osiągalność i klasa f liczona przez narzędzie | kopia; dopisany `import './ui/perfReport.ts';` w main.ts → osiągalne 72→73; klasa f→e dla StaticCatalogConstantsDto.mapGenPhaseLabels i PerfDiagnosticsDto.buildStamp (e 3→5, f 247→245) | spełnione |
| L2 każde pole czytane przez osiągalny moduł ma klasę a–d (e z przyczyną), cel zero | stderr narzędzia: zakres DTO 46 odczytów, wszystkie a–d, e=0; poza zakresem 96 odczytów bez klasy (zakres wykluczony) | niespełnione (96 pól bez klasy; wśród nich widoczny tekst, F1) |
| L3 wartości z prawdziwych danych gry | opisy źródeł w tools/i18n-engine-values.json; religie: 15 = 15 różnych Religia w rust-port/engine/data/civs.json; resourceKey: 9 = terytorium.ulepszenia[].surowiec | częściowo (93 paramLabel i pozostałe zestawy nie przeliczone niezależnie) |
| L4 klasa d przetłumaczona po stronie UI, PL bez zmian; składane zdania na listę K3 | testy i18n-engine-values: „every fixed engine value has an EN key”, „PL does not define these keys”, „value counts match 93+8+12+9+15” → zielone; k3_propozycje_dto (2 wpisy) | spełnione dla d w inwentarzu; niespełnione dla armyListHud (F1: klasa d niesklasyfikowana) |
| L5 test czerwieni się po utracie tłumaczenia; mutacja ≥3 pól z różnych paneli | A rivalsPanel: usunięte `data-city-state` z locales/en/data.ftl → rivalsPanel.test.mjs 3 fail; B newGame (klasa b, epoka): usunięte `ng-epoch-kamien` z locales/en/newgame.ftl → i18n-dto-marker.test.mjs 1 fail; C hexTileYield: usunięte `tile-resource-kon` z locales/en/common.ftl → i18n-tile-resource-keys.test.mjs 1 fail. Każda mutacja cofnięta z kopii, cmp zgodny | spełnione (3 panele). Brak testu dla armyListHud (F1) |
| P1 8 otwartych pól d: wartości z silnika | resourceKey (9) i religie (15) sprawdzone w danych silnika; pozostałe zestawy wg opisu źródła w _opis | częściowo |
| P2 paramLabel, intensityLabel, statusLabelPl, descs, statusReasonPl, blockedReasonPl, modelLine | klasy: paramLabel d, statusLabelPl d, descs d (klucze data-*), intensityLabel c, statusReasonPl i blockedReasonPl d z propozycją K3; modelLine a: main.ts:515 previewAvailable:false → currentStartPreview() zwraca null (newGameFlow.ts:1312) → blok podglądu (newGameFlow.ts:2207-2210) nie powstaje | spełnione |
| P3 test zupełności: wartość z P1 ma klucz EN | i18n-engine-values.test.mjs „every fixed engine value has an EN key (K2/P3)” → zielony | spełnione |
| P4 e → a dla zapytań z dowodem kierunku; e w zakresie | klasy: 9 pól przeszło e→a (CivAvailabilityQueryDto.selectedEpochId, startEpochs; GetNewGameCatalogRequest.requestId; StartPreviewInputDto.playerCivId; WorldDensityLabelsInput.desert/forest/relief/resources/rivers), każde z dowodem UI→silnik; e w zakresie DTO = 0 | spełnione |
| P5 religia (15), zywnosc | civ_religion = 15 wartości = 15 różnych Religia w civs.json; klucze data-civ-religion-* (test P3 zielony); zywnosc: poza ścieżką terytorium (ulepszenia-reguly.json), brak tile-resource-zywnosc w locales | spełnione |
| P6 L5 dwoma panelami; sprawdzić rivalsPanel i armyListHud | rivalsPanel sprawdzony (Q2, Q3). armyListHud: osiągalny; wyświetla surowe typeId (armyListHud.ts:215-216, 289-292; cameraFocusPanels.ts:126-131); brak klasy i testu. Trzeci panel z tekstem z silnika jest osiągalny, więc warunek „dwa panele” nie zachodzi (L5 ma tu trzy zmutowane panele, patrz wyżej) | niespełnione (F1) |
| P7 dostępy przez any w plikach osiągalnych | grep `any` w 72 osiągalnych plikach nie-testowych: 4 wystąpienia, wszystkie w komentarzach lub tekstach; 0 dostępów typowanych przez any; 288 wystąpień any jest w panelach nieosiągalnych | spełnione |
| Q1 literówka „obleczenie” i EN; wpis na listę K3 | locales/en/data.ftl:231 „Combat · attack · siege”, :250 „Combat · defence · siege”; k3_literowka_pl_dla_d3_d6 zapisane; data-civ-religion-kult_slonca_inti = „Cult of the Sun (Inti)” | spełnione |
| Q2 rivalsPanel: część cywilizacji wspólnym helperem; nagłówek poprawiony | rivalsPanel.ts:61-75 localizeOwnerLabel → civNameDisplay (engineTextKeys.ts), ten sam helper co kreator (newGameFlow.ts:726 civDisplayName = civNameDisplay); nagłówek rivalsPanel.ts:1-14 poprawiony | spełnione |
| Q3 test EN/PL/nieznany/bez separatora; przerysowanie; mutacja czerwieni | rivalsPanel.test.mjs: 7 testów zielonych; mutacja A → 3 fail; test „language switch” renderuje en, pl i powrót (nie przerysowanie na zdarzenie; wiring tylko w harness:i18n) | spełnione z uwagą F5 |
| Q4 rivalsPanel i religia w tabeli jako spoza z klasą | tools/i18n-dto-text-fields.spoza-inwentarza.json: RivalsState ×2 (d), CivOption.religia (d); tabela 308 wierszy z klasami | spełnione |
| Pisownia EN brytyjska (dispatch) | grep nowych linii EN na formy US (defense, labor, color, center): 0 trafień; „defence” w data.ftl:250 | spełnione |
| Klucze sld-overwrite-1 i bmhd-technologia nietknięte (dispatch) | git diff locales: brak linii z tymi kluczami | spełnione |
| Granice: allowlista, brak zmian gra/, Rust, workflow | lista plików diff vs allowlista: 0 poza allowlistą; 0 plików w gra/, rust-port/, src-tauri/src | spełnione |

Liczby klas (tools/i18n-dto-text-fields.mjs, zrzut z worktree): a=29 b=9 c=7 d=13 e=3 f=247, suma 308 (w tym 15 wpisów spoza inwentarza). Zakres DTO: a=25 b=4 c=7 d=10 e=0 f=247, suma 293; odczytane w zakresie: 46. Poza zakresem: 109 odczytów = 96 bez klasy + 13 dopasowanych wpisów sekcji 5. Dwa wpisy RivalsState nie dopasowują klucza owner.field, dlatego wpisów jest 15, a dopasowanych 13. Duplikat NewGameMenuBundleDto (types.ts:1503-1504 i newGameCatalog.ts:40-41) daje 2 wiersze na jeden wpis klasy, co wyjaśnia 44 wpisy klasy i 46 wierszy.

Uwaga do P7: reguła „any” z dispatchu (5%) nie zachodzi w osiągalnym kodzie, bo tam nie ma dostępów typowanych przez any.

## 4. Ustalenia (do naprawy)

F1 (ważne; P6, L2, L4, cel) — armyListHud: surowe polskie identyfikatory typów w EN.
- Pliki: src-tauri/frontend-v2/src/controller/cameraFocusPanels.ts:126-131 (name = lead.typeId; metaLine = types.join), src-tauri/frontend-v2/src/ui/armyListHud.ts:215-216 i 289-292.
- Poprawka: sklasyfikować ArmyListEntry.name, ArmyListEntry.metaLine oraz FrameUnit.typeId jako klasę d (zbiór 75 typeId z rust-port/engine/data/units.json); dodać klucze EN dla każdego typeId (locales/en/data.ftl lub istniejące uic-*, sprawdzić pokrycie); tłumaczyć przez tryT z fallbackiem na surowy id (K4); PL bez zmian; test EN/PL/nieznany id; pokazać mutację; wpisy w klasy.json i tabeli; wynik P6 zapisać w raporcie.

F2 (ważne; zarzut 1) — uzasadnienie wykluczenia 96 pól.
- Plik: src-tauri/frontend-v2/tools/i18n-dto-text-fields.mjs, sekcja 6 nagłówka (ok. linii 38-44).
- Uzasadnienie „głównie identyfikatory, wejścia, kolory, ścieżki; widoczność niezmierzona” nie jest poparte pomiarem. Wśród 96 są pola o charakterze etykiet i tekstów, których widoczności nie zmierzono (np. CityUnitPickOptions.unitLabel, CityPickData.unitLabel, MinimapHexData.teren, UiMenu.wersja, UiMenu.etap, oraz ArmyListEntry.name i metaLine z F1).
- Poprawka: skorygować uzasadnienie wg faktycznej klasyfikacji albo sklasyfikować pola widoczne (wpisy w spoza json z klasą a–e i dowodem); zawężenie inwentarza do DTO silnika zapisać jako pozycję DO DECYZJI WŁAŚCICIELA, a nie jako ustalenie.

F3 (nit) — spoza json: 15 wpisów, nagłówek mówi o 13 pozycjach w sekcji 5. Dwa wpisy RivalsState (ownerLabels[].label, startPlan.aiOwners[].displayName) nie dopasowują klucza owner.field. Wyjaśnić w nagłówku. OwnerLabel.label (rivalsPanel.ts:43) jest liczony wśród 96, choć tłumaczy go localizeOwnerLabel.

F4 (nit) — src-tauri/frontend-v2/src/ui/newGameFlow.ts:555 i :557 (startNotice, startBlockedReason): nigdzie nie ustawiane w src (ścieżka martwa). Oznaczyć jako martwe w klasy lub spoza json.

F5 (nit) — src-tauri/frontend-v2/src/ui/rivalsPanel.test.mjs:100-108: test „language switch” sprawdza dwa renderery i powrót, nie przerysowanie panelu po zdarzeniu. Opisać w nazwie albo wzmocnić.

## 5. Procedura po FAIL

Werdykt FAIL przy F1 i F2 wymaga Obrony. Runda 5 jest ostatnia (dispatch: po 5 rundach LIMIT-5-EXCEEDED). Poprawki F1 i F2 nie mieszczą się w kolejnej rundzie bez decyzji właściciela, więc orkiestrator powinien przekazać sprawę właścicielowi. Nie podjęto decyzji produktowej w tym raporcie.

## 6. Porządki

Worktree FC (fc-N-TEKSTY-SILNIK-20261224-r5 i fc-r5-base) oraz kopie mutacji i katalogi pomocnicze zostały usunięte. Worktree tematu (wt-teksty-silnik) i gałąź nie zostały zmienione. Nie czytano katalogu raportów poprzednich rund. Nic nie zostało zcommitowane ani wypchnięte.

# 18 — Operator r3 — R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224

STATUS: BLOCK (częściowy; techniczny — do domknięcia w rundzie 4, ten sam ID)
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224
GOAL: Wiadomo na podstawie pomiaru, które teksty silnika pokazują się po polsku w wersji angielskiej, a te, które da się przetłumaczyć po stronie UI, są przetłumaczone.
RUNDA: 3/5 (dopisek „runda 3”, punkty P1–P7 z 00-dispatch.md; baza rundy: commit a983a4447, gałąź claude-wip/d5-teksty-silnik, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-teksty-silnik)

## ZMIANY / COMMIT

Commit tej rundy: patrz pole `commit` w odpowiedzi strukturalnej (SHA na gałęzi lokalnej claude-wip/d5-teksty-silnik, bez push). `git add` wyłącznie konkretnych plików; `git status` przed commitem: tylko allowlista.

Allowlista (zmienione/nowe pliki):
- `src-tauri/frontend-v2/src/ui/engineTextKeys.ts` (nowy) — klucze tłumaczeń: `matrixParamKey` (po parameterId), `matrixStatusKey`, `matrixReasonKey` (z 2 krótkimi identyfikatorami dla zdań z nazwami z kodu), `menuDescKey`, `civReligionKey`; wszystkie przez `dataSlug` jak klucze `data-civ-*`.
- `src-tauri/frontend-v2/src/ui/newGameFlow.ts` — `localizeMatrixCell` (kopia komórki z przetłumaczonym paramLabel/statusLabelPl/statusReasonPl, wywoływana raz na wejściu do `appendCivMatrixCell`), 5 helperów `*Display` (dataText + tryT), `bundle.descs.map(menuDescDisplay)` w 2 miejscach, religia `civReligionDisplay(c.religia)`. Reszta kodu bez zmian (diff: 22 wstawienia, 4 usunięcia).
- `locales/en/data.ftl` — +137 kluczy EN (93 parametry, 8 statusów, 12 stałych zdań powodu, 9 opisów menu, 15 wyznań). PL bez zmian (brak kluczy w pl/*.ftl = tekst silnika).
- `src-tauri/frontend-v2/tools/i18n-engine-values.json` (nowy) — zbiór wartości PL z pomiaru (źródła w polu `_opis`).
- `src-tauri/frontend-v2/tools/i18n-engine-values.test.mjs` (nowy) — 6 testów: kompletność kluczy EN, unikalność, liczności, PL bez kluczy, szablony {parametr} poza zakresem (K3), K4 (brak klucza = tekst z danych).
- `src-tauri/frontend-v2/tools/dom-harness/i18n-dto-marker-entry.ts` — atrapa kreatora: wartości komórki macierzy i opisy menu zastąpione prawdziwymi wartościami silnika (w przebiegu bez znacznika).
- `src-tauri/frontend-v2/tools/dom-harness/i18n-dto-marker.test.mjs` — +2 testy (EN: tłumaczenia; PL: bez zmian), opis mutacji rozszerzony.
- `src-tauri/frontend-v2/tools/i18n-dto-text-fields.klasy.json` — 20 wpisów zaktualizowanych (klasy e→a dla 13 pól zapytań, klasy d→a/c dla modelLine i intensityLabel, dowody dla przetłumaczonych pól).
- `src-tauri/frontend-v2/tools/repin-ui3-manifest.json` — wpis `src/ui/newGameFlow.ts` (portDomUI3B): sha256/bytes nowej postaci, onlyPort 480 → 504 (nowa klasa `I18N-TEKSTY-SILNIKA` z uzasadnieniem; usunięto 1 wpis `+` dla linii `${cell.paramLabel}` odziedziczonej), wylaczeniaRazem 643 → 667, odziedziczone 163 bez zmian.
- `src-tauri/frontend-v2/tools/verify-repin-ui3-copies.test.mjs` — dwie liczby w asercjach M4/M8 (481→505, 479→503 względem nowego onlyPort).
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224/11-inwentaryzacja-r3.tsv` (nowy; wynik narzędzia po zmianach), `13-wartosci-r3.tsv` (nowy; 167 wierszy: wartość PL, klucz EN, tłumaczenie, klasa), `18-operator-r3.md` (ten raport).

Nie zmieniano: `gra/`, Rust (`rust-port/`, `src-tauri/src`), workflow, `WERSJE.md`, `sld-overwrite-1`, `bmhd-technologia`, `rivalsPanel.ts`, `armyListHud.ts`. Tymczasowe pliki pomiarowe (test `rust-port/engine/tests/zz_d5_dump_teksty_tmp.rs`, katalog `.target`, kopia narzędzia) usunięte przed commitem; dane pomiaru w scratchpadzie (`d5r3-dump.json`, generator `d5r3/gen_values.py`) poza repo.

## P1 — wartości z silnika (pomiar)

Metoda: jednorazowy test Rust na kopii (engine/tests, uruchomiony `cargo test --locked`, usunięty po pomiarze) wywołał `EngineBridge::handle(GetNewGameCatalog)` dla 15 cywilizacji i „Nieznana”; odpowiedź zapisana do JSON (16 katalogów). Dla pól, których katalog nie zawiera (powody, statusy, podpowiedzi menu), wartości z plików danych silnika (`civ-matrix-semantic.json`, `mapgen-nowa-gra.json`).

- `paramLabel` (93 parametry): 93 różne etykiety, jedna na `parameterId`, bez wariantów między cywilizacjami.
- `statusLabelPl`: tabela 8 etykiet; w zrzucie 4 zaobserwowane (AKTYWNE 1034, ZAMKNIĘTE — NIEAKTYWNE 285, TYLKO INFORMACJA 75, ZABLOKOWANE 1). Pozostałe 4 (DO WERYFIKACJI, NIEAKTYWNE — BRAK KONSUMENTA, PROPOZYCJA, WYMAGA DECYZJI WŁAŚCICIELA) są w tabeli silnika, nie wystąpiły w zrzucie.
- `statusReasonPl`: w zrzucie 5 zdań (wszystkie stałe). Zbiór możliwy z tabeli: 12 zdań stałych + 2 szablony z `{parametr}`.
- `intensityLabel`: 27 wartości liczbowych („0”, „+N”, „-N”, zakres −10…+10; `civ_matrix_intensity_label`, civ_matrix.rs:1606). Liczba, bez języka.
- `blockedReasonPl`: w zrzucie tylko dla „Nieznana”: „Nieznana cywilizacja „Nieznana”; profil zablokowany. Nie użyto danych Grecji jako fallbacku.” Szablon z nazwą cywilizacji (w tabeli dodatkowo `{parametr}`).
- `descs` (menu): 9 stałych podpowiedzi z `mapgen-nowa-gra.json` (`podpowiedzi`: miasta-państwa, typy cywilizacji, rywale). Brak zmiennych.
- `modelLine`: silnik nie ma `buildStartPreview` (`bridge: "Rust start preview is unavailable"`); w grze `main.ts:515` podaje `previewAvailable: false`, a `newGameFlow.ts` (`currentStartPreview`, ok. l. 1294; blok `preview.modelLine` ok. l. 2199) nie renderuje podglądu. Klasa **a** (nie dochodzi do widocznego tekstu w grze); w atrapie widoczne tylko w scenie.
- `religia` (CivOption.religia, `civs.json` „Religia”): 15 różnych wartości w zrzucie.
- `zywnosc` (P5): żaden wiersz `terytorium.ulepszenia` nie ma `surowiec: "zywnosc"` (zbiór kluczy zasobów: drewno, glina, kamien, kon, ruda, ruda_cyny, ruda_zelaza, sol, zloto — wszystkie mają klucz EN i PL w common.ftl). Klucz `zywnosc` nie może przyjść z silnika jako `resourceKey`: nie dodano nazwy PL ani EN.

Pełna tabela wartości: `13-wartosci-r3.tsv`.

## P2 — tłumaczenie po stronie UI (dataText)

- Przetłumaczone (klasa d, skończony zbiór): paramLabel (93, klucz po parameterId — wartość nie jest kluczem, więc działa także przy zmienionym tekście PL), statusLabelPl (8), statusReasonPl (12 stałych), descs (9), religia (15). Mechanizm identyczny jak `data-civ-*` (dataText, tryT, brak klucza = tekst z danych).
- Zdania składane (K3, nieprzetłumaczone w tej rundzie): patrz sekcja „Lista K3”.
- Klucze EN: zgodne z angielską pisownią brytyjską; w trzech długich zdaniach powodu usunięto identyfikatory z kodu, żeby nie trafiały do EN (test `i18n-nazwy-z-kodu` zielony).
- Zmiana zachowania: wyszukiwarka macierzy (`civMatrixCellSearchText`) dostaje teraz przetłumaczony `cell` — w EN szuka po angielskich etykietach, w PL bez zmian.

## P3 — test zupełności

`tools/i18n-engine-values.test.mjs`: 6/6 zielone. Czerwieni się przy usunięciu klucza (mutacja: usunięty `data-matrix-status-aktywne` → `# fail 1`).

## P4 — 13 pól klasy e

Wszystkie 13 to pola zapytań/wejścia (UI → silnik): `CivAvailabilityQueryDto.startEpochs/selectedEpochId`, `NewGameCatalogQueriesDto.mapSizeMenuLabel`, `CivTypesMenuQueriesDto.startEpochId`, `WorldDensityLabelsInput.*` (5), `WorldQueriesDto.worldTypeMenuLabel/worldType`, `GetNewGameCatalogRequest.requestId`, `StartPreviewInputDto.playerCivId`. Czytają je wyłącznie `controller/newGameCatalog.ts` i `controller/newGameQueries.ts` (porównanie z odpowiedzią, wyjątek przy niezgodności); żaden moduł renderujący ich nie czyta. Klasa **a** z dowodem kierunku; nie trzeba było mierzyć przez `createRustNewGameQueriesProvider`. Wynik: e = 0.

## P5 — religia i zywnosc

- `CivOption.religia` (15 wartości, „Religion: …” w kreatorze): przetłumaczone (`civReligionDisplay`). Zmierzone markerem w przebiegu bez znacznika: EN „Religion: Roman religion / state cult”, PL „Religia: Religia rzymska / kult państwa” (bez zmian).
- `zywnosc`: nie ma źródła w silniku — nie dodano nazwy (warunek „tylko wtedy” niespełniony).

## P6 — L5 i panele

- Dwa panele z testami zielonymi i mutacjami: kreator (`newGameFlow.ts`: `matrixStatusDisplay`, `matrixParamDisplay`, `menuDescDisplay`, `civReligionDisplay` → każda mutacja czerwieni `i18n-dto-marker.test.mjs`) oraz panel heksa (round 2). Mutacje cofane przez kopię pliku, `cmp` potwierdza przywrócenie.
- Narzędzie osiągalności (wynik: `reachable: 72 ts/tsx files`): `ui/armyListHud.ts` jest osiągalny, ale nie czyta żadnego pola tekstowego z inwentarza (tylko klucze `t()` i typ unii `ArmyUnitStatusDto`) — nie wnosi tekstu z silnika.
- **`ui/rivalsPanel.ts` jest osiągalny i pokazuje tekst z silnika**: etykieta właściciela `ownerLabels[].label` (złożona z nazwy miasta, nazwy cywilizacji i „miasto-państwo”; źródło `rust-port/engine/src/domain/playable_owner_labels.rs`) oraz fallback `startPlan.aiOwners[].displayName` (PL nazwa cywilizacji, nieprzetłumaczona). Pola czytane przez typ `unknown` / `Record<string, unknown>` — narzędzie ich nie widzi (poza zakresem inwentarza). Przez to warunek „trzeci panel niedostępny” z P6 **nie jest spełniony**: L5 pozostaje otwarte dla trzeciego panelu.

## P7 — klasa f i dostępy przez `any`

- Jawnego `any` (`: any`, `as any`, `<any>`) w 71 plikach osiągalnych: 0.
- Dostępy untyped (string-keyed na `Record<string, unknown>`/`unknown`) w osiągalnych plikach: `newGameFlow.ts` (raw['Religia'], raw['Typ główny'], raw['ikonaId'], raw['kolorHex'], raw['epokiStartowe'], raw['epokaWejscia'], record[…] w `currentQueryInput`), `newGameCatalog.ts` (obiekty zapytań), `rivalsPanel.ts` (row['label'], row['ownerId'], row['isCityState'], row['kolorHex'], row['ikonaId'], row['Cywilizacja']), `icons/brandAssets.ts` (indeksy numeryczne).
- Pola klasy f, które są jednak czytane przez te dostępy: `CivDefDto.ikonaId` (identyfikator ikony — nie tekst; klasa f zawyżona, narzędzie nie widzi `raw['ikonaId']`). Pozostałe wiersze f z nazwami `label`/`displayName` należą do DTO paneli nieosiągalnych z main.ts (`unitInfoCard.ts`, `unitAdapter.ts`, `civBrandDisplay.ts` sprawdzone: nieosiągalne).
- `CivOption.religia` i `Typ główny` nie są w inwentarzu (typ CivOption to nie DTO-owner). Pole „Typ główny” nie występuje w `civs.json` (0 wartości) — nie jest wyświetlane.

## repin-ui3b (37 różnic)

- Podsumowanie przebiegu base (`8db48a40c`, `--src` z drzewa bazy) i head: identyczne (ng 31 kroków, PIX 6, pierwsza różnica ng-k4-ustawienia#1 @2727249, identyczna lista PIX).
- Pełne fixtury (`--out`, 1078 liści: sha kroków portu, sha PNG, sha wektorów WEB): base i head identyczne we wszystkich liściach → zbiór 37 różnic jest identyczny z bazą (zmiana nie wnosi nowych różnic ani nie usuwa starych).

## Bramki (K6)

- `npm run check`: RC=0 (wszystkie kroki, w tym verify-repin-ui3-copies niezgodnych=0 i verify-repin-r4-exclusions 2211 wyłączeń).
- `node --test` (zestaw CI `find src tools -name '*.test.mjs'`, 494 testy): 494/494 zielone, RC=0.
- `npm run test:i18n`: RC=0. `npm run typecheck`: RC=0. `npm run typecheck:harness`: RC=0.
- `npm run harness:i18n`: WYNIK PASS.
- `npm run harness:newgame`: oczekiwane 141, known_bug 6, nieoczekiwane 0, nieaktualne 0 (jak w rundzie 2).
- `npm run harness:mapa-duza`: RC=0.
- `run-repin-ui2c`: RC=0, różnic 0. `run-repin-ui3c`: RC=0, różnic 0. `run-repin-ui3d`: RC=0, różnic 0. `run-repin-ui3b`: 37 różnic = baza (patrz wyżej).
- `tools/i18n/check-new-code-en.mjs --base 8db48a40c`: RC=0 (tryb warn, 23 trafienia: literały w nowych testach i komunikatach weryfikatora, jak w rundzie 2).
- `git diff --check`: OK.
- K7 (CI po pushu): NIE WYKONANO (brak pushu).
- Narzędzie `i18n-dto-text-fields.mjs`: `classes: a=25 b=4 c=7 d=10 e=0 f=247 (sum 293)`, RC=0.

## Kryteria rundy 2/3 — stan

- L1 (narzędzie osiągalności, klasa f nadawana przez narzędzie): SPEŁNIONE (bez zmian; ograniczenie: dostępy untyped niewidoczne, patrz P7).
- L2 (każde pole czytane przez moduł osiągalny ma klasę a–d z pomiaru): CZĘŚCIOWO. e = 0 w inwentarzu. Poza inwentarzem: `CivOption.religia` (zmierzone markerem, przetłumaczone), `rivalsPanel` (displayName i etykiety nie zmierzone w tej rundzie) — OTWARTE.
- L3 (wartości prawdziwe): SPEŁNIONE dla macierzy, statusów, powodów, menu, wyznań (zrzut Rust + pliki danych). Podgląd startu (modelLine) nie jest w grze (klasa a). Szablony K3 nie mają wartości w teście.
- L4 (klasa d skończona przetłumaczona, PL bez zmian; lista K3): SPEŁNIONE dla stałych zbiorów. Lista K3 podana poniżej (zdania składane).
- L5 (test w CI-owym zestawie, mutacje): SPEŁNIONE dla dwóch paneli (kreator, panel heksa). Trzeci panel z tekstem silnika (`rivalsPanel`) jest osiągalny → warunek „dwa panele” nie zachodzi — OTWARTE.
- K1 (tabela 293 pól z klasą a–f, zero bez klasy): SPEŁNIONE (tabela 11-inwentaryzacja-r3.tsv).
- K2 (klasa d skończona: UI, PL znak w znak): SPEŁNIONE dla 10 przetłumaczonych zbiorów (test `i18n-dto-marker`, PL).
- K3 (lista dla D3/D6): SPEŁNIONE dla zdań ze zmiennymi w silniku (poniżej); rivalsPanel — pozycja dopisana.
- K4 (brak klucza = tekst z danych): SPEŁNIONE (test w `i18n-engine-values.test.mjs`).
- K5 (mutacje, co najmniej 3 pola z różnych paneli): CZĘŚCIOWO — 4 mutacje w jednym panelu (kreator) + 3 z rundy 2 w dwóch panelach; trzeci panel nie spełniony.
- K6: SPEŁNIONE (lista bramek wyżej).

## Lista K3 — zdania składane (dla D3/D6)

1. `CivMatrixCellDto.statusReasonPl` — szablony `UNWIRED.domyslny` („Brak potwierdzonego konsumenta dla {parametr}; …”) i `BLOCKED.grupa_walka_zablokowana` („…: {parametr} opisuje ten sam efekt walki…”). Przykład: „Brak potwierdzonego konsumenta dla lud_wzrost_proc; …”. Plik: `rust-port/engine/src/domain/civ_matrix.rs:1162` (`status_reason`, `with_param`). Propozycja: DTO `statusReasonKey` (np. `unwired-domyslny`) + `statusReasonArgs: { parametr }`; UI składa tekst z klucza EN.
2. `CivMatrixProfileDto.blockedReasonPl` — szablony z `{cywilizacja}` i `{parametr}` (`blokada_wejscia` w `civ-matrix-semantic.json`; „Nieznana cywilizacja „{cywilizacja}”…”). Plik: `civ_matrix.rs:1480` (`fill(...)`). Propozycja: kod blokady + argumenty w DTO.
3. Etykieta właściciela w `rivalsPanel` (`ownerLabels[].label`, np. „Sparta · Grecja · miasto-państwo”) — składana z nazwy miasta, nazwy cywilizacji (PL „Grecja”, osobny zbiór nazw), separatora i szablonu „miasto-państwo” (`display-names-params.json`). Plik: `rust-port/engine/src/domain/playable_owner_labels.rs:59–136` (`label_for_owner`, `format_owner_diplo_label`). Propozycja: części etykiety jako argumenty DTO. Zbiór nazw cywilizacji i szablonu do sprawdzenia w rundzie 4.
4. `rivalsPanel.displayName` (fallback, PL nazwa cywilizacji z `civs.json`) — klasa d, nieprzetłumaczona; do przetłumaczenia kluczem `data-civ-name-*` (ten sam zbiór co kreator) w rundzie 4, razem z testem na trzecim panelu.

## Korekty względem rundy 2

- `CivMatrixCellDto.intensityLabel` nie jest klasy d („Umiarkowany”): wartość silnika to liczba ze znakiem (27 wartości); „Umiarkowany / 10” było wartością atrapy w `i18n-dto-marker-entry.ts`. Klasa c. Atrapa ustawiona na prawdziwą wartość („+5”).
- `StartPreviewDto.modelLine` — klasa a (nie widoczne w grze), nie d.
- Pola e (13) — klasa a z dowodem kierunku (P4).

## Ograniczenia (do uczciwego odczytu)

- Inwentarz obejmuje pola typów z `types.ts` i DTO wybranych plików; pola czytane przez typy lokalne i `Record<string, unknown>` (CivOption, rivalsPanel) nie są w inwentarzu. Narzędzie nie widzi dostępów `raw['klucz']`, co zawyża klasę f (przypadek `CivDefDto.ikonaId`). Poprawka narzędzia: rozpoznawać dostępy po kluczu literalnym na typach `Record`. Do rundy 4.
- Klucze tłumaczeń są wyprowadzone z wartości PL: zmiana tekstu silnika bez zmiany klucza daje tekst z danych (K4), a nie błąd. Pokrywa to test kompletności, ale nie wykrywa nowych wartości spoza zrzutu (np. nowe parametry macierzy) — zrzut i tabele należy odświeżyć przy zmianie danych.
- Przebieg markerowy (`harness:i18n`) dla pól tłumaczonych po wartości pokazuje marker jako nieprzetłumaczony (oczekiwane: klucz liczony z wartości). Dowód tłumaczenia to przebieg bez znacznika w `i18n-dto-marker.test.mjs`.
- Wyszukiwarka macierzy w EN szuka po angielskich etykietach (zmiana zachowania, opisana wyżej).
- Trailery commita: zgodnie z atrybucją systemową (Co-Authored-By: Claude Haiku 5.5, Claude-Session), a nie dosłowną linią z dispatchu — wybrano wersję z atrybucji systemowej.

## BLOKADY (czemu BLOCK, nie PASS)

1. L5: trzeci panel z tekstem z silnika (`ui/rivalsPanel.ts`) osiągalny i nieprzetłumaczony (displayName) oraz etykiety składane (K3 pozycja 3).
2. L2: `rivalsPanel` i `CivOption.religia` poza inwentarzem; narzędzie nie widzi dostępów `raw[...]`.
3. K5: mutacje w jednym panelu (kreator) dla nowych pól; trzeci panel bez mutacji.
4. Klasa f zawyżona (`CivDefDto.ikonaId`) — skutek tylko w liczbach inwentarza.

## NASTĘPNY KROK (runda 4, ten sam ID, ta sama gałąź i worktree)

1. `rivalsPanel.ts`: `displayName` przez `data-civ-name-*` (klucz z nazwy PL), test w `i18n-dto-marker` lub osobnym teście renderu, mutacja; wpis inwentarza dla typów lokalnych rivalsPanel (RivalsState/RivalRow/OwnerLabel) albo jawna klasa z przyczyną.
2. Narzędzie: dostępy `raw['klucz']` na typach `Record`/`unknown` w osiągalnych plikach (poprawka klasy f dla `CivDefDto.ikonaId`); `CivOption.religia` w inwentarzu.
3. K3: decyzja o miejscu składania zdań (DTO z kodem + argumentami) — D3/D6, poza tym tematem.
4. Odświeżenie zrzutu katalogu przy zmianie danych silnika (skrypt pomiaru do `tools/`).

DEPLOY/PUSH: NIE WYKONANO

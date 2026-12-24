# 14 — Operator r2 — R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224

STATUS: BLOCK (częściowo; techniczny — do domknięcia w rundzie 3, ten sam ID)
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224
GOAL: Wiadomo na podstawie pomiaru, które teksty silnika pokazują się po polsku w wersji angielskiej, a te, które da się przetłumaczyć po stronie UI, są przetłumaczone.
RUNDA: 2/5 (dopisek „zakres rundy 2”, rozstrzygnięcia z 10-operator-r1.md)

## ZMIANY / COMMIT

Baza rundy 2: commit `527b4198b` (gałąź `claude-wip/d5-teksty-silnik`, worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-teksty-silnik`). Commit tej rundy: patrz pole `commit` w odpowiedzi strukturalnej (SHA na gałęzi lokalnej, bez push).

Allowlista (wszystko w zakresie dispatchu; `git add` konkretnych plików, bez `git add -A`):
- `src-tauri/frontend-v2/tools/i18n-dto-text-fields.mjs` — przepisane narzędzie pomiaru: osiągalność z `src/main.ts` (graf importów wartościowych, TypeScript AST), czytelnicy pól przez checker typów (nie grep), klasa `f` nadawana przez narzędzie, `--root` do mutacji.
- `src-tauri/frontend-v2/tools/i18n-dto-text-fields.klasy.json` — ręczne klasy a–e z dowodem; wpis `StaticCatalogLabelsDto.stockResourceLabels` (klasa b z rundy 1) usunięty, patrz „Korekta rundy 1”.
- `src-tauri/frontend-v2/tools/i18n-dto-text-fields.test.mjs` (nowy) — 4 testy: klasa f z osiągalności, mutacja main.ts (f→e), wpis nieaktualny = exit 1, wpis klasy f odrzucony.
- `src-tauri/frontend-v2/tools/dom-harness/i18n-dto-marker-catalog.ts`, `i18n-dto-marker-entry.ts`, `i18n-dto-marker.mjs` (nowe) — pomiar ZNACZNIKIEM: prawdziwe moduły (`ui/newGameFlow.ts`, `ui/hexTileYieldSection.ts`, `ui/icons/brandAssets.ts`), prawdziwe dane (`rust-port/engine/data/civs.json`, `e-start-params.json`, `units.json`, `buildings.json`, `terrain-improvements.json`).
- `src-tauri/frontend-v2/tools/dom-harness/i18n-dto-marker.test.mjs` (nowy) — test L5 (EN/PL, klasa b i naprawiona klasa d).
- `src-tauri/frontend-v2/src/ui/newGameFlow.ts` — jedyna zmiana produkcyjna: nazwy, style i jednostki specjalne cywilizacji (dane `civs.json`) przez `dataText` (`civDisplayName`, `civDisplayStyle`, `civDisplaySpecialUnit`) w 5 miejscach nazw, 2 stylach, 2 jednostkach, aria profilu macierzy i wierszu podsumowania. Wartość wewnętrzna zostaje PL (`p.civName`, zapytania do silnika).
- `locales/en/data.ftl` — 45 kluczy EN `data-civ-name-*`, `data-civ-style-*`, `data-civ-unit-*` (klucz = `dataSlug` wartości PL z civs.json). PL bez zmian (brak kluczy w pl/data.ftl = wartość PL).
- `src-tauri/frontend-v2/tools/repin-ui3-manifest.json` — wpis `src/ui/newGameFlow.ts` (portDomUI3B): sha256/bytes portu, `onlyPort` 467 → 480 (9 martwych linii usunięto, 22 dodano), nowa klasa `I18N-DANE-CYWILIZACJI` z uzasadnieniem. Zmiana wymagana przez `verify-repin-ui3-copies.mjs` po zmianie tekstu (manifesty są w allowliście: „manifesty zmienione tym tekstem”).
- `src-tauri/frontend-v2/tools/verify-repin-ui3-copies.test.mjs` — dwie liczby zakodowane w testach M4 i M8 (467/468/466 → 480/481/479) po zmianie liczby wpisów onlyPort.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224/11-inwentaryzacja-r2.tsv` (293 wiersze: inwentarz + klasy), `12-marker-r2.tsv` (44 pola, wynik pomiaru), `14-operator-r2.md` (ten raport).

Nie zmieniano: `gra/`, Rust, workflow, harnessów z rundy 1 poza dodaniem nowych plików, `WERSJE.md`, `sld-overwrite-1`, `bmhd-technologia`.

## L1 — narzędzie i osiągalność: SPEŁNIONE

- Osiągalność z `src/main.ts`: 71 plików ts/tsx (zgodnie z działem). Typy (`import type`) i importy wyłącznie typowe nie są przechodzone.
- Klasa `f` nadawana przez narzędzie: 247 z 293 wystąpień (żaden czytelnik osiągalny).
- Mutacja (kopia drzewa, w `main.ts` dołożony `import './ui/empireDetailPanel'`): `StaticCatalogLabelsDto.stockResourceLabels` przechodzi f → e, f 247 → 241, e 46 → 52. Ta sama mutacja jest w teście `i18n-dto-text-fields.test.mjs` (zielona).

## Korekta rundy 1 (ważne)

Klasa b dla `stockResourceLabels` z rundy 1 była błędna: jedynym czytelnikiem jest `ui/empireDetailPanel.ts`, a ten moduł nie jest osiągalny z `main.ts` (także `cityPanel/k04-stock.ts`, na którym opiera się dowód, nie jest osiągalny). Zgodnie z zasadą L1 pole ma klasę **f**. Scena harness:i18n (`stock-resource-*`) i mutanty M10–M17/M20 nadal sprawdzają ścieżkę, która nie jest w grze; nie są dowodem dla gracza. Wpis usunięto z klas.

## Rozkład klas (K1 / L2)

Źródło: `11-inwentaryzacja-r2.tsv` (narzędzie, exit 0).

| klasa | wiersze | znaczenie |
|---|---|---|
| a | 11 | nie dochodzi do widocznego tekstu (klucz, dane wyszukiwania, atrybut danych, ikony) |
| b | 4 | tłumaczenie po kluczu, widoczne po angielsku (epoka, ulepszenie i zasób heksa) |
| c | 6 | liczby i nazwy własne (zostają) |
| d | 12 | polski tekst z danych/silnika bez tłumaczenia; 4 wiersze naprawione (civ), 8 otwartych |
| e | 13 | czytane przez moduł osiągalny, nie zmierzone — **z przyczyną**: ścieżka czytnika katalogu Rust (`createNewGameCatalogReader`) nie jest objęta sceną |
| f | 247 | nadane przez narzędzie (brak czytelnika osiągalnego) |

Wiersze d/b/c/a liczą się per wystąpienie w pliku (np. `NewGameMenuBundleDto.opts` ma dwa wiersze). Read rows razem: 46.

## Pomiar znacznikiem (L2)

Metoda: scena jsdom na prawdziwym `showNewGameFlow` (kroki 1–4, EN) i `renderTileYieldSection`; jedno pole na przebieg z wartością `⟦Owner.pole⟧…`; widoczność = węzeł tekstowy / title / aria-label / placeholder. Dodatkowo przebieg bez znacznika (realne wartości) pokazuje, co po polsku trafia do EN. 44 przebiegi, wynik w `12-marker-r2.tsv`.

- visible: 20 pól (kreator 17 + heks 3); hidden: 10 (klucze, wyszukiwanie, atrybuty danych, ikony); error: 1 (`newGameDefaultPlayerCivId` — znacznik blokuje krok 3, klucz); no-scene: 13. Razem 44.
- Sceny nie wywołują czytnika katalogu Rust: dostawca zapytań w scenie jest atrapą o kształtach DTO. Dlatego 13 pól (zapytania katalogu: `WorldDensityLabelsInput.*`, `WorldQueriesDto.*`, `NewGameCatalogQueriesDto.mapSizeMenuLabel`, `CivAvailabilityQueryDto.*`, `CivTypesMenuQueriesDto.startEpochId`, `GetNewGameCatalogRequest.requestId`, `StartPreviewInputDto.playerCivId`) ma klasę e z przyczyną, a nie a. Ich pomiar wymaga sceny z pełną odpowiedzią transportu (`catalogFromResponse`).

Uwaga o wartościach: w kreatorze wartości z `civs.json`, `e-start-params.json` (domyślne cywilizacja/epoka/jakość) i `units.json` są prawdziwe. Wartości CivMatrixCellDto, CivMatrixProfileDto, StartPreviewDto i menu są ATRAPAMI (nie ma ich w plikach JSON; powstają w Rust). To narusza L3 dla tych pól; dowody dla nich opierają się na widoczności znacznika i nazwie pola (`…Pl`), nie na prawdziwej wartości.

## L4 — tłumaczenie klasy d (K2) i lista dla D3/D6 (K3)

Przetłumaczone (klasa d, skończony zbiór z `civs.json`, 15 cywilizacji):
- nazwy: Grecy→Greeks, Rzymianie→Romans, Chińczycy→Chinese, Inkowie→Incas, Zulusi→Zulu, Egipt→Egypt, Sumerowie→Sumerians, Celtowie→Celts, Germanie→Germanic tribes, Harappa→Harappa, Hetyci→Hittites, Słowianie→Slavs, Babilonia→Babylonia, Asyria→Assyria, Fenicjanie→Phoenicians;
- style i jednostki specjalne: 15 + 15 kluczy EN (tłumaczenia w `locales/en/data.ftl`).
- Wynik EN (przebieg bez znacznika): „Greeks”, „Style: offensive infantry + engineering”, „Legion (Legionary)”, „aria-label: Normal civilization parameters: Greeks”. PL: „Grecy”, „Styl: ofensywna piechota + inżynieria”, „Legion (Legionista)” — znak w znak.

Otwarte (klasa d, źródło tylko w Rust, brak skończonego zbioru w danych JSON; K2 wymaga eksportu tabel lub decyzji o miejscu tłumaczenia):
- `CivMatrixCellDto.paramLabel` (93 parametry), `intensityLabel`, `statusLabelPl`, `statusReasonPl`, `CivMatrixProfileDto.blockedReasonPl`, `NewGameMenuBundleDto.descs`, `StartPreviewDto.modelLine`.
- Klasa b, pokrycie: `HexResourceProductionDto.resourceKey` tłumaczy się tylko dla kluczy z `tile-resource-*`; `zywnosc` nie ma klucza w EN ani w PL (w grze pokazuje się surowo). Dodanie PL zmieniłoby wynik PL — nie zrobiono.

Kandydaci K3 (zdania składane — do potwierdzenia w silniku przed przypisaniem): `statusReasonPl`, `blockedReasonPl`, `modelLine`. Lista dla D3/D6: pole, przykład, plik Rust, propozycja — do uzupełnienia w rundzie 3 (wymaga odczytu `rust-port/engine` poza tą rundą).

## L5 — test w CI-owym zestawie i mutacje: CZĘŚCIOWO

- `tools/dom-harness/i18n-dto-marker.test.mjs` (3 testy, uruchamiane przez `node --test` z zestawu CI `find src tools -name '*.test.mjs'`): EN ma tłumaczenia (epoka, heks, civ), EN nie ma polskich nazw civ, PL zachowuje dane.
- Mutacje (kopia pliku, przywrócenie + `cmp`):
  - M1 — `newGameFlow.ts` `civDisplayName` zwraca PL → test „klasa d” czerwony;
  - M2 — `hexTileYieldSection.ts` `named` zwraca klucz → testy „klasa b” i „PL” czerwone;
  - M3 — `newGameFlow.ts` `epochName` zwraca id → test „klasa b” czerwony.
- Panele: 2 (kreator nowej gry, panel heksa). Wymóg „co najmniej 3 pola z różnych paneli” spełniony polami z 2 paneli; trzeci panel z tekstem osiągalny z `main.ts` nie był w zakresie (panel jednostek z tekstem — `unitInfoCard.ts` — nie jest osiągalny).

## Testy i bramki (wszystkie na drzewie po tej rundzie)

- `node --test` (zestaw CI: `find src tools -name '*.test.mjs'`): 486 testów, 486 zielonych.
- `npm run check`: RC=0 (po aktualizacji manifestu i dwóch liczb w testach M4/M8).
- `npm run test:i18n`: RC=0. `npm run typecheck`: RC=0. `npm run typecheck:harness`: RC=0.
- `npm run harness:i18n`: PASS (klucze en=4766 pl=4617; tylko en=149 w data.ftl — zamierzone; wyjątki 79/79).
- `npm run harness:newgame`: oczekiwane 141, known_bug 6, nieoczekiwane 0, nieaktualne 0 (jak w rundzie 1).
- `npm run harness:mapa-duza`: RC=0.
- `run-repin-ui2c`, `run-repin-ui3c`, `run-repin-ui3d` (z `--web-dir` = `git archive 9b019a7d8 gra/src gra/data`): RC=0, różnic 0.
- `run-repin-ui3b`: RC=1, różnic 37 — ta sama liczba co „= baza” z rundy 1 (grupa `ng`, `ng-k4-ustawienia`, PIX-ROW). Zbioru różnic nie porównywano wprost z bazą; zmiana tego tematu nie zmienia tekstów PL (test L5), a różnice są w ustawieniach kreatora, nie w nazwach cywilizacji. Nie naprawiano; do sprawdzenia wprost w rundzie 3.
- `node tools/i18n/check-new-code-en.mjs --base 8db48a40c` (po commicie, tryb warn): 23 trafienia, wszystkie to polskie literały w nowym kodzie: nazwy testów, dane fixture (`Mało`, `powód`), komunikaty weryfikatora przytaczane w testach M4/M8 (`WYŁĄCZENIA …`, `UZASADNIENIE …`). Komentarze w nowym kodzie są po angielsku; literały zostawiono (wymagane przez dane i przez komunikaty weryfikatora).
- `git diff --check`: OK.
- K7 (CI po pushu): NIE WYKONANO (brak pushu, zgodnie z dispatchem).
- `harness:i18n:mutate` nie uruchamiano w tej rundzie (nie zmieniono jego celów; zmiany produkcyjne są pokryte testem L5 i mutacjami M1–M3).

## Ograniczenia pomiaru (do uczciwego odczytu)

- Czytelnicy pól: checker typów rozwiązuje dostępy właściwości (dla `newGameFlow.ts`: 954 z 1001, czyli 95%); reszta to `any`, klucze dynamiczne i pliki bez typów (narzędzie: 0 nietypowanych plików `.mjs` w osiągalnym zbiorze). Brakujący czytelnik daje klasę f zamiast e, więc klasa f może być zawyżona przy dostępach przez `any`; to kierunek do sprawdzenia w rundzie 3.
- Marker zastępuje dostawcę Rust atrapą: pola ścieżki czytnika są e, nie a/b/c/d.
- Wyjątek `[i18n]`: znaczniki nieznane tłumaczowi dają ostrzeżenia w przebiegach znacznikowych (oczekiwane); przebiegi bez znacznika mają 0 ostrzeżeń.

## Znaleziska poza inwentarzem (do rozpatrzenia, nie w tym temacie)

- `CivOption.religia` (z `civs.json`, pole „Religia”, nie jest typem DTO) jest widoczne po polsku w EN: „Religion: Religia rzymska / kult państwa”. Kandydat K2 na kolejną rundę.
- `zywnosc` (zasób „Żywność”) nie ma `tile-resource-zywnosc` w żadnym locale — w grze pokazuje się surowy klucz.

## BLOKADY (czemu BLOCK, nie PASS)

1. L5: 2 panele zamiast 3 (wymóg „z różnych paneli”).
2. L3: wartości atrapy dla CivMatrix*, StartPreview* i menu (brak danych JSON; źródło to Rust).
3. L4/K2: 8 wierszy klasy d bez tłumaczenia (silnikowe etykiety; wymaga tabel z Rust lub decyzji o miejscu tłumaczenia — patrz NASTĘPNY KROK).
4. L2: 13 pól klasy e (scena nie uruchamia czytnika katalogu Rust) — dopuszczalne z przyczyną, ale cel „zero” nieosiągnięty.
5. K3 (lista dla D3/D6) nie jest wypełniona: wymaga odczytu `rust-port/engine` poza zakresem rundy.

## NASTĘPNY KROK

Runda 3, ten sam ID, ta sama gałąź i worktree:
1. Scena czytnika katalogu Rust dla 13 pól klasy e (fake transport z pełną odpowiedzią `catalogFromResponse`, marker przez `createRustNewGameQueriesProvider`).
2. Prawdziwe wartości dla CivMatrix*/StartPreview*/menu z tabel silnika (jeśli istnieją w `rust-port/engine/data` lub w eksporcie) albo jawna klasa e z przyczyną „brak danych JSON”.
3. Lista K3 z odczytu `rust-port/engine` (pole, przykład, plik Rust, propozycja DTO) dla `statusReasonPl`, `blockedReasonPl`, `modelLine`.
4. Trzeci panel z tekstem dla L5 (lub zapis, że takiego panelu nie ma w `main.ts`).
5. Pytanie do właściciela wyłącznie jeśli K2 dla etykiet silnika ma iść przez eksport tabel do UI (zmiana kontraktu DTO) zamiast tłumaczenia po stronie UI.

DEPLOY/PUSH: NIE WYKONANO

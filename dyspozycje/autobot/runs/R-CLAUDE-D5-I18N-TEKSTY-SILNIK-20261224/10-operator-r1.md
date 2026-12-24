# 10 — Operator r1 — R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224
GOAL: Wiadomo na podstawie pomiaru, które teksty silnika pokazują się po polsku w wersji angielskiej, a te, które da się przetłumaczyć po stronie UI, są przetłumaczone.

ZMIANY/COMMIT:
- Commit `b96c0ab96cb3902b88401f759a464e2fb6e78ed8` na gałęzi `claude-wip/d5-teksty-silnik` (worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-teksty-silnik`). Baza 8db48a40c, dispatch 4d1322a6b. Zmienione pliki (wszystkie w allowliście):
  - `src-tauri/frontend-v2/tools/i18n-dto-text-fields.mjs` (nowe, narzędzie pomiaru K1: inwentarz AST, mapa konsumentów, klasy z pliku wpisów)
  - `src-tauri/frontend-v2/tools/i18n-dto-text-fields.klasy.json` (nowe, ręczne klasy a–e z dowodem; jeden wpis: klasa b)
  - `src-tauri/frontend-v2/src/ui/dataText.test.mjs` (nowe, test K4, obok `dataText.ts`)
  - `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224/11-inwentaryzacja-r1.tsv` (wynik pomiaru, 246 wierszy)
- Brak zmian w `locales/`, w produkcyjnym `src/`, w Rust, w `gra/`, w harnessach. `git diff --check`: OK. Drzewo po commicie czyste.
- Nie wykonano: push, merge, PR, deploy. Worktree tematu nie usunięto. Cargo nie uruchamiano (brak zmian w Rust, `CARGO_TARGET_DIR` nie utworzono).
- Commit podpisany linią `Co-Authored-By: Claude Haiku 5.5` z atrybucji sesji (zamiast `Claude <noreply@anthropic.com>` z dispatchu; atrybucja sesji ma pierwszeństwo nad tekstem skryptu).

TESTY:
Pomiar PRZED (baza, src identyczne z HEAD przed zmianami):
- `npm run harness:i18n`: WYNIK PASS, czas 3,2 s wall / 2,7 s CPU. Wyjątki użyte 79 (stale 79, untranslated 0). Klucze en=4721, pl=4617, tylko en=104 (data.ftl, zamierzone). Detektor PL: wykryte 5056 z 5478 fragmentów, niewykryte 72.
- Inwentarz przed zmianą: brak narzędzia. Lista 203 pól z `15-przeglad-dto-r3.tsv` (runda UI-B) nie jest odtwarzalna metodą „AST z `src/viewmodel/types.ts`” (szczegóły w BLOKADACH).

Pomiar PO (commit b96c0ab96):
- `node tools/i18n-dto-text-fields.mjs --ranking`: 246 wystąpień pól tekstowych (234 unikalne pary owner.pole). Klasy: a=0, b=1, c=0, d=0, e=245 (suma 246).
- `node --test src/ui/dataText.test.mjs`: 4/4 pass.
- Mutacja K5 (K4): `dataText.ts` `tryT(id) ?? source` → `tryT(id) ?? ""`: testy 2 i 3 czerwone (`not ok`), reszta zielona. Plik przywrócony, `cmp` z kopią: identyczny.
- `npm run harness:i18n:mutate` (istniejący, bez zmian): 29/29 mutantów czerwonych (oczekiwane), w tym M10–M17 i M20 dla ścieżki etykiet magazynu (klasa b). Czas 2m14s.
- Bramki (wszystkie RC=0, o ile nie zaznaczono inaczej):
  - `npm run check`; `npm run test:i18n`; `npm run typecheck`; `npm run typecheck:harness`.
  - `npm run harness:i18n`: PASS, liczby identyczne jak PRZED (79 / 4721 / 4617 / 5056 z 5478).
  - `npm run harness:newgame`: RC=0, oczekiwane 141, known_bug 6, nieoczekiwane 0.
  - `npm run harness:mapa-duza`: RC=0.
  - `node --test` podzbiór (`tools/i18n-visible-text.test.mjs`, `tools/i18n-parity.test.mjs`, `src/ui/i18nValues.test.mjs`, `src/ui/dataText.test.mjs`): 25 pass, 0 fail.
  - Repin w Chromium (Playwright z `/opt/pw-browsers`, web `git archive 9b019a7d8 gra/src gra/data`): `run-repin-ui2c` RC=0 (różnic 0); `run-repin-ui3c` RC=0 (różnic 0); `run-repin-ui3d` RC=0 (różnic 0); `run-repin-ui3b` RC=1 (różnic 37, grupa `ng`, w tym `ng-k4-ustawienia`). Liczba 37 = wartość „= baza” zapisana w `R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223/18-operator-r3.md`. Wejścia harnessu (src, locales, tools/dom-harness, rust-port) są identyczne z bazą (`git diff` pusty), więc różnica nie pochodzi z tego tematu. Uwaga: ta sesja ma Chromium 159; w innym przebiegu (R-RUSTPORT-REPIN-WEB-UI-3-B-Q1, Chromium 141) ui3b dawał 0. Nie naprawiano.
  - `tools/i18n/check-new-code-en.mjs --base 8db48a40c`: 0 trafień, 2 pliki w zakresie (.mjs), 252 dodane linie.
  - Logi: `/tmp/claude-0/s/978716030049/scratchpad/k6-po/` (oraz `pre-harness-i18n.log`, `k5-mutate-i18n-panels.log` w katalogu scratchpad).

BLOKADY:
1. Harness nie zasila obiektów DTO. Dwadzieścia cztery sceny w `tools/dom-harness/i18n-panels-entry.ts` używają literałów (pięć rzutowań `as never`, jedno `as unknown as`). Jedynym polem DTO, dla którego zmierzono ścieżkę w harnessie, jest `StaticCatalogLabelsDto.stockResourceLabels` (mapa etykiet magazynu: `STOCK_LABELS_DTO` i `installStaticCatalog` w `i18n-panels-catalog.ts`). Katalog statyczny `MOCK_STATIC_CATALOG` jest instalowany w harnessie, ale inne jego pola nie były mierzone markerem. Pozostałe wystąpienia nie mają sceny, która by je zasilała, więc nie da się ich zmierzyć markerem. Pomiar markerem wymaga scen zasilanych obiektami DTO dla modułów z listy konsumentów (poniżej).
2. Inwentarz różni się od liczby 203 z dispatchu. Poprzedni spis zawiera 19 pozycji, których nie ma w AST `types.ts` (np. `BuildOptionDto.prereqChips`, `CityPanelDto.budowa`, `HexContextDto.terrain`, `StaticCatalogDto.techTerrainUnlockLabels`), a AST daje 54 wystąpienia, których nie ma w spisie (np. `HexContextDto.label`, `DiplomacyAudienceDto.label`, `ArmyStackDto.name`, zagnieżdżone elementy tablic). Obie metody wymagają decyzji o definicji pola.
3. Brak kolumny „wartość przykładowa” z dispatchu (K1). Dla pól klasy e nie wyznaczono wartości, bo nie było ścieżki pomiaru.
4. ui3b: 37 różnic (opisane w TESTY), poza tematem.

KRYTERIA (K1–K7):
- K1 — częściowo. Tabela, klasy a–e, narzędzie w `tools/` i zero pól bez klasy: spełnione. Dowód i wartość przykładowa: dowód tylko dla jednego wystąpienia (b), brak wartości przykładowych. Klasa e = 245 (99,6%) jawnie policzona. Zastrzeżenia: BLOKADY 1–3.
- K2 — nie wykonano. Bez zmierzonej klasy d nie wskazano żadnego tekstu do przetłumaczenia. Nie zgadywano.
- K3 — nie wykonano. Brak zmierzonych zdań składanych w silniku, lista dla D3/D6 jest pusta z braku pomiaru.
- K4 — spełnione. `src/ui/dataText.test.mjs`: brak tłumaczenia pokazuje tekst z danych (EN nieznany klucz, PL bez wpisu), `valueLabel` zwraca wartość bez klucza. Mutacja czerwieni testy.
- K5 — częściowo. Klasa b (`stockResourceLabels`) ma mutanty w istniejącym `harness:i18n:mutate` (M10–M17, M20, czerwone). Dla pozostałych klas brak, bo brak pomiaru.
- K6 — spełnione poza ui3b (37 różnic = baza, patrz TESTY).
- K7 — nie dotyczy w tej rundzie (brak push, brak CI).

KONSUMENCI (narzędzie `--ranking`, grep przybliżony; nazwy ogólne `id`, `label`, `name` zawyżają liczby, traktować jako wskazówkę):
newGameFlow.ts 87; diplomacyAudience.ts 70; empireDetailPanel.ts 70; hexContextTooltip.ts 65; cityPanel/k07b-p1.ts 63; diploListHud.ts 62; sciencePicker.ts 62; armyStackHud.ts 61; scienceHubHud.ts 59; unitPanelHud.ts 59 (pełna lista: opcja `--ranking`).

RUNDY: 1/5. Ostatni werdykt: brak (pierwsza runda Operatora). Decyzja wymagana: patrz niżej.

DECISION_REQUIRED — pytanie do właściciela (jedna odpowiedź wystarczy):
1. Zakres pomiaru:
   (A) zbudować sceny zasilane obiektami DTO dla modułów z listy konsumentów i wykonać pomiar markerem (GOAL zostaje, rozmiar: wiele scen, każda z fixture'em typowanym przez types.ts);
   (B) zaakceptować K1 z 245 klasami e jako wynik i zamknąć GOAL jako niezrealizowany, a pozostałe pola przenieść do nowego tematu;
   (C) zawęzić GOAL do pól z istniejącą sceną (obecnie: `stockResourceLabels`), co wymaga zmiany progu.
2. Definicja inwentarza: 246 wystąpień / 234 pary (AST, `types.ts`, łącznie z zagnieżdżonymi literałami) czy 203 z poprzedniego spisu (jak dotąd nieodtwarzalny)?

NASTĘPNY KROK: odpowiedź właściciela na pytania 1 i 2 (kanał: główny czat orkiestratora). Po odpowiedzi kolejna runda Operatora z tym samym ID (runda 2/5), bez zmiany gałęzi. Przed rundą 2 nie wykonywać K2 ani K3.

DEPLOY/PUSH: NIE WYKONANO

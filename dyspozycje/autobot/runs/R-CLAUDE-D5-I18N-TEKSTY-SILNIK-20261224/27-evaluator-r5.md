> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 27-evaluator-r5 — R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224 (runda 5/5)

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA (zgodnie z dispatchem; zmiany dotyczą warstwy UI i tekstów, bez Rust)
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224
GOAL: Ustalić pomiarem, które teksty silnika pokazują się po polsku w wersji EN, i przetłumaczyć te, które da się przetłumaczyć po stronie UI (kryteria K1–K7, L1–L5, P1–P7, Q1–Q4 z dispatchu).
ZMIANY/COMMIT: oceniany commit 9a45b3246 (claude-wip/d5-teksty-silnik), baza 8db48a40. Diff: 34 pliki, +4346/−90. Allowlista zgodna: locales/en/data.ftl, src-tauri/frontend-v2/src/{ui,controller,main.ts} (miejsca klasy d i testy obok), src-tauri/frontend-v2/tools/**, runs/. Brak zmian w Rust, gra/, locales/pl/; brak kluczy sld-overwrite-1 i bmhd-technologia; git diff --check czysto. Runda 5 zmienia tylko komentarze na angielskie, wpis K3, nazwę testu i manifest repin.

TESTY (własny świeży worktree 9a45b32, npm ci w src-tauri/frontend-v2):
- node --test (62 pliki *.test.mjs, jak CI): rc 0
- npm run check: rc 0
- npm run test:i18n, typecheck, typecheck:harness, harness:i18n, harness:newgame, harness:mapa-duza: rc 0
- harness:repin-ui2c (pin 9b019a7d8): różnic=0, rc 0 (origin/main nie pasuje do zasobów harnessu)
- harness:repin-ui3b (pin 9b019a7d8): różnic=37 = baza. Porównanie z przebiegiem na źródłach 8db48a40 (--src): te same hashe kroków, PNG i webVectorsSha256, identyczne logi. rc 1 to zachowanie projektowe (diffs≠0).
- harness:repin-ui3c: różnic=0, rc 0; harness:repin-ui3d: różnic=0, rc 0
- check-new-code-en.mjs --base 8db48a40: tryb warn (domyślny, jak w CI) rc 0; tryb error 51 trafień (ustalenie 4)
- Mutacje K5 (osobny worktree, przywrócone): (a) usunięty data-civ-name-grecy → i18n-dto-marker.test: 1 fail (klasa d, kreator); (b) usunięty data-city-state → rivalsPanel.test: 3 fail (rywale); (c) usunięty tile-improvement-farma (klasa b, hex-yield) → i18n-dto-marker.test: 1 fail.
- Narzędzie K1/L1: tools/i18n-dto-text-fields.mjs odtwarza 11-inwentaryzacja-r4.tsv bit w bit (diff 0). Klasy: a=25 b=4 c=7 d=13 (w tym 3 spoza inwentarza) e=0 f=247; suma 296.
- Niezależna osiągalność (własny skrypt na TS AST): 72 pliki ts, zgodnie z narzędziem. Zero wystąpień any w 72 osiągalnych plikach (288 trafień any siedzi w nieosiągalnych panelach).
- Tekstowy krzyżowy test klasy f: nazwy pól f szukane jako dostępy w osiągalnych plikach; trafienia sprawdzone ręcznie (improvementKeys, ikonaId, displayName, Typ, kategoria, teren, unitLabel, ...). Są to inni właściciele typów lub odczyty raw[...]; nie znaleziono odczytu pola klasy f.
- Sonda EN (tymczasowy test, usunięty): hexTileYieldSection z resourceKey drewno → "Wood"; wartości Brąz/Żelazo/Drewno pokazują się surowo, ale te wartości nie pochodzą z produkcji terytorium (patrz ustalenie 2).
- Dane: locales/en/data.ftl tylko dodaje wiersze (0 usuniętych, 0 duplikatów); locales/pl bez zmian; klucze EN dla 8 wartości statusów, 9 menu, 15 wyznań, 93 parametrów i 12 zdań są obecne.

BLOKADY: brak. Żadne ustalenie nie wymaga decyzji właściciela.
RUNDY: 5/5 (limit). Ostatni werdykt: PASS-WITH-NOTES, defenseNeeded=true. Decyzja wymagana: brak. Jeśli orkiestrator uzna ustalenia 1-3 za FAIL po limicie, zgodnie z procedurą naprawczą wynik to LIMIT-5-EXCEEDED.
NASTĘPNY KROK: Obrona r5 (ustalenia 1-3), potem Final Control; integracja po FC przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

1. [zakres inwentarza, L2] src-tauri/frontend-v2/tools/i18n-dto-text-fields.mjs:187-188. Filtr właścicieli zawęża inwentarz do typów *Dto i trzech plików DTO. Kopia narzędzia z wszystkimi nazwanymi typami w 72 osiągalnych plikach znajduje 155 pól czytanych przez osiągalny kod (w committed inwentarzu 46). 109 z nich ma klasę e (czytane, bez dowodu, bez uzasadnienia); lista spoza inwentarza ma 3 wpisy. Miejsca wyświetlania do rozstrzygnięcia: src-tauri/frontend-v2/src/ui/newGameFlow.ts:137-139 (CivOption.name/styl/superJednostka; w praktyce tłumaczone przy renderze przez civDisplay*), newGameFlow.ts:696 (EpochOption.name/flavor/badge), src/controller/foundFirstCity.ts:30 (FoundFirstCityAvailability.reason/reasonKey), src/controller/hexTileYield.ts:33 i src/ui/hexInfoPanel.ts:22 (komunikaty błędów w tile-yield-error), src/controller/languageSetting.ts:24. Dodatkowo newGameFlow.ts:617 i :1572-1574 czytają raw['Typ główny'] przez indeks unknown; klucza nie ma w rust-port/engine/data/civs.json ani gra/data/civs.json, więc ścieżka jest dziś martwa, ale niezmierzona. Moje sondy nie potwierdziły widocznego, nieprzetłumaczonego tekstu silnika wśród tych pól (etykiety mainGridExtraRows idą przez t(), etykiety SETT przez settingLabelText). Poprawka: albo rozszerzyć filtr o wszystkie nazwane typy osiągalnych plików i nadać klasy (a–d z dowodem; przy e jawne uzasadnienie), albo jawnie zapisać wykluczenie zakresu (nagłówek narzędzia i raport) z liczbą 109 i powodem, oraz dopisać do listy spoza inwentarza pola wyświetlane.

2. [dowód P5 zostawiony jako OTWARTE] src-tauri/frontend-v2/tools/i18n-dto-text-fields.klasy.json:122. Wiersz HexResourceProductionDto.resourceKey (klasa b) ma w dowodzie „pokazują się surowo; pełne pokrycie EN — OTWARTE” (zywnosc). P5 wymagał sprawdzenia, czy klucz może przyjść z silnika. Wynik: resourceKey z produkcji terytorium pochodzi z terytorium.ulepszenia[].surowiec w rust-port/engine/data/derived/ulepszenia-reguly.json (ULEPSZENIA_REGULY_JSON, rust-port/engine/src/data/derived.rs:1117; TerytoriumReguly :1310). Są 9 kluczy (drewno, kamien, glina, ruda, ruda_zelaza, ruda_cyny, sol, kon, zloto); każdy ma tile-resource-<klucz> w locales/en/common.ftl. zywnosc na tej ścieżce nie występuje. Poprawka: zastąpić „OTWARTE” tym dowodem i przypiąć zbiór testem (każda wartość surowiec z terytorium.ulepszenia ma klucz tile-resource-* w locales/en/common.ftl), tak by przyszła wartość danych nie wyciekła surowo.

3. [K3 niekompletne] src-tauri/frontend-v2/tools/i18n-dto-text-fields.klasy.json:48 (statusReasonPl). Dowód wymienia szablony UNWIRED.domyslny i BLOCKED.grupa_walka_zablokowana (rust-port/engine/src/domain/civ_matrix.rs:1162), ale nie ma propozycji zmiany DTO, której wymaga K3 (pole, przykład, plik Rust, proponowana zmiana DTO). Wpis blockedReasonPl tę propozycję ma. src-tauri/frontend-v2/tools/i18n-engine-values.json:401 (matrix_reason_szablon_k3) zawiera tylko dwa zdania PL bez propozycji. Poprawka: dopisać propozycję (kod powodu + argumenty w DTO) dla obu szablonów.

4. [nit, bramka języka, nieblokująca] tools/i18n/check-new-code-en.mjs w trybie error (domyślny to warn, jak w CI) zgłasza 51 trafień: polskie tytuły testów (src-tauri/frontend-v2/tools/i18n-engine-values.test.mjs:31,36,41,55,62; tools/verify-repin-ui3-copies.test.mjs:161,222; 10 w src/ui/rivalsPanel.test.mjs), literały danych PL (tools/dom-harness/i18n-dto-marker-entry.ts; src/ui/engineTextKeys.ts:18-20) oraz dwa komentarze cytujące polską etykietę (src/ui/rivalsPanel.ts:10, src/ui/rivalsPanel.test.mjs:3; cytaty danych akceptuje notatka rundy 5). Poprawka opcjonalna: tytuły testów po angielsku; cytaty i literały danych zostają.

## Co zweryfikowano jako spełnione
- K1/L1: tabela i narzędzie odtwarzalne; osiągalność z main.ts niezależnie potwierdzona; klasa e=0 w zdefiniowanym zakresie.
- K2: klasa d przetłumaczona przez istniejący mechanizm dataText; PL bez zmian (test dataText, locales/pl nietknięte).
- K4: test fallbacku (dataText.test.mjs, rivalsPanel.test.mjs, „label without separator”).
- K5: trzy mutacje z trzech paneli czerwienią testy.
- P3: test zupełności wartości silnika (i18n-engine-values.test.mjs) w node --test.
- Q1-Q4: literówka obleczenie → EN „siege”; kult_slonca_inti; helper civNameDisplay wspólny z kreatorem; etykieta rywali z sufiksem city-state; wpis K3 i nazwa testu z rundy 5.
- Komentarze w nowym kodzie po angielsku (poza cytatami danych PL).
- Manifest repin-ui3 zmieniony tylko przez kopie linii portu newGameFlow.ts (zgodnie z allowlistą); check przechodzi.

> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 11-evaluator-r1 — R-CLAUDE-D5-I18N-MANIFEST-2-20261223

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-MANIFEST-2-20261223
GOAL: Każda pinowana kopia z tekstami przeniesionymi do Fluent ma bramkę bajtową względem weba, a linie wyłączone z tej bramki są policzone, uzasadnione i nie mogą rosnąć po cichu.
ZMIANY/COMMIT: Oceniany commit b8866985d37f20cf4e9c4f2e3ed0a9906f7cf854 (gałąź claude-wip/d5-i18n-manifest-2). Treść zmian z bazy 5e86f9b9484c86486a0246e4ef2dfdc02740c215 pochodzi z 00fe085e0 (b8866985d dodaje tylko dopisek do 00-dispatch.md). Zmienione pliki: runs/…/00-dispatch.md, runs/…/10-operator-r1.md, src-tauri/frontend-v2/src/ui/newGameFlow.ts, tools/i18n-visible-text.allow.json, tools/repin-ui3-manifest.json, tools/verify-repin-ui3-copies.mjs. Wszystkie w allowliście. Zero zmian w gra/. Ewaluator nie zmieniał kodu ani nie commitował. Worktree ewaluatora usunięty.

## TESTY (własny pomiar w świeżym worktree, npm ci w src-tauri/frontend-v2)
- npm run typecheck: EXIT 0
- npm run check: EXIT 0 (pin 426 plików, niezgodnych=0; ui2 niezgodnych=0; ui3 niezgodnych=0; overlayDomPorts plików=14, web_sprawdzone=14, wyłączeń=287; portDomUI3B plików=5, web=5, delta=5)
- npm run test:i18n: EXIT 0
- npm run harness:i18n: PASS (wall 2297 ms, CPU 2083 ms)
- npm run harness:newgame: EXIT 0, run-repin-ui2f-baza: oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0
- node --test $(find src tools -name '*.test.mjs'): 218/218
- git diff --check b8866985d: czysto
- Mutacje M1–M4 z raportu operatora NIE powtórzone przez ewaluatora.

## WERYFIKACJA K3 i DECYZJI
- K3: newGameFlow.ts onlyPort w bazie 5e86f9b = 697 (wpisy 0 onlyWeb). W b8866985d = 467 (330 „+”, 137 „−”), onlyPortCount = 467. Potwierdzone.
- DECYZJA-2: diff 00fe085e0 względem rodzica zmienia tylko import (−1 linia, +2 linie: `import { t } from '../i18n'; // i18n-overlay` i `import { tryT } from '../i18n';`). Zmiana sha (4e72c2d8 → f64dfe62) wynika z definicji postaci po odwróceniu nakładką. Warunek dispatchu spełniony, akceptuję.
- DECYZJA-1, warunek „literały istniały przed tematem”: potwierdzone. Skaner tools/i18n-visible-text.test.mjs (ok. l.106–109) sprawdza tylko pliki z OVERLAY_MARK, a literały były w pliku przed tematem.
- Zakres: bramka overlayDomPorts ma DISJ (nie kolidują z pin-manifest / repin-ui2 / repin-ui3 files/adapters). Mechanizm WYŁĄCZENIA (onlyPortCount = liczba wpisów) jest w verify-repin-ui3-copies.mjs:322 i :383. DIFF porównuje multizbiór port−web z onlyPort co do linii i znaku. Kod wygląda poprawnie.

## K7 — klasyfikacja 29 literałów (pomiar ewaluatora, do wklejenia do raportu operatora)
Grupa (c) „widoczne po polsku w EN”: nie znaleziono żadnego literału na sprawdzonych ścieżkach.
- (b) rysowane przez tłumaczenie w chwili rysowania:
  - Niska / Średnia / Wysoka: qualityTierToLabel (src/ui/newGameFlow.ts:105–109) → mapQualityLabel (2235, 2296) → settingOptionText('map_quality', …) (2362) → klucze locales/en/data.ftl:89–91 (Low / Medium / High).
  - Normalnie: fallback `get('resources_density', 'Normalnie')` (2239–2243, 2502–2505) → settingOptionText (2384 zakres podsumowania) → data-setting-resources_density-opt-normalnie (en/data.ftl:66). Dla rivers/desert/forest/relief nie sprawdzono osobno.
  - Kontynenty: fallback w 518 i 2500 → settingOptionText('world_type') (klucz data-setting-world_type-opt-kontynenty, en/data.ftl:31).
  - Epoka Kamienia / Brazu / Zelaza (697–699, pole name): wartość wysyłana do silnika (ep.name → params.epoch, 2287). Wyświetlana przez epochName() → t('ng-epoch-*') (709–711, klucze w en/newgame.ftl:29–).
- (a) identyfikatory i wartości wewnętrzne (porównania, typy, stan):
  - latwy, normalny, trudny, brak: typ BarbariansLevel (256–282), 408–412, 1894–1904; wyświetlane przez t() (ng-level-*).
  - moc, dominacja: 261, 313, 430–438, 1862.
  - niski, normalny, wysoki, wolny: 274–281, 442–448, 1958–1990.
  - losowo: 268, 340, 923, 1606, 2204, 2725 (wartość stanu i klucz w DISTANCE_MODE_LABELS).
  - kamien, braz: 184, 697, 704, 926, 1703 (id epoki, t(ng-epoch-tech-*)).
  - brak (wartość typu, 155, 260, 294, 298, 388, 411).
  - Kontynenty w komentarzach 190, 1739.
  - Średnia w komentarzu 108 i wartości mapy.
- (a) martwe dane, bez odczytu:
  - Hartowane ostrza…, Metalurgia i pierwsze armie…, Pierwsze osady… (pole EpochOption.flavor, 697–699). Odczyt flavor idzie przez EPOCH_TEXT_KEYS (715–716 → t(keys.flavor)). Pole EpochOption.flavor nie jest czytane.
  - Sześć emoji (GEN_STATUS, 2334–2341): jedyne wystąpienie to definicja. Martwa stała, nie jest widoczna.
- Wniosek: wariant A z DECYZJI-1 jest zgodny z warunkiem dispatchu, o ile raport operatora zawiera tabelę K7 z powyższą klasyfikacją i poprawionym opisem emoji. Status DECISION_REQUIRED w 10-operator-r1.md nie jest potrzebny, bo rozstrzygnięcie już jest w dispatchu (DOPISEK).

## DEFEKTY (w zakresie tematu, defenseNeeded=true)
1. K4 — brak testu bramki wzrostu. Dispatch wymaga testu uruchamianego przez node --test. Operator sam to przyznaje („Testu jednostkowego … nie dodano”), a mutacje ręczne nie wystarczają. Poprawka: tools/verify-repin-ui3-copies.test.mjs (wykrywany przez find tools -name '*.test.mjs'), który mutuje dane w katalogu tymczasowym (linia bez wpisu, zmiana polskiego tekstu w .ftl, obcy kod za // i18n-overlay, onlyPortCount +1) i sprawdza exit ≠ 0 z nazwą pliku i liczbami. Repo nie może zostać zmienione przez test.
2. K7 — brak tabeli klasyfikacji 29 literałów z miejscem użycia (plik:linia). Opis „6 wpisów z emoji = etykiety/teksty etapów startu” jest błędny: GEN_STATUS (src/ui/newGameFlow.ts:2334–2341) jest martwy, a EpochOption.flavor (695–699) nie jest czytany. Poprawka: tabela z sekcji K7 powyżej i korekta opisu. Wpisy na martwy kod do usunięcia w osobnym temacie (zmiana src/ poza K5 nie wchodzi w ten temat).
3. K3 — 467 pozostałych linii onlyPort newGameFlow.ts nie ma klas z liczbami. Poprawka: skryptem zliczyć według klas (np. import tryT, dynamiczne klucze t(var), tryT/dataText, łamanie wierszy, adaptacje DOM, brakujące elementy), suma = 467, wynik w raporcie.
4. DECYZJA-2 / K2 — wyłączenia overlayDomPorts (tools/repin-ui3-manifest.json:2198–2200; 14 plików, 287 linii) mają tylko onlyPortCount i listę. Brak uzasadnienia na poziomie pliku i klasy z liczbami. Poprawka: pole reason per plik z klasami i liczbami sumującymi się do onlyPortCount.
5. K1 — tabela niekompletna. Podano tylko agregaty PRZED/PO, bez listy per plik z onlyPort. Brak 9 z 12 plików z t( bez znacznika i żadnego źródła weba dla nich w gra/src przy pinie 9b019a7d8 (np. src/ui/rivalsPanel.ts, src/ui/saveLoadPanel.ts, src/ui/hexInfoPanel.ts, src/controller/localizedError.ts, src/i18n/core.ts). src/main.ts opisany jako „bez 1:1 źródła weba”, a gra/src/main.ts istnieje w 9b019a7d8 (45168 linii, inny program); opis powinien to mówić wprost.

## UWAGA (pre-existing, poza poprawką w tym temacie)
6. Web renderGenStep (gra/src/ui/newGameFlow.ts @9b019a7d8) dodaje ring, element gen-status z GEN_STATUS[0] i tytuł „Generowanie świata…”. Port (src/ui/newGameFlow.ts, renderGenStep ok. 2343–2346) tego nie renderuje, a GEN_STATUS jest martwy. Różnica zachowania jest ukryta w onlyPort newGameFlow (portDomUI3B[newGameFlow], np. indeks 151, znak −). Istniało przed b8866985d. Należy oznaczyć jako różnicę zachowania do osobnego zgłoszenia, a nie zwykły powód wyłączenia.

## BLOKADY
- Brak testu K4, brak tabeli K7, brak uzasadnienia K3 i overlayDomPorts per plik, niekompletna K1 (punkty 1–5).

## RUNDY
1/5. Werdykt FAIL. Operator poprawia pod tym samym ID w rundzie 2/5.

## NASTĘPNY KROK
Operator r2: uzupełnić punkty 1–5 (test node --test, tabela K7, klasy K3, reason per plik w overlayDomPorts, tabela K1), bez podnoszenia wyłączeń i bez przeliczania sha pod bramkę. Potem Evaluator r2 i Final Control. Bez deployu i pushu.

DEPLOY/PUSH: NIE WYKONANO

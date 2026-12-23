# 16-obrona-r2 — R-CLAUDE-D5-I18N-MANIFEST-2-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-MANIFEST-2-20261223
GOAL: Każda pinowana kopia z tekstami przeniesionymi do Fluent ma bramkę bajtową względem weba, a linie wyłączone z tej bramki są policzone, uzasadnione i nie mogą rosnąć po cichu.
BAZA: e20477da36043eb4b72f90bd3a53ad8eb1d40a49 (claude-wip/d5-i18n-manifest-2), zarzuty Evaluatora r2 (15-evaluator-r2.md) pkt 1-5.
ZMIANY/COMMIT: commit tej rundy na gałęzi claude-wip/d5-i18n-manifest-2 (pełny SHA w polu `commit` wyniku). Zakres diffu (allowlista): 
- src-tauri/frontend-v2/tools/repin-ui3-manifest.json: (a) portDomUI3B[newGameFlow]: poprawione odwołania w 11 uzasadnieniach (KONTRAKT-rust-start, ADAPT-async-load-web, ADAPT-async-blad-ui, ADAPT-async-wyscig-guard, ADAPT-dto-tlumaczenie-wartosci, ADAPT-zapytanie-wejscie, BEZP-dom-helper, FORM-zapis-ta-sama-wartosc, RZ-latentny-fallback-epok, RZ-renderGenStep, TR-para-klucz-i18n); klasa RZ-migracja-legacy-kandydat (6 linii) przeklasyfikowana na NOOP-migracja-legacy-landFraction (klucz w onlyPortKlasa i onlyPortUzasadnienia). Liczby i sha bez zmian: onlyPortCount 467, onlyPort 467. (b) overlayDomPorts: klasa logika_przepisana_dto (184 linie w 13 plikach) rozbita na klasy per plik z konkretnym uzasadnieniem (klucze logika-*); suma klas per plik = onlyPortCount (287 bez zmian); dodane reason.uzasadnienia; przepisane reason.tekst (bez etykiety); dopisany overlayDomPorts.ograniczenieBramki (zarzut 5).
- src-tauri/frontend-v2/tools/verify-repin-ui3-copies.mjs: gałąź overlayDomPorts sprawdza uzasadnienie każdej klasy (≥ 40 znaków), zakazuje etykiety „pozostałość” (POZOSTA) w uzasadnieniach i w reason.tekst, a uzasadnienie klasy nieistniejącej w reason.klasy traktuje jako błąd.
- src-tauri/frontend-v2/tools/verify-repin-ui3-copies.test.mjs: testy M10 (etykieta w uzasadnieniu overlay), M11 (klasa overlay bez uzasadnienia), M12 (etykieta w reason.tekst overlay); każdy czerwieni z nazwą pliku i klasy.
- dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-MANIFEST-2-20261223/16-obrona-r2.md (ten raport).
Nie zmieniano: src/, locales/, gra/, package.json, tools/dom-harness, tools/i18n-visible-text.allow.json, WERSJE.md. Web tylko przez git show 9b019a7d8. Nie usuwano worktree. Pliki 13-final-control-r1.md i 15-evaluator-r2.md pozostają nieśledzone (cudze artefakty, nie dodawane do commita).

## ODPOWIEDZI NA ZARZUTY EVALUATORA r2

1. PRZYJMUJĘ — odwołania w uzasadnieniach newGameFlow były błędne; poprawione tekstowo, liczby i klasy bez zmian.
   Dowody (grep/sed w worktree, web = git show 9b019a7d8:gra/src/ui/newGameFlow.ts):
   - KONTRAKT-rust-start: web interfejs NewGameFlowConfig @499-507 nie ma previewAvailable ani hotSeatSupported (grep 0 trafień w web). Pola w porcie: previewAvailable @551, hotSeatSupported @553; użycie @1285, @2259, @2433 (podgląd) i @2194-2198 (hot-seat). Web cfg.onStart: @2306 `if (cfg) cfg.onStart(p);`, port @2454 `void cfg.onStart(p);`. Stare @76/@146/@148/@168 to CivOption, komentarze i nieistniejące odniesienia.
   - ADAPT-dto-tlumaczenie-wartosci: web @127 to `epochId: string;`, @134 to komentarz pola. Właściwy odpowiednik ikony info z opisem: web @1672-1673 `makeInfoIcon(s.descs[s.idx] ?? '')`; port @1775-1776 `makeInfoIcon(settingDescText(s))`.
   - BEZP-dom-helper: port @73 to `newGameQueries().civTypesMenuForMapLabel(...)`. Dodatkowe `  return n;` to port @1248 (elText); @1255 to helper el, który odpowiada web @1151 (jedyne `return n;` w web). elText @1243-1249, escHtml @1233-1241 (poprzednio @1243-1248 i @1233-1240).
   - ADAPT-zapytanie-wejscie: port @137 to `styl?: string;`. currentQueryInput @2483-2513 (poprzednio @2482-2511). Zob. pkt 2 wyżej: wystąpienia `  return {` (2 spacje): port @1830, @2277, @2497; web @1705, @2146; identyczne linie nie rozstrzygają wystąpienia, opisano to wprost.
   - TR-para-klucz-i18n: t(lbl) @2586, t(label) @1444, epochName @1507, t(DISTANCE_MODE_LABELS[mode]) @1691 (poprzednio o −1).
   Dodatkowo, przy weryfikacji poprawki znaleziono i poprawiono kolejne błędne odwołania, których zarzut nie wymieniał: ADAPT-async-load-web (port render() @2515-2565, load() @2528-2563, wywołania @2534-2536; było @2514-2545), ADAPT-async-blad-ui (catch load() @2544-2562; było @2543-2563), ADAPT-async-wyscig-guard (@2532, @2540, @2567), RZ-latentny-fallback-epok (parseEpokiStartowe web @537-546, parseEpokaWejscia @548-552), RZ-renderGenStep (port @2343-2346; było @2342-2346), FORM-zapis-ta-sama-wartosc (poprzednie pary web @119/@144/@157-158/@164-166 ↔ port @295/@339/@353-354/@360-362 nie zawierały opisanych wzorców; nowe pary zweryfikowane: web @1614 `count + ' cyw.'` ↔ port @1716 `t('ng-epoch-civ-count', …)`; web @1803 `['10 miast', …]` ↔ port @1928 `['10','15','20'].map(…t('ng-city-limit-opt'…))`; web @2280-2283 ↔ port @2408-2411; locales/pl/newgame.ftl @41 i @146; useIsolating: false w src-tauri/frontend-v2/src/i18n/core.ts:29). Wzorce `String(n) + ' …'` i `${count} cyw.` nie istnieją w pinie ani porcie i zostały usunięte z opisu.
   Sprawdzone bez zmian: siegeMapPanel (port @225-226 komentarze, @228 starveFrac; web @222), GUARD-multizbior-return (port 4 vs web 3 `    return;`), WALIDACJA-kolorHex (port @720-724), ADAPT-async-flow-port (src/main.ts:225 i :450).

2. PRZYJMUJĘ — klasa logika_przepisana_dto (184 linie, 13 plików) nie była uzasadniona; etykieta „jawna pozostałość” była samoopisem klasy resztkowej.
   Zmiany: (a) bramka overlayDomPorts (verify-repin-ui3-copies.mjs) wymaga uzasadnienia każdej klasy ≥ 40 znaków, zakazuje POZOSTA w uzasadnieniach i w reason.tekst; (b) logika_przepisana_dto rozbita na jedną klasę na plik, z konkretnym mechanizmem:
   - saveLoadDialog.ts: logika-zapisy-przez-usluge-slotow = 64
   - diplomacyDealDisplay.ts: logika-podzial-stron-dto = 44
   - unitCardStatus.ts: logika-odznaki-i-weteran-z-rust = 24
   - orderPanel.ts: logika-poziom-statusu-z-rust = 15
   - armyListHud.ts: logika-plakietka-stanu-tablica = 8
   - postBattleSummary.ts: logika-podsumowanie-z-dto = 7
   - improvementBuildConfirm.ts: logika-nazwa-lista-z-impact-dto = 6
   - unitInfoCard.ts: logika-kategoria-z-katalogu = 6
   - mapLoadingOverlay.ts: logika-stala-faz-z-katalogu = 3
   - unitInfographic.ts: logika-kategoria-z-katalogu = 3
   - victoryScreen.ts: logika-prog-dominacji-z-katalogu = 2
   - unitPanelHud.ts: logika-odznaki-z-dto = 1
   - wikiHubHud.ts: logika-wiki-z-katalogu = 1
   Suma 184; sumy per plik równe onlyPortCount (287 łącznie, bez zmian). Klasy generyczne (importy, komentarze, struktura, typy) dostały własne uzasadnienia.
   Testy: node --test tools/verify-repin-ui3-copies.test.mjs: 13/13 (M1–M9 bez zmian, M10–M12 nowe, wszystkie czerwienią z nazwą pliku i klasy). npm run check: EXIT 0.
   OGRANICZENIE (zapisane także w ograniczenieBramki): rozbicie jest na poziomie pliku z liczbą linii, nie wpisu per linia (overlayDomPorts nie ma onlyPortKlasa jak newGameFlow). Bramka pilnuje sum i etykiet, nie tego, która linia należy do której klasy. Uznane za zgodne z DECYZJA-2 (klasa z podaną liczbą linii i powodem); pełne mapowanie linia→klasa to osobny dług, nie jest częścią tej naprawy.

3. PRZYJMUJĘ — RZ-migracja-legacy-kandydat to no-op. Dowód w web: loadNewGamePrefs @432-454: migrateAdvLandFractionFromLegacy() @453, następnie bezwarunkowe syncAdvLandFromWorldType() @454. Migracja (@476-481) wywołuje sync tylko przy !landFractionCustom i percent = 20. Funkcja sync (@462-466) ustawia landFractionPercent wyłącznie z typu świata, przy !landFractionCustom, niezależnie od poprzedniej wartości, więc wynik końcowy jest identyczny. Port load() wywołuje tę samą funkcję @2536. Klasa przeklasyfikowana: NOOP-migracja-legacy-landFraction (6 linii, uzasadnienie opisuje dowód). Liczba linii RZ-* w newGameFlow: 17 → 11.

4. PRZYJMUJĘ — numeracja w uzasadnieniach newGameFlow ujednolicona do bieżącego pliku (po rozdzieleniu importu, port ma +1 od bazy od linii 54). Wszystkie odwołania przeliczone i sprawdzone sed/grep (zob. pkt 1). Uzasadnienia klasy NOOP i klasy generyczne nie zawierają numerów linii przed rozdzieleniem importu.

5. PRZYJMUJĘ (nit, bez blokady) — nie podnoszono żadnych limitów i nie przeliczano sha. Ograniczenie bramki wzrostu zapisano w overlayDomPorts.ograniczenieBramki (porównanie z zatwierdzonym poziomem bazowym nie jest wykonywane; zmiana onlyPortCount wraz z nową klasą z uzasadnieniem przechodzi zieloną bramkę). Do odnotowania w rejestrze.

## TESTY (PRZED → PO)

Uwaga: w tej rundzie nie mierzono czasów PRZED osobno; zmiany nie dotykają kodu src/ (tylko manifest, bramka i jej test), więc wyniki harnessów są porównywane po wynikach.
- npm run typecheck: EXIT 0 (bez zmian).
- npm run check: EXIT 0. verify-repin-ui3-copies: portDomUI3B plików=5 web=5 delta=5; overlayDomPorts plików=14 web=14 wyłączeń=287; pin 9b019a7d8 kopii=12 niezgodnych=0. PRZED (e20477da): EXIT 0; bramka overlay nie sprawdzała uzasadnień per klasa ani etykiety.
- npm run test:i18n: EXIT 0 (bez zmian).
- npm run harness:i18n: WYNIK PASS, EXIT 0 (bez zmian).
- npm run harness:newgame: EXIT 0; oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0 (PRZED: te same wartości wg Evaluatora r2).
- node --test tools/verify-repin-ui3-copies.test.mjs: PRZED 10/10; PO 13/13.
- node --test $(find src tools -name '*.test.mjs'): PRZED 228/228; PO 231/231 (+M10, M11, M12); fail 0, skipped 0.
- git diff --check: EXIT 0.
- git status: zmiany tylko w allowliście (manifest, verify-repin-ui3-copies.mjs i .test.mjs, runs/ tematu).

## BLOKADY / UWAGI

- Ograniczenie bramki overlay (pkt 2): podział 184 linii na klasy jest na poziomie pliku, nie per linia (zob. pkt 2 i ograniczenieBramki). Evaluator r3 może to odrzucić jako dług, jeśli wymaga mapowania linia→klasa; decyzja nie jest tutaj podejmowana.
- Klasy logika-* w overlayDomPorts opisują mechanizm na podstawie przeglądu onlyPort, nie automatycznego klasyfikatora (klasyfikator regułowy z r1 nie jest zapisany w repo).
- Atrybucja commita: dispatch podał `Co-Authored-By: Claude <noreply@anthropic.com>`, a atrybucja systemowa sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Użyto wersji systemowej wraz z linią Claude-Session. Do decyzji orchestratora.
- Bramka wzrostu nie działa w CI (poza zakresem tematu; zob. FC r1 ustalenie 1).

## RUNDY

2/5 (obrona r2). Ostatni werdykt: Evaluator r2 FAIL (pkt 1 i 2). Poprzedni: FC r1 FAIL (K3).

## NASTĘPNY KROK

Evaluator r3: ponowny pomiar bramek (verify-repin-ui3-copies, test 13/13, npm run check, node --test 231/231), weryfikacja odwołań z pkt 1 (lista powyżej), decyzja co do ograniczenia z pkt 2. Potem Final Control r2. Bez deployu i pushu.

DEPLOY/PUSH: NIE WYKONANO

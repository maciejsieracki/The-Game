# 15-evaluator-r2 — R-CLAUDE-D5-I18N-MANIFEST-2-20261223

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-MANIFEST-2-20261223
GOAL: Każda pinowana kopia z tekstami przeniesionymi do Fluent ma bramkę bajtową względem weba, a linie wyłączone z tej bramki są policzone, uzasadnione i nie mogą rosnąć po cichu.
ZMIANY/COMMIT: Evaluator nie zmieniał kodu i nie commitował. Oceniany commit e20477da36043eb4b72f90bd3a53ad8eb1d40a49 (claude-wip/d5-i18n-manifest-2), baza 5e86f9b9484c86486a0246e4ef2dfdc02740c215. Zakres diffu: 9 plików, wszystkie w allowliście: tools/repin-ui3-manifest.json, tools/verify-repin-ui3-copies.mjs, tools/verify-repin-ui3-copies.test.mjs, tools/i18n-visible-text.allow.json (tylko dopisanie 29 wpisów), znacznik w src-tauri/frontend-v2/src/ui/newGameFlow.ts (względem bazy: 1 linia importu zamieniona na 2), runs/ tematu. gra/, locales/, package.json, tools/dom-harness: 0 zmian. `git diff --check` czysto. Świeży worktree: /tmp/claude-0/s/978716030049/scratchpad/eval-I18N-MANIFEST-2-20261223-r2 (usunięty po weryfikacji).

TESTY (świeży worktree na e20477da, npm ci w src-tauri/frontend-v2):
- npm run typecheck: EXIT 0.
- npm run check: EXIT 0. verify-repin-ui3-copies: portDomUI3B plików=5, web=5, delta=5; overlayDomPorts plików=14, web=14, wyłączeń=287; pin 9b019a7d8 kopii=12, niezgodnych=0.
- npm run test:i18n: EXIT 0.
- npm run harness:i18n: WYNIK PASS, EXIT 0.
- npm run harness:newgame: EXIT 0; oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0.
- node --test $(find src tools -name '*.test.mjs'): tests 228, pass 228, fail 0, skipped 0.
- node --test tools/verify-repin-ui3-copies.test.mjs: 10/10 (kontrola + M1–M9).
- PRZED: nie mierzono osobno na 5e86f9b9 dla każdej bramki. Zmiana src/ to 1 linia importu; operator i FC r1 podają te same wyniki PRZED (226/226 wg FC r1, PO 228/228 z M8, M9).

WERYFIKACJA ZAKRESU I BYTÓW (DECYZJA-2):
- Surowy newGameFlow.ts względem bazy różni się wyłącznie importem: `import { t, tryT } from '../i18n';` → `import { t } from '../i18n'; // i18n-overlay` oraz `import { tryT } from '../i18n';`.
- pinnedBytes (tools/i18n-overlay.mjs) odwraca wyłącznie wywołania t('…') na tekst PL i linie importu. Zmiana sha256 newGameFlow (4e72c2d8… → f64dfe6214…) wynika z tego odwrócenia, nie z kodu. Nie znaleziono ukrytego kodu za znacznikiem.

K3 (newGameFlow onlyPort):
- Liczby: 697 → 467 (+445/−252 → +330/−137), onlyPortCount = 467 = liczba wpisów = liczba klas (onlyPortKlasa). Zgodne z tabelą w 12-obrona-r1.
- Klasy 122 linii LOGIKA: 109 w klasach ADAPT-*, KONTRAKT-rust-start, TR-para, FORM, BEZP, WALIDACJA, GUARD; 13 w klasach RZ-* (kandydaci). Sprawdzone: ADAPT-async-load-web (port load() @2534-2536 wywołuje ensureSelCivForEpoch, syncMapScaleOptions, syncAdvLandFromWorldType; src/main.ts:450 podaje prepareQueries; Dalej/epoka wywołują render() → load()), ADAPT-async-flow-port, ADAPT-async-blad-ui, WALIDACJA-kolorHex (web @658 wstawia kolorHex wprost, port safeKolorHex), RZ-latentny-fallback-epok (wszystkie 15 cywilizacji w gra/data/civs.json @9b019a7d8 ma niepusty epokiStartowe), RZ-renderGenStep (web @2212-2218 vs port @2342-2346).
- RZ-migracja-legacy-kandydat (do potwierdzenia wg operatora): POTWIERDZONE, brak różnicy wyniku. Web @453 migrate ustawia landFractionPercent tylko gdy !landFractionCustom i wartość = 20; web @454 syncAdvLandFromWorldType() bezwarunkowo nadpisuje tę samą wielkość (przy !custom). Port load() wywołuje syncAdvLandFromWorldType (port ok. @2537). Zalecenie: przeklasyfikować na no-op, nie na kandydata RZ.
- Multizbiór: identyczne linie (`return;`, `return {`, `syncAdvLandFromWorldType();`) są przypisywane do klas bez wskazania konkretnego wystąpienia. Akceptowalne przy class-level DECYZJI-2, ale odwołania liniowe w uzasadnieniach muszą być poprawne (pkt 1).

K7 (29 literałów): wszystkie 29 wpisów allow.json odpowiada literałom w pliku (np. 697-699, 106-108, 518, 1739, 2239-2243, 2334-2341, 2500-2506). allow.json: +29, 0 usunięć. Locales bez zmian. Grupa (c) pusta — nie podważam.

K4 (bramka wzrostu): WYŁĄCZENIA, WYŁĄCZENIA-DIFF, UZASADNIENIE działają z nazwą pliku i liczbami; M8 i M9 są w teście i przechodzą. Nit (pkt 5).

K1/K2/K5/K6: nie re-mierzone w tej rundzie poza gate'ami z tabeli TESTY; K6 potwierdzone diffem zakresu.

BLOKADY:
- Defekty tekstu w uzasadnieniach K3 (pkt 1) i pozostałość w overlayDomPorts (pkt 2). Bez zmian kodu src/ ani gra/.

ZNALEZIONE USTALENIA:

1. (important) Błędne odwołania do weba i portu w uzasadnieniach klas newGameFlow — tools/repin-ui3-manifest.json, portDomUI3B[src/ui/newGameFlow.ts].onlyPortUzasadnienia:
   a) KONTRAKT-rust-start: „cfg.previewAvailable: web @76 i @148”, „cfg.hotSeatSupported: web @146”, „web @168 `if (cfg) cfg.onStart(p);`”. W webie @9b019a7d8 nie ma ani cfg.previewAvailable, ani hotSeatSupported (grep: 0 trafień). Web @76 = `export interface CivOption {`, @146 i @168 to komentarze. Wywołanie cfg.onStart w webie jest w linii 2306. Poprawka: podać linie portu (typ NewGameFlowConfig ok. 551/553, hot-seat 2194-2198, podgląd 2259/2433, onStart 2454) i napisać, że w webie nie ma odpowiednika cfg (port-only kontrakt).
   b) ADAPT-dto-tlumaczenie-wartosci: „Web @127 i @134 to odpowiedniki ikony info i opisu”. Web @127 = `epochId: string;`, @134 = komentarz pola `Klucz silnika`. Poprawka: podać właściwe miejsca ikony info i opisu w webie albo usunąć to zdanie.
   c) BEZP-dom-helper: „Linia 73 to dodatkowe `  return n;` helpera elText”. Port @73 = `newGameQueries().civTypesMenuForMapLabel(...)`. Linie `return n;` w porcie to @1248 (elText) i @1255. Poprawka: podać @1248 lub właściwe wystąpienie.
   d) ADAPT-zapytanie-wejscie: „Linia 137 to dodatkowe `  return {`”. Port @137 = `styl?: string;`. `  return {` w porcie: @619, @1830, @2277, @2497 (currentQueryInput ok. @2484-2511 zawiera @2497). Poprawka: wskazać faktyczne wystąpienie albo napisać „nieokreślone w multizbiorze”.
   e) Numery portu w TR-para-klucz-i18n i pokrewnych są przesunięte o +1 względem obecnego pliku (rozdzielenie importu @54): t(lbl) jest @2586 (podano @2585), t(label) @1444 (podano @1443), epochName @1507 (podano @1506), t(DISTANCE_MODE_LABELS[mode]) @1691 (podano @1690). Poprawka: przeliczyć wszystkie numery w uzasadnieniach na bieżący plik (K7 już używa bieżącej numeracji).
   Ocena: klasy są merytorycznie trafne (sprawdzone pkt wyżej), ale K3 wymaga „konkretnego powodu z nazwą funkcji i numerami linii”, a kilka odwołań twierdzi coś, czego w kodzie nie ma. Poprawka wyłącznie tekstowa w manifeście; liczby i przypisania klas nie zmieniać.

2. (important) overlayDomPorts: klasa `logika_przepisana_dto` ma w 13 plikach 184 z 287 wyłączeń, a jej uzasadnienie (overlayDomPorts.files[].reason.tekst) sam opisuje jako „jawna pozostałość” (słowo „pozosta” pada 28 razy w sekcji overlayDomPorts). Dla newGameFlow tę etykietę zakazano (verify-repin-ui3-copies.mjs, gałąź UZASADNIENIE portDomUI3B, test M9), ale gałąź overlayDomPorts tego zakazu nie ma. FC r1 (ustalenie 4) oznaczył to do rozbicia w kolejnej rundzie, a r2 tego nie zrobiła. Poprawka: rozbić te 184 linie na klasy z konkretnym powodem (jak w newGameFlow) albo co najmniej dodać do bramki overlay ten sam zakaz etykiety i test M9-ekwiwalent. Sumy per plik muszą nadal równać się onlyPortCount.

3. (nit) RZ-migracja-legacy-kandydat: potwierdzone jako brak różnicy wyniku (patrz wyżej). Przeklasyfikować na no-op z powodem, żeby rejestr RZ nie zawierał fałszywej różnicy.

4. (nit) Mieszana numeracja w uzasadnieniach (przed i po rozdzieleniu importu). Sprawa jak w pkt 1e; ujednolicić na bieżący plik.

5. (nit, nie blokuje) Bramka wzrostu nie porównuje liczb wyłączeń z zatwierdzonym poziomem bazowym. Dodanie wyjątku z klasą i uzasadnieniem zieleni check, ale każda nieuzasadniona różnica port−web czerwieni z nazwą pliku i liczbami. Zgodne z DECYZJA-2; do odnotowania w rejestrze jako ograniczenie bramki.

ZMIANY WYMAGANE PRZED KOLEJNĄ RUNDĄ: pkt 1 i 2 (zmiany wyłącznie w tekstach uzasadnień lub w klasach logika_przepisana_dto oraz w bramce overlay), pkt 3 i 4 zalecane.

RUNDY: 2/5. Ostatni werdykt: Evaluator r2 FAIL (pkt 1 i 2). Poprzedni: FC r1 FAIL (K3, ustalenia 1 i 2, nadal domykane przez Obronę r2 i Evaluatora).

NASTĘPNY KROK: Obrona r2 — poprawki pkt 1 i 2 (tekst uzasadnień i/lub rozbicie klasy logika_przepisana_dto plus zakaz etykiety w bramce overlay), bez zmian src/ i gra/. Potem Evaluator r3 (ponowny pomiar bramek i odwołań), potem Final Control.

DEPLOY/PUSH: NIE WYKONANO

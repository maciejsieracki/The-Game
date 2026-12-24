STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223
GOAL: Wszystkie 55 pozycji z listy pokazują po polsku poprawną formę dla każdej liczby, a liczba na ekranie wygląda jak dotąd.
ZMIANY/COMMIT: gałąź lokalna claude-wip/d5-odmiana-reszta, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-odmiana-reszta, commit rundy 2 na bazie c6d0b70c1 (pełny SHA w polu commit odpowiedzi; `git log -1` w worktree). Nie pushowano, nie tworzono PR, nie mergowano, gra/ nietknięte.
  Wariant A (rozstrzygnięcie działu, runda 1) zrealizowany na c6d0b70c1; SHA manifestów pinów bez zmian (verify-pin-copies, verify-repin-ui2/ui3/r4: niezgodnych=0), brak repinu.
  Zmienione pliki (allowlista rozszerzona zgodnie z pkt 4 ustaleń FC):
  - src-tauri/frontend-v2/tools/i18n-overlay.mjs: rodzaj wpisu "plural" (PLURAL_ENTRIES, SELECTOR_ONLY, refsOf). Klucz plural rozwija się do webValue; argument <nazwa>Num jest pomijany tylko wtedy, gdy <nazwa> jest zwykłym argumentem, <nazwa>Num jest w locales wyłącznie selektorem i klucz ma wpis plural. Inne nieużyte argumenty nadal rzucają błąd. expandDivergence (DOM, używany przez run-repin-ui2e) pomija wpisy plural.
  - src-tauri/frontend-v2/tools/i18n-web-divergence.json: 52 nowe wpisy kind:"plural" (klucze używane w plikach z nakładką; selectors, value = znormalizowana linia locales/pl, webValue = wartość bazowa 405177390, changedWords = jawna lista słów weba, reason). 8 starych wpisów bajt w bajt nietkniętych (sprawdzone względem HEAD). Dopisano zdanie w note o rodzaju plural.
  - src-tauri/frontend-v2/tools/i18n-ticket-number.test.mjs: divergenceViolations pomija wpisy plural (sprawdzane w i18n-plural.test.mjs).
  - NOWE testy (osobne pliki, pkt 3 ustaleń): tools/i18n-plural-odmiana.test.mjs (K1, K3, K4), tools/i18n-plural.test.mjs (strażnik wpisów plural i mutacje nakładki), tools/i18n-plural-call.test.mjs (K2, skan src/ TypeScript).
  - src-tauri/frontend-v2/tools/dom-harness/expected-newgame-diffs.json: tylko dopisane wpisy (12 DOM + 1 PIX, kategoria ODMIANA_LICZEBNIKA z opisem: ng-matrix-note, 93 = few, web „wskaźników”). Stare wpisy bajt w bajt.
  - locales/pl i locales/en oraz src/ (55 kluczy, 61 wywołań, fieldPower.ts, localizedError.ts, main.ts itd.): bez zmian w tej rundzie (wejście = c6d0b70c1).
  - Bez zmian: repin-*.json, i18n-parity.exceptions.json, repin-r4-exclusions.json (licznik nie musiał się zmienić), manifesty pinów, gra/, Rust, workflow.
  - Ścieżka locales: realne pliki w korzeniu repo (locales/pl, locales/en), jak w r1.

PRZED (baza c6d0b70c1, bramki): check RC=1 (verify-repin-ui2-copies niezgodnych=17, verify-repin-r4-exclusions=3, mechanizm: „element select cannot be expanded here” w 24 plikach z nakładką); node --test 312 pass / 14 fail (te same przyczyny + testy pinów M1–M19); harness:newgame RC=1 (12 nieoczekiwanych różnic: ng-matrix-note „93 wskaźniki” vs web „93 wskaźników”). Pozostałe bramki RC=0.

TESTY (commit rundy 2, wyniki z logów w scratchpad odm-op-r2/logs/r2a):
  - typecheck RC=0; check RC=0 (verify-pin-copies niezgodnych=0; ui2=0; ui3=0; r4=0); test:i18n RC=0; harness:i18n RC=0; typecheck:harness RC=0; harness:i18n:mutate RC=0.
  - node --test wszystkich *.test.mjs (find src tools): tests 348, pass 348, fail 0.
  - harness:mapa-duza RC=0.
  - harness:newgame RC=0: oczekiwane=139, known_bug=6 (bez zmian), nieoczekiwane=0, nieaktualne=0.
  - K1 (tools/i18n-plural-odmiana.test.mjs, prawdziwy @fluent/bundle, locales/pl): 55 kluczy × 0, 1, 2, 5, 12, 21, 22, 25 i 1.5 — oczekiwane teksty wpisane ręcznie (nie wyliczane funkcją testowaną). PASS. Na BAZIE czerwone: np. dla 1 zwraca „1 miast” zamiast „1 miasto” (4 z 5 testów pliku czerwone, K3 pierwszy test zielony z założenia: zapis liczby bez zmian).
  - K4 (en, 1 i 2, 55 kluczy, ręcznie wpisane): PASS; parytet kluczy i argumentów pl/en (i18n-parity.test.mjs): PASS.
  - K3: napis liczby bez zmian: 1000, 12345 i 1.5 — port i web (webValue) zawierają String(n) jako liczbę bez separatorów; PASS.
  - K2 (tools/i18n-plural-call.test.mjs): skan wszystkich .ts w src/ (TypeScript): 0 naruszeń, 55/55 kluczy pokrytych, sprawdzono ≥55 wywołań. Mutacje (String(maxTurns) w diplomacyTradeBasket.ts; szablon; brak maxTurnsNum): czerwone. Kontrola poprawnego wywołania: zielona.
  - Strażnik wpisów plural (tools/i18n-plural.test.mjs): powód ≥40 znaków, value = locales/pl (znormalizowane), zmienne webValue = zmienne value, lista changedWords = dokładnie zmienione słowa (LCS po wszystkich kombinacjach form, renderowane prawdziwym bundle), użycie w pliku z nakładką, selektor tylko selektorem. Mutacje: zmiana innego słowa zdania („Wymiany”) → czerwone; słowo dopisane do changedWords, którego odmiana nie zmienia → czerwone; zmiana wartości w locales → czerwone; powód za krótki → czerwone; wpis bez użycia → czerwone; dodatkowy argument (unused arguments) → czerwone; Num użyty w locales także jako zwykła zmienna → czerwone (kopia locales); usunięcie wpisu (klucz z selektorem bez wpisu) → „cannot be expanded” czerwone.
  - K6 (przegląd locales/pl, grep „{ $x } litera”): poza 55 kluczami 0 błędnych odmian liczebnika; trafienia to skróty nieodmienne (jedn., rekr./szt., mieszk., os., dypl., cyw., pkt, PN, PW, P, Sz). Pozostałe błędy poza zakresem (pre-existing, nie zmieniane): edpl-z-citizenrescount-surowcow-wym kończy się „… nie ich sumy. Wiersz” (pl) i „… not their sum. The” (en) — obcięte zdanie już w bazie (pinowany tekst weba też tak kończy).
  - Repin harnessy (NIE w CI; uruchamiane bezpośrednio z --web-dir pin 9b019a7d i --png-dir; wynik RC; baza = worktree c6d0b70c1 na 405177390):
      ui2a 0/0 | ui2b 33 różnic + 2 PIX — baza identyczna (webVectorsSha256 306b363d…) | ui2c baza 15 → WIP 554 (RC=1 obie) | ui2d 15/15 (RC=1 obie; K4 numer zgłoszenia, bez zmiany) | ui2e 0/0 | ui2f raw baza 99 → WIP 118 (RC=1 obie; wrapper newgame z baseline zielony) | ui2g 0/0 | ui3a 0/0 | ui3b baza 37 → WIP 71 (RC=1 obie, PIX 6 obie) | ui3c baza 40 → WIP 44 (RC=1 obie) | ui3d baza 0 (RC=0) → WIP 88 (RC=1) — REGRESJA | ui3e 0/0.

BLOKADY:
  1. K5 (część poza CI): repin-ui2c, repin-ui3b, repin-ui3c, repin-ui3d nie mają mechanizmu oczekiwanych różnic (tylko surowe porównanie z licznikiem). Różnice wynikają z odmiany (głównie „Manpower: … Możesz zwerbować 3 pełne jednostki” — port poprawny, web „3 pełnych jednostek”, klucz hd-manpower-rekrfull-mozesz-zwerb; ui2c dodatkowo hudBar i panel). ui3d był zielony na bazie i jest czerwony po zmianie. Zarejestrowanie wymaga zmiany kodu harnessa (dodanie --expected jak run-repin-ui2f albo rozszerzenie k4Expand o wpisy plural jak run-repin-ui2e). To wykracza poza allowlistę („wyłącznie wpisy”), więc nie wykonano.
  2. K7 (dowód wizualny z Chromium dla ≥3 ekranów z liczbą 1 lub 2): NIE SPEŁNIONE. Żadna scena harnessów nie pokazuje klucza z listy z liczbą 1 ani 2: sceny mają 3 (manpower), 93 (ng-matrix-note), 20/23/45 jednostek (merge), 400 rekrutów, 10/12 itp. Scena ui3d/hud (web-PNG tylko, bez zrzutu port) i scena ui2f/k3-cyw-profil (zrzut przed: scena wyboru cywilizacji; wpis wskaźników poza kadrem) nie dokumentują zmiany. Zrzuty PNG: /tmp/claude-0/s/978716030049/scratchpad/odm-op-r2/png/base/ui2f/k3-cyw-profil-rozwiniety-port-1280x720.png (przed) i .../png/r2a/ui2f/k3-cyw-profil-rozwiniety-port-1280x720.png (po); obejrzano przed: scena wyboru cywilizacji, bez zmienionego tekstu w kadrze. Nie dopisywano scen (poza allowlistą).
  3. K8 (CI na gałęzi): NIE WYKONANO — po pushu przez dział.

RUNDY: 2/5 (decyzje właściciela wymagane, nie poprawka operatora)
NASTĘPNY KROK: decyzja właściciela: (a) mechanizm dla raw repin-komparatorów (ui2c, ui3b, ui3c, ui3d): dodać klasyfikację oczekiwanych różnic (--expected) z wpisami odmiany albo rozszerzyć DOM-expansion o wpisy plural; (b) K7: zaakceptować dowód liczbą 3 (lub dopisać sceny z liczbą 1/2 poza allowlistą); (c) po tym Evaluator, Final Control; integracja i ewentualny push tylko po osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO

UWAGI PROCESOWE:
  - Atrybucja commitu: dispatch żądał „Co-Authored-By: Claude <noreply@anthropic.com>”; systemowa instrukcja atrybucji wskazuje „Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>”. Użyto wersji systemowej (jak w r1). Do rozstrzygnięcia przez orkiestratora.
  - Trzy nowe pliki testów spoza listy allowlisty (pkt 3 ustaleń FC: „osobny plik”) oraz zmiany w i18n-overlay.mjs, i18n-web-divergence.json, i18n-ticket-number.test.mjs (pominięcie plural) i expected-newgame-diffs.json (tylko dopisane wpisy). repin-*.json i manifesty nietknięte.
  - Liczba wpisów plural = 52 (klucze używane w plikach z nakładką). Trzy klucze z listy (err-field-power-count, save-saved, session-map-summary) żyją w plikach bez nakładki i nie mają wpisu; testują je K1–K4 i K2.

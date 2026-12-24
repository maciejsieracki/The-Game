STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223
GOAL: Wszystkie pozycje z listy pokazują po polsku poprawną formę dla każdej liczby, a liczba na ekranie wygląda dokładnie tak jak dotąd.
RUNDA: 5/5 (Evaluator, ocena commita e24c82c5e0b9e377b8814ebe7d13cc8fad58760f, gałąź claude-wip/d5-odmiana-reszta)

ZMIANY/COMMIT:
  Ocenione: e24c82c5e (runda 5). Baza 405177390. Zakres względem bazy: 80 plików; gra/ = 0 plików; src-tauri/src (Rust) = 0 plików; workflow = 0 plików.
  Zmiany samej rundy 5 (e24c82c~1..e24c82c, 7 plików): empireDetailPanel.ts l.4144–4148 (`?? Number.NaN` → `?? 0` + komentarz, 4 nowe linie komentarza), repin-ui3-manifest.json (PORT DOM portDomUI3C), repin-r4-exclusions.json (951 → 955), verify-repin-r4-exclusions.test.mjs (955), raporty 22/24/26.
  Allowlista (dispatch + D4), mapowanie wszystkich 80 plików:
  - locales/pl/*.ftl, locales/en/*.ftl (korzeń repo; zgodnie z CI i testami): OK.
  - src/ui/** wywołania 55 pozycji (k03-cards, k04b-queue, k04c-kultura/wyzywienie, k04d-kultura/zycie, k05b-karty, k06b-*, k07b-p1/p2, k08d-handel, k08e-karty-a/b/magazyn, diplomacy*, empireDetailPanel, hud, newGameFlow, saveLoadPanel, techTreeView, unitRecruitCard, buildModeHud) oraz nowy wspólny pomocnik src/ui/pluralCountSelector.ts: OK.
  - src/main.ts (+1 linia: countNum dla session-map-summary, pozycja 3): OK.
  - src/controller/fieldPower.ts, localizedError.ts (typy argumentów liczbowych; err-field-power-count, pozycja 42), fieldPower.test.mjs: OK (D4).
  - tools/: i18n-overlay.mjs, i18n-web-divergence.json (wpisy kind:"plural"), i18n-ticket-number.test.mjs, repin-ui3-manifest.json, repin-r4-exclusions.json, verify-repin-r4-exclusions.test.mjs, nowe testy i18n-plural*.test.mjs, dom-harness/plural-variants(.test).mjs, run-repin-ui2c/3b/3c/3d.mjs, expected-newgame-diffs.json (tylko dopisane wpisy): OK (D4).
  - dyspozycje/.../runs/<ID>/: OK.
  Nie stwierdzono plików poza allowlistą. Nie stwierdzono zmian w gra/, Rust, workflow.
  Commit e24c82c niesie trailer „Co-Authored-By: Claude Haiku 5.5” i „Claude-Session”; patrz ustalenie 3.

TESTY (własny świeży worktree /tmp/claude-0/s/978716030049/scratchpad/eval--ODMIANA-RESZTA-20261223-r5 na e24c82c; npm ci w src-tauri/frontend-v2 RC 0; logi w /tmp/claude-0/s/978716030049/scratchpad/eval-r5-logs/):
  - node --test wszystkich 47 plików *.test.mjs (find src tools): tests 370, pass 370, fail 0, RC 0.
  - npm run check: RC 0.
  - npm run typecheck: RC 0. npm run typecheck:harness: RC 0.
  - npm run test:i18n: RC 0.
  - npm run harness:i18n: RC 0, WYNIK PASS.
  - npm run harness:i18n:mutate: RC 0 (wszystkie mutacje wykryte).
  - npm run harness:mapa-duza (Chromium): RC 0; 1062 kliknięć, 0 niezgodności, dekodowanie zgodne z pełną mapą.
  - npm run harness:newgame (Chromium): RC 0; oczekiwane 139 (ODMIANA_LICZEBNIKA 12), known_bug 6, nieoczekiwane 0, nieaktualne 0.
  - git diff --check (baza..e24c82c): RC 0.
  - Cargo: nie dotyczy (brak zmian w Rust); CARGO_TARGET_DIR nie powstał.
  - NIE powtórzono: harness:repin-ui2c/3b/3c/3d (liczby z tabeli pkt 4 raportu 26 przyjęto jako operatorskie pomiary, zgodne z D1/D2 dispatchu); pomiar „czerwone na bazie” testu K1 (raport 14 operatora r2).
  - K8 (CI na gałęzi): NIE WYKONANO (po pushu przez dział, zgodnie z dispatchem).

  Ocena kryteriów końca:
  - K1 PASS: i18n-plural-odmiana.test.mjs, prawdziwy @fluent/bundle i locales/pl, oczekiwania wpisane ręcznie, wartości 0, 1, 2, 5, 12, 21, 22, 25 i 1.5 tam, gdzie wywołanie dopuszcza ułamek. Test obejmuje 53 klucze, nie 55: dwa gainslots (kcs-gainslots…, k08e-magazyn-gainslots…) wyjęte zgodnie z W2 (przywrócone do bazy, bez wpisów plural, bez wierszy w K1). Odstępstwo udokumentowane w raporcie 22 (W2) i w komentarzu i18n-plural-call.test.mjs. Czerwień na bazie: nie powtórzona (patrz wyżej).
  - K2 PASS: i18n-plural-call.test.mjs skanuje src/ (TypeScript), 53 klucze z selektorem wyprowadzone z locales/pl, mutacje (String(n) w jednym wywołaniu, szablon, brak Num, cofnięcie pluralCountSelector) czerwone, kontrole poprawnych wywołań zielone.
  - K3 PASS: testy 1000, 12345 i 1.5 (napis liczby przed/po identyczny); pluralCountSelector zwraca napis bez zmian (src/ui/pluralCountSelector.ts:19).
  - K4 PASS: en, 1 i 2, 53 kluczy ręcznie; i18n-parity zielony.
  - K5 PASS (z notą): mechanizm kind:"plural" (D1 wariant A) w i18n-web-divergence.json, bramka harness:newgame zielona (0 nieoczekiwanych). Surowe liczby repin wg D2 nie są bramką.
  - K6 CZĘŚCIOWO (jawna pozostałość, patrz ustalenie 1): mój przegląd grep „{ $x } litera” w locales/pl nie wykrył innych błędnych form liczebnikowych w 53/55 kluczach poza wymienionymi w ustaleniu 1; pozostałe trafienia to etykiety, skróty (pkt, szt., dypl., rekr./szt., poz.) lub klucze poza listą bez selektora (np. edpl-handel-handel, etykieta źródła, zgodnie z klasą e raportu 14).
  - K7 PASS z notą (ustalenie 2): trzy miejsca przed i po: kreator nowej gry (ng-matrix-note, para z bazy), panel armii, panel pracy. Obejrzałem sam: port-panel-armia@1280x720.png (napis „Głód wojska za 2 tury”: forma poprawna) oraz port-panel-praca@1280x720.png („1 Praca → 2 Podatku”, „−2 Pracy/turę z puli”: formy poprawne). Nie oglądałem pary k3 ani wariantów 360x640.
  - K8: NIE WYKONANO (poza zakresem rundy).

  Weryfikacja dopisków (dispatch W1–W5), sprawdzone w kodzie i raportach:
  - W1: cztery wywołania skrótów (k04c-wyzywienie, k04d-zycie, k08e-karty-a, k08e-magazyn ×2) przechodzą przez pluralCountSelector; testy i18n-plural-odmiana-formatery.test.mjs na prawdziwych formaterach — zielone.
  - W2: brak diffu gainslots w locales/* i w k03-cards/k08e-magazyn poza kcs-trasy; przywrócone do bazy.
  - W3: recruitCount (hud.ts) bez NaN; countNum w main.ts:362 zostawia NaN świadomie, tekst jak na bazie; testy W3 zielone.
  - W4: tabela 55 wierszy w 22-operator-r4.md (klucz, napis, sterujące, zgodne, co zrobiono) obecna i spójna z kodem (wybrane wiersze sprawdzone).
  - W5: K1 na formaterach dla 1, 2, 5, 22, 999, 1000, 1234, 1532, 12003, 1500000 — obecne i zielone.

BLOKADY:
  1. K8 (CI na gałęzi): NIE WYKONANO (po pushu przez dział).
  2. Atrybucja commita e24c82c (ustalenie 3): DO DECYZJI ORKIESTRATORA.
  3. Pozostałość K6 (ustalenie 1): jawna w raporcie 26, nie usunięta; decyzja działu wg operatora, ale reguła odmiany dla masowych z dispatchu rozstrzyga formę dla 1.

ZARZUTY / USTALENIA (plik:linia, oczekiwana poprawka):
1. locales/pl/ui-city.ftl:181 (kcs-premiatrashandlo-handlu-aktywn) i locales/pl/ui-city3.ftl:134 (k08d-handel-premiatrashandlo-handlu-aktywn): tekst „+{ $premiaTrasHandlo } Handlu” daje dla N = 1 „+1 Handlu”. Reguła dispatchu dla rzeczownika masowego (1 → mianownik) daje „+1 Handel”; dla 2+ dopełniacz l.poj. („+5 Handlu”) jest poprawny. Wartość to Math.round(premiaTrasHandlowych) (k03-cards.ts:435, k08d-handel.ts:143), więc N = 1 jest osiągalne (raport 26 pkt 2b). Oczekiwana poprawka: w obu kluczach selektor `{ $premiaTrasHandloNum -> [one] Handel *[other] Handlu }` i w obu wywołaniach argument `premiaTrasHandloNum: Math.round(premiaTrasHandlowych)`; dopisać wiersze do testów K1/K2. Pliki mieszczą się w allowlistcie (locales/*.ftl; wywołania w plikach 55-listy). Jeśli dział świadomie przyjmuje pozostałość, wpisać ją do BLOKADY z powodem; obecnie raport ją tylko opisuje. Wada w zakresie tematu: defenseNeeded = true.
2. (nit, dowód K7) Pliki „przed” dla panelu armii i panelu pracy to zrzuty weba (pin 9b019a7d) w katalogu scratchpad/odm-op-r3/png/r3e/ui2c/, nie bazy 405177390; brak pary 360x640 dla armii. Tekst weba i bazy dla edpl-glod-wojska-za-zywnosckarencja (locales/pl/ui-empire.ftl, baza: „Głód wojska za { $zywnoscKarencjaZ } tur”) jest identyczny, więc wynik się nie zmienia. Oczekiwana poprawka (opcjonalna): jedno zdanie w raporcie z numerem linii bazy i weba albo zrzut bazowy. Nie blokuje.
3. (decyzja orkiestratora, nie wada kodu) Commit e24c82c ma „Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>” i „Claude-Session: …”. Dispatch (dopisek D5) wymaga dla nowych commitów linii bez nazwy modelu; przypomnienie o atrybucji sesji wymaga wariantu z nazwą. Konflikt zostaje do rozstrzygnięcia. Jeśli obowiązuje dispatch, poprawka to amend trailera tylko tego commita, bez przepisywania historii. Nie blokuje kodu.

RUNDY: 5/5 (ostatnia dozwolona). Ta ocena nie jest FAIL; wada z ustalenia 1 wymaga Obrony przed FC, a po kolejnym FAIL byłby LIMIT-5-EXCEEDED.
NASTĘPNY KROK: Obrona (runda 5) na ustaleniu 1 (lub jawne przyjęcie pozostałości przez dział) i decyzja orkiestratora w ustaleniu 3; potem Final Control z tym samym ID. Evaluator nie integruje i nie pushuje.
DEPLOY/PUSH: NIE WYKONANO

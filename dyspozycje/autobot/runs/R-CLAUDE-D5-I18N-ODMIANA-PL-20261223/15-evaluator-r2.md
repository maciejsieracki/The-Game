STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODMIANA-PL-20261223
GOAL: Teksty fpl-units, fpl-cities i fpl-queues mają poprawną polską odmianę dla każdej liczby, a pozostałe błędy odmiany są policzone i opisane.
ZMIANY/COMMIT: ocenany commit 542e00c12d5d8f07174f1d2d1cc24a363d08806f (gałąź claude-wip/d5-odmiana-pl, baza 1d80974c8). Pełny diff względem bazy: 9 plików, 464+/21-. Pliki kodu:
  - locales/pl/ui-values.ftl: fpl-units, fpl-cities, fpl-queues na kategorie [one] / [few] / [many] / *[other]. W allowliście (K1, K3).
  - src-tauri/frontend-v2/src/ui/formatPlOdmiana.test.mjs (nowy, 132 linie): w allowliście.
  - src-tauri/frontend-v2/src/ui/i18nValues.test.mjs: jawne odstępstwo od weba (K4), w allowliście.
  - src-tauri/frontend-v2/tools/i18n-parity.exceptions.json: usunięte 3 wpisy pl:fpl-*:numeric (K3), w allowliście.
  - src-tauri/frontend-v2/src/ui/formatPlI18n.ts: zmiana WYŁĄCZNIE w komentarzu (linie 2-5). POZA ALLOWLISTĄ: dispatch dopuszcza ten plik tylko, gdy $n nie jest liczbą. Tu $n jest liczbą (count() przekazuje n: number), więc plik nie powinien być ruszany. Patrz ustalenie 1.
  - dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-ODMIANA-PL-20261223/*.md: raporty (w zakresie).
  - gra/: zero zmian (git diff 1d80974c8..542e00c12 -- gra: 0 linii). Rust: brak zmian.
  Ocena: K1, K2, K3, K4 spełnione. K5 niekompletne (ustalenie 2). Granica allowlisty naruszona komentarzem (ustalenie 1).

WERYFIKACJA KRYTERIÓW (własny świeży worktree /tmp/claude-0/s/978716030049/scratchpad/eval-I18N-ODMIANA-PL-20261223-r2 na 542e00c12, npm ci w src-tauri/frontend-v2: 53 pakiety, rc 0):
  - K1 (kategorie CLDR pl, wyniki dla 0,1,2,4,5,11,12,14,21,22,25,101,102,112,122): PASS. Test formatPlOdmiana.test.mjs „K1” idzie przez prawdziwy formatter formatPlI18n.ts -> t() -> Fluent. Lista liczb zgodna z dispatchem co do jednej. Oracle CLDR zgodny z Intl.PluralRules('pl') dla 0..1000.
  - K2 (0..1000 względem bazy 1d80974c8): PASS. Test „K2: against the base” porównuje zbiór zmienionych liczb z zbiorem liczb błędnych w bazie. Liczba 267 na klucz zgodna z obliczeniem: w 0..999 jest 300 liczb kończących się na 2, 3, 4; odejmuję 30 z końcówką 12–14 w dziesiątkach i 2, 3, 4 (poprawne w bazie) -> 267. Kopia BASE_FTL zgodna z bazą (weryfikowane przez ponowne wycięcie z 1d80974c8 w trakcie r1).
  - K3 (wpisy pl:fpl-* usunięte, en:fpl-* bez zmian, parity zielona): PASS. tools/i18n-parity.test.mjs jest częścią node --test (289/289).
  - K4 (odstępstwo jawnie, z powodem i datą, tylko dla tych kluczy): PASS. Komentarz w i18nValues.test.mjs:26–31 (decyzja właściciela 2026-12-23, poz. 25). Zakres deviatesFromWeb = CLDR few i n > 4 — poprawny dla samples (2, 3, 4 zostają zgodne z webem).
  - K5 (lista inych błędów odmiany; >15 -> tylko lista w raporcie): CZĘŚCIOWO. Lista 48 kluczy jest poprawna co do linii (sprawdziłem wszystkie 48 cytowanych file:line względem 542e00c12 — zgodne), ale raport sam przyznaje, że nie jest wyczerpujący, a dispatch (krok 3) wymaga przeglądu wszystkich tekstów. Patrz ustalenie 2.
  - K6 (CI po pushu): NIE WYKONANO (zgodnie z dispatchem).
  - Wywołania w src/ (30 miejsc) przekazują liczby: cityListHud.ts:255–256, armyListHud.ts:193, 242, armyMergePanel.ts:201, 296, 300, cityUnitPick.ts:179, armyStackHud.ts:284, cameraFocusPanels.ts:134. Importy idą przez formatPlI18n z markerem // i18n-overlay.
  - Reguła przeciw samooszukiwaniu: mutacja wykonana przeze mnie. W locales/pl/ui-values.ftl zamieniłem [few] „jednostki” na „jednostek” (sed). formatPlOdmiana.test.mjs: rc 1, pass 2, fail 4 (not ok 2 K1, 3 K1/K2 CLDR, 4 K2 base). Plik przywrócony z kopii; cmp identyczny, git diff na locales pusty.

TESTY (świeży worktree, na 542e00c12; wyniki i rc):
  - npm run typecheck: rc 0.
  - npm run check: rc 0 (self-test, check-no-logic-imports, verify-pin-copies, verify-repin-ui2/ui3/r4).
  - npm run test:i18n: rc 0, 7/7 pass.
  - npm run harness:i18n: rc 0, WYNIK: PASS.
  - npm run harness:newgame: rc 0; run-repin-ui2f-baza: oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0.
  - node --test wszystkich 39 plików *.test.mjs w src i tools: rc 0, tests 289, pass 289, fail 0.
  - node --test formatPlOdmiana.test.mjs i18nValues.test.mjs: 13/13 pass.
  - git diff --check 1d80974c8 542e00c12: rc 0.
  - Cargo: nie uruchamiano (brak zmian w Rust), CARGO_TARGET_DIR nie powstał.
  - Natywna aplikacja Tauri: nie uruchamiana (zgodnie z dispatchem).
  - Czasy: nie mierzono czasu CPU (procedura z dispatchu dotyczy wolnych bramek; wyniki wall/user nie są dowodem zakończenia).

USTALENIA (dla Obrony, z numerem i plikiem:linia):
  1. [allowlista, nit/granica] src-tauri/frontend-v2/src/ui/formatPlI18n.ts:1–5. Zmiana tylko komentarza, poza allowlistą dispatchu (plik dopuszczony wyłącznie, gdy $n nie jest liczbą; tu $n jest liczbą). Oczekiwana poprawka: przywrócić plik do stanu 1d80974c8 (git checkout 1d80974c8 -- src-tauri/frontend-v2/src/ui/formatPlI18n.ts), a uzasadnienie przenieść do komentarza w formatPlOdmiana.test.mjs (już jest tam K1/K2) albo zostawić bez zmiany. Kod nie zmienia się w żadnym wariancie.
  2. [K5, kompletność GOAL] dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-ODMIANA-PL-20261223/14-operator-r2.md, sekcja K5 (tabele A i B, 48 kluczy, raport sam mówi „NIE wyczerpująca”). Brakujące kandydaty znalezione przeze mnie grepem na locales/pl (liczba w placeholderze, po niej rzeczownik, bez selektora):
     a) locales/pl/ui-city.ftl:100 kcs-gainslots-obywatela-t-gainpeop i locales/pl/ui-city3.ftl:508 k08e-magazyn-gainslots-obywatela-t-gainpeop: „+{ $gainSlots } obywatela/t”. Dla 1 powinno być „obywatel/t”, dla 5+ „obywateli/t”. Poprawne tylko dla 2–4.
     b) locales/pl/ui-city2.ftl:254 k06b-garnizon-borderr-pierscien-e-poza: „+{ $borderR } pierścień(e) poza zasięgiem”. Forma „(e)” zamiast odmiany; poprawnie: 1 pierścień, 2–4 pierścienie, 5+ pierścieni.
     c) locales/pl/ui-hud.ftl:61 hd-duza-liczba-ludnosc-obywateli: „Duża liczba: { $ludnosc } obywateli”. Błędne dla 1 („obywatel”) i 2–4 („obywatela”).
     d) locales/pl/ui-hud.ftl:68 hd-duza-liczba-stock-wiernych: „{ $stock } wiernych”. Błędne dla 1 i 2–4 (gen. sg. „wiernego”); do potwierdzenia językowo.
     Oczekiwana poprawka: dokończyć przegląd wszystkich linii locales/pl z placeholderem przed rzeczownikiem (także wieloliniowe wiadomości i odmiany w selektorach poza tabelą), dopisać brakujące pozycje do tabeli A albo B z kluczem, plikiem:linią, „dziś”, „poprawnie” i wywołaniem w src/, zaktualizować liczbę kandydatów, a wykluczenia uzasadnić wprost. Nie zmieniać locales/pl poza fpl-* (granica K5 z dispatchu).

NOTATKI (bez wpływu na werdykt):
  - Stopka commitów: Co-Authored-By „Claude Haiku 5.5” zamiast „Claude <noreply@anthropic.com>” z dispatchu. Zgodnie z instrukcją atrybucji sesji, do decyzji orkiestratora. Nie jest to defekt w zakresie tematu.
  - Wartości ułamkowe i ujemne: nie testowane (warunek w dispatchu). Wywołania przekazują liczniki całkowite (weryfikacja w src/). Dla ułamka Fluent wybiera *[other] („jednostki”), co jest poprawne dla pl.
  - formatPl.ts w gra/ dalej daje „22 jednostek”. Zamierzone odstępstwo (K4), gra/ nietknięte.
  - Mutacja z obrony r1 (M3, podmiana bazowego .ftl) i moja mutacja A pokazują czułość testów.

BLOKADY: brak blokad oceny. K6 wymaga pusha przez dział. Ustalenie 2 wymaga przeglądu, którego Operator nie wykonał.
RUNDY: 2/5 (Evaluator, runda 2). Brak wyjścia poza limit.
NASTĘPNY KROK: Obrona r2: usunąć zmianę poza allowlistą w formatPlI18n.ts (ustalenie 1) i dokończyć K5 (ustalenie 2), bez zmian kodu i locales poza fpl-*. Potem bramki na zmienionym commicie i Final Control r2. Bez integracji i pusha.
DEPLOY/PUSH: NIE WYKONANO

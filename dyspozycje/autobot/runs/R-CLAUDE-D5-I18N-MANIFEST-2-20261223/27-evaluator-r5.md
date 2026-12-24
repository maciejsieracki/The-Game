# 27-evaluator-r5 — R-CLAUDE-D5-I18N-MANIFEST-2-20261223

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-MANIFEST-2-20261223
GOAL: każda pinowana kopia z tekstami przeniesionymi do Fluent ma bramkę bajtową względem weba, a linie wyłączone z tej bramki są policzone, uzasadnione i nie mogą rosnąć po cichu.
ZMIANY/COMMIT: oceniany commit c8249d2a8fad71f7da4a7c4de86dfc41eb3bf96d (claude-wip/d5-i18n-manifest-2), baza 5e86f9b9484c86486a0246e4ef2dfdc02740c215. Zakres diffu: 10 plików w allowliście (tools/** z manifestami, weryfikatorami, nakładką i testami; package.json: tylko skrypt check; src/ui/newGameFlow.ts: tylko import z nakładką; runs/ tematu). Poza allowlistą: nic. Brak zmian w gra/, tools/dom-harness/, tools/i18n-panels*, locales/. git diff --check base..HEAD: rc 0. Ocena w świeżym worktree (detach c8249d2a8), usunięty na końcu. Kodu nie zmieniano, nie commitowano.

TESTY (świeży worktree, npm ci rc 0):
- npm run typecheck: rc 0
- npm run check: rc 0; verify-repin-ui3-copies: kopii 12, niezgodnych 0; overlayDomPorts 14 plików / 287 wyłączeń; verify-repin-r4-exclusions: 12 plików / 946 wyłączeń / 0 niezgodnych
- npm run test:i18n: rc 0, 7/7
- npm run harness:i18n: rc 0, WYNIK: PASS (klucze en 4707, pl 4603; użyte 4463; brak w en 0; brak w pl 0)
- npm run harness:newgame: rc 0; oczekiwane=124, known_bug=6, nieoczekiwane=0, nieaktualne=0; pageerror 0
- node --test $(find src tools -name '*.test.mjs'): tests 252, pass 252, fail 0, skipped 0
- Mutacje własne (kopia pliku, przywrócenie z kopii, po przywróceniu verify-repin-ui3-copies rc 0 i git status czysty):
  - A: linia bez wpisu dopisana do src/ui/unitRecruitCard.ts → rc 1; WYŁĄCZENIA-DIFF z nazwą pliku i liczbami (43 vs 42, rozbieżnych 1)
  - D: odziedziczoneCount armyStackHud.ts +1 w manifeście → rc 1; „odziedziczoneCount=6 ≠ wpisów 5” i „wylaczeniaRazem=6 ≠ 5”
  - C: `const evil = () => 1; // i18n-overlay` dopisane do newGameFlow.ts → rc 1; SHA z nazwą pliku i WYŁĄCZENIA-DIFF (621 vs 630)
- Niezależny pomiar port − web (pin 9b019a7d8, port = pinnedBytes): dla 5 plików portDomUI3B wielozbiór znakowany jest zgodny z ledgerem onlyPort + odziedziczone linia po linii (0 rozbieżnych linii). Liczby: armyStackHud 5 (wpisy 5); siegeMapPanel 70 (wpisy 72, 1 para skompensowana); unitRecruitCard 42 (42); newGameFlow 620 (630, 5 par); empireDetailTypes 72 (72). Zgodne z raportem operatora.

KRYTERIA:
- K2: spełnione. Drugi mechanizm tylko dla plików bez istniejącej bramki (portDomUI3B); pozostałe pliki bez zmian.
- K3: liczby przed/po zweryfikowane: onlyPort newGameFlow.ts 697 (baza 5e86f9b9) → 467 (c8249d2a8). Port − web 620 zmierzone; liczby 848 przed nakładką nie weryfikowałem. Kryterium „pozostałe linie mają powód”: NIE SPEŁNIONE dla 54 linii (ustalenie 1).
- K4: spełnione co do mechanizmu: liczby jawne, czerwień z nazwą pliku i liczbami, testy M1–M16 i r4 M1–M12 zielone, moje mutacje A, C, D zgodne z oczekiwaniem. Uzasadnienia klas odziedziczonych nie są weryfikowane przez bramkę (patrz ustalenie 1).
- K5: spełnione (bramki powyżej). Jedyna zmiana w src/: import newGameFlow.ts (hunk 3 linie); nie zmienia zachowania (typecheck, harness:newgame, harness:i18n zielone).
- K6: spełnione. Web tylko przez git show pinów; gra/ nietknięte.
- DECYZJA-2: spełnione. git diff base..HEAD dla newGameFlow.ts to wyłącznie import: `import { t, tryT }` → `import { t } … // i18n-overlay` + `import { tryT }`. Zmiana sha (4e72c2d8… → f64dfe6214…) weszła w 00fe085e0, nie w r5; porównanie f5c8b715e → c8249d2a8: brak zmian pól sha256/bytes/webSha256/onlyPortCount/pin w manifestach.
- DECYZJA-4: bramka 12 plików zielona (946 wyłączeń). Liczb per plik nie przeliczałem ręcznie.
- K1 (informacyjnie, nie zmieniane w r5): mój przybliżony przegląd (regex na t()/tryT/i18nT lub import) daje 138 plików z t(), z czego 35 bez referencji w manifestach (część to pliki pomocnicze i testy). Operator podaje 36 (dług D5-33). Różnica nie wpływa na werdykt.

USTALENIA:

1. [ważne] tools/repin-ui3-manifest.json, portDomUI3B → src/ui/newGameFlow.ts, klasa odziedziczona IMP-dto-zamiast-game (110 wpisów). 54 wpisy ze znakiem „+” to kod portu, nie importy. Przykłady w src/ui/newGameFlow.ts (linie w źródle): 59–64 (`const DEFAULT_… = staticCatalog().constants…`, `type LandFractionPercent`), 66–68 (`type GameData`, `function loadGameData()`), 71–85 (adaptery `const … = (…) => newGameQueries().…`), 88–94, 98–108, 113–114, 121–127 (funkcje `bundledMapQualityFromLabel` itd.), oraz 611, 641, 1326, 1333, 1466, 1492, 2425 (np. `if (filter === 'inactive') return …`, `for (const [k, v] of p.startPreview.summaryRows)`). Uzasadnienie klasy („Import: port bierze typy z viewmodel/types (DTO) zamiast modułów game/*…”) jest dla nich nieprawdziwe. Wpisy są nowe w r5 (klasy odziedziczone dodano w tej rundzie). Operator (26-operator-r5) przyznaje, że przegląd próbkowy zalecany w FC r4 nie został wykonany, a bramka sprawdza tylko liczności i długość uzasadnień. Oczekiwana poprawka: (a) przeklasyfikować te 54 wpisy „+” do klasy o zgodnym uzasadnieniu (np. PORT-kod-lokalny albo klasa adaptera z własnym uzasadnieniem), przeliczyć odziedziczoneKlasy, odziedziczoneUzasadnienia; (b) dodać do verify-repin-ui3-copies.mjs sprawdzenie treści per klasa (IMP: składnia importu lub wnętrze bloku importu; KOMENT: komentarz; STRUKT: same nawiasy lub puste) z mutacją w verify-repin-ui3-copies.test.mjs; (c) ponownie npm run check i node --test. Liczby onlyPortCount, odziedziczoneCount i sha nie muszą się zmieniać.

2. [nit] tools/port-web-diff.mjs, signedSum: każdy znak inny niż „+” jest liczony jako −1; bramka nie sprawdza, że znak to „+” lub „−” (U+2212). Literówka znaku przechodzi bez czerwieni. Poprawka: walidacja znaku z nazwą pliku.

3. [nit] odziedziczoneUzasadnienia (wszystkie 5 plików portDomUI3B) mówi „odziedziczone z bazy portu dde5e90 wobec weba 86d510c6”, a bramka porównuje z pinem 9b019a7d8. Odziedziczony ledger równa się dokładnie portBase − web86 dla armyStackHud.ts, newGameFlow.ts i empireDetailTypes.ts; dla siegeMapPanel.ts (8 wpisów) i unitRecruitCard.ts (2) nie. Poprawka: doprecyzować tekst (zmiana web86 → pin) albo podać uzasadnienie per plik.

4. [nit, proces] 23-evaluator-r4.md i 25-final-control-r4.md są untracked w worktree wip i nie wchodzą do c8249d2a8, więc audyt rundy 4 nie jest w git. Poprawka: dodać je do commitu konkretnymi ścieżkami (bez git add -A), razem z poprawkami.

BLOKADY:
- Brak blokad technicznych; wszystkie bramki zielone.
- Ustalenie 1 blokuje PASS (kryterium K3 „pozostałe linie mają powód” dla 54 linii newGameFlow.ts).

RUNDY: 5/5 (ostatnia zaplanowana). FAIL w tej rundzie oznacza wg 26-operator-r5 LIMIT-5-EXCEEDED z decyzją właściciela. Decyzja właściciela: naprawa ustalenia 1 poza limitem rund albo świadoma akceptacja klas regułowych wg DECYZJA-3 (wtedy etykiety pozostają błędne i trzeba to zapisać jawnie).

NASTĘPNY KROK: Obrona r5 (ustalenia 1–4), następnie Final Control. Przy FAIL w rundzie 5/5: LIMIT-5-EXCEEDED i decyzja właściciela. Bez integracji, deployu i pusha w tym kroku.
DEPLOY/PUSH: NIE WYKONANO

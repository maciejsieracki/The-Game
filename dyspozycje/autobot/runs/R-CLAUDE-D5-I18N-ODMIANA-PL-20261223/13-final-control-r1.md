> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 13-final-control-r1 — R-CLAUDE-D5-I18N-ODMIANA-PL-20261223

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODMIANA-PL-20261223
GOAL: poprawna polska odmiana fpl-units, fpl-cities i fpl-queues dla każdej liczby; pozostałe błędy odmiany policzone i opisane (kryteria K1–K6 z dispatchu).
ZMIANY/COMMIT: a121542cc9a56c67298ad2e5b5f33b22ec944968 (gałąź claude-wip/d5-odmiana-pl). Łańcuch: 1d80974c8 (baza) → ad649251d (dispatch) → 9b4253afd (liczebniki fpl-* wg CLDR pl) → a121542cc (obrona r1, test K2 z bazą). Merge-base z 1d80974c8 potwierdzony. Zakres: 7 plików, wszystkie w allowliście: locales/pl/ui-values.ftl; src-tauri/frontend-v2/src/ui/formatPlOdmiana.test.mjs (nowy); src-tauri/frontend-v2/src/ui/i18nValues.test.mjs; src-tauri/frontend-v2/tools/i18n-parity.exceptions.json; 3 pliki w runs/R-CLAUDE-D5-I18N-ODMIANA-PL-20261223/ (pliki runs nie były czytane poza 00-dispatch.md). Poza zakresem: 0 plików w gra/, 0 w WERSJE, 0 w i18n-visible-text*, 0 w frontend-v2.yml. Dopiski rund: 00-dispatch.md na a121542cc ma tylko nagłówek RUNDA 1/5, bez dopisków. git diff --check: rc 0.

TESTY (npm ci w tymczasowym worktree frontend-v2; cargo nie był wymagany przez bramki dispatchu; worktree usunięty):
- npm run typecheck: rc 0
- npm run check: rc 0 (verify-*: niezgodnych=0)
- npm run test:i18n: rc 0
- npm run harness:i18n: WYNIK PASS
- npm run harness:newgame: rc 0, nieoczekiwane=0, nieaktualne=0
- node --test na 39 plikach *.test.* w src i tools: 289/289 pass. W tym formatPlOdmiana.test.mjs 6/6, i18nValues.test.mjs 7/7, tools/i18n-parity.test.mjs 9/9.
- Mutacja few→many (ui-values.ftl:14, [few] → [many]): czerwone. formatPlOdmiana 4 fail / 2 pass; i18nValues 1 fail; i18n-parity 1 fail. Przywrócono z kopii, cmp identyczny, git status czysty.
- Mutacja M3 (locales/pl/ui-values.ftl z 1d80974c8): formatPlOdmiana 4 fail / 2 pass (test 4 = K2 z bazą). Przywrócono, cmp identyczny, git status czysty.
- Weryfikacja BASE_FTL: blok fpl-units/cities/queues w formatPlOdmiana.test.mjs jest identyczny (diff pusty, 21 linii) z git show 1d80974c8:locales/pl/ui-values.ftl.
- Reguła przeciw samooszukiwaniu: formatPlI18n.ts:7 przekazuje n jako liczbę (count = (key, n) => t(key, { n, shown: String(n) })); testy idą przez formatter.

BLOKADY: K5 niespełnione (patrz ustalenie 1). K6 poza zakresem z założenia (CI po pushu; NIE WYKONANO).

KRYTERIA KOŃCA (K1 — pomiar na a121542cc):

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: trzy klucze pl mają one/few/many/other zgodnie z CLDR pl; wyniki dla liczb z dispatchu poprawne i sprawdzone testem | git show a121542cc:locales/pl/ui-values.ftl, linie 12–28: [one], [few], [many], *[other]. node --test formatPlOdmiana.test.mjs: „K1” (0,1,2,4,5,11,12,14,21,22,25,101,102,112,122) pass; „K1/K2” 0…1000 pass; oracle CLDR = Intl.PluralRules('pl') 0…1000 pass | SPEŁNIONE (liczby ułamkowe i ujemne: nie zmierzone, brak testu; zakres całkowity) |
| K2: wynik dla liczb poprawnych bez zmian bajtowych; test z BAZĄ dla 0…1000; różnice tylko dla liczb dotąd błędnych | test „K2: against the base (1d80974c8)” pass; changed == baseWrong dla 5 etykiet (formatJednostkiCount, formatMiastaCount, formatKolejkiCount, formatArmiaLabel, formatZaznaczArmieLabel); 267 zmienionych na klucz; M3 czerwone | SPEŁNIONE |
| K3: wpisy pl:fpl-* usunięte z i18n-parity.exceptions.json; bramka zielona; en:fpl-* bez zmian | diff: 3 wpisy pl:fpl-* usunięte, 3 en:fpl-* nietknięte; tools/i18n-parity.test.mjs 9/9 pass | SPEŁNIONE |
| K4: harnessy porównujące z webem — świadome odstępstwo z powodem i datą, tylko dla tych kluczy | i18nValues.test.mjs: komentarz z powodem i datą 2026-12-23, dewiacja tylko dla formatterów liczebnika i etykiet armii z few i n>4. harness:i18n PASS; harness:newgame nieoczekiwane=0; i18n-panels.exceptions.json bez wpisów fpl (grep) | SPEŁNIONE |
| K5: inne błędy odmiany z punktu 3: jeśli ≤15 i wyłącznie w locales/pl, poprawić; jeśli więcej lub src/, lista w raporcie | commit nie zmienia innych kluczy pl. Przeszukanie locales/pl: 4 selektory liczby (ui-values.ftl:12,18,24; common.ftl:3). Co najmniej 6 jednoznacznych przypadków bez selektora (ustalenie 1) | NIESPEŁNIONE w commicie. Liczby nie da się wykluczyć bez pełnego przeglądu; lista w raporcie Operatora poza moim zakresem odczytu |
| K6: przebieg CI na gałęzi po pushu | brak pusha z założenia | NIE DA SIĘ ZMIERZYĆ tutaj (NIE WYKONANO wg dispatchu) |

Bramki dispatchu (typecheck, check, test:i18n, harness:i18n, harness:newgame, node --test src i tools, git diff --check): wszystkie zielone (patrz TESTY).

RUNDY: 1/5
NASTĘPNY KROK: runda 2 (ten sam ID) — Operator: K5 (poprawka kluczy pl z testem, albo wykazanie >15 z listą w raporcie), ewentualnie komentarze z ustaleń 2 i 3. Potem Evaluator i Final Control.
DEPLOY/PUSH: NIE WYKONANO

## Ocena zarzutów
1. NAPRAW. Poprawka wykonana w a121542 (wariant a). Test K2 z bazą istnieje w formatPlOdmiana.test.mjs (linie 96–115), jest zielony i czerwony przy M3. Korekta opisu Operatora jest zgodna z repo: i18nValues.test.mjs:24 używa samples (0…30, 101, 102, 1000, 12345) i porównuje z webem, a nie z bazą. Miejsca zapisu korekty (12-obrona-r1.md) nie potwierdzam, bo katalog raportów nie był czytany.

## Ustalenia do naprawy
1. [important, K5] Brak poprawy innych błędów odmiany w locales/pl (szczegóły w findings).
2. [nit] src-tauri/frontend-v2/src/ui/formatPlI18n.ts:2: komentarz „PL output equals formatPl” jest nieprawdziwy dla fpl-* i etykiet armii. Poprawić komentarz (kod bez zmian). Plik poza allowlistą dispatchu, więc decyzja Operatora.
3. [nit] src-tauri/frontend-v2/src/ui/i18nValues.test.mjs:27: „Dla każdej innej liczby port i web mają być równe” — test sprawdza tylko samples. Doprecyzować.

## Kandydaci K5 (przeszukanie wzorcem, nie wyczerpujące)
- session.ftl:34 „({ $count } kafli)” — 1 i 2–4 błędne
- session.ftl:73 „({ $count } znaków)” — 1 i 2–4 błędne
- newgame.ftl:146 „{ $count } miast”
- newgame.ftl:78 „{ $count } wskaźników”
- ui-city2.ftl:257 i 519 „{ $total } pól”
- ui-empire.ftl:98 i 102 „{ $n }/{ $amount } Pracy” — do potwierdzenia kontekstu

## Werdykt
FAIL, defenseNeeded=true. Zarzut 1 jest naprawiony i zweryfikowany. Bramki są zielone. Kryterium K5 nie jest spełnione, a dispatch wymaga poprawki w locales/pl (liczba kandydatów ≤15) albo wykazania >15 w raporcie. Wymagana runda 2.

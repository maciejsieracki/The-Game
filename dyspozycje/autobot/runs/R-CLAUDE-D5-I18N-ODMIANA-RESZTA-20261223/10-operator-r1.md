STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223
GOAL: Wszystkie 55 pozycji z listy pokazują po polsku poprawną formę dla każdej liczby, a liczba na ekranie wygląda jak dotąd.
ZMIANY/COMMIT: gałąź lokalna claude-wip/d5-odmiana-reszta, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-odmiana-reszta, baza 405177390124736a008977205162a0d75717f170. Commit WIP tej rundy: pełny SHA w polu commit odpowiedzi (git log -1 w worktree). Stan WIP NIE jest gotowy: bramki czerwone (patrz TESTY i BLOKADY). Zmienione 52 pliki (git status: wyłącznie M, bez plików nieśledzonych):
  - locales/pl/*.ftl (12 plików) i locales/en/*.ftl (12 plików): 110 wpisów (55 kluczy × pl i en). Każdy klucz: selektor liczby `{ $<nazwa>Num -> [one] … [few] … [many] … *[other] … }` w pl, `[one] … *[other] …` w en. Wyświetlany napis zostaje `{ $<nazwa> }` (String(n)), selektor dostaje osobny argument liczbowy `<nazwa>Num` (wzorem src/ui/formatPlI18n.ts i fpl-units).
  - src-tauri/frontend-v2/src/ui/*.ts i src/ui/cityPanel/*.ts (wywołania 55 kluczy: 61 podmian w 25 plikach), src/main.ts (session-map-summary), src/ui/saveLoadPanel.ts (save-saved), src/controller/fieldPower.ts (err-field-power-count + komunikat dev jednostekBiernik).
  - Poza allowlistą (typy, bez zmiany zachowania): src/controller/localizedError.ts — typ textArgs i ErrorTranslate rozszerzony do string | number, bo fieldPower przekazuje liczbę do selektora. Zgłoszone do decyzji Final Control.
  - Ścieżka locales w dispatchu (src-tauri/frontend-v2/locales/…) jest błędna: realne pliki to locales/ w korzeniu repo (src/i18n/index.ts czyta ../../../../locales/*/*.ftl). Zmiany wykonano w realnych plikach.
  - Nie zmieniano: gra/, Rust, workflow, tools/*.json, pliki testów (*.test.mjs).

PRZED (pomiar na bazie, zanim zmieniono cokolwiek):
  - Wszystkie 55 kluczy istnieje na bazie w pl i en, w liniach podanych w tabeli poniżej; każde wywołanie w src/ zweryfikowane grepem na bazie. Żadna pozycja nie była już poprawna.
  - Bramki PRZED (logi w scratchpad odm-r1/pre): typecheck OK; check OK (niezgodnych=0 we wszystkich weryfikatorach); test:i18n OK; node --test 326 testów, 326 pass; harness:i18n WYNIK PASS; typecheck:harness OK; harness:i18n:mutate 20 czerwieni (oczekiwane).
  - Czas PRZED (user / wall s; wall zawyżony przez równoległe tematy na 4 rdzeniach): typecheck 7.0/6.2; check 15.9/19.2; test:i18n 0.37/0.54; node --test 54.6/61.9; harness:i18n 2.2/2.9; typecheck:harness 4.4/3.7; harness:i18n:mutate 43.4/59.9.

Tabela 55 pozycji (klucz | pl plik:linia na bazie | wywołanie src na bazie | forma PO: 1 / 2–4 / 5+ / ułamek):
  1 ng-city-limit-opt | newgame.ftl:146 | newGameFlow.ts:1928, 2408–2411 | miasto / miasta / miast
  2 ng-matrix-note | newgame.ftl:78 | newGameFlow.ts:1409 | wskaźnik / wskaźniki / wskaźników
  3 hd-duza-liczba-osiedla-miast | ui-hud.ftl:56 | hud.ts:1159 | miasto / miasta / miast
  4 hd-podsumowanie-summary-surowcow | ui-hud.ftl:72 | hud.ts:1230 | surowiec magazynowany / surowce magazynowane / surowców magazynowanych; argument tekstowy (OK, wszystkie, 12 tys.) zostaje dzisiejsza forma (Number(summary) = NaN → [other])
  5 hd-mozna-zwerbowac-rekrutekw-peln | ui-hud.ftl:50 | hud.ts:1147 | pełna jednostka / pełne jednostki / pełnych jednostek (mianownik: wartość po dwukropku)
  6 hd-manpower-rekrfull-mozesz-zwerb | ui-hud.ftl:94 | hud.ts:1527 | biernik: pełną jednostkę / pełne jednostki / pełnych jednostek (zwerbować bierze biernik; decyzja operatora, zmiana względem tabeli r2)
  7 hd-koszt-jednej-jednostki-kosztje | ui-hud.ftl:93 | hud.ts:1525 | rekrut / rekrutów / rekrutów; ułamek rekruta
  8 urc-buy-many | ui-panels.ftl:202 | unitRecruitCard.ts:376 | biernik: jednostkę / jednostki / jednostek
  9 ttvw-rate-tur-przy-rate2 | ui-cards.ftl:146 | techTreeView.ts:741 | tura / tury / tur
  10 k06b-garnizon-odfortyfikuj-wszystkie-hiddenc | ui-city2.ftl:229 | k06b-garnizon.ts:146 | jednostkę / jednostki / jednostek
  11 k07b-p1-grozi-bunt-revoltgraceremai-tu | ui-city2.ftl:465 | k07b-p1.ts:225 | tura / tury / tur
  12 dddy-wymiana-co-ture-przez | ui-panels2.ftl:206 | diplomacyDealDisplay.ts:298 | turę / tury / tur
  13 dddy-lacznie-turns-przez-turns2 | ui-panels2.ftl:192 | diplomacyDealDisplay.ts:49 | turę / tury / tur; znak ¤ NIE zmieniony (patrz ustalenia)
  14 dddy-lacznie-turns-label-przez | ui-panels2.ftl:193 | diplomacyDealDisplay.ts:66 | jak 13 (rzeczownik $label z danych, bez odmiany)
  15 edpl-glod-wojska-za-zywnosckarencja | ui-empire.ftl:522 | empireDetailPanel.ts:4144 | turę / tury / tur
  16 edpl-z-citizenrescount-surowcow-wym | ui-empire.ftl:297 | empireDetailPanel.ts:2735 | surowca wymaganego / surowców wymaganych (1 → dopełniacz l.poj.)
  17 k04c-kultura-borderradius-pierscieni | ui-city.ftl:273 | k04c-kultura.ts:68 | pierścień / pierścienie / pierścieni
  18 k04d-kultura-borderradius-pierscieni-wokol | ui-city.ftl:611 | k04d-kultura.ts:52 | jak 17
  19 k08e-karty-b-borderradius-pierscieni-wokol | ui-city3.ftl:426 | k08e-karty-b.ts:103 | jak 17
  20 k04c-wyzywienie-ludnoscabsolutna-osob | ui-city.ftl:410 | k04c-wyzywienie.ts:65 | osoba / osoby / osób (liczba = surowa wartość; napis z formatManpowerK zostaje, np. „12 tys.” → forma 5+)
  21 k04d-zycie-osobrazem-osob | ui-city.ftl:674 | k04d-zycie.ts:139 | jak 20
  22 k08e-karty-a-osobrazem-osob | ui-city3.ftl:375 | k08e-karty-a.ts:167 | jak 20
  23 k08e-magazyn-osobrazem-osob | ui-city3.ftl:513 | k08e-magazyn.ts:123, 386 | jak 20
  24 k04d-zycie-max-popcapaktualny-mieszkancow | ui-city.ftl:688 | k04d-zycie.ts:164 | mieszkaniec / mieszkańców / mieszkańców (ułamek: mieszkańca)
  25 k08e-karty-a-max-popcapaktualny-mieszkancow | ui-city3.ftl:389 | k08e-karty-a.ts:200 | jak 24
  26 k07b-p1-pelny-zasieg-borderr-pol | ui-city2.ftl:503 | k07b-p1.ts:592 | pole / pola / pól
  27 k07b-p1-pelny-zasieg-total-pol | ui-city2.ftl:519 | k07b-p1.ts:677 | jak 26
  28 k06b-garnizon-total-pol-roboczy-kultura | ui-city2.ftl:257 | k06b-garnizon.ts:213 | jak 26
  29 bmhd-zywnosc-powstaje-tylko-na | ui-panels2.ftl:40 | buildModeHud.ts:623 | pole czeka / pola czekają / pól czeka
  30 k07b-p2-wgraj-nazwa-budynki-pozycji | ui-city2.ftl:572 | k07b-p2.ts:524 | pozycja / pozycje / pozycji
  31 kcs-trasy-handlowe-z-budynkiem | ui-city.ftl:205 | k03-cards.ts:467 | aktywna / aktywne / aktywnych (ułamek: aktywnej); en: słowo „active” niezmienne
  32 k08d-handel-trasy-handlowe-z-budynkiem | ui-city3.ftl:158 | k08d-handel.ts:175 | jak 31
  33 dtbt-wybierz-czas-umowy-od | ui-diplomacy.ftl:235 | diplomacyTradeBasket.ts:1340, 1368 | do 1 tury / do N tur (N ≥ 2, dopełniacz l.mn.)
  34 session-map-summary | session.ftl:34 | main.ts:358 | kafel / kafle / kafli; brak liczby (tekst fallback) → [other] = dzisiejsza forma kafli
  35 save-saved | session.ftl:73 | saveLoadPanel.ts:66 | znak / znaki / znaków
  36 err-field-power-count | ui-errors.ftl:11 | fieldPower.ts:71 | biernik: jednostkę / jednostki / jednostek; komunikat dev w TS (jednostekBiernik) zgodny z tą formą
  37 hd-brutto-income-pkt-pieniadza | ui-hud.ftl:79 | hud.ts:1256 | z 1 aktywnej trasy handlowej / z N aktywnych tras handlowych (dopełniacz; ułamek: l.poj.)
  38 k04b-queue-kup-natychmiast-za-goldkoszt | ui-city.ftl:236 | k04b-queue.ts:117 | złoto / złota (masowe)
  39 k04b-queue-dodaj-do-kolejki-koszt | ui-city.ftl:237 | k04b-queue.ts:128 | praca / pracy (masowe)
  40 k05b-karty-koszt-koszt-pracy | ui-city2.ftl:148 | k05b-karty.ts:630 | praca / pracy
  41 k06b-jednostki-zapas-calej-cywilizacji-pool | ui-city2.ftl:304 | k06b-jednostki.ts:146 | Praca / Pracy
  42 k06b-kolejki-szacunek-przy-pracabudynki-pra | ui-city2.ftl:333 | k06b-kolejki.ts:212 | Praca/turę / Pracy/turę
  43 k06b-kolejki-sam-budynek-owneta-owneta2 | ui-city2.ftl:336 | k06b-kolejki.ts:220 | jak 42 (ownEta2 z tury() bez zmian, poza zakresem)
  44 edpl-ulepszenia-utrzymanie-upkeep-p | ui-empire.ftl:79 | empireDetailPanel.ts:1335, 1487 | Praca/turę / Pracy/turę
  45 edpl-auto-ulepszenia-ai-gracz | ui-empire.ftl:93 | empireDetailPanel.ts:1490 | Praca / Pracy
  46 edpl-cuda-na-mapie-cudakoszt | ui-empire.ftl:94 | empireDetailPanel.ts:1493 | Praca / Pracy
  47 edpl-pozostala-pula-n-pracy | ui-empire.ftl:98 | empireDetailPanel.ts:1512 | n: Praca / Pracy; taxRate: Podatek / Podatku (stałe „1 Praca” bez zmian)
  48 edpl-zamienic-amount-pracy-na | ui-empire.ftl:102 | empireDetailPanel.ts:1537 | amount: Pracę (1) / Pracy; tax: Podatek / Podatku
  49 kcs-gainslots-obywatela-t-gainpeop | ui-city.ftl:100 | k03-cards.ts:88 | obywatel/t / obywateli/t / obywatela/t (ułamek)
  50 k08e-magazyn-gainslots-obywatela-t-gainpeop | ui-city3.ftl:508 | k08e-magazyn.ts:70 | jak 49
  51 k06b-garnizon-borderr-pierscien-e-poza | ui-city2.ftl:254 | k06b-garnizon.ts:210 | pierścień / pierścienie / pierścieni
  52 hd-duza-liczba-ludnosc-obywateli | ui-hud.ftl:61 | hud.ts:1169 | obywatel / obywateli / obywateli (ułamek: obywatela)
  53 hd-duza-liczba-stock-wiernych | ui-hud.ftl:68 | hud.ts:1188 | wierny / wiernych / wiernych (ułamek: wiernego)
  54 edpl-prog-i-t-kultury | ui-empire.ftl:534 | empireDetailPanel.ts:4229 | kultura / kultury (masowe; zgodnie z rozstrzygnięciem dispatchu)
  55 edpl-pracy-tax-podatku | ui-empire.ftl:95 | empireDetailPanel.ts:1503 | Podatek / Podatku

Rozstrzygnięcia operatora (przy niejasnościach dispatchu):
  - Męskoosobowe (24, 25, 49, 52, 53, 7) wg rozstrzygnięcia dispatchu: 2–4 → gen. l.mn. (mieszkańców, obywateli, wiernych, rekrutów).
  - Pozycja 4 i 34: argument tekstowy zostaje dzisiejszą formą; w pozycji 34 forma [other] to kafli (bez ułamków w tym polu).
  - Pozycja 6 zmieniona na biernik (zwerbować); pozycja 5 zostaje mianownikiem (wartość po dwukropku).
  - ¤ w pozycji 13: web używa ¤ jako symbolu waluty w diplomacy (gra/src/ui/diplomacyTradeBasket.ts:61, 683, 692), więc to nie literówka; nic nie zmieniono.
  - en: przy słowach niezmiennych (labour, gold, tax, active, culture) selektor w en ma warianty identyczne; wymusza to parytet zmiennych pl/en (i18n-parity.test.mjs K2/K3). To nie jest zmiana treści angielskiej.
  - Komunikat dev FieldPowerError („żądano N jednostek”) zmieniono na formę biernika, bo localizedError.test.mjs wymaga zgodności PL klucza z error.message.

TESTY (po zmianach; wyniki z logów w scratchpad odm-r1/post i odm-r1/t2-*):
  - typecheck (tsc --noEmit): OK. typecheck:harness: OK.
  - test:i18n: OK.
  - node --test wszystkich 326 testów *.test.mjs: 312 pass, 14 fail. Wszystkie 14 to jeden mechanizm (tools/i18n-overlay.mjs, expand): „element select cannot be expanded here” w 24 plikach z nakładką (OVERLAY_MARK), plus testy weryfikacji pinów i ledgera (verify-repin-*, M1–M19, kontrola pinnedBytes). Testy parytetu pl/en (K1–K4 narzędzia parity) i K3 (zmienne w wywołaniach) — PASS po poprawkach (brakujący domyślny wariant w hd-brutto zamieniono na *[other]).
  - check (npm run check): NIEZGODNE. verify-repin-ui2-copies niezgodnych=17 (10 z nich: „element select cannot be expanded”; pozostałe 7 nie rozbijane); verify-repin-r4-exclusions niezgodnych=3 (ten sam mechanizm). Przed zmianą: wszystkie 0.
  - harness:i18n: WYNIK PASS. harness:i18n:mutate: 20 czerwieni (jak przed zmianą).
  - Parse Fluent (@fluent/bundle, prawdziwe pliki locales/pl i en): 0 błędów składni.
  - Przykładowe wyjścia Fluent (pl): „Można zwerbować: 1 pełna jednostka z całej puli”, „22 pełne jednostki”, „Podsumowanie: OK surowców magazynowanych…” (tekst zostaje), „Pozostała pula: 1 Praca · 1 Praca → 1 Podatek”.
  - Czas PO (user/wall s): typecheck 6.6/5.1; check 12.2/13.9 (FAIL, patrz wyżej); test:i18n 0.35/0.51; node --test 50.3/29.8 (14 FAIL); harness:i18n 2.3/2.1; typecheck:harness 4.5/2.4; harness:i18n:mutate 45.7/41.7.
  - Uwaga procesowa: skrypt bramek zapisywał rc przez zły odczyt $? — rc w SUMMARY.txt nieważne; wyniki oparte na logach. Naprawiono w scratchpad odm-r1/gates.sh.
  - Cargo: nie uruchamiano (brak zmian w Rust); CARGO_TARGET_DIR nie powstał.
  - harness:newgame i harness:mapa-duza (Chromium): NIE WYKONANO w tej rundzie (bramki blokujące powyżej).

KRYTERIA KOŃCA:
  - K1 (test na prawdziwym @fluent/bundle z ręcznie wpisanymi oczekiwaniami dla 0,1,2,5,12,21,22,25 i ułamka): NIE WYKONANO — test nie został napisany w tej rundzie. Sprawdzono tylko składnię i kilka wyjść (patrz wyżej).
  - K2 (strażnik wywołań w src/ + mutacja String(n)): NIE WYKONANO jako osobny test. Parytet K3 z narzędzia parity jest zielony.
  - K3 (zapis liczby bez zmian): ZAŁOŻONE przez konstrukcję (wyświetlany argument = dzisiejsze String(n), liczba tylko do wyboru formy); bez osobnego testu porównującego 1000, 12345 i ułamek.
  - K4 (en 1/2 i parytet): parytet kluczy i zmiennych pl/en: PASS (i18n-parity.test.mjs). Osobny test en 1/2: NIE WYKONANO.
  - K5 (różnice wobec weba w istniejących mechanizmach): NIE ZREALIZOWANO — patrz BLOKADY.
  - K6 (ponowny przegląd locales/pl): NIE WYKONANO w tej rundzie.
  - K7 (zrzuty Chromium, co najmniej 3 ekrany z 1 lub 2): NIE WYKONANO.
  - K8 (CI na gałęzi): NIE WYKONANO (push poza zakresem operatora).

BLOKADY:
  1. Mechanizm pinów i nakładki i18n dla 24 plików z OVERLAY_MARK. Każda zmiana tekstu klucza używanego w takim pliku zmienia bajty rekonstruowane przez tools/i18n-overlay.mjs (pinnedBytes/expand), a expand nie obsługuje elementu select. Wpisy tools/i18n-web-divergence.json są ograniczone do usuwania numerów zgłoszeń: tools/i18n-ticket-number.test.mjs (K4, leakIn) wymaga, by webValue zawierał numer zgłoszenia. Odmiana liczebnika nie jest takim przypadkiem, więc K5 nie da się zrealizować w tym mechanizmie bez zmiany reguły testu.
  2. Ledger repin (tools/repin-*.json, manifesty) wymaga nowych SHA dla zmienionych plików albo nowej klasy odstępstwa. To jest zmiana polityki i wspólny manifest z D5-33 I18N-PIN-RESZTA (w toku w innym tematie). Nie wykonano bez decyzji właściciela.
  3. Dwa pliki poza allowlistą: localizedError.ts (typ, bez zmiany zachowania) i fieldPower.ts (typ i komunikat dev). Ścieżka locales w dispatchu niezgodna z repo.

  DECYZJA WYMAGANA (właściciel, nie operator):
  Wybrać jedno: (a) rozszerzyć mechanizm divergence o odmianę liczebnika (zmiana reguły K4 w tools/i18n-ticket-number.test.mjs oraz obsługa select w tools/i18n-overlay.mjs); (b) przenieść wybór formy do bliźniaczego modułu w stylu formatPlI18n.ts z mapowaniem importu w nakładce (większa zmiana w 24 plikach); (c) zaakceptować repin tych plików razem z D5-33 (nowe SHA i klasa odstępstwa, po koordynacji z tematem pinów).
  Bez decyzji nie wykonuję K1/K2/K4/K5/K6/K7 i nie przekazuję do Evaluatora.

RUNDY: 1/5 (bez zużycia dalszych rund; decyzja właściciela, nie poprawka operatora)
NASTĘPNY KROK: decyzja właściciela o mechanizmie (pkt 1–2 blokad). Po decyzji: Operator R2 (testy K1/K2/K4, K5, K6, K7), Evaluator, Final Control. Bez integracji i bez pusha.
DEPLOY/PUSH: NIE WYKONANO

ATRYBUCJA: commit niesie linie Co-Authored-By: Claude Haiku 5.5 oraz Claude-Session zgodnie z instrukcją atrybucji sesji. Dispatch podawał Co-Authored-By: Claude <noreply@anthropic.com>; rozbieżność zgłaszam do decyzji orkiestratora.

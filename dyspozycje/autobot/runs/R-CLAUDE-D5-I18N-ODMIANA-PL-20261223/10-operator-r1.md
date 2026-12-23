STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODMIANA-PL-20261223
GOAL: Teksty fpl-units, fpl-cities i fpl-queues mają poprawną polską odmianę dla każdej liczby, a pozostałe błędy odmiany są policzone i opisane.
ZMIANY/COMMIT: gałąź claude-wip/d5-odmiana-pl (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-odmiana-pl), baza 1d80974c8 (dispatch ad649251d), commit tematu = HEAD tej gałęzi po commicie Operatora (SHA w polu commit odpowiedzi). Allowlista (tylko te pliki, `git add` po nazwie):
  - locales/pl/ui-values.ftl: fpl-units, fpl-cities, fpl-queues przechodzą z [1]…[4] *[other] na [one] [few] [many] *[other] (CLDR pl). fpl-army i fpl-select-army bez zmian.
  - src-tauri/frontend-v2/tools/i18n-parity.exceptions.json: usunięte trzy wpisy pl:fpl-units/cities/queues:numeric (K3). Wpisy en:fpl-* bez zmian.
  - src-tauri/frontend-v2/src/ui/i18nValues.test.mjs: test „Polish count labels are the web ones” zmieniony na świadome odstępstwo od weba (K4), z powodem i datą w komentarzu.
  - src-tauri/frontend-v2/src/ui/formatPlOdmiana.test.mjs (NOWY): test prawdziwego formatera z formatPlI18n.ts dla 0…1000 (K1, K2).
  - dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-ODMIANA-PL-20261223/10-operator-r1.md (ten raport).
  - NIE zmieniono: src-tauri/frontend-v2/src/ui/formatPlI18n.ts (warunek „tylko jeśli $n nie jest liczbą” nie zachodzi: formatter przekazuje liczbę JS, `count(key, n)` → `t(key, { n, shown: String(n) })`, więc Fluent wybiera kategorię), gra/, locales/pl poza fpl-units/cities/queues (K5 tylko lista), pliki pozycji 12 i 28, Rust (brak `fpl-` w crate’ach).

TESTY:
PRZED / PO (gate → rc; czas wall/user w s; czas wall zawyżony przez równoległe tematy na 4 rdzeniach, porównuj user):
  - typecheck: rc 0 → rc 0; wall/user 6.5/6.3 → 7.9/8.1
  - check: rc 0 → rc 0; 24.9/17.2 → 15.7/16.1
  - test:i18n: rc 0 → rc 0; 0.75/0.42 → 0.32/0.36
  - harness:i18n: rc 0 (WYNIK: PASS, wyjątki użyte 43 bez zmian) → rc 0 (WYNIK: PASS, 43 bez zmian); 3.2/2.1 → 1.9/2.1
  - harness:newgame: rc 0 (oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0) → rc 0 (ta sama liczba); 123.1/22.0 → 60.2/18.2
  - node --test wszystkich *.test.mjs w src i tools: PRZED tests 283, pass 283, fail 0 → PO tests 288, pass 288, fail 0 (+5 nowych testów w formatPlOdmiana.test.mjs; i18n-parity: 2 testy realnych locales („real locales keep parity”, „real front sources … (K3)”) i 7 testów mutacji parity, wszystkie zielone); 68.9/55.2 → 41.2/49.6
  - git diff --check (tracked): rc 0 → rc 0; pliki nowe bez białych znaków, końcowy \n.
  - Bramki nie wymagały cargo: brak zmian w Rust, nie uruchamiano cargo, brak katalogu .target do usunięcia. node_modules (npm ci w worktree tematu, git-ignored) zostaje.

Pomiar formatera (uruchomiony PRAWDZIWY formatPlI18n.ts przez bundler tools/dom-harness/build.mjs, n = 0…1000, zapis do scratchpad, nie do repo):
  - PRZED: PL == web dla każdej liczby całkowitej 0…1000 (oba błędne tak samo); błędne względem CLDR: 267 liczb na każdy klucz.
  - PO: 0 błędnych względem CLDR; zmieniło się 267 liczb na każdy klucz (fpl-units, fpl-cities, fpl-queues); żadna z nich nie była poprawna przed zmianą (K2: „changed but base was correct” = 0). Zmienione liczby to dokładnie: n ≥ 5 z CLDR few, czyli 22–24, 32–34, 42–44 … 102–104, 122–124 …
  - Tabela wymagana w K1 (PRZED → PO) dla fpl-units:
      0 jednostek → jednostek (bez zmian); 1 jednostka → jednostka; 2 jednostki → jednostki; 4 jednostki → jednostki; 5 jednostek → jednostek; 11 → jednostek; 12 → jednostek; 14 → jednostek; 21 → jednostek (bez zmian, CLDR many); 22 jednostek → 22 jednostki (ZMIANA); 25 → jednostek; 101 → jednostek; 102 jednostek → 102 jednostki (ZMIANA); 112 → jednostek; 122 jednostek → 122 jednostki (ZMIANA).
  - Ułamkowe i ujemne: nie występują (wszystkie wywołania w src przekazują liczniki całkowite: unitCount, cities.length, activeQueues, below, stackCount, hiddenCount). Gałąź `other` (CLDR, tylko dla ułamków) ustawiona na „jednostki/miasta/kolejki” (dopełniacz lp. dla ułamków), nie testowana na wejściu, bo nie występuje.
  - Zasięg: fpl-army i fpl-select-army używają tych samych form (ta sama zmiana zamienia „Armia — 22 jednostek” na „Armia — 22 jednostki”).

Mutacje (test musi być czerwony; cofanie kopią pliku, cmp identyczny po przywróceniu):
  - M1: w fpl-units tekst wariantu [few] zamieniony na formę many („jednostek”). Wynik: formatPlOdmiana.test.mjs: not ok 2 (K1), not ok 3 (K1/K2: „wrong for n=2, 3, 4, 22, 23, 24, 32, 33, 34, 42, 43, 44 …”), not ok 4 (army); pass 2, fail 3.
  - M2: w fpl-cities kategoria [few] przemianowana na [many] (few brak, many podwójnie). Wynik: formatPlOdmiana not ok 3 („formatMiastaCount wrong for n=0, 5, 6 …”) oraz i18n-parity not ok 6: „K2 pl:fpl-cities: brak kategorii liczebnikowej [few] (wymagane: one, few, many, other)”. pass 12, fail 2.
  - Po obu mutacjach: ui-values.ftl przywrócony z kopii, cmp identyczny z dobrą wersją, ponowny test zielony.

K1: PASS. Trzy klucze PL mają one/few/many/other; wyniki dla 0, 1, 2, 4, 5, 11, 12, 14, 21, 22, 25, 101, 102, 112, 122 poprawne, sprawdzone testem „K1: the numbers from the dispatch …”. Oracle reguły CLDR zapisany ręcznie i zgodny z Intl.PluralRules('pl') dla 0…1000 (test „oracle”).
K2: PASS. Zmiany bajtowe tylko dla liczb dotąd błędnych (267 na klucz, zob. wyżej). Test porównania z web/BAZĄ dla 0…1000 w i18nValues.test.mjs.
K3: PASS. Wpisy pl:fpl-* usunięte; parity zielona; wpisy en:fpl-* zostają (en nadal ma selektor liczbowy [1] i *[other]; wpisy są używane, więc nie są nieaktualne).
K4: PASS. Odstępstwo od weba zapisane jawnie w i18nValues.test.mjs (powód: decyzja właściciela 2026-12-23, rejestr D5 poz. 25; R-CLAUDE-D5-I18N-ODMIANA-PL-20261223) dla fpl-units, fpl-cities, fpl-queues oraz etykiet armii, które je osadzają (fpl-army, fpl-select-army). Poza tym zbiorem port == web (test sprawdza też, że zbiór odstępstw nie jest pusty). Harnessy harness:i18n i harness:newgame nie porównują tych liczb z webem i przeszły bez zmian.
K5: LISTA (nic nie zmieniono w locales/pl). Kandydatów jest 33 klucze, czyli więcej niż 15, a większość ma wywołania w src/ z String(n), więc samo poprawienie locales nie wystarcza (zob. niżej). Lista w sekcji K5 poniżej.
K6: NIE WYKONANO (CI na gałęzi po pushu przez dział; Operator nie pushuje).

REGUŁA PRZECIW SAMOOSZUKIWANIU: wynik pochodzi z realnego wywołania formatJednostkiCount/formatMiastaCount/formatKolejkiCount/formatArmiaLabel/formatZaznaczArmieLabel z formatPlI18n.ts (bundler + Fluent), nie z odczytu .ftl. Mutacje M1 i M2 pokazują czerwony test.

KLUCZOWE USTALENIE dla K5 (sprawdzone w @fluent/bundle 0.19.0): selektor kategorii liczebnikowej działa tylko dla liczby JS. Argument napisowy „2” trafia do *[other] („wiele”), a liczba 2 do [few] („kilka”). Większość kluczy K5 w src/ dostaje String(n) (np. hud.ts:1159, techTreeView.ts:741), więc poprawka wymaga zmiany src (przekazać liczbę zamiast String(n)), nie samego locales. Zmiana src/ jest poza zakresem K5, więc to kandydat na osobną pozycję.

K5 — LISTA BŁĘDÓW ODMIANY W locales/pl (poza fpl-*; „dziś” = bieżący tekst; „poprawnie” = CLDR pl 1 / 2–4 / 5+ z wzorcem przypadka; „użycie” = miejsce w src/, argument):
  1. newgame.ftl:146 ng-city-limit-opt „{ $count } miast” | dziś poprawnie dla 10/15/20 (ukryty błąd dla 1–4, 22–24…) | 1 miasto / 2–4 miasta / 5+ miast | src/ui/newGameFlow.ts:1928, 2408 (String)
  2. newgame.ftl:78 ng-matrix-note „{ $count } wskaźników” | dziś „1 wskaźników” | 1 wskaźnik / 2–4 wskaźniki / 5+ wskaźników | newGameFlow.ts:1409 (String)
  3. ui-hud.ftl:56 hd-duza-liczba-osiedla-miast „{ $osiedla } miast” | dziś „1 miast”, „2 miast” | 1 miasto / 2–4 miasta / 5+ miast | src/ui/hud.ts:1159 (String)
  4. ui-hud.ftl:72 hd-podsumowanie-summary-surowcow „{ $summary } surowców magazynowanych” | dziś „1 surowców” | 1 surowiec magazynowany / 2–4 surowce magazynowane / 5+ surowców magazynowanych (niejednoznaczne: w nawiasie opcja „OK / wszystkie”, argument może być napisem) | hud.ts:1230
  5. ui-hud.ftl:50 hd-mozna-zwerbowac-rekrutekw-peln „{ $rekrutEkw } pełnych jednostek” | dziś „1 pełnych jednostek” | 1 pełna jednostka / 2–4 pełne jednostki / 5+ pełnych jednostek | hud.ts:1147 (String)
  6. ui-hud.ftl:94 hd-manpower-rekrfull-mozesz-zwerb „{ $recruitCount } pełnych jednostek” | jak 5 | jak 5 | hud.ts:1527 (String)
  7. ui-hud.ftl:93 hd-koszt-jednej-jednostki-kosztje „{ $kosztJednostki } rekrutów” | niejednoznaczne (wartość kosztu, możliwy ułamek) | do decyzji właściciela | hud.ts:1525 (String)
  8. ui-panels.ftl:202 urc-buy-many „Rekrutuj { $q } jednostki za …” (biernik) | dziś błąd dla 5+: „Rekrutuj 5 jednostki” | 2–4 jednostki / 5+ jednostek (dla 1 biernik „jednostkę”, ale ten klucz działa dla q > 1) | src/ui/unitRecruitCard.ts:376 (String)
  9. ui-cards.ftl:146 ttvw-rate-tur-przy-rate2 „≈ { $rate } tur przy …” | dziś „≈ 1 tur”, „≈ 3 tur” | 1 turę / 2–4 tury / 5+ tur (przyimek „≈” bez przypadka: 1 tura, 2–4 tury, 5+ tur) | src/ui/techTreeView.ts:741 (String, wartość całkowita)
  10. ui-city2.ftl:229 k06b-garnizon-odfortyfikuj-wszystkie-hiddenc „Odfortyfikuj wszystkie { $hiddenCount } jednostki” | dziś błąd dla 5+: „wszystkie 5 jednostki” | 2–4 jednostki / 5+ jednostek | src/ui/cityPanel/k06b-garnizon.ts:146 (String)
  11. ui-city2.ftl:465 k07b-p1-grozi-bunt-revoltgraceremai-tu „Grozi bunt · { $revoltGraceRemai } tur” | dziś „1 tur”, „2 tur” | 1 tura / 2–4 tury / 5+ tur | src/ui/cityPanel/k07b-p1.ts:225 (String)
  12. ui-panels2.ftl:206 dddy-wymiana-co-ture-przez „… przez { $turns } tur” | dziś „przez 1 tur”, „przez 2 tur” | (biernik/czas) 1 turę / 2–4 tury / 5+ tur | src/ui/diplomacyDealDisplay.ts:298 (String)
  13. ui-panels2.ftl:192 dddy-lacznie-turns-przez-turns2 „łącznie { $turns } ¤ przez { $turns2 } tur” | dziś: „tur” błędne dla 1–4; ZNAK „¤” w środku zdania, prawdopodobna literówka (nie kategoria odmiany) | 1 turę / 2–4 tury / 5+ tur; „¤” do wyjaśnienia | src/ui/diplomacyDealDisplay.ts:49 (String)
  14. ui-panels2.ftl:193 dddy-lacznie-turns-label-przez „{ $turns } { $label } przez { $turns2 } tur” | dziś: tylko końcowe „tur” błędne | jak 13 (rzeczownik $label to dane) | diplomacyDealDisplay.ts:66 (String)
  15. ui-empire.ftl:522 edpl-glod-wojska-za-zywnosckarencja „Głód wojska za { $zywnoscKarencjaZ } tur” | dziś „za 1 tur”, „za 2 tur” | za 1 turę / za 2–4 tury / za 5+ tur | src/ui/empireDetailPanel.ts:4143 (String)
  16. ui-empire.ftl:297 edpl-z-citizenrescount-surowcow-wym „z { $citizenResCount } surowców wymaganych” | niejednoznaczne (przyimek „z” + liczba, rząd dopełniacza) | do decyzji właściciela | empireDetailPanel.ts:2734 (String)
  17. ui-city.ftl:273 k04c-kultura-borderradius-pierscieni „+{ $borderRadius } pierścieni” | dziś „+1 pierścieni”, „+2 pierścieni” | +1 pierścień / +2–4 pierścienie / +5 pierścieni | src/ui/cityPanel/k04c-kultura.ts:68 (String)
  18. ui-city.ftl:611 k04d-kultura-borderradius-pierscieni-wokol „+{ $borderRadius } pierścieni wokół miasta” | jak 17 | jak 17 | src/ui/cityPanel/k04d-kultura.ts:52 (String)
  19. ui-city3.ftl:426 k08e-karty-b-borderradius-pierscieni-wokol | jak 17 | jak 17 | src/ui/cityPanel/k08e-karty-b.ts:103 (String)
  20. ui-city.ftl:410 k04c-wyzywienie-ludnoscabsolutna-osob „≈ { $ludnoscAbsolutna } osób” | niejednoznaczne: argument to sformatowany napis (np. tys.), błąd tylko dla małych wartości | 1 osoba / 2–4 osoby / 5+ osób, jeśli argument jest liczbą | src/ui/cityPanel/k04c-wyzywienie.ts:65
  21. ui-city.ftl:674 k04d-zycie-osobrazem-osob „≈ { $osobRazem } osób” | jak 20 (argument formatManpowerK) | jak 20 | src/ui/cityPanel/k04d-zycie.ts:139
  22. ui-city3.ftl:375 k08e-karty-a-osobrazem-osob | jak 20 | jak 20 | src/ui/cityPanel/k08e-karty-a.ts:167
  23. ui-city3.ftl:513 k08e-magazyn-osobrazem-osob | jak 20 | jak 20 | src/ui/cityPanel/k08e-magazyn.ts:123, 386
  24. ui-city.ftl:688 k04d-zycie-max-popcapaktualny-mieszkancow „max { $popCapAktualny } mieszkańców” | dziś „max 1 mieszkańców”, „max 2 mieszkańców” | 1 mieszkaniec / 2–4 mieszkańcy / 5+ mieszkańców | src/ui/cityPanel/k04d-zycie.ts:164 (String)
  25. ui-city3.ftl:389 k08e-karty-a-max-popcapaktualny-mieszkancow | jak 24 | jak 24 | src/ui/cityPanel/k08e-karty-a.ts:200 (String)
  26. ui-city2.ftl:503 k07b-p1-pelny-zasieg-borderr-pol „(~{ $borderR } pól)” | dziś „~1 pól”, „~3 pól” (3 → błąd) | ~1 pole / ~2–4 pola / ~5+ pól | src/ui/cityPanel/k07b-p1.ts:592 (String)
  27. ui-city2.ftl:519 k07b-p1-pelny-zasieg-total-pol „(~{ $total } pól)” | jak 26 | jak 26 | src/ui/cityPanel/k07b-p1.ts:677 (String)
  28. ui-city2.ftl:257 k06b-garnizon-total-pol-roboczy-kultura „~{ $total } pól (roboczy + kultura)” | jak 26 | jak 26 | src/ui/cityPanel/k06b-garnizon.ts:213 (String)
  29. ui-panels2.ftl:40 bmhd-zywnosc-powstaje-tylko-na „({ $waitingHexes } pól czeka na obywatela)” | dziś „1 pól czeka”, „2 pól czeka” (także zgodność czasownika „czeka”/„czekają”) | 1 pole czeka / 2–4 pola czekają / 5+ pól czeka | src/ui/buildModeHud.ts:623 (String)
  30. ui-city2.ftl:572 k07b-p2-wgraj-nazwa-budynki-pozycji „Wgraj „{ $nazwa }” ({ $budynki } pozycji)” | dziś „1 pozycji”, „2 pozycji” | 1 pozycja / 2–4 pozycje / 5+ pozycji | src/ui/cityPanel/k07b-p2.ts:524 (String, długość listy)
  31. ui-city.ftl:205 kcs-trasy-handlowe-z-budynkiem „({ $aktywneTrasyCoun } aktywnych …)” | dziś „1 aktywnych”, „2 aktywnych” | 1 aktywna / 2–4 aktywne / 5+ aktywnych | src/ui/cityPanel/k03-cards.ts:467 (String)
  32. ui-city3.ftl:158 k08d-handel-trasy-handlowe-z-budynkiem | jak 31 | jak 31 | src/ui/cityPanel/k08d-handel.ts:175 (String)
  33. ui-diplomacy.ftl:235 dtbt-wybierz-czas-umowy-od „od 1 do { $maxTurns } tur” | niejednoznaczne (po „do” z cyfrą: „do 2 tur” vs „do 2 tury”) | do decyzji właściciela | src/ui/diplomacyTradeBasket.ts:1340, 1368 (String)

  Pominięte jako poprawne lub nie-licznikowe: skróty „jedn.”, „cyw.”, „os.”, „szt.”, „pkt” (niezmienne); „Zaznaczono { $picked } z” (brak rzeczownika); wyrażenia z $label/$daninaLbl (rzeczownik z danych); klucze z gotowym „5+ jednostek” (k06b-garnizon-5-jednostek) i „units-count” (probe, wyjątek pl:units-count:many już istnieje).

BLOKADY: brak blokad wykonania. Zewnętrznie: K6 (CI na branchu) wymaga pusha przez dział. Zmiana src/ (przekazywanie liczb zamiast String(n)) potrzebna dla pozycji K5 i nie wchodzi w tę paczkę. Pozycje 7, 16, 33 i część 4, 20–21 wymagają decyzji właściciela lub potwierdzenia typu argumentu.

RUNDY: 1/5 (Operator, runda 1). Brak wyjść poza limit.

NASTĘPNY KROK: Evaluator (haiku/high) na gałęzi claude-wip/d5-odmiana-pl, potem Final Control. Pozycje K5 1–33 jako kandydat na osobną pozycję po decyzji właściciela co do zmian w src/. Zauważone poza zakresem (do ewentualnego zgłoszenia, nie zrobione): (a) formatPl.ts/pin web nadal ma błąd „22 jednostek” (gra/ nietknięte, odstępstwo zamierzone); (b) shown: String(n) zapisze ułamek z kropką („1.5”), co nie ma znaczenia dopóki wywołania przekazują liczby całkowite; (c) znak „¤” w dddy-lacznie-turns-przez-turns2 (pozycja K5-13).

DEPLOY/PUSH: NIE WYKONANO

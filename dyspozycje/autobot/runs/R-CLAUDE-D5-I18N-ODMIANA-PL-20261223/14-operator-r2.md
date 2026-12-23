STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODMIANA-PL-20261223
GOAL: Teksty fpl-units, fpl-cities i fpl-queues mają poprawną polską odmianę dla każdej liczby, a pozostałe błędy odmiany są policzone i opisane.
ZMIANY/COMMIT: gałąź claude-wip/d5-odmiana-pl (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-odmiana-pl), baza = commit r1 a121542cc. Commit rundy 2 = HEAD gałęzi; zawiera kod i ten raport (pełny SHA w polu commit odpowiedzi). Pliki dodane po nazwie (bez git add -A):
  - src-tauri/frontend-v2/src/ui/formatPlI18n.ts: TYLKO komentarz nagłówkowy (ustalenie 2). Kod bez zmian.
  - src-tauri/frontend-v2/src/ui/i18nValues.test.mjs: TYLKO komentarz (ustalenie 3). Test bez zmian.
  - dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-ODMIANA-PL-20261223/14-operator-r2.md (ten raport).
  - NIE zmieniano: locales/** (K5, patrz niżej), formatPlOdmiana.test.mjs, tools/i18n-parity.exceptions.json, gra/, Rust, pliki pozycji 12 i 28. Plik 11-evaluator-r1.md pozostaje nieśledzony i nie jest dodany do commita (jak w r1).

USTALENIA FINAL CONTROL R1 — ODPOWIEDŹ:
  1. [important, K5] NIE POPRAWIONO w locales/pl (świadomie). Lista kandydatów: 48 kluczy (37 z liczebnikiem + 11 z rzeczownikiem masowym), patrz sekcja K5. Powód: powyżej 15 progu, a każde zweryfikowane wywołanie w src/ przekazuje napis (String(...)) albo napis-literał, więc selektor liczby mnogiej nie działa. Zweryfikowane w @fluent/bundle 0.19.0 na prawdziwym module: argument liczbowy 1/2/5 daje kategorię („jeden”/„kilka”/„wiele”), a napis "1"/"2"/"5" zawsze trafia do *[other] („wiele”). Sama zmiana locales nie poprawiłaby żadnego ekranu. Poprawka wymaga zmiany src/ (przekazanie liczby albo osobnego argumentu formy), co wykracza poza dispatch. Dla uczciwości: r1 podała 33 kandydatów; przegląd r2 dodał 4 klucze z liczebnikiem (session-map-summary, save-saved, err-field-power-count, hd-brutto-income-pkt-pieniadza) i 11 kluczy z rzeczownikiem masowym (Praca, złoto), w tym ui-empire.ftl:98 i :102, które FC wskazał do potwierdzenia: oba potwierdzone (zob. tabelę B).
  2. [nit] formatPlI18n.ts:2 — DECYZJA: NAPRAW (komentarz). Plik był poza allowlistą dispatchu, a dispatch dopuszcza go tylko dla $n nie będącego liczbą. $n jest liczbą (Fluent dostaje liczbę JS, `shown` to String(n)), więc kod zostaje nietknięty, a zmieniono wyłącznie zdanie, które przestało być prawdziwe po r1. Ta decyzja wymaga akceptacji Final Control.
  3. [nit] i18nValues.test.mjs:29–31 — NAPRAW: komentarz doprecyzowany. Test sprawdza tylko zbiór samples (0…30, 101, 102, 1000, 12345), a pełny zakres 0…1000 wobec bazy i CLDR jest w formatPlOdmiana.test.mjs.
  4. [nota] K1: wartości ułamkowe i ujemne — bez zmian (nie testowano). Potwierdzone w kodzie: wszystkie wywołania count/fpl-* przekazują liczniki całkowite (unitCount, cities.length, activeQueues, below, stackCount, hiddenCount). Nie blokuje, zgodnie z oceną FC.

TESTY (po zmianach; wall/user w s; wall zawyżony przez równoległe tematy na 4 rdzeniach):
  - typecheck (tsc --noEmit): rc 0.
  - check (self-test, check-no-logic-imports, verify-pin-copies, verify-repin-ui2/ui3/r4): rc 0, niezgodnych=0 we wszystkich weryfikatorach.
  - test:i18n: rc 0, 0 fail.
  - harness:i18n: rc 0, WYNIK: PASS (user 1.8 s, wall 2.3 s).
  - harness:newgame: rc 0, run-repin-ui2f-baza: oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0 (user 22.2 s, wall 102.7 s).
  - node --test wszystkich 39 plików *.test.mjs w src i tools: rc 0, tests 289, pass 289, fail 0 (user 57.9 s, wall 67.4 s).
  - git diff --check: rc 0.
  - Uwaga procesowa: pierwsze równoległe uruchomienie typecheck/check/test:i18n nie zapisało logów (zmienna ścieżki nie przeszła do podpowłoki, rc 254). Powtórzono je poprawnie; wyniki powyżej pochodzą z powtórki. Dla typecheck/check/test:i18n w powtórce nie mierzono czasu CPU.
  - Cargo: nie uruchamiano (brak zmian w Rust); katalog CARGO_TARGET_DIR nie powstał w worktree (sprawdzone), nic do usunięcia.
  - Mutacja: nie dotyczy (zmiany są wyłącznie w komentarzach; testy K1/K2 nietknięte).
  - K6 (CI na gałęzi): NIE WYKONANO (po pushu przez dział).

K5 — LISTA KANDYDATÓW (48; NIE wyczerpująca)
Metoda: grep po locales/pl/*.ftl na `{ $x }` bezpośrednio przed rzeczownikiem z listy (liczebnikowe i masowe), z pominięciem linii zawierających `[` (selektory). Skróty niezmienne pominięte (jedn., cyw., os., szt., pkt, PN, PW, Sz, mieszk.); „Zaznaczono { $picked } z” bez rzeczownika pominięte; wyrażenia z $label/$daninaLbl (rzeczownik z danych) pominięte. Każde wywołanie w src/ sprawdzone.
Nie przeszukano: rzeczowników spoza listy, linii z selektorami w tej samej wiadomości, plików poza locales/pl. Wykluczenie pozostałych wymaga pełnego przeglądu.
Wspólna przyczyna: wszystkie 48 kluczy ma w src/ wywołanie z String(...) lub napisem-literałem. Poprawka = zmiana src/ (liczba zamiast napisu), więc żaden klucz nie jest poprawialny samym locales.

Tabela A — liczebnik + rzeczownik (37). Format: klucz | plik:linia | dziś (błąd) | poprawnie (1 / 2–4 / 5+) | wywołanie src
  1. ng-city-limit-opt | newgame.ftl:146 | „{n} miast” dla 1–4, 22–24… (dziś poprawnie dla 10/15/20) | miasto / miasta / miast | newGameFlow.ts:1928, 2408–2411: napisy '10','15','20' (ukryte, latentne)
  2. ng-matrix-note | newgame.ftl:78 | „1 wskaźników” | wskaźnik / wskaźniki / wskaźników | newGameFlow.ts:1409 String
  3. hd-duza-liczba-osiedla-miast | ui-hud.ftl:56 | „1 miast”, „2 miast” | miasto / miasta / miast | hud.ts:1159 String
  4. hd-podsumowanie-summary-surowcow | ui-hud.ftl:72 | „1 surowców” | DO DECYZJI: argument to napis (w tekście opcja „OK / wszystkie”) | hud.ts:1230 String
  5. hd-mozna-zwerbowac-rekrutekw-peln | ui-hud.ftl:50 | „1 pełnych jednostek” | pełna jednostka / pełne jednostki / pełnych jednostek | hud.ts:1147 String
  6. hd-manpower-rekrfull-mozesz-zwerb | ui-hud.ftl:94 | jak 5 | jak 5 | hud.ts:1527 String
  7. hd-koszt-jednej-jednostki-kosztje | ui-hud.ftl:93 | „1 rekrutów” | DO DECYZJI: wartość kosztu może być ułamkiem | hud.ts:1525 String
  8. urc-buy-many | ui-panels.ftl:202 | „Rekrutuj 5 jednostki” | (biernik) 2–4 jednostki / 5+ jednostek; klucz dla q > 1 | unitRecruitCard.ts:376 String
  9. ttvw-rate-tur-przy-rate2 | ui-cards.ftl:146 | „≈ 1 tur”, „≈ 3 tur” | 1 tura / 2–4 tury / 5+ tur | techTreeView.ts:741 String
  10. k06b-garnizon-odfortyfikuj-wszystkie-hiddenc | ui-city2.ftl:229 | „wszystkie 5 jednostki” | 2–4 jednostki / 5+ jednostek | k06b-garnizon.ts:146 String
  11. k07b-p1-grozi-bunt-revoltgraceremai-tu | ui-city2.ftl:465 | „1 tur”, „2 tur” | 1 tura / 2–4 tury / 5+ tur | k07b-p1.ts:225 String
  12. dddy-wymiana-co-ture-przez | ui-panels2.ftl:206 | „przez 1 tur”, „przez 2 tur” | 1 turę / 2–4 tury / 5+ tur | diplomacyDealDisplay.ts:298 String
  13. dddy-lacznie-turns-przez-turns2 | ui-panels2.ftl:192 | jak 12; ZNAK „¤” w środku zdania (prawdopodobna literówka, nie odmiana) | 1 turę / 2–4 tury / 5+ tur; „¤” do wyjaśnienia | diplomacyDealDisplay.ts:49 String
  14. dddy-lacznie-turns-label-przez | ui-panels2.ftl:193 | błędne tylko końcowe „tur” | jak 13 (rzeczownik $label pochodzi z danych) | diplomacyDealDisplay.ts:66 String
  15. edpl-glod-wojska-za-zywnosckarencja | ui-empire.ftl:522 | „za 1 tur”, „za 2 tur” | za 1 turę / za 2–4 tury / za 5+ tur | empireDetailPanel.ts:4143 String
  16. edpl-z-citizenrescount-surowcow-wym | ui-empire.ftl:297 | „z N surowców wymaganych” | DO DECYZJI: przyimek „z” + rząd dopełniacza | empireDetailPanel.ts:2734 String
  17. k04c-kultura-borderradius-pierscieni | ui-city.ftl:273 | „+1 pierścieni”, „+2 pierścieni” | +1 pierścień / +2–4 pierścienie / +5 pierścieni | k04c-kultura.ts:68 String
  18. k04d-kultura-borderradius-pierscieni-wokol | ui-city.ftl:611 | jak 17 | jak 17 | k04d-kultura.ts:52 String
  19. k08e-karty-b-borderradius-pierscieni-wokol | ui-city3.ftl:426 | jak 17 | jak 17 | k08e-karty-b.ts:103 String
  20. k04c-wyzywienie-ludnoscabsolutna-osob | ui-city.ftl:410 | „≈ 1 osób” (błąd tylko dla małych wartości) | 1 osoba / 2–4 osoby / 5+ osób, pod warunkiem liczby; argument to wynik formatManpowerK (napis): DO DECYZJI | k04c-wyzywienie.ts:65 String(formatManpowerK)
  21. k04d-zycie-osobrazem-osob | ui-city.ftl:674 | jak 20 | jak 20 (DO DECYZJI jak 20) | k04d-zycie.ts:139 String(formatManpowerK)
  22. k08e-karty-a-osobrazem-osob | ui-city3.ftl:375 | jak 20 | jak 20 | k08e-karty-a.ts:167 String(formatManpowerCompact)
  23. k08e-magazyn-osobrazem-osob | ui-city3.ftl:513 | jak 20 | jak 20 | k08e-magazyn.ts:123, 386 String(formatManpowerCompact)
  24. k04d-zycie-max-popcapaktualny-mieszkancow | ui-city.ftl:688 | „max 1 mieszkańców”, „max 2 mieszkańców” | 1 mieszkaniec / 2–4 mieszkańcy / 5+ mieszkańców | k04d-zycie.ts:164 String
  25. k08e-karty-a-max-popcapaktualny-mieszkancow | ui-city3.ftl:389 | jak 24 | jak 24 | k08e-karty-a.ts:200 String
  26. k07b-p1-pelny-zasieg-borderr-pol | ui-city2.ftl:503 | „~1 pól”, „~3 pól” | ~1 pole / ~2–4 pola / ~5+ pól | k07b-p1.ts:592 String
  27. k07b-p1-pelny-zasieg-total-pol | ui-city2.ftl:519 | jak 26 | jak 26 | k07b-p1.ts:677 String
  28. k06b-garnizon-total-pol-roboczy-kultura | ui-city2.ftl:257 | jak 26 | jak 26 | k06b-garnizon.ts:213 String
  29. bmhd-zywnosc-powstaje-tylko-na | ui-panels2.ftl:40 | „1 pól czeka”, „2 pól czeka” | 1 pole czeka / 2–4 pola czekają / 5+ pól czeka | buildModeHud.ts:623 String
  30. k07b-p2-wgraj-nazwa-budynki-pozycji | ui-city2.ftl:572 | „1 pozycji”, „2 pozycji” | 1 pozycja / 2–4 pozycje / 5+ pozycji | k07b-p2.ts:524 String (długość listy)
  31. kcs-trasy-handlowe-z-budynkiem | ui-city.ftl:205 | „1 aktywnych”, „2 aktywnych” | 1 aktywna / 2–4 aktywne / 5+ aktywnych | k03-cards.ts:467 String
  32. k08d-handel-trasy-handlowe-z-budynkiem | ui-city3.ftl:158 | jak 31 | jak 31 | k08d-handel.ts:175 String
  33. dtbt-wybierz-czas-umowy-od | ui-diplomacy.ftl:235 | „do 2 tur” | DO DECYZJI: forma po „do N” | diplomacyTradeBasket.ts:1340, 1368 String
  34. session-map-summary (NOWY) | session.ftl:34 | „(1 kafli)”, „(2 kafli)” | 1 kafel / 2–4 kafle / 5+ kafli | main.ts:340 String (lub t(...) dla braku wartości)
  35. save-saved (NOWY) | session.ftl:73 | „(1 znaków)”, „(2 znaków)” | 1 znak / 2–4 znaki / 5+ znaków (liczba bajtów) | saveLoadPanel.ts:66 String
  36. err-field-power-count (NOWY) | ui-errors.ftl:11 | „żądano 1 jednostek”, „żądano 2 jednostek” | (biernik) 1 jednostkę / 2–4 jednostki / 5+ jednostek | fieldPower.ts:71 String
  37. hd-brutto-income-pkt-pieniadza (NOWY) | ui-hud.ftl:79 | „z 1 aktywnych tras handlowych”, błąd też dla 2–4 | DO POTWIERDZENIA: forma po „z” (dopełniacz) dla 1 i 2–4 | hud.ts:1256 String

Tabela B — rzeczownik masowy (11; Praca, złoto). Zasada: po liczbie zakończonej na 1 (poza 11) mianownik („1 Praca”, „1 złoto”), dla 2+ dopełniacz („Pracy”, „złota”). Klucz z „Praca/turę” w mianowniku błędny dla N ≠ 1.
  38. k04b-queue-kup-natychmiast-za-goldkoszt | ui-city.ftl:236 | „za 1 złota” | 1 złoto / złota (2+) | k04b-queue.ts:117 String
  39. k04b-queue-dodaj-do-kolejki-koszt | ui-city.ftl:237 | „· 1 pracy” | 1 praca / pracy (2+) | k04b-queue.ts:128 String
  40. k05b-karty-koszt-koszt-pracy | ui-city2.ftl:148 | „Koszt: 1 pracy” | 1 praca / pracy (2+) | k05b-karty.ts:630 String
  41. k06b-jednostki-zapas-calej-cywilizacji-pool | ui-city2.ftl:304 | „Zapas: 1 Pracy.” | 1 Praca / Pracy (2+) | k06b-jednostki.ts:146 String
  42. k06b-kolejki-szacunek-przy-pracabudynki-pra | ui-city2.ftl:333 | „+1 Pracy/turę” | 1 Praca/turę / Pracy/turę (2+) | k06b-kolejki.ts:212 String
  43. k06b-kolejki-sam-budynek-owneta-owneta2 | ui-city2.ftl:336 | jak 42 | jak 42 | k06b-kolejki.ts:220 String
  44. edpl-ulepszenia-utrzymanie-upkeep-p | ui-empire.ftl:79 | „−5 Praca/turę” | −1 Praca/turę / −N Pracy/turę (2+) | empireDetailPanel.ts:1334, 1486 String(Math.round/upkeep)
  45. edpl-auto-ulepszenia-ai-gracz | ui-empire.ftl:93 | „−5 Praca z puli” | jak 44 | empireDetailPanel.ts:1489 String
  46. edpl-cuda-na-mapie-cudakoszt | ui-empire.ftl:94 | jak 44 | jak 44 | empireDetailPanel.ts:1492 String
  47. edpl-pozostala-pula-n-pracy (FC: potwierdzono) | ui-empire.ftl:98 | „Pozostała pula: 1 Pracy” (ta sama linia ma poprawne „1 Praca” w stałym tekście) | 1 Praca / Pracy (2+) | empireDetailPanel.ts:1511 String(max)
  48. edpl-zamienic-amount-pracy-na (FC: potwierdzono) | ui-empire.ftl:102 | „Zamienić 1 Pracy na …?” | biernik: 1 Pracę / 5+ Pracy; 2–4 DO DECYZJI JĘZYKOWEJ | empireDetailPanel.ts:1536 String

Pozycje wymagające decyzji językowej lub właściciela (nie wpisywać bez tego): 4, 7, 16, 20–21, 33, 37, 48.

Przeglądnięte i pominięte jako poprawne: skróty niezmienne (jedn., cyw., os., szt., pkt, PN, PW, Sz, mieszk.) np. ui-city.ftl:98, ui-city2.ftl:216–217, ui-hud.ftl:75 („szt./turę”), ui-cards2.ftl:38 i 43 („pkt Pracy” — pkt jest niezmienne); klucz hard-coded k06b-garnizon-5-jednostek; probe units-count (wyjątek pl:units-count:many już istnieje).

Ustalenie przy okazji (nie w K5): dddy-lacznie-turns-przez-turns2 zawiera znak „¤” w środku zdania (pozycja 13); to prawdopodobnie błąd znaku, nie odmiany — do wyjaśnienia przez właściciela tekstów.

Poza zakresem tej rundy (zauważone, nie zrobione): formatPl.ts w gra/ nadal daje „22 jednostek” (odstępstwo zamierzone, K4); shown: String(n) przy ułamku da kropkę („1.5”), bez znaczenia dla obecnych wywołań.

K1–K6 — STAN PO RUNDZIE 2:
  - K1: PASS (bez zmian).
  - K2: PASS (bez zmian; dowód w formatPlOdmiana.test.mjs z r1 poprawce).
  - K3: PASS (bez zmian).
  - K4: PASS (bez zmian).
  - K5: LISTA (48 kandydatów, nic nie zmieniono w locales/pl poza fpl-*). Wymaga decyzji właściciela: osobna pozycja na zmiany w src/ (wszystkie 48 kluczy) i rozstrzygnięcie pozycji językowych.
  - K6: NIE WYKONANO (CI po pushu przez dział).

REGUŁA PRZECIW SAMOOSZUKIWANIU: zachowana; wynik Fluenta dla napis vs liczba sprawdzony na prawdziwym @fluent/bundle 0.19.0 (wynik: 2 → „kilka”, "2" → „wiele”, 1 → „jeden”, "1" → „wiele”).

BLOKADY: brak blokad wykonania. Zmiana src/ dla K5 jest poza dispatchem i wymaga decyzji właściciela. K6 wymaga pusha przez dział.

ATRYBUCJA: commit niesie linię „Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>” zgodnie z instrukcją atrybucji sesji, zamiast „Co-Authored-By: Claude <noreply@anthropic.com>” z dispatchu (ta sama rozbieżność jak w r1 i w obronie r1; do decyzji orkiestratora).

RUNDY: 2/5 (Operator, runda 2). Brak wyjścia poza limit.
NASTĘPNY KROK: Final Control (runda 2) na commicie rundy 2: akceptacja decyzji NAPRAW dla formatPlI18n.ts:2 (poza allowlistą, tylko komentarz) i decyzja o K5 (lista 48, bez zmian w locales). Bez integracji, bez pusha. Jeśli właściciel zleci zmiany w src/, to osobna pozycja z własnym dispatchem.
DEPLOY/PUSH: NIE WYKONANO

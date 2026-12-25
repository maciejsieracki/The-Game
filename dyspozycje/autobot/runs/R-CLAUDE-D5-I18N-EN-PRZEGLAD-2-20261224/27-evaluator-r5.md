# 27-evaluator-r5 — R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224
GOAL: Angielski gracz rozumie każdy tekst tak samo jak polski, a to samo pojęcie nazywa się wszędzie tak samo.
OCENIANY COMMIT: 73285dfb5d7d9861a68de2bab8c322ed71ea46ff (gałąź claude-wip/d5-en-przeglad-2)
BAZA: 772bb221774de88dd4a098aa1a9beb4f0e0cc8ba
WORKTREE OCENY: świeży, detached na 73285dfb5, usunięty po ocenie. Nic nie zmieniono, nic nie commitowano.

## ZMIANY/COMMIT

Diff względem bazy przeczytany w całości: 40 plików.
- runs/: raporty, 20-przeglad-r1.tsv (5060 wierszy danych).
- locales/en/: 15 plików, 150 zmienionych kluczy, 1 dodany (edpl-budynki-licznik), 1 usunięty (edpl-budynki; brak referencji w src/ ani tools/).
- locales/pl/ui-empire.ftl: tylko edpl-handel-handel i edpl-budynki-licznik (P3).
- src/rendering/visibleMapSvg.ts, src/ui/empireDetailPanel.ts: tylko P3.
- Testy i manifesty z oczekiwanymi tekstami: battlePanels/page.test.mjs, rendering/visibleMapSvg.test.mjs, tools/dom-harness/plural-variants.test.mjs, tools/i18n-plural*.test.mjs, tools/i18n-nazwy-z-kodu-tekst.test.mjs, tools/i18n-nazwy-z-kodu.exceptions.json, tools/i18n-web-divergence.json.
- Allowlista: zgodna. Brak zmian w gra/, Rust, workflow, WERSJE.md, .github.

## TESTY (uruchomione przeze mnie w świeżym worktree)

- `git diff --check` 772bb221..73285dfb5: RC 0.
- `tools/i18n/check-new-code-en.mjs --mode error --base 772bb221`: 0 trafień, 0 ostrzeżeń, allowed 3, RC 0.
- `npm run test:i18n`: 7/7, RC 0.
- `npm run typecheck`: RC 0. `npm run typecheck:harness`: RC 0. `npm run check`: RC 0.
- `node --test` po wszystkich 80 plikach `*.test.mjs` (src, tools): tests 735, pass 734, fail 0, skipped 1, RC 0.
- `npm run harness:i18n`: WYNIK PASS, RC 0. `harness:i18n:mutate`: RC 0. `harness:newgame`: RC 0.
- Repin z WEB = `git archive 9b019a7d8 gra/src gra/data`: run-repin-ui2c 752 wektorów, różnic 0; run-repin-ui3b 173 sceny, różnic 0; run-repin-ui3c 696 przypadków, różnic 0; run-repin-ui3d 10×2 scen, różnic 0. RC 0 każdy.
- `cargo +1.100.1 test --locked` w rust-port/i18n: 6 passed, 0 failed, RC 0. Katalog target prywatny, usunięty.
- Aplikacja natywna Tauri nie była uruchamiana.

## KRYTERIA P1–P7

- P1 spełnione. tsv: 5060 wierszy danych i nagłówek, 9 pól w każdym wierszu, 0 duplikatów. Pokrycie: 4698 z 4698 kluczy locales/pl, 100% kluczy locales/en. Rozkład ocen: dobrze 4961, zły termin 45, sztywne, ale poprawne 37, błąd sensu 5, DO DECYZJI CZŁOWIEKA 5, błąd terminu 2, błąd odmiany 2, OTWARTE 3. Raport nie podaje liczb na plik w tabeli (są wyprowadzalne z tsv); patrz ustalenie 9.
- P2 spełnione w zakresie 54 wierszy błędów (zły termin 45, błąd sensu 5, błąd terminu 2, błąd odmiany 2). Dla każdego wartość w locales/en jest zgodna z kolumną EN_po (0 rozbieżności). Teksty sztywne nie zostały przepisane. Kategoria „urwane zdanie" nie występuje w tsv (0 wierszy); fragmenty typu `dnml-ponownie`, `bbhd-decyzji`, `edpl-racje-biezacy-poziom-wyzywieni` są składane w kodzie i po złożeniu poprawne.
- P3 spełnione. „+N handel": edpl-handel-handel ma odmianę PL (one/few/many/other) i selektor EN. „1 budynki": edpl-budynki-licznik (PL one/few/many/other, EN one/other), użyte w empireDetailPanel.ts. Aria-label mapy: visibleMapSvg.ts nie ustawia już polskiego aria-label; main.ts:552 ustawia `t('session-map-aria')` i odświeża go przy zmianie języka (drawMapLabel w redraws).
- P4 spełnione. Skrypt porównał wszystkie zmienione klucze EN i PL z bazą: zbiór zmiennych `{ $… }` identyczny; liczba selektorów identyczna, z jednym wyjątkiem zamierzonym przez P3 (edpl-handel-handel, +1 selektor). PL zmieniony wyłącznie w P3.
- P5 spełnione z zastrzeżeniem. Słowniczek w 24-obrona-r4 §2: 41 wierszy + 10 rzeczowników = 51 pozycji, przekroczenie „ok. 40" uzasadnione. Sprawdzone w wartościach EN: 0 × „SP", 0 × „PN", 0 × „Assault", 0 × „Research cost", 0 × „epoch", 0 × „tile" (poza kluczami `tile-*` i słowami „Projectiles", „Hostile"). Zastrzeżenia: ustalenia 3 i 4.
- P6 spełnione. Testy zielone; oczekiwane teksty EN zaktualizowane we wszystkich testach, które je cytują. Dodano 3 znaczniki `i18n-allow` (nazwy-z-kodu-tekst l.42 i l.44; odmiana edpl-budynki-licznik, linia PL) i 1 wpis w exceptions.json (cac-garrison-units). Każdy ma uzasadnienie w komentarzu. Uzasadnienia są zgodne z kodem (fixture PL musi zostać polski).
- P7 NIE WYKONANO (CI po pushu, poza zakresem oceny; nie push).

## PRÓBA ANTYSAMOOSZUKIWANIA

Wylosowałem 100 z 4961 wierszy „dobrze" (`shuf --random-source` z ziarnem 20261225) i przeczytałem je sam. Lista: /tmp/claude-0/s/978716030049/scratchpad/sample100.tsv.
- Przeoczone błędy: 2 (ustalenia 1 i 2). Próg FAIL (więcej niż 5) nie został przekroczony.
- Uwaga: przy n=100 to około 2%. Dla 4961 wierszy „dobrze" oznacza to szacunkowo kilkadziesiąt pozostałych błędów, z szerokim przedziałem niepewności. Cel „każdy tekst" nie jest więc potwierdzony dla całego zbioru „dobrze".

## USTALENIA

1. locales/en/ui-misc3.ftl:22 `eohd-kultury = culture`. Renderowane w src-tauri/frontend-v2/src/ui/empireOverlayHud.ts:82 jako „Empire: 12 culture · +3/t · 4 cities". Rzeczownik po liczbie bez formy jednostki jest błędem angielszczyzny. Wiersz w tsv oceniony jako „dobrze". Oczekiwana poprawka (tylko locales/en): `eohd-kultury = Culture pts`, zgodnie z parzystością „Culture pts" w słowniczku, lub „culture points". PL („kultury") poza P3, nie ruszać.
2. locales/en/ui-diplomacy.ftl:255 `dtbt-miasto-do-oddania = City to give away` oraz :259 `dtbt-miasto-do-oddania-wycena = City to give away (PW valuation; only in peace)`. „Give away" czytane jest jako bezpłatne oddanie. PL „Miasto do oddania" w koszyku wymiany (src-tauri/frontend-v2/src/ui/diplomacyTradeBasket.ts:1731, :1779) oznacza miasto przekazywane w traktacie. Oczekiwana poprawka (tylko locales/en): „City to hand over" i „City to hand over (PW valuation; only in peace)".
3. (nit, spójność terminu epoki) locales/en/ui-cards.ftl:129–132 (`ttvw-epoka = Era`, `ttvw-kamienia = Stone`, `ttvw-brazu = Bronze`, `ttvw-zelaza = Iron`) składane w src-tauri/frontend-v2/src/ui/techTreeView.ts:615 jako „Era Bronze". Te same epoki w locales/en/newgame.ftl:31 (`ng-epoch-braz = Bronze Age`), :33 (`ng-epoch-zelazo = Iron Age`) i locales/en/ui-cards.ftl:106 (`spr-epoka-x17b-elaza = Iron Age`). Słowniczek mówi, że „Stone/Bronze/Iron Age zostają jako nazwy epok", więc jedno pojęcie ma dwie formy. Oczekiwana poprawka: wybrać jedną formę. Zmiana samych locales/en nie wystarcza, bo złożenie jest w techTreeView.ts (poza allowlistą); w takim wypadku osobny temat.
4. (nit, słowniczek) „contentment" obok „Happiness": locales/en/ui-city.ftl:379 (k04c-porzadek-zamoznosc-w-poziom-bonus) i locales/en/ui-city3.ftl:476 (k08e-karty-b-zamoznosc-w-poziom-bonus) mają „contentment bonus". Słowniczek w 24-obrona-r4 §2 podaje „contentment: 0 zmian", czyli odrzucony wariant zostaje w dwóch liniach. To sprzeczne z P5 („odrzucone warianty z liczbą zmian"). Oczekiwana poprawka: „Happiness bonus" w obu liniach (locales/en) i korekta wiersza słowniczka.
5. (nit, procedura) 24-obrona-r4 §1 pkt 3 oznacza ng-sum-easy (locales/pl/newgame.ftl:213, „Latwy") i ng-city-limit-hint (locales/pl/newgame.ftl:150, wyciek fragmentu „/ EN: base limit…") jako „DO DECYZJI CZŁOWIEKA". Web rozstrzyga oba przypadki: gra/data/ui-params.json:88 ma „Łatwy", a gra/src/ui/newGameFlow.ts:1808 nie ma fragmentu EN. Dispatch nakazuje w takim wypadku nie pytać właściciela. Poprawnie nie naprawiono w tym temacie, bo PL jest poza allowlistą (P3). Powinno to być odnotowane jako osobny temat, a nie decyzja właściciela. Nie wlicza się do tego tematu.
6. (poza zakresem, pre-existing) Stałe literały EN `${n} hex` bez t() i bez odmiany (np. „2 hex"): src-tauri/frontend-v2/src/ui/cityPanel/k05b-jednostki.ts:130–134 oraz src-tauri/frontend-v2/src/ui/empireOverlayHud.ts:98 (`' hex'`). Ten drugi nie jest wymieniony w 24-obrona-r4 §BLOKADY (tam: unitAdapter.ts, k05b-jednostki.ts, unitInfoCard.ts). Oczekiwana poprawka: osobny temat poza allowlistą TS.
7. (udokumentowany wyjątek) locales/en/ui-notices.ftl:15 `cac-garrison-units = {""} unit(s)` i wpis w tools/i18n-nazwy-z-kodu.exceptions.json. Liczba jest sklejana poza kluczem w src-tauri/frontend-v2/src/ui/cityAttackChoice.ts:183, więc selektor liczby nie działa. Uzasadnienie wyjątku jest zgodne z kodem. Oczekiwana poprawka: osobny temat (zmiana kodu poza allowlistą).
8. (proces) Raporty Ewaluatora r2–r4 (15-evaluator-r2.md, 19-evaluator-r3.md, 23-evaluator-r4.md) i Final Control r1–r2 (13, 17) nie są w commicie; w worktree są nieśledzone. Dispatch wymaga raportów w runs/<ID>/. Przed integracją dołączyć albo jawnie uznać za poza zapisem. Raport 26-operator-r5.md też jest nieśledzony.
9. (nit, P1) Raport obrony nie zawiera tabeli liczb na plik, o które prosi P1 („liczby na plik i ocenę w raporcie"). Dane są w tsv, np. ui-city 654, ui-city3 576, ui-city2 564, ui-empire 524, ui-diplomacy 462, data 362. Dopisać tabelę.

## OCENA WYNIKU

- Gates (wszystkie wymienione w dispatchu): zielone.
- Zakres: zgodny z allowlistą, bez zmian poza nią.
- Kryteria P1–P6: spełnione z notami 1–9. Sample rule: 2 przeoczone błędy z 100 (próg FAIL: więcej niż 5).
- Werdykt: PASS-WITH-NOTES. defenseNeeded=true, bo ustalenia 1 i 2 są realnymi błędami EN w zakresie tematu i da się je naprawić zmianą samych locales/en. Ustalenia 3–9 są nitami, poza zakresem albo procesowe.

## RUNDY

5/5 (limit). Poprawka ustaleń 1–2 to runda 6, czyli zgodnie z dispatchem LIMIT-5-EXCEEDED. Decyzja wymagana (orkiestrator lub właściciel): albo przyjąć temat z notami 1–9 (ustalenia 1–2 jako znane braki), albo wykonać poprawkę 1–2 jako wyjątek od limitu.

## NASTĘPNY KROK

Final Control r5 na commicie 73285dfb5, z tą oceną. Przed READY_FOR_DEPLOY rozstrzygnąć ustalenia 1–2 (decyzja z pkt RUNDY).

## DEPLOY/PUSH

NIE WYKONANO

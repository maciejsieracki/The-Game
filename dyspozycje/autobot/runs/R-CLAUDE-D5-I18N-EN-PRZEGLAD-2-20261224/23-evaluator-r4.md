# 23-evaluator-r4 — R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224
GOAL: Angielski gracz rozumie każdy tekst tak samo jak polski, a to samo pojęcie nazywa się wszędzie tak samo.
OCENIANY COMMIT: ec58a4a1b80ea47a8c3521196a1a247fe25e056e (gałąź claude-wip/d5-en-przeglad-2, runda 4)
WORKTREE OCENY: świeży `git worktree add --detach` na ec58a4a1b, usunięty po ocenie.
BAZA DISPATCHU: 772bb221774de88dd4a098aa1a9beb4f0e0cc8ba (ancestor ec58a4a1b: tak)

## WERDYKT

FAIL. Wady w zakresie tematu: (1) pojęcie „heks/kafel” ma w EN dwie nazwy, co łamie P5 i GOAL; operator odłożył to jako DECISION_REQUIRED, choć to nie jest pytanie o web, tylko wybór nazwy słownikowej, który dispatch każe rozstrzygnąć w raporcie; (2) w tej serii przepisano czytelne angielskie „Science pts” na nieobjaśnioną skrótkę „SP” w 4 kluczach, co cofa sens dla gracza angielskiego i łamie parzystość z kluczem „Culture pts” w tym samym panelu. Pozostałe kryteria są spełnione (szczegóły niżej).

## ZMIANY/COMMIT (zakres diffu względem bazy)

- Diff 772bb221 → ec58a4a1b: 37 plików, +6311 / −97. Wszystkie w allowliście:
  - locales/en/** (zmiany wartości EN, bez zmian zmiennych);
  - locales/pl/ui-empire.ftl — tylko P3: `edpl-handel-handel` (selektor) i `edpl-budynki` → `edpl-budynki-licznik` (selektor). Inne klucze PL nietknięte (zgodnie z allowlistą P3);
  - src-tauri/frontend-v2/src/rendering/visibleMapSvg.ts i ui/empireDetailPanel.ts — tylko P3 (aria-label przeniesiony do wywołującego; licznik budynków i handlu przez selektor);
  - testy: battlePanels/page.test.mjs, rendering/visibleMapSvg.test.mjs, tools/i18n-plural*.test.mjs, tools/dom-harness/plural-variants.test.mjs (oczekiwane teksty i nazwy testów);
  - manifesty: tools/i18n-web-divergence.json (2 wpisy plural), tools/i18n-nazwy-z-kodu.exceptions.json (1 wpis z uzasadnieniem);
  - runs/ (tsv, raporty).
- Brak zmian w Rust, workflow, gra/, WERSJE.md, .github.
- Commit nie zawiera niepotrzebnych plików kodu poza allowlistą.

## TESTY (własne, świeży worktree na ec58a4a1b)

- P1 (pokrycie tsv): tsv = 5060 wierszy danych, 9 pól w każdym, 0 duplikatów. Zbiór kluczy tsv = unia kluczy locales/pl (4698) i locales/en/data.ftl (362): brak braków i nadmiarów. Kolumny PL i EN zgodne z plikami (jedyne rozbieżności to artefakty mojego prostego parsera przy wieloliniowych wartościach `bpan-units` i cudzysłowach w `bend-hint`/`edpl-produkcja-nauki-wygaszony-pase`; nie są to błędy tsv).
- Oceny w tsv: dobrze 4946; zły termin 50; sztywne, ale poprawne 37; skrót PL w EN 10; błąd sensu 5; DO DECYZJI CZŁOWIEKA 5; błąd terminu 2; błąd odmiany 2; OTWARTE (PL, poza P3) 2; OTWARTE (defekt weba, poza P3) 1.
- Losowanie anty-samooszukiwania: `random.Random(4242).sample` ze 100 wierszy ocenionych „dobrze” (z 4946). Przeczytałem wszystkie 100 par PL–EN (4 z nich z pełnymi wartościami, bo podglądy były obcięte: kcs-surowce-w-zasiegu-tego, k04c-zamoznosc-w-0-karazero-dalej, k08e-magazyn-osobrazem-osob, edpl-wylacznie-gdy-miasto-ma). Przeoczonych błędów sensu: 0 (próg FAIL: >5). Nie oznacza to, że reszta jest bez wad: patrz ustalenia 1–2, które losowanie nie objęło, bo dotyczą spójności terminologii, nie pojedynczych tekstów.
- Zmienne i liczba form (P4): porównanie baza vs HEAD dla 77 zmienionych kluczy: brak zmian zbioru `$zmiennych` poza dwoma kluczami P3 (`edpl-handel-handel` dostaje `$handelNum`, to zamierzone). Liczba wariantów zmieniła się tylko w P3.
- P3 (przykłady z wyzwalacza):
  - „+N handel”: PL `[one] handel / [few] handlu / [many] handlu / *[other] handlu`; EN dwa identyczne warianty „from trade” (wymóg parzystości K2, uzasadnione w raporcie; akceptuję jako ograniczenie testu, nie błąd).
  - „1 budynki”: PL `edpl-budynki-licznik` z `[one] budynek / [few] budynki / [many] budynków`; EN `[one] building / *[other] buildings`. Poprawne.
  - aria-label mapy: `visibleMapSvg.ts` nie ustawia już etykiety; `main.ts:552` ustawia `t('session-map-aria', …)`, `main.ts:557–558` wywołuje raz i przy redraw. Klucz `session-map-aria` istnieje w PL i EN. Poprawne.
- Bramki (wynik świeży):
  - `npm run test:i18n`: 7/7 pass, RC 0.
  - `npm run typecheck`: RC 0.
  - `node --test` po 80 plikach *.test.mjs (src/ i tools/): 735 testów, 734 pass, 0 fail, 1 skipped, RC 0.
  - `npm run harness:i18n`: PASS, RC 0. `npm run harness:i18n:mutate`: RC 0 (mutanty czerwone zgodnie z oczekiwaniem). `npm run harness:newgame`: RC 0.
  - `npm run check`: RC 0 (verify-port-completeness, verify-pin-copies, verify-repin-*).
  - `cargo test --locked` w rust-port/i18n: 6 passed, 0 failed, RC 0. Prywatny CARGO_TARGET_DIR usunięty po bramce.
  - `tools/i18n/check-new-code-en.mjs --mode error --base 772bb221`: 0 trafień, 0 ostrzeżeń, RC 0.
  - `git diff --check 772bb221 HEAD`: RC 0.
- Repin (web, pin 9b019a7d8): nie powtarzałem `harness:repin-*` z archiwum web; operator podaje RC 0 z różnic=0. Ta zmiana nie dotyka kodu pinowanego, więc nie jest to luka w ocenie.
- Nie uruchamiałem natywnej aplikacji Tauri (zgodnie z dispatchem).

## USTALENIA

1. [important, P5 + GOAL] „heks/kafel” — jedno pojęcie mapy, dwie nazwy EN. Dowód:
   - locales/en/session.ftl:86 `hex-title = Tile q={ $q }, r={ $r }`, a w tym samym pliku :87 `hex-off-map = Hex outside the map.` (PL: `hex-title = Kafel q=…`, `hex-off-map = Heks poza mapą.`).
   - locales/en/ui-city3.ftl:62 `k08c-praca-praca-to-surowiec-z = Labour 🔨 is a resource from surrounding tiles (👤 on hexes)…` — dwa terminy w jednym zdaniu.
   - Liczba linii w locales/en z „tile” (całe słowo, bez wielkości liter): 85; z „hex”: 64 (operator podaje 134/83 przy liczeniu wystąpień; wniosek ten sam). Operator sam zapisał w §2 raportu r4, że „Heks” i „Kafel” są rozdzielone w tabeli „tylko dlatego, że EN ma dwie nazwy”, a P5 wymaga jednej nazwy na pojęcie. Słownik ma też 52 pozycje, przy celu „do ok. 40”.
   - Oczekiwana poprawka: wybrać jedną angielską nazwę (np. „tile” lub „hex”, z uzasadnieniem częstością i sensem), zastosować ją w całym locales/en (w tym `hex-title`, `hex-off-map`, `amppl-heks`-odpowiedniki, `data-setting-map_size-desc-*`, `data-menu-desc-*_hex`, `ng-seat2-distance`, `k08c-praca-praca-to-surowiec-z*`), zaktualizować oczekiwane teksty w testach i harnessach, które je cytują (najpierw `git grep` po nowych i starych frazach), a w §2 raportu wpisać jedną nazwę bez wiersza „UWAGA”. Nie zmieniać PL (poza allowlistą P3).
   - Operatorska klasyfikacja „DECISION_REQUIRED” dla tej sprawy jest niezgodna z dispatchem: wybór nazwy w słowniku to zadanie tego tematu, a nie pytanie do właściciela.

2. [important, P2 + GOAL, regresja wprowadzona w tej serii] „PN” → „SP” bez rozwinięcia, kosztem czytelnego angielskiego terminu. Dowód:
   - Baza 772bb221: w locales/en 4 linie „Science pts” (czytelne dla gracza angielskiego). W HEAD: 0 linii „Science pts”, 22 linie „SP”, a w locales/en nie ma żadnego rozwinięcia skrótu „SP”.
   - Zmienione klucze, w których EN był czytelny: locales/en/ui-city2.ftl:431 `k07a-fundament-pkt-nauki-ture = SP/turn` (było „Science pts/turn”); locales/en/ui-hud.ftl:31 `hd-duza-liczba-stock-pkt = Large number: { $stock } SP (…)`; locales/en/ui-hud.ftl:32 `hd-brutto-rate-netto-rate2 = GROSS … SP/turn …`; locales/en/ui-shared.ftl:8 `nk-cost-suffix = {""} SP` (było „science pts”).
   - Równoległy klucz w tym samym panelu: locales/en/ui-hud.ftl:73 `hd-duza-liczba-stock-pkt-2 = Large number: { $stock } Culture pts (empire stock)`. Po zmianie „Science” jest skrótem, a „Culture” pełnym słowem, więc naming w panelu jest niespójny.
   - Web (pin 07d2fbd72) nazywa to pojęcie pełnie: „Punkty nauki” (gra/src/main.ts:1829, gra/data/buildings.json:801). Dispatch wymaga zrobić jak w webie, a nie pytać o to właściciela. Zatem decyzja w §1 pkt 4 r3/r4 („DO DECYZJI CZŁOWIEKA”) nie spełnia reguły z dispatchu.
   - Oczekiwana poprawka: przywrócić czytelny termin EN („Science points” lub „Science pts”, jak w bazie) w zmienionych kluczach k07a, hd-duza-liczba-stock-pkt, hd-brutto-rate-netto-rate2, nk-cost-suffix, a także w pozostałych wierszach „SP” (ui-cards.ftl:77 `spr-pn`, :143 `ttvw-kosztcelu-pn`; ui-diplomacy.ftl:320 `dae-na-stole-przyjmij-w`; ui-empire.ftl:149 `edpl-pn-2`), tak aby parzystość z „Culture pts” była zachowana; „SP” wprowadzić dopiero po pierwszym pełnym rozwinięciu w danym panelu, albo nie wprowadzać wcale. Glosariusz §2 zaktualizować (PN → „Science points”). Te same lub podobne fragmenty mogą być w tsv z oceną „dobrze”; w tsv skorygować oceny i propozycje.

## POZA ZAKRESEM (nie liczone jako ustalenia tematu, do osobnego tematu lub decyzji o rozszerzeniu allowlisty)

- locales/pl/newgame.ftl:213 `ng-sum-easy = Latwy` (brak „ł”, web: „Łatwy”).
- locales/pl/newgame.ftl:150 `ng-city-limit-hint` zawiera fragment „/ EN: base limit for founded cities …” (kopia defektu weba, gra/src/ui/newGameFlow.ts:1808 @07d2fbd72).
- Oba są w locales/pl poza P3 (allowlista tego tematu). Pre-existing w bazie. Nie blokują oceny, bo allowlista ich nie obejmuje; warto je wpisać do osobnego tematu PL.
- Słownik: 52 pozycje zamiast ok. 40 (operator to zadeklarował). Konsekwencja ustalenia 1.
- „+N handel” w PL: [few]/[many] = „handlu” (genitiv); zgodne z wzorcem kcs-premiatrashandlo-handlu-aktywn w locales/pl/ui-city.ftl:180, więc nie zgłaszam.

## RUNDY

4/5. Werdykt r4: FAIL (ustalenia 1–2 do naprawy w rundzie 5 z tym samym ID).

## NASTĘPNY KROK

Operator r5 (ostatnia runda): naprawić ustalenia 1 i 2 zgodnie z opisem (plik:linia, oczekiwana poprawka), zaktualizować glosariusz §2 i tsv, uruchomić bramki z dispatchu. Po przekroczeniu limitu 5 rund bez zgodności wynik to LIMIT-5-EXCEEDED. Po zmianie: Evaluator (nowy numer rundy) ponownie losuje 100 kluczy „dobrze” i sprawdza ustalenia 1–2.

DEPLOY/PUSH: NIE WYKONANO

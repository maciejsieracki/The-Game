# 15-evaluator-r2 — R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224
GOAL: Angielski gracz rozumie każdy tekst tak samo jak polski, a to samo pojęcie nazywa się wszędzie tak samo.
OCENIANY COMMIT: e1eb7f9130e55373599df742e90dac97ded30549 (gałąź claude-wip/d5-en-przeglad-2; kod tej rundy na 762869176)
BAZA (dispatch): 772bb221774de88dd4a098aa1a9beb4f0e0cc8ba (przodek oceniany commita)
WORKTREE EWALUATORA: /tmp/claude-0/s/978716030049/scratchpad/eval-2-EN-PRZEGLAD-2-20261224-r2 (świeży, detached na e1eb7f9; usunięty po raporcie)

## ZMIANY/COMMIT (zakres względem allowlisty)

Diff 772bb221..e1eb7f9 (bez runs/): 29 plików, wszystkie w allowliście dispatchu:
- locales/en/** (13 plików), locales/pl/ui-empire.ftl (tylko dwa klucze P3: edpl-handel-handel, edpl-budynki-licznik).
- src-tauri/frontend-v2/src/ui/empireDetailPanel.ts (P3: 2 wywołania i18nT z liczbą), src/rendering/visibleMapSvg.ts (usunięty aria-label, komentarz po angielsku).
- Testy z oczekiwanymi tekstami: battlePanels/page.test.mjs, rendering/visibleMapSvg.test.mjs, tools/i18n-plural*.test.mjs, tools/dom-harness/plural-variants.test.mjs.
- Manifesty: tools/i18n-web-divergence.json (wpisy plural z numerem zgłoszenia), tools/i18n-nazwy-z-kodu.exceptions.json (wyjątek „unit(s)”).
- runs/…/20-przeglad-r1.tsv (5060 wierszy).
- Poza allowlistą: brak. gra/, rust-port/, .github/, WERSJE.md: 0 linii zmian. Zniknięte z r1 (src/ui/i18nValues.ts, tools/i18n/kod-en-dopuszczenia.tsv, repin-r4-exclusions.json, locales/pl/ui-values.ftl): nie występują w diffie względem bazy, czyli cofnięte.
- Uwaga: lista allowlisty w 14-operator-r2.md jest niepełna (patrz finding 5), zakres kodu jest czysty.

## 1. Kryteria końca (zmierzone przeze mnie)

- P1 (tsv ma wiersz dla każdego klucza locales/pl i locales/en/data.ftl): SPEŁNIONE. Tsv: 5060 wierszy danych, 5060 unikalnych par (plik, klucz), 0 duplikatów, 0 wierszy z złą liczbą kolumn. Klucze PL (4698) i data.ftl (362) pokryte w 100%. Rozkład ocen zgodny z raportem operatora: dobrze 4983; sztywne, ale poprawne 36; zły termin 22; błąd terminu 2; błąd sensu 4; błąd odmiany 4; skrót PL w EN 2; DO DECYZJI CZŁOWIEKA 5; OTWARTE 2 (suma 5060).
- P2 (poprawione błędy sensu, urwane zdania, złe terminy): CZĘŚCIOWO. Wiersze z ocenami błąd/zły termin mają EN_po i zmiany są w plikach. Nie domknięto spójności terminów (findings 1–2): 27 kluczy oznaczonych „dobrze” nadal używa „epoch” wbrew wybranemu „Era”, a 3 klucze „koszt nauki” mają „Research cost” wbrew słowniczkowi (Nauka = Science).
- P3 (przykłady z wyzwalacza): SPEŁNIONE.
  - „+N handel”: PL `+{ $handel } { $handelNum -> [one] handel [few] handlu [many] handlu *[other] handlu }` (wzór zgodny z istniejącym kcs-premiatrashandlo-handlu-aktywn w locales/pl/ui-city.ftl); EN z selektorem bez odmiany (parytet, patrz nit 6).
  - „1 budynki”: edpl-budynki-licznik PL (one/few/many/other) i EN (one/other), wywołanie z countNum w empireDetailPanel.ts; wpis divergence kind plural.
  - aria-label mapy: visibleMapSvg.ts nie ustawia etykiety; main.ts:552 ustawia `t('session-map-aria', …)`; klucz istnieje w PL i EN. Test visibleMapSvg.test.mjs sprawdza brak polskiego literału.
- P4 (zmienne, znaczniki, liczba form bez zmian; PL tylko P3): SPEŁNIONE. Jedyne zmiany PL to dwa klucze P3 w locales/pl/ui-empire.ftl. Testy parytetu zielone.
- P5 (słowniczek ok. 40 pojęć: PL, wybrany EN, odrzucone warianty z liczbą zmian): NIE SPEŁNIONE w aktualnym stanie. Słowniczek (55 pozycji) istnieje tylko w 12-obrona-r1.md sekcja 3 i opisuje stan r1: nie wymienia „epoch” jako odrzuconego wariantu „Epoka → Era”, nie rozstrzyga „Koszt nauki”. 14-operator-r2.md nie zawiera słowniczka. Patrz finding 3.
- P6 (strażnik pisowni i pozostałe testy i18n zielone; oczekiwane teksty w testach zaktualizowane): SPEŁNIONE (patrz bramki).
- P7 (CI po pushu): NIE WYKONANO — zgodnie z dispatchem, nie jest powodem DECISION_REQUIRED. Nie pushowano.

## 2. Bramki (świeży worktree e1eb7f9, npm ci RC 0)

| bramka | wynik |
|---|---|
| npm run typecheck / typecheck:harness / check | RC 0 / RC 0 / RC 0 |
| npm run test:i18n | RC 0 |
| npm run harness:i18n / harness:i18n:mutate / harness:newgame | RC 0 / RC 0 / RC 0 |
| node --test (80 plików *.test.mjs z src i tools) | tests 735, pass 734, fail 0, skipped 1, RC 0 |
| harness:repin-ui2c / ui3b / ui3d (web: git archive 9b019a7d8 gra/src gra/data) | RC 0 (różnic=0) |
| harness:repin-ui3c (ten sam web) | RC 0, różnic=0, PIX_różnych=0, asercji 14/14 (w r1 było RC 1, 4 różnice — usunięte) |
| tools/i18n/check-new-code-en.mjs --mode error --base 772bb221 | RC 0, 0 trafień, 27 linii w zakresie, 1 dopuszczona |
| cargo +1.100.1 test --locked (rust-port/i18n, CARGO_TARGET_DIR prywatny, usunięty) | RC 0, tests/i18n.rs 6 passed |
| git diff --check 772bb221..e1eb7f9 | RC 0 |

Nie uruchamiano natywnej aplikacji Tauri. Czasy nie porównywane (równoległe tematy na 4 rdzeniach); czas CPU nie mierzony.

## 3. Próba sceptyczna (reguła 100 kluczy „dobrze”)

- Wylosowałem sam 100 kluczy z 4983 ocenionych „dobrze” (deterministyczny seed 20261224), przeczytałem pary PL–EN z locales/pl i locales/en.
- Wynik: 0 błędów sensu w tej próbie (próg „więcej niż 5” nie przekroczony).
- Wynik terminologiczny: 1 klucz z próby (data-setting-player_epoch_war-label) ma termin „Epoch” wbrew „Era” i jest oznaczony „dobrze”. Ta sama wada dotyczy 27 kluczy w całym tsv (finding 1).
- Próba w scratchpad: /tmp/claude-0/s/978716030049/scratchpad/eval2-tools/sample100.txt

## 4. Ustalenia

1. (ważne, GOAL i P2) Dwa terminy na jedno pojęcie „epoka”. W 29 wartościach EN pojawia się „epoch”, a w pozostałych „era”, czasem w jednej linii: locales/en/newgame.ftl:44 `ng-civ-none = No civilisations available in this epoch (era entry rule and cascade).`; locales/en/data.ftl:56 `Epoch war involving the player`; locales/en/newgame.ftl:10 `ng-step-epoch = Epoch`; locales/en/newgame.ftl:138 `ng-city-limit-hint` („per epoch”, „(epoch−1)”); locales/en/ui-city.ftl:129 i locales/en/ui-city3.ftl (kilka linii „in the { $epoch } era”). Słowniczek w 12-obrona-r1.md (wiersz „Epoka | Era”) wybiera „Era” zgodnie z częstością, ale nie wymienia „epoch” jako odrzuconego wariantu. Oczekiwana poprawka: zamienić „epoch”/„Epoch” na „era”/„Era” we wszystkich wartościach EN (nazwy kluczy i zmienne { $epoch } zostają); zaktualizować oczekiwane teksty w testach i harnessach, jeśli je odwołują; przeklasyfikować 27 wierszy tsv z „dobrze” na „zły termin” z EN_przed/EN_po (lista: wartości EN z „epoch”, np. data.ftl:56, newgame.ftl:10, 44, 138); w słowniczku dopisać „epoch” jako odrzucony wariant z liczbą zmian.

2. (ważne, GOAL i P2) „Koszt nauki” przetłumaczony jako „Research cost”, podczas gdy słowniczek ustala Nauka (zasób) = Science, a Research = Badania. Miejsca: locales/en/ui-cards.ftl:84 (spr-koszt-nauki-activeowner-pn), locales/en/ui-cards.ftl:144 (ttvw-koszt-nauki), locales/en/ui-cards2.ftl:116 (tar-koszt-nauki); wszystkie trzy oznaczone „dobrze” w tsv. Równocześnie ui-city2.ftl:101 (k05b-karty-koszt-badania) i ui-city2.ftl k05a „Research cost” dla „Koszt badania” są poprawne. Oczekiwana poprawka: ustalić w słowniczku, czy „Koszt nauki” = „Science cost” (spójnie z Nauka = Science), zmienić trzy klucze i przeklasyfikować wiersze tsv na „zły termin” z EN_przed/EN_po; albo jawnie opisać wyjątek w słowniczku i uzasadnić go.

3. (ważne, P5 i raport) Słowniczek i lista „sztywnych” nie są aktualne dla stanu tej rundy. 14-operator-r2.md nie zawiera sekcji P5 ani listy najgorszych tekstów (P2: do 30 pozycji). 12-obrona-r1.md zawiera słowniczek (55 pozycji) i listę 21 pozycji „sztywne”, ale opisuje stan r1; w tsv jest dziś 36 wierszy „sztywne, ale poprawne”. Oczekiwana poprawka: w raporcie kolejnej rundy zamieścić aktualny słowniczek (PL, wybrany EN, odrzucone warianty z liczbą zmian, z uwzględnieniem findings 1–2) i listę do 30 najgorszych „sztywnych” z obecnego tsv, oraz wpisać, które pozycje zmieniono w tej rundzie.

4. (nit, format P1) tsv 20-przeglad-r1.tsv ma kolumny: plik, klucz, ocena, EN_przed, EN_po, uwaga. Dispatch wymaga: klucz, PL, EN, ocena, propozycja. Bez kolumny PL nie da się sprawdzić oceny „dobrze” samym plikiem. Oczekiwana poprawka: dodać kolumny PL i EN (lub wartości PL) do tsv w kolejnej rundzie; nie zmienia to wyniku P1.

5. (nit, raport) Allowlista w 14-operator-r2.md jest niepełna: pomija tests battlePanels/page.test.mjs, rendering/visibleMapSvg.test.mjs, tools/i18n-nazwy-z-kodu.exceptions.json oraz wiele plików locales/en/** (battle-panels, newgame, ui-cards2, ui-city2, ui-diplomacy, ui-hud, ui-misc3, ui-notices, ui-shared, ui-panels). Oczekiwana poprawka: wkleić pełną listę z `git diff --name-only 772bb221 HEAD` (bez runs/).

6. (nit, P3, do rozstrzygnięcia w raporcie) EN „+{ $handel } { $handelNum -> [one] from trade *[other] from trade }” (locales/en/ui-empire.ftl, edpl-handel-handel): oba warianty identyczne, selektor nie odmienia niczego. Jest to uzasadnione jako parytet zmiennych i selektorów (raport to opisuje), ale nie jest „odmianą po liczbie”. Oczekiwana poprawka: w raporcie wyraźnie napisać, że EN nie ma odmiany i selektor służy parytetowi (lub uproszczyć, jeśli testy parytetu na to pozwalają).

Zgodne z kryteriami, bez poprawek w tej rundzie (do wiadomości):
- ng-city-limit-hint: PL zawiera fragment „/ EN: base limit …” z weba (pin 07d2fbd72/9b019a7d8, newGameFlow.ts). Zgodnie z P4 PL zostaje zgodne z webem i jest opisane jako OTWARTE; defekt przenosi się do osobnego tematu. Akceptowalne.
- spr-nie-udalo-sie-odswiezyc: PL bez polskich znaków, OTWARTE poza P3. Akceptowalne jako opis.
- 5 wierszy „DO DECYZJI CZŁOWIEKA” w data.ftl (wewnętrzne uwagi matrycy) — opisane, nie blokują tej rundy.
- cac-garrison-units „unit(s)” i ng-epoch-civ-count „civ(s)”: zgodne z istniejącą praktyką projektu (wyjątek „turn(s)”), akceptowalne.

## 5. Przebieg i porządki

- Nie zmieniałem kodu ani locales, nie commitowałem, nie pushowałem, nie tworzyłem PR, nie mergowałem, nie zmieniałem gra/.
- Raport zapisany jako untracked plik w worktree tematu (wt-en-przeglad-2); nie dodany do commita.
- Usunięto katalog .target cargo i worktree ewaluatora po bramkach.

RUNDY: 2/5. Ostatni werdykt: FAIL (Evaluator r1, ten sam temat); ta runda: FAIL (Evaluator r2, findings 1–3 ważne).
NASTĘPNY KROK: Obrona r2 (defenseNeeded=true) → Operator r3 (ten sam ID i gałąź) z poprawkami 1–5 → Evaluator r3 (w tym ponowne losowanie 100 kluczy „dobrze” i sprawdzenie wszystkich wierszy „epoch” i „Koszt nauki”) → Final Control r3.
DEPLOY/PUSH: NIE WYKONANO

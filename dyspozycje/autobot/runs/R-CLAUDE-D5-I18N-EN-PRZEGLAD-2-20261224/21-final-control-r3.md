> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 21-final-control-r3 — R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224
GOAL: Angielski gracz rozumie każdy tekst tak samo jak polski, a to samo pojęcie nazywa się wszędzie tak samo.
RUNDA: 3/5 (Final Control r3)
OCENIANY STAN: dd506badbeef13247714bc5666d9e8c6c91336d5 (gałąź claude-wip/d5-en-przeglad-2); merge-base z 772bb221 = 772bb221; 36 zmienionych plików.
WORKTREE: świeży detached `fc-3-EN-PRZEGLAD-2-20261224-r3`, usunięty po pomiarach. Cargo: prywatny CARGO_TARGET_DIR w worktree (nie wspólny katalog operatora), usunięty.
ZAPIS: plik 21-final-control-r3.md NIE został zapisany (zakaz zapisu raportów .md w tej roli). Treść zwrócona w polu report.
ZAKRES WEJŚCIOWY: zarzuty 1–8 i odpowiedzi Obrony z zadania (dopiski rund). Katalog raportów nie był podstawą oceny. Przy wyszukiwaniu git grep trafiły też nagłówki raportów Operatora i poprzednich obron. Nie użyto ich jako dowodu.

ZMIANY/COMMIT: brak zmian przez FC. Zmiany na stanie: 36 plików, wszystkie w allowliście. Poza allowlistą: 0 (gra/, Rust, workflow nietknięte). locales/pl: tylko edpl-handel-handel i edpl-budynki(-licznik), czyli P3.

## 1. Werdykty per zarzut

1. NAPRAW (zweryfikowane). HEAD: `git grep -ic 'research cost' -- locales/en` = 0. Klucze k05a, k05b, ttvw, tar, spr i dwa wiersze game-speed mają „science cost”. Web (07d2fbd72, gra/src/ui/cityPanel.ts:7623) pokazuje pole 'Koszt nauki' z etykietą 'Koszt badania'. Wybór „Science cost” jest zgodny z tą logiką. Brak testów oczekujących starego tekstu.
2. NAPRAW (zweryfikowane). `Food cost at level` = 0 w HEAD. Pięć kluczy PL „Koszt wyżywienia” ma EN „Ration cost” (ui-city.ftl:430, :665; ui-city3.ftl:335, :533, :579). „Food cost” w EN oznacza inne pojęcia w 5 liniach (ui-empire.ftl:539, ui-hud.ftl:56, ui-city3.ftl:553, ui-city.ftl:464, ui-city3.ftl:604). Wpis w glosariuszu jest.
3. NAPRAW (zweryfikowane). Liczba „Age” w znaczeniu epoki (bez Stone/Bronze/Iron Age, bez rozróżnienia wielkości liter): 772bb221 = 16 (4 × Age, 1 × AGE, 11 × age); HEAD = 0. Korekta w 20-obrona-r3 §5 jest na miejscu.
4. DO DECYZJI CZŁOWIEKA. Zweryfikowane: `git grep -i -E "science points|punkty nauki" -- locales` = 0 w HEAD i w bazie. Web 07d2fbd72 skraca PN w diplomacy-audience-actions.ts:101. Web jednak zapisuje pojęcie w pełni jako „Punkty nauki” (gra/src/main.ts:1829; gra/data/buildings.json:801). Uzasadnienie Obrony „web nie rozwijają skrótu” jest więc tylko częściowo prawdziwe (nit 2 w findings). Rozwinięcie skrótu w EN to decyzja prezentacyjna, nie wynika z artefaktu.
5. NAPRAW (wariant: jawne uzasadnienie). Zweryfikowane eksperymentalnie w worktree: selektor w locales/en/newgame.ftl:35 daje dokładnie `K2 ng-epoch-civ-count: selektorów pl 0, en 1` (test „keep parity”). Plik przywrócono, jest identyczny z HEAD. EN zostaje `{ $count } civ(s)`. Uzasadnienie „(s)” dla cac-garrison-units jest w tools/i18n-nazwy-z-kodu.exceptions.json (JSON parsuje się). Liczba jest sklejana poza kluczem: src-tauri/frontend-v2/src/ui/cityAttackChoice.ts:183 (`t('cac-garrison-count') + String(city.garnizon) + t('cac-garrison-units')`). Uwaga nit: cac-garrison-units zmienił ocenę z „błąd odmiany” na „sztywne” razem ze zmianą EN z `"{""""} units"` na `{""} unit(s)`. To usuwa błąd „1 units”, ale nie jest mechanizmem P3. Akceptowalne jako sztywne z uzasadnieniem.
6. NAPRAW (odnotowano w tsv). Dwie identyczne gałęzie „from trade” w locales/en/ui-empire.ftl:55–58 są potwierdzone. Uwaga w tsv jest. Opis „parytet z PL (cztery kategorie)” jest nieprecyzyjny (nit 3 w findings). Test K2 wymaga selektora w obu językach, nie tej samej liczby wariantów.
7. NAPRAW (zweryfikowane). i18n-plural-odmiana.test.mjs:421 ma nazwę „K3: … dla 57 kluczy”. ROWS.length = 57 w linii 374. node --test: 0 fail.
8. DO DECYZJI CZŁOWIEKA (zakres/allowlista). Zweryfikowane: locales/pl/newgame.ftl:213 `ng-sum-easy = Latwy`; web gra/data/ui-params.json:88 ma „Łatwy”. locales/pl/newgame.ftl:150 zawiera fragment „/ EN: base limit …”. Tekst poprawny wynika z weba, ale dispatch ogranicza locales/pl do P3. To decyzja o rozszerzeniu allowlisty albo osobnym temacie PL.

## 2. Pomiar kryteriów K1 (stan dd506badb)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| P1 pokrycie kluczy | Zbiory kluczy (regex `^klucz =`): EN 5060 = wiersze tsv 5060; brak brakujących i nadmiarowych; duplikaty (plik, klucz) 0. locales/pl 4698 kluczy, wszystkie w tsv. locales/en/data.ftl 362, wszystkie w tsv. | spełnione |
| P1 liczby i ocena | Rozkład z tsv: dobrze 4946, sztywne 37, zły termin 50, skrót PL 10, błąd sensu 5, błąd odmiany 2, błąd terminu 2, DO DECYZJI 5, OTWARTE (PL) 2, OTWARTE (defekt weba) 1; suma 5060. Zgodne z §4 Obrony. Liczby na plik wyliczone z kolumny plik. | spełnione (tabela na plik w raporcie Operatora nie była czytana) |
| P2 poprawki zapisane | Skrypt: kolumna EN i EN_po vs pierwsza linia wartości w locales/en: 0 rozbieżności (jedna różnica formatowania inline w bpan-units, bez znaczenia). | spełnione |
| P2 urwane zdania | Skan wartości EN kończących się spójnikiem lub przyimkiem: 63 trafienia. Sprawdzone: to fragmenty składane w kodzie (np. src-tauri/frontend-v2/src/ui/cityPanel/k04c-kultura.ts:88), a PL dzieli tak samo. Urwanych zdań: 0. | spełnione |
| Reguła przeciw samooszukiwaniu (próg >5 przeoczonych = FAIL) | 100 losowych kluczy „dobrze” (shuf, seed 20261224), czytanie PL i EN: 0 błędów sensu. | spełnione |
| P2 lista 30 najgorszych sztywnych | W tsv 37 wierszy „sztywne”. Treść listy jest w raporcie Operatora, którego FC nie czyta. | nie da się zmierzyć (osobno) |
| P3 przykłady z wyzwalacza | edpl-handel-handel: PL selektor [one]/[few]/[many]/other po handelNum; wywołanie empireDetailPanel.ts:1188 podaje handelNum. edpl-budynki → edpl-budynki-licznik z countNum (EN i PL); wywołanie :1191. Testy i18n-plural-odmiana zielone. | spełnione |
| P3 aria-label mapy | visibleMapSvg.ts:23 bez Polskiej etykiety (komentarz). main.ts:552 `t('session-map-aria')`, ustawiane po każdym renderze (drawMapLabel + redraws). visibleMapSvg.test.mjs:73 zielony. Klucz session-map-aria w locales/en i pl. | spełnione |
| P4 zmienne i formy | test:i18n EXIT 0; node --test i18n-parity (klucze, zmienne, kategorie) zielony; `git diff 772bb221 HEAD -- locales/pl` tylko P3. | spełnione |
| P5 słowniczek ok. 40 pojęć i deklaracja | Tabela §2 Obrony: 52 pozycje (wiersze danych, w tym „Koszt wyżywienia”). Deklaracja §3: „44 pozycje + wpis”. | niespełnione (finding 1) |
| P6 strażnik pisowni i testy i18n | `node tools/i18n/check-new-code-en.mjs --mode error --base 772bb221`: 0 trafień, EXIT 0. npm run test:i18n EXIT 0. harness:i18n: WYNIK PASS, EXIT 0. harness:i18n:mutate EXIT 0. harness:newgame EXIT 0. | spełnione |
| P6 node --test wszystkich *.test.mjs | 80 plików poza node_modules: tests 735, pass 734, fail 0, skipped 1, EXIT 0. | spełnione |
| P6 typecheck i check | npm run typecheck EXIT 0; npm run typecheck:harness EXIT 0; npm run check EXIT 0 (verify-port-completeness: bez_wpisu=0). | spełnione |
| P6 repin (web git archive 9b019a7d8 gra/src gra/data) | repin-ui2c: wektorów 752, różnic=0. repin-ui3c: różnic=0. repin-ui3d: różnic=0. repin-ui3b: różnic=0 (39 odstępstw bazowych z expected-repin-ui3b-diffs.json, nieoczekiwanych=0). Wszystkie EXIT 0. | spełnione |
| P6 cargo | CARGO_INCREMENTAL=0, prywatny target: `cargo +1.100.1 test --locked` w rust-port/i18n: 6 passed, 0 failed, EXIT 0. | spełnione |
| P6 oczekiwane teksty w testach i harnessach | git grep -i „research cost” i „Food cost at level” poza dyspozycje i gra: 0. Celowe „civ(s)” i „unit(s)” są w allowliście. | spełnione |
| P6 git diff --check | `git diff --check 772bb221 HEAD`: czysto. | spełnione |
| Granice i allowlista | `git diff --name-only 772bb221 HEAD`: 36 plików, wszystkie w allowliście (w tym i18n-web-divergence.json jako manifest). 0 w gra/, Rust, workflow. | spełnione |
| P7 CI po pushu | Push zakazany w tej rundzie. | nie da się zmierzyć (osobno) |

Bramki npm, cargo i repin uruchomione na stanie dd506badb. Żaden plik nie został zmieniony w repo przez FC; zmiana w worktree (newgame.ftl) była tymczasowa i cofnięta.

## 3. Ustalenia do naprawy przed kolejną rundą

1. [important, P5] 20-obrona-r3.md §2 ma 52 pozycje, §3 deklaruje 44 + wpis. Skorygować liczbę. Albo skrócić słowniczek do ok. 40 pojęć (scalić wiersze, które nie są odrębnymi pojęciami), albo jawnie uzasadnić przekroczenie.
2. [nit, zarzut 4] Przepisać uzasadnienie: web zapisuje pojęcie w pełni jako „Punkty nauki” (gra/src/main.ts:1829; gra/data/buildings.json:801). Werdykt DO DECYZJI CZŁOWIEKA zostaje.
3. [nit, zarzut 6] Poprawić opis parytetu edpl-handel-handel (§1 pkt 6 oraz uwaga w tsv): EN ma 2 warianty o identycznym tekście, PL 4; parytet dotyczy obecności selektora.

Po poprawkach 1–3 (bez zmian kodu) wymagany jest ponowny pomiar P5 przez FC. Jeśli Obrona zmieni tsv lub kod, bramki trzeba powtórzyć.

## 4. Kryteria, których nie da się zmierzyć w zakresie FC

- P7 CI po pushu: push zakazany, NIE WYKONANO.
- P2 lista 30 najgorszych „sztywnych”: treść listy jest w raporcie Operatora, którego FC nie czyta zgodnie z zasadą katalogu raportów. Zmierzono tylko liczbę wierszy „sztywne” w tsv (37).
- Tabela liczb na plik w raporcie Operatora: nie czytana tekstowo. Sumy i rozkład ocen zweryfikowane w tsv.

## 5. Uwagi procesowe

- Decyzja o zapisie: raport nie został zapisany jako plik .md, bo instrukcja systemowa tej roli zakazuje zapisu raportów .md. Treść jest w polu report. Jeśli orkiestrator wymaga pliku, trzeba go zapisać osobnym krokiem.
- Cargo: użyto prywatnego CARGO_TARGET_DIR w worktree FC zamiast wskazanej ścieżki operatora, żeby nie kolidować ze wspólnym katalogiem. Katalog usunięto.

RUNDY: 3/5. Werdykt: FAIL, defenseNeeded=true.
NASTĘPNY KROK: Obrona r4 poprawia ustalenia 1–3 (tylko raport i opis w tsv, bez zmian kodu). Potem Evaluator r4 sprawdza P5, a FC r4 mierzy ponownie P5 i P6 na nowym commicie.
DEPLOY/PUSH: NIE WYKONANO

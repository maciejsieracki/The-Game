# 11-evaluator-r1 — R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224
GOAL: Angielski gracz rozumie każdy tekst tak samo jak polski, a to samo pojęcie nazywa się wszędzie tak samo.
OCENIANY COMMIT: 6f92fc5fc3d772d0351ba04b8c46d73d83e9f79e (gałąź claude-wip/d5-en-przeglad-2)
BAZA (dispatch): 772bb221774de88dd4a098aa1a9beb4f0e0cc8ba — jest przodkiem oceniane commita (sprawdzone).
WORKTREE EWALUATORA: /tmp/claude-0/s/978716030049/scratchpad/eval-1-EN-PRZEGLAD-2-20261224-r1 (świeży, detached na 6f92fc5fc; usunięty po raporcie).

ZMIANY/COMMIT: 4 commity od bazy (e530826ac dispatch, e91dc1b0a, a710efe7f, 6f92fc5fc raport); 28 plików, +263 / −60.
Zakres względem allowlisty dispatchu:
- Mieści się: locales/en/** (wszystkie zmiany to zamiany tekstu EN lub dodanie val-building-*), locales/pl/ui-empire.ftl (usunięty edpl-budynki), locales/pl/ui-values.ftl (+3 klucze), empireDetailPanel.ts (1 linia, P3), visibleMapSvg.ts (P3), testy z oczekiwanymi tekstami (page.test.mjs, visibleMapSvg.test.mjs, i18n-plural-odmiana.test.mjs, verify-repin-r4-exclusions.test.mjs), manifesty (repin-ui3-manifest.json, repin-r4-exclusions.json, i18n-visible-text.allow.json), raporty tsv/md w runs/.
- Poza wprost wymienioną listą (do rozstrzygnięcia, patrz finding 7): src-tauri/frontend-v2/src/ui/i18nValues.ts (+3 KEYS) oraz tools/i18n/kod-en-dopuszczenia.tsv (+2 wyjątki dla linii kodu z polskimi literałami).
- Brak zmian w Rust, workflow, gra/, WERSJE.md. Brak push/merge/PR (sprawdzone: nic nie wypchnięte z mojej strony).

## 1. Kryteria końca (zmierzone przeze mnie)

- P1 (tsv: wiersz dla każdego klucza locales/pl i locales/en/data.ftl): NIE SPEŁNIONE. Tsv ma 34 unikalne klucze. Zakres: 4700 kluczy PL + 362 kluczy data.ftl (EN). Raport operatora sam przyznaje: 3960 kluczy EN nieprzejrzanych (ui-city, ui-city2, ui-city3, ui-empire, ui-diplomacy, ui-cards2, ui-panels, ui-panels2, ui-city-panel, data.ftl). Brak wierszy „dobrze”.
- P2 (poprawki sensu, urwanych zdań, złych terminów): CZĘŚCIOWO. Zrobione poprawki z tabeli operatora sprawdziłem w diffie — poprawne. Pozostają: finding 3 (termin PN/SP), finding 4 (P3 PL), brak listy 30 sztywnych tekstów (finding 8).
- P3 (przykłady z wyzwalacza): CZĘŚCIOWO.
  - „1 budynki” — PL i EN zrobione przez valueLabel (budynek/budynki/budynków), klucz edpl-budynki usunięty z PL i EN (nieużywany poza locales — sprawdzone grepem). Działa, ale łamie bramkę ui3c (finding 2).
  - aria-label mapy — polski literał usunięty z visibleMapSvg.ts; main.ts ustawia etykietę przez t('session-map-aria') (main.ts:552). Test main.language.test.mjs:118/129 zielony.
  - „+N handel” — EN zmienione na „+{ $handel } from trade”; PL „+{ $handel } handel” NIE odmieniony (finding 4).
- P4 (zmienne, znaczniki, liczba form): SPEŁNIONE w moich sprawdzeniach: test:i18n 7/7, harness:i18n PASS, harness:newgame RC 0, typecheck RC 0.
- P5 (słowniczek ~40 pojęć z PL/EN/odrzuconymi wariantami): CZĘŚCIOWO — raport ma ok. 30 pozycji (sekcja 3 operatora), bez wypisanych ok. 40.
- P6 (strażnik pisowni, testy i18n zielone): CZĘŚCIOWO — finding 2 (ui3c czerwona).
- P7 (CI po pushu): NIE WYKONANO — zgodnie z dispatchem, nie jest powodem DECISION_REQUIRED.

## 2. Moje bramki (świeży worktree, npm ci OK)

| bramka | wynik |
|---|---|
| npm ci (src-tauri/frontend-v2) | RC 0 |
| typecheck / typecheck:harness | RC 0 / RC 0 |
| check (no-logic-imports, verify-pin/repin ui2/ui3/r4, port-completeness) | RC 0 |
| test:i18n | RC 0 |
| harness:i18n | WYNIK: PASS |
| harness:newgame | RC 0 |
| harness:repin-ui2c / ui3b / ui3d (web: git archive 9b019a7d8 gra/src gra/data) | RC 0 / RC 0 / RC 0 |
| harness:repin-ui3c | RC 1 — różnic=4 (grupa emp: web „12 budynki”, port „12 budynków”) — CZERWONA |
| verify-repin-r4-exclusions | RC 0 (wyłączeń 2298, niezgodnych 0) |
| node --test podzbiór: i18n-plural-odmiana, verify-repin-r4-exclusions, verify-repin-ui3-copies, verify-port-completeness, visibleMapSvg, battlePanels/page, main.language, ui/i18nValues | 111/111 pass |
| cargo +1.100.1 test --locked (rust-port/i18n) | RC 0 — 6/6 pass (key_parity_pl_en, english_menu, polish_menu_matches_web_pin itd.). Uwaga: raport operatora pisze „toolchain 1.100.1 niezainstalowany”; w tym środowisku toolchain jest zainstalowany i bramka przechodzi. |
| check-new-code-en --mode error --base 772bb221 | RC 0 — 0 trafień, 2 dopuszczone |
| git diff --check 772bb221..6f92fc5 | RC 0 |
| node --test pełny zestaw 80 plików | NIE PRZEZE MNIE ZWERYFIKOWANE w całości (podzbiór jak wyżej) |

Czasy: nie porównywałem (bramki odpalane równolegle z innymi tematami).

## 3. Próba sceptyczna (zamiast reguły „100 kluczy dobrze”)

Reguła losowania 100 kluczy z oceną „dobrze” nie daje się wykonać: w tsv nie ma ani jednego wiersza „dobrze”. Wylosowałem sam 100 kluczy z 4665 par PL–EN (deterministyczny seed 20261224, bez val-*, po kluczach obu języków) i przeczytałem je.
- Wynik: 0 twardych błędów sensu w tej próbie (próg „więcej niż 5” nie został przekroczony).
- Wynik: 1 klaster błędu terminu, który ta próba wychwyciła: „Science pts” zamiast SP (finding 3). Nie wykluczam, że w 4000 nieprzejrzanych kluczach są kolejne; P1 nie jest zrealizowany, więc pokrycie nie jest zmierzone.

## 4. Ustalenia (do Obrony / Operatora r2, ten sam ID i gałąź)

1. P1 niezrealizowane: tsv ma 34 klucze, a wymagane jest 4700 PL + 362 data.ftl (plik: dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224/20-przeglad-r1.tsv). Oczekiwana poprawka: wiersz tsv z oceną dla każdego klucza z: ui-city.ftl, ui-city2.ftl, ui-city3.ftl, ui-empire.ftl, ui-diplomacy.ftl, ui-cards2.ftl, ui-panels.ftl, ui-panels2.ftl, ui-city-panel.ftl oraz data.ftl; liczby na plik w raporcie. Bez tego P1 i P2 nie są zamknięte.
2. Bramka repin ui3c czerwona (RC 1, różnic=4): src-tauri/frontend-v2/src/ui/empireDetailPanel.ts:1191 zmienia „12 budynki” na „12 budynków”, a harness run-repin-ui3c.mjs nie ma bazy odstępstw (ui3b ma expected-repin-ui3b-diffs.json). Oczekiwana poprawka w tym temacie (P3 wymaga zmiany, nie jest to decyzja właściciela): dodać udokumentowaną bazę odstępstw dla ui3c z 4 wpisami i uzasadnieniem P3, tak aby harness:repin-ui3c zwracał RC 0; ewentualnie ograniczyć zmianę tak, by ui3c pozostało zielone.
3. Termin nie ujednolicony (PN → SP): „Science pts” zostało w trzech kluczach: locales/en/ui-hud.ftl:31 (hd-duza-liczba-stock-pkt), locales/en/ui-hud.ftl:32 (hd-brutto-rate-netto-rate2, „Science pts/turn”), locales/en/ui-city2.ftl:431 (k07a-fundament-pkt-nauki-ture). Oczekiwana poprawka: „SP” / „SP/turn” zgodnie ze słowniczkiem i resztą kluczy PN; sprawdzić wszystkie wystąpienia „pkt Nauki” w locales/pl (grep) pod kątem tego samego terminu.
4. P3 niedomknięte dla „+N handel”: locales/pl/ui-empire.ftl:55 (edpl-handel-handel) nadal „+{ $handel } handel” — brak odmiany po liczbie, mimo że P3 wymaga jej w PL i EN dla tego przykładu. Raport odkłada decyzję na rundę 2 i odwołuje się do pinu web. Oczekiwana poprawka: w tej rundzie wybrać formę PL z odmianą po liczbie (np. przez valueLabel albo selektor Fluent), zaktualizować ledger r4 (linia empireDetailPanel.ts) i manifest, albo — jeśli zostaje zgodnie z webem — zapisać odstępstwo z uzasadnieniem w raporcie. Odłożenie na rundę 2 nie spełnia P3.
5. Niezgłoszona reklasyfikacja w ledgerze: src-tauri/frontend-v2/tools/repin-r4-exclusions.json (reason.klasy): komentarze 50→46, importy 27→26, struktura_nawiasy 6→3, tekst_i18n 30→40; dodatkowo osiem istniejących wpisów onlyPort zmienia klasę z komentarze/importy/struktura_nawiasy na tekst_i18n, mimo że ich treść się nie zmieniła. Raport podaje tylko 181→183 i 2296→2298. Oczekiwana poprawka: uzasadnić w raporcie każdą zmianę klasy albo przywrócić poprzednie klasy dla niezmienionych linii (verify przechodzi, więc to kwestia audytowalności; prawdopodobne).
6. Odmiana „1 units” nie usunięta w cac-garrison-units (ui-notices.ftl): tekst składany w src-tauri/frontend-v2/src/ui/cityAttackChoice.ts:183, poza allowlistą. Oczekiwana poprawka: albo rozszerzyć allowlistę o to wywołanie z uzasadnieniem, albo zapisać jako świadomie otwarte z odniesieniem do kolejnego tematu (dziś jest to w raporcie jako OTWARTE — akceptowalne jako notatka, nie jako pełne P2).
7. Allowlista: src-tauri/frontend-v2/src/ui/i18nValues.ts (KEYS: budynek/budynki/budynków) i tools/i18n/kod-en-dopuszczenia.tsv (dwa wyjątki dla linii kodu z polskim literałem klucza valueLabel) nie są wymienione w allowliście dispatchu. Wyjątek w tools/i18n/kod-en-dopuszczenia.tsv wprost zabrania używania go dla kodu („not for code or comments”). Oczekiwana poprawka: zamiast wyjątku usunąć polskie literały z kodu — np. klucz Fluent z selektorem plural (`[one]/[few]/[many]`, wzorem bpan-units) wywoływany przez i18nT z liczbą, bez stringów PL w empireDetailPanel.ts; albo wpisać i18nValues.ts do allowlisty z uzasadnieniem.
8. Brak wymaganych elementów raportu: (a) P2 wymaga wypisania do 30 najgorszych tekstów „sztywnych, ale poprawnych” — brak; (b) P5 wymaga słowniczka do ok. 40 pojęć — jest ok. 30. Oczekiwana poprawka: dopisać obie listy.
9. Nit (martwy parametr): visibleMapSvg.ts nowy `ariaLabel` nie jest przekazywany przez main.ts (main.ts:547-556 ustawia aria-label przez drawMapLabel po renderze). Działanie poprawne, ale komentarz w visibleMapSvg.ts:7 („set by the caller (main.ts: session-map-aria)”) jest nieprawdziwy. Oczekiwana poprawka: poprawić komentarz albo usunąć opcję i zostawić etykietę wyłącznie w main.ts.
10. Korekta raportu operatora: „cargo +1.100.1 niezainstalowany” jest nieprawdziwe w tym środowisku (toolchain jest, bramka przechodzi 6/6). Oczekiwana poprawka: zaktualizować pole TESTY na WYKONANO z wynikiem.

## 5. Przebieg i porządki

- Usunięto: worktree ewaluatora (eval-1-...-r1) i katalog .target z cargo; pliki pomocnicze w scratchpad (web-dir, próbka) mogą zostać, nie są w repo.
- Nie zmieniałem gra/, nie commitowałem, nie pushowałem, nie tworzyłem PR, nie uruchamiałem aplikacji Tauri.

RUNDY: 1/5 (ostatni werdykt: FAIL — ewaluator r1; FAIL operatora r1 potwierdzony)
NASTĘPNY KROK: Obrona (defenseNeeded=true) → Operator r2 (ten sam ID, ta sama gałąź i worktree) z poprawkami 1–10 → Evaluator r2 → Final Control. Przed domknięciem P1 pełne tsv dla 4700 PL + 362 data.ftl.
DEPLOY/PUSH: NIE WYKONANO

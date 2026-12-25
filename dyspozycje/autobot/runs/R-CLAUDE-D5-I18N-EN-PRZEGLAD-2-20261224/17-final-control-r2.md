# 17-final-control-r2 — R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224
GOAL: Angielski gracz rozumie każdy tekst tak samo jak polski, a to samo pojęcie nazywa się wszędzie tak samo.
ZMIANY/COMMIT: brak zmian kodu i brak commita (FC nie integruje ani nie commituje). Stan zmierzony: f60dcd7ddb4fc549a4361a24fa9ec80a345e6ac7 (claude-wip/d5-en-przeglad-2). Zakres git diff 772bb221..HEAD bez runs/: 26 plików, wszystkie w allowliście. gra/, rust-port/, .github/, WERSJE.md: 0 zmian.
TESTY: patrz sekcja 1 (wszystkie bramki zielone; cargo i node --test potwierdzone).
BLOKADY: brak blokad technicznych. Kryteria niemierzalne bez czytania katalogu raportów: sekcja 3.
RUNDY: 2/5
NASTĘPNY KROK: Operator r3 w tym samym ID wykonuje poprawki F1–F4 (sekcja 6), potem Evaluator i Final Control r3. Brak DECISION_REQUIRED; F3 zawiera jedno pytanie produktowe, które nie blokuje integracji.
DEPLOY/PUSH: NIE WYKONANO

## 0. Zakres i metoda

- Dispatch: 00-dispatch.md z gałęzi claude-wip/d5-en-przeglad-2 (RUNDA: 1/5 w pliku, brak dopisku rundy 2). Kryteria wzięte z P1–P7, bramek, reguły przeciw samooszukiwaniu i granic. Dopisków rund w pliku nie znaleziono.
- Katalog raportów (10, 11, 12, 13, 14, 15, 16) nie był czytany. Oceniano zarzuty, odpowiedzi, stan repo i wytwór (20-przeglad-r1.tsv, locales).
- Świeży worktree na f60dcd7 (detached) usunięto wraz z .target i katalogiem web. Raport zapisano w worktree tematu, bez commita.
- Skrypty pomiarowe: /tmp/claude-0/s/978716030049/scratchpad/fc-r2-scripts/ (p1.py, p1b.py, p4.py, epoch.py, logi g-*.log).

## 1. Bramki (pomiar na f60dcd7)

| bramka | polecenie | wynik |
|---|---|---|
| typecheck | npm run typecheck (src-tauri/frontend-v2, npm ci) | RC 0 |
| typecheck:harness | npm run typecheck:harness | RC 0 |
| check | npm run check (w tym verify-pin-copies pin=9b019a7d8 niezgodnych=0, verify-repin-ui3 niezgodnych=0, verify-port-completeness bez_wpisu=0) | RC 0 |
| test:i18n | npm run test:i18n | RC 0 |
| harness:i18n | npm run harness:i18n | WYNIK: PASS |
| harness:i18n:mutate | npm run harness:i18n:mutate | RC 0; wszystkie mutanty CZERWONY (oczekiwane), brak zielonego |
| harness:newgame | npm run harness:newgame | RC 0 |
| repin ui2c/3b/3c/3d | node tools/dom-harness/run-repin-*.mjs --web-dir <git archive 9b019a7d8 gra/> | RC 0 każdy; różnic=0 (ui2c 752 wektorów; ui3b 173 scen; ui3c 696 przypadków; ui3d 40/40 asercji) |
| node --test | node --test na 80 plikach *.test.mjs | 735 testów: 734 pass, 0 fail, 1 skipped (on demand: measurement on the largest map) |
| cargo | CARGO_TARGET_DIR prywatny, cargo +1.100.1 test --locked w rust-port/i18n | tests/i18n.rs: 6 passed, 0 failed, RC 0 |
| git diff --check | git diff --check 772bb221 HEAD -- . ':!runs' | RC 0 |
| strażnik pisowni | node tools/i18n/check-new-code-en.mjs --mode error --base 772bb221 | 0 hit(s); 27 linii w zakresie; RC 0 |

## 2. Kryteria końca (K1)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| P1: tsv ma wiersz dla każdego klucza locales/pl i locales/en/data.ftl | skrypt p1.py: kluczy pl 4698 + en/data.ftl 362 = 5060; wierszy tsv 5060; brakujących 0; duplikatów (plik,klucz) 0; nadmiarowych 0; plik niezgodny z lokalizacją 0 | spełnione |
| P1: liczby na plik i ocenę w raporcie | nie mierzalne bez czytania katalogu raportów (sekcja 3) | niemierzalne |
| P1 (NAJPIERW): przeczytać każdą parę PL–EN | 362 wierszy data.ftl ma w kolumnie PL „(brak: data.ftl nie ma pliku PL)”; tekst PL istnieje w danych katalogu, np. data-unit-lucznik_akadyjski = „Łucznik akadyjski” w gra/data/units.json (pin 07d2fbd72). Te 362 klucze (7,2 %) oceniono bez PL | niespełnione (F1) |
| P2: poprawione błędy sensu, urwane zdania, złe terminy | 51 wierszy o ocenie zły termin 39, błąd sensu 4, błąd terminu 2, błąd odmiany 4, skrót PL w EN 2: 0 wierszy z EN_po równym EN_przed; wiersze „urwane zdanie”: 0; heurystyka urwanych wartości (61 wartości kończących się słowem funkcyjnym): 6 sprawdzonych ręcznie, wszystkie to wieloliniowe konstrukcje, bez urwania | spełnione |
| P2: sztywne, ale poprawne — nie przepisywać | 36 wierszy „sztywne”; 35 z EN bez zmian; start-notice (session.ftl:15) przepisany epoch→era | niespełnione (F2, drobne) |
| P2: sens w razie wątpliwości z weba (pin 07d2fbd72) | Koszt nauki/badania: sprawdzone (sekcja 4, zarzut 2). 4 z 5 wierszy DO DECYZJI (data-matrix-reason-*) mają tekst identyczny z webem gra/src/game/civ-matrix-semantic.ts (07d2fbd72); piąty (pole_wymaga_decyzji…) nie sprawdzony | spełnione z uwagą (F3) |
| P2: lista do 30 najgorszych „sztywnych” | nie mierzalne bez czytania raportu; w tsv sztywnych 36 (35 po korekcie F2) | niemierzalne |
| Reguła: 100 losowo wybranych „dobrze” | FC, seed 20261224, próba 100 wierszy: 0 wyraźnych błędów sensu (próg Ewaluatora: więcej niż 5 = FAIL). Próba FC nie zastępuje losowania Ewaluatora | spełnione (próba FC) |
| P3: +N handel — odmiana po liczbie PL i EN istniejącym mechanizmem | pl/ui-empire.ftl:55 selektor 4 kategorie; en/ui-empire.ftl:55 selektor one/other; i18n-parity.test.mjs po usunięciu selektora EN (mutacja, kopia pliku, przywrócona): RED („K2 edpl-handel-handel: selektorów pl 1, en 0”) | spełnione |
| P3: 1 budynki — odmiana po liczbie | edpl-budynki-licznik (pl: one/few/many/other; en: one/other) używany w empireDetailPanel.ts:1191; stary edpl-budynki usunięty z obu locales | spełnione |
| P3: aria-label mapy przez t() | visibleMapSvg.ts bez aria-label (linia 23); main.ts:552 t('session-map-aria') i drawMapLabel; test visibleMapSvg.test.mjs:73 | spełnione |
| P4: zmienne, znaczniki, liczba form bez zmian (poza P3) | skrypt p4.py base 772bb221 vs HEAD: zmiana zbioru zmiennych lub liczby selektorów tylko w edpl-handel-handel (EN i PL); usunięte/dodane klucze tylko edpl-budynki → edpl-budynki-licznik | spełnione |
| P4: PL zmienia się tylko dla przykładów z P3 | git diff 772bb221 HEAD -- locales/pl: jedyny plik ui-empire.ftl, dwa klucze z P3 | spełnione |
| P5: słowniczek w raporcie (do ok. 40 pojęć) | nie mierzalne bez czytania raportu | niemierzalne |
| P5 (liczby z odpowiedzi 3 zgodne z repo) | epoch 16 ✓; Research cost 3 ✓; PN 10 ✓; Assault 4 ✓; Lumber mill 2 ✓; Work 1 ✓; Age: repo 16 (odpowiedź podaje 15) ✗ | częściowo (F4) |
| P6: strażnik pisowni poz. 26 zielony | check-new-code-en --base 772bb221: 0 hit(s) | spełnione |
| P6: pozostałe testy i18n zielone | bramki z sekcji 1 | spełnione |
| P6: oczekiwane teksty EN w testach i harnessach zaktualizowane | wszystkie suite zielone; grep po testach i harnessach nie znajduje starych wartości EN (epoch, Research cost, Assault jako oczekiwane teksty EN) | spełnione (pośrednio) |
| P7: CI po pushu | brak pushu; zgodnie z dispatchem NIE WYKONANO | niemierzalne (nie dotyczy FC) |
| Granice: zmiany tylko w allowliście | git diff --name-only 772bb221 HEAD -- . ':!runs': 26 plików, wszystkie w allowliście; gra/, rust-port/, .github/, WERSJE.md: 0 | spełnione |
| GOAL: to samo pojęcie tak samo wszędzie | pozostałości w EN: PN 0, Assault 0, Lumber mill 0, Work 0, Science pts 0, Sawmill tylko w nazwach, Storm tylko w rowach Storm (wymienione w tsv), epoch tylko w zmiennych i kluczach, Age tylko w nazwach epok (Stone/Bronze/Iron Age), Research cost 1 (k05b-karty-koszt-badania, zamierzone) | spełnione |

## 3. Kryteria niemierzalne (osobno, z powodem)

- P1: liczby na plik i ocena w raporcie; P2: lista 30 najgorszych „sztywnych”; P5: słowniczek ok. 40 pojęć (PL, wybrany EN, odrzucone warianty z liczbami). Powód: treść raportów nie była czytana zgodnie z zakazem. Zgodność liczb z repo sprawdzono tam, gdzie odpowiedzi podają liczby (sekcje 2 i 4).
- P7: CI po pushu. Powód: brak pushu, dispatch wymaga NIE WYKONANO.

## 4. Orzeczenia per zarzut

**Zarzut 1 (epoch → Era): NAPRAW — wykonane i zweryfikowane. Liczba „27”: ODDAL w tym punkcie.**
- Base 772bb221: 16 wartości EN z bare „epoch” (data.ftl:56,59,60; newgame.ftl:10,18,37,40,44,93,111,125,138,167,182; session.ftl:15,16), dokładnie jak w odpowiedzi. HEAD: 0. Linie z $epoch (13) i klucze z epoch (22) bez zmian (P4).
- Liczba 27 nie wynika z tekstu EN. Wiersze z epoch w kluczu lub w EN_przed: 28 (zły termin 14, dobrze 11, błąd odmiany 1, OTWARTE 1, sztywne 1). Reklasyfikacja objęła 14 wierszy z epoch w tekście EN. 11 wierszy „dobrze” to klucze z epoch przy poprawnym tekście EN, więc ocena jest poprawna.
- Pozostaje: F2 (14 wierszy „dobrze” ze zmienioną EN, sekcja 6).

**Zarzut 2 (Koszt nauki → Science cost): NAPRAW — wykonane i zweryfikowane.**
- EN: ui-cards.ftl:84 i :144, ui-cards2.ftl:116 = „Science cost”. Research cost zostaje w k05b-karty-koszt-badania (ui-city2.ftl:101) i w data.ftl game-speed (44, 46).
- Web (07d2fbd72): „Koszt nauki” to pole kosztu technologii (gra/src/data/loader.ts:192; gra/src/game/research.ts:368–373). „Koszt badania” to tempo badań (gra/src/game/difficulty-cost.ts:85). Zgodne z odpowiedzią.
- Trzy wiersze tsv (ttvw-koszt-nauki, tar-koszt-nauki, spr-koszt-nauki-activeowner-pn) są „zły termin” z EN_przed „Research cost”.
- Uwaga (F4): P2 wskazuje pin 07d2fbd72, a odpowiedź cytuje 9b019a7d8. Semantyka jest ta sama w obu pinach (w 07d2fbd72 logika jest w ai.ts:758–759).

**Zarzut 3 (słowniczek i lista P2 w raporcie): NAPRAW.**
- Treść raportu nie była czytana (sekcja 3), więc nie orzekam o jego kompletności.
- Liczba sztywnych 36 w tsv zgadza się z zarzutem. Po korekcie F2 będzie 35, a lista 30 musi być z korekty.
- Liczby odpowiedzi sprawdzone w repo: 6 z 7 zgodne. Age: repo 16, odpowiedź 15 (F4).

**Zarzut 4 (kolumny PL i EN w tsv): NAPRAW — kolumny wykonane; brak PL dla 362 kluczy pozostaje.**
- Nagłówek: plik, klucz, PL, EN, ocena, propozycja, EN_przed, EN_po, uwaga. 5060 wierszy, 9 pól w każdym, 0 pustych PL.
- Otwarte: F1. Etykieta „(brak: data.ftl nie ma pliku PL)” jest prawdziwa tylko dla pliku; tekst PL istnieje w danych katalogu.

**Zarzut 5 (pełna allowlista): NAPRAW — wykonane w zakresie repo.**
- Zestawienie z odpowiedzi zgadza się z git diff: 26 plików (15 locales/en, locales/pl/ui-empire.ftl, battlePanels/page.test.mjs, rendering/visibleMapSvg.test.mjs, visibleMapSvg.ts, empireDetailPanel.ts, 4 pliki tools/i18n-plural*/dom-harness, tools/i18n-nazwy-z-kodu.exceptions.json, tools/i18n-web-divergence.json).
- Sekcja 7 raportu nie została zweryfikowana (sekcja 3).

**Zarzut 6 (parytet selektora +N handel): ODDAL.**
- Mutacja w kopii pliku: usunięcie selektora z EN edpl-handel-handel powoduje RED w i18n-parity.test.mjs („real locales keep parity…”, „selektorów pl 1, en 0”) oraz w teście K3 („zmienna handelNum nieużywana”). Selektor jest wymagany, a odpowiedź jest poprawna.
- Oba warianty EN to „from trade”, bo angielski „trade” nie odmienia się po liczbie. Opis w raporcie nie został zweryfikowany (sekcja 3).

## 5. Ustalenia dodatkowe (nie zgłoszone w zarzutach)

- Pięć wierszy DO DECYZJI CZŁOWIEKA (data-matrix-reason-*) to teksty identyczne z webem (4 z 5 zweryfikowane w gra/src/game/civ-matrix-semantic.ts przy 07d2fbd72). Pytanie „czy pokazywać notatkę procesową graczowi” jest produktowe, więc eskalacja jest dopuszczalna, ale uwaga powinna mówić o zgodności z webem (F3).
- Dwa wiersze OTWARTE (ng-city-limit-hint: defekt weba; spr-nie-udalo-sie-odswiezyc: PL poza P3) są zgodne z P4. Nie blokują.
- W 00-dispatch.md brak dopisku rundy 2 (RUNDA: 1/5). Informacja dla orkiestratora, bez wpływu na werdykt.

## 6. Ustalenia do naprawy (numerowane)

1. (important) Zarzut 4, P1, NAJPIERW: uzupełnić kolumnę PL dla 362 kluczy locales/en/data.ftl z tekstu katalogu (np. gra/data/units.json przy pinie 07d2fbd72). Przejrzeć każdą parę PL–EN, poprawić ocenę, zamienić etykietę „(brak: …)” na źródło PL. Plik: dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224/20-przeglad-r1.tsv (kolumna PL, wiersze plik=data.ftl).
2. (important) Zarzut 1, bookkeeping tsv: 14 wierszy „dobrze” ma zmienioną EN (EN_przed≠EN_po) i uwagę „-”. Przeklasyfikować je z uwagą (zły termin/błąd sensu/błąd odmiany) i wpisać uwagę. Wiersze: ttvw-pn, ttvw-epoka, ttvw-przy-rate-pn-ture, ttvw-kosztcelu-pn, ttvw-baza-koszt-pn, ttvw-rate-tur-przy-rate2, ttvw-pula-pn-zostaje-w, smpl-milicja-przy-szturmie, smpl-szturm, k06b-garnizon-klik-ppm-przypisuje-pracownika, dae-na-stole-przyjmij-w, edpl-pn-2, hd-epoka, tdne-epoka. Dodatkowo start-notice (session.ftl:15) z „sztywne, ale poprawne” na „zły termin” (zmiana epoch→era).
3. (nit) Pięć wierszy DO DECYZJI CZŁOWIEKA (data-matrix-reason-*): w uwadze dopisać zgodność z webem (gra/src/game/civ-matrix-semantic.ts) i sformułować pytanie wyłącznie produktowo.
4. (nit) Raport kolejnej rundy: liczba „Age” w słowniczku ma być 16 (nie 15); pin dla sensu to 07d2fbd72 (P2); liczba sztywnych po korekcie to 35; lista 30 z tsv po korekcie 2.

## 7. Werdykt

STATUS: FAIL. defenseNeeded=true.
Powód: F1 i F2 to realne wady wytworu, mierzalne w tsv. Zmiany tłumaczeń są poprawne (zweryfikowane), bramki są zielone, a granice nie są naruszone.

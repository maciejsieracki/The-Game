# 00-dispatch — R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223

TEMAT: R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 405177390124736a008977205162a0d75717f170
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-odmiana-reszta, gałąź claude-wip/d5-odmiana-reszta

## WYZWALACZ
Rejestr D5 poz. 40. Raport runs/R-CLAUDE-D5-I18N-ODMIANA-PL-20261223/14-operator-r2.md (tabele A i B oraz ANEKS, pozycje 1–55) wymienia klucze polskie z błędną odmianą po liczbie („1 miast”, „2 tur”). Wspólna przyczyna: src/ przekazuje napis (String(n)), a Fluent dla napisu zawsze wybiera *[other]. BAZA = wip + poz. 28, 27, 41, 12; integracja po nich i po poz. 33 (wspólne manifesty repin).

## NAJPIERW — stan PRZED
Klucze i linie z listy sprawdź na BAZIE: część tekstów zmieniły poz. 12 i 41. Dla każdej z 55 pozycji zapisz: aktualny klucz, plik:linia, wywołanie w src/. Pozycja nieistniejąca lub już poprawna: zapisz to z dowodem.

## GOAL
Wszystkie pozycje z listy pokazują po polsku poprawną formę dla każdej liczby, a liczba na ekranie wygląda dokładnie tak jak dotąd.

## ROZSTRZYGNIĘCIA JĘZYKOWE (obowiązują, nie pytać ponownie)
- Kategorie wg CLDR pl: one (tylko 1), few (2–4, 22–24…), many (0, 5+, 12–14, 21…), other (ułamki → dopełniacz l.poj.: „1,5 tury”).
- Rzeczowniki męskoosobowe (poz. 24, 25, 49, 50, 52, 53): 1 mieszkaniec / obywatel / wierny; każda inna liczba całkowita, także 2–4: mieszkańców / obywateli / wiernych; ułamek: mieszkańca / obywatela / wiernego.
- Po przyimkach „do”, „z” (poz. 16, 33, 37) dopełniacz: 1 → l.poj. („do 1 tury”, „z 1 aktywnej trasy handlowej”), inne całkowite → l.mn.
- Biernik (poz. 8, 12–15, 36, 48): „1 turę”, „1 jednostkę”, „1 Pracę”.
- Rzeczowniki masowe (tabela B i poz. 54, 55): 1 → mianownik („1 Praca”, „1 złoto”, „1 kultura”, „1 Podatek”), poz. 48 biernik; wszystko inne → dopełniacz l.poj. („5 Pracy”, „40 kultury”). To zastępuje regułę „zakończone na 1” z raportu.
- Poz. 7: rekrut / rekruci→„2 rekrutów” (męskoosobowy, jak wyżej), ułamek „rekruta”.
- Poz. 4 i 20–23: gdy argument jest skrótem tekstowym („OK”, „wszystkie”, „12 tys.”), zostaje dzisiejsza forma; odmiana tylko dla zwykłej liczby.
- Znak „¤” z poz. 13: sprawdź w kodzie weba i portu, czy jest symbolem waluty; nic nie zmieniaj, zapisz ustalenie.

## KRYTERIA KOŃCA (binarne)
- K1: test automatyczny na prawdziwym @fluent/bundle i prawdziwych plikach locales/pl: każda pozycja dla 0, 1, 2, 5, 12, 21, 22, 25 (oraz ułamka tam, gdzie wywołanie go dopuszcza) daje oczekiwany pełny tekst. Test czerwony na BAZIE.
- K2: strażnik wywołań: test czyta src/ i czerwieni, gdy klucz z selektorem liczby dostaje argument sterujący jako napis (String(...), szablon, literał). Mutacja (przywrócenie String(n) w jednym wywołaniu) → czerwony.
- K3: zapis samej liczby na ekranie bez zmian (separatory, przecinek, znak, zaokrąglenie). Liczba do wyboru formy i napis do pokazania to osobne argumenty, wzorem src/ui/formatPlI18n.ts. Test porównuje zapis liczby przed i po dla 1000, 12345 i ułamka.
- K4: locales/en: te same klucze mają poprawne 1 / inne („1 turn” / „2 turns”); test jak K1 dla 1 i 2. Parytet kluczy i argumentów pl/en zielony.
- K5: różnice wobec tekstu weba wpisane w istniejące mechanizmy (i18n-web-divergence.json, liczniki repin) z opisem mechanizmu, bez wyłączania porównań całych ekranów.
- K6: po zmianie ponowny przegląd locales/pl tą samą metodą (grep „{ $x } litera”): lista pozostałych błędnych = 0 albo jawna, z powodem.
- K7: dowód wizualny (granica 6a): zrzuty prawdziwego Chromium z harnessu dla co najmniej 3 ekranów z listy z liczbą 1 lub 2, obejrzane i opisane, przed i po. PNG poza repo ($S w scratchpadzie), w raporcie ścieżki.
- K8: przebieg CI na gałęzi — po pushu przez dział; w raporcie NIE WYKONANO.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Oczekiwane teksty w teście K1 wpisane ręcznie, nie wyliczone tą samą funkcją ani skopiowane z wyniku. Nie pisz „wszystkie 55”, jeśli nie ma wiersza z wynikiem dla każdej pozycji.

## ALLOWLISTA
src-tauri/frontend-v2/locales/{pl,en}/*.ftl; pliki src/** zawierające wywołania 55 pozycji (wyłącznie te wywołania i potrzebny wspólny pomocnik w src/ui/); testy *.test.mjs dla tych zmian; tools/i18n-parity.exceptions.json, tools/i18n-web-divergence.json, tools/repin-*.json (tylko wpisy wynikłe z tych zmian); raporty w runs/<ID>/. Bez zmian w gra/, Rust i workflow.

## BRAMKI
Wszystkie kroki z .github/workflows/frontend-v2.yml po kolei (w tym typecheck:harness), check, node --test wszystkich *.test.mjs, git diff --check. Raport etapu zapisz jako plik .md w runs/<ID>/ (10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, 13-final-control-r1.md).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK DZIAŁU (runda 3, 2026-12-23) — rozstrzygnięcia techniczne, R-PROC §10
- D1 (K5): wariant A. Wpisy kind:"plural" w i18n-web-divergence.json, nakładka rozwija do webValue, SHA weba bez zmian. Harnessy ui2c/ui3b/ui3c/ui3d przez wspólny moduł plural-variants.mjs; miara: liczba różnic jak na bazie 405177390.
- D2 (K5): surowy run-repin-ui2f (99 → 118) nie jest bramką; bramką jest harness:newgame z listą oczekiwanych różnic i ma być zielony z 0 nieoczekiwanych.
- D3 (K7): liczy się każda liczba, dla której forma się zmieniła względem bazy (1, 2–4, 22–24, 93 itd.), nie tylko 1 i 2. Wymagane trzy różne miejsca w interfejsie, przed i po. Dwa zrzuty już są (panel armii i pracy). Trzeci: kreator nowej gry, ng-matrix-note („93 wskaźników” → „93 wskaźniki”), scena rozwinięta i przewinięta tak, by tekst był w kadrze. Brak trzeciego zrzutu jest zarzutem do usunięcia w Obronie, nie powodem DECISION_REQUIRED.
- D4: allowlista rozszerzona zgodnie z poleceniami rund 2 i 3 (i18n-overlay.mjs, i18n-ticket-number.test.mjs, localizedError.ts, fieldPower.ts, nowe testy plural, run-repin-ui2c/ui3b/ui3c/ui3d.mjs, plural-variants.mjs z testem, expected-newgame-diffs.json).
- D5: K8 (CI) i linia Co-Authored-By z nazwą modelu w starszych commitach nie są zarzutami; historii nie przepisujemy, nowe commity bez nazwy modelu.

## DOPISEK DZIAŁU (runda 4, 2026-12-23) — wady znalezione w przeglądzie działu po Final Control r3
- W1 (ważne, regresja): poz. 20–23 (k04c-wyzywienie-ludnoscabsolutna-osob, k04d-zycie-osobrazem-osob, k08e-karty-a-osobrazem-osob, k08e-magazyn-osobrazem-osob). Napis jest skracany (formatManpowerK / formatManpowerCompact: „1,2 tys.”), a forma wybierana z pełnej wartości: 1234 → „≈ 1,2 tys. osoby”, na bazie poprawnie „osób”. Wymaganie z rozstrzygnięć: przy skrócie zostaje „osób”. Naprawa: sterująca liczba tylko wtedy, gdy napis jest zwykłą liczbą (String(n)); inaczej wariant *[other] = „osób” (liczba osób jest całkowita, więc „osoby” dla ułamka nie jest potrzebne). Wspólny mały pomocnik w src/ui/, nie cztery kopie warunku.
- W2 (ważne, regresja): poz. 49–50 (kcs-gainslots-…, k08e-magazyn-gainslots-…). fmtDecPl pokazuje zawsze dwa miejsca po przecinku („+1,00”), a po zapisie dziesiętnym poprawna jest forma „obywatela”, czyli tekst z bazy. Przywróć oba klucze (pl i en) i ich wywołania do stanu bazy, usuń ich wpisy plural i oczekiwania w teście K1, zapisz to jako odstępstwo od listy z powodem.
- W3: brak wartości (NaN: recruitCountNum, zywnoscKarencjaZNum, countNum w session-map-summary). Sprawdź, co wtedy pokazuje ekran na bazie i teraz; tekst przy braku wartości ma być taki jak na bazie.
- W4: przejrzyj wszystkie 55 wywołań pod kątem tej samej klasy: czy napis widoczny = String(liczby sterującej). Tabela w raporcie: klucz, formater napisu, wartość sterująca, zgodne tak/nie, co zrobiono. Dotyczy też formaterów z zaokrągleniem.
- W5: test K1 ma dla tych kluczy używać prawdziwych formaterów z src/ (co najmniej 1, 2, 5, 22, 999, 1000, 1234, 1532, 12003, 1 500 000), a strażnik K2 ma czerwienić, gdy napis w wywołaniu przechodzi przez formater inny niż String(x), a liczba sterująca jest podana bez pomocnika z W1. Mutacja: cofnięcie W1 w jednym wywołaniu → czerwony.
Reguła dla Evaluatora i Final Control: nie pisz „diff czytany w całości”, jeśli czytałeś fragmenty; podaj, które pliki przeczytano. Zdanie z 19-evaluator-r3.md w tej sprawie jest nieprawdziwe (dziennik pokazuje odczyt fragmentów); pomiary z tego raportu są potwierdzone dziennikiem.

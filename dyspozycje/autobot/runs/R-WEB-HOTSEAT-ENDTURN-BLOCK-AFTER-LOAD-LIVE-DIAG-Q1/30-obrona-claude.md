# R-WEB-HOTSEAT-ENDTURN-BLOCK-AFTER-LOAD-LIVE-DIAG-Q1 — obrona Operatora (runda 2/5, odpowiedź na raport Evaluatora f1fedaa49)

STATUS: BLOCK
DOMAIN: GAME (pomiar na żywo + diagnoza; zero zmian w gra/)
TEMAT: R-WEB-HOTSEAT-ENDTURN-BLOCK-AFTER-LOAD-LIVE-DIAG-Q1
GOAL: (1) ustalić przyczynę blokady „Zakończ turę” po wczytaniu w hot-seat; (2) potwierdzić na żywo K-HS2 po FALI 982.
BAZA/KANDYDAT: 1a45b23d461e951e004862a4d726838cb1132588 (checkout --detach, bez zmian w kodzie gry).
ZMIANY-COMMIT: tylko ten plik raportu (`30-obrona-claude.md`). Harness, wyniki JSON i zrzuty z rundy 2 pozostają bez zmian. gra/ bez zmian.
TESTY: nie uruchamiano nowych przebiegów; brak nowych pomiarów. Wnioski z rundy 2 poniżej są skorygowane do tego, co faktycznie zmierzono.
BLOKADY: poprawka zarzutów 1, 2, 3 i 5 wymaga nowego pomiaru (maksymalne suwaki kreatora, zapis/wczytanie przez menu gry lub ekran przekazania, pełny zrzut stanu przy blokadzie, wszystkie przebiegi do T6). Ta runda nie ma czasu na taki pomiar; nie podaję go jako wykonanego.
RUNDY: 2/5 (obrona).
NASTĘPNY KROK: orkiestrator decyduje, czy runda 3 ma wykonać pełny pomiar według zarzutów (harness przepisany pod UI, maksimum suwaków, przebiegi powłokowo), czy zamknąć temat jako nierozstrzygnięty.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedź na zarzuty

1. **PRZYJMUJĘ.** Raport §1 sam przyznaje: „Maksymalnych ustawień NIE ZMIERZONO”, scenariusz użył domyślnych suwaków kreatora (poza dwoma foteli i dystansem). Nie ma dowodu dla poziomu maksymalnego. Nie wskazano też, który poziom uznano za maksymalny.
2. **PRZYJMUJĘ.** Harness zapisuje i wczytuje przez `window.__truceTestDebug.saveForTest/loadForTest` (`pomiary/measure.cjs`, linie 121–123). Ekran przekazania hot-seat nie był wywołany, więc wnioski o K-HS2 i K-HS3 dotyczą tylko tej ścieżki. Raport 10 §3.3 mówi „POTWIERDZONE na żywo” bez tego zastrzeżenia. Korekta: potwierdzone wyłącznie dla wczytania przez hak testowy.
3. **PRZYJMUJĘ.** W końcowej wersji harnessu karta odkrycia jest zamykana przyciskiem „Zamknij” przed kliknięciem „Zakończ turę” (`measure.cjs` 182–190). Blokada tym samym nie wystąpiła w A4/B4/C4 i nie jest obserwowana. Pola `dom` i `komunikatGry` istniały tylko w starszych wersjach, których kod nie jest w repo. Jedyny zrzut blokady to `pomiary/zrzut-blokada-karta-decyzji-C1.png` z przebiegu C1 (wersja starsza).
4. **PRZYJMUJĘ.** Raport 10 klasyfikuje blokadę w C1 jako kartę odkrycia, a zrzut pokazuje kartę decyzji produkcji. W `wynik-C1.json` w kroku przejścia tury nie ma odnotowanego okna odkrycia w momencie blokady. Nie ponowiłem oglądania PNG w tej rundzie, więc nie rozstrzygam, które okno było otwarte. Raport 10 używa też dwóch nazw miasta (dispatch: „Ateny”, zrzut według zarzutu: „Rawenna”); przyjmuję, że nie jest to rozstrzygnięte. Twierdzenie o blokadzie po wczytaniu w B(v1), trwającej ok. 15 s, nie ma dowodu w repo (`wynik-B1.json`: brak blokad, max oczekiwanie 470 ms). Zamierzony charakter blokady oparty na decyzji Q62=A nie zmienia tego, że karta produkcji pozostaje nierozstrzygnięta.
5. **PRZYJMUJĘ.** Liczba przebiegów w raporcie 10 jest zawyżona jako „12 przebiegów spełniających kryterium”. Pełne przejście do T6/T7 mają tylko: B1, C2, A4, B4, C4 (5 przebiegów). A1–A3, B2–B3, C1 i C3 zakończyły się wcześnie na nieobsłużonej karcie odkrycia (starsza wersja harnessu). Ich wyniki nie służą do wniosku o blokadzie po wczytaniu.

## Skorygowane wnioski z rundy 2 (zamiast tabeli z raportu 10)

- Zmierzono: 5 pełnych przebiegów (B1, C2, A4, B4, C4), 7 niepełnych. Serie A/B/C ze wczytaniem przez hak testowy.
- Blokada „Zakończ turę” zaobserwowana na żywo: otwarta karta odkrycia technologii (`wood-tech-pilot`) oraz jednorazowo karta decyzji produkcji (C1, tura 5, fotel 2). Warunek karty odkrycia: `main.ts` 44189–44190, `isTechDiscoveryNoticeOpen()`.
- Przyczyna blokady po wczytaniu: NIE ZMIERZONO. Brak dowodu, że wczytanie ją powoduje. Brak dowodu przeciwnego: próba pełnego zbadania wymagała zamknięcia karty przed kliknięciem, więc blokada w końcowej wersji nie była obserwowana.
- K-HS2 (aktywny fotel i tura po wczytaniu w połowie rundy): zgodne w 8/8 wczytaniach hakiem testowym. Potwierdzone tylko dla tej ścieżki, nie dla menu gry.
- K-HS3: nierozstrzygnięte. Rekomendacja z raportu 10 §8 („zamknąć jako blokada zamierzona, nie związana z wczytaniem”) jest za mocna w stosunku do danych i ją wycofuję.
- Maksymalne ustawienia kreatora: NIE ZMIERZONO.

## Uwagi dla orkiestratora

- Dla rundy 3 potrzebny jest harness z zapisem i wczytaniem przez UI, maksymalnymi suwakami (poziom maksymalny do zadeklarowania w raporcie) i zrzutem stanu przy każdej blokadzie, bez zamykania karty przed kliknięciem.
- Pytanie ABC o UX karty odkrycia (tempo tury) pozostaje do decyzji właściciela; nie jest to błąd.

# R-WEB-HOTSEAT-ENDTURN-BLOCK-AFTER-LOAD-LIVE-DIAG-Q1 — Final Control (runda 2/5)

STATUS: FAIL
DOMAIN: GAME (pomiar na żywo; gra/ bez zmian)
TEMAT: R-WEB-HOTSEAT-ENDTURN-BLOCK-AFTER-LOAD-LIVE-DIAG-Q1
GOAL: (1) przyczyna blokady „Zakończ turę” po wczytaniu w hot-seat; (2) potwierdzenie K-HS2 po FALI 982 na żywo.
ZMIANY-COMMIT: kandydat 43110873e (baza 1694242a9 jest jego przodkiem: `git merge-base --is-ancestor` = tak). `git diff --name-only` baza..kandydat: wyłącznie runs/<ID>/** (18 plików), `git diff -- gra` pusty. Allowlista OK. Ten raport: jedyny plik w moim commicie.
TESTY: tsc i 5 bramek referencyjnych NIE URUCHOMIONE — brak zmian w gra/ (diff pusty), więc wynik byłby identyczny z bazą; to nie jest dowód zielonych bramek, tylko brak zmiany. Własna weryfikacja dowodów: odczyt measure.cjs (linie 100–200), wynik-C1.json, wynik-A4.json, wynik-B1.json, raportu Operatora i obrony. Nowego pomiaru na żywo nie wykonywałem (wymagałby przepisania harnessu).
BLOKADY: patrz niżej.
RUNDY: 2/5 (zużyte 2, ostatni werdykt tej rundy FAIL; Evaluator + obrona zgodne co do luk).
NASTĘPNY KROK: runda 3 tego samego ID (Operator), harness pod UI.
DEPLOY/PUSH: NIE WYKONANO

## Ocena zarzutów Evaluatora i odpowiedzi obrony (bez etykiet ról)

| nr | zarzut | moja weryfikacja | decyzja |
|---|---|---|---|
| 1 | Maksimum ustawień nie zmierzone | Potwierdzone: raport §1 przyznaje „NIE ZMIERZONO”; harness zmienia tylko fotele, cywilizacje, dystans. Stała ZASADA TESTOWANIA naruszona, a raport nie wskazuje poziomu uznanego za maksymalny. | NAPRAW |
| 2 | Zapis/wczytanie hakiem testowym, nie UI i nie ekranem przekazania | Potwierdzone: measure.cjs używa `window.__truceTestDebug.saveForTest/loadForTest`; `handoff` = null w krokach. Cel dotyczy ścieżki gracza w hot-seat (menu zapisu, ekran przekazania). Wnioski K-HS2/K-HS3 ważne tylko dla haka. | NAPRAW |
| 3 | Brak pełnego stanu i zrzutu przy blokadzie kartą odkrycia; wersja końcowa maskuje blokadę | Potwierdzone: końcowa wersja zamyka kartę przed kliknięciem, więc A4/B4/C4 nie obserwują blokady w ogóle; kod A1–C3 nie jest w repo. | NAPRAW |
| 4 | Karta decyzji produkcji nierozstrzygnięta, rekomendacja za mocna | Potwierdzone własnym odczytem wynik-C1.json: krok s10 ma równocześnie „karta odkrycia (zamknięto: false)” i komunikat „1 karta wymaga decyzji. Pokaż →”; klasyfikacja KARTA-ODKRYCIA nie rozstrzyga, które z dwóch okien blokuje. Twierdzenie o ~15 s blokadzie po wczytaniu (B v1) nie ma dowodu w repo. Rekomendacja „zamknąć K-HS3” bezpodstawna przy n=4/serię z różnymi światami. | NAPRAW |
| 5 | Zliczenie „12 przebiegów” zawyżone | Potwierdzone: pełne T6–T7 tylko B1, C2, A4, B4, C4 (5 z 12). | ODDAL jako korektę raportu (liczbę podać 5), w ramach rundy 3 |

Obrona przyjęła wszystkie 5 zarzutów i sama wycofała rekomendację K-HS3; zgadzam się, ale obrona nie dostarczyła nowych danych, więc luki pozostają.

## Co jest wiarygodne (PASS-owe fragmenty)

- 8/8 wczytań zgodnych (tura, aktywny fotel, lista foteli) — ale tylko przez hak testowy; to częściowe potwierdzenie K-HS2 (brak powtórki tury fotela 1), nie na ścieżce UI.
- 0 błędów konsoli/pageerror w wynikach.
- gra/ bez zmian, zakazy buildu w gra/ nie złamane (wg raportu; nie wykryłem śladu przeciwnego w diffie).

## Co nie spełnia celu

- GOAL (1): przyczyna blokady po wczytaniu NIE ustalona. Zaobserwowano tylko, że blokada kartą odkrycia występuje też bez wczytania (seria C) — to wskazówka, nie dowód, bo harness nie wyraża ścieżki UI i maskuje blokadę w końcowej wersji.
- GOAL (2): K-HS2 potwierdzone wyłącznie dla haka testowego.

## Zadanie rundy 3 (ten sam ID)

1. Zapis i wczytanie ścieżką UI gracza (menu zapisu, wczytanie z menu głównego, ekran przekazania hot-seat); po wczytaniu sprawdzić stan okien i `handoff`.
2. Kreator przy maksimum ustawień (suwaki/trudność na najwyższy poziom) albo jawne wskazanie, który poziom uznano za maksymalny i dlaczego.
3. Harness NIE zamyka kart przed kliknięciem „Zakończ turę”; przy każdej blokadzie zapis pełnego stanu (komunikat gry, otwarte okna, oba typy kart rozróżnione, aktywny fotel, tura, wpisy `[EndTurn] blocked`) + zrzut.
4. Ten sam świat (ziarno) w seriach A/B/C, ≥2 przebiegi na serię, wszystkie do T6/T7; harness i wersja końcowa w repo, każdy przebieg tą samą wersją.
5. Jawnie rozstrzygnąć, czy karta decyzji produkcji blokuje po wczytaniu (czas do odblokowania, powód).

## UWAGI-DLA-ORKIESTRATORA

- Nie zamykać K-HS3 na podstawie rundy 2; nie kierować pytania ABC o UX karty odkrycia przed pomiarem UI.
- Jeśli kolejne rundy Haiku dadzą ten sam wynik, rozważyć wyjątek Sonneta po dwóch nieudanych rundach (reguła z CLAUDE.md) — runda 2 jest drugą nieudaną.

# R-WEB-SMOKE-ROBOCZA-F980-LIVE-PLAYTHROUGH-Q1 — raport Obrony Operatora (runda 2/5)

STATUS: BLOCK
DOMAIN: GAME (weryfikacja na żywo, bez zmian kodu gry)
TEMAT: R-WEB-SMOKE-ROBOCZA-F980-LIVE-PLAYTHROUGH-Q1
GOAL: przejść w headless Chromium zbudowany bundle origin/main jak gracz (kreator na maksimum, start, 25 tur, zapis/wczytanie, bitwa), w 1920x1080 i 1366x768; raportować co działa i nie działa, z zrzutami i logiem konsoli.
BAZA/KANDYDAT: 208e3dc387505ff1fc4bd6477eb29a2f3e23d030 (origin/main); kandydat cb29b5922fe3d9d8d309deded23bf40e5ee8bdc4; raport Evaluatora 5e8fbf0bedb700c21ecbcfe8bf0bfec6bbdd7745.
ZMIANY-COMMIT: `pomiary/playthrough-harness.cjs` (harness v2, bez zmian w `gra/`), dodane dowody `pomiary/r2-*` (wyniki JSON, logi konsoli, 8 zrzutów), ten raport. Kod gry nietknięty.
TESTY: przebiegi w Chromium (patrz niżej). Bramki `tsc`/testy tematu nie dotyczą (brak zmian kodu gry); NIE URUCHAMIANO.
BLOKADY: (1) 25 tur NIE osiągnięte (1920x1080: 12 z 25; tura 13 zablokowana), (2) ustawienia maksymalne NIE ustawione (skrypt nie zmienił suwaków — patrz odpowiedź na zarzut 8), (3) 1366x768: przebieg przerwany w turze 10 (wyjątek „Target page … has been closed”, przyczyna nieustalona), (4) zapis/wczytanie, panel rywala, bitwa, przełącznik „Korzystaj z zapasów”: NIE ZMIERZONO, (5) środowisko: w trakcie rundy usunięto katalog scratchpad z bundlem (sprzątanie /tmp) i dowiązania `node_modules` innych worktree; dysk spadł do 302 MB wolnego (ENOSPC przy edycji), po czym wzrósł do 13 GB. Przebiegi powtórzono z bundla zbudowanego ponownie poza /tmp (`/home/user/r2-scratch`).
RUNDY: 2/5 (runda 1 = BLOCK, runda 2 = ta obrona; po niej wymagana kolejna runda na zmianach niżej)
NASTĘPNY KROK: runda 3 Operatora: (a) obsłużyć kartę odkrycia technologii zamykaną ikoną „×” (bez napisu „Zamknij”) i decyzję produkcji „Kolejka pusta — wybierz budynek” (przycisk OTWÓRZ → wybór budynku); (b) naprawić ustawianie maksimum kreatora (zob. zarzut 8); (c) przejść 25 tur w 1920x1080 i 1366x768; (d) dopisać zapis/wczytanie ze slotu, bitwę, panel rywala, przełącznik zapasów.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora

Zasada: PRZYJMUJĘ = poprawiono w tej rundzie albo jawnie zostaje otwarte; ODRZUCAM = z dowodem.

1. PRZYJMUJĘ (częściowo wykonane). Wynik 1920x1080: 12 z 25 tur (tury 1–12 przeszły, `r2-wynik-1920x1080.json`, pole `turns`); tura 13 zablokowana przez kartę „Łowiectwo” (`r2-1920x1080-blokada-tura13.png`) i nieobsłużoną decyzję produkcji. Panel rywala, zapis/wczytanie ze slotu, bitwa i przełącznik zapasów — NIE ZMIERZONO (brak kroków w harnessie).
2. PRZYJMUJĘ. Przebieg 1366x768 wykonany (`r2-wynik-1366x768.json`): 9 tur przeszło, tura 10 przerwana wyjątkiem przeglądarki („Target page, context or browser has been closed”). Przyczyna (awaria Chromium, timeout czy zamknięcie okna) NIE ustalona; w logu `r2-konsola-1366x768.log` brak błędów konsoli przed przerwaniem.
3. PRZYJMUJĘ (częściowo). Harness v2 zamyka okna „Zamknij/OK/Dalej/Kontynuuj” także po fazie AI i ponawia klik „Zakończ turę” (w danych: `zamknietoModale`, `po-fazie-AI:Zamknij` w turach 6 i 11 (1920) oraz 4 i 7 (1366)). NIE obsłużono: kart z ikoną „×” bez napisu „Zamknij” (np. „Łowiectwo”, tura 13), decyzji produkcji (`wymagaDecyzji` zawsze false — wykrycie po tekście „WYMAGA DECYZJI” nie zadziałało przy tym widoku). Badań i budowy harness nie wybiera.
4. PRZYJMUJĘ — klasyfikacja P1 nie została rozstrzygnięta dowodem. Dowód przeciwko „zamierzonej blokadzie karty” jest częściowy: po kliknięciu „Zamknij” tura przechodziła w czterech przypadkach (1920: tury 6 i 11; 1366: tury 4 i 7), więc samo okno modalne nie blokuje tury na stałe. Dowodem na blokadę w tur. 13 jest jednak ekran z panelem „1 WYMAGA DECYZJI: Produkcja: Ateny — kolejka pusta” i wyszarzonym „Zakończ turę” (`r2-1920x1080-blokada-tura13.png`); czy to bramka zamierzona — nieustalone. Kandydat P1 pozostaje otwarty do rundy 3 (obsługa decyzji).
5. PRZYJMUJĘ — kandydat P2 (rozbieżność Grecy/Rzymianie) wycofany z listy kandydatów: nie ma dowodu rozbieżności. Dowody: wybór „Grecy” w kroku 3 (`pomiary/1920x1080-krok3-cywilizacja.png`, runda 1), miasto „Ateny” w turze 5 (`pomiary/1920x1080-tura5.png`, runda 1). Wniosek nie jest dowodem braku błędu — jest tylko brakiem dowodu błędu.
6. PRZYJMUJĘ (częściowo). Wysokości elementów kreatora zmierzono (`kreator-krok4-wysokosci-kart`: unikalne wysokości 31, 34, 96 px) — to pomiar wszystkich elementów z klasą „sett/card”, NIE wysokości kart siatki, więc wniosek „karty równej wysokości” pozostaje NIE ZMIERZONO. Efekt „Przywróć domyślne”: w tej rundzie fingerprint tekstu kreatora ZMIENIŁ SIĘ po kliknięciu (`kreator-przywroc-domyslne`: ZMIENIŁO) — ale przed kliknięciem nie zmieniono żadnej wartości, więc zmiana może pochodzić z zamknięcia okna „Zaawansowane”; NIE ZMIERZONO jako efekt przywracania. Napis o limicie rywali w Kamieniu — NIE ZMIERZONO (wymaga epoki Kamienia z dużym limitem; nie wybrano).
7. PRZYJMUJĘ. Nazwy zrzutów są teraz generowane z numeru tury i etapu (`<viewport>-tura<N>.png`, `blokada-tura<N>.png`, `krok4-*.png`); zrzut „koniec-25” nie jest już tworzony przed 25. turą. Zrzuty z rundy 1 (`pomiary/1920x1080-*.png`, w tym `koniec-25`) są zachowane jako historia i opisane jako stan z tury 5.
8. PRZYJMUJĘ — NIE WYKONANO. Zasada testowania (maksimum) nie została spełniona: skrypt próbował ustawić maksimum przez prawe strzałki wierszy kreatora (`kreator-ustaw-maksimum`), ale wartości w danych (`setMaxRows`, `r2-wynik-1920x1080.json`) nie zmieniły się mimo kliknięć (np. „Rozmiar mapy: Standardowy”, „Liczba cywilizacji: 4”, „Udział lądu: 30%”). Przebiegi są więc na ustawieniach kreatora w stanie domyślnym: „Standardowy, 4 cywilizacje, Kontynenty, 30% lądu, Normalny, Normalny”. Wyjątek przy tym nie jest wyjaśniony. Maksimum (wg kreatora: największy rozmiar mapy, najwyższa liczba cywilizacji dopuszczona przez epokę, najwyższy poziom trudności/barbarzyńców, 80% lądu jako maksimum udziału — z zastrzeżeniem czasu generowania, zob. zapis w WIZREST) pozostaje do ustawienia w rundzie 3.
9. PRZYJMUJĘ. Pola `oczekiwanieNaPrzyciskSek` (czekanie na odblokowanie „Zakończ turę”) i `czasTuryAISek` (od kliknięcia do zmiany numeru tury, łącznie z ponowieniami po zamknięciu okna) są rozdzielone. Zarzut zawierał błąd: w starej wersji `czasTurySek` obejmował czekanie 20 s na klik i do 120 s na zmianę tury — w nowej wersji czas czekania jest osobny. Wartości `czasTuryAISek` w tych przebiegach: 1,7–4,3 s w turach bez okna; 17,6–19 s w turach z oknem po fazie AI (pętla ponowienia). Czas tury w tym zakresie jest mierzony poprawnie tylko dla tur bez ponowienia.
10. PRZYJMUJĘ. Ścieżki nie są już zakodowane w cudzym worktree: `GRA` wyliczane jest względem położenia skryptu, plik bundla i katalog wyniku podaje się zmiennymi `BUNDLE_HTML` i `OUT_DIR`, a kod Chromium pochodzi z pomocnika `gra/tools/_chrome-path.cjs`. Odtwarzalność wymaga jednak zainstalowanego `gra/node_modules` (symlink do cudzego worktree w tej rundzie — usunięty przed commitem).
11. PRZYJMUJĘ. Log konsoli obejmuje teraz wszystkie typy (`log`, `info`, `warning`, `error`, `pageerror`), zapisywany jest surowy plik `r2-konsola-<viewport>.log` (1920: 1170 linii `log`, 31 `warning`, 0 `error`; 1366: 4 `log`, 2 `warning`, 0 `error`) oraz liczniki w JSON (`consoleCounts`).

## Wyniki tej rundy (dane surowe)

| Krok / pomiar | 1920x1080 | 1366x768 |
|---|---|---|
| Menu → Rozpocznij grę | OK | OK |
| Kreator kroki 1–3 (Grecy wybrani) | OK | OK |
| Kreator krok 4: ustawienia na maksimum | NIE UDAŁO SIĘ (zarzut 8) | NIE UDAŁO SIĘ (zarzut 8) |
| Kreator „Szczegółowość świata” (Zaawansowane) | OK (widoczne) | OK |
| „Przywróć domyślne” | ZMIENIŁO (przyczyna nieustalona) | ZMIENIŁO |
| Generowanie świata | OK, 40 s | OK, 147 s (tylko 1366 po wolnym CPU; nie porównywano) |
| Założenie stolicy (hak testowy) | OK | OK |
| Tury | 12/25 przeszło; tura 13 BLOKADA | 9/10 przeszło; tura 10 wyjątek przeglądarki |
| Przełącznik „Korzystaj z zapasów” | NIE ZMIERZONO | NIE ZMIERZONO |
| Zapis/wczytanie, panel rywala, bitwa | NIE ZMIERZONO | NIE ZMIERZONO |
| Błędy konsoli `error` / `pageerror` | 0 / 0 | 0 / 0 |

Zrzuty w `pomiary/r2-*.png`; surowe dane w `pomiary/r2-wynik-*.json`; logi w `pomiary/r2-konsola-*.log`.

## Uwagi dla orkiestratora

- Kandydat blokujący w tej rundzie to błąd środowiska i harnessu, nie gry: wszystkie tury przechodzą po zamknięciu okna, a tura 13 wymaga obsługi decyzji produkcji, której harness nie wykonuje. Nie stwierdzono błędu gry w konsoli.
- Dwa przebiegi ustawień: wymagają naprawy zmiany wartości kreatora przed kolejną rundą. Bez tego kolejna runda powtórzy zarzut 8.
- Harness v2 wymaga `gra/node_modules` z playwright i vite; w tej sesji użyto dowiązania do cudzego worktree (usunięte). Na czysty worktree trzeba zainstalować zależności poza repo.
- Usuwanie katalogu scratchpad w trakcie rundy zniszczyło bundle; w rundzie 3 bundle budować poza `/tmp`.

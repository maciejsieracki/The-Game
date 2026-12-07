# Obrona Operatora, runda 2 — R-WEB-GROWTH-SAME-SIZE-CITY-PLAYER-VS-AI-CAUSE-DIAG-Q1

STATUS: BLOCK
DOMAIN: GAME (diagnoza; zero zmian kodu gry)
TEMAT: R-WEB-GROWTH-SAME-SIZE-CITY-PLAYER-VS-AI-CAUSE-DIAG-Q1
GOAL: ustalić przyczynę różnicy wzrostu %/turę miasta gracza vs AI przy tej samej wielkości miasta (runda 2: E3 w grze na kopii).
ZMIANY/COMMIT: tylko runs/<ID>/** (przywrócenie dowodów r1 + ten raport). Baza kandydata: fb3aa11d4.
TESTY: NIE ZMIERZONO w pełnym zakresie E3. Wykonano: kopia gry poza repo zbudowana z gra/tools/egypt-growth-audit-patch.cjs (npm ci --ignore-scripts: 71 pakietów; vite build: OK, 23,85 s). Smoke-test harnessu (run-r2.cjs jako run.cjs, 2 tury, seed 42, Normalna) nie zwrócił wyniku w czasie tej rundy.
BLOKADY: E3 w grze (pkt 1, 2, 3, 5 dispatchu r2) NIE ZAKOŃCZONE. Harness nie dał wyniku przed końcem rundy; rozszerzenie zrzutu per miasto (zaopatrzenie, szczęście, zdrowie, spichlerz, wspólna Racja po klampie) w kopii nie wykonane. Pkt 4 (nakarmione) i pkt 6 (werdykt) nie rozstrzygnięte bez E3.
RUNDY: 2/5 (obrona). Ostatni werdykt Evaluatora: FAIL.
NASTĘPNY KROK: runda 3 — dokończyć smoke run; rozszerzyć dump w kopii o pola z pkt 1 dispatchu r2; macierz 4 ziarna x 40 tur Normalna; raport liczbowy.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedź na zarzuty Evaluatora r2

1. PRZYJMUJĘ. Kandydat usunął 30-obrona-claude.md oraz pomiary/e1-dekompozycja.ts, e1-wynik.txt, e2-kryterium-przeplyw.ts, e2-wynik.txt. Przywrócone z bazy 42218903689c0ad2d8d994e8655dd8759a10d4b6. Obrona r1 przywrócona jako `30-obrona-claude-r1.md` (żeby nie nadpisać tej rundy); pliki pomiarów przywrócone pod oryginalnymi nazwami.

2. PRZYJMUJĘ. Werdykt „Racja zamierzona, tłumaczy ok. 3 pp” nie jest udowodniony. Zapas żywności = 0 po obu stronach w danych r3, więc reguła „bilans z przepływu vs zapas” nie tłumaczy różnicy Racji. Klamp `maxSafePoziomRacjiForCity` tylko dla człowieka pozostaje niezbadany. Werdykt „zamierzone” cofam do stanu NIEUSTALONE.

3. PRZYJMUJĘ. Liczba „ok. 3 pp od Racji” nie jest policzona. Jedyna policzona wielkość: 2,18 pp różnicy przy identycznej Racji (matched n=99, odtworzone w tej rundzie).

4. PRZYJMUJĘ. Powód „hak nie istnieje w bazie” był błędny: gra/tools/egypt-growth-audit-patch.cjs i egypt-growth-audit-run.cjs są w bazie, a kopia zbudowała się bez błędów. E3 nie został wykonany w tej rundzie (patrz BLOKADY). Dysk: 7,0 GB wolnego przy starcie tej rundy.

5. PRZYJMUJĘ. „Racja 6 (maksimum)” opisywało ustawienie żądane przez harness (setOwnerRation 6), a nie wartość efektywną. Dane pokazują poziomRacji gracza 1–2,5 przy poziomRacjiOverride=false (ograniczenie wynika z klampu dla człowieka). Ustawień r3 nie wykazano. Kopia r2 (062e6913c) NIE jest przodkiem bazy fb3aa11d4 — wnioski o bazie traktuję jako niezweryfikowane.

6. PRZYJMUJĘ. Wiersze zaopatrzenie, szczęście, zdrowie, spichlerz, premia cywilizacji i irygacja per właściciel są NIE ZMIERZONO (klucze zrzutu miasta ich nie zawierają). Wiersz „Premia trudności +1 dla gracza” usuwam: brak cytatu kodu, sprzeczne z dispatchem (trudność 0 pp). Pytania B i C bez pomiaru — nie zadawać.

7. PRZYJMUJĘ. Warianty pytań zawierały język mechanizmu (klamp, bilans z przepływu). Do przepisania wg ZASAD ABC §2 dopiero po E3. W tej rundzie NIE zadaję pytań do właściciela.

## Co wiadomo z dowodów (bez nowych pomiarów)

- Administrator NIE jest wejściem wzrostu (ustalone w r1; zgodne z danymi).
- Tempo wspólne dla obu stron (0 pp; ustalone w r1).
- Racja tłumaczy w danych tylko część różnicy; po dopasowaniu Racji zostaje 2,18 pp.
- Źródło pozostałej części: NIE ZMIERZONO.

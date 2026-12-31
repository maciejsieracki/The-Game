STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231
GOAL: Ocena rundy 2 (commit c2c3a57223bdf48583d7124ce43caf56ca794c2c): czy K1–K3 z dispatchu i dopisku rundy 2 są spełnione, zakres = allowlista, bramki zmierzone we własnym worktree.
ZMIANY/COMMIT: Oceniany commit c2c3a57223. Diff względem bazy 45642ad8c9: 4 pliki, 172 wstawienia, 0 usunięć. Kod: tylko src-tauri/frontend-v2/src/main.cityPanel.test.mjs (+31, nowy test „the EN panel repeats no Polish text of the frontend, in every tab”, stałe ENGINE_NAME i EN_SHARED_OK, linie 774–775). Reszta to katalog runu dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231/ (00-dispatch.md, 10-operator-r1.md, 14-operator-r2.md). Zakres mieści się w allowliście (frontend-v2 + katalog runu). Nie dotknięto gra/, locales/, src/ paneli ani tools/. git diff --check dla bazy..HEAD: czysto.
TESTY (mierzone przeze mnie w świeżym worktree --detach c2c3a57223, usunięty po ocenie; npm ci w src-tauri/frontend-v2 OK; Cargo nie uruchamiany, bo brak zmian w Rust):
- npm run typecheck: exit 0.
- npm run check: exit 0.
- npm run test:i18n: exit 0.
- node --test src/main.cityPanel.test.mjs: 27/27 pass, 0 fail (w tym nowy test).
- Mutacja (tymczasowa, przywrócona, git status czysty): src/controller/cityPanelSections.ts:234 literał „ℹ Szczegóły” zamiast t('k07b-p1-szczegoly') → nowy test „the EN panel repeats no Polish text…” not ok (test 19); suma 20 pass / 7 fail. Czerwień potwierdzona.
- npm run harness:i18n: exit 0, WYNIK: PASS.
- npm run harness:newgame: exit 0, oczekiwane=140, known_bug=6, nieoczekiwane=0, nieaktualne=0.
- KOD-EN (tools/i18n/check-new-code-en.test.mjs, uruchomione z katalogu tools/i18n): 122 pass, 0 fail.
- Nie powtórzono: node --test tools/*.test.mjs (operator podaje 275 pass, 0 fail) — niezweryfikowane przeze mnie.
- Nie uruchomiono natywnej aplikacji Tauri ani npm run build/dev.
POMIAR (zweryfikowany ze zrzutu d5-dump.json z sesji operatora): EN 155 unikalnych tekstów, PL 157, część wspólna 12 (‹ › × 2 4 Rzym Wojownik Zwiadowca stolarnia, title: Wojownik · 22/22 HP, title: Zwiadowca · 10/10 HP, Prod.). Liczby zgodne z raportem operatora. Pozostałe teksty EN, które przejrzałem na liście, są angielskie. Zrzut ma 9 zakładek w każdym języku.
K1 (spis paneli, plik:linia): sprawdzone w worktree — src/main.ts:34 (import createCityPanelHost), :161 (komentarz „Other panels stay unmounted.”), :167 (diploList), :168 (cityList), :311, :319, :365 (createCityPanelHost). Zgodne z raportem operatora. Pomiar miasta jest na JEDNYM fixture (CITY_WITH_UNITS) — K1 spełnione częściowo (patrz ustalenie 1).
K2: operator nie przeniósł żadnego tekstu na klucze, bo w zmierzonym stanie nie ma polskiego tekstu frontendu do przeniesienia (jedyny wspólny „Prod.” = angielski skrót). Uzasadnienie jest spójne z pomiarem na tym fixture, ale dotyczy jednego stanu gry.
K3: test PL/EN istnieje, jest zielony i czerwieni się na mutacji. Stanowi jednak świadomie słabszą gwarancję niż nazwa wskazuje (patrz ustalenie 2).

BLOKADY:
1. Cel tematu („W grze EN zamontowany panel miasta nie pokazuje polskich tekstów”) nie jest zamknięty: cztery nazwy z silnika (Rzym, Wojownik, Zwiadowca, stolarnia; razem 6 tekstów z title) zostają po polsku w EN. Decyzja właściciela (dane silnika: rust-port/engine/data/units.json, buildings.json, city-names-pools.json) — zgodnie z raportem operatora, nie blokada techniczna tej rundy.
2. Zakres pomiaru: jeden fixture (CITY_WITH_UNITS), 9 zakładek. Stany z budynkami i kolejką produkcji nie są zmierzone (operator to przyznaje).
3. Pomiar znacznikiem (scena w i18n-dto-marker-entry.ts) nie wykonany; zamiast niego zrzut DOM dopuszczony dopiskiem rundy 2.

USTALENIA DLA OBRONY (plik:linia, oczekiwana poprawka):
1. src-tauri/frontend-v2/src/main.cityPanel.test.mjs:774–775 — ENGINE_NAME wyłącza z testu globalnie cztery polskie nazwy silnika; test jest zielony mimo BLOKADY 1. Poprawka: zawęzić wyjątek do listy z komentarzem wskazującym dane silnika (units.json, buildings.json, city-names-pools.json) albo jawnie oznaczyć test jako niepokrywający nazw silnika.
2. src-tauri/frontend-v2/src/main.cityPanel.test.mjs:787 i :808 — liczba zakładek `i < 9` na sztywno; poprawka: użyć tabs().length z asercją równą 9.
3. src-tauri/frontend-v2/src/main.cityPanel.test.mjs:787–793 — choose('pl') przywracające język nie jest w try/finally; po nieudanej asercji następny test startuje w EN. Poprawka: try/finally.
4. Pokrycie pomiaru (bez zmiany kodu w tej rundzie): jeden fixture; K1 częściowo spełnione. Poprawka: runda 3 albo jawna akceptacja właściciela.

NASTĘPNY KROK: Obrona (ten sam ID) usuwa lub dokumentuje ustalenia 1–4, potem Final Control. Decyzja właściciela: BLOKADA 1 (nazwy silnika, „Rzym” w EN) oraz „Prod.” (zostaje czy zmienić na „Production”). Opcjonalnie runda 3: fixture z budynkami i kolejką.

DEPLOY/PUSH: NIE WYKONANO

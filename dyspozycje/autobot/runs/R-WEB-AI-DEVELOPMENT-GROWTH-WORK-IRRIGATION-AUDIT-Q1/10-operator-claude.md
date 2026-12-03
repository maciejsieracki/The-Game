# 10-operator-claude — R-WEB-AI-DEVELOPMENT-GROWTH-WORK-IRRIGATION-AUDIT-Q1, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-AI-DEVELOPMENT-GROWTH-WORK-IRRIGATION-AUDIT-Q1 (pomiar na żywo; bez zmian gra/src i gra/data)
GOAL: tura po turze gracz vs AI przy maksymalnych ustawieniach; pierwszy odtwarzalny rozjazd w łańcuchu populacja → Praca → ulepszenia → żywność → wzrost; pierwsza irygacja (właściciel, tura, koszt, epoka, badanie).
BAZA: 554a62e45d8f2d41fdd8ac4fc901e5391205a88b (origin/main, FALA 951). Chromium headless, realne `startNewGame`, realne `endTurn`.

## ZMIANY/COMMIT
- Repo: nowy `gra/tools/ai-growth-audit-run.cjs` (harness, allowlista) oraz dowody w `runs/…/evidence/live-q1/`:
  - `run-4242.trim.json.gz`, `run-1337.trim.json.gz`, `run-human-auto-4242.trim.json.gz` (tura po turze, 30 tur, miasta, racje, wzrost ułamkowy, ulepszenia na heksach, Nauka, zbadane gracza, pula Pracy AI; liczniki decyzji automatu),
  - `scratch-main-hook.diff` (hak odczytu/ustawień użyty TYLKO w kopii poza repo; w repo nie ma zmian gra/src).
- Kopia gry do budowy: `scratchpad/growth-audit/gra` (poza repo), build `vite build --outDir scratchpad/growth-audit/dist` (bez `npm run build`).
- Pełne surowe JSON (ok. 52 MB każdy) pozostają poza repo w `scratchpad/growth-audit/out/`.

## MAKSYMALNE USTAWIENIA (zasada testowania 2026-11-26)
- Suwak Żywności (poziom racji, skala 0–6, WYZYWIENIE_MAX = 6): ustawiony na 6 dla każdego właściciela (ta sama ścieżka co suwak globalny: `ownerDefaultPoziomRacji` + broadcast). Uwaga: gra sama obniża racje miast do ich limitu bezpieczeństwa żywnościowego (patrz tabela), więc 6 nie utrzymuje się.
- Pula Pracy na ulepszenia (`pracaAutoPercent`): 100% dla każdego właściciela.
- Trudność: „Trudny” = najwyższy poziom nazwany w grze. Uwaga: dla gracza daje 0 pp bonusu wzrostu (Łatwy +2 pp nie mierzono). Maksimum jest tu jednoznaczne tylko w nazwie; zapis wyboru.
- Mapa: Standardowy, typ kontynenty, seedy 4242 i 1337 (drugi seed).
- Wariant dodatkowy: gracz z trybem automatu ulepszeń („auto”), seed 4242.

## WYNIKI (liczby z surowych danych, zapis `run-*.trim.json.gz`)
Format komórek: pop / racja / ułamek wzrostu. Gracz = miasto „Rzym” (owner 0). AI = pierwsze miasto cywilizacji owner 1 (miasto startowe AI).

| Tura | Gracz 4242 | AI-1 4242 | Gracz 1337 | AI-1 1337 |
|---|---|---|---|---|
| T1 | 1/6.0/0.00 | 1/6.0/0.00 | 1/6.0/0.00 | 1/6.0/0.00 |
| T4 | 1/2.0/0.38 | 1/2.5/0.64 | 1/2.5/0.58 | 1/2.0/0.49 |
| T7 | 1/2.0/0.76 | 2/2.5/0.45 | 2/2.0/0.17 | 2/2.5/0.01 |
| T10 | 2/1.5/0.20 | 2/2.0/0.53 | 3/1.5/0.12 | 2/2.0/0.96 |
| T13 | 2/1.5/0.74 | 3/2.5/0.85 | 3/1.5/0.78 | 2/2.0/0.90 |
| T16 | 3/1.5/0.22 | 4/2.5/0.48 | 4/1.5/0.29 | 2/2.0/0.22 |
| T19 | 3/1.0/0.39 | 5/2.5/0.31 | 4/1.5/0.76 | 3/2.5/0.71 |
| T22 | 3/1.0/0.57 | 7/2.5/0.04 | 5/1.5/0.21 | 3/2.0/0.39 |
| T25 | 3/1.0/0.74 | 9/3.0/0.96 | 5/1.5/0.65 | 4/2.0/0.15 |
| T28 | 3/1.0/0.92 | 10/1.5/1.44 | 6/1.0/0.09 | 6/2.5/0.37 |

Pula Pracy (`__civTest.state().praca`, gracz, pracaAutoPercent 100): seed 4242 T10 39 → T20 116 → T30 196; seed 1337 T10 72 → T20 191 → T30 354. Pula AI (`aiPracaPoolByOwner`) rośnie i jest wydawana: w T30 np. AI 4 = 35 / 5.5, AI 7 = 29 / 4.3 (seed 4242 / 1337 odpowiednio).

Ulepszenia (heksy z warstwami, cały mapa, T30): seed 4242 — farma 90, tartak 40, kamieniolom 28, warzelnia soli 7, kopalnia miedzi 4, cyny 3, glinianka 2; seed 1337 — tartak 44, farma 40, kamieniolom 21, glinianka 20, miedź 8. **Irygacja: 0 w każdej turze obu seedów** (AI i gracz), także w wariancie z automatem.
Gracz (miasto Rzym): w promieniu 2 heksów NIE MA żadnego ulepszenia w T1, T16 ani T30 (obie próby).

Miasta: gracz 1 miasto przez 30 tur (harness nie zakłada kolejnych); AI 9–12 miast w T30.

Wariant gracz „auto” (seed 4242): identyczne wyniki co wariant domyślny (te same liczby ulepszeń, pula 196 w T30, miasto pop 4). Powód w kodzie (main.ts ~46100, `selectCitiesForAutoImprovement`): automat gracza obejmuje wyłącznie miasta z DZIAŁAJĄCYM administratorem ulepszeń; w harnessie żadnego nie zatrudniono. Dziennik decyzji nie zawiera wpisów `miasto` dla miast gracza.

### Pierwszy odtwarzalny rozjazd
1. Praca → ulepszenia (najwcześniej, odtwarzalny w obu seedach i w wariancie auto): gracz gromadzi Pracę bez wydatku (T10 39 → T30 196 / T30 354), zero ulepszeń w promieniu miasta. AI wydaje swoją pulę i stawia farmy. Przyczyna: brak administratora ulepszeń dla miast gracza (bramka automatu, nie błąd sum).
2. Ulepszenia → żywność → racje: od T10–T19 racja miasta gracza jest obniżana przez grę do 1,0–1,5, podczas gdy AI-1 utrzymuje 2,0–2,5 (w obu seedach). Różnica wynika z limitu bezpieczeństwa żywności, nie z ustawienia.
3. Wzrost: przy racji 1,0–1,5 ułamek wzrostu gracza rośnie wolniej (seed 4242: T13→T25 pop 2→3, ułamek 0,74 nie domyka progu do T25; w T28 0,92). AI-1 w tym czasie rośnie do 9–10 mieszkańców. Rozjazd populacji: T16–T19 (4242: gracz 3, AI 4→5; 1337: gracz 4, AI 2→3 — tu gracz wyprzedza).
Uwaga: w seedzie 1337 gracz jest przed AI do T25 — rozjazd nie jest jednokierunkowy i zależy od seeda; w obu seedach stałą różnicą jest brak ulepszeń i niższa racja gracza.

### Irygacja (pierwsza)
- Właściciel pierwszej irygacji: NIE ZAOBSERWOWANO (0 irygacji w 30 turach, obie strony, oba seedy).
- Badanie „Gospodarka wodna”: NA STARCIE gracza (epoka Brązu) — zbadane w T1 w obu seedach (zestaw 12 technologii startowych). Bramka technologii dla gracza jest więc otwarta od tury 1. Zestawu technologii AI NIE ZMIERZONO (brak zrzutu).
- Koszt irygacji (epoka 2) i moment odblokowania AI: NIE ZMIERZONO.

## TESTY / BRAMKI
- Bramka binarna dispatchu: tabela tura po turze (gracz vs AI) z pierwszym rozjazdem — SPEŁNIONA (sekcja wyżej, dane w `evidence/live-q1/*.trim.json.gz`). Raport z uruchomionym Chromium i JSON — SPEŁNIONY.
- Build: `node ./node_modules/vite/bin/vite.js build --outDir <scratch>/dist --emptyOutDir` (kopia), 13–15 s, bez błędów. `npm ci --ignore-scripts` w worktree bez błędów krytycznych (ostrzeżenia audytu).
- Chromium: 4 przebiegi live — smoke 3 tury (seed 4242), 30 tur seed 4242, 30 tur seed 1337, 30 tur wariant auto seed 4242; wszystkie DONE (`done` w JSON, brak `error`). Po przebiegach procesy /opt/pw-browsers zabite (`pkill -f /opt/pw-browsers/chromium-1243`); 0 pozostałych.
- Błędy strony (`pageerror`): 0 w każdym przebiegu.
- `git diff --check`: wykonać przed commitem (patrz sekcja DEPLOY).

## NIE_ZMIERZONO (jawnie)
- Część Egiptu (symetryczne ustawienia kultury/religii, miasta egipskie vs gracz): NIE ZMIERZONO w tej rundzie. Harness obsługuje wybór cywilizacji (`civId`), lecz nie uruchamiano przebiegu egipskiego.
- Prognoza wzrostu z UI vs rzeczywisty przyrost: NIE ZMIERZONO (nie odczytywano panelu miasta; dane z `computeGrowthPercentV85` nie były wyprowadzane).
- Dokładne saldo Pracy per tura (wpływy, premie, podział, zwroty, utrzymanie): NIE ZMIERZONO — dane to stan puli na początku tury, nie księga przepływów.
- Zestaw technologii AI, koszty i daty odblokowania: NIE ZMIERZONO.
- Miasta-państwa i wzrost wielokrotnego naliczania: NIE ZMIERZONO.
- Odtworzenie pierwotnej sesji właściciela (zapis, wersja, ustawienia): NIE ODTWORZONO — brak zapisu i seeda z pierwotnej rozgrywki; pomiar to nowa sesja seedowa.
- Gracz w harnessie jest bierny poza zakładaniem pierwszego miasta: porównanie gracz–AI nie jest 1:1 (AI zakłada i rozbudowuje wiele miast, gracz 1). Wnioski dotyczą łańcucha przy biernym graczu, nie przewagi wynikającej z dobrej gry.

## BLOKADY
Brak blokad technicznych. Ograniczenia pomiaru: patrz NIE_ZMIERZONO.

## RUNDY
1/5. Werdykt: PASS-WITH-NOTES (pomiar wykonany, rozjazd wskazany, zakres częściowy).

## UWAGI-DLA-ORKIESTRATORA
1. Kandydat decyzji właściciela (nie błąd kodu): automat ulepszeń gracza działa tylko z zatrudnionym administratorem (main.ts ~46100, `selectCitiesForAutoImprovement`). Przy pracaAutoPercent 100 i trybie auto bez administratora pula Pracy gracza rośnie bez wydatku i bez komunikatu (`playerUnspentBudgetWarning` jest liczony tylko, gdy są miasta z automatem). Pytanie ABC do właściciela: czy ma się to pokazywać graczowi (wskaźnik „Budżet niewydany” także bez administratora) — skutek dla gry: gracz widzi pulę, która nie jest wydawana.
2. Do sprawdzenia przez orkiestratora: zestaw technologii startowych epoki Brązu zawiera „Gospodarka wodna” (gracz zbadany w T1). To może tłumaczyć zgłoszenie „irygacja przed odblokowaniem” (bramka odblokowania nie jest źródłem). Decyzja o zawartości startu — pytanie do właściciela, nie inżynierska.
3. Narzędzie: dziennik decyzji automatu zawiera ok. 180 000 wpisów `las` na przebieg (szum wycinki). Dla kolejnych pomiarów filtrować scope `miasto`/`fort`, a pulę pracy liczyć z zrzutu tury.
4. Kandydat kolejnej rundy (Operator, bez zmian gra/src): pomiar wariantu z zatrudnionym administratorem gracza (`administratorsEnabled`, `adminHire` w `__civTest`) i z drugim miastem gracza — aby porównanie było 1:1 z AI. To wymaga dopisania haka do kopii (poza repo).
5. Kandydat: pomiar Egiptu (`civId` egipski, symetryczne kultura/religia) w tej samej tabeli.

## DEPLOY/PUSH
NIE WYKONANO (commit tylko dowodów i harnessu w gałęzi roboczej; bez push na main).

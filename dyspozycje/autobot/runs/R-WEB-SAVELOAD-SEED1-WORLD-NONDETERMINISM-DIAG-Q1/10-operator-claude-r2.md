STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-SAVELOAD-SEED1-WORLD-NONDETERMINISM-DIAG-Q1
GOAL: ustalić źródło różnic świata po założeniu stolicy przy ziarnie 1 (rzymianie, T3, ustawienia maksymalne): czy tylko pierwszy przebieg po zimnym starcie jest inny; zrzut stanu w każdym przebiegu; przegląd źródeł niedeterminizmu.
ZMIANY/COMMIT: brak zmian w gra/src i gra/data (zero zmian gry). Commitowany jest wyłącznie ten raport. Narzędzia pomiarowe są niezacommitowane w worktree: gra/tools/saveload-matrix-q2-runner.cjs (kopia runnera z 4242d50bf, bez zmian) oraz gra/tools/saveload-matrix-q2-rng-diag.cjs (diagnostyka: licznik i miejsce wywołania Math.random, markery przed startem). Baza: dc4149b70 (origin/main). Dane surowe są w /tmp/wf-sq1-* (nie commitowane; usunięte po raporcie, wartości poniżej).
TESTY: bramki tsc/logic/tech-tree/research NIE uruchamiano: zmiana gry = 0 (BLOKADY, pkt 2). Build do /tmp/wf-sq1-dist (vite build, npm ci --ignore-scripts) przeszedł. Pomiary na żywej grze (Chromium /usr/bin/google-chrome, headless, ?civTest=1): 19 przebiegów kontroli rzymianie s1 T3 wysoki, po założeniu stolicy (world0), tabela niżej.

== WYNIKI POMIARU (world0 = po założeniu stolicy, przed turami) ==
Porównanie pól: miasta (id, właściciel, q, r, civTypeId), jednostki (id, właściciel, typ, q, r), skarb, zapas żywności, właściciele. Skarb i zapas żywności wynoszą 0 we wszystkich przebiegach. Różnica dotyczy wyłącznie miast AI (civTypeId i pozycje) i jednostek AI.

Oznaczenie: A = świat jak w pierwszym przebiegu (md5 8ec3b3e6), B = świat rozjechany (md5 b38439db / b384).
| przebieg | proces przeglądarki | wynik | uwagi |
|---|---|---|---|
| cold1 | nowy proces | A | |
| cold2 | nowy proces | A | |
| cold3 | nowy proces | A | |
| warm1 | nowy proces (pierwszy przebieg w procesie) | B | 39 miast i 27 jednostek różni się |
| warm2 | ten sam proces | A | |
| warm3 | ten sam proces | A | |
| warm4 | ten sam proces | A | |
| diag d1, d2 | ten sam proces | A, A | |
| diag d3, d4 | ten sam proces | B, B | |
| diag e1, e4 | ten sam proces | A, A | |
| diag e2, e3 | ten sam proces | B, B | |
| mutant m1, m2 | ten sam proces (kopia z UUID bez Math.random) | A, A | |
| mutant m3, m4 | ten sam proces (kopia z UUID bez Math.random) | B, B | |

Razem 19 przebiegów: A = 12, B = 7. Rozjazd występuje w każdej konfiguracji (także w przebiegach kontrolnych bez pierwszego w procesie).

Przykład rozjazdu (miasto AI city3, właściciel 1, q73 r56): w A civTypeId = babilonia, w B civTypeId = egipt. Miasto city9 (właściciel 7): w A q131, w B q130.

== RNG (Math.random) ==
- Liczba wywołań Math.random do startu nowej gry (markery menu i start) wynosi 27857 w każdym przebiegu. Rozjazd powstaje więc w fazie budowy świata po startNewGame.
- Licznik na world0: A = 572286 wywołań, B = 598394 (różnica 26108 = 4 x 6527). Prawie wszystkie wywołania (572192 / 598300) pochodzą z jednej funkcji: THREE.MathUtils.generateUUID (bundle: function kk, cztery wywołania Math.random na jedno UUID), wywoływanej przy tworzeniu obiektów Object3D. Pozostałe miejsca wywołań mają identyczne liczby w A i B.
- MUTACJA DIAGNOSTYCZNA (eliminacja): w kopii bundla w /tmp generateUUID nie konsumuje Math.random (licznik spada do 94). Rozjazd zostaje (m1, m2 = A; m3, m4 = B). Math.random NIE jest więc przyczyną rozjazdu. Różnica liczby UUID jest objawem: w przebiegach B powstaje o 6527 obiektów więcej przed zakończeniem budowy.

== WERDYKT HIPOTEZ (zadanie z dispatchu) ==
1. Hipoteza „tylko pierwszy przebieg po zimnym starcie” — OBALONA. Trzy przebiegi w nowych procesach dały A (cold1-3). Rozjazd B pojawia się też w przebiegach 2-4 w tym samym procesie (d3, d4, e2, e3, m3, m4), a pierwszy przebieg procesu bywa A (d1, e1, m1, cold1-3). Ciepły/zimny start nie tłumaczy rozjazdu.
2. Math.random jako źródło — OBALONE mutacją (pkt MUTACJA). Dyspozycja opisywała seed 1 nie determinujący świata: wynik jest zmienny przy tym samym seedzie i tym samym stanie RNG na wejściu.
3. Źródło rozjazdu: NIE_ZMIERZONO co do pliku:linii. Najbardziej prawdopodobny mechanizm (HIPOTEZA, nieudowodniona): asynchroniczna budowa sceny z przerwaniami czasowymi (render/scene.ts, yieldy według czasu: linie 1361, 2699, 2852, 2998, stała C3_CHUNK_TIME_BUDGET_MS, której wartości nie sprawdzono) przeplata się z logiką świata, więc kolejność działań zależy od czasu wykonania. To tłumaczy zmienną liczbę obiektów i zmienny świat bez udziału Math.random. Nie wskazano, która logika świata (przydział civTypeId / pozycje AI) zależy od kolejności. Nie sprawdzono też Date.now w generator.ts:869 (używany tylko, gdy seed = 0; tu seed = 1).
4. Skutek dla gracza: TAK, o ile ta sama mechanika działa w prawdziwej grze. Ten sam seed daje różne miasta AI w ok. 37% przebiegów (7 z 19). To nie jest artefakt harnessu (pomiar na zwykłym buildzie, ten sam bundle, bez zmian w grze). Nie potwierdzono jednak, czy gracz dotknięty jest też przy zwykłym uruchomieniu (poza Chromium headless z swiftshader).

== NAPRAWA ==
NIE wykonana: źródło nie jest potwierdzone (kryterium binarne niespełnione), a poprawka wymagałaby wskazania logiki zależnej od kolejności. Zero zmian w gra/src.

== DOKŁADNE KONFIGURACJE (poziom maksymalny) ==
Ustawienia zgodnie z dispatchem: Trudny (poziom gry i barbarzyńcy, kultura gracza i AI, dyplomacja/wojna Trudna), koszt budynków Wysoki, koszt jednostek Wysoki, wzrost ludności Wysoki, rzeki Dużo, 14 typów cywilizacji, jakość mapy i renderu Wysoka. Nie wszystkie wartości ustawień są „maksymalne” w sensie zakresu suwaka: przyjęto je wg listy MAX_PARAMS w runnerze. Nie zmierzono innych poziomów (zgodnie z zasadą testowania).

== UWAGI-DLA-ORKIESTRATORA ==
1. Kandydat do osobnego tematu (BŁĄD GRY, potencjalnie gracza): „ten sam seed, inne miasta AI” w ok. 37% przebiegów. Zakres pierwszej rundy: ustalić, która część logiki świata lub budowy sceny jest zależna od kolejności (zalecane: rejestr zdarzeń budowy: kolejność tworzenia miast AI i przydziału civTypeId z numerami tury/kroku, porównanie A vs B w tym samym procesie). Test: 4 przebiegi A i 4 B z tym samym runnerem (diag), czerwony = różne civTypeId przy tym samym seedzie.
2. Wniosek dla macierzy SAVEMAT Q2 (K1): rozjazd nie zależy od zapisu ani od ciepłego startu; porównania kontroli z zapisem przy seedzie 1 są niewiarygodne bez grupowania po wariancie A/B (już zapisane w evidence r3).
3. Wniosek dla tematu AISAVEDIV (#285): dane K3 (rozjazd AI po wczytaniu, egipt s4242) mogą być tym samym mechanizmem (inny świat), a nie błędem zapisu. Przed naprawą K3 należy sprawdzić, czy mierzony rozjazd zależy od wariantu A/B.
4. Runner w gra/tools/saveload-matrix-q2-rng-diag.cjs jest niezacommitowany (narzędzie diagnostyczne; wymaga osobnej decyzji orkiestratora, czy wchodzi do repo).

BLOKADY: źródło nie potwierdzone (brak pliku:linii, brak dowodu zależności logiki od czasu); zmiana gry nie wykonana; bramki nieuruchomione (zero zmian gry).
NIE_ZMIERZONO: który dokładnie kod przeplata się z budową sceny; wartość C3_CHUNK_TIME_BUDGET_MS; zwykła (nie headless) przeglądarka; stan RNG poza licznikiem Math.random (brak pola w runnerze).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (weryfikacja pomiaru 19 przebiegów i mutacji); orkiestrator decyduje o temacie BŁĄD GRY (kandydat z UWAGI 1) przed jakąkolwiek naprawą.
DEPLOY/PUSH: NIE WYKONANO

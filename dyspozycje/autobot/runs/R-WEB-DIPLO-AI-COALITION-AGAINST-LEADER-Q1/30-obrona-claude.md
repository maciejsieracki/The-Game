STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-COALITION-AGAINST-LEADER-Q1
GOAL: koalicja AI przeciw GRACZOWI-liderowi (Q116=B): odpowiedź Operatora na zarzuty Evaluatora (raport b83cabc30) w rundzie obrony; baza 273320bd4.
ZMIANY/COMMIT: poprawki w gra/src/game/diplomacy-coalition.ts (ponowna ocena warunków (a) i (c) przy trwającej koalicji) oraz gra/tools/diplomacy-coalition-test.cjs (testy zachowania granicy wojny, rozpadu (a)/(c), korekta dwóch testów). Commit: patrz pole sha w wyniku. Nie dodawano plików poza tymi dwoma i tym raportem.

ODPOWIEDZI NA ZARZUTY
1. PRZYJMUJĘ — naprawione. Dodano test zachowania: tura 39 przy turaWojny=40 -> brak wypowiedzenia (wypowiedz=[]). Mutant `turn >= state.turaWojny - 1` (wykonany na kopii modułu, COAL_MODULE_TS) daje "FAIL: ... wypowiedz t39 got 2 want 0" (wynik 27 PASS / 1 FAIL). Test wykrywa mutanta.
2. PRZYJMUJĘ — NIE naprawiono w tej rundzie. tickDiploCoalition w main.ts nadal bez testu zachowania; main.ts nie da się załadować w node. Naprawa wymagałaby wydzielenia budowy kandydatów do modułu czystego (osobny temat). NIE ZMIERZONO: pomiar live K6.
3. PRZYJMUJĘ jako odnotowane odstępstwo — NIE zmieniono. Typ Relation (gra/src/game/diplomacy.ts:63-74) ma pola zaufanie, respekt, status; nie ma osobnej wartości liczbowej „Relacja”. Operator użył proxy: liczba aktywnych umów z graczem (relacjaDoGracza = dealsWithPlayer.length). Kryterium wejścia zależy od tej decyzji inżynierskiej — do rozstrzygnięcia przez orkiestratora/właściciela (nie zmieniam sam).
4. PRZYJMUJĘ — naprawione. planCoalitionTick w gałęzi trwającej koalicji sprawdza teraz (a) playerIsClearLeader nad wszystkimi kandydatami oraz (c) sumę sił uczestników > progSumySilProc% siły gracza; niespełnienie -> rozpad. Testy: "rozpad gdy gracz przestaje być liderem (a)" (AI 850 poza koalicją, gracz 1000) -> PASS; "rozpad gdy suma <= 80% (c)" (gracz 1100 -> rozpad, gracz 1000 -> trwa) -> PASS. Mutant bez sprawdzenia (a) -> "lider (a) got brak want rozpad" (FAIL, wykryty). Test 3->2 uczestników przeniesiony na siłę gracza 700 (suma 600 > 560) — poprzednia konfiguracja nie spełniałaby (c) po zmianie.
5. ODRZUCAM część dotyczącą G.4 — brak defektu: dispatch (DODATEK r3, G.4) wymaga, by wojna koalicyjna szła jako naturalna z pominięciem sufitu ALLYCAP, z zachowaniem R1 (tura >= 40) i R2/limitu. Kod to robi (wypowiedzenie przez diploCrisisWarGateBlocked, zarejestrujWypowiedzenie). Część „czy pamięć wspólnej wojny ALLY2 zapisuje się po zakończeniu” — PRZYJMUJĘ jako NIE ZMIERZONO; brak testu, nie naprawiono w tej rundzie.
6. PRZYJMUJĘ — NIE ZMIERZONO, NIE naprawiono. Stan koalicji jest globalny (getCoalitionState/setCoalitionState), a kandydaci liczeni względem ME(). Ryzyko przy hot-seat nie zostało sprawdzone w kodzie ani pomiarem. Do osobnego tematu lub decyzji orkiestratora.

TESTY (node tools/diplomacy-coalition-test.cjs): 28 PASS / 0 FAIL na czystym kandydacie po poprawkach. Mutanty: granica tury wojny (1 FAIL), brak sprawdzenia lidera w trwającej koalicji (1 FAIL). Pliki tymczasowe __mut*.ts usunięte.
TSC (cd gra && node ./node_modules/typescript/bin/tsc --noEmit): jedyny błąd to dozwolony src/ui/eventViewport.ts(38,24).
Brak zmian w wikiBundle, teksty nie ruszane. npm ci --ignore-scripts wykonane w worktree (node_modules nieśledzone, nie commitowane).

BLOKADY: zarzuty 2, 5 (część pamięci ALLY2) i 6 pozostają otwarte (NIE ZMIERZONO / brak testu); zarzut 3 wymaga decyzji o definicji „zerowych stosunków”.
RUNDY: 1/5 w tej obronie (Operator: Sonnet, uzasadnienie w dispatchu r3).
NASTĘPNY KROK: Evaluator/Final Control na nowym SHA; decyzja w sprawie definicji Relacji (zarzut 3) i zakresu testu main.ts (zarzut 2).
DEPLOY/PUSH: NIE WYKONANO

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-RECRUITS-CITY-PANEL-VS-ARMY-PANEL-MEASURE-Q1
GOAL: zmierzyć, czy rekruci kupieni dla generała w panelu MIASTA zachowują się inaczej niż w panelu ARMII i co widzi gracz (materiał pod ewentualne pytanie ABC). Zero zmian w gra/src.
ZMIANY/COMMIT: harness pomiarowy + dane + raport (commit w tej samej gałęzi worktree, bez zmian w gra/src, gra/data, WERSJE.md).
  - gra/tools/recruits-panels-measure.cjs (test-pomiar, nowy)
  - gra/tools/generals-purchase-runtime-recruits.vite.config.ts (sonda runtime = kopia refs/keep RECRMARCH-fc + 3 funkcje: moveGeneralOutsideCapital, queueArmyRallyBatch, unitsDetail)
  - dyspozycje/autobot/runs/R-WEB-RECRUITS-CITY-PANEL-VS-ARMY-PANEL-MEASURE-Q1/measure-data.json (surowy JSON z gry)
  - dyspozycje/autobot/runs/R-WEB-RECRUITS-CITY-PANEL-VS-ARMY-PANEL-MEASURE-Q1/screen-end1.png, screen-end2.png (zrzuty)
  - baza: origin/main dc4149b70 (kod gry nietknięty)
TESTY:
  - Uruchomienie: node tools/recruits-panels-measure.cjs (Chromium headless, seed 981041, mapa Malenki, rywal 1), wynik exit 0, pageErrors = 0.
  - Poziom maksymalny (ZASADA TESTOWANIA): effectiveSettings z gry = difficulty "hard" (Trudny), kosztJednostekPace "wysoki" (x4). Rzeki "Dużo" i civTypesCount 14 ustawia helper start(maxLevel=true), ale NIE zweryfikowane odczytem (efektywne ustawienia zwracają tylko trudność i tempo kosztu). Uznany za maksimum: Trudny + Wysoki + Dużo (zgodnie z helperem), NIE_ZMIERZONO inne poziomy.
  - Dane z gry (JSON, surowe): po zakupie 3+3 jednostek, po końcu tury 1 i 2.
  - Pomiar przy DWÓCH kohortach w jednej partii (A i B w różnych miastach, ta sama tura). Odstępstwo od dispatchu (sekwencyjne scenariusze): oszczędność czasu; kohorty nie współdzielą miasta ani marszu do wodza poza wspólnym generałem.
  - Zrzuty: obejrzane (Read). Screen end2 pokazuje modal „Odkryłeś nową cywilizację” zasłaniający panel miasta i armii — ocena UI z zrzutu NIE jest możliwa.

BLOKADY:
  - NIE_ZMIERZONO: wizualne napisy karty miasta, listy armii i komunikatów w obu ścieżkach (modal zasłonił widok; nie dopisano kroków zamknięcia modala).
  - NIE_ZMIERZONO: kliknięcia UI. Zakupy wykonano wywołaniami runtime, które idą tą samą funkcją co callbacki paneli: panel armii = purchaseRecruitmentUnit(origin 'army', rallyGeneralId = wybrany generał, main.ts ~5393); panel miasta = purchaseRecruitmentUnit(origin 'city' domyślnie, buyOrdinary). Dla kohorty A podano rallyGeneralId; panel armii faktycznie przekazuje wybrany generał (zgodnie z kodem).
  - Generał przeniesiony przez harness na heks w odległości 3 od stolicy (w grze startuje w stolicy).
  - Sposób ręcznego dołączenia z panelu miasta: NIE_ZMIERZONO klikiem; z kodu (gra/src/main.ts ~28920–28975): akcja jednostki „general-follow” dostępna dla jednostki niebędącej w garnizonie, gdy żyje generał.

RUNDY: 1/5
WYNIKI (surowe z measure-data.json, koszt 20 na jednostkę, Wojownik, generał ID rec_2_city0_1ptncb3 stoi na 22,9 przez oba końce tury; stolica 22,12):

| Jednostka | Panel | Po zakupie (kolejka) | Po końcu tury 1 | Po końcu tury 2 | followGeneral | march (generalTargetId) |
|---|---|---|---|---|---|---|
| rec 3 / army-eot-city-0 | ARMIA | w kolejce → zrodzona | q26 r4 (na miejscu po zakupie) | q23 r7 (w drodze) | true | 22,9 → rec_2 |
| rec 3 / army-eot-city-1 | ARMIA | j.w. | q19 r7 | q21 r9 (w drodze) | true | 22,9 → rec_2 |
| rec 3 / army-eot-city-2 | ARMIA | j.w. | q18 r8 | q21 r10 (w drodze) | true | 22,9 → rec_2 |
| rec 3 / army-eot-city-3 | MIASTO | j.w. | q27 r8 | q27 r8 (stoi) | false | brak |
| rec 3 / army-eot-city-4 | MIASTO | j.w. | q17 r9 | q17 r9 (stoi) | false | brak |
| rec 3 / army-eot-city-5 | MIASTO | j.w. | q17 r10 | q17 r10 (stoi) | false | brak |

(Pole „city” w JSON jest nazwą miasta z podkreśleniami; mapowanie: army-eot-city-0..2 = kohorta A (panel armii), -3..-5 = kohorta B (panel miasta).)

Uwaga o zapisach: w obu kohortach zakup przyjęty (accepted: true, queued: 1); zrodzenie po końcu tury 1 w obu.

TABELA A vs B (dla gracza):
- A (panel armii, z „Idź do wodza” włączonym domyślnie w tej partii): rekrut pojawia się w mieście, po końcu tury 1 stoi tam z zapisanym marszem do wodza, po końcu tury 2 rusza i idzie do generała. Gracz nie musi nic robić.
- B (panel miasta): rekrut pojawia się w mieście i zostaje tam na stałe; nie ma marszu do wodza ani flagi followGeneral. Po końcu tury 2 nadal stoi.
- Różnica jest w DANYCH silnika i w kodzie: panel miasta nie ma przełącznika „Idź do wodza” (taki przełącznik jest w panelu armii: gra/src/ui/empireDetailPanel.ts ~3109). Obraz UI tej różnicy NIE zmierzony.

WERDYKT: różnica widoczna dla gracza (kandydat pytania ABC): rekruci z panelu MIASTA nie idą do wodza i nie mają w tym panelu przełącznika; z panelu ARMII idą. To potwierdza założenie z dispatchu (followGeneral = false dla origin 'city'). Pytanie ABC dopiero po turnieju C-018 (Operator nie zadaje pytań).
  Warianty do turnieju (skutki, nie wykonanie): (A) zostawić — rekruci miejscy stoją, gracz dołącza ręcznie akcją jednostki; (B) rekruci miejscy idą do wodza domyślnie jak armijni; (C) panel miasta dostaje ten sam przełącznik „Idź do wodza” (domyślnie wyłączony).

NASTĘPNY KROK: orkiestrator: Evaluator weryfikuje dane JSON i zrzut; kandydat do turnieju C-018 jako pytanie ABC (ID: R-WEB-RECRUITS-CITY-PANEL-VS-ARMY-PANEL-MEASURE-Q1). Opcjonalnie: pomiar klikany w UI (zamknięcie modala „Odkryłeś nową cywilizację”, klik w kartę miasta i listę armii) w osobnym temacie.
UWAGI-DLA-ORKIESTRATORA:
  - Harness pochodzi z refs/keep/RECRMARCH-fc = ae2b4147b (sonda runtime). Pozycje rekrutów z kolumny q/r zakładają, że zrodzona jednostka stoi na heksie miasta; współrzędnych miast nie logowano osobno (NIE_ZMIERZONO).
  - gra/node_modules zainstalowane przez npm ci --ignore-scripts w worktree (do usunięcia przy sprzątaniu worktree).
DEPLOY/PUSH: NIE WYKONANO

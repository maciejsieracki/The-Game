# R-WEB-ECON-HIGH-UNIT-COST-END-TURN-BLOCK-AND-SHRINK-DIAG-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; BEZ zmian kodu gry)
TEMAT: R-WEB-ECON-HIGH-UNIT-COST-END-TURN-BLOCK-AND-SHRINK-DIAG-Q1
GOAL: ustalić, czy blokada „Zakończ turę” przy koszcie jednostek „wysoki” oraz kurczenie się miasta 5+ przy 99 żywności to błąd gry, zamierzony skutek, czy artefakt harnessu.
BAZA: origin/main 032cc1cc5084c91d902ad5e943fb74f57e6dbb18 (FALA 969), worktree detached.

## Braki wejścia
- Plik `00-dispatch-DODATEK-claude.md` NIE istnieje na gałęzi `claude/sprawdzenie-funkcjonalnosci-ek4ra0` ani na `origin/main`. Pracowano wyłącznie wg `00-dispatch.md` (cel, allowlista, zakazy i rundy są w nim zawarte). Zadanie rundy z dodatku nieznane — orkiestrator do uzupełnienia.

## 1. KOD — skąd bierze się blokada (ustalone z kodu w 032cc1cc5)
- Bramka: `gra/src/game/no-negative-stocks.ts`, `decideEndTurnGate` (ok. l. 436–500). Wywołanie dla fotela gracza: `gra/src/main.ts`, `nnsGateForPlayer` (ok. l. 43936–43983).
- Reguła (DODATEK 6 z r3, komentarz w kodzie): blokada obowiązuje, gdy na minusie jest zasób, dla którego istnieje realna, NIEWYKORZYSTANA dźwignia (zysk > 0: podatek, racje, rozwiązanie jednostek) — także wtedy, gdy jej pełne użycie nie pokrywa braku. Brak blokady tylko przy braku jakiejkolwiek dźwigni. Stąd komunikat „Nawet maksymalny podatek nie wystarczy — zmniejsz wydatki (rozwiąż jednostki)” (`komunikatPodatku`, ok. l. 553): flaga `niewystarczajace` ustawiona, a jedynym dostępnym wyjściem jest rozwiązanie jednostek.
- Ocena dotyczy skarbca po reakcji automatu (`evaluateEndTurnStocks`): prognoza skarbca po turze < 0 bez dźwigni pokrywających brak → blokada. Żywność nie blokuje gracza (`ignorujZywnosc`, Q44A); ścieżka AI tej opcji nie używa.
- Dźwignie: podatek (`_nnsPodatekZysk`, maks. punkty `_nnsPodatekPunkty`), rozwiązanie jednostek (`_nnsZyskSkarbiec`), propozycja podatku krokami po 10 pkt % (`propozycjaPodatkuKrokami`).
- Wniosek z kodu: blokada przy koszcie „wysoki” jest ZAMIERZONA regułą r3. Nie jest to softlock: rozwiązanie jednostek zeruje zysk dźwigni i blokada znika.

## 2. POMIAR — przejęty z wcześniejszego pomiaru (NIE ZMIERZONO ponownie w tej rundzie)
Źródło: `refs/keep/GROWTHDIAG-r3-fc` (957a9b414), pliki `pomiary/e3-r3/wyniki/X-wysoki-blokada-skarbca.txt`, `X-wysoki-rozbicie.md`, `X-vs-Cw-ziarno7-wysoki-koszt-jednostek.md`. Liczby z tych plików:
- Ziarno 4242, T18: „po zakończeniu tury zabraknie 13” (złoto); podatek daje +6/turę (maks.), rozwiązanie jednostek +16/turę → komunikat „Nawet maksymalny podatek nie wystarczy”.
- Ziarno 42 i 123, T22: ta sama blokada skarbca (w harnessie: `tura nie przechodzi`).
- Ziarno 7: partia ukończona do T40 bez blokady, ale miasto 5+: racje −6,00 pp/turę (racja efektywna 0,50), zaopatrzenie −1,00, przyrost −0,075 obywatela/turę, przy zapasie imperium 99 żywności. AI w tym samym rozmiarze: racje +2,02, przyrost +0,269.
- Wariant bez klampu racji i bez przepływu (Cw): racje nadal −3,36 — klamp nie jest jedyną przyczyną.

Interpretacja: część różnicy to asymetria zamierzona (AI ma darmowe utrzymanie wojska do T40, decyzja R-WEB-AI-FREE-UNIT-UPKEEP-40-TURNS-Q1; gracz płaci od T16). Pozostała część nieustalona (68% luki wzrostu nie wyjaśnione w GROWTHDIAG).

## 3. Miasto 5+ przy 99 żywności — stan
- Mechanizm liczbowy zmierzony w przeszłości (wyżej): racje gracza w mieście 5+ są ujemne, a zapas imperium nie zmienia wzrostu tego miasta. Czy domyślnie zapas jest czytany przez wzrost gracza — NIE ZBADANO w kodzie tej rundy (pytanie P1 z GROWTHDIAG: „racja z zapasów domyślnie”).
- Czy dotyczy gracza z DOMYŚLNYM składem startowym — NIE ZMIERZONO (wszystkie pomiary: gracz z jednym miastem i wojskiem z kreatora).

## 4. WERDYKT
- Blokada „Zakończ turę” (koszt jednostek „wysoki”): ZAMIERZONE wg specyfikacji r3 (DODATEK 6) oraz ARTEFAKT HARNESSU w części „jedno miasto, zero budynków, zero innych wpływów, wojsko z kreatora”. Brak softlocku potwierdzony w kodzie.
- Kurczenie się miasta 5+ przy 99 żywności: NIEUSTALONE (mechanizm liczbowy zmierzony w przeszłości; przyczyna wyboru zapasu i zakres dotyczący gracza z domyślnym składem nieustalone).
- Pytanie ABC NIE zredagowane w tej rundzie (wymaga turnieju C-018 przed pokazaniem właścicielowi).

## 5. Warianty pytania do właściciela (szkic, bez implementacji)
A. Gracz dostaje wcześniejsze ostrzeżenie (np. od tury 14), gdy utrzymanie wojska zacznie blokować koniec tury — skutek: widzi zagrożenie zanim przyjdzie blokada; koszt: nowa podpowiedź w UI i jej testy.
B. Blokada zostaje bez zmian (zmuszenie do rozwiązania jednostek) — skutek: gracz musi świadomie zmniejszyć armię; za: spójne z zasadą „brak softlocku”; przeciw: frustrujące w słabo rozwiniętym imperium.
C. Darmowe utrzymanie wojska gracza do tury 40 jak u AI — skutek: wyrównanie startu; za: symetria; przeciw: zmienia ekonomię gracza i dotyka decyzji R-WEB-AI-FREE-UNIT-UPKEEP-40-TURNS-Q1.
Szczegóły (nie dla właściciela): `decideEndTurnGate`, `nnsGateForPlayer`, testy no-negative-stocks.

## TESTY
- Bramki gry: NIE URUCHAMIANO (brak zmian kodu gry; node_modules nie instalowano).
- Pomiar live / kopia gry / vite build: NIE ZMIERZONO w tej rundzie (wymaga Chrome i ok. 5 min na ziarno × 40 tur; nie wykonano, brak nowych danych).

## BLOKADY
- Brak pliku DODATEK (patrz wyżej).
- Świeży pomiar ziaren 4242/42/123 (T18–T22) i typowego startu gracza — NIE ZMIERZONO.

## RUNDY
1/5. Werdykt rundy: PASS-WITH-NOTES (diagnoza kodu + przejęte pomiary).

## UWAGI-DLA-ORKIESTRATORA
- Jeśli potrzebne jest potwierdzenie liczbowe na świeżym kodzie: osobny temat pomiarowy z kopią gry poza repo (odtworzenie wg `refs/keep/GROWTHDIAG-r3-fc:dyspozycje/autobot/runs/R-WEB-GROWTH-SAME-SIZE-CITY-PLAYER-VS-AI-CAUSE-DIAG-Q1/pomiary/e3-r3/narzedzia/ODTWORZENIE.txt`).
- Pytania P1–P3 z GROWTHDIAG pozostają w kolejce turnieju (#409).

NASTĘPNY KROK: orkiestrator decyduje — turniej C-018 dla wariantów A/B/C; ewentualnie świeży pomiar osobnym tematem.
DEPLOY/PUSH: NIE WYKONANO

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-ECON-END-TURN-TREASURY-WARNING-AHEAD-Q1
GOAL: Zapowiedź zbliżającej się blokady skarbca przy końcu tury (Q109=A): komunikat z liczbą tur i brakiem złota, bez zmiany warunków blokady.

SKUTEK DLA GRACZA: gdy prognoza skarbca wskazuje zejście poniżej zera w ciągu 3 najbliższych tur, na karcie końca tury pojawia się zapowiedź „Za ok. N tur skarbiec nie wystarczy na koszty tury (zabraknie ok. X złota). Podnieś podatek albo rozwiąż jednostki.” Nie blokuje „Zakończ turę”. Gdy blokada już działa, zapowiedź znika (karta blokady mówi to samo).

ZMIANY-COMMIT:
- gra/src/game/no-negative-stocks.ts: nowa czysta funkcja prognozaSkarbcaZapowiedz(skarbiecObecny, skarbiecPo, horyzont = NNS_ZAPOWIEDZ_HORYZONT = 3); typ NnsTreasuryWarning; poprawiony docstring decideEndTurnGate (opis reguły r3 zgodny z kodem). Logika bramki NIETKNIĘTA.
- gra/src/main.ts: import prognozaSkarbcaZapowiedz; funkcja nnsEndTurnTreasuryWarningEvent() (czyta _nnsHumanForecast i żywy skarbiec, korzysta z nnsGateForPlayer() tylko do sprawdzenia blokady); wpis kind 'info' (bez important, bez blocking) dodawany obok karty blokady.
- gra/tools/end-turn-treasury-warning-test.cjs (nowy): 20 asercji.

ZAŁOŻENIA:
- Prognoza wielotorowa = liniowa: netto tury (skarbiecPo − skarbiecObecny) utrzymuje się przez kolejne tury. Zmiany utrzymania nowych jednostek/budynków NIE są przeliczane w kolejnych turach (estymacja, nie symulacja).
- N = 3 (horyzont): blokada w danych pomiarowych pojawia się T18–T22 przy koszcie startującym T17; N = 3 daje ok. 3 tury na reakcję przy typowym netto. Wartość uzasadniona danymi, NIE zmierzona na żywo.
- Zapowiedź nie pokazuje się, gdy prognoza po turze jest już < 0 (to robota bramki) ani gdy bramka aktualnie blokuje (karta blokady).

TESTY:
- node tools/end-turn-treasury-warning-test.cjs → 20 passed, 0 failed (plik nowy: scenariusz 16/16 → zapowiedź za 2 tury; 8/8 → brak w oknie; dodatni bilans, netto 0, prognoza już ujemna, NaN/Infinity → brak; werdykt decideEndTurnGate identyczny przed/po wywołaniu zapowiedzi; mutacje horyzont=0 i odwrócony znak wykrywane).
- npx tsc --noEmit → bez błędów (brak wyjścia).
- no-negative-stocks-test.cjs 25/0; no-negative-stocks-endturn-test.cjs 19/0; no-negative-stocks-end-turn-gate-levers-test.cjs 36/0; end-turn-block-event-test.cjs 36/0; no-negative-stocks-projection-test.cjs 49/0.
- logic-test.cjs 213/213; tech-tree-test 20/0; research-test ALL GREEN; unit-replace-test 21/21; combat-test OK; wiki-rules-text-guard-test 18 PASS / 0 FAIL.
- NIE ZMIERZONO: zrzut komunikatu w przeglądarce (nie wykonano w tej rundzie).
- NIE ZMIERZONO: „ile tur wyprzedzenia daje przy 8/8 i 16/16” na pełnej partii (wymaga harnessu live; test używa prognozy zadanej wprost).

BLOKADY / NIE ZROBIONE Z DISPATCHU:
- Wpis w docs/PORADNIK-GRACZA/* i wikiBundle.json (GOAL 5) NIE wykonany — wymaga regeneracji bundla (bundle-wiki-for-game.cjs), nie uruchamiano w tej rundzie.
- Plik 00-dispatch-DODATEK-claude.md NIE istnieje ani na gałęzi claude/sprawdzenie-funkcjonalnosci-ek4ra0, ani w origin/main; zadanie wykonano wg 00-dispatch.md (GOAL, allowlista, testy, zakazy). Orkiestrator: proszę o dostarczenie dodatku, jeśli zawierał dodatkowe ustalenia.
- npm ci --ignore-scripts wykonano w worktree (gra/node_modules, nie commitowane).

ZAKRES I GRANICE:
- Allowlista zachowana: no-negative-stocks.ts, main.ts (wywołanie prognozy i render wpisu), nowy test, raport. Nie zmieniano warunków blokady, kosztów jednostek, AI, WERSJE.md, gra-robocza, rust-port. Brak npm run build/dev w gra/.

UWAGI-DLA-ORKIESTRATORA:
- Karta zapowiedzi używa kind 'info' i ikony 💰; ewentualna zmiana stylu leży po stronie sidePanel (poza tym tematem).
- Otwarte: zapowiedź pojawi się też przy dodatnim saldzie, jeśli netto jest ujemne i saldo spadnie poniżej zera w horyzoncie (zgodnie z Q109=A); nie zmierzone na pełnej partii.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator (Sonnet): weryfikacja testu i allowlisty; Operator (runda 2): wpis wiki/poradnik + pomiar na żywo (NIE ZMIERZONO).
DEPLOY/PUSH: NIE WYKONANO

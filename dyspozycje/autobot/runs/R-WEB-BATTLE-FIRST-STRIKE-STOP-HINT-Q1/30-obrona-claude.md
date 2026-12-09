STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-FIRST-STRIKE-STOP-HINT-Q1
GOAL: zatrzymana przy wrogu jednostka wrecz (zasada pierwszego zblizenia, bez zatrzasku) pokazuje „Cios w następnej turze” (znacznik nad jednostka + wpis w logu) do pierwszego ciosu/zatrzasku. Tylko warstwa wyswietlania.
ZMIANY/COMMIT: kandydat 0484283bc (baza 208e3dc38) + runda obrony r1 (commit podany w polu sha). Pliki: gra/src/battle/battleScene.ts, gra/tools/battle-first-strike-stop-hint-test.cjs (nowy), dyspozycje/autobot/runs/R-WEB-BATTLE-FIRST-STRIKE-STOP-HINT-Q1/30-obrona-claude.md.

ODPOWIEDZI NA ZARZUTY:
Z1 (brak testu i mutacji) -- PRZYJETE, POPRAWIONE. Nowy gra/tools/battle-first-strike-stop-hint-test.cjs (8 asercji strukturalnych: 4 miejsca _strikeOnArrival maja hook przed done(); straz hooka; trwaly znacznik; usuwanie po zatrzasku/smierci; napis i wpis w logu). Mutacja: usuniecie hooka w jednym miejscu -> 7 pass / 1 fail (exit 1). Wynik na czystym kodzie: 8 pass / 0 fail.
Z2 (brak zrzutow PRZED/PO w Chromium) -- PRZYJETE, NIE ZMIERZONO. W tej rundzie nie wykonano zrzutow z przegladarki. Temat wizualny pozostaje NIEZAMKNIETY.
Z3 (brak hooka na sciezce manewru flankowego i dwoch sciezkach konnicy) -- PRZYJETE, POPRAWIONE. Hook dodany przed done() w: _cavalryAction/_cavDirectedManeuver (linie ~6763 i ~6823, replace_all, 2 miejsca) oraz w sciezce manewru (~8707). Lacznie 4 miejsca, wszystkie z hookiem (asercja H1b).
Z4 (etykieta plywajaca 2200 ms, nie znika po zatrzasku) -- PRZYJETE, POPRAWIONE. Znacznik ma duration: Infinity, riseRate: 0, stopHint: true (pole opcjonalne w FloatLabel). _tickFloatLabels usuwa go, gdy _meleeLatched == true albo owner.dead/removed/fadingOut. Zmiana tylko w warstwie wyswietlania.
Z5 (tabela IDENTYCZNE niepelna) -- PRZYJETE, NIE ZMIERZONO. Nie rozszerzono sondy battle-scene-probe (PATHS=instant/manual, HITS=losowe, N>=20) ani nie przeprowadzono 12 testow battle-*. Wykonano: battle-skip-equals-auto-resolve-test -> 42 ok, 0 fail (seed 7: auto 90992 ms / skip 90960 ms, tura 31, wynik logu 189/269 identyczny). Tabela z poprzedniej rundy (N=6, PAR=3, PATHS=pomin, HITS=pewne, FORTS=0,1, UNIT=Wojownik) nie byla powtarzana po poprawkach r1; poprawki r1 zmieniaja tylko etykiete (nie logike), ale to NIE ZMIERZONO.
Z6 (brak symetrii gracz/AI i trybu recznego) -- PRZYJETE, NIE ZMIERZONO. Brak pomiaru. Kod hooka jest symetryczny (brak warunku na strone); tryb reczny nieprzebadany.
Z7 (STATUS: BLOCK kandydata) -- PRZYJETE. Status pozostaje BLOCK: punkty Z2, Z5, Z6 nie sa zamkniete w tej rundzie.

ZMIANY SZCZEGOLOWE (battleScene.ts):
- _noteStrikeNextTurn: bez zmiany straży (_autoBatchPlanning, _meleeLatched, canShoot); znacznik trwaly (duration Infinity, riseRate 0, stopHint true) zamiast 2200 ms.
- FloatLabel: dodane pole opcjonalne stopHint?: boolean.
- _tickFloatLabels: warunek hintGone (stopHint && (_meleeLatched || owner.dead || owner.removed || owner.fadingOut)) usuwa etykiete.
- 3 dodatkowe wywolania hooka (cavalry x2, manewr) + istniejace w _advanceStep.

TESTY:
- tsc --noEmit: tylko znany blad src/ui/eventViewport.ts(38,24) TS2488 (przedistniejacy), bez nowych.
- logic-test: LOGIC OK (213/213)
- tech-tree-test: 20 pass, 0 fail
- research-test: PASSED 33 / FAILED 0
- unit-replace-test: 21/21
- combat-test: 6/6
- battle-skip-equals-auto-resolve-test: 42 ok, 0 fail
- battle-first-strike-stop-hint-test (nowy): 8 pass / 0 fail; mutacja 7 pass / 1 fail
- NIE ZMIERZONO: zrzuty PRZED/PO w Chromium 1920x1080 dpr 2; tabela IDENTYCZNE rozszerzona; testy battle-* (12 plikow); symetria; tryb reczny.

BLOKADY:
(1) brak zrzutow z zywej przegladarki (kryterium wizualne) -- NIE ZAMKNIETE;
(2) tabela IDENTYCZNE nie odswiezona i niepelna (instant, manual, losowe, N>=20) -- NIE ZMIERZONO;
(3) brak pomiaru symetrii gracz/AI i trybu recznego -- NIE ZMIERZONO.
Decyzja do rozstrzygniecia przez orkiestratora: czy znacznik w trybie recznym gracza ma sie pokazywac (obecny kod: tak, jesli zatrzask nieustawiony).

RUNDY: 2/5 (runda obrony 1; ostatni werdykt FC/Evaluator r1: FAIL, zarzuty 1-7 wyzej). DECYZJA WYMAGANA: brak.
NASTEPNY KROK: runda 2 Operatora -- (a) zrzut PRZED/PO (Chromium 1920x1080 dpr 2) scena 1 na 1; (b) rozszerzona tabela sondy (instant, manual, losowe, N>=20) i 12 testow battle-* baza vs kandydat; (c) pomiar symetrii AI i trybu recznego.
UWAGI-DLA-ORKIESTRATORA: npm ci --ignore-scripts wykonane w worktree (node_modules nieśledzone). Zadne testy na main; nie integrowano.
DEPLOY/PUSH: NIE WYKONANO

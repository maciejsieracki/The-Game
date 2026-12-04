# R-WEB-ENDTURN-EXEC-TEST-PREEXISTING-FAILS-DIAG-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS (diagnoza testu; zero zmian w gra/src, gra/data, istniejących testach i progach)
TEMAT: R-WEB-ENDTURN-EXEC-TEST-PREEXISTING-FAILS-DIAG-Q1
GOAL: rozstrzygnąć, czy 7 przedistniejących czerwonych asercji gra/tools/endturn-battle-deadlock-exec-test.cjs to błąd gry (A), artefakt testu (B) czy nierozstrzygalne (C); bisect graniczny; tabela 7/7.
BAZA/KANDYDAT: 62455802a359f05d4e670ad080eb36ffb5764942 (origin/main, odtworzono: 47 pass / 7 fail)

## WERDYKT (krótko)

Wszystkie 7 asercji: **B — artefakt testu (fixture sandboxu)**. Kod gry dla tych scenariuszy działa zgodnie z zamierzeniem (komentarze w main.ts opisują te same reguły, które test sprawdza). Przyczyna: od commita **9eaf5e958** (R-WEB-STARVATION-IMPL-Q44A) funkcja `advanceSeat()` czyta w bloku ostrzeżenia o głodzie dwa identyfikatory modułowe, których fixture nie deklaruje: `empireFoodStates` (main.ts:5990) i `_nnsHumanForecast` (main.ts:23850). W sandboxie rzuca to `ReferenceError` ZANIM dojdzie do `endActiveHumanTurn()`. Test widzi więc wyjątek z kliknięcia (`threw`) i brak końca tury, a nie zachowanie gry. W prawdziwej grze oba identyfikatory istnieją w tym samym zakresie, więc nie ma tam wyjątku.

Dowód przyczyny:
- Na kandydacie: wynik klików B2 = `{"ended":0,"threw":"empireFoodStates is not defined"}` (po dodaniu `_nnsHumanForecast` pojawia się kolejny brakujący identyfikator, `empireFoodStates`, a w G5 wcześniej `_nnsHumanForecast is not defined`).
- Po uzupełnieniu tylko trzech deklaracji w prelude fabryki (`let _nnsHumanForecast: any = null;`, `let empireFoodStates: any = new Map();`, `function ME(): number { return 0; }`) wynik to **54 pass / 0 fail**. Wszystkie mutacje F-M1…F-M8 nadal są wykrywane (ich asercje są zielone), w tym F-M4.
- Zmodyfikowana kopia testu: `gra/tools/endturn-exec-diag-fixture-patched.cjs` (oryginał nietknięty). Ta kopia to propozycja poprawki (B), NIE wdrożona w istniejącym teście.

## TABELA 7/7

| # | Asercja | Werdykt | Dowód | Commit graniczny (bisect) | Propozycja |
|---|---|---|---|---|---|
| 1 | [B2] po rozstrzygnięciu bitwy klik 2 KOŃCZY turę (endTurn=1) | B | klik 2: `threw: "empireFoodStates is not defined"` (ReferenceError w bloku żywności advanceSeat, przed endActiveHumanTurn); po stubie: `ended=1` | 9eaf5e958 (22b62f79a: 49/0; 9eaf5e958: 42/7) | Poprawka testu: 3 deklaracje w prelude fabryki (patrz wyżej) |
| 2 | [D2 advanceSeat] wyjątek z showPreBattle NIE wychodzi z kliknięcia | B | Wyjątek z kliknięcia to ReferenceError z fixtury, a nie z showPreBattle (wyjątek flusha jest łapany i logowany: „flush rzucił wyjątek”, asercje D4/D5 zielone). Po pustym klikaniu kolejki błąd wraca w każdym kliku (`THREW` ×6) | 9eaf5e958 (jak wyżej) | Poprawka testu: j.w. |
| 3 | [D3 advanceSeat] koniec tury po 10 kliknięciach (≤ N+1=5) | B | endTurn=0 bo klik nigdy nie dociera do endActiveHumanTurn (ta sama ReferenceError) | 9eaf5e958 | Poprawka testu: j.w. |
| 4 | [D2 triggerPlayerEndTurn] wyjątek nie wychodzi z kliknięcia | B | Ten sam mechanizm (triggerPlayerEndTurn deleguje do advanceSeat) | 9eaf5e958 | Poprawka testu: j.w. |
| 5 | [D3 triggerPlayerEndTurn] koniec tury po ≤5 kliknięciach | B | Ten sam mechanizm | 9eaf5e958 | Poprawka testu: j.w. |
| 6 | [G5] po rozstrzygnięciu bitwy koniec tury (endTurn=1) | B | c4: `threw: "_nnsHumanForecast is not defined"`, endAfterClose=0; po stubie G5 = ok | 9eaf5e958 | Poprawka testu: j.w. |
| 7 | [F-M4] osłabiona bramka (tylko isPreBattleOpen) CZERWIENI scenariusz C2 | B | Mutant M4 też dociera do tego samego ReferenceError, więc endTurn=0 i mutacja „nie jest wykryta”. Po stubie mutant daje endTurn=1, czyli jest wykryty | 9eaf5e958 | Poprawka testu: j.w. (sama asercja mutacji jest poprawna) |

Scenariusz gracza dla A: nie dotyczy (brak werdyktu A). Zachowanie gry zgodne z zamierzeniem: klik 1 otwiera odłożoną bitwę (flush-first), klik przy otwartym ekranie zostaje zablokowany z podpowiedzią, po rozstrzygnięciu klik kończy turę (ścieżka B2/G5 w wersji ze stubem).

## BISECT (granica zieleń → czerwień)

- Commit 9eaf5e958 (R-WEB-STARVATION-IMPL-Q44A) wprowadza w advanceSeat odczyt `empireFoodStates` i `_nnsHumanForecast` (`git log -S` wskazuje ten commit dla obu identyfikatorów).
- Test uruchomiony na drzewach commitów (`git archive`, node_modules zlinkowane):
  - 22b62f79a (rodzic): `49 pass, 0 fail` (zielony)
  - 9eaf5e958: `42 pass, 7 fail` — te same 7 asercji co na kandydacie (B2, D2×2, D3×2, G5, F-M4)
- Granica dla wszystkich 7 asercji: **9eaf5e958**. Nie wykonano pełnego bisectu między commitami (granica już jest jednoznaczna: rodzic zielony, commit czerwony, a kandydat czerwony z tą samą listą).

## KOD GRY (kod-po-kodzie, main.ts)

- `healStuckDeferredPreBattleQueueOnEndTurnAttempt` (ok. 44125): kolejność flush → sprawdzenie ekranu → bramka tech-notice → wiek 8 s. Zgodna z komentarzami i z asercjami B1, C1, C2, G1–G4 (wszystkie zielone).
- `flushDeferredPreBattleSafely` (43672): try/catch + hidePreBattle, zgodne z K/D5 (zielone).
- `scheduleDeferredPreBattleQueueWatchdog` (43688): warunki zgodne z E1–E5 (zielone).
- `canPlayerInitiateEndTurn` (43962): blokady zgodne z zamierzeniem (preBattle/kolejka, gameOver, NNS, pokój wymuszony). Test C1/C2/H1/J zielone.
- `advanceSeat` (50299): bramka kończy klik przed `endActiveHumanTurn`. Błąd w tym miejscu (blok żywności) to jedyna przyczyna czerwieni, i działa tylko w sandboxie.

## TESTY I WERYFIKACJA

- Odtworzenie na kandydacie 62455802a: `node tools/endturn-battle-deadlock-exec-test.cjs` → `endturn-battle-deadlock-exec-test: 47 pass, 7 fail` (zgodne z dispatchem).
- Kopia z poprawką fixtury (`gra/tools/endturn-exec-diag-fixture-patched.cjs`) → `54 pass, 0 fail`.
- Bisect (drzewa archiwalne): 22b62f79a → `49 pass, 0 fail`; 9eaf5e958 → `42 pass, 7 fail`.
- Live (punkt 3): build Vite poza repo (`node ./node_modules/vite/bin/vite.js build --outDir <worktree>/.bisect/live-dist --emptyOutDir`, OK 31 s), Chromium (google-chrome), skrypt `gra/tools/endturn-exec-diag-live.cjs` na `?playtest=mapa&civTest=1&civSeed=4242`:
  - klik 1 (prawdziwy `.civ-bottom-bar .end-turn`): tura 1 → 2, log `[EndTurn] triggerPlayerEndTurn: DONE tura 2`, 0 pageerror, 0 console.error;
  - kliki 2–4: tura bez zmian. Przyczyna: w trakcie widoczny jest `div.vsc-overlay.win` (ekran końca gry z src/ui/victoryScreen.ts) przykrywający przycisk (`elementFromPoint` = overlay). Dlaczego ekran pojawił się po turze 2 w tym scenariuszu: NIE ZBADANO.
  - Wniosek live: potwierdza, że prawdziwy klik kończy turę bez ReferenceError (ścieżka B2 w świecie gry). NIE ZMIERZONO: odtworzenie kolejki bitew (preBattle odłożony) na żywo. Brak publicznego haka w bieżącym drzewie; `gra/tools/live-harness-endturn.cjs` nie istnieje w kandydacie (sprawdzone).

## PLIKI W COMMICIE

- `dyspozycje/autobot/runs/R-WEB-ENDTURN-EXEC-TEST-PREEXISTING-FAILS-DIAG-Q1/10-operator-claude.md` (ten raport)
- `gra/tools/endturn-exec-diag-fixture-patched.cjs` (kopia testu z 3 deklaracjami; propozycja poprawki B, do decyzji)
- `gra/tools/endturn-exec-diag-live.cjs` (skrypt live, punkt 3)

Zero zmian w gra/src, gra/data, istniejących `*-test.cjs`, progach, WERSJE.md, gra-robocza/, rust-port/.

## BLOKADY

Brak blokad procesowych. Ograniczenie: punkt (3) wykonany tylko częściowo (patrz wyżej).

## RUNDY

1/5 (werdykt PASS-WITH-NOTES, bez pytania do właściciela: decyzja inżynierska o poprawce testu jest po stronie orkiestratora/Operatora SAM).

## UWAGI-DLA-ORKIESTRATORA

- Poprawka testu (propozycja B): dodać w prelude `__factory` trzy linie (`let _nnsHumanForecast: any = null;`, `let empireFoodStates: any = new Map();`, `function ME(): number { return 0; }`) — dokładnie to, co jest w `gra/tools/endturn-exec-diag-fixture-patched.cjs`. Zmiana dotyczy tylko testu; wpływ na grę: zero.
- Ogólny wzorzec: fixture z maską zbudowaną ręcznie gubi każdy nowy identyfikator dodany do advanceSeat. Warto rozważyć asercję kontrolną („wszystkie identyfikatory czytane przez wyciągnięte funkcje są zadeklarowane w fixturze”), żeby kolejna zmiana nie dawała tej samej fałszywej czerwieni.
- Brak wdrożenia: nie zmieniono istniejącego testu; kopia nazywa się `endturn-exec-diag-*` zgodnie z allowlistą.
- Ścieżka `.bisect/` została usunięta; /tmp tematu posprzątany.

NASTĘPNY KROK: decyzja orkiestratora, czy wdrożyć poprawkę fixtury (B) do `gra/tools/endturn-battle-deadlock-exec-test.cjs` w osobnym temacie testowym (Evaluator/FC).
DEPLOY/PUSH: NIE WYKONANO

# Raport Obrony, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KLAWISZE-SKOKU-OKNO-3D-20261223 (D2-28)
GOAL: spacja, Esc i N naciśnięte w oknie mapy 3D dają ten sam skutek co w web i co ten sam klawisz w oknie main; zmiana miasta strzałkami działa albo ma wskazany brak źródła.

Wszystkie trzy zarzuty przyjęte i naprawione. N nie kończy już tury w grze innej niż pokazana.

## ZMIANY/COMMIT

Commit poprawek: `5a394d268c` (baza rundy `6126b01df2`). Raport jest w osobnym commicie nad nim.

- `src-tauri/frontend-v2/src/controller/mapWindowKeys.ts`: warunek sesji przed `advance_turn`.
- `src-tauri/frontend-v2/src/main.ts:280`: podpięcie `isLoading: () => saveLoad.busy`.
- `src-tauri/frontend-v2/src/controller/mapWindowKeys.test.mjs`: 10 nowych testów (5 przypadków, każdy w obu oknach), atrapa Rust z listą listenerów, zapisem i wczytaniem.
- `tabela-klawisze-skoku.md`: nowy wiersz o wczytywaniu i poprawione numery linii.

Kod Rust i `public/map3d/input.js` bez zmian względem `6126b01df2`.

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ. `mapWindowKeys.ts:88-94`: po odpowiedzi na `get_state`, tuż przed `advance_turn`, N jest odrzucane, gdy trwa wczytywanie (`deps.isLoading()`), gdy odpowiedź ma inną `sessionGeneration` albo gdy main pokazuje już inną sesję. Warunek stoi w jednym miejscu, po odpowiedzi, a nie na wejściu do `run()`: obejmuje wczytanie zaczęte przed N oraz to, które weszło w trakcie `get_state`. Testy z prawdziwym `main.ts`, każdy dla obu okien:
   - „Wczytaj”, od razu N: silnik i widok zostają na turze 1, a następne N kończy turę 1 → 2 we wczytanej grze;
   - wczytanie zaczyna się w trakcie `get_state`;
   - wczytanie zaczyna się i kończy w trakcie `get_state`;
   - silnik wczytał grę, ale main nie zdołał jej pokazać.

   Usunięcie każdej z trzech części warunku osobno czerwieni po 2 testy, usunięcie całości 8.
2. PRZYJMUJĘ. Atrapa trzyma listę `rust.onKey` i woła wszystkie listenery. Podwojone `listenMapKeys(...)` w `main.ts` daje teraz 7 czerwonych testów (przedtem 0).
3. PRZYJMUJĘ. Nowy test „Escape already handled by another listener keeps the selection” w obu oknach. Usunięcie warunku `defaultPrevented` (`mapWindowKeys.ts:42`) daje 5 czerwonych testów, w tym oba nowe.

## TESTY

| Bramka | Przed (`6126b01df2`) | Po |
|---|---|---|
| `mapWindowKeys.test.mjs` | 16/16 | 26/26 |
| `node --test` (wszystkie `*.test.mjs`) | 258/258 (z raportu Evaluatora) | 268/268 |
| `npx tsc --noEmit` | czysto | czysto |
| `cargo fmt --check`, `git diff --check` | czysto | czysto |
| `cargo test --features gpu3d --lib`, clippy | 127 zaliczonych, clippy tylko znane `incompatible_msrv` (z raportu Evaluatora) | NIE POWTARZANO: `git diff 6126b01df2 HEAD` dla `src-tauri/src`, `Cargo.toml`, `Cargo.lock` jest pusty |

Mutacje tej rundy: 7, wszystkie czerwone (trzy części warunku sesji osobno, cały warunek, podwójny nasłuch, `defaultPrevented`, blokada równoległego końca tury). Każda cofnięta przez kopię pliku.

## BLOKADY

Brak. Uwagi:

1. `saveLoad.busy` obejmuje też zapis gry, więc N naciśnięte w trakcie `save_game` jest odrzucane i trzeba je powtórzyć.
2. „Wczytaj” kliknięte już po wysłaniu `advance_turn` nie jest blokowane: tura kończy się wtedy w starej, pokazanej grze, którą wczytanie i tak zastępuje. Ta kolejność nie ma osobnego testu.
3. Odrzucone N daje tylko `console.warn`, jak pozostałe blokady (main nie ma `showHintMessage`).
4. NIE_ZMIERZONO: natywne okno Tauri. Pozostałe uwagi z `10-operator-r1.md` bez zmian.
5. `11-evaluator-r1.md` leży w worktree poza commitem; nie dodawałem cudzego raportu.

RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO

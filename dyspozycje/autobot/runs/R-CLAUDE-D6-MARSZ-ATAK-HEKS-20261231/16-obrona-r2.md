STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-MARSZ-ATAK-HEKS-20261231 (D6-112)
GOAL: Marsz z rozkazem ataku na wroga w zasięgu ma zostawiać atakującego (i stos) na tym samym heksie co web (pin 07d2fbd72). Obrona rundy 2: odpowiedź na zarzuty Evaluatora R2 (15-evaluator-r2.md) i ich naprawa; K3 zmierzone w tej rundzie.
ZMIANY/COMMIT: allowlista tematu i katalog runu. Zmienione w tej obronie:
- `dyspozycje/autobot/runs/R-CLAUDE-D6-MARSZ-ATAK-HEKS-20261231/k1-measure-web-07d2fbd72.cjs` (zarzut 4: pliki robocze w katalogu tymczasowym `os.tmpdir()` lub `K1_TMP`, usuwane po pomiarze; katalog runu nie dostaje plików roboczych).
- `dyspozycje/autobot/runs/R-CLAUDE-D6-MARSZ-ATAK-HEKS-20261231/k3-measure-web-07d2fbd72.cjs` (nowy: pomiar web applyPostBattleMap, trzy gałęzie).
- `dyspozycje/autobot/runs/R-CLAUDE-D6-MARSZ-ATAK-HEKS-20261231/k3-measure-web-07d2fbd72.txt` (nowy: wynik pomiaru K3).
- `dyspozycje/autobot/runs/R-CLAUDE-D6-MARSZ-ATAK-HEKS-20261231/16-obrona-r2.md` (nowy: ten raport).
Bez zmian w `gra/`, `rust-port/engine/src/`, `rust-port/engine/tests/`, `src-tauri/`. Pliki `11-evaluator-r1.md`, `13-final-control-r1.md`, `15-evaluator-r2.md` pozostają nieśledzone i NIE są dodawane do commita. Commit: gałąź `claude-wip/d6-marsz-heks`, pełny SHA w polu `commit` odpowiedzi strukturalnej.

ODPOWIEDZI NA ZARZUTY EVALUATORA R2:
1. PRZYJMUJĘ — K3 zmierzone w tej rundzie. Pomiar: `k3-measure-web-07d2fbd72.cjs` uruchomiony na `git archive 07d2fbd72 gra` (esbuild 0.24.0), wywołuje `applyPostBattleMap` (`gra/src/game/post-battle-map.ts:431-467`) na korytarzu r=0, kotwica ATK na (1,0), obrona na (2,0), straty 0. Wynik (`k3-measure-web-07d2fbd72.txt`):
   - W1 atakujący wygrywa: A=(2,0), D=(3,0). Cytaty pinu: `moveAtkRosterOntoBattleHex` (`:357-379`) wchodzi na heks bitwy; `retreatDefendersAfterAtkWin` (`:331-340`) cofa obrońcę o 1 heks.
   - W2 obrońca wygrywa: A=(1,0), D=(2,0). Cytat pinu: `retreatAtkRosterToStart` (`:380-390`).
   - W3 remis: A=(0,0), D=(3,0). Cytaty pinu: `pickRetreatTargetTowardAttackerSide` (`:228-240`), `placeFanOutGroup` (`:281-320`), `retreatDefendersOnTie` (`:342-356`).
   Porównanie z port: wektory `rust-port/engine/tests/p6_marsz_bitwa_vectors/k3.json` (sekcja `geometry`, generowana z pinu przez `p6_marsz_bitwa_gen.mjs`) mają dla trzech gałęzi takie same pozycje jak pomiar (attacker_wins: 900,901 na (2,0), 950 na (3,0); defender_wins: 900 na (1,0), 950,951 na (2,0); tie: 900 na (0,0), 950 na (3,0)). Testy `k3_geometry_attacker_win_matches_pinned_vector`, `k3_geometry_defender_win_matches_pinned_vector`, `k3_geometry_tie_matches_pinned_vector` (`tests/p6_marsz_bitwa.rs:861`, `:880`, `:893`) przeszły w pełnym `cargo test --no-fail-fast` na a2483b398c (patrz pkt 3). Cofnięcie (cancel_field_battle): web `onCancel: () => { hidePreBattle(); }` (`gra/src/main.ts:33629-33631`, okno przed bitwą); `hidePreBattle` (`gra/src/ui/preBattle.ts:277-290`) zdejmuje tylko overlay, klawiaturę, muzykę i scrim, bez zmiany `units` (brak `.q`, `.r`, `ruchLeft` w pliku). Port: `cancel_field_battle` (`rust-port/engine/src/domain/field_battle.rs:401-408`) zdejmuje sesję i ustawia status; test `k4_cancel_closes_window_without_state_change` (`tests/p6_marsz_bitwa.rs:278`) sprawdza, że pozycje po anulowaniu są takie jak przed nim. Zgodne.
   ZASTRZEŻENIE (zakres): pozycje jednostek w trójwymiarowym oknie bitwy (renderer, `src-tauri/src/gpu3d/`) nie są tu mierzone. Renderer jest poza allowlistą tematu (dispatch: "Zakaz: DTO/render"). Po stronie silnika okno nie przesuwa jednostek (test `k4_cancel_*` i stan `field_battle` w `p6_marsz_bitwa.rs`). Ta część K3 wymaga decyzji FC, czy wchodzi w zakres tego tematu.
2. DO DECYZJI CZŁOWIEKA — K2 "każdy nowy test czerwienieje przed poprawką" nie da się spełnić literalnie, bo ścieżka K4 nie ma poprawki kodu (dispatch wymaga jednocześnie K4: "brak zmiany kodu"). Fakty: trzy testy `cel_wroga_*` w `rust-port/engine/tests/p4_1h_move_q6.rs` są charakteryzacyjne i przechodzą od startu (`cargo test --test suite_g10 cel_wroga`: 3 passed na poprzednich rundach; w pełnym przebiegu tej obrony: `p4_1h_move_q6::cel_wroga_*` ok). Pytanie do FC lub właściciela: czy testy charakteryzacyjne, zielone od startu, uznajemy za spełnienie K2 przy ścieżce K4 (A), czy wymagane jest wprowadzenie czerwonego testu przez celową regresję (B). Obrona nie rozstrzyga tego samodzielnie; nie zmieniam kryterium dispatchu.
3. PRZYJMUJĘ — bramki K5 uruchomione ponownie na commicie `a2483b398c3973599df47be41419d481cc9bab72` (HEAD worktree potwierdzony w `k5/head.txt`). Wyniki w TESTY. Zakres: `git diff --name-only b6d5f49ce2 a2483b398c` = 7 plików, wszystkie w allowliście lub w katalogu runu (`00-dispatch.md`, `10-operator-r1.md`, `12-obrona-r1.md`, `14-operator-r2.md`, `k1-measure-web-07d2fbd72.cjs/.txt`, `rust-port/engine/tests/p4_1h_move_q6.rs`). Baza merge: `git diff --name-only 52bbb3d945 b6d5f49ce2` = 87 plików, z tego 77 poza allowlistą (potwierdzone liczbą z Evaluatora). Ten zakres wnosi merge, nie runda; integracja musi go przyjąć świadomie albo liczyć zakres względem `b6d5f49ce2`.
4. PRZYJMUJĘ — skrypt K1 zapisywał `.k1-entry.ts` i `.k1-bundle.cjs` w katalogu skryptu. Poprawka: `k1-measure-web-07d2fbd72.cjs`, linia 18: `WORK = fs.mkdtempSync(path.join(process.env.K1_TMP || os.tmpdir(), 'k1-measure-'))`, `ENTRY`/`BUNDLE` w `WORK`, linia 79: `fs.rmSync(WORK, { recursive: true, force: true })`. Dowód: uruchomienie z `/tmp/claude-0/s/681008379446/scratchpad/k1chk` (kopia skryptu poza repo) dało wyniki A, A2, A3, B, B2, C, D zgodne z `k1-measure-web-07d2fbd72.txt` (różni się tylko linia nagłówka komentarza), a po uruchomieniu w katalogu tymczasowym nie zostały żadne pliki `k1-*` ani `.k1-*`. Katalog runu po pomiarze: `git status --short` pokazuje tylko pliki tematu.

BLOKADY:
- K2: decyzja człowieka (pkt 2). Bez niej temat nie spełnia kryterium K2 literalnie.
- K3 okno 3D: zakres renderera poza allowlistą (pkt 1, zastrzeżenie). Do rozstrzygnięcia przez FC.
- Integracja: 77 plików z merge `b6d5f49ce2` poza allowlistą (pkt 3).
- Brak blokad technicznych.

TESTY:
- Pomiar K3 (pkt 1): `k3-measure-web-07d2fbd72.txt`: W1 A=(2,0) D=(3,0); W2 A=(1,0) D=(2,0); W3 A=(0,0) D=(3,0). Zgodne z `k3.json` sekcja `geometry`.
- Pomiar K1 po poprawce skryptu (pkt 4): A=(1,0)/movePath [1,0] arrived=true cost 1 (sąsiad, zapas 1 i 2); A3 no_movement (zapas 0); B/B2 movePath [1,0],[2,0] arrived=true cost 2; C no_movement; D movePath [1,0] arrived=false cost 1. Identyczne z poprzednią rundą.
- `cargo clippy --all-targets -- -D warnings` (rust-port/engine, a2483b398c): rc=0 (`Finished dev profile`).
- `cargo test --test bridge_contract`: rc=0, `test result: ok. 70 passed; 0 failed`.
- `cargo test --no-fail-fast` (rust-port/engine, a2483b398c): rc=0, sumarycznie 5986 passed, 0 failed, 10 ignored (52 zestawy); w tym `p6_marsz_bitwa::k3_geometry_*` (3 ok), `p6_marsz_bitwa::k4_cancel_closes_window_without_state_change` (ok), `p4_1h_move_q6::cel_wroga_*` (3 ok). Liczba zgodna z pomiarem rundy 1 (5986).
- `git diff --check` przed commitem: patrz wynik w kroku commitu (nie zmieniano plików Rust, więc rustfmt nie dotyczy).
- Prywatny `CARGO_TARGET_DIR` (`d6-heks/.target`) usunięty po bramkach.

RUNDY: 2/10 (obrona rundy 2). Werdykt Evaluatora R2 nadal aktualny: PASS-WITH-NOTES, zarzuty 1-4 obsłużone wyżej.
NASTĘPNY KROK: Final Control R2 decyduje o K2 (pkt 2) i zakresie okna 3D (pkt 1, zastrzeżenie). Po tym Evaluator R3 weryfikuje pomiar K3 i wyniki bramek na nowym commicie. Dopiero wtedy integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

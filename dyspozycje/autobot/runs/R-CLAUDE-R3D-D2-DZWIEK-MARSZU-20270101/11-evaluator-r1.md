STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-DZWIEK-MARSZU-20270101
GOAL: Marsz w oknie 3D brzmi i zachowuje się jak w web (pin 07d2fbd72).

## ZMIANY/COMMIT

Oceniony `150daf8b4f15068a8eb57173fc47da1de9775aaf` (kod w `bc46d6293c`, baza `88f2424bc3`). Kodu nie zmieniałem
i nie commitowałem. Pomiary we własnym świeżym worktree, po pomiarach usunięty. `.target` usunięty.

Diff względem bazy: 17 plików, przeczytany kod i testy. Mieści się w allowliście (`src-tauri/src/gpu3d/**`,
`frontend-v2/src/**`, katalog runu). Bez `siege_tests.rs`, `lib.rs`, `Cargo.toml`, `gra/`, `rust-port/engine`.
W `scene.rs` tylko nowa metoda `units_seen`; `object_batches_with_units` bez zmian. W istniejących testach
(`test_to_main`, domknięcie w `map_click.rs`) dodano tylko pominięcie nowego rodzaju zdarzenia; żadna asercja
nie została usunięta ani osłabiona.

## KRYTERIA KOŃCA

1. Tabela: PRAWDA. Wywołania z `git grep` na pinie (`:931`, `:9699`, `:14085-14114`, `:26238`, `:26346`, `:26351`,
   `:31422`, `:42545`, `:43354`, `:43372`, `:43665`, `:43712`, `:44114`) są w `tabela.md`. „BRAK (silnik)” dla
   barbarzyńców i auto-eksploracji: w `rust-port/engine/src` `run_scouts_auto_explore` i `decide_barbarian_moves`
   nie mają wywołania z tury (`grep`). Rajdów nie sprawdzałem osobno.
2. Testy przez trasę okna: PRAWDA. Start i stop (1 i 2 jednostki), ucięcie (koniec tury, wczytanie, zaznaczenie),
   koniec pętli, akcent tylko dla widocznego ruchu, wyłączone odgłosy = cisza. Czerwienieją po cofnięciu (niżej).
3. Synteza liczbowo: PRAWDA. `marchSfx.test.mjs` wykonuje kod web z pinu obok portu i porównuje zapis węzłów,
   parametrów, startów i próbki 6 buforów. Porównałem też ręcznie `marchSfx.ts` z
   `muzyka-antyczna.ts:2140-2440` i `sfxPrefs.ts` z webem: stałe, wzory i kolejność losowań zgodne.
4. Testy istniejące i bramki: PRAWDA.

## TESTY (moje pomiary)

- `cargo test --locked --features gpu3d --lib` (Rust 1.100.1): 482 passed, 0 failed, 14 ignored.
- `cargo clippy --locked --all-targets -- -D warnings`: `--features gpu3d` 0, domyślne cechy 0,
  `--no-default-features` 0. `cargo fmt --all -- --check`: 0.
- `node --test` (111 plików, jawna lista): 1074 testy, 1067 pass, 0 fail, 7 skipped.
- `typecheck`, `check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`: 0.
- `git diff --check 88f2424bc3 HEAD`: 0.
- `check-new-code-en.mjs --base 88f2424bc3 --head HEAD`: 0 trafień, 1 ostrzeżenie (`'bitwa'`, wartość z web).
- `node tools/bramki-przed-push.mjs`: kod 0, szybkie bramki zielone; długie i tylko-CI NIE URUCHOMIONO.
- `bridge_contract`: pominięty, `lib.rs` bez zmian.
- Stanu „PRZED” na bazie (476 / 1061) nie mierzyłem ponownie.

Mutacje (przywracane z kopii):

| Mutacja | Czerwone |
|---|---|
| okno bez `Start` | 3 z 6 testów `march_audio` |
| `tick_frame` bez `silence_march` | 1 |
| akcent bez filtra mgły | 1 |
| `main` ignoruje wyłączone odgłosy | 1 (front) |
| rytm 0,45 zamiast 0,46 | 4 |
| `main.ts` bez `attachMarchAudio` | 1 |
| bez nasłuchu bitwy | 2 |
| akcent w bitwie niewyciszony | 3 |
| bez throttle akcentu | 1 |
| wyłączenie nie zatrzymuje pętli | 1 |
| `main.ts` bez obu `marchAudio.newGame()` | 0 (13/13 zielone) |

## UWAGI (bez wymaganej poprawki)

1. `frontend-v2/src/main.ts:823` i `:931`: wywołania `marchAudio.newGame()` nie mają testu. Operator to zgłosił.
   Dziś skutek byłby niewidoczny (brak kontrolki wyłączenia, `Stop` wysyła też okno).
2. Przełącznik i głośność odgłosów jednostek mają tylko API; port nie montuje menu pauzy ani menu głównego
   (`configureGamePauseMenu` i `showMainMenu` nie mają wywołań). Kandydat na osobny temat, żeby gracz dostał
   kontrolkę jak w web (`main.ts:26336-26351`).
3. Różnice R1-R5 z `tabela.md` odpowiadają kodowi (akcenty z różnicy pozycji, mgła po turze, jeden akcent na
   turę, ucięcie animacji przez przeładowanie).
4. Próbne scalenia (`git merge-tree`, głowy z chwili oceny): `d2-ppm` `5ae2f6e3ac` czyste; `d2-kursor`
   `4b4ab6f4a1` konflikt w `runtime.rs` (przy wcześniejszej głowie `b12731c329` była to linia
   `use super::map_click::{...}`, rozwiązanie = suma importów); wip `a00ca45d43` czyste. Scalonych drzew nie
   kompilowałem.

NIE_ZMIERZONO: odsłuch w natywnym oknie, Windows (WebView2), autoodtwarzanie `AudioContext` w `main`.

BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: Final Control (Obrona niepotrzebna)
DEPLOY/PUSH: NIE WYKONANO

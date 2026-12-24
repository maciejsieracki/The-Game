# FINAL CONTROL r1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KLAWISZE-SKOKU-OKNO-3D-20261223
GOAL: spacja, Esc i N z okna mapy 3D działają jak w web i jak ten sam klawisz w oknie main; zmiana miasta strzałkami działa albo ma wskazany brak źródła.
ZMIANY/COMMIT: ocena 054e5cc170fcde8c821cf613a6fca0aca505e735; Final Control nie zmienia kodu i nie commituje.

## Zarzuty

1. ODDAL (wada była realna, jest naprawiona). `mapWindowKeys.ts:91` odrzuca N po odpowiedzi `get_state`, tuż przed `advance_turn`; między warunkiem a wysłaniem nie ma oczekiwania. `main.ts:280` podaje `saveLoad.busy`. Testy dla obu okien: „Wczytaj” i od razu N, wczytanie zaczęte w trakcie `get_state`, zaczęte i skończone w trakcie, wczytanie nieudane w main. Własne mutacje: usunięcie każdej z trzech części warunku daje po 2 czerwone testy, całości 8. Liczby z odpowiedzi się zgadzają.
2. ODDAL (naprawione). Atrapa trzyma listę listenerów i woła wszystkie. Mutacja z podwojonym `listenMapKeys(...)` w main.ts: 7 czerwonych.
3. ODDAL (naprawione). Test „Escape already handled by another listener keeps the selection” działa dla obu okien. Usunięcie `defaultPrevented`: 5 czerwonych.

Żaden zarzut nie wymaga dalszej poprawki ani decyzji człowieka.

## Kryteria końca

Pomiar w świeżym worktree na 054e5cc17. „Test frontu” = `node --test src/controller/mapWindowKeys.test.mjs` (26/26).

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela gałęzi web → main i map3d | Porównanie `tabela-klawisze-skoku.md` z `git show 07d2fbd72:gra/src/main.ts` (43908-44040, 43812-43895, 37964-38020, 6733-6750, 7138-7143, 7308-7327) i `cityUxFrame.ts:125-151`. Gałęzie Esc, spacji, N i zmiany miasta mają stan, a braki źródła wskazują, czego brakuje. Wyrywkowo 23 odnośniki do linii portu (`sed -n`): trafne. Drobne luki: uwaga 3 | spełnione |
| 2. Spacja: następna armia, jeden skok, jedno źródło logiki | Test frontu „Space goes round the armies…”: `select` i jeden `focus` na naciśnięcie, kolejność wspólna dla obu okien. Cykl ma jedną kopię (`cameraFocusPanels.ts:282`, `nextArmy` :166); w Rust i input.js reguł cyklu nie ma. Brak armii → `clear_selection` bez skoku (odczyt kodu, jak web :7317-7320) | spełnione |
| 3. N kończy turę raz, tą samą drogą, main się odświeża | Test „N ends the turn once and shows the new one” w obu oknach: jedna `turn`, widok 1 → 2. Testy wczytania zielone. Mutacja bez wywołania `endTurn.run()`: 17 czerwonych | spełnione |
| 4. Esc: kolejność gałęzi, kasowanie zaznaczenia | Test „Escape closes the open list first, then drops the selection” w obu oknach. Rust: `window_escape_clears_the_engine_selection` ok. Mutacja bez `clearSelection`: 8 czerwonych; Esc liczony wg pokazanej klatki zamiast stanu silnika: 1 czerwony | spełnione |
| 5. Blokady jak w web | Autorepeat spacji: fixture. Animacja i bitwa z okna 3D: `a_battle_stops_every_key_and_a_glide_only_space`, `key_guards_follow_the_glide_and_the_battle` (mutacje obu czerwone). Koniec tury: mutacje bez `busy` i bez `isTurnEnding` po 1 czerwonym. Brak sesji i widok 2D: osobne testy; mutacja `canUse` 1 czerwony. Powtórzenie N: odrzucane w trakcie końca tury, potem kończy następną, jak w web. Spacja w main podczas animacji: BRAK ŹRÓDŁA (D2-30), stan sprzed tematu | spełnione |
| 6. Jedno naciśnięcie, jeden skutek | Fixture: jeden payload i jeden skutek na klawisz. Rust: klawisz idzie albo do main, albo do pętli 3D; mutacja z obiema drogami 2 czerwone. Podwojony nasłuch w main: 7 czerwonych | spełnione |
| 7. Od DOM do silnika lub komendy, wspólny fixture | `testdata/map-keys.json` czytany przez test Rust (`map_window_keys_reach_main_as_in_the_fixture`) i przez test node, który ładuje prawdziwe `input.js` i zbudowany `main.ts`. Mutacja `isGameKey` w input.js: 15 czerwonych | spełnione |
| 8. Testy czerwienieją, bramki zielone | 16 mutacji frontu i 5 mutacji Rust: wszystkie czerwone. Bramki niżej: zielone | spełnione |

Nie zmierzono: zachowania w natywnym oknie Tauri (dispatch zabrania uruchamiania), czyli faktycznego dostarczenia zdarzenia `map3d://key` między oknami. Test Rust kończy się na wywołaniu `emit`, a test frontu zaczyna od treści zdarzenia.

## TESTY

- merge-base z bazą: 6ae68425f2ad2ab13ae8e48b70e466497280ea6b. Zakres: 16 plików, wszystkie w allowliście. `git diff --check`: czysto.
- `cargo test --features gpu3d --lib`: 127 passed, 0 failed, 1 ignored.
- `cargo clippy --all-targets` z cechą gpu3d i bez niej: kod 0, tylko znane `incompatible_msrv` (bridge.rs:34).
- `cargo fmt --check`: 0. `npx tsc --noEmit`: 0. `npm run check`: bez niezgodności.
- `node --test` (wszystkie `*.test.mjs` z src i tools): 268/268.
- Liczb PRZED tematem nie mierzono ponownie.

## UWAGI (bez poprawki przed integracją)

1. Konflikty próbnego scalenia (`git merge-tree`) do rozwiązania przy integracji:
   - `origin/rust-port-wip/civ3-claude-20261220` (11593252a3) i `claude-d2-kamera-bitwy-fc`: runtime.rs. Dla civ3 to sam komentarz nad `map_input`.
   - `claude-wip/d2-klik-lewy` (f98d08d44d): runtime.rs (komentarz) i mod.rs (kod). W mod.rs trzeba połączyć `take` z `send_input`/`expand`: klawisz gry idzie do main, każde inne wejście przez `expand`.
   - `claude-d2-klawisz-bitwa-fc`: bez konfliktu.
2. `saveLoad.busy` jest prawdą także podczas zapisu. N, na które odpowiedź przyjdzie w trakcie zapisu, zostanie pominięte z mylącym „blocked: another session”. Okno jest krótkie, stan gry się nie psuje, wystarczy nacisnąć N ponownie.
3. Tabela nie wymienia osobno blokad końca tury `playtestWalkaActive`, `galleryOn` i `aiTurnAwaitingBattle` (web :37966 i dalej); mieszczą się w ogólnym wierszu „Bitwa / koniec gry”. Port nie ma tych trybów, więc na działanie to nie wpływa.

BLOKADY: brak.
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora (rozwiązać konflikty z uwagi 1, powtórzyć bramki po scaleniu).
DEPLOY/PUSH: NIE WYKONANO

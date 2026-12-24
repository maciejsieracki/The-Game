# EVALUATOR, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-HIDE-DECOR-ZRODLO-20261223
GOAL: bryły, brzeg, las, wydmy i oazy znikają w porcie z jednego, wspólnego zbioru o takiej trwałości jak w webie (do przebudowy sceny).

**Wynik:** kod spełnia wszystkie sześć kryteriów. Zostaje jedna rzecz do naprawy przed integracją: commit zostawia 3 czerwone testy w `rust-port/client/tests/decor_hidden_improvements.rs`. Plik jest poza allowlistą, więc najpierw orkiestrator musi ją o niego rozszerzyć.

## USTALENIA

1. `rust-port/client/tests/decor_hidden_improvements.rs:155-157`, `:222`, `:265-294`: trzy testy zapisują stare zachowanie (wzgórze i kępa wracają po usunięciu ulepszenia) i po commicie są czerwone: `engine_improvements_hide_solids_of_their_hex_only`, `map_object_rules_do_not_change_the_hidden_set`, `engine_farm_hides_the_forest_clump`. Web niczego nie przywraca, więc błędne są testy, nie kod.
   Poprawka: zastosować łatkę z raportu Operatora. Sprawdziłem ją u siebie: nakłada się czysto, plik ma 6/6 zielonych, `fmt --check` czysty. Warunek: zgoda orkiestratora na ten jeden plik; bez niej Obrona nie może go zmienić.

## ZMIANY/COMMIT

Oceniony commit `d244ebec28e02670e407c838b854eada4af72768`, baza `4e45d283`. Przeczytany cały diff: 12 plików kodu i testów, wszystkie z allowlisty (13. plik względem bazy to dispatch). `gra/`, silnik i DTO bez zmian. Nic nie poprawiałem ani nie commitowałem.

## KRYTERIA

| nr | ocena | dowód |
|---|---|---|
| 1 | spełnione | Warunek liczy tylko `solid_hidden_hexes` (`view/decor_hide.rs:126`), trwały zbiór trzyma tylko `DecorHiddenHexes` (`:169`), bez metody usuwającej. `MapScene` i `SessionObjects` mają po jednym na scenę; `gpu/session_map.rs:254` bierze zbiór z `SessionObjects`. `map_hexes` liczy zbiór jednej klatki, ale wołają je tylko testy. |
| 2 | spełnione | Testy Operatora na ciągu 5 klatek oraz test okna na prawdziwych poleceniach przechodzą. Własna sonda: wyrąb na wzgórzu, miasto na górze, tarasy na brzegu i wydmie naraz, 3 klatki; potem wszystko cofnięte i las odrośnięty, 3 klatki. Bryła, brzeg, las i pustynia zostają ukryte, reszta mapy bez zmian, nowa scena rysuje wszystko. |
| 3 | spełnione | W pinie las w trakcie gry znika w `main.ts:16800`, `:17011`, `:42965` i pod miastem (`city-hex-clear.ts`, wołane z `:16157`, `:16196`); za każdym razem idzie za tym `hideDecorAtHex`. Oba przypadki nie do odróżnienia z DTO są opisane trafnie. Silnik nie zmienia nakładki od mgły (`render_frame.rs`, `terrain_labels`), więc mgła nie udaje wyrębu. |
| 4 | spełnione | `reset_session_state` klienta (`client/src/lib.rs:481`) kasuje scenę przy nowej grze i wczytaniu; odświeżenie w tej samej sesji ją zachowuje (`runtime.rs:370-378`). Test okna porównuje teren i las po `LoadGame` ze sceną zbudowaną od zera. |
| 5 | spełnione | Trzy własne mutacje, tabela niżej. |
| 6 | spełnione | 42/42 klatki Rust w medium identyczne bajtowo z bazą (obie strony wyrenderowane u mnie). Koszt niżej. |

Zachowanie weba potwierdzone w pinie: `decorHiddenHexKeys` (`scene.ts:3145`) nie ma żadnego usuwania klucza, a scenę przebudowuje tylko `runBuildSceneWithOverlay` w pięciu miejscach podanych przez Operatora.

### Mutacje własne

| mutacja | czerwone testy renderera / okna |
|---|---|
| zbiór z każdej klatki od nowa | 5 / 2 |
| bryły ze zbioru klatki, las z trwałego | 2 / 2 |
| las ze zbioru klatki, bryły z trwałego | 1 / 1 |

W oknie uruchamiałem tylko dwa nowe testy, stąd liczby niższe niż u Operatora. Wynik jest z nim zgodny.

### Koszt na mapie 168x120

Release, 8 par na przemian, obciążenie maszyny 9-11 na 4 rdzeniach; mediana (najmniejsza), ms:

| pomiar | PRZED | PO |
|---|---|---|
| dekor, ta sama klatka | 0,063 (0,062) | 0,063 (0,057) |
| `apply`, ta sama klatka | 6,72 (6,45) | 6,96 (6,46) |
| lista, ta sama klatka | 16,77 (15,41) | 16,87 (15,77) |
| `apply`, jeden heks wycięty | 6,69 (6,26) | 7,13 (6,52) |

Dla `apply` bez zmiany zbioru mediana wyszła o 3,6% wyższa, a najmniejsze wartości są równe. Podobnie (6%) rozjechał się wiersz listy bez lasu i pustyni, więc przy tym obciążeniu uznaję to za szum. Operator w 12 parach nie widział wzrostu.

## TESTY

| bramka | wynik |
|---|---|
| renderer `fmt --check`, clippy bez cech i z gpu | czyste |
| renderer `cargo test --all-targets` | 842 zielone, 0 czerwonych, 2 ignored |
| renderer z gpu, `--test-threads=1` | 965 zielonych, 0 czerwonych, 3 ignored |
| `run.sh` all medium | 42/42 sceny w progach |
| src-tauri `fmt --check`, clippy | czyste |
| src-tauri `cargo test --locked --features gpu3d --lib` | 188 zielonych, 0 czerwonych, 3 ignored |
| `git diff --check` | czysto |
| klient `cargo test` (poza listą bramek) | 3 czerwone, ustalenie 1 |

Wyniki zgodne z raportem Operatora.

## UWAGI (bez żądania poprawki)

- Zmiana jakości mapy w trakcie sesji buduje w porcie nową scenę, więc ukryte wzgórze po usuniętym ulepszeniu wtedy wraca. Web nie zmienia jakości w trakcie gry; to przebudowa sceny, zgodna z GOAL.
- `cargo clippy --all-targets -- -D warnings` w `rust-port/client` zgłasza u mnie błąd MSRV w plikach testów, których ten commit nie zmienia. Nie sprawdzałem tego na bazie.

BLOKADY: rozszerzenie allowlisty o `rust-port/client/tests/decor_hidden_improvements.rs` (orkiestrator).
RUNDY: 1/5
NASTĘPNY KROK: orkiestrator rozszerza allowlistę, Obrona nakłada łatkę, potem Final Control.
DEPLOY/PUSH: NIE WYKONANO

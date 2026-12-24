# EVALUATOR, runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-HIDE-DECOR-ZRODLO-20261223
GOAL: bryły, brzeg, las, wydmy i oazy znikają w porcie z jednego, wspólnego zbioru o takiej trwałości jak w webie (do przebudowy sceny).

**Wynik:** kryteria rundy 2 spełnione, bramki zielone. Nie mam ustaleń dla Obrony. Dwie uwagi na końcu nie wymagają zmian w kodzie tego tematu.

## ZMIANY/COMMIT

Oceniony commit `c0fa2ff2c10bfef1cadbc68c1a8eb3c54a1828af`, rodzic `45cf9820e` (dispatch rundy 2).
- Runda 2: jeden plik, `rust-port/client/tests/decor_hidden_improvements.rs` (+16/−7), dopisany do allowlisty w dispatchu. Zmienione są tylko trzy wskazane testy.
- Cały temat względem `d329edf1c`: 12 plików kodu i testów z allowlisty rundy 1, ten jeden plik klienta oraz dispatch i raporty. `gra/`, silnik, DTO, `tools/web_compare` i `tests/gpu_web_compare.rs` bez zmian.
- Przeczytałem diff rundy 2 i diff kodu tematu (`renderer/src`, `src-tauri`). Nic nie poprawiałem ani nie commitowałem.

## KRYTERIA RUNDY 2

**R2-1, spełnione.** Klient: 239 zielonych, 0 czerwonych. Nowe oczekiwania zgadzają się z pinem: `decorHiddenHexKeys` (`scene.ts:3145`) ma tylko `add` (`:3174`), żadnego usuwania. Pierwszy test sprawdza też, że nowa scena z tej samej klatki rysuje wzgórza, więc nie przepuści zbioru, który przeżywa przebudowę.

| mutacja własna | czerwone testy w `decor_hidden_improvements` |
|---|---|
| `DecorHiddenHexes::advance` bierze zbiór klatki zamiast go dokładać | wszystkie 3 zmienione |
| `MapScene` podaje bryłom zbiór klatki, a lasowi trwały | 2 (`engine_improvements_hide_solids_of_their_hex_only`, `map_object_rules_do_not_change_the_hidden_set`) |

Obie cofnięte przez kopię pliku, `git status` czysty.

**R2-2, spełnione.**
- Scalenie `17d19bc72` nie ma ręcznych zmian (`git show --remerge-diff` pusty). Pliki tematu są po nim takie jak w `d244ebec`; jedyna różnica to dopisek w dispatchu.
- Trwały zbiór mają tylko `MapScene` (`view/frame.rs:528`) i `SessionObjects` (`session_map/objects.rs:136`). Zbiór klatki trafia w oknie tylko do `advance` (`frame.rs:598`), w sesji tylko do `advance` (`objects.rs:256`). `map_hexes` liczy go osobno, ale w kodzie produkcyjnym nikt jej nie woła. `ForestPlacement::from_dto` używa tego samego warunku dla stanu tuż po wczytaniu.
- Nowy kod po scaleniu nie czyta tego zbioru. Zmiany w `runtime.rs` i `state_event.rs` tylko wysyłają zdarzenia do głównego okna i nie zmieniają cyklu życia sceny. `reset_session_state` nadal działa przy nowej grze i wczytaniu (`client/src/lib.rs:450`, `:464`), więc kryterium 4 z rundy 1 trzyma się po scaleniu.

**R2-3, spełnione.** Obie strony wyrenderowałem u siebie, bazę z osobnej kopii `d329edf1c`:

| jakość | `run.sh all` | klatki Rust identyczne bajtowo z bazą |
|---|---|---|
| medium | rc=0, 46 scen | 46/46 |
| high | rc=0, 46 scen | 46/46 |

Porównanie nie jest puste: 44 z 46 klatek różnią się między medium a high.

**Kryteria rundy 1:** kod tematu się nie zmienił, a testy trwałości (`view_frame_decor`, `gpu_session_objects_cpu`, testy okna) są zielone po scaleniu. Pomiaru kosztu 168x120 nie powtarzałem; obowiązuje wynik z rundy 1.

## TESTY

| bramka | wynik |
|---|---|
| renderer `fmt --check`, clippy `-D warnings` bez cech i z gpu | czyste |
| renderer `cargo test --all-targets` | 843 zielone, 0 czerwonych, 2 ignored |
| renderer z gpu, `--test-threads=1` | 977 zielonych, 0 czerwonych, 3 ignored, 0 SKIPPED |
| src-tauri `fmt --check`, clippy `--all-targets` z gpu3d | czyste |
| src-tauri `cargo test --locked --features gpu3d --lib` | 203 zielone, 0 czerwonych, 4 ignored |
| klient `fmt --check`, `cargo test --locked` | czysty; 239 zielonych, 0 czerwonych |
| klient clippy, `--test decor_hidden_improvements` | czysty |
| `git diff --check` commita rundy 2 | czysto |

Wyniki zgodne z raportem Operatora.

## UWAGI (bez żądania poprawki)

- `cargo clippy --locked --all-targets -- -D warnings` w `rust-port/client` jest czerwony: `incompatible_msrv` w `rust-port/engine/src/bridge.rs:35`. Potwierdzam opis Operatora: ten temat nie zmienia `rust-port/engine` względem `d329edf1c`, a silnik jest poza allowlistą. Potrzebny osobny temat.
- `git diff --check d329edf1c c0fa2ff2` zgłasza końcowe spacje w `10-operator-r1.md:124, 135, 146, 149`. To puste linie kontekstu łatki wklejonej do raportu, w commicie raportów `04feac2dc`; w kodzie jest czysto.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO

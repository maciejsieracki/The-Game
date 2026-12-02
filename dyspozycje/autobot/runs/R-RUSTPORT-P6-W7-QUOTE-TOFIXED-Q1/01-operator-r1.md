# W7 · dokładne toFixed(1) przy wycenie pokoju

Operator r1/5 według dispatchu `4ec5de9c16eac3c3137db8376b8388c955ba2c10`. Baza Rust `98136c80b643fb256f6fa012386961586722b147`, WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75`, Final Control rozpoznania `f1fd2b674c054924342cdb314ca08fa44d0c2d08`.

## Zmiana i źródła

`web_rel_mod_pct` używa wspólnego `js_to_fixed(clamped, 1)` i zamienia jego wynik na `f64`. Oba ustalone zaciski pozostają w tej samej kolejności. Konwersja `NaN` i `-0.0` zachowuje wymagane własności. Zmiana dotyczy modyfikatora kwoty. Kontrakty przekazania płatności, udziały obu stron w runtime i kolejność całej arytmetyki wyceny mają własne pomiary.

Generator uruchamia dotychczasową sondę rozpoznania ze zweryfikowanym SHA-256 źródła, sprawdza pin WEB i dołącza osiem wektorów z oryginalnych funkcji clamp i `toFixed(1)`. Node v24.22.3 odtworzył fixturę dwukrotnie, `cmp` EXIT 0. Dane regresji `quote-to-fixed.json` mają SHA-256 `75422bce5b01cb4289d0d5941f024e4d947e41f501cd1050b85a7d8cbbf70b8a`, generator `d8d16f7d5815f838381eb6d38bc7427259075e946e88a89b508baaeffd57e9ed`. Historyczne `balance.json` zachowało SHA-256 `e221b2a6d1003ea2764db4d66f75b30599c4326cc7bc7b42d8a4d022ac5641c9` i wszystkie 3276 wierszy. Pomocnicza kontrola Node objęła 13 różnych wejść relacji z historycznego JSON i dała 0 różnic modyfikatora między starym modelem i `toFixed(1)`.

| Pokrycie PW | Bilans odbiorcy | Bilans dawcy | Bramka |
| ---: | ---: | ---: | --- |
| 449 | 898 | 0 | przechodzi |
| 450 | 899 | −1 | odmawia |

Dla relacji 10,15 i bazy pokoju 500 WEB daje modyfikator −89,8 i efektywną bazę 51. Test Rust sprawdza wymagane PW i tolerancję, te dwa bilanse oraz bramkę. Dla dawcy używa przeciwnego przepływu dla podanych całkowitych wektorów i wspólnej relacji. Obliczenie w teście nie wymaga produkcyjnego adaptera dawcy. Osiem przypadków obejmuje dolny i górny zacisk, znaki w środku zakresu, znak zera w porównaniu bitowym i propagację NaN.

## Wykonanie Rust

Rust `1.97.0` `2d8144b7880597b6e6d3dfd63a9a9efae3f533d3`, Cargo `1.97.0` `c980f4866141969fab6254a680546a277789d6f0`. Przed wykonaniem wolne 12 188 143 616 B. Świeży target `target-w7-quote`, build single-job, offline, incremental=0 oraz debug=0 w dev i test. Wygenerowany lokalnie lock `1f1ba9f71c20bc55ac7ebbfc76224251cc7ed7bf43df536f7171858fc5191564` użyty przez `--locked` i poza indeksem Git.

| Pomiar | Commit i tree engine | Wynik |
| --- | --- | --- |
| Red | lokalnie `6a2f764d85eca86febf63b73903f92bcdedde901`, zgodny ze zdalnym `6aa90e1d38f73712e9348066194bf4bf823c6e6c`, tree `601e5628e06665a4d66ca57fea540160ebb2bcd2` | EXIT 101, asercja `−89,9` wobec `−89,8` |
| Green | lokalnie `8780b0b5b88675eef07a38e92b7bbf4d417b105b`, zgodny ze zdalnym `72468d84c8c6468e7b8a94977ea2932e0d350516`, tree `e63c2a5e06fc2ddc17abd84e9faa3f074a4c475e` | EXIT 0, 1/1 |
| Mutacja | kandydat green, do `diplomacy_war_weariness_tick.rs` wróciło stare skalowanie i `floor`, SHA-256 pliku `536840b617ca2e5b6c25765893873a3614a9369b1e1b637bbaced28b848b6f5c` | EXIT 101, ta sama asercja. Po usunięciu mutacji porównanie do zdalnego tree engine EXIT 0 |

`fmt --check` wykazał sposób zawinięcia jednej asercji. Próbę pełną przerwałem własnym SIGINT podczas kompilacji, EXIT 130. Format asercji zapisałem w `845cd99a2bb89a0156aaff5901b3b8be8d1d5aa5`, tree engine `2a8dbe80c165399e5abe7c90e02739c84eb9bb62`, tree `rust-port` `c21a7f61debe953efe28a9cb0f93471c4799b1b4`. Plik produkcyjny zachował SHA-256 `6438aefa6ec6a20edf720461204727a22a97d3d8dd102ece8c3fd446ab2ef698`. Przy gotowym formacie do PATH włączyłem Node 24.22.3 wymagany przez historyczny samotest Dir.

Pierwszą próbę tego commita zatrzymał błąd `No space left on device` podczas linkowania `p6_repin_dyplomacja_dane_sojusz_era`, EXIT 101, zanim zaczęły działać testy. Stan wolumenu wynosił 8 192 B wolne, `target-422` 14 674 018 304 B, a `target-w7-quote` 2 169 151 488 B. Wznowienie tego samego SHA i cache zaczęło się przy 9 988 812 800 B wolnych.

**Operator r1/5 · PASS.** Na końcowym commicie format, Clippy (`--all-targets -- -D warnings`) i pełny engine single-job zakończyły się EXIT 0. Pełny przebieg ma 563 wyniki grup, 4438 testów zaliczonych, 0 błędów, 0 odfiltrowanych i 1 istniejący ignorowany generator `e2e::dump_tick1_econ_for_web_generator`. Moduł regresji i historycznej fixtury przeszedł 6/6. Historyczny samotest Node `dir_mutant_selftest_wykrywa_zamiane_kierunkow` przeszedł w pełnej bramce. SHA-256 pełnego logu `62b37d2c78a6376c67de0b8971ea2f907c7e22238a87f059f522cb289ed62a5d`.

Końcowy zakres względem bazy to plik modyfikatora, istniejący test, krótki JSON oraz generator. `git diff --check` i zakres ścieżek dały EXIT 0, końcowy `git status --porcelain` pusty. Lock odłożony poza worktree. Po zakończeniu 12 249 264 128 B wolnych, target W7 4 655 710 208 B. Slot Cargo zwolniony. Następna rola to niezależny Evaluator na tree `2a8dbe80c165399e5abe7c90e02739c84eb9bb62` po publikacji kandydata.

## Odtworzenie

Polecenia w katalogu worktree, z Node 24.22.3 w PATH, `CARGO_INCREMENTAL=0`, `CARGO_PROFILE_DEV_DEBUG=0`, `CARGO_PROFILE_TEST_DEBUG=0` i własnym `CARGO_TARGET_DIR`.

```bash
cargo +1.97.0 generate-lockfile --offline --manifest-path rust-port/engine/Cargo.toml
cargo +1.97.0 test --offline --locked --manifest-path rust-port/engine/Cargo.toml -j 1 --test p6_dyplo_multiwar2_balance quote_to_fixed_matches_current_web_pin -- --exact
cargo +1.97.0 fmt --manifest-path rust-port/engine/Cargo.toml -- --check
cargo +1.97.0 clippy --offline --locked --manifest-path rust-port/engine/Cargo.toml -j 1 --all-targets -- -D warnings
cargo +1.97.0 test --offline --locked --manifest-path rust-port/engine/Cargo.toml -j 1
```

Na potrzeby mutacji, po zielonym pomiarze, `git restore --source 6a2f764d85eca86febf63b73903f92bcdedde901 -- rust-port/engine/src/domain/diplomacy_war_weariness_tick.rs`. Ponowny test celowany powinien dać EXIT 101. Odtworzenie produkcyjnego pliku z właściwego SHA i porównanie jego tree usuwa mutację. Node odtwarza dane bez kompilacji WEB. Generator wymaga dostępności przypiętego commita WEB i commita raportu rozpoznania w obiektach Git.

```bash
vectors=rust-port/engine/tests/p6_dyplo_multiwar2_balance_data
node "$vectors/gen-quote-to-fixed.mjs" . | cmp "$vectors/quote-to-fixed.json" -
```

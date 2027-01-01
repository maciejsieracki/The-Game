STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-NAPISY-OBLEZENIA-20261231
GOAL: Okno map3d pokazuje nad obleganym miastem to samo co web (pin 07d2fbd72).

ZMIANY/COMMIT: kod, tabela i raport Evaluatora r2 w `74acdf8a7b759a28145d8a9975c6fbaa60e10993` (na `760faa38d7`); ten raport w kolejnym commicie. Gałąź `claude-wip/d2-napisy-oblezenia`. Baza zakresu `e42bc9cf78`. Pliki kodu: `src-tauri/src/gpu3d/{siege_labels,siege_label_tests,mod,runtime,scene}.rs` (w allowliście).

## Odpowiedzi

1. PRZYJMUJĘ — napis liczył język tylko z zapisanego wyboru, a tytuły okien 3D z wyboru, systemu i zapasu EN. Teraz napis bierze tytuł z tej samej funkcji: `siege_labels.rs:51-52` (`title_of` = `settings::window_title(stored, "siege-label-title")`). Jest ustawiany w `create_and_spawn` (`mod.rs:398`), po `set_language_setting` (`mod.rs:465`) i w `system_language_changed` (`mod.rs:479`, nowe wywołanie, tylko bez zapisanego wyboru). Okno rysuje go przez `runtime.rs:882`. Przy polskim wyborze albo polskim systemie bez wyboru zostaje tekst z webu. Testy: `the_title_follows_the_language_rule_of_the_window_titles` (`siege_label_tests.rs:403`: brak wyboru, pl, en, de), a test listy okna sprawdza, że przy wyborze PL na liście jest płótno weba (`siege_label_tests.rs:252-255`). Mutacja ze starą regułą: 1 test czerwony (`left: "OBŁĘŻENIE"`, `right: "UNDER SIEGE"` bez wyboru). Mutacja „wybór nie dociera do tytułu”: 3 testy czerwone (lista, obraz, przerysowanie). Żądanego testu „system EN i PL bez wyboru” dosłownie nie dodałem, patrz uwaga 1.
2. PRZYJMUJĘ — poprawione: `tabela.md:26` (wiersz 22) i uwaga „Język” (`tabela.md:35` i dalej) opisują regułę wybór, system, EN. Komentarz przy starym `ENGLISH` usunięty razem z nim; nowy opis regułę podaje przy `title_of` (`siege_labels.rs:47-49`).

## TESTY (Rust 1.100.1, cargo pod `flock`; drzewo kodu jak w `74acdf8a7b`)

- src-tauri `cargo test --locked --features gpu3d --lib`: 432 passed, 0 failed, 14 ignored.
- `--lib siege_label -- --nocapture --test-threads=1`: 6 passed, bez `SKIPPED` (adapter GPU był).
- `cargo clippy --locked --all-targets -- -D warnings` z `--features gpu3d` i z `--no-default-features`: kod 0.
- `cargo fmt --check` (src-tauri), `git diff --check e42bc9cf78..HEAD`: kod 0.
- frontend-v2: `typecheck`, `check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`: kod 0. `node --test` (99 plików): 953, pass 945, skip 7, fail 1. To czerwień bazy (`locale-format`, „locale-only files carry the narrow mark...”), odtworzona wcześniej przez Operatora i Evaluatora na `e42bc9cf78`; do D5.
- `check-new-code-en.mjs --base e42bc9cf78 --head 74acdf8a7b`: 0 trafień.
- `bramki-przed-push.mjs --base e42bc9cf78`: kod 0, 6 szybkich bramek zielonych; długie i „tylko CI” NIE URUCHOMIONE przez narzędzie.
- Renderer i `rust-port/i18n`: w tej rundzie bez zmian, nie uruchamiałem ponownie (wyniki w `15-evaluator-r2.md`). `bridge_contract` niepotrzebny (`lib.rs` bez zmian).
- Pierwszy przebieg testów przerwał limit czasu zadania w tle (10 min z czekaniem na blokadę); powtórzony z dłuższym limitem, wynik wyżej.
- `CARGO_TARGET_DIR` usunięty po bramkach. Natywne okno i Windows: NIE_ZMIERZONO.

## Uwagi

1. Test z językiem systemu PL lub EN dla samego napisu jest w tej allowliście niewykonalny: `SYSTEM_LANGUAGE` jest prywatne w `settings.rs`, ustawia je tylko komenda wymagająca `AppHandle`, a projekt nie ma w testach makiety aplikacji Tauri (`settings.rs` i `Cargo.toml` poza allowlistą). Test napisu pokazuje, że tytuł to dokładnie `settings::window_title`, a gałąź systemową tej funkcji (PL, EN, brak, wybór przy niezgodnym systemie) sprawdza istniejący `without_a_choice_the_window_title_follows_the_system_language` (`settings.rs`). W testach język systemu jest nieznany, czyli EN.
2. Wywołania w `mod.rs` (398, 465, 479) nie mają testu (wymagają `AppHandle`); usunięcie linii 479 nie zaczerwieni żadnego testu. Sprawdzone tylko czytaniem kodu.
3. Po zmianie wyboru języka w trakcie gry nowy tytuł pojawia się przy następnym przerysowaniu mapy; osobnego przerysowania nie dodałem (tak samo było przed tą rundą).
4. Licznik poddania z podpowiedzią i odświeżaniem: nadal BRAK (czeka na D3-64).

BLOKADY: brak. Część licznika czeka na D3-64.
RUNDY: 2/10
NASTĘPNY KROK: Final Control na tym samym ID i gałęzi.
DEPLOY/PUSH: NIE WYKONANO

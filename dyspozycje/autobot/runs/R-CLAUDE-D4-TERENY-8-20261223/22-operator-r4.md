STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-TERENY-8-20261223
GOAL: Stan sesji przechowuje 8 terenów webu oraz las jako osobną nakładkę, a ruch, bitwa, AI, render i zapis gry używają tych danych tak jak web; stare zapisy nadal się wczytują.
ZMIANY/COMMIT: 221a8cb50aea37064b77a82f68f123903af7ea43 (kod testów); ten raport jest w następnym commicie. Zmienione tylko `src-tauri/src/gpu3d/map_ui_tests.rs` (+25/-2) i komentarz w `src-tauri/src/gpu3d/map_click.rs` (+3/-3). Kod produkcyjny bez zmian.

## Ustalenie 1: naprawione

- Test `a_change_during_a_march_keeps_the_glide` działa teraz na zapisie tej samej gry, w którym pustynie zamieniono na równiny. To ten sam sposób co `save()` w `map_click.rs`. Służy do tego nowa funkcja testowa `Window::without_deserts()`; pozostałe testy pliku nadal używają `Window::new()` i prawdziwego terenu.
- Próg `plain.len() > 5` został bez zmian.
- Dodana asercja: po marszu wojownik stoi na (q+2, r-1). Gdyby teren znów skrócił marsz, test wskaże to wprost.
- Mutacja: w `runtime.rs` zmiana stanu interfejsu przerywa ślizg (`self.move_anim = None` w `set_map_ui`). Test jest czerwony na porównaniu pozycji `positions(true) == plain`, czyli sprawdza to, co ma sprawdzać. Plik przywrócony z kopii, `cmp` zgodny.

Uwaga nieblokująca z Final Control rundy 3 (podwójne zdanie w komentarzu `save()`, `map_click.rs`): skrócone.

Zmienione istniejące asercje: brak.

TESTY: Rust 1.100.1, lavapipe, `REQUIRE_GPU=1`, `CARGO_PROFILE_TEST_OPT_LEVEL=1` jak w CI.
- Naprawiony test osobno: przed 0/1 (pomiar Final Control rundy 3: 3/3 FAILED), po 1/1 ok.
- src-tauri `cargo test --locked --features gpu3d --no-fail-fast -- --test-threads=1`: przed 363 ok, 1 FAILED, 11 ignorowanych (Final Control rundy 3); po 364 ok, 0 porażek, 11 ignorowanych. Żaden test nie pominięty z braku adaptera.
- src-tauri `cargo test --locked` (cechy domyślne): 85 ok, 0 porażek.
- clippy `--locked --all-targets -D warnings` w src-tauri: ok z `gpu3d` i bez. `cargo fmt --check` w src-tauri: ok.
- KOD-EN (polecenie z dispatchu, po commicie): 0 trafień, 14 ostrzeżeń nieblokujących, rc 0; te same liczby co w rundzie 3.
- `git diff --check`: ok.
- Nie uruchamiałem ponownie testów silnika, clienta ani frontendu: ta runda nie zmienia ich plików. Ostatni wynik to pomiar Final Control rundy 3 na 8c967f806 (silnik 5786 ok, client 293 ok).

BLOKADY: brak
RUNDY: 4/5
NASTĘPNY KROK: Evaluator rundy 4, potem Final Control. Plik `21-final-control-r3.md` leży w worktree niezatwierdzony; raporty Final Control zatwierdza kierownik działu.
DEPLOY/PUSH: NIE WYKONANO

# #310 V6 Rust · Operator r1/5 · korekta asercji

**Status: kandydat testu przygotowany; brak werdyktu Rust.** Cargo, Clippy i testy Rust nie uruchomiono; slot W9 pozostaje oczekujący na jawny odczyt orkiestratora.

## Korekta po przeglądzie

Test `native_access_matches_v6_web_vectors_and_population_boundary` teraz:

- wymaga dokładnie **18** scenariuszy WEB, dokładnie **5** istniejących kluczy boolowskich w każdym `expectedNative`, i dokładnie **90** porównań Rust↔WEB; pusty fixture nie przejdzie;
- sprawdza dla każdego scenariusza wszystkie pięć kluczy `braz`, `zelazo`, `cegla`, `zloto`, `kon`;
- wymaga dokładnie dwóch przypadków granicznych. Odczytuje zapisane `ownerAtMine` z WEB: przy populacji 5.99 heks kopalni `(6,0)` należy do ownera 1, przy 6 do ownera 0; Rust sprawdza to przez rzeczywisty `placed_improvements_for_owner`, a dostęp złota przez `owner_has_native_resource_access`. Oczekiwane dwa wyniki dostępu są różne (`false`, `true`). Nie wyprowadza oczekiwanego ownera z wartości populacji w teście.

`expectedNative` nie ma już domyślnych `false` dla czterech niecelowanych kluczy. Dodałem `operator/probe-all-native-keys.mjs`, który z pinu WEB uruchamia rzeczywiste funkcje dla wszystkich pięciu kluczy na każdym z 18 przypadków. Dla klucza celowanego skrypt dodatkowo porównuje wynik z wektorem zatwierdzonym w WEB commit `34175f8d856ad2168313bb9df9d607769932294a`. Pozostałe wartości są świeżymi wynikami funkcji WEB, zapisanymi wraz z pełnym wejściem, hashami źródeł i logiem w `operator/v6-five-key-expectations.json` oraz `operator/all-native-keys-probe.log`. Skrypt zakończył się poprawnie; kontrola JSON wykazała 18 przypadków, pięć boolowskich wyników w każdym i dwóch odmiennych właścicieli granicznego heksa.

## Zakres zmian i weryfikacja

- Zmieniony wyłącznie `rust-port/engine/tests/p6_state_src.rs` oraz dodany `rust-port/engine/tests/p6_state_src_vectors/v6_native_access_web.json`; poprzednie testy i `state_src.json` zachowano.
- `rustfmt --edition 2021` i ponowne `rustfmt --check` przeszły. `git diff --check` czysty. Sam test Rust nie był kompilowany ani uruchamiany.
- Zachowane otwarte bramki: Cargo targetowany, Clippy, pełny zestaw engine i testy Rust. Również poza tym testem pozostają adapter `PlayableState`, serde/restore, etykiety, handel/granty i produkcyjny tyk #304.

## Strażnik i baza

Worktree `/workspace/scratch/62ccd77a6698/run-310-v6-rust-20261202` jest detached na `dc287e5411a1547a474e63bb9e00416fd304275d`; `origin/rust-port/parity-v2` wskazywał tę bazę, a `origin/codex/rust-port-queue` istnieje i jest jej przodkiem. Worktree był czysty przed pracą. Dispatch `701ba6ba9da9317386c3e01a152d7b8696412533`; WEB pin `07d2fbd72f758705f8e1d59cc4968027ffbafe75`. Brak Cargo i publikacji.

## SHA-256 plików końcowych

- `rust-port/engine/tests/p6_state_src.rs`: `3816b3ea93ccb546d726e5aa616376f4dccb3108f6b7a6555acad1211a89922b`; Git blob `d972e814446173735b98314ba129667dc576f7a5`.
- `rust-port/engine/tests/p6_state_src_vectors/v6_native_access_web.json`: `271519d129ab41f7d7bd56f2e4f2082f4af89a0c2ece8843598ba44050f6b884`; Git blob `9be064bf1cc0157cc5eb43c17e1017b735b39892`.
- `operator/probe-all-native-keys.mjs`: `9159024adb08b3d7ad03b11c51966a2fd68af5bc4d20e3d0a811015efd02373f`.
- `operator/v6-five-key-expectations.json` i `operator/all-native-keys-probe.log`: `1e0523f1d3719790582e7a7dfa13a3efda585a3945ad64991305eafa3088a189`.

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-TERENY-8-20261223
GOAL: stan sesji przechowuje 8 terenów webu oraz las jako osobną nakładkę, a ruch, bitwa, AI, render i zapis gry używają ich jak web; stare zapisy nadal się wczytują.
ZMIANY/COMMIT: 8db290e17c53f33a801adc7a2f45c746510db707 (baza rundy 25a680d3aed6db2ee1057d7f6bcaae41f86728cc). Tylko komentarze, kod bez zmian:
- `src-tauri/src/gpu3d/battle_layer.rs:407-409` (zarzut 1);
- `rust-port/engine/src/domain/playable/first_city.rs:12` (znalezisko własne tej samej klasy, poza zarzutami).
Raport jest w osobnym, kolejnym commicie.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — oba człony dawnego komentarza były nieaktualne. `PlayableTerrain` ma `Mountains` (`playable.rs:576`), a `fn hex_terrain(t: PlayableTerrain)` z 4 terenami istniała na cfc5afdeb (`siege_battle_apply.rs:826`), dziś nie ma jej w pliku (usunął ją commit e856df8bb7 tego tematu). Nowe brzmienie (`battle_layer.rs:407-409`):

```
// No battle of the port lies in mountains (`presetForWorldTerrain`, base
// "gory"): the only battle is a city storm, and no city stands on mountains
// (`canFoundCity`).
```

Uzasadnienie nowej treści sprawdzone w kodzie:
- jedyna bitwa to szturm: klatka silnika ma `battle: None` (`render_frame.rs:1077`), a klient ustawia `self.battle = Some(view)` tylko w jednym miejscu, z odpowiedzi szturmu (`rust-port/client/src/lib.rs:1441`);
- teren bitwy to teren kafla miasta (`siege_battle_apply.rs:996`, `teren_of(tile.terrain)`);
- miasto nie powstaje w górach: `first_city.rs:193` odrzuca `Terrain::Mountains`, AI w `ai_turn_exec.rs:567` wymaga `is_open_land()` (`playable.rs:608-610`, wyklucza `Mountains`), web `canFoundCity` (`cities.ts:1262`) zwraca `gory`;
- zapis sprzed zmiany nie ma Gór wcale (`playable_map_gen.rs:221-224`), więc miasto z takiego zapisu też w górach nie stoi.

## Dodatkowa poprawka (poza zarzutami)

Przegląd opisów tej samej klasy znalazł w `first_city.rs:12` zdanie „mapa sesji gubi gory/polar”, nieprawdziwe po tym temacie (dopisek rundy 2 pkt 3, plik na allowliście). Zastąpione: „the founding check reads its terrain from the `GeneratedMap` rebuilt from the session parameters.”

TESTY (toolchain 1.100.1, na drzewie z poprawkami):
- `cargo fmt --check` w `rust-port/engine` i `src-tauri`: rc=0;
- `cargo clippy --locked --all-targets -- -D warnings` w `rust-port/engine`: rc=0;
- `cargo clippy --locked --all-targets --features gpu3d -- -D warnings` w `src-tauri`: rc=0;
- `git diff --check`: rc=0;
- KOD-EN (`check-new-code-en.mjs --mode error`, parametry z dispatchu): 0 trafień, 14 ostrzeżeń nieblokujących (rc=0);
- `cargo test` nie był ponawiany: zmiana obejmuje wyłącznie komentarze. Wyniki testów rundy 5 są w `26-operator-r5.md` i `27-evaluator-r5.md`.
Katalog `.target` usunięty po bramkach.

BLOKADY: brak.
RUNDY: 5/10.
NASTĘPNY KROK: Final Control rundy 5. `27-evaluator-r5.md` leży w worktree jako plik nieśledzony; Obrona go nie commitowała.
DEPLOY/PUSH: NIE WYKONANO

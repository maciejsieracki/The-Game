# EVALUATOR — R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231, runda 7/10

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231 (D2-81)
GOAL: W bitwie w porcie słychać te same dźwięki i tło co w web, w tych samych momentach, a M wycisza i włącza jak w web.

Oceniany commit: 3cd7a7884dd2ebfdbf9e2437c007e114030c259f. Baza zakresu: 9b951a538d5b2418626cf659151c14f7d1e3eb1a (partia 7). Pomiar we własnym świeżym worktree, usuniętym po pracy.

## Ustalenie do naprawy (jedno, luka w teście, kod działa poprawnie)

1. Ochrona przed powtórzeniem klawisza M w oknie 3D (`src-tauri/frontend-v2/public/map3d/input.js`, warunek `if (isMuteKey(e) && !e.repeat)`) nie ma testu. Po usunięciu `&& !e.repeat` testy pozostają zielone: `map3dInput`, `main.cityPanel`, `main.cameraKeys`, `main.saveKeys`, `cityPick`, `mapWindowKeys`, `testdata-gen` razem 137/137. Rust tego nie wychwyci, bo `battleKey` nie niesie `repeat`. Kryteria 3 („raz na naciśnięcie”) i 5 („czerwienieje po cofnięciu”) nie są więc zabezpieczone dla okna 3D.
   Poprawka: dodać w `src-tauri/src/gpu3d/testdata/battle-keys.json` wiersz `{"dom": {"key": "m", "code": "KeyM", "repeat": true}, "sent": {"kind": "codeDown", "key": "m", "code": "KeyM"}, "effect": null, "note": "a held M toggles once"}`. Sprawdziłem go tymczasowo: z obecnym kodem `map3dInput` 11/11, po usunięciu `!e.repeat` 10 pass, 1 fail. Dane przywrócone.

## Zakres i scalenie

- `git diff 9b951a538d HEAD`: tylko `frontend-v2/**`, `src/gpu3d/**` (bez `scene.rs`) i katalog runu. `lib.rs`, Cargo, `gra/`, `rust-port/` bez zmian.
- `git show --remerge-diff 3a7a1048a5`: jedyny ręczny fragment to `runtime.rs` `tick_frame`. Zachowane obie strony (`wall_ms` z wip i `take_gesture` tematu).
- Przeczytałem diff kodu produkcyjnego oraz testy Rust w `battle.rs`, `battle_audio.rs`, `battle_camera.rs` i `window_keys.rs`. Testów `battleAudio*.test.mjs`, `main.battleAudio` i `siege_tests` nie czytałem linia po linii, sprawdziłem je uruchomieniem i mutacjami.

## Parametry syntezy (K2)

Własny pomiar różnicowy: metody audio wycięte z web `07d2fbd72:gra/src/battle/battleScene.ts` i portowy `BattleAudio`, ta sama atrapa AudioContext, to samo ziarno losowości, 4 tereny, prędkości 1, 16 i 32. Ślady węzłów, częstotliwości, obwiedni, wzmocnień i przerzedzania (ok. 5500-7000 wpisów) są identyczne. Jedyna różnica: web przy sprzątaniu czyści timer melodii dwa razy (`_ambDrumTimer` i `_ambTimers`), port raz. Nie ma to skutku.

## Mutacje (czerwienieją po cofnięciu)

| Mutacja | Wynik |
|---|---|
| usunięte `attachBattleAudio` w `main.ts` | 0 pass, 1 fail |
| gałąź `gesture` w kontrolerze | 10 pass, 1 fail |
| usunięte sprzątanie po bitwie | 9 pass, 2 fail |
| usunięte `event.repeat` w kontrolerze (`main`) | 10 pass, 1 fail |
| `gesture` w `page.ts` | 8 pass, 2 fail |
| gałąź M w `input.js` wyłączona | 10 pass, 1 fail |
| `take_audio` i `take_gesture` w `tick_frame` | `battle_end_reaches_main_as_a_sound` i `a_press_on_the_panels_is_a_gesture_of_the_battle_audio` FAILED |
| usunięte `!e.repeat` w `input.js` | zielone (ustalenie 1) |

## TESTY (RUSTUP_TOOLCHAIN=1.100.1)

- `cargo test --features gpu3d --lib`: 447 passed, 0 failed, 14 ignored.
- `cargo clippy --all-targets -- -D warnings` z `gpu3d` i bez: 0. `cargo fmt --check`: 0. `git diff --check`: 0.
- `typecheck`, `check`, `typecheck:harness`, `harness:i18n`, `harness:i18n:mutate`: 0.
- `node --test` (śledzone `*.test.mjs`): 997, pass 990, fail 0, skipped 7.
- `check-new-code-en --base 9b951a538d --head HEAD`: 0 trafień, 1 ostrzeżenie (słowo z ID tematu).
- `node tools/bramki-przed-push.mjs --base 9b951a538d`: kod 0, szybkie bramki zielone. Długie i tylko-CI nieuruchomione.
- Wyniki zgodne z raportem operatora rundy 7.
- `bridge_contract`: nie dotyczy (`lib.rs` bez zmian). Znana czerwień `rust-testy-po-lint`: niemierzona.
- NIE_ZMIERZONO: odsłuch na sprzęcie, natywne okno, WebView2, harnessy Playwright, pełne gpu3d na lavapipe.

ZMIANY/COMMIT: brak zmian kodu i brak commita; dodany tylko ten raport (niezacommitowany).
BLOKADY: brak.
RUNDY: 7/10
NASTĘPNY KROK: Obrona (ustalenie 1), potem Final Control.
DEPLOY/PUSH: NIE WYKONANO

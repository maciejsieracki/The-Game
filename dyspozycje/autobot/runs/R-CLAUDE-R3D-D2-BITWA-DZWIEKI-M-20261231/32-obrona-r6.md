# OBRONA — R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231, runda 6/10

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231 (D2-81)
GOAL: W bitwie w porcie słychać te same dźwięki i tło co w web, w tych samych momentach, a M wycisza i włącza jak w web.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ. Gest z okna 3D i z paneli otwartej bitwy trafia teraz do `main` jako `map3d://battle-audio {kind:"gesture"}`, a `controller/battleAudio.ts` woła `audio.onGesture()`. Ścieżki:
   - okno 3D: `gpu3d/runtime.rs` `map_input` (`battle_audio::is_gesture`: `MouseDown`, `ButtonDown`, `KeyDown`, `CodeDown`, `BattleKey`);
   - klawisze, które idą tylko do `main` (Spacja, Enter, przecinek i inne): `gpu3d/mod.rs` `Gpu3dHandle::take` → `LoopCmd::Gesture`;
   - panele: `battlePanels/page.ts` (`pointerdown`, capture) → `PanelInput::Gesture` → `siege_lead.rs` `take_gesture`.
   Okno paneli nie dostaje klawiatury (`panel_window.rs`, `.focusable(false)`), więc `keydown` tam nie dodałem.
   Testy: `a_press_in_the_map_window_is_a_gesture_of_the_battle_audio` (przez `take` i pętlę okna), `a_press_on_the_panels_is_a_gesture_of_the_battle_audio` (burza, pętla okna), `a press in the map window or on the panels starts the audio without any gesture of this window` (kontroler). Mutacje: bez wysłania w `map_input` i bez flagi paneli oba testy Rust czerwone; bez `LoopCmd::Gesture` test okna 3D czerwony; bez obsługi `gesture` w kontrolerze czerwone testy kontrolera i `main.ts`.
   NIE_ZMIERZONO: czy WebView2 uruchomi w `main` kontekst utworzony poza gestem tego dokumentu dzięki wcześniejszym kliknięciom w `main`; natywne okno i odsłuch.
2. PRZYJMUJĘ. `tabela-dzwieki.md` wiersz 3 opisuje trzy ścieżki gestu, fałszywe zdanie usunięte, status „ZROBIONE (testy na atrapie)” z jawnym NIE_ZMIERZONO dla WebView2. Dodany też punkt 6 w opisie ścieżki dźwięku.
3. PRZYJMUJĘ. Nowy `frontend-v2/src/main.battleAudio.test.mjs` pakuje prawdziwe `main.ts`, podstawia `AudioContext`, emituje `map3d://battle` i `map3d://battle-audio` (bez żadnego kliknięcia i klawisza) i sprawdza węzły oraz zamknięcie kontekstu. Po usunięciu linii `attachBattleAudio(tauriTransport);` z `main.ts` test jest czerwony (pass 0, fail 1); po przywróceniu zielony.
4. PRZYJMUJĘ. `tabela-dzwieki.md`: wiersz 11 to „sine 90→40 Hz w 0.35 s + szum przez lowpass 1800 Hz”, wiersz 13 to akordy pad i melodia przez delay, bez drone i bębna (web `_startAmbient` od `:11176`, boom od `:7608`). Kod bez zmian.

## Zmienione oczekiwania istniejących testów

Żadnego testu ani asercji nie usunięto. Nowe zdarzenie `gesture` zmieniło to, co dostaje `main`, więc dopisałem je do oczekiwań:
- `battle_camera.rs` `mute_key_of_the_map_window_reaches_main`: M daje `[Gesture, Mute]`, `w` daje `[Gesture]` (kolejność jak w web: nasłuch capture przed `_onKeyMute`);
- `window_keys.rs`, pomocnik `call`: przyjmuje `LoopCmd::Gesture` i asertuje, że pada dokładnie dla klawisza dla `main` pod bitwą;
- `testdata/map-press.json`, przypadek „a battle over the map”: `events` = `["gesture"]`, nadal `closes: false`;
- `main.mapState.test.mjs`: zdarzenie `gesture` niczego nie czyta i nie zamyka listy;
- `page.minimap.test.mjs`: każdy `pointerdown` na panelu wysyła `gesture` przed dotychczasową wiadomością;
- `panel_window.rs`: `{"do":"gesture"}` na liście przyjmowanych wejść.

## ZMIANY/COMMIT

Kod i tabela: `155212f38bf3422de488f541be65c3416d1f1191` (baza rundy `9dff480385f6c2a172ead06a07d9116c067b514a`), w tym samym commicie raport Evaluatora `31-evaluator-r6.md`. Ten raport jest w osobnym, następnym commicie. Wszystko w allowliście; `gra/`, `Cargo.toml`, `rust-port/**`, `.github/`, `lib.rs` i `public/map3d/input.js` bez zmian.

## TESTY (RUSTUP_TOOLCHAIN=1.100.1)

- `cargo test --features gpu3d --lib`: 428 passed, 0 failed, 14 ignored (przed: 426).
- `cargo clippy --all-targets -- -D warnings` z `gpu3d` i bez: kod 0. `cargo fmt --check`, `git diff --check`: kod 0.
- `node --test` (wszystkie `*.test.mjs` w `src` i `tools`): 972, pass 965, fail 0, skipped 7 (przed: 970/963/7).
- `tsc`, `npm run check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`: kod 0.
- `check-new-code-en --base 514eb8103`: 0 trafień, 1 ostrzeżenie nieblokujące (słowo „BITW” z ID tematu w komentarzu `main.battleAudio.test.mjs:1`).
- `node tools/bramki-przed-push.mjs`: kod 0 (szybkie bramki zielone; długie i tylko-CI nieuruchomione).
- Próbne scalenie z `origin/rust-port-wip/claude-d2-podpowiedzi-fc`: konflikt w `battlePanels/page.ts`; ten sam plik koliduje też z samą bazą `514eb8103`, a ta runda dodaje w nim 5 linii przy nasłuchu `resize`.
- `bridge_contract` niepotrzebny (`lib.rs` bez zmian). `CARGO_TARGET_DIR` usunięty po bramkach.

## BLOKADY

Brak.

## RUNDY

6/10

## NASTĘPNY KROK

Final Control na tym samym ID i gałęzi `claude-wip/d2-bitwa-r5`.

## DEPLOY/PUSH: NIE WYKONANO

# Operator, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PANEL-MIASTA-ESC-DVORAK-20261225
GOAL: Otwarty panel miasta reaguje na Escape, strzałki, przecinek i kropkę z okna 3D dokładnie jak w web, także podczas bitwy i na każdym układzie klawiatury.

## ZMIANY/COMMIT

Kod: `15c2db5462` (baza `91ddc821fc`). Raport jest w osobnym, następnym commicie.

- `gpu3d/window_keys.rs`: przy otwartym panelu Escape przechodzi przez strażnika bitwy do `main`. Pole `panelOnly` oznacza kopię klawisza, która bez panelu nic nie robi. Kod gry zmienia się tylko w tym pliku i w `input.js`.
- `public/map3d/input.js`: klawisz panelu, który na danym układzie jest też klawiszem kamery lub bitwy (np. Dvorak: `,` na W, `w` na przecinku, `v` na kropce), idzie drugi raz jako kopia `panelOnly`. Kamera i bitwa pomijają pierwszy komunikat, gdy panel jest otwarty (reguła `city_panel_takes`, bez zmian).
- `battle-city-keys.json` i generator: strona web w generatorze ma teraz cały stos nakładek z pinu, wpis panelu, słuchacz gry i klawisze V, H, P bitwy. 64 sceny (było 42). Pole `webCity` zniknęło.
- `key-layouts.json`, `battle-keys.json`: dopisane kopie, które wysyła prawdziwy `input.js`.
- Oba generatory (`gen-battle-city-keys.cjs`, `gen-key-layouts.cjs`) nie uruchamiały się już przed tematem: `cameraKeys.ts` od D2-64 woła `listen`, a atrapa go nie miała. Naprawione.

`mapWindowKeys.ts`, `camera.rs`, `runtime.rs` i `mod.rs` nie wymagały zmian.

## Ustalenia z pinu

1. Escape w bitwie z otwartym panelem: stos nakładek zamyka panel i zatrzymuje klawisz (`escapeOverlayStack.ts:59-66`, `cityUxFrame.ts:266-271`). Bitwa i gra go nie dostają.
2. Escape w bitwie bez panelu, także drugi z rzędu: nic. Odznaczenie blokuje `isBattleSceneOpen` (`main.ts:6742`, `:7138`). Bitwa reaguje tylko w trybie ręcznym, którego port nie ma.
3. Wciśnięcie, które zamknęło panel, nie odznacza jednostki. Następne, już na mapie, odznacza (`main.ts:43925`).
4. Układy z podwójnym zadaniem klawisza (588 układów xkeyboard-config 2.41): lista w `tabela-klawisze.md`. To nie tylko Dvorak, także BEPO, Colemak-DH, francuski Dvorak, litewski Ratise, laotański i gruziński AZERTY.

## Kryteria końca

| Kryterium | Dowód | Wynik |
|---|---|---|
| 1. Tabela | `tabela-klawisze.md` | spełnione |
| 2. Escape w bitwie | `panel_keys_over_a_storm_like_the_web`: prawdziwy szturm z zaznaczoną jednostką. Panel znika raz, bitwa, tempo i zaznaczenie bez zmian; bez panelu nic się nie dzieje | spełnione dla panelu miasta; uwaga 1 |
| 3. Klawisze `webCity` zmieniają miasto raz | 3 dawne kroki i wszystkie pary z xkeyboard-config; kamera, tempo, paski i pauza stoją; `webCity` nie występuje w `src-tauri` | spełnione |
| 4. Najwyżej jedno zdarzenie dla panelu i jedno dla kamery | Test w `main.cityPanel.test.mjs` liczy komunikaty, zapytania o miasto i końce tury; sceny bez panelu obejmują też B, F, G, M i N | spełnione |
| 5. Main, ekran końca, „miasto czy jednostka” | Każda scena ma wersję z fokusem w main; istniejące testy `siegeEnd`, `cityPick`, `siege_tests` zielone bez zmian | spełnione |
| 6. Test od `input.js` przez Rust do `main.ts` | Wspólny `battle-city-keys.json`; mutacje niżej | spełnione |
| 7. Bramki | niżej | spełnione |

W istniejącym teście `map3dInput.test.mjs` zmieniło się jedno porównanie: dla `v` na kropce oczekuje dokładnie dwóch komunikatów zamiast jednego. Do testu `panel_and_battle_share_the_keys_like_the_web` doszło sprawdzenie pasków i pauzy. Nic nie usunięto.

## Mutacje

| Mutacja | Wynik |
|---|---|
| R1: Escape znów zatrzymany przez bitwę | czerwone 3 testy Rust |
| R2: Rust nie czyta `panelOnly` | czerwone 3 testy Rust |
| R3: każdy Escape przechodzi, także bez panelu | czerwone 4 testy Rust |
| F1: `input.js` sprzed zmiany | czerwone 4 testy frontu |
| F2: kopia bez oznaczenia | czerwone 4 testy frontu |

## TESTY

| Bramka | Przed | Po |
|---|---|---|
| `cargo test --features gpu3d --lib` | 295 passed, 0 failed, 10 ignored | 297 passed, 0 failed, 10 ignored |
| `node --test` (src i tools) | 750 testów: 749 pass, 1 skipped | 751 testów: 750 pass, 1 skipped |

- `cargo clippy --all-targets -- -D warnings` z cechą gpu3d i bez niej: kod 0. `cargo fmt --check`: 0. `git diff --check`: 0.
- `npx tsc --noEmit`, `npm run check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`: kod 0.
- `check-new-code-en.mjs`: kod 0, jedno nieblokujące ostrzeżenie (słowo z ID tematu w komentarzu testu). `bramki-przed-push.mjs --base 91ddc821fc`: kod 0, szybkie bramki zielone; części tylko CI nieuruchomione.
- Próbne scalenie (`git merge-tree`) z `claude-wip/d2-mapa-ui` (`ad18e56f2f`) i `claude-wip/d2-minimapa-tempo` (`e53196c7b2`): oba bez konfliktu. Po scaleniu z drugą gałęzią (zawiera pierwszą) `main.cityPanel` i `map3dInput`: 36 pass, 0 fail. Rust po scaleniu: NIE ZMIERZONO.
- Natywne okno Tauri: NIE ZMIERZONO (zakaz w dispatchu).

## Uwagi

1. RÓŻNICA sprzed tematu: gdy w bitwie bez panelu miasta otwarta jest w `main` inna nakładka (np. lista armii), Escape z okna 3D jej nie zamyka, a w web tak (`escapeOverlayStack.ts:59-66`). Rust wie tylko o panelu miasta. Przepuszczenie każdego Escape zmienia wynik istniejącego testu w `siege_tests.rs:1223-1230`, spoza allowlisty. Z fokusem w `main` działa. Kandydat na osobny temat.
2. Test `keys under the panel…` w `main.cityPanel.test.mjs` trwa ok. 73 s, bo wspólny plik ma ok. dwa razy więcej kroków.
3. Do sprzątnięcia: przez błąd w moim skrypcie powstały poza repo dwa pliki, `/battle-city-keys.json` i `/key-layouts.json` (kopie fixture, 147 KB i 30 KB). Zabezpieczenie środowiska nie pozwoliło mi ich usunąć; może to zrobić człowiek. Na repo i testy nie wpływają.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO

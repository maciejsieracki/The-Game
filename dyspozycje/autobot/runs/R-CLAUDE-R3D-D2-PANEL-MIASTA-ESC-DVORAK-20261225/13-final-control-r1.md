# Final Control, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PANEL-MIASTA-ESC-DVORAK-20261225
GOAL: Otwarty panel miasta reaguje na Escape, strzałki, przecinek i kropkę z okna 3D dokładnie jak w web, także podczas bitwy i na każdym układzie klawiatury.

## ZMIANY/COMMIT

Stan oceniany: `644909098e` (kod `15c2db5462`), świeży worktree, usunięty po kontroli. Nic nie poprawiałem ani nie commitowałem.

- merge-base z bazą: `91ddc821fc`, zgodny z dispatchem.
- Zakres: 13 plików, wszystkie z allowlisty. `gra/`, `rust-port/`, `.github/`, `main.ts`, `lib.rs`, `scene.rs`: bez zmian.

## Zarzuty

Brak zarzutów, więc nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: 0).

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. `tabela-klawisze.md` | Odczyt: są kolumny klawisz, układ, fokus, panel, bitwa, web z plik:linia, port przed i po, wynik. Sprawdzone przez `git show 07d2fbd72:`: `escapeOverlayStack.ts:59-66`, `cityUxFrame.ts:134-146` i `:266-271`, `main.ts:6742`, `:7138`, `:43908-43930`, `battleScene.ts:3502-3513`, `:17406-17414`. `git grep pushOverlay` w `gra/src/battle`: 0 | spełnione |
| 2. Escape w bitwie | `panel_keys_over_a_storm_like_the_web` (prawdziwy szturm, zaznaczona jednostka): ok. Fixture z pinu: pierwszy Escape `closes`, bez `drops`; drugi nic. Mutacja „Escape zatrzymany przez bitwę”: 3 testy czerwone. Mutacja „każdy Escape przechodzi”: 5 czerwonych | spełnione dla panelu miasta i bitwy bez nakładek; uwaga 1 |
| 3. Kroki `webCity` | Porównanie fixture z bazą: 3 dawne kroki (`,` na W, `w` na przecinku, `v` na kropce) mają teraz `city` -1, -1, 1, `pan` [0,0] i brak `acts`. `git grep webCity -- src-tauri`: 0 trafień | spełnione |
| 4. Najwyżej jedno zdarzenie dla panelu i jedno dla kamery | Test „Escape and the keys with two jobs…” liczy komunikaty, zapytania o miasto i końce tury: ok. Sceny bez panelu obejmują B, F, G, M, N. Mutacja „Rust nie czyta `panelOnly`”: 3 testy czerwone | spełnione |
| 5. Main, ekran końca, „miasto czy jednostka” | Sceny z fokusem w main: ok. Testy ekranu końca i wyboru „city or unit?” zielone po obu stronach, ich plików nie zmieniono | spełnione |
| 6. Test od `input.js` przez Rust do `main.ts` | Oba generatory uruchomione na pinie: wynik identyczny bajt w bajt z `battle-city-keys.json` i `key-layouts.json`. `input.js` z bazy: 2 czerwone w `map3dInput`, 2 w `main.cityPanel`. Wszystkie 42 stare sceny zostały. Poza `webCity` zmieniły się 4 kroki: doszły kopie `panelOnly` i pole `acts`, a dotychczasowe wartości są te same. Żadnego testu nie usunięto ani nie osłabiono | spełnione |
| 7. Bramki | niżej | spełnione |

Kryterium niemierzalne: brak. Natywnego okna Tauri nie uruchamiano (zakaz w dispatchu): NIE_ZMIERZONO.

## TESTY

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` (1.100.1) | 297 passed, 0 failed, 10 ignored |
| `cargo clippy --all-targets` z gpu3d i bez | kod 0, 0 ostrzeżeń (bez `-D warnings`) |
| `cargo fmt --check` | kod 0 |
| `node --test` (src i tools) | 751 testów: 750 pass, 0 fail, 1 skipped |
| `tsc --noEmit`, `npm run check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate` | każdy kod 0 |
| `git diff --check` | kod 0 |
| `check-new-code-en.mjs --base 91ddc821fc` | kod 0, jedno nieblokujące ostrzeżenie (ID tematu w komentarzu) |
| `bramki-przed-push.mjs --base 91ddc821fc` | kod 0; części tylko dla CI nieuruchomione |
| `git merge-tree` z `d2-mapa-ui` (`da5bb1a923`), `d2-minimapa-tempo` (`9d30216548`), wip (`0af8922ab2`) | bez konfliktów; testów po scaleniu nie uruchamiałem |

Mutacje Rust uruchamiałem z filtrem `gpu3d`, pełny zestaw bez filtra na stanie niezmienionym.

## Uwagi (nie wymagają poprawki przed integracją)

1. Gdy w bitwie bez panelu miasta otwarta jest w main inna nakładka (np. lista armii), Escape z okna 3D jej nie zamyka, a stos web zamknąłby ją. Różnica istniała przed tematem, jest zapisana w tabeli i nie dotyczy panelu miasta z GOAL. Przepuszczenie każdego Escape psuje istniejący test `siege_tests.rs` spoza allowlisty (potwierdzone mutacją). Kandydat na osobny temat.
2. Poza repo leżą dwa zbędne pliki: `/battle-city-keys.json` i `/key-layouts.json`. Nie usuwałem ich; na repo i testy nie wpływają.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora; po scaleniu powtórzyć testy Rust i frontu
DEPLOY/PUSH: NIE WYKONANO

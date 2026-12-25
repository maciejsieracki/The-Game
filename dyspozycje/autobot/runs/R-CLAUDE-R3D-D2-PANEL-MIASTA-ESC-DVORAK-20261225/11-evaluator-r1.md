# Evaluator, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PANEL-MIASTA-ESC-DVORAK-20261225
GOAL: Otwarty panel miasta reaguje na Escape, strzałki, przecinek i kropkę z okna 3D dokładnie jak w web, także podczas bitwy i na każdym układzie klawiatury.

Nie ma ustaleń do naprawy w tym temacie. Uwagi niżej niczego nie blokują.

## ZMIANY/COMMIT

Oceniony commit: `644909098e` (kod w `15c2db5462`), baza `91ddc821fc`. Przeczytałem cały diff kodu i testów; zmiany w `battle-city-keys.json` porównałem skryptem. 13 plików, wszystkie na allowliście. Kod gry zmienia się tylko w `gpu3d/window_keys.rs` i `public/map3d/input.js`. Evaluator niczego nie zmienił ani nie zatwierdził.

## Kryteria końca

| Kryterium | Własny pomiar | Wynik |
|---|---|---|
| 1. Tabela | Kolumny i odnośniki są. Liczby układów dla kamery, V, H i P policzyłem niezależnie z plików xkb (590 pozycji, 1 się nie kompiluje): zgodne (np. `,` na W 36, `w` na przecinku 29, `v` na kropce 28). Wierszy B, F, G, M, N i AltGr dla V, H, P nie przeliczałem | PRAWDA |
| 2. Escape w bitwie | Web: `escapeOverlayStack.ts:59-66` zamyka wierzchnią nakładkę i zatrzymuje klawisz; bez panelu odznaczenie blokuje `isBattleSceneOpen` (`main.ts:6742`, `:7138`). Port robi to samo na prawdziwym szturmie z zaznaczoną jednostką | PRAWDA dla panelu miasta; uwaga 1 |
| 3. Dawne kroki `webCity` | Porównanie starego i nowego fixture: 3 kroki mają teraz `city`, ruch kamery bez zmian (0). `webCity` nie występuje w `src-tauri` | PRAWDA |
| 4. Najwyżej jedno zdarzenie na odbiorcę | `input.js` wysyła najwyżej jeden komunikat kamery i jedną kopię. Kopia bez panelu ginie w `route`. Powtórzony klawisz nie wraca z main do kamery (`markReplayed`). Test liczy zmiany miasta, końce tury i zamknięcia, także dla B, F, G, M i N | PRAWDA |
| 5. Main i pierwszeństwo okien | Sceny z fokusem w main zielone; `a_storm_closes_the_choice_city_or_unit` i testy ekranu końca zielone bez zmian w ich plikach | PRAWDA |
| 6. Test od `input.js` przez Rust do `main.ts` | Oba generatory uruchomione na pinie dają pliki identyczne co do bajtu z zatwierdzonymi. Mutacje niżej są czerwone. Żaden test nie zniknął; zmienione porównanie w `map3dInput.test.mjs` jest dokładne (dwa komunikaty zamiast jednego) | PRAWDA |
| 7. Bramki | niżej | PRAWDA |

## TESTY

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 297 passed, 0 failed, 10 ignored |
| `cargo clippy --all-targets -- -D warnings`, z cechą gpu3d i bez niej | kod 0, kod 0 |
| `cargo fmt --check`, `git diff --check` | czyste |
| `node --test` (src i tools) | 751 testów: 750 pass, 0 fail, 1 skipped |
| `tsc --noEmit`, `npm run check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate` | wszystkie kod 0 |
| `check-new-code-en.mjs` | kod 0, 1 nieblokujące ostrzeżenie (ID tematu w komentarzu) |
| `bramki-przed-push.mjs --base 91ddc821fc` | kod 0; bramki długie i tylko CI nieuruchomione przez to narzędzie |
| `git merge-tree` z `d2-mapa-ui` (`b35685f1fb`) i `d2-minimapa-tempo` (`e53196c7b2`) | oba bez konfliktu; testów po scaleniu nie uruchamiałem |

Wyniki zgadzają się z raportem Operatora. Stanu sprzed zmian (295 testów Rust, 750 frontu) nie mierzyłem ponownie.

Mutacje (Rust: testy `gpu3d`; front: `main.cityPanel` i testy `src/map3d`):

| Mutacja | Wynik |
|---|---|
| Escape znów zatrzymany przez bitwę | 3 testy czerwone |
| Rust nie czyta `panelOnly` | 3 testy czerwone |
| Każdy Escape przechodzi, także bez panelu | 5 testów czerwonych (Operator podał 4; jego dokładnej mutacji nie znam) |
| `input.js` sprzed zmiany | 4 testy czerwone |
| Kopia bez oznaczenia `panelOnly` | 4 testy czerwone |

Natywne okno Tauri: NIE_ZMIERZONO (zakaz w dispatchu).

## Uwagi

1. RÓŻNICA sprzed tematu, opisana też przez Operatora: gdy w bitwie bez panelu miasta otwarta jest w main inna nakładka (np. lista armii), Escape z okna 3D jej nie zamyka, a w web tak. Rust wie tylko o panelu miasta. Przepuszczenie każdego Escape psuje istniejący test w `siege_tests.rs`, spoza allowlisty (potwierdza to trzecia mutacja). GOAL dotyczy panelu miasta, więc nie blokuje; warto dopisać do rejestru D2 jako osobną pozycję.
2. Pliki `/battle-city-keys.json` i `/key-layouts.json` w katalogu głównym kontenera, zgłoszone przez Operatora, nadal tam są. Leżą poza repo i nie wpływają na wynik. Nie usuwałem ich.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO

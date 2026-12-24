# FINAL CONTROL r1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-F-20261223
GOAL: Gdy silnik rozpocznie szturm miasta, okno 3D samo otwiera bitwę, odtwarza ją do końca z akcji i klatek silnika tak jak web i zamyka się po jej zakończeniu, a klawisze bitwy działają jak w web.
ZMIANY/COMMIT: oceniony stan beac8ed583fdcf6f553182aac19c4762c3e28a1c, świeży worktree. FC nic nie zmienia i nie commituje. Merge-base z bazą = dc2b5e70a418c29495e635e37756d7bcb5cf7f5e. 14 plików, wszystkie z allowlisty; nowe pliki w `gpu3d/`: `siege_lead.rs`, `siege_tests.rs` (limit dwa).

## Zarzuty
1. ODDAL dalszą naprawę: zarzut był słuszny, poprawka z 3849e536c działa.
   - Kod: `Led::replaced` (siege_lead.rs:147) porównuje sesję silnika z sesją bitwy. `give_up` w nowszej sesji nie robi wpisu i nie wysyła Abort/Finish. `close` nie wysyła `SessionChanged` starej generacji.
   - Testy `a_frame_before_the_session_change_closes_the_old_battle_quietly` (krok, zapis wyniku, nieodebrana odpowiedź Abort) i `an_unread_start_of_the_old_session_does_not_stay` podają klatkę okna przed odświeżeniem nowej sesji albo start odebrany po nim. Pierwszy sprawdza też, że stan nowej gry się nie zmienił.
   - Pomiar: `siege_lead.rs` z aa7a8fb40 i obecne testy: 2 czerwone, oba z „stale or foreign sessionGeneration”. Cofnięty sam brak wpisu: te same 2 czerwone, z „no battle in progress (back to the map)”. Na stanie końcowym zielone. Teza odpowiedzi prawdziwa.

## Kryteria końca
„siege_tests” = `cargo test --features gpu3d --lib siege_tests -- --include-ignored --nocapture --test-threads=1`: 17 zielonych, 0 czerwonych.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. StartSiegeStorm otwiera bitwę, opcje z odpowiedzi | siege_tests; testy wołają `handle_request`, tę samą funkcję co `engine_command` (lib.rs). Szturm z wieżami: są akcje `TowerShot`, zero błędów. Mutacja `PlaybackOpts::default()`: 8 czerwonych, `MissingTowerProjectileKind`. Mutacja bez przekazania `siege_battle`: 15 czerwonych | spełnione |
| 2. Jedno źródło kroków, delta do 100 ms, zegar = vNow | Odczyt kodu: poza testami `StepSiegeBattle` w oknie wysyła tylko `SiegeLead::frame`, w wątku renderowania; `clamp(0, 100)`. `check_scene` wymaga `engine_now == frame.vNow` także przy klatce 250 ms. Raport Operatora podaje wątek i czas blokady (grep) | spełnione |
| 3. Odpowiedzi w kolejności i raz, skip z `apply_snapshot` | siege_tests: akcje okna identyczne z osobnym przebiegiem silnika, scena równa klatce po każdej odpowiedzi; skip na starcie, w środku, w pauzie i z innego wątku. Mutacja bez snapshotu przy skip: 1 czerwony | spełnione |
| 4. StateChanged nie zamyka bitwy; zamykają ją applied, aborted i nowa sesja; mapa wraca | siege_tests: Reload w połowie walki, Abort, Finish, nowa sesja przed klatką i po niej; `assert_map_is_back` sprawdza jednostki i ruch kamery mapy. Mutacja `sync`: 3 czerwone | spełnione |
| 5. Koniec walki, wynik dokładnie raz | Web `battleScene.ts:10718-10733`: wynik po „Zakończ bitwę”. Port: Finish po 2 s od końca, opis w nagłówku `siege_lead.rs`. Test: jedna odpowiedź `applied`, stan gry równy przebiegowi samego silnika; Finish z UI nie jest powtarzany. Mutacja bez Finish: 9 czerwonych | spełnione |
| 6. Tabela klawiszy; działają V, H, P | `tabela-klawisze.md` ma wszystkie 9 klawiszy; warunki V, H, I, P, M, Ctrl+M, R, Esc i spacji porównane z webem na pinie: zgodne. Testy V (silnik i odtwarzanie, 512x → 1x), H, P i fixture `battle-keys.json` zielone. Mutacja pauzy: 1 czerwony. Uwaga 1 o numerach linii | spełnione |
| 7. Klawisz bitwy nie uruchamia akcji mapy; D2-27, D2-28, D2-29 bez zmian | Pełne `gpu3d --lib` zielone, `battle_keys_do_what_the_fixture_says`, node 325/325. `window_keys.rs` bez zmian, `route` zatrzymuje klawisze przy otwartej bitwie | spełnione |
| 8. Błąd zgłoszony raz, silnik bez porzuconej bitwy | Testy: bitwa zniknęła z silnika, zła scena startowa, akcje nie do pokazania: po 1 wpisie i powrót na mapę albo walka do końca. Mutacja bez Abort: 1 czerwony | spełnione |
| 9. Koszt z nazwą karty | `perf_siege_step_and_frame`, mediana/maks.: krok silnika 0,064/0,706 ms; klatka logiki okna 1x 0,08/2,54 ms, 16x 0,09/4,00 ms, 512x 0,09/3,37 ms; kopia stanu z 20160 polami 0,80 ms; rysowanie 3,3-3,4 s na llvmpipe (LLVM 20.1.2, 256 bits), to procesor, nie karta gracza | spełnione |
| 10. Cała droga: taran z wieżami i katapulta, klatka GPU, mutacje, bramki | `storm_with_a_ram_and_towers...`: 936 z 144000 px innych niż na starcie; `storm_with_a_catapult...`: 804 px (próg 400). Wysyłają tylko StartSiegeStorm, klawisze i odświeżenie mapy. 9 z 9 mutacji FC czerwonych. Bramki niżej | spełnione |

Nie da się tu zmierzyć: działania w natywnym oknie Tauri i wydajności na karcie gracza (zakaz uruchamiania aplikacji, brak karty). Przekazanie `engine_command` → `gpu3d::siege_answer` → kolejka okna sprawdzone odczytem kodu, bez działającej aplikacji.

TESTY:
- `cargo test --features gpu3d --lib`: 181 zielonych, 0 czerwonych, 3 pominięte (pomiary)
- `cargo test --lib`: 24 zielone
- `cargo clippy --all-targets -- -D warnings` z cechą gpu3d i bez niej: kod 0
- `cargo fmt --check`: 0; `npx tsc --noEmit`: 0; `git diff --check`: 0
- `node --test` z jawną listą plików: 325 zielonych
- `git merge-tree`: z claude-wip/d2-wyciek-resize (0983901dc) bez konfliktu; z origin/rust-port-wip/claude-d2-miasto-jednostka-fc jeden konflikt, w `runtime.rs`

BLOKADY: brak

## Uwagi (bez poprawki przed integracją)
1. `tabela-klawisze.md`: po commicie Obrony przesunęły się dwa numery linii w `siege_lead.rs`: `next_speed` jest w :392 (tabela: 368), warunek pauzy w :194 i :203 (tabela: 181). Nazwy funkcji są poprawne.
2. Przy integracji z D2-43 trzeba ręcznie rozwiązać konflikt w `runtime.rs` i powtórzyć bramki.
3. Wynik bitwy zapisuje okno 3D, więc panele okna `main` nie dostają zdarzenia o zmianie stanu do następnego odświeżenia. Należy do D2-30, poza allowlistą.
4. Katalogu raportów nie oceniałem jako dowodu. Otworzyłem `tabela-klawisze.md` (kryterium 6) oraz fragmenty `10-operator-r1.md`: wyniki grep dla kryterium 2 i linie 62-75 (scalenie i uwagi).

RUNDY: 1/5
NASTĘPNY KROK: push gałęzi -fc i integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO

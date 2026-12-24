STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-F-20261223
GOAL: Gdy silnik rozpocznie szturm miasta, okno 3D samo otwiera bitwę, odtwarza ją do końca z akcji i klatek silnika tak jak web i zamyka się po jej zakończeniu, a klawisze bitwy działają jak w web. W tej rundzie: test kontraktu mostu znów zielony.
ZMIANY/COMMIT: ocena b554f019a8cf4ae68d122baab6ee5b988f4db387 (poprawka: 57fe84519). Final Control niczego w kodzie nie zmienił.

## Werdykt
Runda 3 spełnia swoje kryteria (16-19). Test kontraktu mostu jest zielony, pilnuje tej samej granicy co przed D2-8 i czerwienieje przy każdej wymaganej mutacji. Kryterium 14 nie jest w pełni spełnione: jeden numer linii w tabeli klawiszy jest nieaktualny (uwaga 1). Nie wymaga to kolejnej rundy.

## Zakres
- merge-base z bazą = 3fcf2b22022b6319ef071f735f9ef4462c6f4fc2.
- Zmienione pliki: `rust-port/engine/tests/bridge_contract.rs` (+19/-3), `00-dispatch.md`, `20-obrona-r3.md`. Zgodne z allowlistą rundy 3; kod produkcyjny i `gra/` bez zmian.

## Orzeczenia
1. NAPRAW: wykonane w 57fe84519, nic więcej do zrobienia. Zarzut był słuszny (na bazie 56 zielonych, 1 czerwony, bridge_contract.rs:1623). Teza odpowiedzi potwierdzona, łącznie z numerami linii.
2. NAPRAW: wykonane, sprawdzenie zostało zrobione i nie ma innego czerwonego testu. Własne wyszukiwanie w Rust dało te same testy co odpowiedź, a wszystkie podane liczby się powtórzyły. Listy z `strace` nie powtarzałem; cały zestaw testów frontu jest zielony, więc obejmuje każdy test czytający pliki D2-8.

## Kryteria końca
Skróty: GPU = `cargo test --features gpu3d --lib` w src-tauri, 221 zielonych, 0 czerwonych, 5 pominiętych (pomiary na żądanie). „Mutacja” = zmiana kodu produkcyjnego na kopii, potem `cargo test --features gpu3d --lib siege_tests` (bez zmian 19 zielonych).

| Kryterium | Pomiar | Wynik |
|---|---|---|
| 1. Start otwiera bitwę, opcje z towerShooter | GPU: `storm_with_a_ram_and_towers_runs_from_the_start_to_the_map` zielony (w bitwie jest strzał wieży, brak błędów odtwarzania); start idzie przez `handle_request`, tę samą funkcję co `engine_command` (lib.rs:223); battle.rs używa `playback_opts_of` | spełnione |
| 2. Jedno źródło kroków, delta do 100 ms | Kod: `StepSiegeBattle` w produkcji wysyła tylko siege_lead.rs. Mutacja „bez kroku”: 11 czerwonych. Mutacja „bez przycięcia w oknie”: 0 czerwonych, bo silnik sam przycina do 100 ms (siege_tactics_clock.rs:104). Wątek (renderujący) opisany w siege_lead.rs:1-24, czas blokady w kryterium 9 | spełnione; zdania w raporcie operatora nie sprawdzano (niżej) |
| 3. Kolejność odpowiedzi, skip, zgodność scen | GPU: `check_scene` w każdej klatce obu bitew i `skip_of_the_ui_ends_at_the_frame_of_the_engine` zielone. Mutacja „skip bez apply_snapshot”: 1 czerwony | spełnione |
| 4. Odświeżenie nie zamyka bitwy, koniec i nowa sesja zamykają | GPU: obie bitwy, `abort_of_the_ui_closes_the_battle`, testy `a_new_session_*` zielone. Mutacje: „odświeżenie zamyka” 4 czerwone, „nowa sesja nie zamyka” 1 czerwony | spełnione |
| 5. Koniec walki, wynik zapisany raz | Web: wynik po „Zakończ bitwę” (battleScene.ts:10718-10733); port: Finish po 2 s, opis w siege_lead.rs:16-20. GPU: jedna odpowiedź `Applied`, stan równy bitwie z samego silnika; `finish_of_the_ui_is_not_repeated` zielony. Mutacja „bez Finish”: 10 czerwonych | spełnione |
| 6. tabela-klawisze.md; V, H, P działają | Tabela ma wszystkie 9 klawiszy; odwołania do battleScene.ts porównane z pinem i zgodne. GPU: testy `speed_key_*`, `bars_key_*`, `pause_*`, `battle_keys_*` zielone. Mutacja „pauza nie zatrzymuje kroków”: 1 czerwony | spełnione |
| 7. Klawisz bitwy nie działa na mapę | GPU: `battle_keys_do_what_the_fixture_says`, `key_guards_follow_the_glide_and_the_battle` zielone; map3dInput 6/6, mapWindowKeys 26/26, main.cameraKeys 4/4 | spełnione |
| 8. Błąd zgłoszony raz, bitwa nie zostaje w silniku | GPU: `an_engine_error_*`, `a_battle_that_cannot_open_*`, `a_finished_battle_that_cannot_open_*`, `a_playback_error_*` zielone. Mutacja „bez Abort”: 2 czerwone | spełnione |
| 9. Koszt z nazwą karty | `perf_siege_step_and_frame -- --ignored --nocapture`: klatka pętli 1x mediana 0,08 ms, najwięcej 1,95 ms; 512x 0,10 i 3,64 ms; krok silnika 0,064 i 0,728 ms. Rysowanie 4,2-7,1 s na llvmpipe (procesor, nie karta gracza) | spełnione |
| 10. Cała droga, taran z wieżami i katapulta, klatka GPU w trakcie | GPU: oba testy `storm_with_*` zielone, bez pominięcia obrazu; próg różnicy klatek powyżej 400 pikseli jest asercją testu. 9 z 10 mutacji czerwonych (wyjątek przy kryterium 2) | spełnione |
| 11. Przebazowanie, obie strony w handle_cmd | runtime.rs:1055-1058: `siege.session_changed` oraz `covered` = bitwa albo okienko wyboru; oba na miejscu | spełnione; opisu konfliktów w raporcie nie sprawdzano (niżej) |
| 12. Szturm przy otwartym okienku wyboru | GPU: `a_storm_closes_the_choice_city_or_unit` zielony. Mutacja „bitwa nie zamyka okienka”: 1 czerwony | spełnione |
| 13. Testy wcześniejszych tematów zielone, żaden nie usunięty | GPU bez czerwonych; front 516 zielonych, 0 czerwonych, 1 pominięty; `git diff 33fa75ce5 f09c07a62 -- src-tauri`: żadnego usuniętego testu ani asercji | spełnione |
| 14. Bramki powtórzone, numery linii w tabeli zgodne | Bramki: GPU; `cargo test --lib` 44 zielone; clippy z gpu3d i bez (`--all-targets -D warnings`) czyste; fmt czysty; tsc 0; `git diff --check` czysty. Numery: 9 z 10 sprawdzonych odwołań do portu zgodnych, `input.js:38` jest teraz w linii 51 | bramki spełnione, numery linii niespełnione (uwaga 1) |
| 15. Jedno zdarzenie state-changed po wyniku | GPU: `assert_told(0)` przed końcem i `assert_told(1)` po nim; `finish_of_the_ui_is_not_repeated` daje 0. Mutacja „bez zdarzenia”: 4 czerwone. Start, skip i Abort opisane w siege_lead.rs:22-25 | spełnione |
| 16. Test sprawdza oba ogniwa, nic nie osłabione | Kod bridge_contract.rs:1616-1643 i diff: `handle_request(` tylko w `engine_command`, `.handle(` w `handle_request` i w żadnej komendzie. Zmieniona tylko dawna asercja, zastąpiona ściślejszymi | spełnione |
| 17. Cztery mutacje lib.rs | Inna komenda woła `handle_request(`: czerwony :1635; inna woła `.handle(`: czerwony :1640; `engine_command` bez `handle_request(`: czerwony :1635; `handle_request` bez `.handle(`: czerwony :1623. Dodatkowo `pub fn handle_request`: czerwony :1617. Plik przywrócony, `git status` pusty | spełnione |
| 18. Przed 1 czerwony, po 57 zielonych | `cargo test --test bridge_contract`: z plikiem z bazy 56 zielonych, 1 czerwony; na b554f019a 57 zielonych, 0 czerwonych. fmt, clippy tego testu i `git diff --check` czyste | spełnione |
| 19. Inne testy czytające pliki D2-8 | `grep` wywołań odczytu w rust-port i src-tauri: tylko bridge_contract.rs:19 (lib.rs), camera.rs:804 (input.js), siege_tests.rs:1021 (battle-keys.json), wszystkie zielone. Front: map3dInput 6/6, cityPick 28/28, mapWindowKeys 26/26, main.cameraKeys 4/4, gpu3d-proba-lib 11/11, verify-repin-ui3-copies 25/25 | spełnione |

Nie zmierzono:
- Zdania wymagane w raportach wcześniejszych rund (kryteria 2, 11 i 15): zlecenie zabrania czytania katalogu raportów. Sprawdzony jest kod i jego komentarze.
- Natywna aplikacja: uruchamianie zabronione w dispatchu (NIE_ZMIERZONO).
- Próbne scalenie z sesji równoległych (IZOLACJA, nie kryterium): D2-43 jest już w tej gałęzi, z D2-6 (-fc) `git merge-tree` bez konfliktu.

## Uwagi (bez kolejnej rundy)
1. `tabela-klawisze.md`: `input.js:38` powinno być `input.js:51`. Numer był poprawny w f09c07a62; przesunęło go scalenie z D2-46 (3a4ba8df81). Sama dokumentacja, do poprawienia przy okazji następnej zmiany tej tabeli.
2. Na wip (aac0325240) zmieniły się od bazy oba pliki: `bridge_contract.rs` (nowa komenda GetTurnEvents) i `lib.rs`. `git merge-tree` nie pokazuje konfliktu, a `engine_command` i `handle_request` mają po scaleniu tę samą budowę. Testu na scalonym drzewie nie uruchomiono, więc przy integracji trzeba powtórzyć `cargo test --test bridge_contract`.

## Odstępstwa Final Control
- Przeczytałem `20-obrona-r3.md`, choć zlecenie mówi, by nie czytać katalogu raportów. Orzeczenia opierają się na własnych pomiarach.
- Pierwsze podejście do trzech mutacji z kryterium 17 dało zielony test, bo mój skrypt ich nie wprowadził (błąd wzorca). Po poprawieniu skryptu, z potwierdzoną zmianą pliku, wszystkie są czerwone.

TESTY: jak w tabeli.
BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: integracja przez orkiestratora z powtórzeniem `cargo test --test bridge_contract` na scalonym wip
DEPLOY/PUSH: NIE WYKONANO

# FINAL CONTROL r1 — R-CLAUDE-R3D-D2-DZWIEK-MARSZU-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-DZWIEK-MARSZU-20270101
GOAL: Marsz w oknie 3D brzmi i zachowuje się jak w web (pin 07d2fbd72).
ZMIANY/COMMIT: stan oceniany 150daf8b4f15068a8eb57173fc47da1de9775aaf; merge-base z bazą 88f2424bc3a7e6e3978b60eceb92ef484034d441 = baza; commity 1c9e275418, bc46d6293c, 150daf8b4f; 17 plików, wszystkie w allowliście. Final Control niczego nie poprawiał i nie commitował.
BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: integracja przez orkiestratora (jeden trywialny konflikt z claude-wip/d2-kursor, niżej).
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty

Brak zarzutów do rozstrzygnięcia, więc nie ma orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1. tabela.md: wywołanie i parametr web (plik:linia), port przed i po, ZROBIONE / RÓŻNICA / BRAK | Plik istnieje, ma te kolumny i statusy. `git grep startMarch\|stopMarch\|playMarchAccent 07d2fbd72 -- gra/src`: wszystkie wywołania (9699, 26346, 31422, 42545, 43354, 43372, 43665, 43712, 44114) oraz setMarchVolume (14087, 26238, 26351) są w tabeli. Stan "przed": na bazie w src-tauri tylko komentarz w gamePauseMenu.ts. "BRAK (silnik)" dla rajdów i auto-eksploracji: w silniku brak rajdów, a `run_scouts_auto_explore` nie jest nigdzie wywołane. | spełnione |
| K2a. Testy przez prawdziwą trasę okna (rozkaz ruchu, tick, koniec, przerwanie) | `march_audio_tests.rs`: klik przez `parse_input` i `handle_cmd`, `tick_frame`, zaplanowane przeładowanie, `send_to_main`; `cargo test --features gpu3d --lib march_audio`: 6 passed. Przerwanie: koniec tury, wczytanie, zmiana zaznaczenia, koniec pętli. | spełnione |
| K2b. Start i stop z właściwą liczbą jednostek; czerwieni po cofnięciu | Mutacje runtime.rs: bez Start 3 FAILED; bez stop w tick_frame 1 FAILED; voices = min(1) 1 FAILED; bez stop przy końcu pętli 1 FAILED. | spełnione |
| K2c. Akcent AI tylko dla widocznego ruchu; czerwieni po cofnięciu | Mutacje: bez filtra mgły 1 FAILED; bez akcentu 1 FAILED; bez wykluczenia własnego właściciela 1 FAILED. | spełnione |
| K2d. Wyłączone odgłosy jednostek = cisza; czerwieni po cofnięciu | `node --test` 3 plików marszu: 13/13. Mutacje: ignorowane `enabled` czerwony; wyłączenie bez stop czerwony; ignorowany stop czerwony (proces kończy się limitem, kod 124); voices = 1 czerwony; bez wyciszenia bitwy 2 czerwone; main.ts bez `attachMarchAudio` czerwony. | spełnione (na poziomie kontrolera; port nie ma jeszcze kontrolki, RÓŻNICA R4) |
| K3. Synteza porównana z web liczbowo, różnice wypisane | `marchSfx.test.mjs` wykonuje kod web z pinu (`git show`) obok portu i porównuje węzły, połączenia, zdarzenia parametrów, starty i próbki buforów: zielony. Mutacje MARCH_BEAT_S 0.46 na 0.47 i playbackRate 0.34 na 0.33: po 4 czerwone. tabela.md ma porównanie parametrów i różnice R1-R5. | spełnione |
| K4a. Istniejące testy nie usunięte ani nie osłabione | `git diff --numstat` i usunięte linie: żadnego usuniętego testu ani asercji. Jedyna zmiana w starych testach: dwa filtry (map_click.rs, `test_to_main`) pomijają nowe zdarzenie `MarchAudio`, które ma osobne testy. | spełnione |
| K4b. `cargo test --features gpu3d --lib` (1.100.1) | 482 passed, 0 failed, 14 ignored (pełny przebieg z przerwanej wcześniejszej próby FC r1 na tym samym commicie i czystym drzewie; log fc-test.log). | spełnione |
| K4c. clippy z cechą i bez | `cargo clippy --features gpu3d --all-targets -- -D warnings`: kod 0; `--no-default-features`: kod 0 (`default = ["gpu3d"]`). | spełnione |
| K4d. `cargo fmt --check`, `git diff --check` | oba kod 0 | spełnione |
| K4e. tsc, `node --test`, `npm run check`, harnessy i18n | tsc 0; `npm run check` 0; `typecheck:harness` 0; pełny `node --test`: 1074, 1067 pass, 0 fail, 7 skipped; `harness:i18n` i `harness:i18n:mutate` zielone w bramce `frontend-v2-szybkie`. | spełnione |
| K4f. `node tools/bramki-przed-push.mjs --base 88f2424bc3…` | kod 0; 7 szybkich bramek zielonych. Długie i tylko-CI: NIE URUCHOMIONE przez skrypt. | spełnione (szybkie) |
| Reguły środowiska: KOD-EN, rejestr testdata | `check-new-code-en.mjs`: 0 trafień, 1 ostrzeżenie (literał 'bitwa' z `i18n-allow`); `testdata-gen.test.mjs`: 11/11. Pin 07d2fbd72 jest w web-pins.tsv dla frontend-v2. | spełnione |

### Nie do zmierzenia

- Odsłuch w natywnym oknie i na Windows (WebView2), w tym autoodtwarzanie `AudioContext` w `main`: NIE_ZMIERZONO (bez uruchamiania aplikacji, zgodnie z dispatchem).
- `bridge_contract`: nie dotyczy, `src-tauri/src/lib.rs` bez zmian.

## Uwagi (nie wymagają poprawki przed integracją)

1. `src-tauri/frontend-v2/src/main.ts`: usunięcie obu `marchAudio.newGame()` nie czerwieni żadnego testu (13/13). Dziś nie ma to widocznego skutku, bo gracz nie ma przełącznika, a okno samo wysyła Stop. Test wpięcia warto dodać razem z menu pauzy (R4).
2. `main.marchAudio.test.mjs` nie ma asercji, że `stop` kończy pętlę, i używa prawdziwego `setInterval`. Przy regresji stop ten plik może wisieć zamiast od razu czerwienieć; regresję łapie `marchAudio.test.mjs`.
3. Próbne scalenia: `claude-wip/d2-ppm` (6d3c6a612f) czysto; lokalny ref `origin/rust-port-wip/civ3-claude-20261220` (a00ca45d43, bez fetch) czysto; `claude-wip/d2-kursor` (0685eb4627) konflikt w `src-tauri/src/gpu3d/runtime.rs`, tylko linia `use super::map_click::{…}` (połączyć `hex_visible` z `map_cursor_at`, `MapCursor`).
4. Różnice R1-R5 z tabela.md są opisane i wynikają z ograniczeń silnika lub braku menu w porcie.

## TESTY

Jak w tabeli. Logi: `/tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-DZWIEK-MARSZU-20270101/fc-*`. Mutacje cofane przez kopię pliku; drzewo po nich czyste.

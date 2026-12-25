# 20-obrona-r3: R-CLAUDE-R3D-D2-BITWA-MINIMAPA-TEMPO-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-MINIMAPA-TEMPO-20261224 (D2-52 węzeł B, D2-41)
GOAL: w trakcie szturmu gracz widzi w oknie 3D minimapę bitwy z rzędem Tempo jak w web; klik i przeciągnięcie na minimapie przesuwają kamerę bitwy, a przyciski pauzują i zmieniają prędkość.

Gałąź jest scalona z D2-35+56 r4 i z wip, próbne scalenia z oboma są bez konfliktu. Brakujące testy połączeń z D2-63+64 i D2-65+66 są dopisane. Poza rozwiązaniem konfliktu kod produkcyjny się nie zmienił. Gry nie uruchamiałem (zakaz), Windows jest niesprawdzony.

## ZMIANY/COMMIT

| Commit | Treść |
|---|---|
| `3ff76f9f05` | scalenie `--no-ff` `b1d2b1c387` (D2-35+56 r4) |
| `2e22e70f54` | scalenie `--no-ff` lokalnego `origin/rust-port-wip/civ3-claude-20261220` (`d04d36141f`), bez konfliktu |
| `dec5172a26` | testy połączeń |

Ten raport jest w następnym commicie. Zmienione poza scaleniami: `siege_tests.rs`, `testdata/battle-minimap.json` i jego generator, `page.minimap.test.mjs`, `chromium-minimapa.mjs` w katalogu runu.

## ODPOWIEDŹ NA ZARZUT 1: PRZYJMUJĘ

**(1) Scalenie.** Był jeden konflikt, w `runtime.rs`, w funkcji `tick_frame`. Zostały obie strony, w kolejności: kamera bitwy, odczyt paneli minimapy (`runtime.rs:1292-1297`), czas pulsu z D2-35+56 (`:1298-1300`). `map_ui.rs`, `map_ui_tests.rs` i `build_ghost.rs` są identyczne z `b1d2b1c387`, więc trybu budowy nie rozwiązywałem drugi raz.

**(2) Drugi przycisk myszy.** W web słuchacze minimapy nie patrzą na numer przycisku (`battleScene.ts:11835-11875`), a przeglądarka daje `pointerdown` tylko dla pierwszego wciśniętego przycisku i `pointerup` tylko dla ostatniego puszczonego. Port działa tak samo. Brakowało testu, więc fixture ma 10 nowych kroków policzonych kodem pinu:

- drugi przycisk w trakcie przeciągania, puszczenie lewego jako pierwszego, koniec po ostatnim przycisku;
- klik prawym i przeciąganie środkowym;
- klik dwoma przyciskami w tym samym miejscu.

Kroki sprawdzają prawdziwa strona paneli (`page.minimap.test.mjs`, „clicks and drags send what the web would do”) i pętla okna w Rust (`clicks_and_drags_of_the_page_work_like_in_the_web`). Wcześniejsze kroki fixture się nie zmieniły. Numery przycisków potwierdza prawdziwa mysz w Chromium (`chromium-minimapa.mjs:155`): zgodne z web w 3 układach.

**(3) Escape z panelem miasta nad bitwą.** Nowy test `siege_tests.rs:2998` rozgrywa ten sam szturm dwa razy, raz z panelem miasta:

- przecinek zmienia miasto w trakcie przeciągania minimapy;
- Escape zamyka panel w trakcie przeciągania i drugi raz w pauzie;
- Escape bez panelu zostaje w oknie, a spóźniony Escape odesłany z `main` nic nie robi.

Wszystkie stany minimapy, tempo i kamera w 60 klatkach są równe, a zaznaczenie jednostki zostaje. Klawisze idą przez prawdziwe `MapKey::route`; odpowiedź `main` jest w tym teście odtworzona. Prawdziwy `main` sprawdza `main.cityPanel.test.mjs` z D2-65+66.

**(4) Mutacje: 5/5 czerwonych.**

| Mutacja | Czerwone testy |
|---|---|
| strona przyjmuje tylko lewy przycisk | 1 |
| przeciąganie kończy się po puszczeniu lewego | 2 |
| Escape pod bitwą przełącza pauzę | 4, w tym nowy |
| bitwa zatrzymuje klawisze otwartego panelu | 3, w tym nowy |
| Escape pod bitwą kasuje zaznaczenie | 3, w tym nowy |

**(5) Testy nieusunięte.** Porównałem nazwy testów i funkcji z `f87a55aeef`, `b1d2b1c387` i wip z obecnym drzewem. Nie brakuje żadnego testu, który usunęłaby ta gałąź:

- brakujące funkcje Rust to kod produkcyjny lub pomocniczy, zastąpiony w D2-35+56 (`sync_build_mode`, `tick_marks`, `test_build_desk`) i w rundzie 1 (`panels_event`);
- 9 nazw testów JS (`K1`-`K4`, dwie z liczbą 52, `R6-2`, `R6-3`, „aria-label…”) różni się tylko dlatego, że zmienił je sam wip.

Liczba `#[ignore]` w `src-tauri`: 11, tyle co w `f87a55aeef` i `b1d2b1c387`.

## TESTY

| Bramka | Runda 2 | Teraz |
|---|---|---|
| `cargo test --locked --features gpu3d --lib` (1.100.1, bez filtra) | 313 zielonych, 11 pominiętych | 331 zielonych, 0 czerwonych, 11 pominiętych |
| `node --test` (jawna lista) | 765 zielonych, 1 pominięty | 783 zielone, 0 czerwonych, 1 pominięty |

- Kod 0: clippy `-D warnings` z `gpu3d` i bez, `cargo fmt --check`, `tsc --noEmit`, `npm run check`, `typecheck:harness`, `harness:i18n`, `harness:i18n:mutate`, `harness:mapa-duza`, `harness:newgame`, `vite build` poza repo, `git diff --check`.
- `check-new-code-en.mjs --base` wip: kod 0, 0 trafień, 6 ostrzeżeń nieblokujących.
- `bramki-przed-push.mjs --base` wip: kod 0, pięć szybkich bramek zielonych. Z długich nie uruchomiono `bridge-contract-cjs` i `i18n-testy`; zrobi je CI.
- Chromium: 126/126 stanów zgodnych z web, gesty zgodne w 3 układach, różnic 0.
- Pierwszy przebieg testów Rust miał 1 czerwony: mój nowy test wysyłał `SelectUnit` w trakcie bitwy, a silnik to odrzuca. Usunąłem tę zbędną linię i powtórzyłem pełny przebieg.
- `bridge_contract` nie był wymagany: `lib.rs` bez zmian względem wip. Próby okien pod Xvfb nie powtarzałem: `panel_window.rs` i `capabilities` bez zmian od rundy 2.

## BLOKADY

Brak. Uwagi:

1. **Wip przesunął się w trakcie pracy** z `d04d36141f` na `1c2ee2c157` (rejestry i dane silnika). Nie scalałem go ponownie. Próbne scalenie nie ma konfliktu, ale testów na takim drzewie nie uruchamiałem.
2. **Stopka commitów** ma `Claude Opus 5.6` zamiast samego `Claude` z polecenia. Tak każą ustawienia sesji, a polecenie skryptu ich nie zmienia. Final Control rundy 2 uznał to za odstępstwo formalne; wybór stopki należy do właściciela.
3. **Menu kontekstowe:** web nie blokuje go nad minimapą, port też nie. W Chromium prawy przycisk działa jak w web; zachowania menu w prawdziwym oknie Tauri nie sprawdzałem.
4. **Windows:** kompilacja NIESPRAWDZONA; sprawdzi ją `tauri-windows-check.yml`, krok `cargo check --locked --features gpu3d`.

RUNDY: 3/5
NASTĘPNY KROK: Evaluator, potem Final Control; na wip najpierw wchodzi D2-35+56
DEPLOY/PUSH: NIE WYKONANO

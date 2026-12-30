# FINAL CONTROL, runda 2/5

STATUS: PASS-WITH-NOTES (kod bez zarzutów; przed integracją potrzebna kolejna runda scaleniowa)
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-MINIMAPA-TEMPO-20261224
GOAL: w trakcie szturmu gracz widzi w oknie 3D minimapę bitwy z rzędem Tempo jak w web; klik i przeciągnięcie przesuwają kamerę bitwy, przyciski pauzują i zmieniają prędkość.

## Wynik w skrócie

Praca rundy 2 jest poprawna, a wszystkie uruchomione bramki są zielone. Gałąź nie nadaje się jednak do integracji w obecnym stanie: wip poszedł dalej (`e00d89eeac`) i próbne scalenie koliduje w `runtime.rs` i `scene.rs`. Powód to D1-52 (`58b2ae1da2`), które weszło na wip w trakcie rundy. Teza odpowiedzi „scalenie z wip bez konfliktu” była prawdziwa dla wip `09a4dc671c`. Konflikt usuwa dopiero runda 4 tematu D2-35+56, która jest w toku.

## ZMIANY/COMMIT

Stan oceniany: `e53196c7b2`. Merge-base z wip: `09a4dc671c`. Scalenia: `2dc51e912b` (rodzice `1c0b265c67`, `4edaf8e8ef`) i `f89d0f4830` (rodzice `2dc51e912b`, `09a4dc671c`), oba z dwoma rodzicami.
Po scaleniach zmieniły się trzy pliki: `siege_tests.rs`, `page.minimap.test.mjs`, raport Obrony. Wszystkie są na allowliście rundy 2. Pozostałe różnice względem wip to runda 1 i pliki wchodzące scaleniem D2-35+56. `gra/`, `.github/`, `rust-port/` i `battle.rs` bez zmian względem wip.

## Kryteria końca

Pomiary na świeżym worktree stanu `e53196c7b2`. „Lib” = `cargo test --features gpu3d --lib`, 1.100.1: 313 zielonych, 0 czerwonych, 11 pominiętych.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| R1-1 tabela-minimapa.md | odczyt: elementy, dane, akcje, widoczność z web i portem plik:linia; AUTO wyłączone, opisane jako RÓŻNICA. Wyrywkowo web `battleScene.ts:11834-11875` zgodny z tabelą | spełnione |
| R1-2 minimapa jak w web, kilka szerokości, DPI 1 i 2 | `vite build`, potem `chromium-minimapa.mjs`: kod 0, 9 układów po 14/14 stanów, 0 różnic, wynik identyczny z zapisanym. Lib: `the_minimap_shows_what_the_web_draws` zielony | spełnione |
| R1-3 klik, przeciąganie, próg, ograniczenia; liczby z pinu | gesty w Chromium zgodne w 3 układach; fixture wygenerowany od nowa z kodu pinu (`gen-battle-minimap.cjs`): `cmp` kod 0; `clicks_and_drags_of_the_page_work_like_in_the_web` zielony | spełnione |
| R1-4 pauza i prędkość wspólne z P i V, wygląd, krańce | Lib i `node --test` zielone; stany przycisków porównane z web w Chromium | spełnione |
| R1-5 mysz i fokus | przeciąganie poza panelem zgodne w Chromium; testy prostokątów wejścia w Lib zielone. Próba okien Xvfb z rundy 1, bez powtórki: `git diff 1c0b265c67 HEAD -- panel_window.rs capabilities` pusty, dispatch to dopuszcza | spełnione (część okienkowa na dowodzie rundy 1) |
| R1-6 bezpieczeństwo, test odmów | `the_page_of_the_panels_runs_only_its_own_command`, `inputs_of_the_page_are_a_closed_list`, `the_page_of_the_panels_cannot_change_the_map` zielone | spełnione |
| R1-7 dane po zmianie, koszt, znikanie panelu | `perf_battle_panels --ignored`: bez zmiany mediana 1,49 us, p99 2,19; ze zmianą 20,31 us, p99 56,38; 442 wiadomości. `inputs_of_the_page_end_with_the_fight` zielony | spełnione |
| R1-8 szturm → fixture → strona, droga powrotna, czerwień | jak R1-2 i R1-3; własne mutacje niżej. Xvfb jak w R1-5 | spełnione |
| R1-9 testy nieusunięte, nieosłabione | nazwy testów Rust i JS z `1c0b265c67`, `4edaf8e8ef` i `09a4dc671c` porównane z HEAD: żaden test tematu nie zniknął (trzy nazwy z `tools/` zmienił sam wip, brakujące `panels_event` to funkcja produkcyjna). Liczba `#[ignore]` zgodna z sumą stron | spełnione |
| R2-1 scalenia `--no-ff`, konflikt z testami obu stron | `git show --remerge-diff`: jedyny konflikt w komentarzu `siege_tests.rs`, oba bloki testów zachowane | spełnione |
| R2-2 panel miasta nad bitwą nie zmienia minimapy | `the_city_panel_over_a_storm_does_not_change_the_minimap` zielony, po mutacji czerwony | spełnione |
| R2-2 mapUi z battle-panels odrzucone | `the_page_of_the_panels_cannot_change_the_map` zielony, po zdjęciu obu zabezpieczeń czerwony | spełnione |
| R2-2 nowa gra i wczytanie w trakcie przeciągania | `another_game_during_a_drag_of_the_minimap_ends_the_drag` i test strony zielone, po mutacjach czerwone | spełnione |
| R2-3 komplet bramek | sekcja TESTY: wszystkie kod 0 | spełnione |
| R2-3 check-new-code-en z bazą wip | baza `09a4dc671c` i aktualny wip: kod 0, 0 trafień, 6 ostrzeżeń nieblokujących | spełnione |
| **R2 próbne scalenie z wip bez konfliktu** | `git merge-tree --write-tree HEAD <wip>`: `09a4dc671c`, `9914d5fb4c`, `9f3e4ec312` bez konfliktu; `58b2ae1da2` i aktualny `e00d89eeac` **konflikt** w `runtime.rs` i `scene.rs` | **niespełnione na aktualnym wip** |
| **Stopka commita bez nazwy modelu** | `git log` po stopkach: nazwa modelu w `2dc51e912b`, `f89d0f4830`, `34d32d5851`, `c14525c216`, `e53196c7b2` oraz w scalonych `4edaf8e8ef`, `5e4c3c5a2c` | **niespełnione** (formalne) |

Niemierzalne tutaj: kompilacja Windows, NIESPRAWDZONE. Sprawdzi ją `tauri-windows-check.yml`, krok `cargo check --locked --features gpu3d` (:105). Pulpit gracza i Windows na żywo: poza zakresem środowiska.

## TESTY

- Rust: Lib jak wyżej; clippy `--all-targets -D warnings` z gpu3d i bez: kod 0; `cargo fmt --check`: kod 0.
- Front: `node --test`: 765 zielonych, 0 czerwonych, 1 pominięty; `tsc`, `check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`, `vite build`: kod 0.
- `git diff --check`: kod 0. `bramki-przed-push.mjs`: kod 0; szybkie bramki zielone, długie i tylko-CI nieuruchomione przez to narzędzie.
- `bridge_contract` nieuruchomiony: temat nie zmienia `lib.rs`.

Własne mutacje (pliki przywrócone):

| Mutacja | Wynik |
|---|---|
| `PanelInbox::accept` przyjmuje każdy numer bitwy | czerwone 2 testy, w tym nowy |
| `runtime.rs`: strzałka panelu miasta trafia też do bitwy | czerwone 2 testy, w tym nowy |
| `parse_input` bez kontroli nadawcy i bez reguły „mapUi tylko z main” | czerwony nowy test |
| `parse_input` tylko bez kontroli nadawcy | zielone: łapie to druga kontrola w tej samej funkcji, więc to nie luka |
| `page.ts` bez `minimap.reset()` | czerwone 2 testy, w tym nowy |

## Orzeczenie per zarzut

1. **NAPRAW** (tylko scalenie; nie kod ani testy).
   - Część (1), scalenia i konflikt `siege_tests.rs`: wykonana i potwierdzona.
   - Część (2), testy połączeń: wykonana i potwierdzona mutacjami.
   - Część (3), bramki, KOD-EN, zachowanie testów: potwierdzona. Wszystkie liczby z odpowiedzi się zgadzają.
   - Zostaje próbne scalenie z aktualnym wip. Obie strony wprowadzają własny tryb budowy: `map_ui::BuildMode` (D2-35+56) i `build_ghost::BuildMode` z `BuildDesk` (D1-52). To wymaga decyzji w kodzie, a nie samego połączenia linii. Robi to już D2-35+56 r4 (`908bb92af8`, „jedno źródło trybu budowy”), więc ten temat nie powinien rozwiązywać tego drugi raz.
   - Dodatkowo `claude-wip/d2-mapa-ui` nie zawiera już `4edaf8e8ef`. Historia gałęzi została zapisana od nowa z inną stopką (odpowiednik: `0c30d19c88`). Próbne scalenie HEAD z tą gałęzią daje przez to konflikty add/add w `map_ui.rs`, `map_ui_tests.rs`, `mapUiState.ts` i `map-ui.json` oraz konflikty treści w `runtime.rs`, `scene.rs` i `siege_tests.rs`.

BLOKADY: integracja czeka na D2-35+56 r4 (Final Control i wejście na wip).
RUNDY: 2/5
NASTĘPNY KROK: po wejściu D2-35+56 r4 na wip runda 3: scalenie z wip, komplet bramek, próbne scalenie bez konfliktu.
DEPLOY/PUSH: NIE WYKONANO

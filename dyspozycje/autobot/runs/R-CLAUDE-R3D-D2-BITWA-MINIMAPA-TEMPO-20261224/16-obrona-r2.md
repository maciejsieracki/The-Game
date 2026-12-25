# 16-obrona-r2: R-CLAUDE-R3D-D2-BITWA-MINIMAPA-TEMPO-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-MINIMAPA-TEMPO-20261224 (D2-52 węzeł B, D2-41)
GOAL: w trakcie szturmu gracz widzi w oknie 3D minimapę bitwy z rzędem Tempo jak w web; klik i przeciągnięcie na minimapie przesuwają kamerę bitwy, a przyciski pauzują i zmieniają prędkość.

Gałąź jest scalona z D2-35+56 i z wip, a połączenia obu tematów mają testy. Kodu produkcyjnego nie trzeba było poprawiać. Samej gry nie uruchamiałem (zakaz), Windows jest niesprawdzony.

## ZMIANY/COMMIT

| Commit | Treść |
|---|---|
| `2dc51e912b` | scalenie `--no-ff` `4edaf8e8ef` (D2-35+56) |
| `f89d0f4830` | scalenie `--no-ff` lokalnego `origin/rust-port-wip/civ3-claude-20261220` (`09a4dc671c`), bez konfliktów |
| `34d32d5851`, `c14525c216` | testy połączeń |

Ten raport jest w następnym commicie. Własne zmiany poza scaleniami: `src-tauri/src/gpu3d/siege_tests.rs` i `src-tauri/frontend-v2/src/battlePanels/page.minimap.test.mjs`.

## ODPOWIEDŹ NA ZARZUT 1: PRZYJMUJĘ

**(1) Scalenie.** Jedyny konflikt był w `siege_tests.rs`: obie gałęzie dopisały testy w tym samym miejscu. Zostały testy obu stron. Porównanie nazw testów Rust z `1c0b265c67`, `4edaf8e8ef` i `09a4dc671c`: żadnego nie brakuje.

**(2) Testy połączeń.**

| Zachowanie | Test | Co sprawdza |
|---|---|---|
| panel miasta nad bitwą | `siege_tests.rs:2913` | Ten sam szturm rozegrany dwa razy, raz z panelem miasta: otwarcie, strzałka, zmiana miasta, odświeżenie gry i zamknięcie, częściowo podczas przeciągania minimapy. Wszystkie stany minimapy i kamera w 60 klatkach są równe. |
| `mapUi` z okna `battle-panels` | `siege_tests.rs:2978` | Odmowa w obu komendach: `gpu3d_input` (przed komendą i w niej) oraz `battle_panels` (sam stan, jako wejście i doklejony do pauzy). Mapa bez zmian; ten sam stan z `main` ją zmienia. |
| nowa gra i wczytanie w trakcie przeciągania | `siege_tests.rs:3014` | Panel znika, reszta przeciągania jest odrzucana, mapa stoi. Szturm w nowej grze zaczyna z własną kamerą i czeka na nowe naciśnięcie. |
| to samo po stronie strony paneli | `page.minimap.test.mjs:212` | Odmowa z Rust jest obsłużona. Stare przeciąganie nie przechodzi do następnej bitwy, a nowe działa. |

Mutacje: 6/6 czerwonych.

- Rust: strzałka panelu przepuszczona do bitwy, `mapUi` przyjęty z okna paneli, skrzynka wejść otwarta po końcu, niesprawdzany numer bitwy.
- Strona: brak kasowania przeciągania, połknięty błąd odmowy.
- Pierwsza z nich była najpierw zielona, bo test naciskał i puszczał strzałkę w jednej klatce. Poprawiłem test (`c14525c216`) i mutacja jest czerwona.

**(3) Bramki.** Wyniki niżej; KOD-EN kod 0.

## TESTY

| Bramka | Runda 1 | Teraz |
|---|---|---|
| `cargo test --locked --features gpu3d --lib` (1.100.1, bez filtra) | 293 zielone, 9 pominiętych | 313 zielonych, 0 czerwonych, 11 pominiętych |
| `node --test` (jawna lista) | 740 zielonych, 1 pominięty | 765 zielonych, 0 czerwonych, 1 pominięty |

Dwa dodatkowe pominięte testy Rust przyszły ze scaleniem; moje testy nie są pomijane.

- Kod 0: clippy `-D warnings` z `gpu3d` i bez, `cargo fmt --check`, `tsc --noEmit`, `npm run check`, `typecheck`, `typecheck:harness`, `harness:i18n`, `harness:i18n:mutate`, `harness:mapa-duza`, `harness:newgame`, `vite build` poza repo, `git diff --check`.
- `check-new-code-en.mjs --base` wip: kod 0, 0 trafień, 6 ostrzeżeń.
- `tools/bramki-przed-push.mjs --base` wip: kod 0, pięć szybkich bramek zielonych. `bridge-contract-cjs` i `i18n-testy`: NIE URUCHOMIONO, zrobi CI.
- Chromium (`chromium-minimapa.mjs`) na scalonym drzewie: 126/126 stanów zgodnych z web, gesty w 3 układach zgodne, różnic 0.
- `bridge_contract` nie był wymagany: `lib.rs` bez zmian względem rundy 1 i wip.
- Próby okien pod Xvfb nie powtarzałem: scalenie nie zmienia `panel_window.rs` (dispatch na to pozwala).

## BLOKADY

Brak. Uwagi:

1. **Wip przesunął się w trakcie pracy** na `9914d5fb4c`. Nie scalałem go ponownie; próbne scalenie nie ma konfliktu.
2. **Testy narzędzi z wip.** Trzech nazw testów w `tools/` z rundy 1 lub z D2-35+56 nie ma już w drzewie (`K6`, `B4`, „map: every gate is used…”). Zmienił je sam wip (D5, `9a707c9b88`), nie rozwiązanie konfliktu; następcy o tych samych oznaczeniach istnieją.
3. **Windows:** kompilacja NIESPRAWDZONA; sprawdzi ją `tauri-windows-check.yml`, krok `cargo check --locked --features gpu3d`.
4. **Stopka commitów** ma `Claude Opus 5.6` zamiast samego `Claude` z polecenia, tak jak w rundzie 1. Tego wiersza wymagają ustawienia sesji, które może zmienić tylko użytkownik.

RUNDY: 2/5
NASTĘPNY KROK: Evaluator, potem Final Control
DEPLOY/PUSH: NIE WYKONANO

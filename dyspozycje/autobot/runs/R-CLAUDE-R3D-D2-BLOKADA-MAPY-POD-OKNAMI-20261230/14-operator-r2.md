# Raport Operatora, runda 2 — R-CLAUDE-R3D-D2-BLOKADA-MAPY-POD-OKNAMI-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BLOKADA-MAPY-POD-OKNAMI-20261230 (D2-78)
GOAL: otwarte okna zatrzymują w oknie 3D najazd, kursor i przesuwanie krawędzią dokładnie w tych stanach co w web (pin `07d2fbd72`), a po zamknięciu wszystko wraca.

## Ustalenie 1 Final Control — naprawione

`tabela-blokady.md`, wiersz "Pre-bitwa", kolumna "Web blokuje":

- było: najazd tak / kursor tak / edge-pan tak / kółko nakładka / klik nakładka;
- jest: najazd tak / kursor tak / edge-pan tak / kółko nie / klik nie (poza obszarem trzech paneli).

Sprawdzone w web (`git show 07d2fbd72:...`):

| Fakt | Miejsce |
|---|---|
| `.pb-map-scrim` i `.pb-overlay` mają `pointer-events:none` | `gra/src/ui/preBattle.ts:433-439` |
| Zdarzenia łapią `.pb-cmd`, `.pb-roster`, `.pb-deploy` | `ui/preBattle.ts:445`, `:471`, `:506` |
| `blockWheelAt` to tylko panel miasta | `gra/src/main.ts:2214` |
| `mouseup` mapy nie sprawdza `isPreBattleOpen` | `main.ts:32352` i dalej (w całym zakresie 32352-32720 brak wywołania) |
| Najazd i kursor zatrzymuje `isWorldMapUnitMode` | `main.ts:6735`, `:32261`, `:32289` |
| Edge-pan zatrzymuje `edgePanActive` (nasłuch na `window`, więc nie zależy od nakładki) | `main.ts:2219`, `gra/src/render/camera.ts:227`, `:251-252` |

Zachowanie portu bez zmian: okna przed bitwą w porcie nie ma. Przy D2-51 nie należy blokować kółka ani kliku poza panelami.

Dla porównania zajrzałem też w wiersze z tym samym słowem "nakładka": łączenie, wybór i podział armii oraz podsumowanie po bitwie mają w web pełnoekranowe warstwy bez `pointer-events:none` na warstwie głównej, więc zostają bez zmian.

## ZMIANY/COMMIT

- Poprawka: `5f2288c7f447a99d5f9fd2a4e09e602f84d07bc4`, jedna linia w `tabela-blokady.md`.
- Ten raport w osobnym, następnym commicie.
- Kod bez zmian: `git diff --stat af95042986 5f2288c7f4` pokazuje tylko `tabela-blokady.md`.
- Raporty `11-evaluator-r1.md` i `13-final-control-r1.md` leżą w worktree nieśledzone. Nie dodawałem ich (to wytwory innych ról).

## TESTY (na `5f2288c7f4`)

| Bramka | Wynik |
|---|---|
| `git diff --check 0023b7f57f HEAD` | 0 |
| `check-new-code-en --base 0023b7f57f` | 0 trafień, kod 0 |
| `node tools/bramki-przed-push.mjs --base 0023b7f57f` | kod 0; szybkie zielone (`git-diff-check`, `i18n-kod-en`, `frontend-v2-szybkie`, `frontend-v2-newgame-rust-path`, `frontend-ci-sciezki-testy`, `testdata-gen-testy`), 0 czerwonych |
| `cargo test`, `clippy`, `fmt` | pominięte: od stanu ocenionego przez Final Control zmienił się tylko dokument (tam 400 testów zielonych, 0 czerwonych, 13 pominiętych; clippy i fmt kod 0) |

Długich i tylko-CI bramek skrypt nie uruchomił (NIESPRAWDZONE w tej rundzie).

## Próbne scalenia (`git merge-tree`, bez zapisu, HEAD `5f2288c7f4`)

| Z | Wynik |
|---|---|
| `origin/rust-port-wip/claude-d2-pixelratio-fc` `d41fbb2289` | czyste |
| `origin/rust-port-wip/claude-d2-esc-nakladki-fc` `2bc8bf483e` | czyste |
| `claude-wip/d2-podpowiedzi` `51c593cea3` | konflikt w `src-tauri/src/gpu3d/mod.rs`: obie strony dodają moduł, zostawić oba (`mod map_block_tests;` z `#[cfg(test)]` i `pub mod hint;`) |
| `claude-wip/d2-pixelratio`, `claude-wip/d2-esc-nakladki` | brak gałęzi lokalnych (sprawdzone odpowiedniki z `origin` wyżej) |

## Uwagi

- Natywne okno i Windows: NIE_ZMIERZONO.
- Edge-pan w oknie 3D to nowe, widoczne dla gracza zachowanie (parytet z web, `main.ts:2219`); warto nazwać je w opisie paczki.

BLOKADY: brak
RUNDY: 2/10
NASTĘPNY KROK: Evaluator, potem Final Control
DEPLOY/PUSH: NIE WYKONANO

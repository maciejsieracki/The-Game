STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-EKRAN-DPR-20261231 (D1 RENDERER, poz. 63 EKRAN-SKALOWANIE-DPR)
GOAL: przy skalowaniu ekranu 1,25, 1,5 i 2 obraz portu ma te same rozmiary linii, etykiet i ikon co web i pilnuje tego stała kontrola.

# Operator, runda 3 (scalenie bazy partii 2)

## Wynik w skrócie

Baza `origin/rust-port-wip/claude-orch-partia2-wip` @ `514eb8103` jest scalona, konflikty rozwiązane z zachowaniem obu stron. `run.sh all` medium i high ma rc 0. Klatki wszystkich 101 scen bazy są identyczne bajtowo z bazą. Progi bez zmian.

Jedna bramka szybka jest czerwona: `rust-testy-po-lint` (`rust-engine.yml`). Ten sam wynik daje sama baza, a temat nie dotyka tego pliku.

Runda była przerwana restartem sesji. Po wznowieniu nie scalałem drugi raz (commit już był) i powtórzyłem to, czego logi nie potwierdzały.

## ZMIANY/COMMIT

- `01be03e5d5f77c022c0409b7556af1b2b09ab51c`: scalenie `514eb8103` do `3346c9990`.
- `efdf527260c00d5b992cb6c44f3a806f1ed8d827` (końcowy): tylko `web_compare/README.md`, 5 numerów linii `src-tauri` w sekcji "Difference in the window". Baza zmieniła `gpu3d/scene.rs` i `mod.rs`, więc stare numery wskazywały inne miejsca.

Konflikty w scaleniu:

| Plik | Rozwiązanie |
|---|---|
| `rust-renderer.yml` | lista high: sceny bazy, potem `hidpi_*` na końcu; 104 scen w komentarzu i nazwie kroku; oba komentarze |
| `tests/gpu_web_compare.rs` | moduły `hidpi` i `large_maps` / `large_map_fixture`; `SCENES` = lista bazy + 3 `hidpi_*` |
| `web_compare/README.md` | sekcje bazy, potem "Display scale"; liczniki 104 |
| `render-web.mjs` | `deviceScaleFactor: scene.hidpi?.scale ?? scene.dpr ?? 1`, obsługa logów `hidpi web:` |
| `run.sh` | komentarze o `WEB_COMPARE_ZOOM` i `_HIDPI`; `ROI_SCENES` = lista bazy + 3 `hidpi_*` |

`SCENES` i `ROI_SCENES` różnią się od bazy wyłącznie trzema scenami `hidpi_*` na końcu (sprawdzone `diff`). `run.sh --list-scenes` 104, `--list-roi-scenes` 101.

Różnica wobec bazy to pliki tematu: workflow, testy, `web_compare` i raporty `00`-`17`. Własnych zmian poza allowlistą nie ma.

## TESTY

Kod od `01be03e5d` się nie zmienił (`efdf52726` to sam README). Wiersze oznaczone [A] pochodzą z logów przerwanego przebiegu na `01be03e5d`, pozostałe z przebiegu po wznowieniu.

| Kontrola | Wynik |
|---|---|
| renderer `cargo test` bez cech, `--test-threads=1` [A] | 869 passed, 0 failed, 2 ignored |
| renderer `cargo test --features gpu`, `REQUIRE_GPU=1` | 1020 passed, 0 failed, 3 ignored, 135 binariów, 0 pominięć GPU |
| renderer clippy 1.100.1 `-D warnings`, bez cech i `gpu` [A] | czysto |
| `cargo fmt --check`: renderer, `src-tauri`, client | rc 0 |
| `cargo +1.88 check --all-targets`, bez cech i `gpu` | rc 0 |
| `src-tauri` clippy `--features gpu3d` [A] | czysto |
| `src-tauri` test `--lib --features gpu3d`, `REQUIRE_GPU=1` [A] | 418 passed, 0 failed, 14 ignored, 0 pominięć GPU |
| `rust-port/client` `cargo test` [A] | 293 passed, 0 failed |
| `run.sh all` medium | rc 0, 104/104 (baza 101/101) |
| `run.sh all` high | rc 0, 104/104 (baza 101/101) |
| `actionlint` na `rust-renderer.yml` | rc 0 |
| `check-web-compare-high.mjs` | rc 0, 104/104, 0 wyjątków |
| `check-new-code-en.mjs --base 514eb8103` | 0 trafień |
| `git diff --check 514eb8103 HEAD` | rc 0 |
| `bramki-przed-push.mjs --plan` i szybkie (na `01be03e5d`) | 20 zielonych, 1 czerwona (`rust-testy-po-lint`), wynik ogólny CZERWONA |

### Identyczność bajtowa z bazą `514eb8103`

Oba przebiegi od zera, osobne `CARGO_TARGET_DIR`, baza w osobnym worktree (po pomiarze usunięty). `cmp` dla 101 scen bazy:

| Plik | medium | high |
|---|---|---|
| `rust.png`, `web.png`, `map.json`, `scene.json` | 101/101 identyczne | 101/101 identyczne |
| `rust_lit.png`, `rust_dark.png` (sceny z warstwą) | 3/3 | 19/19 |

Po stronie HEAD dochodzą tylko `hidpi_quarter`, `hidpi_half`, `hidpi_double`.

### Sceny `hidpi_*` na scalonym stanie

| Scena | Obie klatki | medium: SSIM całości / najgorsze ROI | high: SSIM całości / najgorsze ROI |
|---|---|---|---|
| quarter (1,25) | 800x500 | 0,9929 / 0,9336 `line:12#1` | 0,9901 / 0,9337 `line:7#0` |
| half (1,5) | 960x600 | 0,9906 / 0,9634 `stack:101` | 0,9912 / 0,9329 `line:7#0` |
| double (2) | 1280x800 | 0,9936 / 0,9082 `line:7#0` | 0,9916 / 0,9372 `line:7#0` |

W każdej scenie 17 ROI, wszystkie PASS. Log strony: "90 buffer sizes and 18 badge tables equal", płótna 218x60/205x60, 261x72/246x72, 348x96/328x96. Obejrzałem `web.png` i `rust.png` sceny `hidpi_double` (medium): układ, plakietki, linie i ikony bez widocznych różnic.

### Negatywy, medium [A]

| `WEB_COMPARE_HIDPI` | `run.sh` | ręczne porównanie z dobrą klatką weba |
|---|---|---|
| `canvas` | 3 sceny FAIL | 2/17 ROI (`name@7`, `name@12`) w każdej scenie |
| `frame` | 3 sceny FAIL | 16/17 ROI |
| `no-lines` | 3 sceny FAIL | 4/17 ROI (wszystkie `line:*`) |

Negatywów high na scalonym stanie nie powtarzałem.

### Czas

Lokalnie, 4 rdzenie, baza i HEAD równolegle, z budowaniem od zera, przy obcych procesach na maszynie: medium 1232 s wobec 1297 s (+65 s), high 1165 s wobec 1221 s (+56 s). README podaje około +27 s i +35 s z pomiaru przy zbudowanym crate. Na runnerze CI czas nie jest zmierzony.

## Uwagi

1. `rust-testy-po-lint`: 6 naruszeń w `.github/workflows/rust-engine.yml`, kroki "Slow engine targets" (`linux` i `windows`, `if:` z `always()`). Uruchomione na plikach z `514eb8103` daje to samo (rc 1). Plik poza allowlistą. Wymaga poprawki w bazie partii 2 przed pushem.
2. NIE SPRAWDZONE w `bramki-przed-push.mjs`: `i18n-kod-en` (nie ustala strony wip scalenia; zamiast tego `check-new-code-en.mjs --base 514eb8103`, 0 trafień), `actionlint` i `shellcheck` (brak w PATH; `actionlint` uruchomiłem osobno, bez shellcheck), dwie bramki `frontend-v2` (brak `node_modules`; temat nie zmienia frontendu). `--pelne` nie uruchamiałem: temat nie zmienia `rust-port/client`, przyszedł tylko ze scaleniem, a jego testy są powyżej.
3. Okno `src-tauri` nadal maluje płótna plakietek miast w skali 1 (po scaleniu `scene.rs:415` i `:656`). Potrzebny osobny temat.

BLOKADY: brak dla tematu (czerwona bramka z bazy w uwadze 1).
RUNDY: 3/10.
NASTĘPNY KROK: Evaluator, potem Final Control i integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO.

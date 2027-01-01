# FINAL CONTROL R-CLAUDE-R3D-D1-EKRAN-DPR-20261231, runda 3

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-EKRAN-DPR-20261231 (D1 RENDERER, poz. 63 EKRAN-SKALOWANIE-DPR)
GOAL: przy skalowaniu ekranu 1,25, 1,5 i 2 obraz portu ma te same rozmiary linii, etykiet i ikon co web i pilnuje tego stała kontrola.

## Werdykt

Wszystkie pięć kryteriów końca jest spełnionych na stanie `efdf527260c00d5b992cb6c44f3a806f1ed8d827`. Uwagi nie wymagają poprawki przed integracją (`defenseNeeded=false`).

Zarzuty: brak, więc nie ma rozstrzygnięć per numer. Odpowiedzi: brak.

## ZMIANY/COMMIT

- Stan: `efdf527260c00d5b992cb6c44f3a806f1ed8d827` (`claude-wip/d1-ekran-dpr`).
- `git merge-base efdf527 514eb8103` = `514eb8103` (scalona baza partii 2). `git merge-base efdf527 311ac2a5c` = `311ac2a5c` (baza z dispatchu).
- `git diff --name-status 514eb8103..efdf527`: `.github/workflows/rust-renderer.yml`, `rust-port/renderer/tests/gpu_web_compare.rs`, `tests/gpu_web_compare/hidpi.rs` (nowy), `tools/web_compare/{README.md,entry.ts,render-web.mjs,run.sh}` i raporty tematu. Zakres mieści się w allowliście.
- `rust-port/renderer/src/**`, `compare.mjs` (progi), `gra/` i `src-tauri` bez zmian.
- Ja nic nie commitowałem ani nie poprawiałem.

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1. Sceny porównane z webem przy 1,25 / 1,5 / 2, `run.sh` medium i high rc 0, progi bez zmian, ROI na linię, etykietę i ikonę | `run.sh` dla `hidpi_quarter hidpi_half hidpi_double`: medium rc=0, high rc=0, po 17 ROI na scenę (4 linie, badge/plate/yield/name, stack/starving/gold/worker/medal). Medium MAE 0,14-0,18, SSIM 0,9906-0,9937, najgorsze ROI 0,9082 (`line:7#0`, hidpi_double). High MAE 0,36-0,51, SSIM 0,9901-0,9917, najgorsze ROI 0,9329 (`line:7#0`, hidpi_half). `compare.mjs` nie ma go w diffie. Liczby zgodne z komentarzem w yml | spełnione |
| K2. Test danych: cel renderowania i płótna etykiet zgodne z webem dla każdej skali, także z limitem `pixelRatioMax` | Log strony dla każdej sceny: `devicePixelRatio` 1.25/1.5/2, bufor 800x500 / 960x600 / 1280x800, płótna 218x60 i 205x60 / 261x72 i 246x72 / 348x96 i 328x96, `90 buffer sizes and 18 badge tables equal`. Przy dpr 3 i limicie 2 bufor 1280x800 (low 640x400). Mutacja ignorująca `pixelRatioMax` jest czerwona: `buffer dpr 3 medium level 0 web 1280x800 rust 1920x1200` | spełnione |
| K3. Negatywy czerwone: skala zignorowana po stronie portu | `WEB_COMPARE_HIDPI=canvas\|frame\|no-lines`, 3 sceny, medium i high: wszystkie 6 przebiegów rc=1. `canvas` i `frame` padają na porównaniu rozmiarów, `no-lines` na ROI linii. Ręczne `compare.mjs` z dobrą klatką weba: `canvas` pada na `name@12`, `name@7`; `frame` na większości lub wszystkich ROI. Mutacje produkcyjnego kodu niżej też czerwone | spełnione |
| K4. Różnice naprawione w rendererze z pomiarem przed i po; różnice w `src-tauri` opisane z dokładnym miejscem | Sceny przechodzą przy niezmienionym `renderer/src`, więc w rendererze nie ma różnicy do naprawy i pomiar na tym stanie jest zarazem pomiarem bazy. README opisuje okno: `scene.rs:415`, `:656`, `:1651`, `mod.rs:912`, `runtime.rs:285-306`, `stat_chips.rs:137`, `keys.rs:181`. Sprawdziłem każdy numer linii na efdf527: wskazują opisany kod. Odwołania do weba (`scene.ts:1630`, `:3243`, `zoomLod.ts:117-120`, `cityMapStatChip.ts:149-152`, `:183-185`, `:847-849`, `:962-1012`) zgodne z pinem | spełnione |
| K5. Sceny przy skali 1 bajtowo identyczne z bazą; czas CI podany | Klatki Rust wszystkich 101 dotychczasowych scen z `514eb8103` i z efdf527, medium i high: `compared=202 differ=0` (`cmp`). Pełne `run.sh all` na efdf527: medium 104/104 PASS rc=0 (752 s), high 104/104 PASS rc=0 (951 s). README podaje około +27 s medium i +35 s high; zgodne rzędem z moim pomiarem (około 7 i 9 s na scenę) | spełnione |

Reguła przeciw samooszukiwaniu: rozmiary obu klatek odczytane z nagłówków PNG to 800x500, 960x600 i 1280x800 po stronie weba i Rust. Obejrzałem `web.png` i `rust.png` (hidpi_double medium i hidpi_quarter high): układ, plakietki, tabliczki, ikony i obrysy miast się pokrywają.

### Czego nie dało się zmierzyć

- Czas na runnerze CI: brak pusha, czas tylko lokalny.
- Zachowanie natywnego okna przy skali różnej od 1: zakaz uruchamiania aplikacji. Opis w README pochodzi z czytania kodu.
- "NAJPIERW" (a) i (b) (tabela miejsc i pomiar przed zmianą): to treść raportu Operatora, którego katalogu nie czytam. Nie jest to kryterium końca. `git grep devicePixelRatio` w `gra/src/render` daje tylko `scene.ts`, `zoomLod.ts` i `cityMapStatChip.ts`, i wszystkie trzy są pokryte.

## Mutacje własne (kod produkcyjny portu lub harness, cofnięte z kopii)

| Mutacja | Wynik |
|---|---|
| `zoom_pixel_ratio` przycina dpr do 1 | czerwono; najpierw na asercji marginesu krawędzi tabliczki (`hidpi.rs:469`, 0,0205 px) |
| to samo z wyłączoną tą asercją | czerwono przez porównanie rozmiarów: `drawing buffer web 960x600 rust 640x400` |
| `effective_pixel_ratio` pomija `pixelRatioMax` | czerwono (tabela buforów, dpr 3) |
| `badge_pixel_ratio` zawsze 1 | czerwono: `badge 7 web 218x60 rust 174x48` |
| usunięty `BADGE_MAX_TOTAL_SCALE` | czerwono: `dpr 1.5 dist 3 web 696x192 rust 783x216` |
| bez trzymania szerokości linii (high) | czerwono na hidpi_double, ROI linii SSIM 0,78-0,87 (zgodne z README) |
| `TARGET_DZ = 0` bez asercji | czerwono: `plate:101` SSIM 0,6237 (zgodne z README, 0,62) |

## TESTY

- `cargo test --locked -- --test-threads=1`: rc=0, 869 passed, 0 failed, 2 ignored.
- `cargo test --locked --features gpu -- --test-threads=1`: rc=0, 1020 passed, 0 failed, 3 ignored.
- `cargo +1.100.1 clippy --all-targets -- -D warnings` bez cech i z `gpu`: rc=0. `fmt --check`: rc=0. `cargo +1.88 check --all-targets --features gpu`: rc=0.
- `actionlint` rc=0, `check-web-compare-high.mjs` rc=0 (104/104), `git diff --check` rc=0, kontrola KOD-EN 0 trafień.
- Testy node strażników (`web-compare-*`, `cargo-locked-check`, `msrv-spojnosc`, `rust-lint-coverage`, `ignorowane-testy`, `check-web-compare-high`): rc=0.
- `frontend-v2`: `typecheck`, `typecheck:harness`, `check`, `harness:i18n`, `harness:i18n:mutate` rc=0; `check-frontend-ci-paths.test.mjs` 11/0.
- Nie uruchomione: `src-tauri --features gpu3d`, `rust-port/client` (`renderer/src` bez zmian), `bridge-contract-cjs`, długie testy node `frontend-v2` i `newgame-rust-path` (zmiana ich nie dotyka).
- Czerwone, ale zastane i spoza tematu:
  - `rust-testy-po-lint` (test i skrypt) rc=1: `rust-engine.yml`, krok "Slow engine targets". Tak samo na bazie `514eb8103` i na drzewie po scaleniu z obecnym `origin/rust-port-wip/civ3-claude-20261220`.
  - `shellcheck-sledzone.sh` (shellcheck 0.12.0) rc=1: SC2337 w `.github/scripts/apt-install.sh:33`, identyczne znaleziska na bazie.

## Uwagi (bez poprawki w tym temacie)

1. Cel użytkowy w samym oknie nie jest jeszcze domknięty: `src-tauri` maluje plakietki miast w skali 1 przy każdej skali ekranu, więc przy 1,25-2 są rozmyte. To poza allowlistą i jest opisane zgodnie z K4. Web daje gotowe rozwiązanie (mnożnik `devicePixelRatio` przycięty do 1..3), więc nie trzeba decyzji właściciela. Potrzebny osobny temat z allowlistą `src-tauri`; w nim także domniemana różnica 1 px w `render_target_size`.
2. Scalenie z obecnym wip przechodzi bez konfliktów, a strażnik listy high na scalonym drzewie ma rc=0 (104/104). Po scaleniu odwołanie README `gpu3d/mod.rs:912` przesunie się na `:942` (zmiany wip, nie tematu). Można je poprawić przy integracji.
3. Gałąź stoi na `514eb8103` (`origin/rust-port-wip/claude-orch-partia2-wip`), którego obecny wip jeszcze nie zawiera. Kolejność integracji należy do orkiestratora.
4. Dwa zastane czerwone strażniki z sekcji TESTY warto zarejestrować osobno.

## BLOKADY

Brak.

## RUNDY

3/10.

## NASTĘPNY KROK

Integracja przez orkiestratora, potem osobny temat okna (`src-tauri`): skala ekranu dla plakietek i rozmiar bufora.

## DEPLOY/PUSH: NIE WYKONANO

Sprzątanie: usunąłem worktree Final Control i bazy, `wt-dpr/.target` oraz bundle weba. Logi i wyniki porównań zostały w `/tmp/claude-0/s/218333677448/scratchpad/fc-dpr3/`.

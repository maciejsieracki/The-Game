# tools/ — lokalne bramki

Ten katalog zawiera skrypty pomocnicze repo. Dwa z nich uruchamiają lokalnie
bramki, które w CI robią workflowy z `.github/workflows/`:

| Skrypt | Co robi | Kiedy |
|---|---|---|
| `tools/bramki-przed-push.mjs` | Wybiera bramki z mapy `tools/bramki-przed-push.map.json` wg plików zmienionych względem bazy (domyślnie `origin/rust-port-wip/civ3-claude-20261220`), uruchamia szybkie, dlugie i tylko-CI pokazuje jako NIE URUCHOMIONO. | Przed `git push`. |
| `tools/bramki-dlugie.mjs` | Uruchamia wszystkie dlugie bramki mapy (`szybka: false`) albo wybrane (`--tylko`, `--bramka`), z czasem real i CPU. | Gdy potrzebny pełny pomiar, np. przed wystawieniem zmiany w silniku. |

Najważniejsze opcje `bramki-przed-push.mjs`:

- `--plan` — tylko plan (które bramki i dlaczego), nic nie uruchamia.
- `--pelne` — dodatkowo dlugie bramki wybrane przez pliki.
- `--wszystkie` — każda bramka z mapy, także nie wybrana przez pliki; `--bez-dlugich` pomija dlugie jawnie (wynik nigdy nie jest zielony).
- Kody wyjścia: `0` zielono, `1` czerwona bramka, `2` bramka nie sprawdzona albo pominięta (nie jest zielone).

Bramki, których wynik nie jest zielonym zestawem pełnym, są wypisywane jako
`NIE URUCHOMIONO` albo `NIE SPRAWDZONO` i nigdy jako zielone.

## Mapa bramek

`tools/bramki-przed-push.map.json` ma trzy sekcje: `bramki` (polecenia, katalog,
narzędzia, `szybka`), `reguly` (wzorce plików -> bramki), `crate` (bramki crate'ów
Cargo, także zależne przez `path =`) oraz `workflowy` (dla każdego workflow:
lokalne bramki, rozbieżności z CI z powodem i tekst `tylkoCI` dla części, której
lokalnie nie da się zrobić).

Testy mapy (`node --test tools/bramki-przed-push.test.mjs`) sprawdzają, że:

- każdy workflow ma wpis, a każdy wpis ma istniejący workflow;
- każde polecenie `cargo`, `node` i `actionlint` z workflowu z lokalnymi bramkami
  jest jedną z jego bramek albo udokumentowaną rozbieżnością (nowy krok CI bez
  odpowiednika czerwieni test; patrz test `K2 tools-testy (negative control)`);
- każda bramka jest używana, każda referencja istnieje, żadna bramka nie buduje `gra/`.

## Tabela: job CI -> bramki lokalne

Stan na 2027-01-01 (wygenerowany z mapy; źródło prawdy to mapa i jej testy).
„Rozbieżności” to polecenia CI, których lokalnie nie ma albo są robione inaczej;
każda ma powód w mapie. „tylko CI” oznacza, że część workflowu (np. budowa MSI,
Windows, kompilacja na Rust 1.88, Playwright w przeglądarce) robi tylko CI.

| Workflow | Bramki lokalne | Rozbieżności | Część tylko CI |
|---|---|---|---|
| `actionlint.yml` | `actionlint`, `shellcheck-sledzone`, `apt-install-test` | 0 | nie |
| `bridge-contract.yml` | `bridge-contract-engine`, `bridge-contract-cjs`, `apt-install-test` | 2 | tak |
| `cargo-locked.yml` | `cargo-locked`, `msrv-spojnosc` | 0 | nie |
| `code-language.yml` | `i18n-kod-en`, `i18n-kod-en-testy`, `bramki-testy` | 1 | nie |
| `dependency-audit.yml` | `actionlint`, `cargo-locked` | 1 | nie |
| `frontend-v2.yml` | `frontend-v2-szybkie`, `frontend-v2-newgame-rust-path`, `frontend-v2-repin-render3`, `frontend-v2-harnesy-k`, `frontend-v2-harnesy-kb`, `frontend-v2-harnesy-kc`, `frontend-v2-harnesy-repin`, `frontend-v2-testy-node`, `frontend-ci-sciezki-testy`, `testdata-gen-testy`, `apt-install-test`, `web-pins-testy` | 53 | tak |
| `rust-engine.yml` | `engine-clippy`, `engine-testy`, `engine-slow-clippy`, `engine-slow-testy`, `engine-grupy-testy`, `i18n-clippy`, `i18n-testy`, `rust-testy-po-lint` | 5 | tak |
| `rust-lint.yml` | `view-model-clippy`, `view-model-testy`, `client-clippy`, `client-testy`, `engine-inputs-clippy`, `src-tauri-clippy`, `rust-lint-coverage`, `apt-install-test` | 0 | nie |
| `rust-renderer.yml` | `renderer-clippy`, `renderer-testy`, `apt-install-test`, `rust-testy-po-lint`, `web-compare-high-straznik`, `web-compare-podsumowanie-testy`, `web-compare-podsumowanie-skrypt`, `web-compare-pin-testy`, `web-pins-testy` | 2 | tak |
| `tools-testy.yml` | `tools-testy-wszystkie`, `clean-test-binaries-testy` | 2 | tak (liczniki pominiętych i todo testów, zgodność z indeksem git, logi, artefakty; testy `clean-test-binaries.sh` jako root, SKIP = czerwono) |
| `tauri-gpu3d.yml` | `ignorowane-testy`, `gpu3d-czasy-testy` | 1 | tak (pełne gpu3d na Mesa lavapipe) |
| `tauri-windows.yml` | — | 0 | tak (budowa MSI/NSIS na Windows) |
| `msrv.yml` | `msrv-spojnosc`, `apt-install-test` | 1 | tak (Rust 1.88) |
| `tauri-windows-check.yml` | `cargo-lock-wersje`, `tauri-windows-check-straznik` | 1 | tak (runner windows-latest) |

Bramki dlugie (`szybka: false`) uruchamia `tools/bramki-dlugie.mjs` albo
`bramki-przed-push.mjs --pelne`. Czas bramki `tools-testy-wszystkie` zależy od obciążenia hosta,
więc README go nie podaje; pomiar robi się przez `tools/bramki-dlugie.mjs`.

## Testy tego katalogu

- `find tools -name '*.test.mjs' -print0 | xargs -0 -n1 node --test` — wszystkie testy narzędzi (glob `tools/*.test.mjs` bez `**` pomija `tools/i18n/`). Bramka `tools-testy-wszystkie` uruchamia te same pliki jeden proces na plik i, jak krok CI, odrzuca plik bez testów (0 testów albo jeden test nazwany po pliku). Nie sprawdza licznika pominiętych i todo testów ani zgodności z indeksem git: to robi tylko CI (`tools-testy.yml`).
- `node --test tools/bramki-przed-push.test.mjs` — skrypt bramek i jego mapa.
- `node --test tools/README-tabela.test.mjs` — tabela „job CI -> bramki lokalne” w tym README zgodna z mapą i `.github/workflows/`.
- `node --test tools/bramki-dlugie.test.mjs` — runner dlugich bramek.

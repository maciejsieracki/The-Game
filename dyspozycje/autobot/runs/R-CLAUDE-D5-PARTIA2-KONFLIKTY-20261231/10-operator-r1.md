# 10-operator-r1 — R-CLAUDE-D5-PARTIA2-KONFLIKTY-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-PARTIA2-KONFLIKTY-20261231
GOAL: jedna gałąź na bazie rust-port-wip/claude-orch-partia2-wip@514eb8103 ze scalonymi czterema -fc D5 i zielonymi testami node tools.

## ZMIANY/COMMIT

Gałąź `claude-wip/d5-partia2` (dispatch `c8b51fbaeb`), po kolei:

| Commit | Treść |
|---|---|
| `c700c5b931` | scalenie okna-3d-fc (`4ddefba971`) |
| `527f765cf8` | scalenie fix-browser-fc (`c67e1dd3c8`) |
| `ef04f2c9ce` | scalenie czysc-fc (`a9449226f2`) |
| `ec2831e928` | scalenie persist-fc (`f0aa5522f5`) |
| `9ca6a33224` | naprawa 3 czerwonych testów i 3 mutacji persist |

Commit z tym raportem jest następny na gałęzi i zmienia tylko ten plik. Pliki w `gra/`: 0.

### Konflikty (co z której strony)

1. `src-tauri/src/gpu3d/mod.rs` (okno mapy 3D)
   - okna-3d: tytuł z `settings::window_title`, `initialization_script` z językiem strony.
   - baza: `.transparent(true)` tylko poza macOS.
   - Wynik: oba. Potem `rustfmt` (jedna linia).
2. `src-tauri/src/gpu3d/panel_window.rs` (okno paneli bitwy)
   - Ten sam układ i to samo rozwiązanie.
   - 3D pozostaje domyślne i wyłączone na macOS (`supported` bez zmian).
3. `tools/fixtures-generatory.mjs`
   - fix-browser: nowy opis `labels/gen.mjs`. Baza: wpisy `large_maps/*`. Wynik: oba.
4. `tools/fixtures-repro.mjs`
   - baza: receptury `city_walls`, `unit_catalog`, `wonder_ruins`. fix-browser: `labels`, `raster`, `text`, `textmix`, `image`. Wynik: wszystkie 8.
5. `.github/workflows/tools-testy.yml`
   - czysc: krok `clean-test-binaries.test.sh` w jobie `tools-testy`. Baza: job `fixtures-generatory`. Wynik: krok w swoim jobie, nowy job za nim.
6. Dziewięć workflowów (persist): `bridge-contract`, `cargo-locked`, `msrv`, `rust-engine`, `rust-lint`, `rust-renderer`, `tauri-gpu3d`, `tauri-windows-check`, `tauri-windows`
   - baza: `checkout@v5` (w `tauri-gpu3d` także kroki Setup Node i strażnik `#[ignore]`). persist: `persist-credentials: false`. Wynik: oba.

Kontrola zgubionych wpisów: inwentarz 45 (baza 45, fix-browser 38), receptury 28 (baza 23, fix-browser 25). Żaden wpis z żadnej strony nie zginął.

### Konflikty semantyczne (bez znacznika git, widoczne dopiero w testach lub strażniku)

- Testy z fix-browser zakładały 12 generatorów BROWSER i 7 OPEN. Baza ma 16 (dodatkowo `cities_revolt/gen_sprite.{mjs,ts}`, `large_maps/gen.mjs`, `large_maps/gen_entry.ts`), więc OPEN jest 11. Uzupełnione listy w `fixtures-generatory.test.mjs` i `fixtures-repro.test.mjs` oraz liczby w komentarzach. Asercje równie ścisłe (pełne listy).
- Strażnik persist: job `ignorowane` w `tauri-gpu3d.yml` (nowy na bazie) miał checkout bez flagi. Dodane `persist-credentials: false`; `ignorowane-testy.mjs` nie wykonuje sieciowych komend gita.
- `ci-persist-credentials.test.mjs`: 3 mutacje zakładały `checkout@v4` i jeden job w `tools-testy.yml`. Teraz `@v5` i ostatni job pliku (`lastJobId`). Asercje nadal wymagają nazwy pliku, joba i treści naruszenia.

### 3 czerwone testy z bazy

- `rust-testy-po-lint`: oba kroki „Slow engine targets” w `rust-engine.yml` mają `(success() || failure()) && steps.rust.outcome == 'success'` zamiast `always() && !cancelled()`. Skutek uboczny: po nieudanej instalacji Rust krok jest pomijany (jak pozostałe kroki testowe). Komentarz poprawiony.
- `workflows-node24` (2 testy): `dependency-audit.yml` ma `actions/checkout@v5`.
- Plików tych dwóch testów nie zmieniono.

## TESTY

Maszyna współdzielona, 4 rdzenie, load około 5–9.

### node tools (`node --test tools/*.test.mjs tools/i18n/*.test.mjs`)

| Etap | Testy | Pass | Fail | real / user |
|---|---|---|---|---|
| PRZED (baza + dispatch) | 791 | 788 | 3 | 54,0 s / 30,8 s |
| po 4 scaleniach (`ec2831e928`) | 832 | 826 | 6 | 58,6 s / 34,5 s |
| PO (`9ca6a33224`) | 832 | 832 | 0 (skip 0) | 59,7 s / 34,7 s |

- PRZED, czerwone: `the repository workflows pass the rule and contain the guarded test steps`; `real repo: no forbidden runtime and at least one uses: reference`; `mutation on the real repo: cache@v5 back to cache@v4 in tools-testy.yml turns it red`.
- Po scaleniach, czerwone: te 3 oraz 3 mutacje persist (`persist-credentials: false in a job that fetches origin`, `a new git fetch in a job without the token`, `every network git form ...`).
- Stan pośredni przy scalaniu fix-browser: 4 czerwone testy fixtures (liczby BROWSER), naprawione w tym samym commicie scalającym.

### frontend-v2 (po `npm ci`, wszystkie `*.test.mjs` z `src/` i `tools/`, 98 plików)

949 testów, 942 pass, 0 fail, 7 skip; real 299,9 s, user 278,6 s. Skipy są warunkowe w samych testach (zrzut na żądanie, pomiar na żądanie, 2 wymagające `CIV_TESTDATA_EXTERNAL=1`, 3 z wejściem z testu cargo).

Dodatkowo: `typecheck`, `check`, `harness:i18n`, `typecheck:harness` — wszystkie rc=0.

### Statyczne

- `actionlint` rc=0.
- `shellcheck-sledzone.sh` (zakres CI, 10 plików) rc=0; zmienione `*.sh` czyste; `apt-install.test.sh` zielony.
- `shellcheck -S warning` na wszystkich śledzonych `*.sh` poza `gra*`: 13 trafień w starych skryptach w `dyspozycje/`, `rust-port/engine/tests/`, `src-tauri/frontend-v2/tools/native-harness/`. Temat ich nie zmienia, CI ich nie obejmuje.
- `ci-persist-credentials.mjs`: 0 naruszeń. `rust-testy-po-lint.mjs`: 0 naruszeń.
- `check-new-code-en --mode error --base 514eb8103`: 0 hit.
- `git diff --check 514eb8103` czysto; znaczniki konfliktu: 0.

### cargo (`src-tauri`, 1.100.1, `--locked`, `CARGO_INCREMENTAL=0`, debug=0)

`gpu3d` jest cechą domyślną, więc „bez cechy” = `--no-default-features`. Wszystko z `--all-targets`.

| Bramka | rc | real / user |
|---|---|---|
| fmt `--check` | 0 | — |
| check bez cechy | 0 | 215,6 s / 221,4 s |
| clippy `-D warnings` bez cechy | 0 | 4,3 s / 4,3 s |
| check `--features gpu3d` | 0 | 47,0 s / 56,9 s |
| clippy `-D warnings` `--features gpu3d` | 0 | 10,8 s / 11,4 s |
| test `--features gpu3d -- --test-threads=1`, `REQUIRE_GPU=1`, bez DISPLAY | 0 | 2028 s / 2091 s |

Test: 423 pass, 0 fail, 14 ignored; adapter llvmpipe (Vulkan); skipów „no GPU adapter” 0; czas samych testów lib 1643,8 s (pomiar lokalny pod obciążeniem, nie czas CI).

### Poza kryteriami

- `node tests/bridge_contract.cjs` (okna-3d zmieniło kontrakt): PASS, 1222 s / 1276 s. Pierwsza próba przerwana limitem 560 s (rc=124), jej katalogi w `/tmp` usunięte.
- `node tools/fixtures-generatory.mjs` (połączone receptury): 23/23 reprodukcji i generatory CI zgodne; rc=2, bo 5 receptur BROWSER NIE SPRAWDZONO (brak chromium-1194 w sandboxie); 11 OPEN.

### Dysk

Najniższy odczyt 5,0 GB wolnego (próg 3 GB). `.target` i własne katalogi tymczasowe usunięte.

## UWAGI

1. Job `fixtures-generatory` (z bazy) ma `persist-credentials: false`, a `fixtures-repro.mjs` pobiera piny z `origin`. Działa, bo repo jest publiczne. Strażnik persist czyta tylko komendy wpisane w workflow, więc nie widzi pobrań z wnętrza `.mjs`.
2. 5 receptur BROWSER po scaleniu nie zostało uruchomionych lokalnie; sprawdzi je CI.
3. Przy scalaniu ustawiłem `merge.conflictStyle=diff3`; zapis trafił do współdzielonego `.git/config`. Cofnięty (`--unset`).
4. Natywnej aplikacji i harnessu natywnego nie uruchamiałem.
5. Pytań do sprawdzenia w webie nie było: zmiany nie rozstrzygają zachowania gry ponad to, co przyniosły scalane gałęzie i baza.

BLOKADY: brak.
RUNDY: 1/5 (wg dispatchu; polecenie rundy podaje limit 10).
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO.

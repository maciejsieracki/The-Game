# 15-obrona-r4 — R-CLAUDE-D5-CI-ODCZYT-STAN-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-ODCZYT-STAN-20261223
GOAL: Istnieje sprawdzony raport stanu każdego z 4 workflow CI dla tipu wip, z listą czerwonych jobów/kroków i dowiedzioną przyczyną każdego.
ZMIANY/COMMIT: `10-operator-r1.md` (wiersz skeleton, wiersz K1 renderera, metoda „W bazie”, bullet `[profile.dev]`, bullet ancestry r2) oraz ten plik. Allowlista: tylko `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-ODCZYT-STAN-20261223/**`. SHA commita w meldunku końcowym (commit nie wpisuje własnego SHA).
TESTY: `git diff --check` przed commitem; `git diff --name-only` i `git status` ograniczone do allowlisty. Cargo i npm pominięte (zmiany wyłącznie w dokumentacji, bez zmian kodu). Sprawdzenia faktów wykonano przez GitHub API (`compare`, `commits?path=`, `commits/<SHA>` pole `files`, `contents/<plik>?ref=<SHA>` z `Accept: application/vnd.github.raw`) oraz lokalnie na `git cat-file`/`merge-base`. Nie wykonano rerunu CI, nie pogłębiano płytkiego klonu (`git fetch --unshallow` pominięte, bo zmienia wspólne repo).
BLOKADY: brak. Propozycja Evaluatora w ustaleniu 1 (wskazać `33de3426a` jako źródło naprawy i usunąć `3ca02a488`) nie została przyjęta, bo sprawdzenie pokazało, że jej przesłanki są błędne (szczegóły niżej). Wymaga to potwierdzenia przez Evaluatora.
RUNDY: 4/5 (runda 1: Operator r1; runda 2: Obrona r2; runda 3: Obrona r3; runda 4: Obrona r4 — ta)
NASTĘPNY KROK: Evaluator (ponowna ocena po Obronie r4), potem Final Control
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia do naprawy i ich status

| Ustalenie | Status | Co zrobiono |
|---|---|---|
| 1 (K4, ważne): wiersz `skeleton_headers_name_full_owner_ids_from_table`, `3ca02a488` „nie jest przodkiem bazy” | naprawione, inaczej niż proponowano | Wiersz zostawia `3ca02a488` jako naprawę w bazie i opisuje jej rzeczywisty diff: zmienia linię 2 `generate.rs` z `//! Owner topic:` na `//! Temat wlasciciel:`. Słowo „dodaje” usunięto. Przynależność do bazy potwierdzona przez API. Wskazanie `33de3426a` nie jest poprawne (sekcja „Sprawdzenia faktów r4”). Wniosek „zamknięte” bez zmian. |
| 2 (nit, K1): wiersz renderera `51273882111` i odstępstwo od litery K1 | naprawione | Dopisano w wierszu, że K1 liczono względem tipu `2d2388173` zgodnie z GOAL; `9be465c4c` jest przodkiem `3c1d8449b`, więc względem bazy wychodzą 4 pliki. |

## Dodatkowe błędy tej samej metody (wykryte w r4, nie były w ustaleniach)

Przy sprawdzaniu ustalenia 1 znaleziono, że ta sama błędna metoda (lokalny `git merge-base --is-ancestor` w płytkim klonie) wpłynęła na inne miejsca raportu. Poprawiono je w `10-operator-r1.md`:

- Bullet o `[profile.dev]` (sekcja „Przyczyna”): raport twierdził, że `9d9d47ad9` NIE jest przodkiem bazy i że blok wszedł przez merge `33de3426a`. Oba twierdzenia są błędne. `9d9d47ad9` jest przodkiem bazy, a źródłem bloku jest ten commit.
- Bullet „Obrona r2, ancestry” (sekcja „Dowody”): wyniki `rc=1` i `git log -S` → `33de3426a` oznaczono jako błędne i dopisano poprawną metodę.
- Definicja „W bazie” (sekcja „Czerwone historyczne”): dopisano, że lokalny wynik ujemny dla SHA spoza historii klonu jest fałszywy i że przynależność sprawdza się przez API `compare`.
- Lista „Zweryfikowane bez zastrzeżeń” w zleceniu zawiera zdanie „9d9d47ad9 nim nie jest”. Jest ono także błędne (poniżej).

## Sprawdzenia faktów (r4)

Płytki klon: `git rev-parse --is-shallow-repository` = true; `.git/shallow` ma 8 wpisów; `git rev-list --count 5aa0efdb9` = 182. Lokalny `merge-base --is-ancestor` daje wynik wiarygodny tylko dodatni (gdy zwraca 0, ścieżka istnieje). Wynik ujemny dla SHA spoza tej historii jest fałszywy.

Ancestry (API `compare/<SHA>...5aa0efdb9`, status `ahead` = SHA jest przodkiem bazy):

- `3ca02a488`: `ahead` (3ca02a488 → baza: `ahead_by` 310, `behind_by` 0). Przodek bazy. Lokalny rc=1 był błędny.
- `9d9d47ad9`: `ahead`, `ahead_by` 270, `behind_by` 0. Przodek bazy.
- `33de3426a`: lokalnie `merge-base` = tak (dodatni, wiarygodny); rodzice wg API: `263e451e7`, `d25bf76ec`.

Historia linii 2 `rust-port/engine/src/domain/mapgen/generate.rs` (`contents?ref=<SHA>`):

- `6fb1e57bc`: `//! Zakres web (P6-25 §6): ...`
- `19ab1b6fc`: `//! Owner topic: R-CLAUDE-MAPGEN-M18-A-20261221 ...`
- `3ca02a488`: `//! Temat wlasciciel: R-RUSTPORT-P6-M18-GENERATE-MAP-ORKIESTRACJA-Q1 ...`
- `ad51e8244` i baza `5aa0efdb9`: ta sama linia co w `3ca02a488`.
- `263e451e7` (rodzic `33de3426a`): ta sama linia co w `3ca02a488`, czyli linia była już przed `33de3426a`.
- Historia ścieżki (`commits?sha=5aa0efdb9&path=…generate.rs`, od najnowszego): `ad51e8244`, `3ca02a488`, `19ab1b6fc`, `6fb1e57bc`. Po `3ca02a488` zmienia się tylko `ad51e8244`, a jego linia 2 jest identyczna, więc `3ca02a488` wprowadza obecną treść linii 2 do bazy.
- `commits/33de3426a` (`files`): brak `mapgen/generate.rs`. `33de3426a` nie wprowadził tej linii.
- Test: `tests/p6_m00_skeleton.rs` w bazie (linie 142–143) szuka `Temat wlasciciel:` i panikuje `brak linii 'Temat wlasciciel:'`. Zmiana z `3ca02a488` jest więc tym, co łączy test z bazą.

Historia `rust-port/engine/Cargo.toml` (`commits?sha=5aa0efdb9&path=…Cargo.toml`, od najnowszego): `9d9d47ad9` (2026-12-22 07:19), `1e24318c9`, `9f9ffee74`, `c82eb65e5`, `88b8c7fa0`.

- `commits/9d9d47ad9` (`files`): `rust-port/engine/Cargo.toml` `modified`, +9 / −0.
- `Cargo.toml` na `1e24318c9`: 0 linii `[profile.dev]`; na `9d9d47ad9`: 1; na `33de3426a`: 1, ale `33de3426a` nie dotyka `Cargo.toml` (`files`: 0 trafień).
- Baza: `[profile.dev]` w linii 18, `[profile.dev.package."*"]` w linii 21. Zgodne z bulletem o `[profile.dev]`.

Dodatnie wyniki lokalnego `merge-base` z r1 (`cc20afa96`, `d6216977`, `35de82a27`, `d7116a5c7`, `6e346e9e2`, `33de3426a` są przodkami bazy; `9be465c4c` przodkiem `3c1d8449b`) są wiarygodne, bo wynik dodatni nie zależy od płytkości klonu. Nie zmieniono ich.

## Zmiany w `10-operator-r1.md`

1. Wiersz K1 (`51273882111`): dopisano zdanie o liczeniu względem tipu.
2. Bullet `[profile.dev]` (sekcja „Przyczyna”): źródło to `9d9d47ad9` (przodek bazy, +9/−0), a `33de3426a` nie dotyka `Cargo.toml`.
3. Definicja „W bazie”: opisano ograniczenie płytkiego klonu i metodę API.
4. Wiersz `skeleton_headers_name_full_owner_ids_from_table`: `3ca02a488` zmienia linię 2 z `Owner topic:` na `Temat wlasciciel:` (bez „dodaje”).
5. Bullet „Obrona r2, ancestry”: oznaczono jako błędny, z odniesieniem do korekty.
6. Dodano bullet „Korekta r4” z listą poleceń API.

## Nieustalone (bez zmian względem r3)

- Wyniki kolejnych z 484 przypadków padającego testu.
- Dlaczego w realnym teście na 1.100.1 przechodzą `opt-level` 0, 2 i 3, a wyizolowana funkcja daje `-0.0` dla O1–O3.
- Czy inne `.max(0.0)` w `rust-port/engine/src` mają ten sam problem (hipoteza).
- Wektory `web-vectors-edge.json` (ścieżki nie ustalono).
- Stan `src-tauri` na tipie (brak przebiegu).
- Hipoteza o źródle `-0.0` (kodegen `max` przy `±0`) pozostaje oznaczona jako hipoteza.
- Gałąź `git branch -a --contains` z uzasadnienia Evaluatora nie była sprawdzana. W płytkim klonie ta metoda ma tę samą wadę, więc nie należy na niej opierać wniosku. Raport jej nie cytuje.

## Uwaga o atrybucji commita

Trailery commita ustawiono zgodnie z atrybucją sesji: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`. Tekst zlecenia wymieniał „Claude Opus 5.6”; nie wpisano go, bo nie odpowiada modelowi wykonującemu tę pracę (ta sama decyzja co w r2 i r3).

## Stan repo po obronie

- Nic nie wypchnięto (`git push` nie wykonano), nie utworzono PR, nie mergowano, nie uruchomiono rerunu CI.
- Worktree tematu `/tmp/claude-0/s/978716030049/scratchpad/wt-ci-odczyt` zachowany. Katalog `.target` nie był tworzony.
- `git fetch origin rust-port-wip/civ3-claude-20261220` wykonano w repo `/home/user/The-Game` (tylko odczyt zdalnego stanu).
- Zmiany tylko w `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-ODCZYT-STAN-20261223/`; `gra/`, `.github/`, kod silnika bez zmian.

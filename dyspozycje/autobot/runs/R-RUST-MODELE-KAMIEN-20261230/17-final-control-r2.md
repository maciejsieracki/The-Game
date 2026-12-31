# Final Control, runda 2: R-RUST-MODELE-KAMIEN-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-RUST-MODELE-KAMIEN-20261230
GOAL: modele jednostek epoki kamienia w `rust-port/renderer` wyglądają 1:1 jak modele webowe z `a3e12ef35`.
ZMIANY/COMMIT: oceniany stan `e2ff3c0ebd72e93e0a03962bad746e40ff8d6573` (baza `68d4d78ca`, merge-base równy bazie). Final Control nie zmienił kodu i nie commitował. Jedyny zapis to ten raport (nieśledzony w `wt-kamien`).
BLOKADY: brak.
RUNDY: 2/10.
NASTĘPNY KROK: integracja przez orkiestratora (uwagi U1-U3 niżej).
DEPLOY/PUSH: NIE WYKONANO

## Orzeczenia per zarzut

| nr | orzeczenie | co zmierzyłem |
|----|------------|---------------|
| 1 | ODDAL (nic do naprawy: zarzut zasadny, usunięty w `e2ff3c0eb`) | Testy istnieją i przechodzą: `cached_frames_draw_the_far_version_of_a_small_figure` (`tests/gpu_frame_cache.rs`) i `unit_batches_lod_cuts_a_merged_mesh_to_its_visible_parts` (`tests/gpu_units.rs`, 135 progów). Własne mutacje w osobnym worktree: `draw.rs:2182` na `&b.indices` daje czerwony "30: window path"; `draw.rs:2183` na `mesh_key(b, &b.indices)` daje czerwony "30: window path"; usunięty truncate w `part_lod.rs:106` daje czerwony "unit:1#1: 1 parts", left 73554, right 96. Baza mutacji 3/3 i 7/7 zielona. Pełny przebieg z gpu: 1005/0/3. |
| 2 | ODDAL (jak wyżej) | `tests/fixtures/units_kamien/gen.ts:5` ma "node v22.24.0", tak jak README:8. `sha256sum -c` OK. Ponowna generacja z `git archive a3e12ef35` (node v22.24.0, three 0.169.0, esbuild 0.24.0): plik bajt w bajt identyczny (`cmp`). |
| 3 | ODDAL (jak wyżej) | Stary skrypt (`87336c03f^`), `PIN=a3e12ef35 STONE_PIN=`, świeży katalog: kod 2 ("has the overlay"). Nowy: kod 0. Nowy, domyślny PIN: kod 0. Nowy `STONE_PIN=` na katalogu z nakładką: kod 2. Nowy `STONE_PIN=` na świeżym katalogu: kod 0. |

## Kryteria końca (pomiar na `e2ff3c0eb`)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| Modele 1:1 z `a3e12ef35` (GOAL) | `unit_catalog/build.mjs` uruchomiony przeze mnie na nakładce: sha `f5c248b3...` równe plikowi w repo. Testy `every_unit_has_the_web_model_on_the_map` i `every_web_case_is_reproduced_bit_for_bit` ok. Sceny `unit_set_*` medium i high zielone. | spełnione |
| Wszystkie 11 jednostek z F1041 | Porównanie wygenerowanych katalogów `07d2fbd72` i `07d2fbd72` + nakładka: różni się dokładnie 11 wierszy, to wszystkie wiersze epoki Kamień (tabela niżej). `git diff a3e12ef35^1 a3e12ef35 -- gra/src` to 8 plików modeli. | spełnione |
| Kolory gracza działają | `every_unit_has_the_web_model_on_the_map` (dwóch właścicieli), `a_wrong_unit_owner_or_culture_is_a_difference` (kolory 0..8), `units_kamien` (przypadki `@B` dla 11 builderów), ROI `#owner` w scenach: wszystko zielone. | spełnione |
| Testy renderera zielone | `cargo test --locked`: 858/0/2. `--features gpu -- --test-threads=1`: 1005/0/3, zero SKIPPED. | spełnione |
| Sceny web_compare jednostek zielone względem `a3e12ef35` | `run.sh` `WEB_COMPARE_SCENES=all`: medium 71/71 (SwiftShader), high 71/71 (llvmpipe), w tym `unit_set_a`..`e`. | spełnione |
| Progi nie obniżone | `compare.mjs`, `reference.mjs`, `run.sh` bez zmian względem bazy. W `unit_sets.rs` zmieniła się metoda rasteryzacji klatki testowej (uwaga U1). | spełnione (z uwagą) |
| Zrzuty web/Rust obok siebie dla każdej jednostki, w `zrzuty/` | 22 pliki PNG (11 jednostek x medium/high). Obejrzałem zestaw 11 high: para web/Rust wizualnie zgodna dla każdej. | spełnione |
| Raport AutoBot ze statusem | Pliki `10-`, `14-`, `15-`, `16-` są w katalogu runu (sprawdzone po nazwach, treści nie czytałem). Ten raport ma status. | spełnione (istnienie) |
| Jednostki zmienione przestawione na `a3e12ef35`, reszta na `07d2fbd72` bez zmian bajtowych, żadna nie wypada | Katalog bazy = moja generacja z czystego `07d2fbd72` (sha `a14708a7...`). Pozostałe 66 z 77 wierszy bez zmian. `every_unit_of_the_game_data_has_web_data_and_a_scene` ok. Sześć przypadków `cat:*` usuniętych z `unit_core` jest w `units_kamien`. | spełnione |
| Test danych równy webowi bez ręcznie przepisanych liczb | Obie referencje (`units_kamien.json`, `unit_catalog.json`) odtworzone generatorami, identyczne. `unit_catalog_replaced.json` równy 11 wierszom mojej generacji z `07d2fbd72`. | spełnione |
| Negatyw "stary model zamiast nowego" czerwony dla każdej jednostki | `the_old_model_instead_of_the_new_one_is_a_difference` ok. Dodatkowo sceny `unit_set_*` high z `STONE_PIN=`: czerwone ROI wszystkich 11 jednostek (a, c, d, e), `unit_set_b` bez nich zielona. | spełnione |
| Liczba elementów nie uproszczona | Liczby wierzchołków, trójkątów, hash geometrii i macierze równe webowi (testy bit w bit). Mała liczba meshy wynika ze scalania w webie. | spełnione |
| Allowlista | `git diff --name-status 68d4d78ca..HEAD`: `rust-port/renderer/**`, katalog runu, `web-pins.tsv` (jeden wiersz `a3e12ef35`), `rust-renderer.yml` (tylko komentarz; sparsowany YAML identyczny), `runtime.rs` (jedna asercja). `src-tauri` poza tym bez zmian. | spełnione |
| `gra/` tylko do odczytu | `git diff 68d4d78ca..HEAD -- gra` puste. | spełnione |
| Runda 2: asercja `150..=600` z komentarzem po angielsku | Diff zawiera tylko tę asercję i 3 linie komentarza. Z dolną granicą 400 (mutacja) test pokazuje "211 batches, 211 draw calls". | spełnione |
| `cargo test` bez cech i z gpu | jak wyżej | spełnione |
| `cargo +1.100.1 clippy -D warnings` (oba) i `fmt --check` | oba clippy `--all-targets` kod 0, fmt kod 0 | spełnione |
| `run.sh all` medium i high | 71/71 i 71/71 | spełnione |
| `cargo +1.88 check` | z gpu i bez: kod 0 | spełnione |
| `src-tauri --features gpu3d` | test (1.100.1, serial) 381/0/11; clippy kod 0 | spełnione |
| `rust-port/client` | `cargo test --locked --all-targets`: 293/0/0 | spełnione |
| `check-web-compare-high.mjs` | kod 0 | spełnione |
| `bramki-przed-push.mjs` (`--base 68d4d78ca`, po `npm ci` w `frontend-v2`) | 17 zielonych, 0 czerwonych, `actionlint` NIE SPRAWDZONO (brak narzędzi), wynik skryptu NIEPEŁNY, kod 2 | spełnione w części mierzalnej (uwaga U2) |
| `git diff --check` | kod 0 | spełnione |
| KOD-EN | bramka `i18n-kod-en` zielona | spełnione |
| Bez push, merge, PR, deployu | `e2ff3c0eb` zawiera tylko lokalna gałąź `claude-wip/d1-modele-kamien`; w bazie..HEAD brak commitów merge | spełnione |
| Pliki robocze: duże katalogi usunięte | `wt-kamien/.target` nie istniał na starcie FC; moje katalogi usunięte | spełnione |

### Kryteria, których nie zmierzyłem

- Tabela 11 jednostek w raporcie Operatora (funkcja weba z plik:linia, kto woła, odpowiednik w porcie): polecenie zabrania czytać katalog raportów. Poniżej mój pomiar builderów.
- "Przeczytaj opisy-jednostek.md, obejrzyj zrzuty, porównuj własne" oraz praca w częściach A/B, model i effort: to przebieg pracy, nie stan repo.
- Wpisanie poprawki rundy 2 do raportu Operatora: treść raportów, nie czytałem.

### 11 jednostek (z mojej generacji katalogu; liczba meshy stary -> nowy)

| jednostka | builder webowy | meshe |
|---|---|---|
| Wojownik | buildWojownikOpus5 (kamien-bazowe-opus5.ts) | 87 -> 2 |
| Oszczepnik | buildOszczepnikOpus5 (kamien-bazowe-opus5.ts) | 71 -> 2 |
| Łucznik | buildLucznikOpus5 (kamien-bazowe-opus5.ts) | 84 -> 2 |
| Zwiadowca | buildZwiadowcaOpus5 (kamien-bazowe-opus5.ts) | 81 -> 2 |
| Rydwan (woły) | buildRydwanWolyBrazOpus5 (braz-rydwan-woly-opus5.ts) | 108 -> 4 |
| Oszczepnik Zulu (Izijula) | buildZuluJavelineer (units.ts) | 86 -> 13 |
| Wojownik z maczugą (Chaska) | buildMaceWarrior (units.ts) | 100 -> 19 |
| Oszczepnik (Estólica) | buildInkaJavelineer (units.ts) | 85 -> 17 |
| Łucznik egipski | buildEgyptianArcher (units.ts) | 86 -> 3 |
| Łucznik sumeryjski | buildSumerianArcher (units.ts) | 95 -> 3 |
| Taran | buildBatteringRam (units.ts) | 85 -> 13 |

## Uwagi (bez poprawki przed integracją)

- U1. Sceny `unit_set_*` rysują klatkę Rust do góry nogami i odwracają wiersze (`tests/gpu_web_compare/unit_sets.rs`, tylko test). Sprawdziłem bez tego w high: 5 ROI `#owner` czerwonych (Wojownik, Taran, Zulu, Estólica, Rydwan; SSIM 0.81-0.92, MAE 5.8-10.3). Z odwróceniem te same ROI mają MAE 0.00-0.10 i SSIM 0.998-1.000. To orientacja wzorca MSAA między GL i wgpu, a nie różnica geometrii. Produkcyjna klatka Rust w high może więc różnić się od webu na krawędziach drobnych części.
- U2. `actionlint` i `shellcheck` nie są zainstalowane. Jedyna zmiana workflow to komentarz.
- U3. Integracja: `origin/rust-port-wip/civ3-claude-20261220` (`f567a31c5`, bez fetch z mojej strony) jest daleko przed bazą. `git merge-tree` pokazuje konflikty w `rust-port/renderer/src/gpu/rivers.rs` i `rust-port/renderer/tools/web_compare/README.md`. Po rozwiązaniu trzeba powtórzyć testy i `run.sh all`, bo nowe sceny z wip nie były mierzone z nakładką `a3e12ef35`.

## TESTY

Wyniki w tabeli wyżej. Wszystkie bramki uruchomiłem sam w świeżym worktree na `e2ff3c0eb`; worktree FC i katalogi budowy po pracy usunięte. Natywnej aplikacji Tauri nie uruchamiałem.

STATUS: INTEGRATION_PENDING
DOMAIN: GAME
TEMAT: R-CLAUDE-P3-DANE-PIN-20261231
GOAL: Każdy plik danych JSON pinu 07d2fbd72 ma w porcie odpowiednik zgodny treścią albo udokumentowany, sprawdzony powód, dlaczego go nie potrzeba (tabela 41 plików).
ZMIANY/COMMIT: Commit rundy 2 (obrona) w worktree `/tmp/claude-0/s/652261097068/wt-p3`, gałąź `claude-wip/p3-dane`. Zmienione pliki: `rust-port/engine/data/tech.json`, `rust-port/engine/data/terrain-improvements.json`, `rust-port/engine/data/terrain-yields.json` (tylko napisy, bez zmian kluczy i liczb) oraz ten raport. Allowlista zachowana. Brak zmian w `gra/`, `src-tauri/`, kodzie Rust. `cargo fmt --check` = 0. `git diff --check` do wykonania przy commicie.
TESTY:
- Bramka `cargo fmt --check` w rust-port/engine: exit 0 (brak zmian kodu Rust, wynik zgodny z oczekiwaniem).
- `cargo test --test bridge_contract`: NIE_ZMIERZONO. Błąd kompilacji: `couldn't read tests/../../../src-tauri/src/lib.rs` (worktree jest sparse: brak `src-tauri/`). Test nie jest uruchomiony.
- Testy danych `data_compliance`, `data_terrain_map`, `data_entity_ids`, `data_loader`, `data_buildings_tech`, `tile_yield_view`, `hex_terrain`: NIE_ZMIERZONO jako `cargo test` — ten crate ma `autotests = false` (rust-port/engine/Cargo.toml:11) i żadnego z tych plików nie ma w sekcjach `[[test]]` (grep: 0 trafień). Cargo ich nie uruchamia. Patrz „Nowe ustalenia" pkt 4.
- Pomiar po zmianie (`git show 07d2fbd72:gra/data/<plik> | diff - rust-port/engine/data/<plik>`):
  - terrain-yields.json: 0 różnic (zgodny bajtowo z pinem).
  - terrain-improvements.json: 18 linii różnicy (było 47 przed zmianą; zmniejszone o napisy Podatek/Handel i nic więcej). Szczegóły w „Nowe ustalenia" pkt 1.
  - tech.json: 42 linie różnicy = 32 pola `id` + 5 wierszy z treścią różną od pinu (pkt 3 i „Nowe ustalenia" pkt 2).
- Grep po pozostałych wystąpieniach: `Handel (plon heksa)` w `rust-port/engine/data`: 0; `+handel (+2)`: 0.
- Sprzątanie: katalog `.target` tematu do usunięcia po zapisie raportu (dysk wspólny).

BLOKADY: Brak blokad technicznych. Żadne z pięciu zarzutów nie wymaga decyzji właściciela. Otwarte (do rundy 2) są różnice treści wymienione w „Nowe ustalenia" — NIE są to blokady obrony, tylko niedomknięty GOAL.

RUNDY: 2/10
NASTĘPNY KROK: Runda 3 (ten sam ID): (a) terrain-improvements.json — dodać pole `zastosowanie_surowca` do struktury `Improvement` (rust-port/engine/src/data/terrain_map.rs:51-86, `deny_unknown_fields`), potem przepisać plik z pinu albo zsynchronizować 18 linii (lodzie_rybackie 2/3/3 → 6/6/6, Koń warunek, Złoto surowiecOdblokowany_uwaga); (b) tech.json — 5 wierszy treści (pkt 2 niżej) i id z entity-ids.json; (c) resources.json — 2 wiersze Uwagi (sól, złoto); (d) tabela 41 plików + plik `earth-mask-source.png`; (e) odnotować w rejestrze, że testy danych nie są zadeklarowane w Cargo.toml; (f) pełne bramki cargo po wpięciu tych testów.
DEPLOY/PUSH: NIE WYKONANO

---

## Odpowiedzi na zarzuty Evaluatora (runda 1, 11-evaluator-r1.md)

**1. PRZYJMUJĘ (zakres rozszerzony).**
- Zarzut trafny: Podatek/Handel. Pin `gra/data/terrain-improvements.json` i `terrain-yields.json` używają „Podatek”/„podatek” w napisach Uwagi/warunek (commit `95a34365b` jest przodkiem pinu 07d2fbd72). Port miał „Handel”.
- Naprawa, dowód:
  - `rust-port/engine/data/terrain-improvements.json`: 4 zamiany „Handel (plon heksa)” → „Podatek (plon heksa)” w liniach 296, 300, 315, 319 (warunek/uwagi). Klucze `handel` w bonusach nietknięte (pin ma je też, np. linia 18).
  - `rust-port/engine/data/terrain-yields.json:113`: „+handel (+2)” → „+podatek (+2)”. `git show 07d2fbd72:gra/data/terrain-yields.json | diff - ...` = 0 linii.
- Korekta mojego (operatora) pomiaru: operator napisał, że terrain-improvements różni się tylko w Podatek/Handel. To było błędne. Różnic jest jeszcze 18 linii (patrz „Nowe ustalenia" pkt 1). Operator nie zmierzył tego pliku wiersz po wierszu.
- Pytanie do właściciela: NIE (zgodnie z zasadą 13 CLAUDE.md, web rozstrzyga).

**2. PRZYJMUJĘ.**
- Zarzut trafny: pin `gra/data/tech.json:33` (`Odblokowuje budynek` dla Warsztatu kamieniarskiego) zawiera „Mury kamienne”, port nie.
- Naprawa: `rust-port/engine/data/tech.json:35` = „Warsztat kamieniarski; Mury kamienne; Stela / Pomnik” (tekst identyczny z pinem, dowód: `git show 07d2fbd72:gra/data/tech.json | sed -n 33p` ma ten sam napis).
- Zarzut „zweryfikować, czy pozostałe wiersze tech.json różnią się tylko polami id” — WERYFIKACJA: NIE. Po odfiltrowaniu linii `"id"` zostaje 5 wierszy różniących się treścią (pkt 2 w „Nowe ustalenia"). Nie naprawiono ich w tej rundzie (poza zakresem zarzutów); zapisane jako otwarte.

**3. PRZYJMUJĘ (udokumentowany powód, bez usuwania pól).**
- Pola `id`: resources.json 15 wpisów, tech.json 32, society-params.json 9 (religie_cywilizacji). Pin ich nie ma.
- Powód zachowania (dowody):
  - `rust-port/engine/data/entity-ids.json`, pole `_opis`: „Rekordy tech.json, resources.json i society-params.json (religie_cywilizacji) nosza pole `id` zgodne z tym plikiem (test data_entity_ids)”. To decyzja projektowa portu (DATA-ID), nie pozostałość.
  - Struktury mają komentarz „Stable English snake_case identifier (see `data/entity-ids.json`)” i `#[serde(rename = "id", default, skip_serializing_if = "Option::is_none")]`: `src/data/buildings_tech.rs:391-395` (Technologia), `src/data/economy_society.rs:590-594` (SocietyParamsReligieCywilizacji), `src/data/economy_society.rs:885-889` (ResourceItem). Pole jest opcjonalne, więc usunięcie NIE psuje parsowania.
  - Odczyty: tech — `tests/p6_badania_gracza_bridge.rs:58` (`tech.id.as_str()`); w src `TechDefinition.id` (`src/domain/diplomacy.rs:2360`) to osobna struktura katalogu przekazywanego z mostu — czy wypełniana z tech.json.id: NIE_ZMIERZONO. Resources — w src nie znaleziono odczytu `ResourceItem.id` poza loaderem (`src/data/loader.rs:214`). Religie — w src nie znaleziono odczytu pola poza definicją.
  - Test `tests/data_entity_ids.rs` (`resources_have_ids_matching_mapping`, `techs_have_ids_matching_mapping`, `religions_have_ids_matching_mapping`) sprawdza zgodność id z entity-ids.json. Komentarz w `check_records` (linia 48) mówi, że wiersz bez id jest pomijany; usunięcie pola osłabiłoby więc ten test. Test nie jest uruchamiany przez cargo (patrz TESTY).
- Wniosek: zachować pola `id`; w tabeli 41 plików wpis „zgodne treścią poza polem id (rozszerzenie portu, udokumentowane w entity-ids.json `_opis`)”.
- Dla society-params.json potwierdzone: po odfiltrowaniu `"id"` różnic treści NIE MA (pomiar: pusty wynik `diff`). Operatorowe „pełna weryfikacja NIE wykonana” jest teraz zamknięta dla tego pliku.

**4. PRZYJMUJĘ (sekcja dopisana, patrz niżej „Pliki portu bez odpowiednika w pinie”).**
- `rust-port/engine/data/entity-ids.json`: plik portu bez odpowiednika w pinie. Źródło mapowań typ → PL → id; czytany przez `src/data/entity_ids.rs` (`parse_entity_ids`) i `tests/data_entity_ids.rs`. Powód: świadomy artefakt portu (decyzja DATA-ID, `_opis`). Nie kopiować z pinu.
- `rust-port/engine/data/derived/`: katalog tabel pochodnych (P3-19), w pinie `gra/data/` nie istnieje (pin ma 42 wpisy: 41 JSON + `earth-mask-source.png`, bez podkatalogów — `git ls-tree 07d2fbd72 gra/data/`). Czytany przez `src/data/derived.rs` (`include_str!`). Opis i zasady w `rust-port/engine/data/derived/README.md`. Powód: generowany/wyprowadzony, nie kopia pinu.

**5. PRZYJMUJĘ.**
- Status zmieniony z PASS-WITH-NOTES na INTEGRATION_PENDING (tabela 41 plików i wiersze treści nie są domknięte). Zob. nagłówek.

---

## Tabela 41 plików — stan po rundzie 2 (częściowy; pełna tabela w rundzie 3)

Pomiar `diff`/`cmp` względem `git show 07d2fbd72:gra/data/<plik>`. Plik „zgodny po poprawce” = różnica tylko w polu `id` lub brak różnicy.

| Plik | Stan po rundzie 2 |
|---|---|
| terrain-yields.json | ZGODNY (0 linii różnicy) — naprawiono pkt 1 |
| tech.json | różni się: pola `id` (32, udokumentowane pkt 3) + 5 wierszy treści (otwarte, pkt 2 „Nowe ustalenia”); napis „Mury kamienne” naprawiony pkt 2 |
| terrain-improvements.json | różni się: 18 linii (otwarte, „Nowe ustalenia” pkt 1); napisy Podatek naprawione pkt 1 |
| resources.json | różni się: pola `id` (15, udokumentowane) + 2 wiersze Uwagi treści (sól, złoto; otwarte) |
| society-params.json | ZGODNY po odfiltrowaniu pola `id` (9, udokumentowane) |
| ai-params, combat-params, econ-params, ui-params | NIE_ZMIERZONO w tej rundzie (wg operatora rundy 1: brakujące klucze); bez zmian |
| counters.json | POZA ZAKRESEM (D6 poz. 63), nieruszany |
| pozostałe 19 SAME i 12 MISSING z rundy 1 | bez zmian w tej rundzie (MISSING: nadal do rozstrzygnięcia) |

---

## Nowe ustalenia (nie były w zarzutach Evaluatora; zmierzone w tej rundzie)

1. **terrain-improvements.json: 18 linii różnicy po poprawce napisów** (pin vs port):
   - Pole `zastosowanie_surowca` obecne w pinie przy 8 surowcach (pin linie 127, 146, 205, 264, 334, 353, 372, 391), brak w porcie. Struktura `Improvement` (`rust-port/engine/src/data/terrain_map.rs:51-86`) ma `deny_unknown_fields` — skopiowanie pinu bez dodania pola w strukturze spowoduje błąd parsowania. Wymaga zmiany struktury (allowlista: `rust-port/engine/**` dopuszcza).
   - Wartość bonusu `lodzie_rybackie`: pin `zywnosc 6 / praca 6 / handel 6` (pin linie 241-243), port `2 / 3 / 3` (port linie 238-240). Pin ma to z commita `0d471edf9` (R-WEB-FISHING-BOATS-YIELD-6-6-6-Q1), którego nie ma baza portu `a1175ba4c`. To jest RÓŻNICA WARTOŚCI WPŁYWAJĄCA NA ROZGRYWKĘ (łodzie rybackie). Operator w rundzie 1 jej nie zauważył.
   - `warunek` Konia (pin linia 111 vs port): inny tekst warunku (od epoki Żelaza bez złoża vs imperialne odblokowanie).
   - `surowiecOdblokowany_uwaga` Złota (pin 392 vs port 384): inny tekst (pin: „Mennica zużywa 1 sztukę złota...”).
   - Wszystkie te różnice pochodzą z pinu (web rozstrzyga). Naprawa w rundzie 3.
2. **tech.json: 5 wierszy treści różnych od pinu** (poza `id`, pin vs port): „Odblokowuje budynek” dla rydwanów (pin: „Jednostki: Rydwan konny, ... Kapadokijski”; port: „Jednostki: Konnica, Jeździec chiński, Rydwan konny, ... Rydwan Shang”); „Mury ceglane; Akwedukt” (pin) vs „Mury; Akwedukt” (port); „Warsztat oblężniczy” (pin) vs „Warsztat oblężniczy; Jednostki: Katapulta” (port); Uwagi „jednostki: Taran, Wieża…” (pin, Katapulta na końcu) vs port (Katapulta na początku, inny komentarz); „Akademia wojskowa; Jednostki: Konnica, Jeździec chiński, Katapulta, Falanga…” (pin) vs bez Konnicy/Jeźdźca/Katapulty (port). Stan: otwarte.
3. **resources.json: 2 wiersze Uwagi różne treścią**: „Spichlerz Królewski” (pin) vs „Spichlerz II” (port) w wierszu Soli; „podatku” (pin) vs „handlu” (port) w wierszu Złota. Stan: otwarte.
4. **Testy danych nie są uruchamiane przez cargo**: `rust-port/engine/Cargo.toml:11` ma `autotests = false`, a `tests/data_compliance.rs`, `tests/data_terrain_map.rs`, `tests/data_entity_ids.rs`, `tests/data_loader.rs`, `tests/data_buildings_tech.rs`, `tests/data_units_combat.rs`, `tests/data_civilizations.rs`, `tests/data_economy_society.rs` nie mają wpisu `[[test]]`. Dispatch wymaga „cargo test bez nowych czerwonych”; te testy de facto nie biegną. Do rozstrzygnięcia: dopisać `[[test]]` (zmiana Cargo.toml, poza bieżącym zakresem danych) — zgłoszenie dla orkiestratora.
5. **Sparse worktree**: `tests/bridge_contract.rs` wymaga `src-tauri/` (`../../../src-tauri/src/lib.rs`), którego nie ma w sparse worktree tematu. Bramka mostu nie jest uruchamialna w tym worktree; do uruchomienia z pełnego checkoutu lub po dodaniu `src-tauri` do sparse.
6. **Plik `earth-mask-source.png`** (pin `gra/data/`) nie jest JSON, więc poza liczbą 41; port nie ma pliku w `rust-port/engine/data/` (`ls`). Do rozstrzygnięcia w tabeli (czy port go potrzebuje).

## Uwagi procesowe
- Commit trailers: system wymaga `Co-Authored-By: Claude Haiku 5.5` (faktyczny model tej sesji to Haiku 5.5), a zadanie wskazywało Sonnet 5.6. Użyto trailera zgodnego z faktycznym modelem: Haiku 5.5. Rozbieżność zgłaszam orkiestratorowi.
- Plik `11-evaluator-r1.md` (zewnętrzny, niescommitowany) pozostawiony poza commitem.
- Pliki zmienione tylko w napisach; żadne klucze, liczby i struktury JSON nie zostały zmienione w tej rundzie, poza brakiem zmian w strukturach Rust (żadnych).

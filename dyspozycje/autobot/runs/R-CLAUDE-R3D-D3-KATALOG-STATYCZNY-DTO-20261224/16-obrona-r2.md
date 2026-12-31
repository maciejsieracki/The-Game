# 16 — Obrona R2 · R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224
GOAL: Odpowiedzieć na oba zarzuty Evaluatora rundy 2 i naprawić je w granicach allowlisty, bez zmian kodu, testów i plików danych.
ZMIANY/COMMIT: commit `ea6194eb7e69e2f63d60f459ee3b33faf9f83628` na gałęzi `claude-wip/d3-katalog` (baza `5e6557b43`), 2 pliki, 6 dodanych / 3 usunięte linie:
- `src-tauri/frontend-v2/src/viewmodel/types.ts` — tylko komentarze JSDoc (linia 230 i blok przy `terrainImprovementWorkCost`, linie 249–256).
- `dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224/14-operator-r2.md` — jedna linia (95), treść raportu sekcji 2.
Ten raport (`16-obrona-r2.md`) zapisany narzędziem Write; nie jest włączony do commita.
TESTY:
- `git diff --check` — czysto.
- `tsc --noEmit` w `src-tauri/frontend-v2` (node_modules w worktree) — EXIT=0. Log: `/tmp/claude-0/s/895838939024/scratchpad/tsc-r2-obrona.log`.
- Nie uruchamiano cargo (zero zmian w Rust) ani `npm run check` / `node --test` (zmiana wyłącznie komentarzy; `tsc` potwierdza, że plik się parsuje i typy są bez zmian).
- `.target` nie powstał w worktree (brak bramek cargo w tej rundzie).
- Dowody faktów: patrz sekcja ODPOWIEDZI.
BLOKADY: brak.
RUNDY: 2/5
NASTĘPNY KROK: Evaluator — ponowna weryfikacja commita `ea6194eb7` i odpowiedzi 1–2; następnie Final Control.
DEPLOY/PUSH: NIE WYKONANO

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ — komentarze `terrainImprovementWorkCost` były nieaktualne, poprawione w `types.ts`.
   - Producent istnieje: `rust-port/engine/src/domain/static_catalog_view.rs:725` (`pub fn terrain_improvement_work_costs`), wywołanie w :148 wewnątrz `static_catalog_from_sources` (:103). Ścieżka: `rust-port/engine/src/bridge.rs:2373` (handler `static_catalog`) → `static_catalog_from_embedded()` → `static_catalog_from_sources` → `terrain_improvement_work_costs`. Usunięto „Producent Rust: NIE_ZMIERZONO (kolejka P6)”; wpisano „producent Rust = `terrain_improvement_work_costs` …, wpięty w `get_static_catalog`”.
   - Fallback zweryfikowany w kodzie: `src-tauri/frontend-v2/src/ui/entityCards/improvementAdapter.ts:97-101`, linia 100 `return scaled ?? raw;`. Komentarz doprecyzowuje sugerowane sformułowanie Evaluatora: brak klucza oznacza wiersz bez liczbowego `koszt_praca` w danych silnika ALBO nierozpoznaną nazwę klucza (`improvementKeyOf` zwraca `undefined`, co też daje wartość surową). Sugestia „brak klucza = brak wiersza z liczbowym koszt_praca” bez tego doprecyzowania byłaby niepełna.
   - Odwołanie `units/setup.ts:239` → `units/setup.ts:246` w `types.ts:230`. Dowód na pinie 07d2fbd72: `git show 07d2fbd72:gra/src/units/setup.ts` → linia 246: `export function categoryOf(`.
   - Uwaga dla Final Control: allowlista mówi dla `viewmodel/types.ts` „tylko zawężenie typów StaticCatalogDto”. Zmiana nie dotyka typów, tylko komentarze pola dodanego przez ten temat (zgodnie z zarzutem „zmiana tylko w komentarzach”). Literalna interpretacja zakresu należy do Final Control.
   - Poza zakresem tego zarzutu (nie zmieniano, tylko odnotowano): dalsze odwołania do `units/setup.ts:239` istnieją w `src-tauri/frontend-v2/src/controller/staticCatalog.ts:35` (plik na allowliście tematu), `src-tauri/frontend-v2/src/ui/entityCards/unitAdapter.ts:39`, `rust-port/renderer/src/models/unit_core/category.rs:26`, `rust-port/renderer/tests/gpu_web_compare.rs:532`, `rust-port/renderer/tests/unit_era_variant.rs:6` oraz w dokumentach `dyspozycje/rust-port/p5/*.md`. Zarzut wskazywał wyłącznie `types.ts:230`. Czy poprawić `controller/staticCatalog.ts:35` w tej rundzie — decyzja orkiestratora.

2. PRZYJMUJĘ — opis `counters` w raporcie Operatora R2 był nieprecyzyjny, poprawiony w `14-operator-r2.md:95`.
   - Przeliczenie (Python w trybie `-I`, pin `git show 07d2fbd72:gra/data/counters.json` = 18 rekordów; silnik `rust-port/engine/data/counters.json` = 17 rekordów):
     - Zbiór rekordów silnika jest podzbiorem pinu. Jedyny brakujący rekord: `Typ atakujący: Falangite, Cel (typ): Spearman, Bonus: +30%, Rodzaj: Atak, Status: potwierdzone` (indeks 13 w pinie). Nadwyżek w silniku brak.
     - Porównanie pozycyjne indeksów 13–16: 6 różnic pól (`Typ atakujący` w indeksach 13, 14, 15; `Bonus` w 13; `Cel (typ)` w 15, 16). Są to skutki przesunięcia po brakującym rekordzie, a nie różne wartości tego samego rekordu. Zapis „różne pola w wierszach 13–16” w poprzedniej wersji był więc mylący.
     - Liczba „7” z poprzedniej wersji nie była rozpisana. Przeliczenie: 6 różnic pól + 1 brakujący rekord.
   - Zmiana: opis w `14-operator-r2.md:95` podaje 18 vs 17, brakujący rekord, przesunięcie pozycyjne, 6 różnic pól i że różnica należy do D6 (plik danych nie jest zmieniany). Zgodnie z zarzutem: dotyczy wyłącznie treści raportu, bez zmian kodu i testów.

## Uwagi procesowe

- Trailery commita: zadanie wskazywało `Co-Authored-By: Claude <noreply@anthropic.com>`, a obowiązująca w sesji instrukcja atrybucji wskazuje `Co-Authored-By: Claude <model> <noreply@anthropic.com>`. Użyto wartości z instrukcji atrybucji sesji (`Claude-Session` bez zmian). Do wiadomości orkiestratora: w razie potrzeby poprawka wartości trailera.
- Zakres: zmieniono tylko wskazane linie, bez refaktoryzacji. Worktree tematu nie został usunięty. Nic nie wypchnięto, nie zmergowano i nie utworzono PR.

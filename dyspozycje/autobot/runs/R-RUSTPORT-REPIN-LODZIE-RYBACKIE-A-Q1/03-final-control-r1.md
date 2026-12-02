# Final Control r1 — REPIN łodzi rybackich A-Q1

**Dispatch:** `f4acbc34f57f7158194a48f1df095d8ebfeaa65e` · **baza Rust:** `b6f6a999bd1983dd638644f68e1479c56cbb9539` · **Web:** `a063997827f7bed2082529a408fa369f571c8442`  
**Kontrola:** niezależny odczyt, własne odtworzenie rzeczywistego `cityYieldPerTurn` przez esbuild 0.28.2 z read-only scratch. Bez Cargo/build/dev i bez modyfikacji repo/worktree.

## Werdykty

1. **ODDAL — dowód rzeczywistego wyniku miasta zamyka brak z pierwszego raportu.** Obrona bundluje rzeczywisty przypięty `economy.ts` oraz jego rzeczywiste importy/dane i wywołuje `tileYield` oraz `cityYieldPerTurn`; w bundle jest 117 wejść z pina. Niezależnie skopiowałem reproduktor do tego katalogu i uruchomiłem go z istniejącym read-only esbuild. Otrzymałem: przy owner era 3, tryb missing i false dają kafel/miasto `(żywność, praca terenu, handel brutto) = (9,8,8)`; tryb true daje `(11,10,10)`. Różnica na wyjściu miasta obejmuje żywność brutto +2, pracę terenu +2, handel brutto +2, finalną pracę +2, naukę +1 i pieniądz +1. Kafel ma bazę terenu `(3,2,2)` i łodzie `(6,6,6)`. To mierzy wpływ przez prawdziwy agregator miasta, więc pierwotne założenie o blokadzie `cityYieldPerTurn` nie utrzymuje się. Wcześniejszy oracle kafla pokrywa wymagane epoki × brak/false/true; sonda pełnego miasta rozszerza rzeczywisty wynik dla epoki 3 i trzech wariantów ustawienia. Kontrola czułości poprzedniego oracle wykryła zmianę food `6→7`; nie utożsamiam żadnej z sond z czerwonym testem Rust.

2. **ODDAL — scenariusz B naprawiono jawnie i kontrola negatywna jest poprawna.** W źródle Rust `owner_era_for` używa resolvera, jeśli podano; bez niego zwraca `player_era` tylko dla owner 0, a `1.0` dla pozostałych. Pętla zapisuje wynik do `WorkedTileImpInput.wlasciciel_era`. Obrona poprawia test owner 7 przez `AdvanceResolvers.owner_era = Some(&resolve_owner_era)` z mapą `7→3`. Jej kontrola negatywna ustawia `owner_era=None` i `player_era=3`, więc kod daje ownerowi 7 epokę 1; przy wzroście w ep. 1 plon łodzi pozostaje bazowy `(9,8,8)`. Callback ma zgodny typ `Fn(i64) -> f64`, a Rust ścieżka używa go tam, gdzie test wymaga. Test samego Rustu nie wykonano, zgodnie z ograniczeniem bez Cargo; w B trzeba utrwalić oba warianty i nie deklarować ich zielonymi przed uruchomieniem testu.

## Granice i legalny zakres B

- **#304:** plan ekonomii opisuje `advance_city_economy`/`run_economy_tick` jako przyszłe wpięcie do `advance_turn` po etapach stanu 0–3; w bazie A-Q1 helper `run_economy_tick_for_game` jest zdefiniowany, ale w `rust-port/engine/src` nie ma produkcyjnego callsite (tylko definicja/delegacja; pozostałe wywołania są testami). A bada istniejący engine helper/loop i nie wprowadza tego wpięcia.
- **#310:** pozostaje przy modelu/trwałym stanie miasta oraz danych potrzebnych do przyszłego tyku. B nie powinno zmieniać `PlayableState`, `PlayableCity`, formatu save/load ani rozstrzygać ich danych. Jawny `ImprovementYieldMode`/flaga może być wejściem technicznym engine API; skąd pochodzi w grze, dopina się w osobnym #304 po spełnieniu zależności #310.
- **Zakres B bez zmiany produktu:** Rust JSON łodzi, reguła skalowania/przekazanie jawnego trybu do `WorkedTileImpInput`/`tile_yield_full`, `TerrainContext` i ich konsumentów (worked-tile tick oraz ranking/zasoby), a także podgląd mapy (`OverlaysWorld` → `map_hex_yield`), żeby preview i tick liczyły to samo. Zmiany ograniczyć do tych modułów, nowych fixture’ów/testów Rust oraz artefaktów osobnego dispatchu. Nie przepinać metadanych starych Q4/Q4c; dodać świeże fixture’y Web A-Q1. Test B ma sprawdzić pozytywny owner 7→3, negatywny None→1 mimo player era 3, oraz missing/false/true dla trybu yield na kaflu i rzeczywistej pętli `advance_city_economy_loop`. Wykluczyć `advance_turn`, adapter #304 i zmiany zapisu #310.

Wybór `FlatEpoch1` dla missing wynika z przypiętego Weba: brak ustawienia starszego zapisu normalizuje się do false. Wzrost włączony zachowuje skalowanie per owner-era. Nie ma tu nierozstrzygniętego wyboru produktu. Legalny następnik: odrębny dispatch **B-Q1** dla implementacji tego kontraktu w engine/testach, po ukończeniu bieżącego testu Cargo i aktualnym odczycie bazy, bez #304/#310.

**Status terminalny:** `PASS` — oba zarzuty oddalone po korekcie i odtworzeniu; zakres A spełniony. To nie jest zgoda na integrację/deploy ani dowód przejścia Rust testów.

## Własne dowody odtworzenia

- [Skrypt odtworzenia](reproduce-city-yield-exact.mjs) uruchomiony jako `ESBUILD_API=/workspace/scratch/9487178d8043/civ-stone-check.kagImX/gra/node_modules/esbuild node /workspace/scratch/62ccd77a6698/fishing-a-final-control/reproduce-city-yield-exact.mjs`.
- [Log](fc-city-yield-exact-source.log) i [JSON wejść/wyników](city-yield-exact-source.json); JSON potwierdza pin A-Q1 i 117 rzeczywistych wejść bundla.
- Rust owner era: `turn_economy_advance.rs:143-149`; zastosowanie w tyku: `turn_economy_loop.rs:572-594`; tryb jest dziś nieobecny z `TerrainContext` (`turn_economy_territory.rs:47-50`) i osobno musi wejść do `overlays_view.rs::map_hex_yield` (`:602-610`).

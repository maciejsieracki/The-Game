# Operator r1 — REPIN łodzi rybackich

**Run:** `R-RUSTPORT-REPIN-DRYFT-LODZIE-RYBACKIE-ROZP-Q1` · **wynik rozpoznania:** PASS-WITH-NOTES · **zakres:** odczyt Git + wąska sonda Node; bez zmian w grze, Cargo, build/dev, branch checkout ani publikacji.

## Piny i pochodzenie

| Rola | Pełny SHA | Odczyt |
|---|---|---|
| Dispatch | `d4b392b02f3b1760e713388b1aa1f9924848eb4b` | `dyspozycje/autobot/runs/R-RUSTPORT-REPIN-DRYFT-LODZIE-RYBACKIE-ROZP-Q1/00-dispatch.md` |
| Web historyczny (pomiar 6/6/6 i era-growth) | `07d2fbd72f758705f8e1d59cc4968027ffbafe75` | lokalny obiekt Git; brak checkoutu |
| Web porównawczy (aktualny pin wskazany w dispatchu) | `a063997827f7bed2082529a408fa369f571c8442` | lokalny obiekt Git; brak checkoutu |
| Rust baza | `98136c80b643fb256f6fa012386961586722b147` | lokalny obiekt Git; brak checkoutu |

Oba Web piny i Rust baza przechodzą `git cat-file -t …^{commit}`. SHA blobów: Web `terrain-improvements.json` — `98a9b591f8ec123e1ca6637aa942bbf3681d7bd8` (07d2) / `873488af12815379b97f5e93b2e3ad053b4fe026` (a063); Rust `terrain-improvements.json` — `4dd8131ce7f506adeba9211ae9120c7d3d9acc07`. Repo wyjściowe pozostało na `rust-port/parity-v2` (za `origin` o 4 commity), bez zmian w indeksie/drzewie.

## Wynik porównania

- Web dane w obu pinach: `gra/data/terrain-improvements.json:237-243`, `lodzie_rybackie.bonus = { zywnosc: 6, praca: 6, handel: 6 }`. Różnicy danych łodzi między pinami nie ma.
- Web historyczny 07d2: `terrain-improvements.ts:137-146` skaluje dodatnie żywność/pracę/handel o +1 w epokach 2 i 3; `economy.ts:464-472` przekazuje bonus z JSON i epokę właściciela. Wynik przy pustym bazowym plonie: era 1 `6/6/6`, era 2 `7/7/7`, era 3 `8/8/8`.
- Web porównawczy a063: dodany `isEraRebalanceImprovementFlat()` (`econ-era-rebalance.ts:67-71`) omija skalowanie, gdy flaga rebalansu jest aktywna, parametr `przychodyUlepszenStałeEpoka1` jest true, a `wzrostSurowcowZEpokaActive` jest false. `gra/data/econ-era-rebalance-params.json` ma `eraRebalansAktywny=true`, `przychodyUlepszenStałeEpoka1=true`; zmienna wzrostu startuje jako false (`econ-era-rebalance.ts:48`). **Efektywna konfiguracja domyślna a063 daje 6/6/6 we wszystkich epokach.** Jeśli flaga jest OFF albo nowa gra ustawia `wzrostSurowcowZEpoka=true`, reguła wraca do `6/6/6 → 7/7/7 → 8/8/8`. `main.ts:50743,52692` ustawia tę zmienną z parametrów nowej gry/zapisu. To jest rzeczywisty kontrakt a063, nie tylko zmiana w opisie JSON.
- Rust baza: `rust-port/engine/data/terrain-improvements.json:234-240` nadal podaje `2/3/3`; `src/domain/improvements.rs:437-442` ma taki sam wariant hardcoded `FishingBoats`. Funkcja `improvement_yield_for_era` (`improvements.rs:837-847`) zawsze stosuje historyczne +1 dla epok 2/3 i nie modeluje flagi ani ustawienia wzrostu. Zatem przy domyślnej konfiguracji a063 Rust i Web różnią się w bazie o `4/3/3`; w epokach 2/3 Rust katalog daje `3/4/4` i `4/5/5`, wobec Web `6/6/6`. Przy legacy/growth Web Rust nadal ma bazę za niską (np. era 1 `2/3/3` zamiast `6/6/6`).

## Funkcja Web i ścieżka produkcyjna

Web jest jednoźródłowy w danych plus funkcji helper:

`terrain-improvements.json` → `improvementYieldForEra` → `applyImprovementBonus(es)` (`terrain-improvements.ts:137-180`, a063:258-300) → `tileYield` (`economy.ts:440,477-482`) → `cityYieldPerTurn` (`economy.ts:863,882`) → `advanceCityEconomy` (`turn-economy.ts:2634,3075`) → wywołanie końca tury z `main.ts:44274`.

Rust ma dwie podobne definicje, ale różny status produkcyjny:

1. **Konsument rzeczywistej gospodarki:** `terrain_map.rs:12` włącza plik JSON przez `TERRAIN_IMPROVEMENTS_JSON`; `improvements.rs:600-637` parsuje go do `ImprovementCatalog` (OnceLock). `economy_yield.rs:801,856-865` → `apply_improvement_bonuses_era` → `ImprovementCatalog.row(key).bonus` (`improvements.rs:882-904`) to dokładny odpowiednik bonusu pola. `turn_economy_territory.rs:146-163` składa `hex_tile_yield`; `turn_economy_loop.rs:475-502` jest pętlą tury i `:572-595` buduje wejściowe worked tiles; `:747-754` wywołuje `city_yield_per_turn_from_worked_imp`, który sumuje `tile_yield_full` (`economy_yield.rs:904-965`). `turn_economy_tick.rs:280` woła `advance_city_economy_loop`. Ten łańcuch dociera do wyniku miasta, a nie kończy się na helperze testowym.
2. **Enum `production_for(FishingBoats)`:** `improvements.rs:339,437-442`, wrapper `improvement_production` i eksport `lib.rs`/`domain/mod.rs`; w całym Rust `src/` nie ma wewnętrznego wywołania tego wariantu z pętli gospodarki. Widziane użycia wewnątrz crate’a to definicje/eksporty i `tests/improvements.rs`. Zmiana samego enumu nie naprawi produkcyjnego łańcucha katalogu; warto jednak wyrównać go jako publiczne API i objąć bezpośrednią asercją.

`production_for` kontra `ImprovementCatalog` nie są dowodem wzajemnej zgodności: realny tick bierze JSON, a enum to równoległa hardcoded definicja. Reguła flagi jest kolejną zależnością; zgodność samego JSON nie wystarczy.

## Testy i wektory zależne

- Web `gra/tools/improvement-era-scaling-test.cjs` jawnie wyłącza flagę rebalansu (`setEraRebalanceEnabledForTest(false)`, linie 57-58) i sprawdza growth/warstwy/ścieżkę worked tiles. Tabela `YIELD_TABLE` obejmuje `lodzie_rybackie: T(6)` (linia 82), zatem ten test opisuje tryb legacy. `gra/tools/econ-era-rebalance-test.cjs` testuje ON/OFF (sekcje E2/E3), ale kotwiczy tylko tartak/farmę, nie łodzie. Dodać łodzie do obu trybów, z wierszem 6/6/6 i 6/7/8 odpowiednio, oraz pokryć `wzrostSurowcowZEpoka` ON przy domyślnej fladze.
- Rust `tests/improvements.rs:115-158` testuje kilka enumów, ale nie `FishingBoats`; `:261-276` też nie. Dodać asercję na publiczny `production_for(FishingBoats)`, jako test enumu, nie ticka.
- Rust `tests/p6_repin_d2_imp.rs` jest bezpośrednim kontraktem `tile_yield_full` / sum miejskich / pełnego `cityYieldPerTurn`. Jego fixture `tests/p6_repin_d2_imp_vectors/imp-main.json` deklaruje Web pin `91dc998a`, ma 257 wystąpień klucza `lodzie_rybackie`; to źródło jest starsze niż a063. Odświeżyć wybrane wektory z pełnym pinem a063 i zawrzeć łodzie w epokach 1/2/3 oraz efektywnej fladze ON i growth toggle ON.
- Rust produkcyjny test `tests/p6_adv_q4_pipeline.rs` wykonuje `advance_city_economy_loop`, ale jego JSON wektorów jest pinowany do Web `4bbef081d`; do testowalnego dowodu pełnego ticka dodać/odświeżyć minimalny scenariusz z worked shallow-water tile i łodziami, output `food/work/trade` miasta. Wektor `p6_adv_q2a` obejmuje worked magazyn/teren (drewno/kamień/glina), więc sam nie dowodzi premii food/work/trade łodzi.

## Plan red → green → mutacja

1. **Red:** dodać minimalny wektor wybranego tile z wyłącznie `lodzie_rybackie` oraz owner-era; oczekiwane z Web a063 domyślnie: +6/+6/+6, obecny Rust katalog: +2/+3/+3 (era 1), następnie test konfiguracji growth: Web +6/+7/+8, Rust bez flagi i z bazą +2/+4/+5. Test enumu obecnie także wykaże 2/3/3 kontra docelowa baza 6/6/6.
2. **Green:** wyrównać Rust JSON i eksportowany wariant enum do 6/6/6; odwzorować skuteczną bramkę `isEraRebalanceImprovementFlat`/`wzrostSurowcowZEpoka` w regule Rust z wejściem adekwatnym do save/new-game; wygenerować wektory z Web pin a063 i przeprowadzić jeden pełny `advance_city_economy_loop` case. Nie wystarczy ustawić Rust na stałe 6, bo ustawienie wzrostu w Web może włączyć 6/7/8.
3. **Mutacja:** zmienić pojedynczą wartość food łodzi w fixture/katalogu (np. 6→5) albo usunąć flat gate. Test kafelka powinien paść na delta, a test pełnego ticka na food; test mutacyjny uznać za czuły wyłącznie, gdy każda z tych zmian zostaje wykryta.

Kandydat na późniejszy Rust zakres: `engine/data/terrain-improvements.json`, `engine/src/domain/improvements.rs` (helper flagi + `FishingBoats` enum), istniejące `p6_repin_d2_imp` vectors/generator oraz minimalny scenariusz `p6_adv_q4`. Nie uruchamiano `cargo test` ani żadnego testu repo.

## Granice i dowody wykonania

- Granica #304/#310: w zweryfikowanym łańcuchu łodzi nie znaleziono symbolu ani bezpośredniego wywołania tych tematów. Wspólny punkt to istniejąca pętla ekonomii (`advance_city_economy_loop`); wszelkie zmiany #304/#310 w tej pętli trzeba uwzględnić przy późniejszej integracji. Nie scalano ani nie dotykano żadnej ich gałęzi/worktree. Wymaga potwierdzenia przez właściciela tych tematów, jeśli ich zakres obejmuje worked-tile yields.
- Wąska sonda uruchomiła wycięte, niezmienione funkcje eksportowane Web (`improvementYieldForEra`, `applyImprovementBonus`, `applyImprovementBonuses`) oraz dokładne JSON-y obu pinów pod Node `v24.22.3 --experimental-strip-types`. Wyniki i czułość są w `web-probe-output.txt`; skrypt odtwarza je z Git: `node fishing-operator/web-fish-probe.mjs` z katalogu scratch nadrzędnego repo. Mutacja wejścia food `6→7` daje output `+1`, więc sonda wykrywa zmianę. Sonda nie uruchamia pełnego `tileYield` ani turn tick; te ścieżki potwierdzono statycznym łańcuchem i trzeba nimi objąć Rustowe wektory.
- Brak budowania/dev gry, Cargo, checkoutów, fetchu lub zapisów do repo. Końcowy `git status --short --branch` nadal `## rust-port/parity-v2...origin/rust-port/parity-v2 [behind 4]` bez zmian.

**Następny krok:** niezależny Evaluator powinien sprawdzić różnicę a063 (flaga i ustawienie nowej gry), Rust produkcyjny łańcuch oraz zakres wektorów zanim osobny dispatch kodu zamówi zmianę.

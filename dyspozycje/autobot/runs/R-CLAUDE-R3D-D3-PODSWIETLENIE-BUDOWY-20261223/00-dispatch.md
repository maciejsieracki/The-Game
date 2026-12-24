# DISPATCH R-CLAUDE-R3D-D3-PODSWIETLENIE-BUDOWY-20261223 (dział D3 SILNIK-DTO, pozycja 23)
RUNDA: 1/5. DATA: 2026-12-23. DOMAIN: GAME. ŚCIEŻKA: A (Workflow). MODEL: OPUS/low na wszystkich etapach.
WYZWALACZ: przydział orkiestratora (ZADANIA-DZIALOW.md, D3 poz. 23); zwolnił się slot po D3-18.
BAZA: 06609e9ace5ad3b9063a643f6206a8ee61e6934f (wip).

## KONTEKST (wstępny odczyt, do potwierdzenia)
- `improvement_build_state` w rust-port/engine/src/domain/render_frame.rs (ok. 1467-1575) buduje wejście podświetlenia budowy z `zloze: None`, bez rzek (`BuildMap::new(hexes, Vec::new())`), choć stan niesie je w `map.features` (rzeki, krawędzie, ścieżki, złoża, deposit_min_era; używa ich już `snapshot_map_of` ok. 394-455). Nieaktualne są też wpisy RENDER_FRAME_STATE_DEFAULTS (ok. 288, 344) i komentarze.
- Web pin 07d2fbd72: gra/src/main.ts `refreshBuildHighlight` :16351, `createImprovementBuildApi` :16293-16337; map/improvement-build.ts (:1415 i reguły rzek oraz złóż); render/buildHighlight.ts.
- Równolegle: D3-8 (gałąź rust-port-wip/claude-d3-zloza-era-dto-fc) zmienia inne miejsca render_frame.rs; D4-7 TERENY-8 zmienia terrain/overlay; D6-21 pisze komendy budowy ulepszeń.

## NAJPIERW
Stan PRZED (testy z BRAMKI) i tabela: każda reguła improvement-build.ts zależna od rzeki, krawędzi rzeki, ścieżki rzeki, złoża i epoki złoża -> linia weba -> odpowiednik w porcie (linia) -> czy dziś dostaje dane ze stanu. Sprawdź, czy web w tej regule patrzy na surowe złoże, czy na złoże widoczne w epoce.

## GOAL
Podświetlenie heksów pod budowę ulepszenia w GetRenderFrame wskazuje dokładnie te heksy, które wskazałby web dla tej samej mapy ze złożami i rzekami.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Tabela z „NAJPIERW” w raporcie, wszystkie reguły zależne od rzek i złóż.
2. Stan budowy dostaje złoża i rzeki z map.features tak jak web z hex.zloze i hex.rzeka; bez drugiej kopii reguł i bez drugiej kopii konwersji, jeśli da się użyć istniejącej.
3. Test parytetu: na mapie z generatora ze złożami i rzekami, dla każdego typu ulepszenia, zbiór heksów równy wektorom wygenerowanym z kodu weba na pinie (generator wektorów w teście; gra/ czytane tylko przez git show). Wektory zawierają przypadki, w których złoże albo rzeka zmienia wynik w obie strony (heks dochodzi i heks odpada).
4. Test przez most (GetRenderFrame w trybie budowy), nie tylko funkcja wewnętrzna.
5. Mutacje: z powrotem `zloze: None`, osobno brak rzek, czerwienią test.
6. RENDER_FRAME_STATE_DEFAULTS i komentarze opisują stan po zmianie; pozostałe braki (wycinka, granty tras) nazwane bez zmian.
7. Koszt: czas GetRenderFrame w trybie budowy przy 168x120 przed i po, zmierzony tym samym sposobem.
8. Zmiany plonów, ruchu, komend budowy ani gameplayu nie ma. Brak danych w stanie (np. złoża tylko w nakładce) opisz jako kandydata D4/D6, nie naprawiaj.

## ALLOWLISTA
rust-port/engine/src/domain/render_frame.rs (improvement_build_state i to, co konieczne dla niego; wpisy RENDER_FRAME_STATE_DEFAULTS); jeśli to niezbędne dla parytetu odczytu danych: moduł reguł budowy ulepszeń w rust-port/engine/src (nazwij plik i powód w raporcie); nowy test rust-port/engine/tests/r3d_podswietlenie_budowy.rs z katalogiem wektorów r3d_podswietlenie_budowy_vectors/; rust-port/engine/tests/p4_364_render_frame.rs tylko, gdy przypina lukę; dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-PODSWIETLENIE-BUDOWY-20261223/.
NIE: engine/src/bridge.rs (D3-25), map_view.rs i src-tauri/src/render_payload.rs (D3-8, D3-24), playable.rs, save_load.rs, mapgen/** (D4), playable_improvement* i komendy budowy (D6-21), renderer, gra/, WERSJE.md, playbook.json.

## BRAMKI
engine: nowy test, p4_364_render_frame, p4_364_dto_bridge, bridge_contract, testy modułu budowy ulepszeń, --lib; clippy (znany dług: incompatible_msrv w engine/src/bridge.rs:34), fmt zmienionych plików, git diff --check. Wynik obok stanu PRZED. Przed Final Control git merge-tree ze świeżym wip oraz z origin/rust-port-wip/claude-d3-zloza-era-dto-fc.
PLIKI POMOCNICZE: tylko nazwy `podsw-*` w scratchDir (równolegle pracują inne tematy); mutacje cofaj z kopii pliku, nie przez git checkout. CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR, usunięty po bramkach.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz wektorów wygenerowanych z portu zamiast z weba. Zakaz testu na mapie, na której złoża i rzeki nie zmieniają wyniku. Zakaz twierdzenia o webie bez linii. Stopka commitów: Co-Authored-By: Claude <noreply@anthropic.com>, bez nazwy modelu.
## PROCEDURA PRZY FAIL
Konkretny defekt i poprawka, to samo ID i ta sama gałąź; po 5 rundach LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9. Bez pushu, merge, PR i deployu; bez uruchamiania natywnej aplikacji.

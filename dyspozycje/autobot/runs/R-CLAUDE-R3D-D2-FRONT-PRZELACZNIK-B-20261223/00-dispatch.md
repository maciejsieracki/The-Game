# DISPATCH R-CLAUDE-R3D-D2-FRONT-PRZELACZNIK-B-20261223 (dział D2 OKNO, pozycja D2-7)
TEMAT: R-CLAUDE-R3D-D2-FRONT-PRZELACZNIK-B-20261223 · RUNDA: 1/5 · DATA: 2026-12-23 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Przydział orkiestratora (ZADANIA-DZIALOW.md D2 poz. 7) i dyspozycja właściciela z 2026-12-23: co najmniej 3 tematy działu naraz.

## KONTEKST
Część A (R-CLAUDE-R3D-FRONT-PRZELACZNIK-A-20261221, 38d3a0fce) dostarczyła komendy get_map_view/set_map_view/focus_map3d, zapis wyboru w settings.json (MapView::effective: 3D domyślnie, gdy build ma gpu3d, inaczej 2D) i przycisk w UI (controller/mapView.ts). Uwagi FC części A: focus_map3d nieużywane przez front, przycisk jest na ekranie startowym, natywne zachowanie niezmierzone.

## NAJPIERW
Stan PRZED: testy frontu, tsc, testy src-tauri map_view/settings. Potem tabela „ustalenie części A → czy działa w kodzie bazy → dowód plik:linia” dla całej drogi: start gry, brak zapisanego wyboru, zapisane 2D, zapisane 3D, build bez gpu3d, przełączenie 3D→2D i 2D→3D w trakcie gry, nowa gra i wczytanie sejwu, ponowne pokazanie okna 3D.

## GOAL
Gra pokazuje mapę 3D domyślnie, gdy build ma gpu3d, a gracz może w trakcie gry przełączyć 2D/3D w UI w obie strony i wybór przetrwa ponowne uruchomienie.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Tabela z sekcji NAJPIERW w runs/<ID>/tabela-przelacznik.md.
2. Każda luka z tabeli naprawiona; jeśli luk nie ma, zero zmian produkcyjnych i raport „zrobione w części A” z dowodami.
3. Przełącznik jest dostępny podczas gry, nie tylko na ekranie startowym (test frontu na faktycznym montażu w main.ts).
4. Testy dla każdego wiersza tabeli, który da się sprawdzić bez natywnego okna; nowe testy czerwienieją po cofnięciu poprawki.
5. Wiersze wymagające natywnego okna: jawnie NIE_ZMIERZONO.
6. Bramki zielone.

## ALLOWLISTA
src-tauri/frontend-v2/src/controller/mapView.ts i mapView.test.mjs, src-tauri/frontend-v2/src/main.ts (tylko montaż przełącznika), nowe pliki testów przełącznika we froncie, src-tauri/src/settings.rs (tylko MapView), src-tauri/src/lib.rs (tylko komendy widoku mapy), klucze przełącznika w locales, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-FRONT-PRZELACZNIK-B-20261223/**.
NIE: src-tauri/src/gpu3d/** (równolegle D2-2, MARSZ-ANIM, PIXELRATIO), .github/**, renderer, engine, gra/. Potrzebna zmiana w gpu3d: opisz ją w raporcie jako kandydata, nie wykonuj.

## IZOLACJA
Worktree i gałąź claude-wip/d2-przelacznik-b, baza d2d838efc9d26064b290a5962db3d19c51da1184 (wip).

## BRAMKI
Z src-tauri/frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit, npm run test:i18n (gdy zmieniasz locales). src-tauri: cargo test --features gpu3d --lib bez filtra oraz cargo test --lib bez cechy, clippy (znany incompatible_msrv engine/bridge.rs:34), cargo fmt --check; cargo pomijasz tylko, gdy żaden plik .rs nie jest zmieniony. Zawsze git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Istnienie komendy lub przycisku w kodzie nie dowodzi, że gracz ma go w grze: dowodem jest droga od main.ts do wywołania. Test na atrapie modułu bez montażu nie zalicza kryterium 3.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji. Nowy element UI ponad to, co jest z części A, albo zmiana jego wyglądu lub miejsca nierozstrzygnięta przez część A: DECISION_REQUIRED.

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-przelacznik-b-fc → integracja orkiestratora.

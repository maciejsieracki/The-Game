# DISPATCH R-CLAUDE-R3D-D3-ULEPSZENIA-BUDOWA-DTO-20261223 (dział D3 SILNIK-DTO, pozycja 2)
RUNDA: 1/5. DATA: 2026-12-23. DOMAIN: GAME. ŚCIEŻKA: A (Workflow). MODEL: OPUS/low na wszystkich etapach.
WYZWALACZ: przydział orkiestratora (ZADANIA-DZIALOW.md, D3 poz. 2) i polecenie 3 tematów naraz.
BAZA: d2d838efc9d26064b290a5962db3d19c51da1184 (wip).

## KONTEKST
Web pin 07d2fbd72 (wstępny odczyt, do potwierdzenia przez Operatora):
- applyBuildRequest (main.ts:16637-16825) stawia zwykłe ulepszenie OD RAZU (placedImprovements + spawnImprovementMesh); pendingImprovementsTurn służy tylko do cofnięcia w tej samej turze (map/improvement-build.ts, render/buildHighlight.ts:25), nie jest postępem budowy;
- jedyny stan wieloturowy znaleziony w main.ts to wycinka lasu: hexClearingStates + spawnClearingMesh ("+20 Pracy/turę przez 3 tury").
Port: PendingImprovementsTurn istnieje w engine/src/domain/improvements.rs:1203-1290, ale render_frame.rs:1083 mówi, że stan go nie niesie.

## NAJPIERW
Stan PRZED (testy z BRAMKI) oraz pełna tabela z weba z numerami linii: które stany ulepszeń w toku wpływają na OBRAZ mapy 3D (modele, podświetlenia), a które tylko na panel. Sprawdź, co z tego DTO render_session już niesie.

## GOAL
DTO render_session niesie dokładnie te stany ulepszeń w toku (typ, postęp), które web rysuje na mapie; nic ponad web.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Tabela web -> DTO kompletna, z liniami; każdy brak albo dodany, albo uzasadniony brakiem w webie.
2. Dodane pole pochodzi ze stanu silnika; test silnik->DTO: start, kolejna tura, zakończenie, cofnięcie w tej samej turze (o ile silnik obsługuje te komendy). Test czerwienieje po mutacji źródła.
3. Pole przeżywa zapis/odczyt sejwu, jeśli jest częścią stanu trwałego.
4. Rozmiar DTO 168x120 w istniejącym limicie testu; bridge_contract zielony.
Jeśli web nie rysuje żadnego brakującego stanu: wynik "nie dotyczy", bez kodu, tylko raport z dowodem. Jeśli silnik nie ma danej mechaniki (np. wycinki wieloturowej): NIE dopisuj zasad gry, opisz lukę w raporcie jako kandydata na osobny temat.

## ALLOWLISTA
rust-port/engine/src/** tylko DTO render_session i źródło tych danych; rust-port/view-model/src/** tylko to pole; src-tauri/src/render_payload.rs; dekoder DTO w src-tauri/frontend-v2 tylko jeśli zmienia się format drutu; testy tych modułów; dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-ULEPSZENIA-BUDOWA-DTO-20261223/.
NIE: rust-port/engine/src/domain/mapgen/** (D4), src-tauri/src/gpu3d/** (D2), rust-port/renderer/src/** (D1), testy buntu/oblężenia (równoległy temat D3 poz. 5), zasady rozgrywki (D6), gra/.

## BRAMKI
engine: testy dotknięte + bridge_contract; view-model i client jeśli dotknięte; src-tauri --lib jeśli render_payload; front (gdy dekoder): z src-tauri/frontend-v2 `node --test $(find src tools -name '*.test.mjs')`; clippy, fmt, git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz twierdzenia "web tego nie ma" bez wklejonej listy trafień z numerami linii. Zakaz testu, który wstrzykuje wartość do DTO zamiast wywołać ją komendą silnika.
## PROCEDURA PRZY FAIL
Konkretny defekt i poprawka, to samo ID i ta sama gałąź; po 5 rundach LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9. Bez pushu, merge, PR i deployu.

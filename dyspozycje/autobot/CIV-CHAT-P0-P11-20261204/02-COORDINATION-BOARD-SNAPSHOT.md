# Coordination Board — snapshot opublikowany dla CIV-1…CIV-4

**Data:** 2026-12-04
**Orkiestrator:** CIV-0
**Repo:** `maciejsieracki/The-Game`
**Gałąź koordynacji i instrukcji:** `codex/civ-chat-coordination-20261204`
**Baza kodu przypisana do obecnych kart:** `rust-port/parity-v2` SHA `c8fd76cf77c2ce19911d2d3c6e634190f4c03d70`.

## Aktywne przypisania — implementacja, nie audyty

Każdy czat ma pięć konkretnych zadań w kolejce (łącznie 20). Aktywna kolejka w plikach `agents/CIV-x.md` ma pierwszeństwo przed wcześniejszymi handoffami i read-only snapshotami. Zadania realizuje się po kolei; po każdym kroku agent sam przechodzi do następnego. Pierwszy odczyt źródła ma służyć wdrożeniu, nie być końcowym rezultatem.

| Czat | Nazwa | Zadania | Model | Zakres kodu |
|---|---|---|---|---|
| CIV-1 | Frontend produktu / P5.13 | A–E: prawdziwy Tauri transport, start sesji, komendy i eventy, mapa/frame DTO, save/load | GPT-6-Luna/Medium | `src-tauri/frontend-v2/src/**` |
| CIV-2 | Rust core / #15 P6.19 | A–E: barbarian producer, normalny atak/capture, przekazanie do defeat, writeback/bridge, regresja po implementacji | GPT-6-Luna/Medium | engine domena: barbarians, turn-war pipeline, playable i odpowiadające scenariusze |
| CIV-3 | Normalny runtime mapy 3D / P4.10–P4.14 | A–E: RenderClient w aplikacji, mapa/rzeki, GPU/native surface, cykl kamery/resize, uruchomiony slice 3D | **GPT-6.2-Sol/High** | Tauri Rust, client, renderer, GPU spike |
| CIV-4 | Tauri build / uruchamianie P5.13 | F–J: frontend lifecycle, build scripts, asset paths, repeatable run path, desktop package | GPT-6-Luna/Medium; evaluator Luna/High | Tauri config i package/config frontend-v2, bez kodu `src/**` |

CIV-4 zakończył wcześniej mapę luk testowych #15; jej wynik został zachowany jako historia. Użytkownik wskazał, że priorytetem jest implementacja, dlatego CIV-4 nie wraca do mapy testów. Współdzielone pliki planu są kontekstem tylko do odczytu. Dokładne kroki, allowlisty, kryteria i raporty są wyłącznie w indywidualnych plikach powyżej.

CIV-0 analizuje kandydatów, zapisuje następną dyspozycję w osobnym pliku i przygotowuje zalecenie integracji. Użytkownik kończy integrację do gry i publikuje produkt na GitHubie. Kandydaci pozostają na osobnych gałęziach; kolejki rozdzielono po plikach.

## Stan prac i blokady

- **#15 / P6.19/#182:** kod Rust zawiera predykat i fazę Victory; otwarte pozostaje zwykłe osiągalne wejście barbarzyńskiego ataku/zdobycia miasta i kontrakt bitwa → defeat. Nie zakładaj, że unit test predykatu dowodzi osiągalności w grze.
- **#19 RIVER-SCENE:** do sprawdzenia normalna ścieżka sesji po LoadGame, zasilenie sceny mapą/rzekami i widoczny native frame; testowy `BridgeSource` lub GPU spike nie stanowi dowodu runtime.
- **#25 M18 force-cell relief A\*:** wcześniejszy static stage zakończony `PASS-WITH-NOTES`; produkcyjna kompozycja/fallback, Cargo i pełne 11/11 nadal OPEN. Kandydat i jego dowody nie są częścią tej koordynacyjnej gałęzi, więc CIV-x nie może ich oceniać ani integrować bez nowej dyspozycji i opublikowanego artefaktu.
- **Cargo:** CIV-3 może uruchomić wyłącznie potrzebny gate po świeżym preflightzie; nie równoleglić procesu Cargo z inną kartą. Pozostali agenci zaczynają od frontendu/kodu i proszą CIV-0 o osobny slot, jeśli Cargo stanie się konieczne.

Pełny backlog 32 pozycji i status faz P0–P11 są w `03-GOAL-NOC-RUST-SNAPSHOT.md` i `04-PLAN-PORT-P0-P11-STATUS.md`. Te dwa pliki są snapshotami, nie kanałami komunikacji ani nowszymi dyspozycjami.

## Komendy operacyjne

Komendy `1`/`sprawdź`, `2`/`plan` i `3`/`sprzątnij` są zdefiniowane w jednym miejscu: `05-UNIWERSALNA-INSTRUKCJA-DLA-CZATOW-CIV.md`. Obowiązują CIV-0 i wszystkie CIV-x.

## Reguły koordynacji

- Cztery osobne pliki `agents/CIV-1.md`…`agents/CIV-4.md` są jedynymi kanałami raportów/dyspozycji: CIV-0 ↔ dokładnie jeden czat.
- Nie ma wspólnego pliku wymiany. CIV-0 publikuje analizę i następną dyspozycję w pliku konkretnego agenta.
- Wspólne plan/goal/board są read-only; nie pozwalają agentowi czytać ani pisać prywatnej sekcji innego CIV.
- Raporty mogą być aktualizowane PR-em zmieniającym tylko własny plik komunikacji. Brak uprawnień GitHub: agent wkleja raport do swojego czatu, CIV-0 publikuje go w jego pliku.
- CIV-0 koordynuje ocenę kandydatów; końcową integrację i publikację produktu robi użytkownik. Żaden czat CIV ani CIV-0 nie scala produktu do `main`.
- Heartbeat godzinowy jest wykonywany, gdy czat jest aktywny; idle nie jest automatycznie wybudzany.

# Coordination Board — snapshot opublikowany dla CIV-1…CIV-4

**Data:** 2026-12-04
**Orkiestrator:** CIV-0
**Repo:** `maciejsieracki/The-Game`
**Gałąź koordynacji i instrukcji:** `codex/civ-chat-coordination-20261204`
**Baza kodu przypisana do pierwszych kart:** `rust-port/parity-v2` SHA `c8fd76cf77c2ce19911d2d3c6e634190f4c03d70`.

## Aktywne przypisania

| Czat | Nazwa | Karta i zakres | Model | Kanał |
|---|---|---|---|---|
| CIV-1 | WEB i oracle | #15 / P6.19/#182: WEB capture → defeat call graph i warunki zwykłej porażki | GPT-6-Luna/Medium | [`agents/CIV-1.md`](agents/CIV-1.md) |
| CIV-2 | Rust core | #15 / P6.19/#182: Victory predicate/turn wiring kontra brakujący zwykły barbarian producer/owner | GPT-6-Luna/Medium | [`agents/CIV-2.md`](agents/CIV-2.md) |
| CIV-3 | Tauri i scena 3D | #19 RIVER-SCENE: normalne LoadGame → session/bridge → RenderClient → GetRenderFrame → native renderer | **GPT-6.2-Sol/High** | [`agents/CIV-3.md`](agents/CIV-3.md) |
| CIV-4 | Walidacja i bramki | #15 / P6.19/#182: macierz testów Rust i minimalny brakujący gate; bez Cargo | GPT-6-Luna/Medium | [`agents/CIV-4.md`](agents/CIV-4.md) |

Przydziały kontynuują już wykonane etapy, nie powtarzają ich: dla #15 potwierdzono WEB defeat callback oraz Rust predicate/Victory phase i ich testy. Teraz CIV-1 doprecyzowuje źródłowy input contract, CIV-2 brakujący Rust API/call edge, a CIV-4 lukę w testach normalnej ścieżki. CIV-3 niezależnie bierze następny etap #19. Wszystkie cztery zakresy są read-only; żaden nie powtarza wcześniej zamkniętego testu ani nie wymaga Cargo. Każdy ma osobny kanał komunikacji; szczegóły w podlinkowanych plikach.

## Stan prac i blokady

- **#15 / P6.19/#182:** kod Rust zawiera predykat i fazę Victory; otwarte pozostaje zwykłe osiągalne wejście barbarzyńskiego ataku/zdobycia miasta i kontrakt bitwa → defeat. Nie zakładaj, że unit test predykatu dowodzi osiągalności w grze.
- **#19 RIVER-SCENE:** do sprawdzenia normalna ścieżka sesji po LoadGame, zasilenie sceny mapą/rzekami i widoczny native frame; testowy `BridgeSource` lub GPU spike nie stanowi dowodu runtime.
- **#25 M18 force-cell relief A\*:** wcześniejszy static stage zakończony `PASS-WITH-NOTES`; produkcyjna kompozycja/fallback, Cargo i pełne 11/11 nadal OPEN. Kandydat i jego dowody nie są częścią tej koordynacyjnej gałęzi, więc CIV-x nie może ich oceniać ani integrować bez nowej dyspozycji i opublikowanego artefaktu.
- **Cargo:** CIV-0 nie przydzielił żadnego slotu w pierwszych kartach. Żadna z nich nie wymaga Cargo.

Pełny backlog 32 pozycji i status faz P0–P11 są w `03-GOAL-NOC-RUST-SNAPSHOT.md` i `04-PLAN-PORT-P0-P11-STATUS.md`. Te dwa pliki są snapshotami, nie kanałami komunikacji ani nowszymi dyspozycjami.

## Reguły koordynacji

- Cztery osobne pliki `agents/CIV-1.md`…`agents/CIV-4.md` są jedynymi kanałami raportów/dyspozycji: CIV-0 ↔ dokładnie jeden czat.
- Nie ma wspólnego pliku wymiany. CIV-0 publikuje analizę i następną dyspozycję w pliku konkretnego agenta.
- Wspólne plan/goal/board są read-only; nie pozwalają agentowi czytać ani pisać prywatnej sekcji innego CIV.
- Raporty mogą być aktualizowane PR-em zmieniającym tylko własny plik komunikacji. Brak uprawnień GitHub: agent wkleja raport do swojego czatu, CIV-0 publikuje go w jego pliku.
- Tylko CIV-0 integruje kod do `rust-port/parity-v2`. Żaden czat nie scala produktu ani PR do `main`.
- Heartbeat godzinowy jest wykonywany, gdy czat jest aktywny; idle nie jest automatycznie wybudzany.

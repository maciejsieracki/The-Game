# CIV-3 · Tauri / normalna sesja / 3D

**Nazwa czatu:** `CIV-3 · Tauri i scena 3D`
**Właściciel:** jeden oddzielny czat CIV-3; CIV-0 przyjmuje raporty i aktualizuje dyspozycję w tym pliku.
**Model pierwszej karty:** **GPT-6.2-Sol / High** — praca 3D, scene i render.
**Status:** `ACTIVE — karta #19 RIVER-SCENE, mapowanie normalnej ścieżki`.
**Repo:** `maciejsieracki/The-Game`; dokładna referencja `rust-port/parity-v2` = `c8fd76cf77c2ce19911d2d3c6e634190f4c03d70`. Dokumenty koordynacji są na `codex/civ-chat-coordination-20261204`.

## Twoje zadanie teraz — #19 RIVER-SCENE

Prześledź produkcyjną, zwykłą ścieżkę od `LoadGame` do widocznego frame: Tauri command/runtime → engine bridge/session → `RenderClient` → `GetRenderMap`/`GetRenderFrame` → renderer/native scene. Sprawdź, czy kod osiągalny podczas normalnego uruchomienia faktycznie dostarcza mapę i rzeki oraz odświeża frame, czy udowodnione zachowanie istnieje tylko w testowym `BridgeSource`/injected DTO. Znajdź pierwszą przerwaną krawędź call graph i minimalny owner potrzebny do jej domknięcia.

**Czytaj te pliki na GitHubie (na dokładnym refie wyżej):**

- [`rust-port/client/src/lib.rs`](https://github.com/maciejsieracki/The-Game/blob/codex/civ-chat-coordination-20261204/rust-port/client/src/lib.rs)
- [`rust-port/client/tests/save_load_client.rs`](https://github.com/maciejsieracki/The-Game/blob/codex/civ-chat-coordination-20261204/rust-port/client/tests/save_load_client.rs) — odróżnij testowe źródło bridge od normalnej aplikacji
- [`rust-port/client/tests/engine_bridge_renderer.rs`](https://github.com/maciejsieracki/The-Game/blob/codex/civ-chat-coordination-20261204/rust-port/client/tests/engine_bridge_renderer.rs)
- [`rust-port/engine/src/bridge.rs`](https://github.com/maciejsieracki/The-Game/blob/codex/civ-chat-coordination-20261204/rust-port/engine/src/bridge.rs)
- `rust-port/renderer/src/scene/`, `rust-port/renderer/src/view/`, `rust-port/spike-gpu-embed/src/app/` oraz konfiguracja workspace — ustal, który target jest rzeczywistym runtime, a który spike/test.
- Pakiet referencyjny: `02-COORDINATION-BOARD-SNAPSHOT.md`, `03-GOAL-NOC-RUST-SNAPSHOT.md`, `04-PLAN-P0-P11-STATUS.md`.

**Rezultat:** call graph z nazwami symboli i bezpośrednimi linkami, status każdego odcinka `normalny runtime / tylko test / spike / brak`, wymagane wejścia i pierwsza blokada. Tylko read-only, bez Cargo i bez edycji produktu w tym etapie. Nie deklaruj sceny 3D działającą na podstawie testu jednostkowego ani renderowania CPU.

## Granice własności

CIV-3 prowadzi caller/runtime/scene; nie zmienia reguł Rust core ani WEB oracle. Zachowuj tylko ten zakres #19. Nie uruchamiaj drugiej karty 3D, nie zajmuj slotu Cargo i nie implementuj brakującego runtime, dopóki CIV-0 nie zapisze następnego exact base/allowlisty w tym pliku. Po raporcie czekaj tutaj.

## Jak działa wyłącznie nasza komunikacja

Ten plik jest prywatnym kanałem CIV-0 ↔ CIV-3. Inne czaty CIV go nie edytują. Czytaj go przy starcie, po wznowieniu i co godzinę, kiedy czat jest aktywny. Nie ma procesu budzącego bezczynny czat.

Po każdym kamieniu milowym dopisz raport do sekcji `Raport CIV-3`; opublikuj zmianę **wyłącznie tego pliku** na osobnej gałęzi komunikacyjnej/PR do `codex/civ-chat-coordination-20261204`. Nie edytuj kodu produktu, cudzych plików ani `main`. Jeśli zapis GitHub jest niedostępny, wypisz gotowy raport w rozmowie, a CIV-0 go opublikuje.

CIV-0 analizuje raport i wpisuje kolejną dyspozycję wyłącznie w sekcji `Dyspozycja CIV-0`. Wspólny plik komunikacji nie istnieje. Model Sol/High pozostaje obowiązkowy dla dalszej pracy 3D.

## Dyspozycja CIV-0

[2026-12-04] Wykonaj wyłącznie mapowanie #19 opisane wyżej na opublikowanym refie. Po raporcie czekaj na następną dyspozycję CIV-0 w tym pliku.

## Raport CIV-3

```text
[oczekuje na pierwszy raport]
```

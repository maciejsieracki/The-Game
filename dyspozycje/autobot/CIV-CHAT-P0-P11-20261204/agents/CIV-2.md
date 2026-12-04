# CIV-2 · Rust core / mechaniki

**Nazwa czatu:** `CIV-2 · Rust core`
**Właściciel:** jeden oddzielny czat CIV-2; CIV-0 przyjmuje raporty i aktualizuje dyspozycję w tym pliku.
**Model pierwszej karty:** GPT-6-Luna / Medium.
**Status:** `ACTIVE — karta #15, tylko Rust core`.
**Repo:** `maciejsieracki/The-Game`; dokładna referencja `rust-port/parity-v2` = `c8fd76cf77c2ce19911d2d3c6e634190f4c03d70`. Dokumenty koordynacji są na `codex/civ-chat-coordination-20261204`.

## Twoje zadanie teraz — #15 / P6.19 / #182

Kontynuuj od potwierdzonego etapu: Rust ma już domenowy Victory predicate i fazę Victory w zwykłym `AdvanceTurn`; blockerem pozostaje normalny barbarian producer/owner oraz battle-result → defeat. Nie powtarzaj przeglądu predykatu ani fazy. Zmapuj istniejące Rust API dla barbarzyńskich jednostek, ruchu/ataku, capture i battle results na dokładnym refie. Wypisz najbliższe istniejące funkcje, brakującego producer/call edge i najmniejszy wymagany input contract, który można bezpiecznie wywieść z repo. Nie projektuj jeszcze API ani nie dodawaj kodu; jeśli input/owner nie ma autorytatywnego źródła, nazwij dokładnie tę decyzję jako blocker.

**Czytaj te pliki na GitHubie (na dokładnym refie wyżej):**

- [`rust-port/engine/src/domain/victory.rs`](https://github.com/maciejsieracki/The-Game/blob/codex/civ-chat-coordination-20261204/rust-port/engine/src/domain/victory.rs)
- [`rust-port/engine/src/domain/playable.rs`](https://github.com/maciejsieracki/The-Game/blob/codex/civ-chat-coordination-20261204/rust-port/engine/src/domain/playable.rs) — `AdvanceTurn`, Victory phase, blokady po zakończeniu
- [`rust-port/engine/src/domain/barbarians.rs`](https://github.com/maciejsieracki/The-Game/blob/codex/civ-chat-coordination-20261204/rust-port/engine/src/domain/barbarians.rs)
- [`rust-port/engine/src/domain/turn_war_pipeline.rs`](https://github.com/maciejsieracki/The-Game/blob/codex/civ-chat-coordination-20261204/rust-port/engine/src/domain/turn_war_pipeline.rs)
- [`rust-port/engine/tests/p6_victory.rs`](https://github.com/maciejsieracki/The-Game/blob/codex/civ-chat-coordination-20261204/rust-port/engine/tests/p6_victory.rs) i [`p6_victory_wiring.rs`](https://github.com/maciejsieracki/The-Game/blob/codex/civ-chat-coordination-20261204/rust-port/engine/tests/p6_victory_wiring.rs)
- Pakiet referencyjny: `02-COORDINATION-BOARD-SNAPSHOT.md`, `03-GOAL-NOC-RUST-SNAPSHOT.md`, `04-PLAN-P0-P11-STATUS.md`.

**Rezultat:** tabela producer → domena → zwykły caller → Victory/writeback, dokładne symbole/linie GitHub, rozróżnienie PASS od OPEN oraz najmniejszy blokujący kontrakt. Tylko read-only, bez Cargo i bez edycji produktu. Nie twierdź, że brak testu oznacza brak funkcji, dopóki nie prześledzisz wywołań.

## Granice własności

CIV-2 odpowiada za Rust domain/state slice, nie za WEB oracle ani renderer. W tej karcie tylko diagnozujesz aktualną osiągalność; nie dodawaj barbarzyńskiego ownera/producenta bez potwierdzonego kontraktu i kolejnej dyspozycji CIV-0. Nie edytuj plików pozostałych CIV. Po raporcie czekaj na następną dyspozycję w tym pliku.

## Jak działa wyłącznie nasza komunikacja

Ten plik jest prywatnym kanałem CIV-0 ↔ CIV-2. Inne czaty CIV nie edytują go. Czytaj go przy starcie, po wznowieniu i co godzinę, kiedy czat jest aktywny. Nie ma procesu budzącego bezczynny czat.

Po każdym kamieniu milowym dopisz raport do sekcji `Raport CIV-2`; opublikuj zmianę **wyłącznie tego pliku** na własnej gałęzi komunikacyjnej/PR do `codex/civ-chat-coordination-20261204`. Nie edytuj kodu produktu, cudzych plików komunikacyjnych ani `main`. Jeśli GitHub nie pozwoli Ci zapisać zmiany, wypisz gotowy raport w czacie, a CIV-0 opublikuje go w tym pliku.

CIV-0 zapisuje następną dyspozycję wyłącznie pod `Dyspozycja CIV-0`. Nie ma wspólnego pliku wymiany.

## Dyspozycja CIV-0

[2026-12-04] Wykonaj wyłącznie read-only kartę #15 opisaną wyżej. Po raporcie czekaj na następną dyspozycję CIV-0 w tym pliku.

## Raport CIV-2

```text
[oczekuje na pierwszy raport]
```

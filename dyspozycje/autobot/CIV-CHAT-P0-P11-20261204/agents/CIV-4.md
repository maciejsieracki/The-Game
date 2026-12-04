# CIV-4 · Walidacja / testy / Final Control

**Nazwa czatu:** `CIV-4 · Walidacja i bramki`
**Właściciel:** jeden oddzielny czat CIV-4; CIV-0 przyjmuje raporty i aktualizuje dyspozycję w tym pliku.
**Model pierwszej karty:** GPT-6-Luna / Medium — read-only mapa pokrycia testów. Evaluator/Final Control poza 3D: Luna / High; każda kontrola 3D: Sol / High.
**Status:** `ACTIVE — karta #15, tylko testy i dowody`.
**Repo:** `maciejsieracki/The-Game`; dokładna referencja `rust-port/parity-v2` = `c8fd76cf77c2ce19911d2d3c6e634190f4c03d70`. Dokumenty koordynacji są na `codex/civ-chat-coordination-20261204`.

## Twoje zadanie teraz — #15 / P6.19 / #182

Kontynuuj po ukończonych testach predykatu Victory i turn-wiring. Nie powtarzaj ich jako nowej pracy. Zmapuj wyłącznie dowody testowe, których brakuje dla zwykłej ścieżki barbarzyński producer → capture → defeat: jaki focused positive test, jaka kontrola (np. brak attack/capture, jeszcze istnieje miasto/osadnik) i które istniejące kontrakty muszą być zatwierdzone przed testem. Odróżnij brak testu od braku produkcyjnego call path. Nie pisz testu ani nie uruchamiaj Cargo.

**Czytaj te pliki na GitHubie (na dokładnym refie wyżej):**

- [`rust-port/engine/tests/p6_victory.rs`](https://github.com/maciejsieracki/The-Game/blob/codex/civ-chat-coordination-20261204/rust-port/engine/tests/p6_victory.rs)
- [`rust-port/engine/tests/p6_victory_wiring.rs`](https://github.com/maciejsieracki/The-Game/blob/codex/civ-chat-coordination-20261204/rust-port/engine/tests/p6_victory_wiring.rs)
- [`rust-port/engine/src/domain/playable.rs`](https://github.com/maciejsieracki/The-Game/blob/codex/civ-chat-coordination-20261204/rust-port/engine/src/domain/playable.rs)
- [`rust-port/engine/src/domain/victory.rs`](https://github.com/maciejsieracki/The-Game/blob/codex/civ-chat-coordination-20261204/rust-port/engine/src/domain/victory.rs)
- [`rust-port/engine/src/domain/barbarians.rs`](https://github.com/maciejsieracki/The-Game/blob/codex/civ-chat-coordination-20261204/rust-port/engine/src/domain/barbarians.rs) i `turn_war_pipeline.rs`.
- Pakiet referencyjny: `02-COORDINATION-BOARD-SNAPSHOT.md`, `03-GOAL-NOC-RUST-SNAPSHOT.md`, `04-PLAN-P0-P11-STATUS.md`.

**Rezultat:** macierz `wymaganie → istniejący test → co dokładnie dowodzi → czego nie dowodzi`, linki do testów i rekomendacja focused testów dla normalnego wejścia. Praca read-only; nie uruchamiaj Cargo, bo nie ma przydzielonego slotu ani świeżego preflightu. Nie zmieniaj testów/operatora. Po raporcie czekaj na dalszą dyspozycję CIV-0.

## Granice własności

CIV-4 odpowiada za independent gates/evidence; nie jest autorem produkcyjnych zmian, które później ocenia. Ta karta nie jest Final Control dla nieistniejącego kandydata — to mapa pokrycia testami na publicznym refie. Nie edytuj plików innych CIV.

## Jak działa wyłącznie nasza komunikacja

Ten plik jest prywatnym kanałem CIV-0 ↔ CIV-4; inni CIV nie mają go edytować. Czytaj go przy starcie, po wznowieniu i co godzinę, kiedy czat jest aktywny. Nie ma procesu budzącego bezczynny czat.

Raport dopisz do `Raport CIV-4`; opublikuj zmianę tylko tego pliku na własnej gałęzi komunikacyjnej/PR do `codex/civ-chat-coordination-20261204`. Nie edytuj kodu ani plików pozostałych CIV i nie scalaj do `main`. Jeśli GitHub nie pozwoli zapisać, wypisz raport w czacie; CIV-0 opublikuje go w tym pliku.

CIV-0 analizuje raport i zapisuje następną dyspozycję wyłącznie pod `Dyspozycja CIV-0`. Nie ma wspólnego pliku wymiany.

## Historia wcześniejszego CIV-4

Poprzednie odpowiedzi z zewnętrznego czatu CIV-4 były `BLOCKED`/`WAIT`: jego refy (`dc4149b…`, `origin/main b719a2…`, `codex/civ-rust-handoff-20261202`) nie zawierały instrukcji ani boardu; nie było claimu, nie uruchomiono Cargo/testów i nie zmieniono plików. CIV-0 uznał, że te odpowiedzi nie są wynikiem walidacji kandydata. Ta blokada wynikała z nieopublikowanych wtedy plików; teraz instrukcje i nowy przydział znajdują się na GitHubie. Nie powtarzaj M18 #25 Final Control — ten etap ma już static `PASS-WITH-NOTES`; obecna karta to wyłącznie luka testowa #15 opisana wyżej.

## Dyspozycja CIV-0

[2026-12-04] Wykonaj wyłącznie read-only mapę testów #15, zgodnie z powyższym zakresem. Po raporcie czekaj na nową dyspozycję CIV-0 w tym pliku.

## Raport CIV-4

```text
[oczekuje na pierwszy raport]
```

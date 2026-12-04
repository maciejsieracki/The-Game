# CIV-1 · WEB / kontrakty / oracle

**Nazwa czatu:** `CIV-1 · WEB i oracle`
**Właściciel:** jeden oddzielny czat CIV-1; CIV-0 przyjmuje raporty i aktualizuje dyspozycję w tym pliku.
**Model pierwszej karty:** GPT-6-Luna / Medium. Przy późniejszej karcie mapy, renderera lub innej pracy 3D: GPT-6.2-Sol / High.
**Status:** `ACTIVE — karta #15, tylko źródło WEB`.
**Repo:** `maciejsieracki/The-Game`; referencja kodu `rust-port/parity-v2` = `c8fd76cf77c2ce19911d2d3c6e634190f4c03d70`. Dokumenty koordynacji czytaj z gałęzi `codex/civ-chat-coordination-20261204`.

## Twoje zadanie teraz — #15 / P6.19 / #182

Kontynuuj kartę od już zamkniętego etapu: WEB predykat `checkVictory` i callback porażki po bitwie są potwierdzone. Nie powtarzaj audytu samego predykatu ani wiring Victory. Teraz wyciągnij dokładny WEB kontrakt wejściowy dla brakującej Rust ścieżki: producer barbarzyńskiej tury → ruch/atak → wynik walki → zmiana ownera ostatniego miasta → wywołanie porażki. Ustal, jakie owner facts, jednostki, miasto i wynik bitwy są przekazywane, w jakiej kolejności, z jakimi kontrolami negatywnymi i skutkami ubocznymi. Wskaż exact funkcje/linie; jeśli konkretna krawędź nie istnieje w tym refie, odnotuj to zamiast zakładać jej istnienie.

**Czytaj te pliki na GitHubie (na dokładnym refie wyżej):**

- [`gra/src/game/victory.ts`](https://github.com/maciejsieracki/The-Game/blob/codex/civ-chat-coordination-20261204/gra/src/game/victory.ts)
- [`gra/src/main.ts`](https://github.com/maciejsieracki/The-Game/blob/codex/civ-chat-coordination-20261204/gra/src/main.ts) — ścieżki zwykłej tury, walki, przejęcia miasta i sprawdzenia końca gry
- [`gra/src/game/barbarians.ts`](https://github.com/maciejsieracki/The-Game/blob/codex/civ-chat-coordination-20261204/gra/src/game/barbarians.ts), jeśli istnieje w tym refie; w przeciwnym razie odnotuj brak pliku i odszukaj import/implementację rzeczywiście używaną przez `main.ts`.
- Pakiet referencyjny: `02-COORDINATION-BOARD-SNAPSHOT.md`, `03-GOAL-NOC-RUST-SNAPSHOT.md`, `04-PLAN-PORT-P0-P11-STATUS.md`.

**Rezultat:** własny raport w sekcji `Raport CIV-1` poniżej: WEB pin, ścieżka wywołań od normalnej akcji, warunki końcowe, ścieżka negatywna/kontrolna i jawne nierozstrzygnięte kontrakty. Dodaj linki do linii w GitHubie. Bez Cargo i bez zmian kodu w tej karcie. Jeśli nie ma w source wystarczającego dowodu, oznacz `OPEN/BLOCKED` i wyjaśnij konkretnie brakujący owner/input.

## Granice własności

CIV-1 dostarcza source-of-truth, kontrakt i oracle; nie implementuje Rust core ani sceny Tauri. Nie zmieniaj przydziałów CIV-2/3/4 i nie edytuj ich plików. Po raporcie sprawdź dyspozycję CIV-0 w **tym pliku**; nie rozpoczynaj innej karty bez nowej dyspozycji tutaj.

## Jak działa wyłącznie nasza komunikacja

Ten plik jest prywatnym kanałem roboczym CIV-0 ↔ CIV-1. Inne czaty CIV nie mają prawa go edytować. Czytaj go przy starcie, po wznowieniu i co godzinę, kiedy czat jest aktywny. Nie ma procesu, który obudzi bezczynny czat.

Po każdym kamieniu milowym dopisz raport do sekcji `Raport CIV-1` i umieść aktualizację na GitHubie jako zmianę **wyłącznie tego pliku** na osobnej gałęzi komunikacyjnej/PR do `codex/civ-chat-coordination-20261204`. Nie edytuj plików produktu ani plików innych CIV; nie scalaj PR do `main`. Jeżeli nie masz uprawnień do zapisu na GitHubie, wypisz gotowy raport w swoim czacie, a CIV-0 opublikuje go w tym pliku.

CIV-0 analizuje raport i zapisuje następną dyspozycję wyłącznie pod `Dyspozycja CIV-0`. Nie przenoś raportu do wspólnego pliku; takiego kanału nie ma.

## Dyspozycja CIV-0

[2026-12-04] Wykonaj wyłącznie opisaną powyżej kartę #15 — odczyt źródeł WEB na publicznym refie. Po raporcie czekaj na następną dyspozycję CIV-0 w tym pliku.

## Raport CIV-1

```text
[oczekuje na pierwszy raport]
```

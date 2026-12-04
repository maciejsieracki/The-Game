# CIV-3 · Tauri / runtime mapy 3D / P4.6–P4.14

**Nazwa czatu:** `CIV-3 · Tauri i scena 3D`
**Model:** **GPT-6.2-Sol / High** — obowiązkowo dla wszystkich zadań sceny, renderera i integracji 3D.
**Status:** `START NOW — implementacja normalnego runtime mapy 3D (#19 RIVER-SCENE / #20)`.
**Repo:** `maciejsieracki/The-Game`; kod bazowy `rust-port/parity-v2` SHA `c8fd76cf77c2ce19911d2d3c6e634190f4c03d70`. Instrukcje są na `codex/civ-chat-coordination-20261204`.

## Cel

Doprowadź do prawdziwego, normalnego desktop runtime, który po CreateSession/LoadGame tworzy mapę i rzeki oraz prezentuje je jako widoczną scenę 3D. CPU fixture, testowy BridgeSource ani odrębny spike nie są końcowym produktem; wykorzystaj istniejący `civ-client`, `civ-renderer` i `spike-gpu-embed`, przenosząc brakujące elementy do normalnej aplikacji.

## Kolejka — wykonuj po kolei, bez czekania na kolejną zgodę

1. **P4.10-A — podłącz klienta renderowania do aplikacji.** W normalnym runtime Tauri utwórz trwały `RenderClient`/adapter `RenderSource` nad istniejącym `EngineBridge`; po CreateSession i LoadGame pobierz `GetRenderMap` oraz `GetRenderFrame`. Nie pozostawiaj tego tylko w testowym `BridgeSource`.
2. **P4.10-B — zasil scenę mapą i rzekami.** Przekaż mapę/frame DTO do produkcyjnego modelu widoku; zbuduj mesh/warstwy rzek z dokładnych renderer DTO i pokaż je w aktywnej sesji.
3. **P4.11-A — przenieś GPU/native surface do normalnego targetu.** Zintegruj działające rozwiązanie z `rust-port/spike-gpu-embed` z aplikacją produkcyjną; docelowo widok ma pokazywać rzeczywistą scenę 3D, a nie statyczny webowy placeholder lub wyłącznie CPU dane.
4. **P4.11-B — domknij cykl okna.** Obsłuż resize, zmianę kamery/viewport i odświeżenie frame po turze lub LoadGame; dopilnuj poprawnego tworzenia i zwalniania zasobów przy zamknięciu/odtworzeniu sesji.
5. **P4.14 — uruchom i dostarcz slice.** Uruchom właściwy gate GPU/GTK w dostępnej konfiguracji. Jeśli zależność systemowa blokuje runtime, dokończ kod i build targetów, które działają, a w raporcie nazwij precyzyjnie brakujący pakiet/komendę; nie deklaruj native PASS bez uruchomienia.

## Dozwolone ścieżki

`src-tauri/Cargo.toml`, `src-tauri/src/**`, `rust-port/client/**`, `rust-port/renderer/**`, `rust-port/spike-gpu-embed/**`, powiązane konfiguracje tych targetów. Nie zmieniaj `src-tauri/frontend-v2/src/main.ts`, `src-tauri/tauri.conf.json`, engine core ani plików CIV-1/2/4.

## Czytaj najpierw

- `src-tauri/src/lib.rs`, `src-tauri/Cargo.toml`
- `rust-port/client/src/lib.rs` i `rust-port/client/Cargo.toml`
- `rust-port/engine/src/bridge.rs`
- `rust-port/renderer/src/scene/`, `rust-port/renderer/src/view/`
- `rust-port/spike-gpu-embed/src/app/` i jego konfigurację Tauri
- historyczne raporty RIVER-SCENE w `03-GOAL-NOC-RUST-SNAPSHOT.md`; CPU-only slice nie zamyka tej karty.

## Wspólne reguły wykonania tej karty

- Zacznij pracę od razu na wskazanym refie; krótki odczyt źródła służy wejściu do implementacji. Nie kończ karty raportem, mapą testów ani listą propozycji.
- Realizuj kolejno zadania z kolejki poniżej. Po ukończeniu jednego przechodź do następnego bez czekania na CIV-0. Przy nierozstrzygnięciu źródłowym zrób minimalny, zgodny z istniejącym kontraktem krok i kontynuuj pozostałe niezależne zadania.
- Wprowadzaj kod produktu na własnej gałęzi kandydującej, opartej na `rust-port/parity-v2` wskazanym SHA; nie edytuj `main` ani gałęzi koordynacyjnej. CIV-0 analizuje kandydatów i przygotowuje zalecenia; użytkownik wykonuje końcową integrację do gry i publikuje produkt na GitHubie.
- Zmieniaj wyłącznie dozwolone ścieżki swojej karty. Nie przejmuj plików przypisanych innym CIV. Jeśli konieczna zmiana poza allowlistą blokuje funkcję, przygotuj mały interfejs/patch i zgłoś dokładną zależność w raporcie, po czym rób pozostałe kroki.
- Najpierw kod zachowania produkcyjnego; test lub build jest kontrolą gotowej zmiany, nie samodzielnym celem. Zapisuj każdy ukończony krok jako commit lub wyraźny zakres diffu, zachowując możliwość przeglądu.
- Po każdym ukończonym zadaniu dopisz w tym pliku raport: wykonane zachowanie, zmienione ścieżki, commit/candidate SHA, wynik uruchomienia (jeśli możliwy), następny numer zadania i konkretny blocker (jeśli występuje). Wysyłaj własny plik przez PR zmieniający tylko ten plik do gałęzi koordynacyjnej; jeżeli brak uprawnień, wklej raport do swojego czatu, a CIV-0 go opublikuje.
- Odczytuj swój plik przy starcie, wznowieniu i co godzinę podczas aktywnej pracy. Nie istnieje mechanizm budzący bezczynny czat; po wznowieniu sprawdź najnowszą sekcję `Dyspozycja CIV-0`.
- Nie edytuj plików CIV innych agentów. Nie ma wspólnego kanału wymiany. CIV-0 publikuje ocenę i następną dyspozycję w tym indywidualnym pliku. Komendy `1`, `2`, `3` wykonuj zgodnie ze wspólną instrukcją `05-UNIWERSALNA-INSTRUKCJA-DLA-CZATOW-CIV.md`, ograniczając odczyt i zapis do swojego kanału.

## Raport / przebieg

```text
[agent: uzupełnij po każdym zadaniu; wpisz aktualny SHA i następny krok]
```

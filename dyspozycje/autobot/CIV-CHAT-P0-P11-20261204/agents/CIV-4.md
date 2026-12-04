# CIV-4 · Tauri build / uruchamianie P5.13

**Nazwa czatu:** `CIV-4 · Tauri build i uruchomienie`
**Model:** GPT-6-Luna / Medium. Kontrola jakości poza 3D: GPT-6-Luna / High. Jeżeli przejmiesz zadanie 3D, GPT-6.2-Sol / High.
**Status:** `START NOW — pięć zadań implementacyjnych desktop delivery`.
**Repo:** `maciejsieracki/The-Game`; kod bazowy `rust-port/parity-v2` SHA `c8fd76cf77c2ce19911d2d3c6e634190f4c03d70`. Instrukcje są na `codex/civ-chat-coordination-20261204`.

## Cel

Spraw, żeby zwykły build i uruchomienie aplikacji Tauri korzystały z `frontend-v2`, a nie starego `src-tauri/frontend`. To praca wdrożeniowa/konfiguracyjna; nie kończ jej kolejną mapą testów.

## Kolejka — wykonuj po kolei, bez czekania na kolejną zgodę

1. **P5.13-F — frontend lifecycle.** Ustaw w `src-tauri/tauri.conf.json` poprawne `beforeDevCommand`, `devUrl`, `beforeBuildCommand` i `frontendDist` dla Vite `frontend-v2`; nie zmieniaj kodu `main.ts` CIV-1.
2. **P5.13-G — skrypty i zależności narzędziowe.** Dopasuj istniejące skrypty `src-tauri/frontend-v2/package.json` do Tauri CLI (dev/build) i sprawdź, czy root `src-tauri` ma właściwe polecenia. Nie dodawaj nowego frameworka, jeśli wystarcza istniejący Vite/Tauri.
3. **P5.13-H — zgodność assetów.** Ustaw ścieżki assetów tak, by frontend działał zarówno pod Vite dev serverem, jak i z wbudowanego `frontend-v2/dist`; usuń nieaktualne odwołania konfiguracji do starego katalogu z bundle path.
4. **P5.13-I — powtarzalny run path.** Dopisz dokładne polecenia dev/build/bundle i wymagania środowiska do `src-tauri/frontend-v2/README.md` (utwórz, jeśli brak). Upewnij się, że wszystkie ścieżki są względne do repo i nie wymagają prywatnych plików.
5. **P5.13-J — zamknięcie desktop package.** Uruchom niecargo frontend build i dostępny Tauri config/build gate. Napraw błędy z własnych plików; jeżeli GTK/WebKit lub systemowy pakiet blokuje pełne uruchomienie, pozostaw poprawny konfig i zgłoś dokładny brakujący pakiet, nie kończ samym raportem.

## Dozwolone ścieżki

`src-tauri/tauri.conf.json`, `src-tauri/frontend-v2/package.json`, `src-tauri/frontend-v2/vite.config.ts`, `src-tauri/frontend-v2/README.md`, oraz `src-tauri/package.json` wyłącznie jeżeli już istnieje. Nie zmieniaj `src-tauri/frontend-v2/src/**`, Rust crates ani plików pozostałych CIV.

## Czytaj najpierw

- `src-tauri/tauri.conf.json`
- `src-tauri/frontend-v2/package.json`, `vite.config.ts`, `index.html`
- `src-tauri/Cargo.toml`, `src-tauri/src/lib.rs`
- instrukcję CIV-1: jej frontend ma pozostać w `frontend-v2`; nie zmieniaj jej logiki.

## Historia CIV-4

Wcześniejszy raport przekazany przez CIV-4 był mapą read-only luk w testach #15. Zapisuję go jako ukończony etap analityczny, nie jako aktualną pracę. Wskazywał on brak normalnej ścieżki barbarian producer → attack/capture → defeat i sam w sobie nie dowodził braku produkcyjnego call path. CIV-2 teraz implementuje tę ścieżkę; CIV-4 nie wraca do testów #15 ani nie edytuje Rust core.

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

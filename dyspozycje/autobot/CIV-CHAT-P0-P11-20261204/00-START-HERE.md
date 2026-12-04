# Start — koordynacja CIV-1…CIV-4 P0–P11

Stan: 2026-12-04. CIV-0 jest głównym orkiestratorem; CIV-1…CIV-4 to oddzielne czaty. Jedyny wspólny kanał materiałów to repozytorium GitHub, a każdy czat ma **własny plik dyspozycji i raportów** w `agents/`. Nie ma wspólnego pliku wymiany.

## Instrukcja dla każdego czatu

1. Otwórz `05-UNIWERSALNA-INSTRUKCJA-DLA-CZATOW-CIV.md` i dopasuj nazwę czatu do jednej pozycji w jego tabeli. Ten sam komunikat startowy w tym pliku wkleja się wszystkim czatom.
2. Przeczytaj tylko własny handoff i własny plik komunikacji wskazane w tabeli uniwersalnej instrukcji:
   - CIV-1: `handoffs/01-CIV-1-WEB-ORACLE.md` + `agents/CIV-1.md`
   - CIV-2: `handoffs/02-CIV-2-RUST-CORE.md` + `agents/CIV-2.md`
   - CIV-3: `handoffs/03-CIV-3-CALLERY-TAURI-3D.md` + `agents/CIV-3.md`
   - CIV-4: `handoffs/04-CIV-4-WALIDACJA.md` + `agents/CIV-4.md`
3. Wspólne pliki niżej są **referencjami tylko do odczytu**, nie kanałem komunikacji. Czytaj statusy i plan w wersji opublikowanej na tej gałęzi. Nie odwołuj się do lokalnego `/workspace` ani scratch CIV-0.
4. Wykonuj kolejkę z sekcji `Kolejka` we własnym `agents/CIV-x.md` od razu i po kolei. Obsługuj komendy `1`/`sprawdź`, `2`/`plan`, `3`/`sprzątnij` zgodnie z częścią wspólną instrukcji. Raportuj po każdym wdrożonym kroku.
5. Raport i dalsze polecenia zapisuj wyłącznie w swoim `agents/CIV-x.md`. Nie czytaj ani nie edytuj plików komunikacji innych CIV.

## Pliki referencyjne na GitHubie

- `01-PLAN-P0-P11-DISTRIBUTION.md` — podział ról przez wszystkie fazy.
- `02-COORDINATION-BOARD-SNAPSHOT.md` — opublikowany snapshot statusu kart.
- `03-GOAL-NOC-RUST-SNAPSHOT.md` — backlog celu.
- `04-PLAN-PORT-P0-P11-STATUS.md` — szczegółowy plan portu i statusy.
- `05-UNIWERSALNA-INSTRUKCJA-DLA-CZATOW-CIV.md` — reguły wspólne, bez raportów indywidualnych.

Repo i kod: `https://github.com/maciejsieracki/The-Game`. Koordynacja/personalne pliki: gałąź `codex/civ-chat-coordination-20261204`. Aktywne implementacyjne kolejki z 2026-12-04 wskazują bazę kodu `rust-port/parity-v2` SHA `c8fd76cf77c2ce19911d2d3c6e634190f4c03d70`. Jeśli CIV-0 opublikuje nowszą bazę, użyj wyłącznie SHA wpisanego w swoim pliku.

## Komunikacja i aktualizacja GitHub

Każdy plik `agents/CIV-x.md` jest prywatnym kanałem CIV-0 z jednym czatem CIV-x. Raporty wpisuje wyłącznie jego właściciel lub CIV-0. Gdy agent nie ma prawa pushować, wkleja gotowy blok raportu do swojego czatu, a CIV-0 aktualizuje tylko ten indywidualny plik i publikuje commit na gałęzi koordynacyjnej. Nie przenosimy raportów do wspólnego pliku.

Heartbeat jest proceduralny: odczyt własnego pliku przy starcie i raz na godzinę tylko podczas aktywnego czatu. Żaden scheduler nie budzi bezczynnego czatu. CIV-0 analizuje raporty i przygotowuje zalecenia integracyjne; użytkownik kończy integrację do gry i publikuje ją na GitHubie. Agent przekazuje exact candidate SHA lub patch; nie scala produktu.

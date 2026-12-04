# CIV-2 · Rust core / P6.19 barbarzyńcy → defeat

**Nazwa czatu:** `CIV-2 · Rust core`
**Model:** GPT-6-Luna / Medium.
**Status:** `START NOW — implementacja #15 / P6.19 / #182`.
**Repo:** `maciejsieracki/The-Game`; kod bazowy `rust-port/parity-v2` SHA `c8fd76cf77c2ce19911d2d3c6e634190f4c03d70`. Instrukcje są na `codex/civ-chat-coordination-20261204`.

## Cel

Domknij normalną, osiągalną ścieżkę porażki: zwykła tura barbarzyńców → ruch/atak → wynik walki i ewentualne przejęcie ostatniego miasta → produkcyjne sprawdzenie defeat. Wykorzystaj zachowanie przypiętego WEB jako źródło kontraktu. Nie kończ na mapie call graph ani na nowych testach.

## Kolejka — wykonuj po kolei, bez czekania na kolejną zgodę

1. **P6.19-A — przenieś normalny producer.** Na początku sprawdź konkretne funkcje WEB dla barbarians phase, ruchu, wyboru celu, ataku i capture. Następnie przenieś brakujące zachowanie do Rust przy użyciu istniejących snapshotów i barbarian domain; dodaj producer do zwykłego turn pipeline.
2. **P6.19-B — rozwiąż atak i ownership.** Podłącz produkcyjny wynik ataku do właściwego battle/capture resolvera; zmiana właściciela miasta ma przejść przez normalny writeback, nie tylko przez testowy DTO. Zachowaj negatywne guardy WEB (np. brak legalnego ataku lub miasto skutecznie bronione).
3. **P6.19-C — podłącz wynik do defeat.** Przekaż rezultat capture i aktualny stan miast/osadnika do istniejącego Victory phase po właściwym kroku tury. Zaimplementuj warunki końca zgodnie z WEB; nie wymyślaj dodatkowej semantyki.
4. **P6.19-D — dopnij zdarzenie/stan aplikacji.** Upewnij się, że zwykłe `AdvanceTurn` zwraca/utrwala porażkę oraz blokuje dalsze komendy tak jak istniejący kontrakt Rust. Napraw też każdą brakującą propagację wyniku przez bridge, jeśli leży w allowliście.
5. **P6.19-E — domknij slice.** Dodaj zwięzłe scenariusze regresji pozytywny i negatywny dopiero wokół wdrożonej ścieżki; uruchom najwęższy dostępny gate, a potem zgłoś dokładny candidate SHA i ewentualny blocker. Nie zastępuj kodu macierzą testów.

## Dozwolone ścieżki

`rust-port/engine/src/domain/barbarians.rs`, `rust-port/engine/src/domain/turn_war_pipeline.rs`, `rust-port/engine/src/domain/playable.rs`, `rust-port/engine/src/bridge.rs`, nowe moduły domenowe importowane tylko z tych plików oraz odpowiadające im testy/fixtures. Nie zmieniaj WEB, Tauri/frontend, renderer ani plików komunikacyjnych innych CIV.

## Czytaj najpierw

- `gra/src/main.ts`, `gra/src/game/victory.ts` oraz rzeczywiście importowany moduł barbarzyńców — dla zachowania źródłowego.
- `rust-port/engine/src/domain/{barbarians.rs,turn_war_pipeline.rs,playable.rs,victory.rs}`.
- raport CIV-4 z historii tego pliku jako wcześniejszą mapę luki; nie powtarzaj jej.

Jeśli source WEB nie ma pełnego edge, przenieś jednoznaczne istniejące zachowanie, a konkretną brakującą decyzję opisz; równolegle kontynuuj pozostałe implementacyjne kroki.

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

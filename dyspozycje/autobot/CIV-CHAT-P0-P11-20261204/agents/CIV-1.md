# CIV-1 · Frontend produktu / P5.13

**Nazwa czatu:** `CIV-1 · Frontend produktu`
**Model:** GPT-6-Luna / Medium.
**Status:** `START NOW — pięć zadań implementacyjnych P5.13`.
**Repo:** `maciejsieracki/The-Game`; kod bazowy `rust-port/parity-v2` SHA `c8fd76cf77c2ce19911d2d3c6e634190f4c03d70`. Instrukcje są na `codex/civ-chat-coordination-20261204`.

## Cel

Zamień `frontend-v2` z ekranu MOCK/szkieletu w działającą ścieżkę gry z prawdziwym Rust bridge. Wykorzystuj tylko komendy obsługiwane przez `rust-port/engine/src/bridge.rs`. Nie wysyłaj `get_view` ani proponowanych komend, jeśli nie istnieją po stronie engine. Zachowaj MOCK wyłącznie jako jawny tryb developerski.

## Kolejka — wykonuj po kolei, bez czekania na kolejną zgodę

1. **P5.13-A — prawdziwy wybór transportu.** W `src-tauri/frontend-v2/src/main.ts` wybierz `createTauriTransport()` w Tauri; w web preview pokaż czytelny błąd lub włącz MOCK tylko przez jawny przełącznik developerski. Usuń automatyczny MOCK z domyślnego desktop startu i popraw etykietę źródła.
2. **P5.13-B — start prawdziwej sesji.** Zaimplementuj bootstrap `get_state` i `create_session` na typach/envelopach `controller/bridgeTypes.ts` i `rust-port/engine/src/bridge.rs`; wykorzystaj formularz nowej gry, który już istnieje. Po starcie pokaż stan odpowiedzi Rust, zamiast danych `MockViewPayload`.
3. **P5.13-C — komendy w normalnej grze.** Podłącz Koniec tury do `advance_turn`, subskrybuj `engine_state_changed`, odświeżaj widok wyłącznie z autorytatywnego snapshotu i pokaż błąd odrzuconej komendy w UI.
4. **P5.13-D — render-data adapter.** Pobierz `get_render_map` i `get_render_frame` obsługiwanymi komendami, przekaż DTO do istniejącego view-modelu i utrzymuj je po `state_changed`. Jeśli istniejący frontend nie ma odbiorcy tych DTO, dodaj minimalny widoczny panel mapy/ramki w swoim zakresie.
5. **P5.13-E — save/load oraz domknięcie UX.** Podłącz istniejące `save_game` i `load_game {save}` do przepływu UI, bez udawania slotów, jeśli nie ma backendu slotów. Usuń teksty MOCK ze ścieżki Tauri i dopisz krótkie instrukcje uruchomienia developerskiego.

## Dozwolone ścieżki

`src-tauri/frontend-v2/src/**`, `src-tauri/frontend-v2/index.html`, `src-tauri/frontend-v2/README.md`. Nie zmieniaj `src-tauri/tauri.conf.json`, Rust crates ani plików pozostałych CIV.

## Czytaj najpierw

- `src-tauri/frontend-v2/src/main.ts`
- `src-tauri/frontend-v2/src/controller/{index.ts,commands.ts,bridgeTypes.ts,transport.ts,mock.ts}`
- `src-tauri/frontend-v2/src/controller/newGameQueries.ts`
- `rust-port/engine/src/bridge.rs` (kontrakt request/response; źródło nadrzędne)
- `src-tauri/frontend-v2/PORTING-QUEUE.md`

Każdy krok ma kończyć się działającą zmianą produkcyjną i krótkim raportem; nie zatrzymuj się po analizie kontraktu.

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

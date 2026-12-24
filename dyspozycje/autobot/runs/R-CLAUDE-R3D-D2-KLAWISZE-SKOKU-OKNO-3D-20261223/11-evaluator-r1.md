# Raport Evaluatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KLAWISZE-SKOKU-OKNO-3D-20261223 (D2-28)
GOAL: spacja, Esc i N naciśnięte w oknie mapy 3D dają ten sam skutek co w web i co ten sam klawisz w oknie main; zmiana miasta strzałkami działa albo ma wskazany brak źródła.

Główna droga klawisza działa i jest dobrze sprawdzona. Znalazłem jedną wadę do naprawy przed Final Control: N naciśnięte podczas wczytywania zapisu kończy turę we wczytanej grze, a main dalej pokazuje starą turę. Do tego dwie luki w testach.

## ZMIANY/COMMIT

Oceniany commit: `6126b01df2` (kod w `bc0a3d2030`), diff względem bazy `6ae68425f2`: 15 plików, wszystkie z allowlisty. `lib.rs`, `capabilities`, `battle.rs`, `scene.rs`, `map_click.rs`, renderer, engine i `gra/` bez zmian. Kodu nie zmieniałem, niczego nie commitowałem.

## USTALENIA

1. `src-tauri/frontend-v2/src/controller/mapWindowKeys.ts:85-94` (`createEndTurn`): kod nie sprawdza, której sesji dotyczy odpowiedź silnika. Zmierzone w teście z prawdziwym `main.ts`: „Wczytaj”, od razu N w oknie main, zanim przyjdzie `render_session`. Skutek: `load`, potem `turn`; silnik ma turę 2, main pokazuje turę 1, w konsoli tylko `[EndTurn] Error: stale`. Gracz traci turę we wczytanej grze i o tym nie wie. Okno trwa tyle, co całe wczytywanie. N z okna 3D idzie tą samą funkcją. Kryterium 3 (widok main odświeża się tak samo) jest w tym stanie niespełnione. Sąsiedni `foundFirstCity.ts:110` ma takie sprawdzenie.
   Oczekiwana poprawka: odrzucić N, gdy trwa wczytywanie (`saveLoad.busy`), oraz porównać `sessionGeneration` odpowiedzi `get_state` z generacją pokazanej sesji i przy różnicy nie wysyłać `advance_turn`. Samo porównanie wystarczyło w mojej próbie (silnik i widok: tura 1), ale nie zamyka przypadku, gdy wczytanie wejdzie między `get_state` a `advance_turn`. Do tego test „wczytanie i N” dla obu okien.
2. `src-tauri/frontend-v2/src/controller/mapWindowKeys.test.mjs`, atrapa `event.listen` (`rust.onKey = handler`): pamięta tylko ostatni listener. Po podwojeniu `listenMapKeys(...)` w `main.ts` wszystkie 16 testów przechodzi, choć jedna spacja przeskoczyłaby wtedy dwie armie. To luka w kryterium 6. Poprawka: atrapa trzyma listę listenerów i woła wszystkie; ta mutacja ma dać czerwony wynik.
3. `mapWindowKeys.ts:42`: gałąź `defaultPrevented` (web `main.ts:43911`) jest w tabeli jako ZROBIONE, ale usunięcie warunku nie czerwieni żadnego testu, bo stos paneli zatrzymuje zdarzenie wcześniej. Kod jest poprawny. Poprawka: krótki test, że Esc z `preventDefault` nie kasuje zaznaczenia.

## KRYTERIA

| Nr | Wynik | Jak sprawdzone |
|---|---|---|
| 1 | PRAWDA | tabela porównana z `main.ts:43908-44040`, `advanceSeat`, `canPlayerInitiateEndTurn`, `isWorldMapUnitMode`, `cycleToAdjacentPlayerUnit`; braki źródła uzasadnione |
| 2 | PRAWDA | jedna funkcja `cycleUnit`/`nextArmy` dla obu okien |
| 3 | CZĘŚCIOWO | jedna droga i jedna tura w zwykłym stanie; ustalenie 1 |
| 4 | PRAWDA | najpierw lista armii, potem zaznaczenie; Esc kasuje także zaznaczenie sprzed odświeżenia klatki |
| 5 | PRAWDA dla okna 3D | autorepeat, animacja, koniec tury, bitwa, brak sesji, widok 2D. Spacja w main podczas animacji nadal działa: stan sprzed tematu, dane da D2-30 |
| 6 | PRAWDA w kodzie | `Gpu3dHandle::take` wysyła klawisz do jednego odbiorcy; luka testu w ustaleniu 2 |
| 7 | PRAWDA | wspólny `map-keys.json` czytany przez test Node i test Rust; samo `emit_to` NIE_ZMIERZONO |
| 8 | CZĘŚCIOWO | 12 z 14 moich mutacji czerwonych; dwie zielone to ustalenia 2 i 3 |

Zatrzymanie klawiszy podczas bitwy niczego nie psuje: bitwa w oknie 3D nie obsługuje dziś spacji, Esc ani N.

## TESTY

Własny świeży worktree na `6126b01df2`, już usunięty.

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 127 zaliczonych, 0 błędów, 1 pominięty (pomiar wydajności na żądanie) |
| clippy z `gpu3d` i bez (`--all-targets`) | tylko znane `incompatible_msrv` w `bridge.rs:34` |
| `cargo fmt --check`, `git diff --check` | czysto |
| `node --test` (wszystkie `*.test.mjs`) | 258/258 |
| `npx tsc --noEmit` | czysto |

Wyniki zgadzają się z raportem Operatora. Wyniku PRZED (124 i 242) nie powtarzałem.

Mutacje frontu (11): czerwone 9 (brak blokady równoległego końca tury, brak odświeżenia widoku, zgubiony `repeat` w main i w `input.js`, brak blokady 2D, brak Esc, spacja w trakcie końca tury, brak blokady pierwszego miasta, fokus niezdjęty); zielone 2 (podwójny nasłuch, `defaultPrevented`).
Mutacje Rust (3): wszystkie czerwone (klawisz idzie też do pętli, brak blokady bitwy, Esc patrzy na starą klatkę).

Próbne scalenie: D2-34 konflikt w `mod.rs` i `runtime.rs`; D2-29 konflikt w `runtime.rs`; D2-27 bez konfliktów. Zgodne z raportem Operatora.

BLOKADY: brak. NIE_ZMIERZONO: natywne okno Tauri.
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenia 1-3), potem Final Control
DEPLOY/PUSH: NIE WYKONANO

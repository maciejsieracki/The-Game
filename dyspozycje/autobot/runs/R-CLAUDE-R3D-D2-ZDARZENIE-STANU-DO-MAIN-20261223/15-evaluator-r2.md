# Raport Evaluatora, runda 2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-ZDARZENIE-STANU-DO-MAIN-20261223
GOAL: Po każdej zmianie stanu gry wywołanej w oknie 3D minimapa, lista armii i pozostałe zamontowane panele okna main pokazują nowy stan silnika bez działania gracza w main, jak w web.

Poprawka wiersza „Zatrzymaj” jest prawdziwa, a kod działa: wszystkie bramki są zielone. **Do poprawy zostają trzy błędne numery linii web w tabeli.** Treść tych wierszy jest prawdziwa. Aplikacji natywnej nie uruchamiałem (NIE_ZMIERZONO).

## ZMIANY/COMMIT

Oceniany commit: `5dbeb3d0954713cb3dd9b7fac3cf6c8cfdbafa66`, baza `dedd60e834`. Niczego nie poprawiałem ani nie commitowałem.

- Zakres względem bazy: 13 plików, wszystkie na allowliście. Bez `lib.rs`, `scene.rs`, `ui/**`, silnika i `gra/`.
- Zakres względem rundy 1 (`274fbb1a49`): jeden wiersz tabeli i raport Operatora r2. Kod ten sam.

## Poprawka z rundy 1: wykonana

| Twierdzenie wiersza „Zatrzymaj” | Źródło | Wynik |
|---|---|---|
| silnik ma `cancel_planned_march` z `force` | `rust-port/engine/src/bridge.rs:75`, obsługa w `:1634` i `:1841` | zgodne |
| front ma typ komendy | `controller/bridgeTypes.ts:67` | zgodne |
| web: `clearPlannedMarch(selectedId, true)`, „Zatrzymano”, `refreshD1bHud` | `gra/src/main.ts:31729` i dalej | zgodne |
| main nie ma przycisku, który wysyła komendę | we froncie komenda jest tylko w typach | zgodne |

## Ustalenia

1. `tabela-odswiezanie.md`, „Zdarzenia”, wiersz „zaznaczenie jednostki”, oraz „Różnice”, punkt 1: zamknięcie listy armii (`if (!keepListOpen) hideArmyListHud();`) jest w web w linii 7264. Linia 7269 to klamra kończąca funkcję. Poprawka: 7269 → 7264 w obu miejscach.
2. `tabela-odswiezanie.md`, „Różnice”, punkt 2: `lead = group[0]` jest w linii 8241. Poprawka: 8242 → 8241. Ten błąd był już w uwadze 4 mojego raportu r1.
3. `tabela-odswiezanie.md`, „Zdarzenia”, wiersz „rozkaz odrzucony”: linia 31251 to sama klamra, podpowiedź „Cel niewidoczny (mgła).” jest w linii 31249. Poprawka: 31251 → 31249. Linia 31271 jest poprawna: warunek, a zaraz po nim podpowiedź.

Kryterium 1 wymaga wskazań plik:linia, dlatego zgłaszam to do naprawy. Kodu to nie dotyczy i bramek nie trzeba powtarzać.

## Kryteria

| # | Wynik | Co sprawdziłem |
|---|---|---|
| 1 | PRAWDA, poza numerami z ustaleń 1-3 | Pozostałe sprawdzone wskazania web i portu trafne |
| 2 | PRAWDA | 3 mutacje `runtime.rs`, wszystkie czerwone |
| 3 | PRAWDA | Mutacje minimapy, przewinięcia i panelu heksu czerwone. Trybów minimapy port nie ma |
| 4 | PRAWDA | Test pierwszego miasta zielony, mutacja wymiany panelu czerwona |
| 5 | PRAWDA | Mutacje łączenia odczytów, `late` i porównania sesji czerwone; test odpowiedzi w odwrotnej kolejności zielony |
| 6 | PRAWDA | Komendy main bez zdarzenia i bez drugiego odczytu; testy zielone |
| 7 | PRAWDA | Testy D2-43 i D2-28 zielone, okno wyboru przeżywa odświeżenie |
| 8 | PRAWDA, z luką | Pomiar niżej; rysowanie canvasu niezmierzone |
| 9 | PRAWDA | Wspólny `state-event.json` czytają obie strony; po cofnięciu zdarzenia testy czerwone |

## TESTY (własny świeży worktree, już usunięty)

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 173 zielone, 0 czerwonych, 3 pominięte |
| clippy `--all-targets -D warnings`, z `gpu3d` i bez | czyste |
| `cargo fmt --check`, `git diff --check` | czyste |
| `node --test`, wszystkie `*.test.mjs` | 371 zielonych, 0 czerwonych, 1 pominięty (pomiar) |
| `tsc --noEmit`, `npm run check` | czyste |

Liczby zgadzają się z rundą 1.

**Mutacje Rust, 3 z 3 czerwone:** brak zdarzenia po kliku (2 testy), zdarzenie zawsze (9), brak zdarzenia po Escape (3).

**Mutacje frontu, 8 z 8 czerwonych:** brak reakcji na zdarzenie (10 testów), bez minimapy (8), bez `late` (4), bez wymiany panelu miasta (2), bez łączenia odczytów, bez porównania sesji, bez przewinięcia i bez panelu heksu (po 1). Ostatnią powtórzyłem, bo pierwsza próba miała błąd składni.

**Koszt.** Maszyna `vm` (ten kontener, 4 rdzenie, równolegle inne tematy), profil debug, po 5 prób:

| Mapa | `get_state` | `render_session` z JSON |
|---|---|---|
| Standardowa | 60-73 ms | 244-252 ms |
| Super Huge 672x476 | 841-1140 ms | 4880-6241 ms |

Test pomiaru paneli w Node przeszedł na danych Super Huge, ale jego czasów nie zapisałem. Obowiązują wartości z rundy 1 (277-485 ms w pomiarach Evaluatora i Final Control). Profilu release nie mierzyłem.

## Uwagi dla integracji

- **Konflikt z D2-8:** `git merge-tree` z `claude-wip/d2-bitwa-f` (`beac8ed583`) daje konflikty w `gpu3d/mod.rs` i `gpu3d/runtime.rs`. Z `claude-wip/d2-wyciek-resize` (`0983901dca`) konfliktów nie ma.
- **Ten sam zły numer 7269** jest w komentarzach `cameraFocusPanels.ts:327` i `:387`. Był w bazie, więc nie należy do tej poprawki.
- Uwagi z rundy 1 pozostają aktualne: koszt odświeżenia na Super Huge i lista armii otwarta po kliknięciu w mapę.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Obrona poprawia numery linii w tabeli, potem Final Control
DEPLOY/PUSH: NIE WYKONANO

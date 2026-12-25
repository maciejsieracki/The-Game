# Obrona, runda 2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KAMERA-NASTEPNA-ARMIA-20261225
GOAL: Po marszu, który wyczerpał ruch, i po wyprodukowaniu jednostki okno 3D samo zaznacza właściwą armię i przenosi do niej kamerę dokładnie wtedy, gdy robi to web.

Gałąź jest scalona z D2-35+56 i z wip, bramki są zielone. Przy otwartym panelu miasta przejścia do następnej armii nie ma. W trybie budowy przejście jest, bo tak robi web; dispatch zakładał odwrotnie, ale kazał to ustalić z pinu.

## ODPOWIEDZI

1. PRZYJMUJĘ — wszystkie punkty dopisku rundy 2 wykonane, dowody niżej.

## ZMIANY/COMMIT

| Commit | Co |
|---|---|
| af9417a1af | scalenie `--no-ff` 9eef965b3d; konflikty tylko w importach `main.ts` i `runtime.rs`, zostały obie strony |
| d1415fd4e0 | scalenie `--no-ff` lokalnego wip a9e1479653, bez konfliktów |
| 75fbf96e43 | usunięte `MarchPoint` i `focus_march_start`, nowe testy, tabela |
| 22458303dc | usunięty zbędny import w `camera.rs` |

Kod kończy się na 22458303dc; ten raport jest osobnym commitem. `siege_lead.rs` bez zmian. Istniejących commitów nie przepisano.

## CO ROBI WEB (pin 07d2fbd72, `gra/src/main.ts`)

| Sytuacja | Web | Port |
|---|---|---|
| Panel miasta otwarty w drodze | otwarcie odznacza jednostkę (7211), a panel blokuje przejście (6734) | tak samo, także po zamknięciu panelu |
| Tryb budowy włączony, jednostka nadal zaznaczona | przejście następuje: `isWorldMapUnitMode` (6733-6750) nie pyta o `buildModeOpen`, a `selectPlayerUnit` (7233-7271) nie wyłącza trybu | tak samo, tryb budowy zostaje włączony |
| Naciśnięcie przycisku budowy w drodze | odznacza jednostkę (26703), więc przejścia nie ma (44200) | BRAK ŹRÓDŁA: `main` nie ma jeszcze panelu budowy (D2-9) |

Kod produkcyjny już tak działał, więc nie wymagał nowego warunku.

## NOWE TESTY

- `testdata/next-army.json`: dwa nowe marsze, „the build mode on the way” i „the city panel on the way”.
- `arrival.rs` `a_finished_march_names_its_unit_once`: prawdziwy silnik i pętla okna dostają w drodze ten sam `mapUi`, który wysyła `main`; dojście jest zgłaszane raz, tryb budowy zostaje.
- `main.nextArmy.test.mjs`: prawdziwy `main.ts` i prawdziwy `mapUiState.ts`. Tryb budowy włącza test, bo panelu jeszcze nie ma. Osobny test panelu miasta ma nadal zaznaczoną jednostkę, więc sprawdza samą blokadę.

Mutacje, 3 z 3 czerwone:
- front bez blokady panelu: test 4;
- front z blokadą trybu budowy: test 2;
- Rust bez zgłoszenia dojścia w trybie budowy: `a_finished_march_names_its_unit_once`.

**Usunięty test.** `only_a_march_of_the_same_unit_and_turn_focuses` w `camera.rs` sprawdzał wyłącznie usuniętą funkcję, więc zniknął razem z nią. Jego sytuacje sprawdza `the_camera_follows_the_number_of_the_march` na prawdziwym silniku; dopisałem tam brakujące odznaczenie i wczytanie innej sesji. Poza nim żaden test obu stron nie zniknął ani nie został osłabiony.

## TESTY

Rust 1.100.1, scalone drzewo.

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 322 zielone, 0 czerwonych, 11 pominiętych (`ignored`); przed scaleniem 310, D2-35+56 osobno 319 (z jego raportu FC) |
| clippy `--all-targets -D warnings` z `gpu3d` i bez | kod 0 |
| `cargo fmt --check`, `git diff --check` | kod 0 |
| `node --test` (cały frontend-v2) | 781 zielonych, 0 czerwonych, 1 pominięty; przed 772 |
| `tsc --noEmit`, `npm run check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate` | kod 0 |
| `check-new-code-en` od 479f0269ed i od wip | kod 0, 2 ostrzeżenia (słowo z ID tematu) |
| `bramki-przed-push.mjs` od wip | kod 0, 5 szybkich zielonych; bez `--pelne`, `bridge-contract-cjs` NIE URUCHOMIONO |
| `git merge-tree` z wip a9e1479653 i a1fc9f5024 | bez konfliktu |

`lib.rs` i `rust-port/` nie różnią się od scalonego wip, więc `bridge_contract` nie był wymagany.

## BLOKADY

Brak. Pozycje BRAK ŹRÓDŁA z rundy 1 (D6) bez zmian.

## UWAGI

1. W trakcie rundy lokalny wip przeszedł na a1fc9f5024 (D2-35+56, D6-39, D4-15, D5-77). Bramki mierzyłem na scaleniu z a9e1479653; na nowszym wip sprawdziłem tylko brak konfliktu. Bramki trzeba powtórzyć po integracji.
2. Dla D2-9: przycisk budowy musi odznaczać jednostkę jak w web (26703). Bez tego marsz w toku przejdzie do następnej armii.
3. `SiegeLead::take_applied` zostaje bez wywołań (dispatch kazał zostawić plik).
4. Natywne okno: NIE_ZMIERZONO (zakaz uruchamiania aplikacji).

RUNDY: 2/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO

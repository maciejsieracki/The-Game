# Final Control, runda 2

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-LISTA-DYPLOMACJI-MONTAZ-20261224
GOAL: Gracz otwiera w main listę dyplomacji tak jak w web i widzi odkryte państwa z danymi silnika, z jedną wspólną kopią funkcji i tekstami z i18n.
ZMIANY/COMMIT: sprawdzony stan `ab278bd43534f20694b783756e3b53618a86b32e`, baza `6c9177cfd9d76d075bb71654c9c225d2a33910f7`; Final Control nie zmienia kodu

## Orzeczenia

1. **ODDAL (naprawione).** `git merge-base` HEAD i bazy = `6c9177cfd9`. W `main.ts` są obie strony: `showNewGameError` z D2-62 i `diploList` z tego tematu. W `main.cameraFocus.test.mjs` są „Scout” z bazy i dwa medaliony. `git range-diff`: z 5 commitów rundy 1 cztery są identyczne, różni się tylko commit z konfliktami. Odpowiedź mówi „5 z 6”; różnica dotyczy liczenia commitów, nie treści kodu.
2. **ODDAL (naprawione).** `showNewGameError` woła `cityPanelHost.close(false)` i `diploList.drop()`. Usunięcie każdego z nich i powrót dawnego warunku przy `activeGeneration = 0` dają czerwony test (3 z 3 mutacji powtórzone).

## Kryteria końca

Pomiar w świeżym worktree na `ab278bd435`; polecenia frontu z `src-tauri/frontend-v2`.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela dyplomacji | odczyt `tabela-dyplomacja.md`: części (a), (b), (c) są; wyrywkowo porównane z `git show 07d2fbd72:gra/src/main.ts` (8486, 8506, 8519, 26580, 34999, 35103, 35121): zgodne | spełnione |
| 2. Jedna kopia | `grep` w `src/**/*.ts` po nazwach i po treści: `tierLabel`, `compareDiploListEntries`, limit nazw tylko w `ui/`; `treatyDisplayLabel`, `formatDiploCivListLines` tylko w `controller/diploList.ts`; test „jedna kopia” i wektory D3-28 zielone | spełnione |
| 3. Teksty z i18n | `grep` polskich etykiet w `controller/diploList*.ts`: 0 trafień; brzmienie linii i traktatów porównane z `diplomacy-display.ts` pinu: zgodne; `npm run harness:i18n` PASS; test zmiany języka zielony, czerwony po usunięciu `diploList.redraw()` | spełnione |
| 4. Montaż i przycisk | test „the medallion” na prawdziwym `main.ts` zielony; Chromium 1280×800 i 1920×1080: 139 elementów w web i 139 w porcie, te same położenia i wymiary listy oraz przycisku; filtr „wojna” bez wywołania w porcie: BRAK ŹRÓDŁA w tabeli | spełnione |
| 5. Dane tylko z silnika, luki pominięte | test „the rows show the answer of the engine” zielony (bez respektu, rekrutów, epoki, karty gracza); `grep` słów „silnik”, „DTO”, „rozkaz” w kluczach `dlist-*`: 0 | spełnione |
| 6. Wiersz i celownik | testy „a row gives no order”, „the crosshair…”, „no designated capital…” zielone: 0 komend, wyjaśnienie dla gracza, kamera tylko na odkrytą stolicę; wybór stolicy jak web `main.ts:34999` | spełnione |
| 7. Zamykanie i wykluczanie | testy „it closes and gives way” (11 dróg), „never open together”, „a press on the map while the engine answers”, „a load and a new game” zielone; usunięcie `drop()` przy nowej grze daje czerwony | spełnione |
| 8. Odświeżanie | test „the list follows the engine” zielony: jeden `get_diplo_list` po turze i po serii zdarzeń, przewinięcie i fokus zostają; usunięcie `diploList.refresh()` daje czerwony | spełnione |
| 9. Prawdziwy fixture, zrzuty, testy | `cargo run` z `gen-lista-dyplomacji.rs` na silniku tej bazy: wynik równy `diploList.fixture.mjs` (3 z 3 kroków, `deepEqual`); `zrzut-chromium.mjs` uruchomiony ponownie: jedyna różnica to tekst podpowiedzi o audiencji, 0 błędów strony; zapisane zrzuty 1920 i EN obejrzane | spełnione |
| 10. Nowa baza | `git merge-base` = `6c9177cfd9`; `git range-diff` jak wyżej; konflikty opisane | spełnione |
| 11. Ekran błędu nowej gry | testy „a new game that did not start” w `main.diploList` i `main.cityPanel` zielone (ekran błędu, kreator, udana druga próba); mutacje 3 z 3 czerwone | spełnione |
| 12. Harnessy i kroki `frontend-v2.yml` | `harness:i18n` 0; `typecheck:harness` 0; `harness:i18n:mutate` kod 2 tylko przez M24 „podmiana trafia 0 razy”, pozostałe 31 z 31 czerwone zgodnie z oczekiwaniem; z poprawką M24 z D2-62 r2 (`1711254ad8`) kod 0, 32 z 32; `check` 0; `typecheck` 0; `harness:newgame-rust-path --pin-dir` 0 (24 przypadki, 0 niespełnionych); `harness:mapa-duza` 0; `harness:newgame` 0 | spełnione (wyjątek M24 dopuszczony w dispatchu) |
| 13. Wcześniejsze testy | `node --test` na wszystkich `*.test.mjs`: 721, 720 ok, 0 błędów, 1 pominięty (pomiar na żądanie, z bazy); w `src` 415 → 433 testy; diff: żaden `test(` nie usunięty; zmienione asercje dodają `get_diplo_list` i drugi medalion, a asercje `formatRelationRow` zastąpił test wiersza w panelu | spełnione |

Kryteriów niemierzalnych brak. NIE_ZMIERZONO (granica dispatchu): natywna aplikacja Tauri.

## Zakres

`git diff --stat 6c9177cfd9 ab278bd435`: 29 plików, wszystkie na allowliście; 0 zmian w `src-tauri/src`, `rust-port`, `gra`, `.github` i `tools`. `git diff --check` czyste.

TESTY: jak w tabeli; dodatkowo `rust-port/i18n` `cargo test` 6 ok; `node tools/bramki-przed-push.mjs --base 6c9177cfd9…` kod 0 (szybkie bramki zielone; część tylko-CI nieuruchomiona)
Próbne scalenie (`git merge-tree`) z `claude-d2-remis-fc` i `claude-d2-nowa-gra-blad-fc`: bez konfliktów.
BLOKADY: brak
UWAGA DO INTEGRACJI: samodzielnie na tej bazie `harness:i18n:mutate` w CI jest czerwone przez M24. Scalaj razem z D2-62 r2 (`origin/rust-port-wip/claude-d2-nowa-gra-blad-fc`) lub po nim.
RUNDY: 2/5
NASTĘPNY KROK: push gałęzi `-fc` i integracja przez orkiestratora, po D2-55 r3 i D2-62 r2
DEPLOY/PUSH: NIE WYKONANO

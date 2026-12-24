# Obrona, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-MAIN-POZYCJA-PO-DOJSCIU-20261224
GOAL: minimapa i panele main pokazują nowe pole jednostki w tej samej chwili marszu co w web, a nie przed dojściem figurki w oknie 3D.

## ODPOWIEDZI

1. PRZYJMUJĘ. Czekające zdarzenia wychodzą teraz także przy wyjściu z pętli i po panice wątku okna 3D.
   - Strażnik `LastEvents` (`src-tauri/src/gpu3d/runtime.rs:1115`, `Drop` :1140) obejmuje `World` na czas pętli (`thread_main` :1253, zwolnienie po pętli :1385). Zwalnia marsz przez `Arrival::end` (`arrival.rs:83`) i wysyła wszystko, co zostało w kolejce.
   - Test `a_loop_that_ends_on_the_way_tells_main` (`map_click.rs`) na prawdziwym silniku i `tick_frame`: panika w drodze, zwykły koniec pętli w drodze, panika po dojściu. Za każdym razem dokładnie jedno zdarzenie, z numerem sesji marszu.
   - Bez zwolnienia marszu w `Drop` test jest czerwony: zero zdarzeń po panice w drodze.
   - Wątek zawieszony w sterowniku jest opisany w `tabela-dojscie.md` jako ograniczenie.
2. PRZYJMUJĘ. `tabela-dojscie.md` ma osobny wiersz „Zaznaczenie następnej armii po marszu, który wyczerpał ruch i nie ma dalszego planu”: web `gra/src/main.ts:44197-44203`, port nic nie robi, wynik BRAK ŹRÓDŁA, odesłanie do D2-25 NASTEPNA-ARMIA. Skok jest w `cameraFocus.ts:156` (`onUnitDone`), ale nikt go nie woła. Kodu w tej sprawie nie zmieniałem.

## ZMIANY/COMMIT

Commit poprawek: `c350cf3045b0007bfe2d0da79529403c27c2fb21` (gałąź `claude-wip/d2-main-pozycja`, poprzedni `10d0d0611`). Ten raport jest w następnym commicie.

Zmienione pliki, wszystkie na allowliście: `gpu3d/runtime.rs`, `gpu3d/arrival.rs`, `gpu3d/map_click.rs` (tylko test), `tabela-dojscie.md` (nowy wiersz, wiersz o końcu pętli, ograniczenie, numery linii).

## TESTY

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 236 ok, 0 błędów, 6 pominiętych (przed: 235 ok) |
| clippy `-D warnings`, `--all-targets`, z gpu3d i bez | 0 / 0 |
| `cargo fmt --check`, `git diff --check` | czyste |
| `node --test` (src, tools) | 542 ok, 0 błędów, 1 pominięty |
| `npx tsc --noEmit`, `npm run check` | 0 / 0 |

Pierwszy przebieg nowego testu był czerwony z winy testu: liczył też zdarzenie naciśnięcia myszy z kliknięcia. Test odczytuje je teraz przed marszem. Wyniki w tabeli są z przebiegu po tej poprawce.

Próbne scalenie (`git merge-tree`) z `origin/rust-port-wip/claude-d2-bitwa-panele-fc` (`4a771d1d5`) i ze starszym `93787395b`: bez konfliktów. Wyniku nie kompilowano.

## BLOKADY

Brak.

## UWAGI

1. Test używa tego samego strażnika co `thread_main`, ale nie samego `thread_main`: ten wymaga karty graficznej i powierzchni okna. Podpięcie (:1253) sprawdzono tylko z kodu. Natywnie: NIE_ZMIERZONO.
2. Jeżeli panika nastąpi, gdy wątek trzyma blokadę silnika, blokada zostaje zatruta. Zdarzenie wyjdzie, ale `main` może nie odczytać stanu. Tak było przed tym tematem.
3. Stopka commitów ma `Co-Authored-By: Claude Opus 5.6`, a zlecenie podawało wersję bez nazwy modelu. Tak nakazuje instrukcja systemowa tej sesji. Orkiestrator może poprawić stopkę przy integracji.

RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO

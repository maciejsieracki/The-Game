# Evaluator, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KAMERA-NASTEPNA-ARMIA-20261225
GOAL: Po marszu, który wyczerpał ruch, i po wyprodukowaniu jednostki okno 3D samo zaznacza właściwą armię i przenosi do niej kamerę dokładnie wtedy, gdy robi to web.

Marsz (D2-25) i skok na początek marszu (D2-24) działają jak w web. Nowa jednostka (D2-87) jest gotowa po stronie frontu; silnik nie tworzy dziś jednostek gracza poza startem gry, więc BRAK ŹRÓDŁA jest zasadny. Nie znalazłem wady do naprawy w tym temacie.

## ZMIANY/COMMIT

Oceniany commit: 8f62cabf9e06cadb169bc858a59021d935376570, baza 479f0269ed. Evaluator nie zmieniał kodu i nic nie zatwierdził. Diff to 13 plików, wszystkie z allowlisty. Żaden istniejący plik testów frontu nie jest zmieniony, a w plikach Rust testy tylko dopisano.

## KRYTERIA KOŃCA

| Nr | Wynik | Dowód |
|---|---|---|
| 1 | PRAWDA | `tabela-kamera-armia.md` ma wszystkie sytuacje z dispatchu. Porównałem z pinem 07d2fbd72 wiersze o końcu marszu (44200-44204), kolejce (7285-7328), oknach nad mapą (6733-6750), łączeniu (14755-14777), nowej jednostce (14979-15022) i starcie marszu (31541). Zgadzają się. |
| 2 | PRAWDA | Prawdziwy silnik i pętla okna: dojście zgłaszane raz, po ostatniej klatce; zoom bez zmian; bez następnej armii `clear_selection`. Wyjątek: uwaga 1. |
| 3 | PRAWDA | Odświeżenie, wczytanie, nowa gra i marsz niezaznaczonej jednostki nie dają skoku. Silnik po wczytaniu nie ma zaznaczenia (`playable.rs:3352`) ani zapisu marszu (`:3373`). |
| 4 | PRAWDA | Sama na heksie, w stosie, obca, kilka naraz: jak web, sprawdzone z atrapą silnika. Braki nazwane: ukończona rekrutacja gracza, `followGeneral`, `generalTargetId`. |
| 5 | PRAWDA | Następną armię wybiera `nextArmy`, ta sama funkcja co przy Spacji, z kolejką `moves`. Web też używa po marszu innej kolejki niż Spacja (7290-7300). |
| 6 | PRAWDA | Wspólny `testdata/next-army.json`: 11 marszów, do czterech armii, jedna bez ruchu. Testy czerwienieją po cofnięciu zmian (mutacje niżej). |
| 7 | PRAWDA | Bramki niżej. |

Marsz z atakiem na końcu sprawdziłem w silniku: gdy cel stoi obok, plan zostaje (`attack_pending`, `playable_movement.rs:745-775`), więc przejścia nie ma. Gdy celu nie ma, plan kończy się zwykłą drogą. Jest to zgodne z `tryLaunchMarchAttack` w web (31132), poza warunkiem widoczności celu, którego silnik nie ma.

## TESTY

Własny świeży worktree na ocenianym commicie, Rust 1.100.1.

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 310 zielonych, 0 czerwonych, 10 pominiętych |
| clippy z `gpu3d` i bez, `--all-targets -D warnings` | kod 0 |
| `cargo fmt --check`, `git diff --check` | czyste |
| `node --test` (cały frontend-v2) | 772 zielone, 0 czerwonych, 1 pominięty |
| `tsc --noEmit`, `npm run check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate` | kod 0 |
| `check-new-code-en` od bazy | kod 0, 2 ostrzeżenia (słowo z ID tematu) |
| `bramki-przed-push.mjs` od bazy | kod 0, 5 szybkich zielonych; długie w tym skrypcie nieuruchomione |

Liczby zgadzają się z raportem Operatora. `bridge-contract-cjs`: NIE URUCHOMIONO. Stanu PRZED nie mierzyłem ponownie.

Własne mutacje: 14 z 18 czerwonych.
- Rust, 4 z 5 czerwone: numer marszu, bitwa, wyjątek stosu, zgłoszenie dojścia. Zielona: porównanie sesji w `reload_world`.
- Front, 10 z 13 czerwonych: plan, ruch, zaznaczenie, okna, nowość jednostki, kolejność, kamera, nasłuch, blokada `isBusy`, podłączenie nowej jednostki. Zielone: numer tury, porównanie sesji w nasłuchu, `isTurnEnding` w `cycleUnit`.

Próbne scalenie: z `claude-wip/d2-mapa-ui` (b1d2b1c387) konflikty w `main.ts` i `runtime.rs`; z 644909098e bez konfliktów. Zgodne z raportem.

## BLOKADY

Brak. Pozycje BRAK ŹRÓDŁA (D6) nie blokują tematu.

## UWAGI (bez Obrony)

1. Gdy gracz w drodze wybierze na liście tę samą jednostkę, przejazd się urywa i przejście do następnej armii następuje od razu; w web dopiero na końcu animacji. Operator to zapisał jako RÓŻNICA. Przyczyna istniała wcześniej: `World::reload` przerywa przejazd przy każdym odświeżeniu. Poprawka zmienia sposób odświeżania okna, więc nadaje się na osobny temat.
2. Cztery zielone mutacje to zabezpieczenia podwójne: po wczytaniu, nowej grze i końcu tury silnik i tak nie ma zaznaczenia, a `isBusy` w nasłuchu ma własny czerwony test. Nie znalazłem sytuacji w grze, w której ich brak dałby zły skok.
3. Raport Operatora podaje mutację „blokady końca tury” jako czerwoną. Potwierdzam to dla `isBusy` w nasłuchu; samo usunięcie `isTurnEnding` z `cycleUnit` zostaje zielone.
4. Poniżej około 3 klatek na sekundę limit oczekiwania w `arrival.rs` zgłasza dojście przed końcem przejazdu. Limit istniał wcześniej dla zdarzenia stanu.
5. Do osobnego usunięcia, poza allowlistą: nieużywane `MarchPoint` i `focus_march_start` w `camera.rs`, `take_applied` w `siege_lead.rs`.
6. Natywne okno i wywołanie `send_arrived` w `thread_main`: NIE_ZMIERZONO (zakaz uruchamiania aplikacji). Wywołanie w pętli potwierdziłem w kodzie.

RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO

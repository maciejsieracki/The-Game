# W9 A r3/5 — Final Control

Data: 2026-12-02  
Dispatch: `94f5b6d4a19f87b83dc9bc93502835af774282d6`  
Kandydat: `8115f15fe6d65476ae4911743ac83d6caf104775` (parent `eb038e48ca78d9882454f73165bdce1ac6c2f2ea`)  
Baza: `dc287e5411a1547a474e63bb9e00416fd304275d`

## Werdykt

**Zarzut E1: NAPRAW, następnie ODDAL.** Poprawka testowa dowodzi odmowy bez aktywnej sesji i bez inkrementacji licznika startów, łącznie z ponowieniem. Niezależnie uruchomiona gotowa binarka przeszła zmieniony test 1/1; pełny zestaw `p6_k5loop_wiring_b` ma zachowany/ponowiony wynik 16/16. Kandydat spełnia zakres i bramki W9 A; integracja jego allowlisty jest dopuszczalna.

## Tożsamość i izolacja

- Produkcyjny `siege_battle_apply.rs`: blob `b832cd36113f004689717e2bb379412b046ff134` — identyczny z bazowym kandydatem, którego pełna bramka była zielona.
- Zmieniony test `p6_k5loop_wiring_b.rs`: blob `ae8297c718a869b2cb14b713315ef1a5adb3da0b` — odpowiada kandydatowi 8115.
- Worktree operatora oparty o parent `eb038e48...` ma dokładnie jeden tracked diff: ten test (`65` dodanych, `3` usunięte linie). `git diff --check` czysty. `rust-port/engine/Cargo.lock` SHA-256 `1f1ba9f71c20bc55ac7ebbfc76224251cc7ed7bf43df536f7171858fc5191564`.
- Nie uruchamiałem Cargo ani nie zmieniałem repozytorium. Log niezależnego uruchomienia gotowej binarki `p6_k5loop_wiring_b-190592a811cccaa1` znajduje się obok tego raportu; binarka SHA-256 `9bf2ce01882ae3e7ea29d2b9bbe30588937acd711e2f9ce2731f2ad9e9e76829`.

## Zarzuty

| Zarzut | Werdykt | Uzasadnienie |
| --- | --- | --- |
| Test porównywał tylko `PlayableState`; aktywna sesja i licznik startów są poza nim. | **NAPRAW / ODDAL** | W rzeczywistym moście, dla obu wyników typed (`NoDefendersCaptureRequested` z gotowym Taranem i `NoDefendersWallIntact` bez machiny), test zapisuje `SaveGame` przed odmowami, wykonuje dwie odmowy/retry i po każdej wywołuje `StepSiegeBattle`, które musi zwrócić `NoActiveBattle`. Po każdym sprawdza niezmieniony stan mapy i jednostek; końcowy tekst `SaveGame` musi być identyczny, a `playable.siegeBattlesStarted` wynosi `0`. To pokrywa aktywną sesję oraz licznik, których sam `PlayableState` nie obejmuje. Niezależne wykonanie testu: 1/1, exit 0. |
| Klasyfikacja i wybór machiny z faktycznego rosteru. | **ODDAL** | Wcześniejszy niezależny odczyt potwierdza kategorię/predykat, przypadki rosteru i mutację filtra na czerwono; zielony most zwraca oczekiwane markery. Produkcyjny blob nie zmienił się w tej rundzie. |
| Czy ponawiać wszystkie 563 targety po zmianie wyłącznie testu. | **ODDAL** | Tak, 562 zachowane binarki plus ponowienie zmienionego targetu jest tu wystarczającą bramką dla integracji. Pełne retry 563 targetów / 4,440 passed / 0 failed / 1 ignored miało identyczną produkcję, lock i pozostałe pliki; target W9 ma 16 testów zarówno w tym przebiegu, jak i w ponowieniu. Zmiana dotyczy tylko asercji testowych, bez produkcji ani zależności. Pojedynczy aktualny test przechodzi niezależnie. `fmt` i Clippy zakończone exit 0 na kandydacie po poprawce. Nie ma zmiany wejść dla 562 pozostałych binarek, więc pełny koszt Cargo retry nie dodaje rozstrzygającego dowodu w tej rundzie. |

## #422 i integracja

#422 to osobny temat (`R-RUSTPORT-P4-422-K5EXEC-H4-MANUAL-MODE-WIRING-Q1`). Jego Final Control r2 oznacza `Z1` jako `BLOCK/INFRA`: próba AF_UNIX kończy się `Operation not permitted`, GTK/WebKit nie są dostępne. To blokuje tamten dowód natywnego okna Tauri, ale **nie blokuje W9 na parity**; zakres W9 A to wąska logika Rust i testy w jego allowliście.

Jest jednak konkretne nakładanie przy przyszłym składaniu zmian: #422 modyfikuje `siege_battle_apply.rs` i `p6_k5loop_wiring_b.rs` — oba są plikami W9. W `prepare_storm_with_eras` #422 zmienia używany selektor rosteru (`collect_siege_rosters` na `collect_siege_rosters_for_play`), podczas gdy W9 dodaje kwalifikację po faktycznym rosterze obok gałęzi `NoDefenders`. To wymaga ręcznego połączenia i ponownej kontroli zintegrowanego drzewa. #422 nie może być automatycznie podmieniony ani włączony do tej integracji; jego Z1 pozostaje osobną bramką. W9 A można wpiąć na czystą bazę parity z ręcznym rozstrzygnięciem zbieżności, bez przejmowania niekwalifikowanego diffu #422.

## Bramki i ślady

Zachowany pełny retry: `logs/07-full-test-retry.log`, SHA-256 `b0dbd093d8f093a1a2d99b92eaa3eb65edb7a42782aceef4191d8366a0e4277b`; `fmt` SHA `ae83a3ae13d7b3bd00ee127bc7bdb3a9fa0a2ca71b3490011b0c284069ed243f`; Clippy SHA `112211892b1a7251ade035d006c03699c56ab7a14542c35afd18a48dc1c251a9`. Niezależny test finalny: `02-independent-final-targeted.log`, SHA-256 `cfaf8a711bd0646f4b5da631092b4b3912fc0daf3fa3b0e9b581e8fd63b360e0`.

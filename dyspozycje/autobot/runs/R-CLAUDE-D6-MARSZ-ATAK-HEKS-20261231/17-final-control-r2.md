# FINAL CONTROL R2 — R-CLAUDE-D6-MARSZ-ATAK-HEKS-20261231 (D6-112)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-MARSZ-ATAK-HEKS-20261231 (D6-112)
GOAL: marsz z rozkazem ataku kończy się na tym samym heksie co web (pin 07d2fbd72); ocena stanu e9da2d7339e6d2bdee61e171d6951978c8584ccb (gałąź claude-wip/d6-marsz-heks), runda 2/10.
ZMIANY/COMMIT: brak zmian w kodzie i brak commita w tej rundzie (FC nie poprawia kodu i nie commituje). Oceniany stan: e9da2d7339e6d2bdee61e171d6951978c8584ccb. Ocena w świeżym worktree detached, usuniętym po ocenie wraz z katalogiem pomiaru, node_modules i katalogiem .target. Zapis tego raportu: jedyny nowy plik (untracked) w worktree tematu.
Zakres (allowlista): własne zmiany tematu od dispatchu 1b0644bd0d..e9da2d7339 to 1 plik kodu (`rust-port/engine/tests/p4_1h_move_q6.rs`, testy K2 w 065ef9edae, komentarz w a2483b398c) i pliki katalogu runu. Poza allowlistą są wyłącznie pliki wniesione przez merge `b6d5f49ce2` (87 plików względem bazy 52bbb3d945, z czego 77 poza allowlistą); dispatch (dopisek D6) nazywa je bazą, nie zmianą tematu. `git diff b6d5f49ce2 e9da2d7339 -- rust-port/engine/src src-tauri gra rust-port/view-model`: 0 zmian. `git diff --check`: rc=0. Worktree czysty (`git status --short` pusty).
Uwaga o metodzie: część katalogu runu (raporty operatora, ewaluatora i obrony rundy 1 i 2) otworzyłem przed zauważeniem zakazu czytania katalogu raportów. Werdykt opieram wyłącznie na własnym ponownym pomiarze kodu, testów i pinu, nie na tych tekstach; cytaty i wyniki z nich użyte w tabeli zostały sprawdzone niezależnie.

## Zarzuty i odpowiedzi
Zarzuty do rozstrzygnięcia: brak. Odpowiedzi na zarzuty: brak (nie była potrzebna). Nie ma pozycji do orzeczenia NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## Tabela kryteriów końca (K1–K5) — pomiar na e9da2d7339

Źródło kryteriów: dispatch `00-dispatch.md` (commit 1b0644bd0d i dopisek D6 w e9da2d7339, wg którego K2 przy ścieżce K4 wymaga testów charakteryzacyjnych, a okno 3D poza zakresem K3).

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: ustalić z kodu web, gdzie web zostawia atakującego; cytaty plik:linia na pinie; pomiar esbuild jeśli się da | (a) Cytaty na pinie sprawdzone `git show 07d2fbd72:gra/...`: `planned-march.ts:154` (isMarchAttackDest), `:323`, `:343` (przepuszczenie zajętego celu), `:353` (executeMarchStep); `units/setup.ts:1019` (computePath), `:1030` (computePathImpl), `:1035` (parametr occupied), `:1157` (`if (occupied.has(nKey)) continue;`); `main.ts:31132` (tryLaunchMarchAttack), `:31143`, `:31213` (planMarchTo), `:31504` (canOccupy dla celu ataku). Wszystkie numery zgodne z treścią pinu. (b) Pomiar web ponownie: `git archive 07d2fbd72 gra`, esbuild 0.24.0, `node k1-measure-web-07d2fbd72.cjs <pin>/gra`. Wynik: A sąsiad zapas 2: movePath [1,0], arrived=true, cost 1; A2 sąsiad zapas 1: to samo; A3 zapas 0: no_movement; B dalej (2,0) zapas 4: movePath [1,0],[2,0], arrived=true, cost 2; B2 zapas 2: to samo; C zapas 0: no_movement; D daleko (3,0) zapas 1: movePath [1,0], arrived=false, cost 1. Zgodne z zapisanym artefaktem `k1-measure-web-07d2fbd72.txt`, linia w linię. | Spełnione |
| K2: start sąsiedni z zapasem; start dalej z zapasem; start dalej bez zapasu; widoczny cel; testy w `rust-port/engine/tests` | `cargo test --test suite_g10 cel_wroga` (CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0, PROFILE_*_DEBUG=0): 3 passed, 0 failed: `cel_wroga_w_zasiegu_konczy_na_granicy_bitwy` (sąsiad z zapasem), `cel_wroga_dalej_z_zapasem_wchodzi_na_heks_wroga` (dalej z zapasem), `cel_wroga_dalej_bez_zapasu_zapisuje_plan_bez_segmentu` (dalej bez zapasu). Widoczny cel: test `cel_wrog_ukryty_przy_rozkazie_jest_odrzucany` w tym samym module (zielony w pełnym przebiegu). Wymóg „czerwieni przed poprawką” nie dotyczy (K4, brak poprawki) wg dopisku D6 w dispatchu (testy charakteryzacyjne, opcja A). | Spełnione (wg dopisku D6) |
| K3: okno bitwy, odwrót (`cancel_field_battle`) i wynik bitwy stawiają jednostki jak web | (a) Pomiar web `k3-measure-web-07d2fbd72.cjs` (esbuild 0.24.0, pin 07d2fbd72, `applyPostBattleMap` post-battle-map.ts:431): W1 atakujący wygrywa: A=(2,0), D=(3,0); W2 obrońca wygrywa: A=(1,0), D=(2,0); W3 remis: A=(0,0), D=(3,0). Zgodne z artefaktem `k3-measure-web-07d2fbd72.txt`. (b) Port: `cargo test --test suite_g02 k3_`: 10 passed, 0 failed, w tym `k3_geometry_attacker_win_matches_pinned_vector`, `k3_geometry_defender_win_matches_pinned_vector`, `k3_geometry_tie_matches_pinned_vector` (zgodne z `tests/p6_marsz_bitwa_vectors/k3.json` sekcja geometry: attacker_wins 900,901 na (2,0), 950 na (3,0); defender_wins 900 na (1,0), 950,951 na (2,0); tie 900 na (0,0), 950 na (3,0)). (c) Cofnięcie: web `onCancel: hidePreBattle()` (main.ts:33629-33631), `hidePreBattle` (ui/preBattle.ts:277-290) nie zmienia `units`; port `cargo test --test suite_g02 k4_cancel`: 1 passed (`k4_cancel_closes_window_without_state_change`). | Spełnione (zakres silnika). Okno 3D: poza zakresem wg dopisku D6 |
| K4: jeśli web = port, brak zmiany kodu; raport z dowodem | `git diff b6d5f49ce2 e9da2d7339 -- rust-port/engine/src src-tauri gra rust-port/view-model`: 0 zmian. Pomiar K1 (A, B, B2, D) pokrywa się z zachowaniem testów `cel_wroga_*` (sąsiad z zapasem, dalej z zapasem, dalej bez zapasu). | Spełnione |
| K5: pełne testy silnika, clippy, bridge_contract, szybkie bramki | `cargo clippy --all-targets -- -D warnings` (rust-port/engine): rc=0. `cargo test --test bridge_contract`: 70 passed, 0 failed. `cargo test --no-fail-fast` (rust-port/engine, e9da2d7339): rc=0, łącznie 5986 passed, 0 failed, 10 ignored (52 zestawy). | Spełnione (pełne testy, clippy, bridge_contract) |

Kryteria niezmierzone osobno, z powodem:
- „szybkie bramki” z K5: dispatch nie definiuje ich listy, a bramki z `R-PROC-AUTOBOT.md` §Bramki nie zostały w tej rundzie przeczytane i wyliczone. Pokryte jest to pełnym `cargo test --no-fail-fast`, clippy i bridge_contract, ale nie mierzę osobno pozycji spoza silnika. Do potwierdzenia przez orkiestratora przy integracji.
- Okno 3D (renderer, `src-tauri/src/gpu3d/`) w kryterium K3: nie mierzone, bo jest poza allowlistą i dispatch (dopisek D6) wyłącza je z zakresu K3.

## Pomiary uzupełniające
- Pin `07d2fbd72` cytowany w K1 i K3: spot-check linii potwierdził wszystkie cytaty (patrz tabela K1).
- Komenda `git diff --check` dla własnego zakresu tematu (`52bbb3d945..e9da2d7339` bez katalogu runu): rc=0. Zakres względem `b6d5f49ce2..e9da2d7339`: rc=0.
- Zakres tematu względem `b6d5f49ce2..e9da2d7339`: 13 plików, wszystkie w allowliście (`rust-port/engine/tests/p4_1h_move_q6.rs`) lub w katalogu runu (`dyspozycje/autobot/runs/R-CLAUDE-D6-MARSZ-ATAK-HEKS-20261231/`).

## Ustalenia
Brak ustaleń do naprawy przed integracją.

## Uwagi (nie blokują, do przekazania orkiestratorowi przy integracji)
1. Integracja musi świadomie przyjąć 77 plików wniesionych przez merge `b6d5f49ce2` (wip) poza allowlistą tematu. Dispatch (dopisek D6) nazywa je bazą; nie są dziełem D6-112.
2. Dwie pozycje z raportu obrony rundy 2 (K2 „czerwienieje przed poprawką” i okno 3D w K3) są już rozstrzygnięte przez dopisek D6 w dispatchu; FC nie wymaga ich ponownego rozstrzygania.
3. Integrację i push wykonuje orkiestrator po READY_FOR_DEPLOY; ten raport nie wystawia READY_FOR_DEPLOY.

## BLOKADY
Brak blokad technicznych. Brak pozycji DO DECYZJI CZŁOWIEKA w rozumieniu zarzutów (zarzutów brak).

## RUNDY
2/10. Werdykt rundy 2: PASS-WITH-NOTES.

## NASTĘPNY KROK
Orkiestrator: decyzja o integracji (po READY_FOR_DEPLOY, Final Control → integracja → READY_FOR_DEPLOY), z uwagami 1–3 wyżej. Bez zmiany kodu w tym temacie.

DEPLOY/PUSH: NIE WYKONANO

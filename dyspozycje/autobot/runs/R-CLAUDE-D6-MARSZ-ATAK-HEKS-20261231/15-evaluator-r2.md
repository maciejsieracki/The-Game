STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-MARSZ-ATAK-HEKS-20261231 (D6-112)
GOAL: Marsz z rozkazem ataku na wroga w zasięgu ma zostawiać atakującego (i stos) na tym samym heksie co web (pin 07d2fbd72).

ZAKRES OCENY: commit a2483b398c3973599df47be41419d481cc9bab72 (gałąź claude-wip/d6-marsz-heks), runda 2/10. Ocena w świeżym worktree (detached, usunięty po ocenie, wraz z .target-eval i katalogiem pomiaru). Nie zmieniano kodu, nie commitowano, nie pushowano.

## Zakres diffu (allowlista)
- `git diff a2483b398c~1 a2483b398c` zmienia dokładnie 5 plików: `rust-port/engine/tests/p4_1h_move_q6.rs` (3 linie, tylko komentarz; kod testu bez zmian), `k1-measure-web-07d2fbd72.cjs` (nowy), `k1-measure-web-07d2fbd72.txt` (nowy), `10-operator-r1.md` (korekta), `14-operator-r2.md` (nowy). Wszystkie w allowliście (`rust-port/engine/tests/**`) lub w katalogu runu.
- Brak zmian w `gra/`, `rust-port/engine/src/`, `src-tauri/`. Rundy 2 nie dotyczą pliki `11-evaluator-r1.md` i `13-final-control-r1.md` (nieśledzone w worktree, poza commitem; zgodnie z raportem operatora).
- Zakres względem bazy dispatchu 52bbb3d945 to 94 pliki, w tym 77 wniesionych przez merge b6d5f49ce2 (wip). Ustalenie z R1 nadal aktualne, operator je przyjął (patrz ustalenie 3).
- `rustfmt --edition 2021 --check` na `p4_1h_move_q6.rs`: rc=0.

## K1 — zachowanie weba (zmierzone niezależnie)
- Cytaty pinu `07d2fbd72` z raportu operatora sprawdzone `git show 07d2fbd72:...`: `setup.ts:1019` (computePath), `:1030-1035` (computePathImpl, occupied w :1035), `:1141` (nKey === destKey), `:1157` (occupied.has), `:1077` (heapPop, deklaracja w pinie). `planned-march.ts:154`, `:323`, `:343`, `:353`. `main.ts:31132`, `:31143`, `:31213`, `:31294`, `:31504-31506`. Wszystkie zgodne z treścią pinu.
- Cytat `gra/src/units/setup.ts` w repo: computePath w linii 884 (zgodnie z opisem operatora, repo ≠ pin).
- Artefakt pomiaru: skopiowano `.cjs` do nowego katalogu, `git archive 07d2fbd72 gra`, esbuild 0.24.0, uruchomiono `node k1-measure-web-07d2fbd72.cjs <DIR>/pin/gra`. Wynik BYTE-W-BYTE zgodny z zapisanym `k1-measure-web-07d2fbd72.txt` (po normalizacji ścieżki). Scenariusze A, A2, A3, B, B2, C, D potwierdzone (D także, w R1 nie było).
  - sąsiad, zapas 1 i 2: movePath [1,0], arrived=true, cost 1; zapas 0: no_movement.
  - dalej (2,0), zapas 2 i 4: movePath [1,0],[2,0], arrived=true, cost 2; zapas 0: no_movement.
  - daleko (3,0), zapas 1: movePath [1,0], arrived=false, cost 1.
- Wniosek K1 (web wchodzi na heks wroga, gdy budżet pokrywa trasę; bez zapasu nie rusza) jest poparty pomiarem.

## K2 — testy silnika
- `cargo test --test suite_g10 cel_wroga` w świeżym worktree: 3 passed, 0 failed (`cel_wroga_w_zasiegu_konczy_na_granicy_bitwy`, `cel_wroga_dalej_z_zapasem_wchodzi_na_heks_wroga`, `cel_wroga_dalej_bez_zapasu_zapisuje_plan_bez_segmentu`).
- Pokrycie trzech przypadków z dispatchu (sąsiad z zapasem, dalej z zapasem, dalej bez zapasu) jest kompletne.
- Kryterium dispatchu „każdy nowy czerwienieje przed poprawką” nie zostało spełnione, bo testy są charakteryzacyjne (zielone od startu, zgodnie z K4). Operator to uczciwie zaznaczył. Patrz ustalenie 2.

## K3 — okno bitwy, odwrót (cancel_field_battle), wynik bitwy
- NIE ZMIERZONE w rundach 1 i 2. Kryterium wymagane przez dispatch. Patrz ustalenie 1.

## K4 — brak zmiany kodu
- Potwierdzone dla scenariuszy A, B, C oraz D (port zgodny z pomiarem web, testy K2 przechodzą). Brak zmiany kodu produkcyjnego: zgodnie z K4, o ile K3 też da zgodność.

## K5 — bramki
- W tej rundzie nie uruchomiono: pełnych testów silnika, clippy, bridge_contract. Raport R1 podaje wyniki dla commitu 065ef9edae (clippy rc=0, bridge_contract 70 passed, cały engine 5986 passed), ale nie dla a2483b398c. Zmiana rundy 2 to komentarz w teście, więc ryzyko regresji jest niskie, lecz K5 nadal jest otwarte do ponownego uruchomienia przed integracją. Patrz ustalenie 3.

## Ustalenia
1. K3 niezmierzone (dispatch, kryterium K3): okno bitwy w polu, `cancel_field_battle` i wynik bitwy mają stawiać jednostki jak web. Brak pomiaru w rundach 1 i 2. Oczekiwana poprawka: pomiar K3 w następnej rundzie (test w `rust-port/engine/tests` lub `src-tauri/src/gpu3d/field_battle.rs` w zakresie allowlisty), z cytatami pinu. Warunek konieczny przed READY_FOR_DEPLOY.
2. Kryterium K2 „każdy nowy test czerwienieje przed poprawką” jest niespełnialne przy ścieżce K4 (brak poprawki kodu). Wymaga jawnego rozstrzygnięcia przez FC lub właściciela (akceptacja testów charakteryzacyjnych jako spełnienia K2), a nie cichego pominięcia. Plik: `dyspozycje/autobot/runs/R-CLAUDE-D6-MARSZ-ATAK-HEKS-20261231/14-operator-r2.md`, sekcja K2.
3. K5 do ponownego uruchomienia na commicie a2483b398c: `cargo clippy --all-targets -- -D warnings`, `cargo test --test bridge_contract`, `cargo test --no-fail-fast` w `rust-port/engine` (prywatny CARGO_TARGET_DIR, po bramce usunąć). Oraz potwierdzenie bazy zakresu względem merge b6d5f49ce2 (77 plików poza allowlistą) przed integracją; zakres samej rundy 2 jest czysty.
4. Nit: `k1-measure-web-07d2fbd72.cjs` zapisuje `.k1-entry.ts` i `.k1-bundle.cjs` w katalogu skryptu. Uruchomienie z katalogu runu zostawia pliki robocze w repo. Oczekiwana poprawka: użyć katalogu tymczasowego (scratchpad) albo dopisać je do `.gitignore` / usunąć po pomiarze.

## BLOKADY
- K3 niezmierzone (ustalenie 1). K5 niepowtórzone dla a2483b398c (ustalenie 3). Brak blokad technicznych dla samej rundy 2.

## RUNDY
2/10. Werdykt rundy 2: PASS-WITH-NOTES. Zarzuty FC R1 (cytaty K1, artefakt pomiaru, komentarz testu) naprawione i zweryfikowane. Zarzut 2 (K3) oddalony w rundzie, temat zostaje otwarty.

## NASTĘPNY KROK
Obrona/Operator R3: pomiar K3 (ustalenie 1), rozstrzygnięcie K2 (ustalenie 2), poprawka wyjścia artefaktu (ustalenie 4). Następnie Final Control R2/R3. Przed READY_FOR_DEPLOY: K3 zmierzone, K5 zielone na a2483b398c, integracja przez orkiestratora.

DEPLOY/PUSH: NIE WYKONANO

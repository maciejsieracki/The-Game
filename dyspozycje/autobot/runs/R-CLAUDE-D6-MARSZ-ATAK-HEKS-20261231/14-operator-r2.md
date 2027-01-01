STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-MARSZ-ATAK-HEKS-20261231 (D6-112)
GOAL: Marsz z rozkazem ataku na wroga w zasięgu ma zostawiać atakującego (i stos) na tym samym heksie co web (pin 07d2fbd72). Runda 2: naprawa zarzutów Final Control R1 (cytaty K1, artefakt pomiaru web, komentarz testu). K3 pozostaje otwarte.
ZMIANY/COMMIT: allowlista tematu. Zmienione:
- `dyspozycje/autobot/runs/R-CLAUDE-D6-MARSZ-ATAK-HEKS-20261231/10-operator-r1.md` (sekcja K1: cytaty z prefiksem `07d2fbd72:`, konwencja numeracji linii, ścieżka scratchpad zastąpiona artefaktem w katalogu runu, dopisek o `heapPop`).
- `dyspozycje/autobot/runs/R-CLAUDE-D6-MARSZ-ATAK-HEKS-20261231/k1-measure-web-07d2fbd72.cjs` (nowy: skrypt pomiaru web, esbuild 0.24.0, wywołanie `executeMarchStep` z pina).
- `dyspozycje/autobot/runs/R-CLAUDE-D6-MARSZ-ATAK-HEKS-20261231/k1-measure-web-07d2fbd72.txt` (nowy: wynik pomiaru scenariuszy A-D).
- `dyspozycje/autobot/runs/R-CLAUDE-D6-MARSZ-ATAK-HEKS-20261231/14-operator-r2.md` (nowy: ten raport).
- `rust-port/engine/tests/p4_1h_move_q6.rs` (tylko komentarz w `cel_wroga_dalej_z_zapasem_wchodzi_na_heks_wroga`: wskazanie artefaktu zamiast nieodtwarzalnego pomiaru; kod testu bez zmian).
Brak zmian w `gra/`, `rust-port/engine/src/`, `src-tauri/`. Pliki `11-evaluator-r1.md` i `13-final-control-r1.md` są nieśledzone i NIE zostały dodane do commita (nie są dziełem tej rundy operatora).
Commit: w worktree tematu, gałąź `claude-wip/d6-marsz-heks`, SHA w polu `commit` odpowiedzi strukturalnej.
TESTY:
- Pomiar web (K1) na pinie `07d2fbd72`: ponowny pomiar wykonany z `git archive 07d2fbd72 gra` w katalogu scratchpad, bez zmian w `gra/`. Wyniki identyczne z rundą 1:
  - A (sąsiad, zapas 2): movePath [1,0], arrived=true, cost 1.
  - A2 (sąsiad, zapas 1): movePath [1,0], arrived=true, cost 1.
  - A3 (sąsiad, zapas 0): no_movement, brak segmentu.
  - B (dalej (2,0), zapas 4): movePath [1,0],[2,0], arrived=true, cost 2.
  - B2 (dalej (2,0), zapas 2): movePath [1,0],[2,0], arrived=true, cost 2.
  - C (dalej (2,0), zapas 0): no_movement, brak segmentu.
  - D (daleko (3,0), zapas 1): movePath [1,0], arrived=false, cost 1.
- `cargo test --test suite_g10 cel_wroga` (CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0): 3 passed, 0 failed (`cel_wroga_w_zasiegu_konczy_na_granicy_bitwy`, `cel_wroga_dalej_z_zapasem_wchodzi_na_heks_wroga`, `cel_wroga_dalej_bez_zapasu_zapisuje_plan_bez_segmentu`).
- `rustfmt --edition 2021 --check rust-port/engine/tests/p4_1h_move_q6.rs`: rc=0.
- `git diff --check`: czysto (rc=0).
- Target `.target` usunięty po bramce.
- NIE uruchomiono ponownie pełnych testów silnika, clippy ani bridge_contract (zmiana runda 2 to komentarz w teście i dokumentacja runu; pełne bramki K5 pozostają do wykonania przed integracją).
BLOKADY: brak blokad technicznych. Otwarte kryteria:
- K3 (okno bitwy, `cancel_field_battle`, wynik bitwy stawiają jednostki jak web): NIEZMIERZONE. Zarzut 2 FC oznaczony jako ODDAL w tej rundzie, ale K3 jest wymagane przed READY_FOR_DEPLOY. Temat nie jest zamknięty.
- K5 (pełne testy silnika, clippy, bridge_contract): do wykonania przed integracją.

Odpowiedź na zarzuty Final Control R1:
1. Cytaty K1 (NAPRAWIONE). Stan faktyczny w pliku z 06c66760fd: sekcja K1 nie zawierała `:1032` ani `1080-1085`; cytaty były poprawne co do linii pinu, ale bez prefiksu pinu, więc łatwo było pomylić je z `gra/` w repo (tam `computePath` jest w linii 884, nie 1019). Dodatkowo artefakt wskazywał na scratchpad `k1/entry.ts`, którego już nie ma. Poprawka: każdy cytat ma prefiks `07d2fbd72:`, jest zdanie o konwencji numeracji, `:1077-1085` opisane jako `heapPop` (nie trasa), a artefakt wskazuje na katalog runu. Cytaty zweryfikowane `git show 07d2fbd72:...`: `setup.ts:1019` (computePath), `:1030-1035` (computePathImpl, occupied w :1035), `:1141-1153` (gałąź celu), `:1157` (blokada occupied); `planned-march.ts:154`, `:323`, `:343`, `:353`; `main.ts:31132-31143`, `:31213`, `:31504-31506`; `tools/planned-march-test.cjs:124`.
2. K3 (ODDAL w tej rundzie). Pomiar K3 nie był wykonywany i nie jest wykonywany w rundzie 2. Pozostaje wymagany przed READY_FOR_DEPLOY, zgodnie z dispatchem (okno bitwy, odwrót, wynik bitwy).
3. Baza i liczby (ODDAL, przyjęte jako uwaga dla integracji). Korekta FC przyjęta: merge `b6d5f49ce2` wnosi 87 plików względem `52bbb3d945` (77 poza allowlistą), a 141 to diff wip względem bazy. Własny zakres tematu: 4 pliki, wszystkie w allowliście lub w katalogu runu. Integracja musi świadomie przyjąć 77 plików z merge albo liczyć zakres względem `b6d5f49ce2`. Dispatch nie był zmieniany.
4. Artefakt pomiaru esbuild (NAPRAWIONE). Pomiar odtworzony i zapisany w `k1-measure-web-07d2fbd72.txt` wraz ze skryptem `k1-measure-web-07d2fbd72.cjs`. Komentarz testu w `p4_1h_move_q6.rs` wskazuje na ten artefakt.

Wniosek K1/K4 bez zmian: web przy marszu z rozkazem ataku wchodzi na heks wroga, gdy budżet pokrywa trasę (sąsiad z minimum 1 MP, dalej z pełnym kosztem trasy), i nie rusza się bez zapasu ruchu. Port (`rust-port/engine`) zgadza się z tym zachowaniem; brak zmiany kodu produkcyjnego (K4). Objaw z GOAL jest więc zgodny z web. Jeśli właściciel uzna wejście na heks wroga za błędne także w web, to decyzja o regule gry: DECISION_REQUIRED (pytanie do właściciela, nie zmieniam zasad bez niego).
RUNDY: 2/10 (runda 1: pomiar i testy K2; runda 2: poprawka zarzutów FC R1, bez zmiany kodu produkcyjnego).
NASTĘPNY KROK: Evaluator R2 weryfikuje cytaty K1 (`git show 07d2fbd72:...`), artefakt pomiaru i komentarz testu; następnie Final Control R2. Przed READY_FOR_DEPLOY: pomiar K3 (zarzut 2) i bramki K5.
DEPLOY/PUSH: NIE WYKONANO

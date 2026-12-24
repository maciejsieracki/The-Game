# Final Control, runda 3: R-CLAUDE-D4-RELIEF-SEEDY-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-RELIEF-SEEDY-20261223
GOAL: Dla tych samych genOpts i seeda mapa portu jest identyczna z mapą webu także na seedach zgłoszonych jako rozbieżne, a dowodzi tego test z tymi seedami.
Stan zmierzony: f3246489ebc4e8e8a6d5e1609ec814b6fcb9499b (gałąź claude-wip/d4-relief-seedy). Pin web: 07d2fbd72f758705f8e1d59cc4968027ffbafe75 (tylko git show). Baza tematu: 950d8474dafc33a80ecbfe284117951b3def4178.
ZMIANY/COMMIT: FC nie zmienił kodu i nie commitował. Zakres rundy 3 (ec0e2aa95..f3246489e), wszystko w allowliście: generate.rs (+113/-12), tests/p6_d4_relief_seeds.rs (+77/-0), tests/p6_d4_relief_seeds_vectors/rand-1548-window.txt (+105), runs/.../18-operator-r3.md (+57, w 058c5530a), runs/.../20-obrona-r3.md (+29, w f3246489e). W src zmieniony wyłącznie generate.rs; playable*.rs nietknięte.
TESTY: patrz tabela K1 i sekcja Bramki.
BLOKADY: brak blokad FC. Punkt raportowy R3.4 i kolumna fazy w TSV nie zostały zmierzone (oznaczone niżej).
RUNDY: 3/5. Po poprawkach F1-F2 będzie runda 4/5.
NASTĘPNY KROK: Obrona na tej samej gałęzi usuwa F1 i F2 (bez zmiany zachowania kodu), potem FC ponownie dla zakresu F1-F2 (git diff --check, cargo fmt --check, testy bez zmian wyniku). Decyzję o push -fc i integracji podejmuje kierownik po FC.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty i odpowiedzi

1. ODDAL. Zarzut: brak ustaleń wymagających poprawki przed Final Control. Odpowiedź: PRZYJMUJĘ. Weryfikacja punkt po punkcie:
   - `git diff --numstat 058c5530a~1 058c5530a`: generate.rs 113+/12-, tests 77+/0-, wektor 105+, raport 57+. Zgodne.
   - Brak usuniętych linii w p6_d4_relief_seeds.rs (0 deleted). Zgodne.
   - `git diff --check` dla 058c5530a~1..058c5530a i ec0e2aa95..f3246489e: rc=0. Zgodne.
   - Niezależna symulacja (node 22, mulberry32 z gen-helpers.ts:57-64 @pin, oraz wariant u32 jak map_generator::Mulberry32), seed 1548: pierwsza różnica web vs u32 w wywołaniu 4917759; 101/101 wierszy okna 4917700..4917800 zgodnych z wektorem (obie kolumny). Zgodne.
   - Wszystkie pliki rundy 3 w allowliście. Zgodne.
   Wniosek: w kodzie i testach rundy 3 nie ma wady do naprawy. Ustalenia F1-F2 dotyczą zakresu tematu, nie rundy 3.

## Ustalenia FC (defenseNeeded=true)

F1. runs/.../sweep-konfiguracje.tsv: 37 wierszy (zgodna|zgodna) kończy się tabulatorem (pusta kolumna 13). `git diff --check 950d8474..f3246489e` daje rc=2 (sama runda 3 daje rc=0). Źródło: 673a928c3 (runda 1). Poprawka: usunąć końcowy TAB w tych wierszach (albo wpisać "-"), bez zmiany danych. Plik jest w allowliście (runs/**). Potem ponowić `git diff --check`.
F2. Linie pinu (kryterium 3 z dispatchu): w generate.rs komentarz przy WebMulberry32 (ok. linia 100) podaje tylko plik "gen-helpers.ts, pin 07d2fbd72"; linia 57-64 jest w commit message b7da85f3d. Przy sync_deleted (deposits.rs:148; generate.rs:1096 i 1213) brak linii pinu usunięć hex.zloze, które sync odtwarza. Poprawka: dopisać linie pinu w komentarzach (tylko komentarze, bez zmiany zachowania; potem cargo fmt --check).

## Tabela kryteriów końca (K1), pomiar na f3246489e

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1.1 (dispatch pkt 1) Konfiguracje z KONTEKSTU porównane z webem | `cargo test --locked --test p6_d4_relief_seeds`: 6 przypadków KONTEKSTU (555001, Standardowy 1, Malenki 42, Maly 808, Maly 4242, Standardowy 1234 przy 30%) zgodne z webem (porównanie 8 kanonicznych części: terrain, overlay, rivers, deposits, villages, riverPaths, starts, randCalls, hash FNV-1a 64 z webu). Historyczny PRZED: TSV kol. 11 (sprzed poz. 6) = 17 ROZBIEZNA; kol. 10 (kod rundy 1) = 1 ROZBIEZNA (1548). Ponowny pomiar PRZED przez mutację: K1.5. | spełnione |
| K1.2 (dispatch pkt 2) >=40 konfiguracji Malenki/Maly, 4 typy, land 20/30/40/60/80, relief low/medium/high, lista w katalogu runu | sweep-konfiguracje.tsv: 54 wiersze (nr 1-54). Malenki 26, Maly 26, Standardowy 2. Typy: kontynenty 13, pangea 12, wyspy 16, ziemia 13. Land: 20:11, 30:14, 40:11, 60:10, 80:8. Relief: low 16, medium 21, high 17. | spełnione (liczebność i pokrycie) |
| K1.2b (dispatch pkt 2) Każda rozbieżność ma ustaloną fazę generatora | TSV nie ma kolumny fazy. Kol. 12 podaje części mapy, nie fazy. FC nie czytał raportów narracyjnych. | NIE ZMIERZONO: brak danych w TSV, wymaga sprawdzenia w raportach rund 1-2 |
| K1.3 (dispatch pkt 3) Każda rozbieżność naprawiona w porcie jak web, z linią pinu, albo BLOCK | Naprawy: sync_deleted (deposits.rs:148; generate.rs:1096, 1213) i WebMulberry32 (generate.rs ok. 100-160). Pin: gen-helpers.ts:57-64 (`s += 0x6d2b79f5` bez wrap, sprawdzone git show @07d2fbd72, linia 60). W kodzie: tylko nazwa pliku dla mulberry32, brak linii pinu przy sync. Skutek naprawy sync potwierdzony mutacją (K1.5). | niespełnione częściowo (linie pinu w kodzie): F2 |
| K1.4 (dispatch pkt 4) Nowy test z wektorami webu: oba seedy i każda konfiguracja rozbieżna przed naprawą; czas; bez #[ignore] | tests/p6_d4_relief_seeds.rs: 20 przypadków. 17 wierszy TSV z kol. 11 = ROZBIEZNA (nr 1, 2, 3, 9, 11, 13, 15, 16, 22, 33, 39, 41, 42, 45, 48, 49, 51) ma odpowiedniki w teście, 17/17. Plus 808, 4242, 1234 (poz. 24). `grep '#\[ignore'`: 0 trafień. Końcowy przebieg: `p6_d4_relief_seeds`, 24 passed, 0 failed, 0 ignored, 520.39 s. Czasy przypadków: 1548 205.7 s; 2096 100.5 s; 1234 33.8 s; 6688 33.1 s; 5422 29.5 s; 808 16.3 s; 8798 22.3 s; 1 23.2 s; reszta poniżej 13 s. | spełnione |
| K1.5 (dispatch pkt 5) Przyczyna udowodniona: wyłączenie sync cofnięte kopią pliku, które seedy czerwienieją | Mutacja: `syncs_deleted_deposits` = false w generate.rs; po teście plik przywrócony, cmp identyczny z f3246489e. Wynik: 16 FAILED: 555001 i Standardowy 1 (zgłoszone), 42, 1274, 1822, 2096, 2233, 3055, 5422, 6688, 7110, 7321, 7954, 8587, 8798, 9220. Zielone: 1548 (przyczyna rundy 2, stan double), 808, 4242, 1234. | spełnione |
| K1.6 (dispatch pkt 6) Zielone: nowy test, golden_maps, golden_maps_108x74, genopts_session, m18_a, m18_b, m05*, m00_skeleton; marker 0 i 1 bez zmiany map | Wszystkie rc=0, 0 ignored: relief_seeds 24/24; golden_maps 6/6; golden_maps_108x74 5/5; genopts_session 11/11 (znaczniki 0 i 1); m18_a 4/4; m18_b 5/5; m05a_cover 6/6; m05a_masses 8/8; m05a_relief 3/3; m05a_tables 10/10; m05b_grow 3/3; m05b_tables 5/5; m00_skeleton 5/5. Marker 1 = dokładne u32 jak przed rundą 2 (GenRng::new używał Mulberry32::new w b7da85f3d^; map_generator.rs bez zmian od b7da85f3d^). Warunek BLOCK nie zachodzi. | spełnione |
| R2.1 (runda 2 pkt 1) Pierwsza faza i pierwsze różne wywołanie rand | Pełny przebieg webu (45-60 min) nie był powtarzany. Niezależna symulacja node: pierwsza różnica web vs u32 = wywołanie 4917759. | NIE ZMIERZONO w pełni (koszt przebiegu webu); zastąpione symulacją |
| R2.2 (runda 2 pkt 4) 1548 w teście; powyżej 5 min wymagany szybki test i #[ignore] | 1548 w teście, 205.7 s (<300 s), brak #[ignore]. | spełnione |
| R2.3 (runda 2 pkt 3) Naprawa w porcie; dowód różnicy funkcji JS | Web: `s += 0x6d2b79f5` bez zawijania (gen-helpers.ts:60). Node: pierwsza różnica double vs u32 = 4917759. Port WebMulberry32: 101/101 zgodne z wektorem. | spełnione |
| R3.2 (runda 3 pkt 2) Znacznik 1: dokładne u32; znacznik 0 bez GenRng; test przed i po progu dla obu wariantów bez liczenia mapy | `cargo test --lib each_marker_variant_picks_its_rand_stream_and_deposit_sync`: ok. rand_exact_stream_1548..., rand_streams_of_seed_1548_agree_before_call_4917759_and_split_at_it: ok (zgodność przed 4917759, rozjazd dokładnie w 4917759). Znacznik 0 = generate_map_opts (map_generator.rs:389-407), używa Mulberry32 bez GenRng. | spełnione |
| R3.3 (runda 3 pkt 3) Szybki test strumienia web wokół 4917759 | rand_web_stream_1548_matches_the_web_around_call_4917759: ok; 101 wierszy 4917700..4917800. | spełnione |
| R3.1 (runda 3 pkt 1) | Przeniesione do poz. 15, nie jest kryterium. | nie dotyczy |
| R3.4 (runda 3 pkt 4) Raport: inne miejsca z mulberry32 i szacunek wywołań | Punkt raportowy, nie kryterium. Grep wskazał użycia exact Mulberry32 w mapgen: cluster_compute.rs:427, 1455; cluster_rivals.rs:313; deposits.rs:354, 413; starts.rs:89; start_position.rs:270. Szacunku wywołań FC nie wykonał. | NIE ZMIERZONO (punkt raportowy) |

## Bramki

- `cargo fmt --check` (rust-port/engine): rc=0.
- `cargo clippy --locked --all-targets -- -D warnings` (rust-port/engine): rc=0, 7m17s.
- `cargo test --locked --lib each_marker_variant...`: ok.
- `git diff --check` runda 3 (ec0e2aa95..HEAD; 058c5530a~1..HEAD -- rust-port): rc=0.
- `git diff --check` cały temat (950d8474..HEAD): rc=2, 37 linii w sweep-konfiguracje.tsv (F1).
- Allowlista: wszystkie commity tematu (tag RELIEF) zmieniają tylko pliki z allowlisty. Literalny `git diff` wobec 950d8474 pokazuje też 39 plików rust-port/engine i 363 plików dyspozycje, bo linia bazowa zawiera scalenia cudzych tematów (np. 34dd27207, D4-24). Nie są to zmiany tego tematu.
- Sprawdzenie niezależne od rund: `git show b7da85f3d^:...generate.rs` pokazuje GenRng opartą na Mulberry32 (przed rundą 2), co potwierdza zgodność znacznika 1 z pre-rundową wersją.

## Uwagi (bez blokad)

- Kryterium K1.2b (faza w TSV) i R3.4 nie zostały zmierzone (patrz tabela).
- Pomiary wykonano w worktree FC (scratchpad/wf-relief/fc-D4-RELIEF-SEEDY-20261223-r3, usunięty), z własnym CARGO_TARGET_DIR (scratchpad/wf-relief/fc-target, usunięty po bramkach), nie w .target operatora.
- Z katalogu runu FC czytał tylko dane (sweep-konfiguracje.tsv, nagłówek wektora). Nie czytał narracji raportów.
- W worktree wt-relief-seedy jest nieśledzony plik 19-evaluator-r3.md, którego FC nie tworzył i nie ruszał. Ten raport (21-final-control-r3.md) zapisano w tym samym katalogu, bez commitu.

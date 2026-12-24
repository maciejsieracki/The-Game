STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-MAPA-ZLOTA-SEEDY-20261223
GOAL: Test złotych map dowodzi, że dla 5 seedów i 3 rozmiarów (76x52, 108x74, 168x120) hash pełnej mapy z generatora portu jest równy hashowi mapy z webu przy tych samych genOpts.
ZMIANY/COMMIT: e42cc4a57f2459c7dd4d37793836b08aa813144d. Trzy testy p6_d4_golden_maps{,_108x74,_168x120}.rs, katalog p6_d4_golden_maps_vectors/ (generator, golden.rs, 3 pliki wektorów), naprawa w mapgen/generate.rs i mapgen/deposits.rs.

STAN PRZED: 76x52 zgodne 5/5, 108x74 zgodne 3/5, rozbieżne: 108x74 wyspy/4711 (deposits) i kontynenty/314159 (deposits, randCalls).
PRZYCZYNA (z różnic składowych i kodu, bez zrzutów po fazach): pierwsza różniąca się faza to końcowe bramki (pass_final_gates, generator.ts:688-728). Relief kasuje w webie hex.zloze (gen-helpers.ts:2115), a port zerował tylko has_deposit; nazwa zostawała w DepositMeta. Skutek: złoże-widmo (miedź na 105,31) lub cyna na innym heksie.
NAPRAWA: DepositMeta::sync_deleted przed wymuszaniem złóż i przed relocate_forest_horses.
POMIAR PO: 15/15 zgodnych.

genOpts (gęstości medium, trudność normal, wioski włączone):

| Rozmiar | seed: typ | cywilizacje | miasta-państwa |
|---|---|---|---|
| 76x52 | 17 kont., 4711 pangea, 86420 wyspy, 314159 ziemia, 765432 kont. | 5 | 4 |
| 108x74 | 17 pangea, 4711 wyspy, 86420 ziemia, 314159 kont., 765432 pangea | 6 | 6 |
| 168x120 | 17 wyspy, 4711 ziemia, 86420 kont., 314159 pangea, 765432 wyspy | 7 | 6 |

Udział lądu: kontynenty 0,3; pangea 0,6; wyspy 0,5; ziemia 0,2. Wartości daje kreator z pinu przeklikany w jsdom; linie genOpts z main.ts są powtórzone w generatorze i sprawdzane co do treści.

TESTY:
- nowe testy: 6/6, 5/5, 5/5; p6_m00_skeleton 5/5; p6_m18_a 4/4
- dodatkowo po naprawie: p6_m18_b, playable_mapgen_d1b, session_map_features, playable_map_generation, p6_sesja_ai_a zielone
- clippy, fmt --check, git diff --check: OK; diff wobec bazy = allowlista
- mutacje (cofnięte przez kopię): thicken_coast 2→1 oraz 0x5eed→0x5eee (tylko część villages): po 5/5 czerwonych na 76x52
- ponowne wektory: 76x52 i 108x74 identyczne; 168x120 identyczne dla 4 z 5 map; źródła webu zgodne z pinem

CZAS (debug, 4 wątki, load na starcie ok. 2,9):
- 76x52: 4,9 s; 108x74: 34 s; 168x120: 278 s; razem ok. 318 s, powyżej 3 min mimo podziału na pliki
- pojedynczo, przy load 6-7: wyspy/17 142 s, kontynenty 54 s, ziemia 22 s, pangea 19 s

Opcje:
A. zostawić (ok. 5,3 min)
B. opt-level 3 dla testów: 168x120 w 190 s, kompilacja 8 min 48 s; wymaga Cargo.toml spoza allowlisty
C. przyspieszyć generator dla wysp (pozycja 15)
Rekomendacja: A, potem C.

NIE_ZMIERZONO: 168x120 przed naprawą; powtórka wektora 168x120 wyspy/17; pełny zestaw testów silnika; czasy na bezczynnej maszynie.

KANDYDACI:
1. Domyślne liczby cywilizacji i miast-państw z kreatora (tabela) różnią się od defaultCivTypesFromMapLabel (3/4/5) i defaultMiastaPanstwaFromMapLabel (Mały: 5), bo kreator zachowuje poprzedni wybór. Dotyczy pozycji 6 i 10.
2. Naprawa zmienia złoża części map sesji; wczytywania starych zapisów pod tym kątem nie badano.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO

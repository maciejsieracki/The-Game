STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231
GOAL: Poz. 156: skrócić czas testów złotych map w CI silnika bez #[ignore], bez usuwania przypadków i bez zmiany zachowania silnika; pomiar przed/po (wall i CPU user). Jeśli nie da się bez osłabienia: raport z liczbami.
ZMIANY/COMMIT: Tylko dokumentacja w katalogu runu (allowlista runu). Brak zmian w rust-port/ (w tym rust-port/engine/Cargo.toml i tests/), w gra/ i w WERSJE.md.
  - 16-obrona-r2.md: zarzut 2 (liczba wierszy) i zarzut 3 (etykieta wiersza g01 i wiersza 35) poprawione w tabeli sum.
  - 18-operator-r3.md: zarzut 1 (zakres K1, 67 nowo zmierzonych testów, definicja, mapowanie na CI) i zarzut 4 (BLOKADY 1 przepisane).
  - 16e-pomiar-mapgen-r3.tsv (nowy): surowe pomiary PRZED 67 testów.
  - 20-obrona-r3.md (nowy): ten raport.
  Commit: patrz pole commit w odpowiedzi strukturalnej. Nieśledzone 11-evaluator-r1.md, 13-final-control-r1.md i 19-evaluator-r3.md nie wchodzą do commita.
TESTY:
- Bramki: `git diff --check` exit 0 (zmiany wyłącznie w dokumentach). Kod nie zmieniony, więc clippy/fmt/suite_guard nie były potrzebne do tej rundy (wynik z rundy 2 i 18-operator-r3.md, K3, bez zmian).
- Pomiar PRZED nowego zakresu (base = HEAD bez zmian w rust-port; `--exact`, `--test-threads=1`, jeden przebieg na test, 4 rdzenie współdzielone; binarki z prywatnego CARGO_TARGET_DIR, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0, toolchain 1.100.1, --locked). Wszystkie 67 testów: rc=0, passed=True. Dane: dyspozycje/autobot/runs/R-CLAUDE-D5-ZLOTE-MAPY-CI-20261231/16e-pomiar-mapgen-r3.tsv.
  | binarka | testów | wall s | user s |
  |---|---|---|---|
  | suite_g11 (map_generator 6 + mapgen_gen_opts 6) | 12 | 0,37 | 0,35 |
  | suite_g04 (playable_mapgen_d1b) | 9 | 31,08 | 30,46 |
  | p6_d4_biome_stats | 17 | 43,16 | 41,94 |
  | p6_d4_deposit_stats | 5 | 33,25 | 32,60 |
  | p6_d4_relief_seeds | 24 | 269,42 | 264,71 |
  | razem nowo zmierzone | 67 | 377,28 | 370,06 |
  Łącznie z poprzednimi pomiarami PRZED: 105 testów (38 z rund 2-3 + 67).
- Zarzut 3, weryfikacja liczb z 16c-pomiar-r2.tsv: wiersz g01 to 5 przypadków 76x52: 0,960 + 0,897 + 1,836 + 0,653 + 0,965 = 5,311 s wall (base), 4,93 s user. Kontrola `p6_d4_vectors_cover_5_seeds_and_every_world_type_per_size` ma 0,004 s (base) i 0,003 s (cand) wall; NIE wchodzi do sumy 5,31. Wiersz „razem 15” (161,83 + 22,24 + 5,31 = 189,38) też jej nie zawiera. Zarzut podawał 0,005 s, dane pokazują 0,004 s.
- Zarzut 2: `wc -l 16c-pomiar-r2.tsv` = 111 linii (nagłówek + 110 wierszy danych); 110 wierszy danych = 35 base + 35 cand + 4 warianty x 10.
- Zarzut 1, sprawdzenie CI: `grep -n "all-targets\|test --locked" .github/workflows/rust-engine.yml` pokazuje krok główny `cargo test --locked --all-targets --no-fail-fast` (linie 101, 234) i krok `cargo test --locked --test suite_slow --test p6_d4_relief_seeds` (linie 109, 242). Cargo.toml: p6_d4_relief_seeds ma `test = false` (linie 90-92); p6_d4_biome_stats (81-82) i p6_d4_deposit_stats (85-86) nie mają `test = false`, więc biegną w kroku głównym.
- Zarzut 1, przeszukanie „golden”: `grep -li golden tests/*.rs` daje 15 plików; poza zakresem zostają p4_1h_move_model.rs, p4_1h_move_q6.rs, p4_1j_planned_march_state.rs, parity_suite.rs, view_overlays_siege_wonder_save.rs (golden stanu zapisu i ruchu, bez generacji mapy i bez hashy mapy).
- K3 w tej rundzie: `git diff --check` exit 0 po edycji dokumentów.
- Prywatny CARGO_TARGET_DIR (.target w worktree) zostanie usunięty po zapisie raportu. Worktree tematu nie usunięto.

ODPOWIEDZI NA ZARZUTY EWALUATORA r3 (19-evaluator-r3.md):
1. PRZYJMUJĘ — zakres K1 uzupełniony i zmierzony PRZED. Dowody: 18-operator-r3.md, sekcja „K1 (zarzut 1 Evaluatora r3)”: definicja zakresu, tabela 5 binarek i 67 testów, mapowanie na CI z numerami linii; 16e-pomiar-mapgen-r3.tsv (67 wierszy, rc=0, passed=True). Odpowiedź na pytanie o p6_d4_relief_seeds, p6_d4_biome_stats, p6_d4_deposit_stats: relief_seeds ma własny krok CI (rust-engine.yml:109, 242) i `test = false`; biome i deposit biegną w kroku `--all-targets` (rust-engine.yml:101, 234). Wszystkie pięć zmierzono.
2. PRZYJMUJĘ — 16-obrona-r2.md, sekcja ZMIANY/COMMIT: „(110 wierszy danych + nagłówek, czyli 111 linii: ...)”. Dowód: `wc -l` = 111, 110 wierszy danych.
3. PRZYJMUJĘ (etykieta) z korektą faktu — 16-obrona-r2.md, tabela sum: wiersz g01 miał błędną liczbę testów (6) i etykietę „+ kontrola”. Poprawiono na „5 przypadków 76x52; kontrola 0,004 s base / 0,003 s cand poza sumą”. Sprawdzenie: kontrola NIE jest w sumie 5,31 (0,960 + 0,897 + 1,836 + 0,653 + 0,965 = 5,311). Wiersz „razem 15” był już poprawny. Wiersz 35 przeliczono: suma 322,43 obejmuje 34 testy (15 przypadków map + 19 gen_progress); kontrola g01 jest 35. testem poza sumą.
4. PRZYJMUJĘ — 18-operator-r3.md, BLOKADY 1: zdanie o „tym samym rzędzie co rozrzut” usunięte. Nowe brzmienie: wynik nierozstrzygnięty, jeden przebieg na wariant, rozrzut niezmierzony; V2 i V3 gorsze od bazy o ok. 25-30 %, bez wnioskowania o wielkości szumu.

BLOKADY:
1. Cel skrócenia nie został osiągnięty bez osłabienia testów. Jedyny zmierzony kandydat (civ-engine opt-level = 3 w profilu testowym) dał -7,1 % user dla 15 przypadków map. Wynik nierozstrzygnięty (jeden przebieg, rozrzut niezmierzony). Kandydat odrzucony, nie wchodzi do commita.
2. Pomiar PO nie został wykonany dla żadnego testu w tej rundzie: nie ma zmiany kodu do zmierzenia. Pomiar PO z rundy 2 istnieje tylko dla odrzuconego kandydata profilu.
3. Rozrzut między przebiegami nie jest zmierzony (tylko hipoteza). Wymaga wielokrotnych przebiegów w czystych warunkach; zadanie techniczne.
4. Relief_seeds zmierzono na 269 s wall, generate.py podaje 230 s (pomiar z 2026-12-24). To różnica warunków obciążenia, nie zmiana kodu; nie jest to dowód skrócenia.
5. Brak decyzji właściciela. DECISION_REQUIRED nie zgłaszam.

RUNDY: 3/10 (obrona r3, ten sam ID i gałąź claude-wip/d5-zlote)
NASTĘPNY KROK: Evaluator r4 weryfikuje: 16e-pomiar-mapgen-r3.tsv (67 wierszy), sekcję K1 w 18-operator-r3.md, tabelę sum w 16-obrona-r2.md, brak zmian w rust-port i Cargo.toml. Następnie Final Control r4.
DEPLOY/PUSH: NIE WYKONANO

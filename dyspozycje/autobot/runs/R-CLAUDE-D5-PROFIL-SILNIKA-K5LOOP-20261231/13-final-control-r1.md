STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-PROFIL-SILNIKA-K5LOOP-20261231
GOAL: Poz. 143: profilowanie obliczeń silnika w teście p6_k5loop_wiring_a_pin (165–178 s CPU) i przyspieszenie BEZ zmiany wyników.
ZMIANY/COMMIT: Stan oceniany: 607f02bb6142f50d95942ab90ae8071ca3355732 (gałąź claude-wip/d5-prof), merge-base z 6535a2ac7cf5395490e8dd631436ac0e3d80aadd.
  Commity tematu (pełne SHA): d1437bfdc93359d964a3d633d4f97ac4cb40367c (optymalizacja, src), c0011ea7a70b959450f0236b9af05f31d6ba9063 (test determinizmu), 607f02bb6142f50d95942ab90ae8071ca3355732 (raport obrony R1).
  Zakres diff vs baza (5 plików, +251/-1):
  - rust-port/engine/src/domain/siege_tactics_pathstep.rs (allowlista: tak)
  - dyspozycje/autobot/runs/R-CLAUDE-D5-...-20261231/{00-dispatch,10-operator-r1,12-obrona-r1}.md (katalog runu: tak)
  - rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs (+58, POZA allowlistą src/**; patrz Blokady/pkt 6 i DO DECYZJI)
  git diff --check: czysto. Pliki wektorów i web nie zmienione.
  Zmiana kodu: CellHasher (splitmix64 finalizer, FxLike write_u64) dla HashMap<CellKey, Option<Tile>> rodziców BFS. Mapa rodziców używana wyłącznie przez insert/contains_key/get (siege_tactics_pathstep.rs:92,93,104,117,129); brak iteracji po mapie; DIRS4 i kolejność BFS bez zmian.

TESTY (wszystkie na 607f02bb; cargo z CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0, prywatny CARGO_TARGET_DIR):
  - cargo fmt --check: exit 0.
  - cargo clippy --lib --test suite_slow --test suite_g08 --test suite_g11 -- -D warnings: exit 0.
  - suite_slow p6_k5loop_wiring_a_pin (--test-threads=1): 20 passed, 0 failed, 0 ignored (113.75 s).
  - suite_g08 (zawiera p6_k5doc_t4b, parytet first_step): 493 passed, 0 failed, 0 ignored.
  - suite_g11 (zawiera p6_k5doc_t7b): 349 passed, 0 failed, 4 ignored (pliki z ignored nie są w diffie tematu).
  - determinizm_dwa_przebiegi_bit_w_bit: 1 passed, 0.56 s CPU; test w tests/p6_k5loop_wiring_a_pin.rs:487, bez #[ignore].
  - Mutacja (kopia pliku, cofnięta cp, git diff czysty): zamiana kolejności DIRS4 N<->E w siege_tactics_pathstep.rs:32 -> wektory_pinu_pelnej_bitwy_bajt_w_bajt FAILED (exit 101, panic p6_k5loop_wiring_a_pin.rs:439), 5.47 s. Mutacja samego hasza nie zmienia wyniku z założenia i nie jest twierdzona jako czerwieniąca.

KRYTERIA KOŃCA (K1–K3 z dispatchu; dopisków rund poza rundą 1 brak):
| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 profil z plik:linia i udziałem czasu | gdb, build suite_slow z CARGO_PROFILE_TEST_DEBUG=line-tables-only, 60 próbek `thread apply all bt 40` na wątku testu (perf/samply niedostępne). Inkluzywnie: first_step_along_path_to_attack 35/60 = 58.3% (BFS ścieżki ataku, wywołanie z advance_step_decide siege_tactics_advance.rs:113, advance_enter siege_tactics_loop.rs:3653); drain_timers 78.3%. Samoczasowo (#0): core::cmp eq 10.0%; binary_search_by (slice) 10.0%; in_bounds siege_tactics_pathstep.rs:36 5.0%; hashbrown find_inner/contains_key ~5%; CellHasher write_u64 5.0% i finish 3.3%; SipHasher reset/write (std, inne mapy) ~5%. Próba mała (60): błąd ok. ±6 pp. | spełnione (z zastrzeżeniem o próbie; w raporcie operatora brak tego profilu po zmianie, patrz Zarzut 2) |
| K2 wynik bez zmian: parytet z webem | wektory pinu pełnej bitwy, predkosc i zmiana_predkosci (suite_slow p6_k5loop_wiring_a_pin): wszystkie ok; suite_g08 493/0; suite_g11 349/0 (4 ignored poza tematem); pliki wektorów niezmienione w diffie | spełnione |
| K2 test determinizmu bit w bit | determinizm_dwa_przebiegi_bit_w_bit: ok, porównanie bitów HP/max_hp, zwycięzcy, tury, RNG, wyłomu i pełnego SessionOutcome, tryby skip i realtime | spełnione |
| K2 bez #[ignore], bez ucinania seedów/tur | grep `#[ignore]` w p6_k5loop_wiring_a_pin.rs i p6_k5doc_t4b.rs: brak; DIRS4 i seedy/tury niezmienione w diffie | spełnione |
| K2 kolejność iteracji, RNG, kolejność FP bez zmian | zmiana tylko wyszukiwania w mapie (brak iteracji, zob. ZMIANY); wynik testów jw. | spełnione |
| K3 pomiar przed/po w tych samych warunkach (user), CPU | patrz tabela niżej: PRZED 176.65/172.60 s user, PO 128.09/117.55 s user; ok. -28% do -32% CPU | spełnione (z zastrzeżeniem: obciążenie 1-min 3.9–6.9 na 4 rdzeniach, bez izolacji) |
| K3 cargo test dotkniętych celów | jw. (suite_slow, suite_g08, suite_g11): 0 failed | spełnione |
| K3 clippy -D warnings | exit 0 | spełnione |
| K3 fmt zielone | exit 0 | spełnione |
| K3 mutacja w zoptymalizowanym miejscu czerwieni test parytetu | DIRS4 N<->E: FAILED, panic p6_k5loop_wiring_a_pin.rs:439 | spełnione |

Pomiar czasu (ta sama maszyna, naprzemiennie, --test-threads=1, binaria zbudowane tą samą komendą; baza 6535a2ac7c vs 607f02bb):
  | wariant | przebieg | wall s | user s | testów |
  | PRZED (6535a2ac7c) | 1 | 177.30 | 176.65 | 19 |
  | PRZED (6535a2ac7c) | 2 | 175.01 | 172.60 | 19 |
  | PO (607f02bb) | 1 | 129.04 | 128.09 | 20 |
  | PO (607f02bb) | 2 | 118.10 | 117.55 | 20 |
  Różnica user: -27.5% (przebieg 1), -31.9% (przebieg 2). Dodatkowy test determinizmu trwa 0.56 s, więc nie zniekształca porównania. Parytet wektorów pinu alone: PRZED 6.83 s user, PO 5.25 s user.
  Liczba 163.68 s wall z raportu operatora nie została odtworzona (zmierzone PRZED: 175–177 s wall).

BLOKADY:
1. Brak izolacji czasowej: 1-min load 3.9–10.4 na 4 rdzeniach (inne tematy równoległe). Czas CPU użyty jako miarę główną.
2. Allowlista: test determinizmu (K2) leży w rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs, a allowlista tematu obejmuje tylko rust-port/engine/src/** i katalog runu. Konflikt dispatchu (K2 wymaga testu, allowlista go nie dopuszcza). Wymaga decyzji człowieka.
3. Raport operatora (10-operator-r1.md) nie zawiera: profilu po zmianie z plik:linia, ponownego PRZED w tych samych warunkach, pełnych SHA commitów. Zgodnie z zakazem, katalogu raportów nie czytałem; powyższe oceniam po zarzutach i stanie repo.

RUNDY: 1/10
NASTĘPNY KROK: runda 2 (Operator, ten sam ID i gałąź claude-wip/d5-prof): uzupełnić raport wg punktów NAPRAW poniżej; decyzja człowieka w sprawie allowlisty (pkt 6); potem Evaluator i Final Control. Bez zmian w kodzie src/ (nie są wymagane).
DEPLOY/PUSH: NIE WYKONANO

ODPOWIEDZI NA ZARZUTY (brak odpowiedzi od autora: każdy zarzut liczony jako PRZYJMUJĘ; rozstrzygnięcie poniżej):
1. ODDAL. Teza zarzutu jest nieprawdziwa na 607f02bb: test determinizmu istnieje: tests/p6_k5loop_wiring_a_pin.rs:487, fn determinizm_dwa_przebiegi_bit_w_bit, bez #[ignore], PASS (1/1, 0.56 s; w suite_slow 20/20). Raport operatora ma wskazać tę nazwę i plik:linia (to jest jedyna poprawka dokumentacyjna, bez zmiany testu). Uwaga o allowlist osobno: pkt 6 i DO DECYZJI.
2. NAPRAW (dokumentacja). Brak profilu po zmianie z plik:linia. Do raportu wpisać profil z sekcji K1 tego raportu (60 próbek gdb, BFS 58.3% inkluzywnie, wymienione funkcje i plik:linia). Zalecane: powtórzyć z większą próbą, np. 200+ próbek, i podać przedział ufności.
3. NAPRAW (dokumentacja). Pomiar PRZED 163.68 s nie jest odtwarzalny; w raporcie zastąpić tabelą z sekcji Pomiar czasu (PRZED 176.65/172.60 s user, PO 128.09/117.55 s user) i podać warunki obciążenia (load 1-min).
4. NAPRAW (dokumentacja). ZMIANY/COMMIT: podać pełne SHA: d1437bfdc93359d964a3d633d4f97ac4cb40367c (kod) i c0011ea7a70b959450f0236b9af05f31d6ba9063 (test), 607f02bb6142f50d95942ab90ae8071ca3355732 (raport). Zamiast odesłania do „odpowiedzi strukturalnej”.
5. ODDAL. Zmiana w siege_tactics_pathstep.rs:39-63 nie wymaga poprawki: hasher wpływa tylko na rozmieszczenie w kubełkach; mapa rodziców bez iteracji (verified 92–129); parytet zielony; mutacja DIRS4 czerwieni test; fmt i clippy zielone. Bez zmian w kodzie.

DO DECYZJI CZŁOWIEKA:
6. Allowlista (rust-port/engine/src/** i katalog runu) nie obejmuje rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs (+58 linii), a K2 wymaga testu. Właściciel decyduje: (a) rozszerzyć allowlistę o ten jeden plik, albo (b) przenieść test do src/ (nie jest to preferowane). Final Control nie rozstrzyga tej kwestii sam. Bez decyzji nie integrować.

ZAKRES I UWAGI:
- Zmiana w src jest dowodowo neutralna dla wyniku (parytet, determinizm, mutacja). Zysk CPU ok. 28–32%.
- Profil pokazuje, że BFS nadal dominuje (58%); dalsza optymalizacja poza tym tematem (rozmiar mapy, liczba kroków BFS) wymagałaby osobnego tematu i zmiany zachowania, więc nie wchodzi w K2.
- Narzędzia: perf i samply niedostępne, użyto gdb (z line-tables-only w osobnym buildzie, bez zmiany profilu testów w repo).
- Sprzątanie: usunięto worktree fc-SILNIKA-K5LOOP-20261231-r1 (pin), worktree bazy 6535a2ac7c oraz katalogi .target i .target-lt; worktree claude-wip/d5-prof (wt-prof) zostawiono, usunięto tylko jego katalogi build. Worktree d5-tdat i fc-STY-DATA-STREFA nie dotykane (inne tematy).
- Artefakty w scratchpadzie: /tmp/claude-0/s/978716030049/scratchpad/fc-samples (próbki gdb), fc-t-before-1/2.log, fc-t-after-1/2.log, fc-clippy.log, fc-mut1.log.

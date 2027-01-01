STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-PROFIL-SILNIKA-K5LOOP-20261231
GOAL: Poz. 143 — profilowanie obliczeń silnika w teście p6_k5loop_wiring_a_pin (165–178 s CPU) i przyspieszenie bez zmiany wyników (K1 profil, K2 parytet bit w bit, K3 pomiar przed/po + bramki). Runda 2: uzupełnienie raportu wg pkt 2–4 ustaleń Final Control z rundy 1 (bez zmian w src/).

ZMIANY/COMMIT:
- Baza: 6535a2ac7c. Worktree: /tmp/claude-0/s/978716030049/scratchpad/wt-prof, gałąź claude-wip/d5-prof (HEAD przed rundą 2: 607f02bb6142f50d95942ab90ae8071ca3355732).
- Kod optymalizacji (runda 1): `d1437bfdc93359d964a3d633d4f97ac4cb40367c` — tylko `rust-port/engine/src/domain/siege_tactics_pathstep.rs` (CellHasher + ParentMap dla mapy rodziców BFS). Zweryfikowane: `git diff d1437bfdc9..HEAD -- rust-port/engine/src` jest puste, czyli od tego commita src/ nie zmieniało się.
- Test determinizmu (runda 1, Obrona): `c0011ea7a70b959450f0236b9af05f31d6ba9063` — `rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs` (+58 linii) i korekta raportu 10-operator-r1.md.
- Raport obrony: `607f02bb6142f50d95942ab90ae8071ca3355732` — 12-obrona-r1.md.
- Runda 2 (ten raport): `14-operator-r2.md` w katalogu runu; commit końcowy tej rundy powstaje po zapisie tego pliku (SHA w polu commit odpowiedzi strukturalnej). Nie zmieniono żadnego pliku poza raportem.
- Pliki nieśledzone `11-evaluator-r1.md` i `13-final-control-r1.md` nie są częścią zmian tej rundy i nie zostały dodane do commita.

PKT 1 FC (test determinizmu) — ODDANE, bez zmiany testu:
- Test istnieje: `rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs:487`, `fn determinizm_dwa_przebiegi_bit_w_bit`, atrybut `#[test]` w linii 486. Grep `ignore` w pliku trafia tylko w komentarz dokumentacyjny (linia 485: „Bez `#[ignore]`”), nie w atrybut. Wynik z rundy 1 (korekta 10-operator-r1.md): moduł 20/20 passed. W tej rundzie nie uruchamiano ponownie (brak zmiany kodu).

PKT 2 FC (profil po zmianie) — UZUPEŁNIONE WYŁĄCZNIE O DANE ZMIERZONE W REPOZYTORIUM:
- Profil po zmianie: build testowy z `CARGO_PROFILE_TEST_DEBUG=line-tables-only` (tylko do profilowania), gdb, 90 próbek wątku testu podczas `p6_k5loop_wiring_a_pin::` (bez determinizmu). Źródło: 10-operator-r1.md, sekcja KOREKTA.
- Udział BFS `first_step_along_path_to_attack` w stosach: 53/90 = 58,9 % (inkluzywnie).
- Miejsca z plik:linia (udział próbek, gdzie to najgłębsza ramka projektu):
  - `siege_tactics_pathstep.rs:104` `parent.contains_key(&nk)` (CellHasher): 15/90 = 16,7 %
  - `siege_tactics_pathstep.rs:117` `parent.insert(nk, Some(cur))`: 9/90 = 10,0 %
  - `siege_tactics_pathstep.rs:111` `st.board.occ.contains_key(&nk)` (SipHash): 6/90 = 6,7 %
  - `siege_tactics_pathstep.rs:48-49` `CellHasher::finish`: 2/90 = 2,2 %
  - `siege_tactics_inputs_terrain.rs:47` `norm_terrain` (poza BFS, prepare_scene): 7/90 = 7,8 %
  - `battle_setup_terrain.rs:489` `at_f` (z `passable_for_unit` w BFS): 5/90 = 5,6 %
- Dane z dispatchu FC (gdb, 60 próbek, BFS 58,3 %, `in_bounds` pathstep.rs:36 5,0 % self, `CellHasher::write_u64` 5,0 %, `finish` 3,3 %) NIE są odtworzone w repozytorium ani w raportach tematu i nie zostały tu przepisane jako pomiar. Nie ma artefaktu (log gdb ani skrypt) potwierdzającego te liczby. Oznaczam jako niepotwierdzone.
- Powtórzenie z 200+ próbkami i przedział ufności: NIE WYKONANO w tej rundzie (koszt: build z line-tables oraz kilkaset attachów gdb przy ok. 2–3-minutowym przebiegu testu). Przy n=90 przedział ufności 95 % dla udziału 58,9 % wynosi około ±10 pkt proc. (Wilson), więc wynik jest wskazówką, nie precyzyjnym pomiarem. Pozostaje jako NOTATKA, nie blokada rundy.
- Wniosek bez zmian: po optymalizacji koszt przesunął się z SipHash na same operacje mapy; dalsze przyspieszenie wymagałoby zmiany struktury BFS (poza małym diffem).

PKT 3 FC (pomiar przed/po) — ZASTĄPIONE POMIAREM Z REPOZYTORIUM (korekta rundy 1):
- Usunięto PRZED 163,68 s z sekcji pierwotnej (nieodtworzalne, niewyizolowane).
- Pomiar powtórzony w tej samej sesji, ten sam `suite_slow`, filtr `p6_k5loop_wiring_a_pin::` z `--skip determinizm_` (19 testów), `--test-threads=1`, debug=0, serie naprzemienne BASE (6535a2ac7c) i NEW (d1437bfdc9):
  - BASE run1: WALL 169,35 s, USER 160,28 s; run2: WALL 158,80 s, USER 153,48 s. Średnia WALL 164,07 s, USER 156,88 s.
  - NEW run1: WALL 123,76 s, USER 122,46 s; run2: WALL 123,31 s, USER 116,97 s. Średnia WALL 123,54 s, USER 119,72 s.
  - Redukcja: WALL −24,7 %, USER −23,7 %. Zakresy serii nie nakładają się (BASE min 158,8 s, NEW max 123,8 s).
- Obciążenie (loadavg 1 min, 4 rdzenie, współdzielone z innymi tematami): przed BASE 13,93 / 6,14, przed NEW 6,66 / 8,62.
- Liczby FC (PRZED 6535a2ac7c 176,65 / 172,60 s user, PO 607f02bb 128,09 / 117,55 s user, load 3,9–10,4) NIE są odtworzone w tym repozytorium. Nie przepisuję ich jako pomiaru Operatora. Zostawiam pomiar z repozytorium jako jedyny podstawowy.
- Uwaga: PO w raporcie wskazuje `d1437bfdc9` (kod), nie `607f02bb` (raport obrony). Kod pomiaru to commit z d1437bfdc9.

PKT 4 FC (pełne SHA) — NAPRAWIONE:
- Kod: d1437bfdc93359d964a3d633d4f97ac4cb40367c
- Test: c0011ea7a70b959450f0236b9af05f31d6ba9063
- Raport obrony: 607f02bb6142f50d95942ab90ae8071ca3355732
- Wszystkie trzy SHA zweryfikowane `git show --stat` w worktree.

PKT 5 FC (siege_tactics_pathstep.rs:39-63) — ODDANE, bez zmian w kodzie:
- Mapa rodziców używana tylko przez `insert` / `contains_key` / `get` (linie 92, 93, 104, 117, 129). Brak iteracji po mapie, więc wybór hasza nie zmienia kolejności BFS. Parytet zielony (runda 1), mutacja DIRS4 (N↔E) czerwieni `wektory_pinu_pelnej_bitwy_bajt_w_bajt` i `predkosc_bitwy_wektory_pinu_bajt_w_bajt`, fmt i clippy zielone.

PKT 6 FC (allowlista: tests/p6_k5loop_wiring_a_pin.rs) — DO DECYZJI CZŁOWIEKA:
- Allowlista tematu (`rust-port/engine/src/**` i katalog runu) nie obejmuje `rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs` (+58 linii, test determinizmu wymagany przez K2).
- Decyzja właściciela: rozszerzyć allowlistę o ten plik albo inaczej. Operator nie rozszerza allowlisty sam. Bez tej decyzji nie integrować.
- Pytanie nie dotyczy zachowania gry, więc nie jest pytaniem „jak w webie”.

TESTY:
- Runda 2: brak zmian kodu, nie uruchamiano nowych testów. Wyniki rundy 1 (korekta 10-operator-r1.md): `cargo fmt --check -p civ-engine` exit 0, `cargo clippy --all-targets -- -D warnings` exit 0, `p6_k5loop_wiring_a_pin::` 20/20 passed, suite_g01 334, suite_g02 335, suite_g03 456, suite_g06 526 (1 ignored, pre-istniejący), suite_g07 377, suite_g09 350 (1 ignored, pre-istniejący), suite_g12 390, wszystkie exit 0.
- `git diff --check` dla zmian rundy 2: do wykonania przy commicie (tylko raport).
- Cargo: nie uruchamiano w tej rundzie, więc nie było katalogu `.target` do usunięcia.

BLOKADY:
- Brak powtórzenia profilu z 200+ próbkami i przedziałem ufności (PKT 2): NOTATKA, nie blokada rundy.
- Liczby FC dla PRZED/PO i profilu (60 próbek) nie mają artefaktu w repo: zgłoszone jako niepotwierdzone.
- PKT 6: decyzja właściciela o allowliście (DECISION) — bez niej nie integrować.

RUNDY: 2/10 (poprawka raportu wg ustaleń FC z rundy 1; w rundzie nie zmieniono src/ ani testów)
NASTĘPNY KROK: Evaluator (runda 2) weryfikuje raport względem pkt 1–6; Final Control zatwierdza. Decyzja właściciela w sprawie allowlisty (PKT 6) przed integracją. Operator nie integruje.
DEPLOY/PUSH: NIE WYKONANO

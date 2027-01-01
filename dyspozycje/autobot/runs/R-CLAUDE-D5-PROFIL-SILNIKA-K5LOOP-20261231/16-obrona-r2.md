STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-PROFIL-SILNIKA-K5LOOP-20261231
GOAL: Poz. 143 — profilowanie obliczeń silnika w teście p6_k5loop_wiring_a_pin i przyspieszenie bez zmiany wyników (K1 profil z plik:linia, K2 parytet i determinizm, K3 pomiar przed/po i bramki). Obrona R2: odpowiedzi na zarzuty 1–4 Evaluatora (runda 2). Bez zmian w src/ i w kodzie testów.

ZMIANY/COMMIT:
- Baza rundy: 3028c18065 (HEAD Operatora R2). Kod optymalizacji nadal `d1437bfdc93359d964a3d633d4f97ac4cb40367c` (tylko `rust-port/engine/src/domain/siege_tactics_pathstep.rs`); test `c0011ea7a70b959450f0236b9af05f31d6ba9063`.
- Nowe w tej rundzie (allowlista: katalog runu):
  - `dyspozycje/autobot/runs/R-CLAUDE-D5-PROFIL-SILNIKA-K5LOOP-20261231/profil-r2-dowod/` — 90 surowych próbek gdb `probki/s001.txt`…`s090.txt` wraz z `probki/meta.txt` i `probki/run.log` (log przebiegu testu: 19 passed, finished in 260.70 s), skrypt parsera `wt-prof-parse.py` (ścieżki względne do własnego katalogu, uruchamiany `python3 -I`), wynik `wynik-parsera.txt`.
  - `dyspozycje/autobot/runs/R-CLAUDE-D5-PROFIL-SILNIKA-K5LOOP-20261231/16-obrona-r2.md` — niniejszy raport.
- Commit końcowy tej rundy: SHA w polu `commit` odpowiedzi strukturalnej (commit dodaje wyłącznie powyższe ścieżki; pliki nieśledzone `11-evaluator-r1.md` i `13-final-control-r1.md` nie są dodawane).
- Brak zmian w `rust-port/engine/src/**` i w `rust-port/engine/tests/**`. `gra/` nietknięte.

ODPOWIEDZI NA ZARZUTY:

1. DO DECYZJI CZŁOWIEKA — allowlista pliku testu.
   Stwierdzenie trafne: `git diff --stat 6535a2ac7c -- ` pokazuje `rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs | 58 +++` poza allowlistą (`rust-port/engine/src/**` i katalog runu). Nie naprawiam tego samodzielnie, bo wybór należy do właściciela i wytwór sam go nie rozstrzyga. Dowód sprzeczności: dispatch K2 wymaga testu `determinizm_dwa_przebiegi_bit_w_bit`, a allowlista wyklucza katalog `tests/`.
   Warianty do wyboru przez właściciela:
   (a) rozszerzyć allowlistę o jeden plik `rust-port/engine/tests/p6_k5loop_wiring_a_pin.rs` (test zostaje jak jest, 58 linii, `#[test]` w linii 486, funkcja w linii 487);
   (b) przenieść test do `rust-port/engine/src/domain/…` jako moduł `#[cfg(test)]`, co wymaga przeniesienia helperów `vectors()`, `pin_session_data()`, `run_vector()` i `winner_pin()` — mieści się w allowlist, ale to większy diff;
   (c) zmienić kryterium K2 (usunąć wymóg testu determinizmu) — wymaga decyzji właściciela o zmianie kryterium.
   Do czasu decyzji: bez integracji.

2. PRZYJMUJĘ — dowody profilu nie były odtwarzalne w runie.
   Poprawka: skopiowano wszystkie 90 próbek, meta.txt i run.log do `profil-r2-dowod/probki/`, skrypt parsera do `profil-r2-dowod/wt-prof-parse.py` z ścieżką względną (oryginał miał bezwzględną ścieżkę do scratchpadu). Wynik uruchomienia `python3 -I wt-prof-parse.py` zapisany w `profil-r2-dowod/wynik-parsera.txt`.
   Weryfikacja zgodności z tabelą w 14-operator-r2.md (PKT 2): `samples 90 with worker stack 90 BFS inclusive 53` (53/90 = 58,9 %); `siege_tactics_pathstep.rs:104` = 15; `:117` = 9; `:111` = 6; `norm_terrain` (`siege_tactics_inputs_terrain.rs:47`) = 7; `battle_setup_terrain.rs:489` (`at_f`) = 5; linie 48 i 49 razem = 2. Wszystkie liczby zgodne.
   Uwaga dla czytelnika: parser liczy ramkę projektu najgłębszą w stosie („innermost project frame”), a wiersze „inclusive” liczą wystąpienie linii w dowolnym miejscu stosu; udziały procentowe w 14-operator-r2.md są z pierwszej kategorii.

3. PRZYJMUJĘ — ograniczenie testu determinizmu.
   Test `determinizm_dwa_przebiegi_bit_w_bit` (`p6_k5loop_wiring_a_pin.rs:487`) uruchamia ten sam wektor dwa razy w jednym procesie i porównuje bity HP, stan jednostek, zwycięzcę, turę, wyłom, liczbę rzutów RNG i cały `SessionOutcome` dla trybów `skip` i `realtime`. Dowodzi więc zgodności między dwoma przebiegami w obrębie tego samego procesu. NIE dowodzi zgodności między różnymi procesami ani między różnymi uruchomieniami binarki. Komentarz dokumentacyjny testu (linie 483–485) mówi to samo wprost („w tym samym procesie”); żadna z prac Operatora nie twierdzi, że test obejmuje przebiegi międzyprocesowe, ale sformułowanie „determinizm bit w bit” bez zastrzeżenia należy czytać jako „w obrębie procesu”.
   Argument z kodu, dlaczego zmiana nie wprowadza niedeterminizmu między procesami: mapa rodziców BFS to `ParentMap = HashMap<CellKey, Option<Tile>, BuildHasherDefault<CellHasher>>` (`siege_tactics_pathstep.rs:63`) — hasher bez losowego seeda, a użycia to wyłącznie `parent.insert` (linie 93, 117), `parent.contains_key` (linia 104) i `parent.get` (linia 129). Brak iteracji po mapie, więc kolejność BFS nie zależy od kolejności hashowania. To jest wniosek z kodu, NIE wynik testu międzyprocesowego; test międzyprocesowy nie był uruchamiany w tej rundzie.
   Zastrzeżenie raportowe: K2 w zakresie „między procesami” — niezweryfikowane testem, uzasadnione kodem.

4. PRZYJMUJĘ — pomiar K3 nie został powtórzony przez Evaluatora; bez poprawki, warunki pomiaru wskazane.
   Warunki pomiaru z 14-operator-r2.md (PKT 3): ta sama sesja, ten sam `suite_slow`, filtr `p6_k5loop_wiring_a_pin::` z `--skip determinizm_` (19 testów), `--test-threads=1`, debug=0, serie naprzemienne BASE (6535a2ac7c) i NEW (d1437bfdc9), dwa biegi każdej wersji.
   Wyniki: BASE WALL 169,35 s / 158,80 s (średnia 164,07 s), USER średnio 156,88 s; NEW WALL 123,76 s / 123,31 s (średnia 123,54 s), USER średnio 119,72 s. Redukcja WALL −24,7 %, USER −23,7 %. Zakresy serii nie nakładają się.
   Zastrzeżenie: obciążenie nie było identyczne — loadavg 1 min przed serią BASE 13,93 / 6,14 (start/koniec), przed serią NEW 6,66 / 8,62, współdzielone z innymi tematami na 4 rdzeniach. Wartość liczbowa zysku należy czytać z marginesem kilku procent, zgodnie z uwagą Evaluatora; kierunek zysku jest spójny w obu seriach. Liczby Final Control (PRZED 176,65 s, PO 128,09 s) nie mają artefaktu i nie są przepisane jako pomiar.

TESTY:
- Ta runda: brak zmian kodu Rust, więc nie uruchamiano cargo; katalog `.target` nie powstał (nic do usunięcia).
- Kontrola dowodu: `python3 -I profil-r2-dowod/wt-prof-parse.py` — wynik w `profil-r2-dowod/wynik-parsera.txt` (zgodny z 14-operator-r2.md).
- Ostatni wynik bramek kodu (runda 1, bez zmian od tamtej pory w `src/`): `cargo fmt --check -p civ-engine` exit 0; `cargo clippy --all-targets -- -D warnings` exit 0; `p6_k5loop_wiring_a_pin::` 20/20 passed (z testem determinizmu, 114.28 s); suite_g01 334, suite_g02 335, suite_g03 456, suite_g06 526 (1 ignored, istniejący), suite_g07 377, suite_g09 350 (1 ignored, istniejący), suite_g12 390; wszystkie exit 0.
- `git diff --check` dla plików tej rundy: do wykonania przed commitem (patrz niżej).

BLOKADY:
- PKT 1 (allowlista `tests/p6_k5loop_wiring_a_pin.rs`): DO DECYZJI CZŁOWIEKA. Bez decyzji nie integrować.
- Brak testu międzyprocesowego determinizmu (zastrzeżenie przy zarzucie 3): NOTATKA, nie blokada rundy.
- Brak powtórzenia profilu z 200+ próbkami i przedziałem ufności (n=90, Wilson ±~10 pkt proc. przy 58,9 %): NOTATKA.

RUNDY: 2/10 (runda obrony 2: odpowiedzi 1–4, bez zmian w kodzie)
NASTĘPNY KROK: Właściciel rozstrzyga zarzut 1 (wariant a/b/c). Po decyzji: Evaluator weryfikuje odpowiedzi 1–4 i dowody w runie; Final Control zatwierdza; Operator/Obrona nie integrują.
DEPLOY/PUSH: NIE WYKONANO

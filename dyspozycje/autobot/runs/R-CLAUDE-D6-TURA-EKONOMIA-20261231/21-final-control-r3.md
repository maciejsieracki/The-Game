STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-TURA-EKONOMIA-20261231 (pozycja 104 D6), runda 3/10, Final Control
GOAL: ocena rundy 3 wobec acd37801995da5e1e5de7ca0e3e20d037df8fa3f (gałąź claude-wip/d6-tura-ekonomia); web (pin 07d2fbd72) rozstrzyga; kryteria końca K1-K6 z dispatchu zmierzone ponownie.
ZMIANY/COMMIT: brak zmian kodu i brak commita (zlecenie: tylko ocena). Worktree tymczasowy fc-6-TURA-EKONOMIA-20261231-r3 (detached acd3780) usunięty; katalog CARGO_TARGET_DIR tymczasowy usunięty. Merge-base z bad21376af: bad21376af (zgodne). Zakres zmian bad21376af..HEAD: rust-port/engine/src/domain/{playable.rs, turn_economy_loop.rs}, rust-port/engine/tests/{p6_ekonomia_session.rs, suites/*.rs, suites/README.md, suites/generate.py}, dyspozycje/... — wszystko w allowliście. gra/: 0 zmian (git diff --stat pusty). Trzy pliki testów z zarzutów 1-4 (p6_r7k7c.rs, p6_ulepszenia_budowa_r2.rs, p6_unit_replace_l3_state.rs) są bajt-w-bajt jak w bad21376af.
TESTY:
- git diff --check bad21376af HEAD: czysto.
- cargo +1.100.1 fmt --check (w rust-port/engine): exit 0.
- python3 tests/suites/generate.py --check: "OK: grupy i Cargo.toml zgodne z generatorem", exit 0.
- Polskie litery w dodanych liniach rust-port/engine (src, tests): 0 trafień (grep po git diff bad21376af HEAD).
- cargo +1.100.1 test --locked --test suite_g05: 387 passed, 0 failed (w tym p6_ekonomia_session, 3 testy).
- cargo +1.100.1 test --locked --test suite_g08 (bez --no-fail-fast, pierwszy błąd): 396 passed, 4 failed, 2 ignored:
  * p6_r7k7c::wiring::trzy_tury_przyrosty_wojny_trafiaja_do_stanu (p6_r7k7c.rs:272): lewa [(50,57),(90,14),(90,15)] vs oczekiwane [(50,56),(90,12),(90,12)].
  * p6_produkcja_nauka::live_state_matches_the_oracle_inputs (p6_produkcja_nauka.rs:217, hard-egipt).
  * p6_produkcja_nauka::advance_turn_adds_the_web_science_to_the_human_pool_and_the_ai_pools (:316, AI owner 23: 9.0 vs 8.0).
  * p6_produkcja_nauka::city_science_equals_the_web_for_every_city_and_owner (:230, owner 19: {25: 4.0} vs {25: 2.0}).
- cargo +1.100.1 test --locked --no-fail-fast --test suite_g11: 599 passed, 5 failed:
  * p6_ulepszenia_budowa_r2::k3_wycinka_koszt_startu_cofniecie_plon_i_koniec_lasu
  * p6_ulepszenia_budowa_r2::k3_zakonczona_wycinka_nie_plynie_ponownie
  * p6_ulepszenia_budowa_r2::k4_zapis_w_srodku_wycinki_daje_ten_sam_dalszy_przebieg
  * p6_ulepszenia_budowa_r2::k7_wycinka_zgodna_z_wektorami_weba
  * p6_unit_replace_l3_state::zapis_sprzed_etapu_2_jest_wyjsciem_generatora_startu
- NIE URUCHOMIONO przez FC w tej rundzie: cargo test engine pełny (--no-fail-fast; defensa podaje 5980 passed / 16 failed przed cofnięciem punktu 8, po cofnięciu nie podano pełnego wyniku), suite_g06/g12 po ostatniej zmianie (defensa podaje 391/0 i 458/0), rust-port/client, clippy --all-targets -D warnings, node tools/bramki-przed-push.mjs --base bad21376af (w tym i18n-kod-en). Wynik tych bramek nie jest zmierzony; defensa podaje ich wyniki tylko częściowo.
- Zgodność z web (git show 07d2fbd72:gra/src/main.ts:38958-38963): potwierdzone `(aiSkarbiecByOwner.get(oid) ?? 0) + aiEcon.pieniadz`, zapis `aiSkarbiecByOwner.set(oid, aiSkarb)`.
- Pochodzenie czerwieni p6_produkcja_nauka: teza obrony (punkt "p6_produkcja_nauka 3 — NIE z tej rundy, ten sam wynik na bazie bad21376af") NIE została przeze mnie zweryfikowana (wymagałaby osobnego buildu bazy). Traktuję jako twierdzenie nieweryfikowane.

KRYTERIA KOŃCA (K1 z dispatchu; pomiar ponowny na acd3780):
| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 Tabela web -> port z liniami webu i kolejnością faz | Raport 16-obrona-r2.md (linie 48-66) zawiera punkty web z liniami i listę L1-L13, ale sam raport przyznaje "K1 ... CZĘŚCIOWO"; pełna tabela pól GameEconomyContext -> źródło nie istnieje; brak tabeli kolejności faz dla C (advance_production). Pomiar: ls dyspozycje/.../runs/R-CLAUDE-D6-TURA-EKONOMIA-20261231/ oraz odczyt raportu. | NIESPEŁNIONE (częściowo) |
| K2 Wektory z generatora .mjs uruchamiającego kod pinu (tests/p6_ekonomia_vectors/) | find rust-port -name 'gen-ekonomia*' -> brak; test -d rust-port/engine/tests/p6_ekonomia_vectors -> brak katalogu. | NIESPEŁNIONE |
| K3 Test przez advance_turn na nowej grze po N turach: ludność, skarbiec, kolejka jak w wektorach | W p6_ekonomia_session.rs test advance_turn_banks... usunięty (grep: brak wywołań advance_turn w kontekście ekonomii z wektorem); brak testu N-turowego z wektorami. Testy g05 (387/0) nie obejmują tego kryterium. | NIESPEŁNIONE |
| K4 Sejw i dalsza tura dają ten sam stan co bez zapisu | cargo test suite_g05: test saved_and_restored_session_takes_the_same_next_turn przechodzi (1 tura). Kryterium wymaga N tur w kontekście K3 — pokryte tylko na 1 turze. | SPEŁNIONE (częściowo: 1 tura) |
| K5 Istniejące testy zielone bez łagodzenia; zmiana oczekiwań tylko z linią webu | suite_g08: 4 czerwone (3 p6_produkcja_nauka + p6_r7k7c::trzy_tury); suite_g11: 5 czerwonych (p6_ulepszenia_budowa_r2 x4, p6_unit_replace_l3_state x1). Pliki testów przywrócone do bad21376af (git diff pusty), więc łagodzenia oczekiwań nie ma, ale testy są czerwone i nie ma decyzji o wyjątku. | NIESPEŁNIONE |
| K6 Lista luk wobec webu z plikiem i linią | Raport 16-obrona-r2.md: L1-L13 z plikami/liniami (grep "L1[0-3]" w raporcie: L12, L13 obecne); w kodzie turn_economy_loop.rs:1226 i :1413 mówią "L1-L13", playable.rs:4151 mówi "gap L12" (spójne z zakresem 1-13). Lista luk istnieje; K6 wymaga też zgodności tabeli z K1, która jest niepełna. | SPEŁNIONE (lista); numeracja spójna |

Kryteria nie zmierzone (poza tabelą): brak. Bramki z dispatchu (cargo test engine pełny, client, clippy, bramki-przed-push, i18n) nie zostały zmierzone przez FC; patrz TESTY.

ZARZUTY (numer = numer zarzutu):
1. DO DECYZJI CZŁOWIEKA. Teza potwierdzona: w B1 zmieniono 6 zielonych testów (p6_r7k7c, p6_ulepszenia_budowa_r2 x4, p6_unit_replace_l3_state x1). Obrona przywróciła oryginalne oczekiwania (bajt-w-bajt bad21376af, zweryfikowane git diff) i zostawiła je czerwone. Stan: K5 niespełnione. Wybór "zostaw czerwone do K2" albo "jawny wyjątek" należy do orkiestratora/człowieka; nie ma tu prawidłowej poprawki bez wektorów z K2.
2. NAPRAW (wykonano w acd3780). Zweryfikowane: grep po rust-port/engine/tests nie znajduje ai_bank_income, economy_wood_credit, economy_tick_expectation, expected_tick. Usunięto też test advance_turn_banks_the_city_economy_into_the_human_treasury. Pozostają wywołania run_session_economy_tick w p6_ekonomia_session.rs:19,44,58 — to testy struktury ticku (nie wartości z portu w expected), dopuszczalne.
3. NAPRAW (wykonano). p6_unit_replace_l3_state.rs identyczny z bad21376af; klucze cityStock i treasury nie są usuwane. Test nadal czerwony (pkt 1).
4. NAPRAW (wykonano). p6_ulepszenia_budowa_r2.rs identyczny z bad21376af; k7 nie dolicza credit_total z portu. Test czerwony na :709 (pkt 1).
5. NAPRAW (wykonano). p6_ekonomia_session.rs:38-41 zawiera assert_eq!(game.state(), &state, "tick takes the state by reference only"). Uwaga: asercja była w wersji 3557a35 nieobecna, obecna w acd3780 — zarzut był zasadny dla stanu rundy 3 Operatora i został naprawiony.
6. NAPRAW (NIE wykonano w rundzie 3; wymagane w rundzie 4). Brak rust-port/engine/tests/p6_ekonomia_vectors/ i gen-ekonomia.mjs (sprawdzone find). K3 (N tur advance_turn z wektorami) też brak. Obrona przyjęła zarzut i zapisała plan rundy 4 (K2 najpierw).
7. NAPRAW (wykonano). Numeracja L1-L13 w turn_economy_loop.rs:1226, :1413 i raporcie. playable.rs:4151 mówi "gap L12" — zgodne z zakresem (L12 to jedna z luk); nie jest sprzeczne. Drobne: komentarz w playable.rs:4151 mógłby podać zakres, nie jest to blokada.
8. DO DECYZJI CZŁOWIEKA. Web jednoznacznie czyta brak wpisu jako 0 i banku pieniadz do niego (main.ts:38958: `(aiSkarbiecByOwner.get(oid) ?? 0) + aiEcon.pieniadz`). Port pomija owner bez wpisu (playable.rs:4158-4175), co jest odchyleniem od webu (L12). Obrona próbowała wpisu 0 i cofnęła go, bo złamał pinowy test p6_kapitulacja (owner 101, pin 0 vs port 2.0) i r3d_sejw_stan_3d (6 testów). Konflikt z pinowym wektorem jest realny, więc zasada "web rozstrzyga" wymaga, by wektor został zweryfikowany względem web (nie względem portu) przez K2; do tego czasu decyzja należy do człowieka. Odchylenie jest nazwane (L12), nie ukryte.
9. NAPRAW (w rundzie 4). Bramki z dispatchu nie zostały uruchomione w pełnym zestawie: cargo test engine pełny z wynikiem na commicie kandydata, testy client, clippy --all-targets -D warnings, node tools/bramki-przed-push.mjs --base bad21376af (i18n-kod-en). Wykonane przez FC: fmt, generate --check, git diff --check, grep polskich liter, suite_g05/g08/g11.
Dodatkowo (nowe ustalenie FC): p6_produkcja_nauka (3 czerwone testy, plik niezmieniony od bad21376af) — obrona twierdzi, że były czerwone już na bazie. Nie zweryfikowałem tego buildem bazy. Jeśli potwierdzone, to czerwień zastana, nie spowodowana tą tury — wymaga wpisu w K5 jako wyjątku z numerem tematu naprawczego albo naprawy. DO DECYZJI CZŁOWIEKA.

WERDYKT: FAIL. Powód: K2 i K3 niespełnione (brak wektorów i testu N-turowego), K1 niepełne, K5 niespełnione (9 czerwonych testów w suite_g08/g11, bez decyzji o wyjątku). Obrona rundy 3 poprawnie naprawiła zarzuty 2-5 i 7 (zweryfikowane na kodzie), ale nie usunęła braków z K2/K3.

NASTĘPNY KROK: runda 4 Operatora (sonnet/medium wg dispatchu, z tym samym ID): (a) K2: gen-ekonomia.mjs z kodu pinu 07d2fbd72 (esbuild z git archive pinu poza repo) i tests/p6_ekonomia_vectors/ wg wzoru tests/p6_produkcja_vectors/gen-nauka.mjs; (b) K3: test N tur przez advance_turn na nowej grze z wektorami; (c) decyzja orkiestratora o 5 czerwonych testach g11 i 4 czerwonych g08 (pkt 1, pkt 8, p6_produkcja_nauka); (d) K1: pełna tabela web -> port z kolejnością faz; (e) bramki z dispatchu, pełne, z wynikiem każdej.
DEPLOY/PUSH: NIE WYKONANO

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-STOLICA-PIERWSZA-20261231
GOAL: Żadna cywilizacja nie ma miast-państw na mapie bez swojej stolicy: stolica powstaje zawsze pierwsza, a gdy nie powstanie, miasta-państwa tego typu nie powstają (odstępstwo od webu, pin 07d2fbd72, decyzja właściciela 2026-12-31, poz. 27).
ZMIANY/COMMIT: Stan oceniany: 122c41adac078cc503119bff2cfea621ad61b001 (gałąź claude-wip/d4-stolica), baza 9d4cc43d75 (merge-base potwierdzony). Zakres diff = allowlista: first_city.rs (+12), tests/p6_d4_capital_first.rs (nowy, 210 l.), tests/p6_d4_rival_distance.rs, tests/suites/g11.rs (+2, generowane), REJESTR-RUST.md (+7, wpis odstępstwa), dispatch. `git diff --check 9d4cc43d75 HEAD`: czysto. Brak zmian w gra/. Worktree FC (detached, 122c41ad) usunięty; prywatny CARGO_TARGET_DIR usunięty. Nie commitowano, nie pushowano.

TESTY (pomiar na 122c41ad, CARGO_BUILD_JOBS=1, toolchain 1.100.1):
- `suite_g11` (pełny binarny, `--test-threads` domyślne): 351 passed, 0 failed, 4 ignored, exit 0.
- `suite_g11` p6_d4_capital_first (3 testy): ok; wynik macierzy: "matrix: 48 games, 3 refused capitals, 9 dropped city states in the plan"; 0 naruszeń niezmiennika.
- `suite_g12` (pełny): 390 passed, 0 failed, exit 0 (w tym p6_d4_rival_distance: 2/2 ok, 8 przypadków webowych).
- `save_load`: 6 passed, 0 failed. `p4_save_load_bridge`: 65 passed, 0 failed.
- Mutacja (usunięty warunek `if is_city_state && !standing_capital_types.contains(&civ_id) { continue; }`, first_city.rs:473-475): `city_states_of_a_civilisation_are_not_founded_without_its_capital` FAILED ("city uMgungundlovu of civilisation zulusi stands without the capital of its type"). Przywrócono `git checkout`, drzewo czyste.
- `rustfmt --check --edition 2021` na first_city.rs, p6_d4_capital_first.rs, p6_d4_rival_distance.rs, suites/g11.rs: exit 0.
- `node tools/i18n/check-new-code-en.mjs --mode error ...`: new-code-en: 0 hit(s), 0 warning(s), 302 linii w 4 plikach, allowed 1.
- `python3 tests/suites/generate.py`: zapisano 0 plik(ów) (idempotentne).
- NIE ZMIERZONO w tej rundzie: pełny `cargo test` silnika (poza suite_g11/suite_g12/save_load/p4_save_load_bridge), testy client i view-model, `cargo clippy -D warnings`, `cargo fmt --check` całego crate (zrobiono tylko na zmienionych plikach). Powód: jednowątkowa kompilacja debug (ok. 5 min na cel), budżet rundy.

KRYTERIA KONCA (K1), pomiar na 122c41ad:
| # | kryterium | pomiar (polecenie i wynik) | wynik |
|---|-----------|----------------------------|-------|
| 1 | Każda ścieżka zakładania miast-państw z plik:linia i stosuje regułę | `grep -rn "push_city(\|spawn_pending_foreign_clusters(\|spawn_pending_same_type_rivals(" rust-port/engine/src`: start first_city.rs:135 (stolica gracza), :142 (rywale typu gracza, l. 349-426, push l. 416), :143 (klaster obcy, l. 453-560, push l. 520), :602 (miasto-bonusowe stolicy major, nie miasto-państwo, w grant_major_capital_bonuses l. 564-614). W locie: ai_turn_exec.rs exec_found_city (l. 548, push l. 595, is_capital false, wywołanie l. 677); ai_owner_list (l. 122-148) wyklucza kopie typu, więc miasta-państwa nie są zakładane w locie. spawn_pending_foreign_clusters wywoływana tylko z found_first_city (grep). Wpis REJESTR-RUST.md (sekcja 2026-12-31 D4 STOLICA) zgodny z kodem (zakresy z dokładnością do 1 wiersza, patrz nota). | spełnione |
| 2 | Na macierzy seedów i map (także wyspy 20%) brak miasta-państwa typu bez stolicy | p6_d4_capital_first::no_city_state_without_its_capital_on_the_matrix: 48 gier (Malenki, Mały × wyspy 20%, wyspy, kontynenty, pangea × ziarna 1-6), ok, 3 odrzucone stolice, 9 miast-państw typu w planie, 0 naruszeń. Trwała asercja w check_case p6_d4_rival_distance (8 przypadków webowych): ok. | spełnione |
| 3 | Gdy wszystkie stolice stoją, rozmieszczenie identyczne jak przed zmianą | suite_g11 351 ok, suite_g12 390 ok (w tym p6_d4_start_variants i porównania z webem 8 przypadków, zero rozbieżności). Jedyna zmiana zachowania to gałąź `continue`, która przy wszystkich stojących stolicach nie jest brana (standing_capital_types zawiera każdy typ z miastem-stolicą). Bezpośredniego porównania z 9d4cc43d75 nie wykonano. | spełnione (testy + rozumowanie) |
| 4 | Licznik niezmieszczonych cywilizacji bez zmian w sensie (żądane minus założone stolice) | count_unplaced_civilizations (first_city.rs:159-168) nietknięta w diff; p6_d4_capital_first::seed_three_keeps_the_unplaced_count... ok (requested - founded = 1 na ziarnie 3). | spełnione |
| 5 | Mutacja czerwieni test; sejw round-trip bez zmian | Mutacja: FAILED (patrz TESTY). save_load 6 ok; p4_save_load_bridge 65 ok. | spełnione |
| 6 | Odstępstwo dopisane do REJESTR-RUST.md | dyspozycje/rust-port/REJESTR-RUST.md, sekcja "2026-12-31 — D4 STOLICA-PIERWSZA", +7 linii (diff). | spełnione |

Kryteriów niezmierzalnych: brak.

OCENA ZARZUTOW (brak odpowiedzi autora; każdy liczony jak PRZYJMUJĘ; oceniany stan HEAD 122c41ad):
1. NAPRAW. Zarzut dotyczył 9aed077. W 122c41ad check_case (p6_d4_rival_distance.rs ok. l. 281-297) porównuje cities z expected (web bez odrzuconych miast-państw typu bez stolicy) przez `cities != expected`: kolejność i krotność sprawdzane. Test g12 zielony.
2. NAPRAW. Trwała asercja niezmiennika w check_case (p6_d4_rival_distance.rs, pętla po city states) jest; macierz 48 gier w p6_d4_capital_first.rs (wyspy 20%, wyspy, kontynenty, pangea) zmierzona: 3 odrzucone stolice, 9 miast-państw w planie, 0 naruszeń.
3. NAPRAW (z notą). Asercja kolejności assert_capital_precedes_its_city_states (p6_d4_capital_first.rs l. 136-159) działa na wszystkich grach macierzy i uwzględnia cluster_capital_owner_ids (w tym substytut z promocji, start_position.rs l. 433-446). Nota: nie stwierdzono, że któraś gra macierzy trafia w promocję; asercja dla promocji nie jest osobna. Nie blokuje.
4. NAPRAW. Komentarz first_city.rs l. 458-462 po angielsku; checker KOD-EN: 0 trafień.
5. NAPRAW. Doc `/// Positions the session refused...` stoi nad port_rejected (rival_distance.rs); HUMAN_OWNER (l. 165) ma własny doc.
6. NAPRAW (drobna nota). REJESTR podaje plik:linia. Zakresy są przesunięte o 1 wiersz: fn spawn_pending_same_type_rivals kończy się na l. 426 (REJESTR: 349-427), zapis stolicy to l. 521-523 (REJESTR: 522-524). Nie blokuje.
Zarzuty ODDAL: brak. DO DECYZJI CZLOWIEKA: brak (odstępstwo od webu zatwierdzone przez właściciela, poz. 27).

BLOKADY: brak blokad merytorycznych. Niezmierzone elementy bramek: patrz NIE ZMIERZONO w TESTY.
RUNDY: 1/10. Ostatni werdykt: PASS-WITH-NOTES.
NASTĘPNY KROK: integracja orkiestratora (push -fc przez kierownika wg dispatchu); opcjonalnie poprawić dwa zakresy linii w REJESTR-RUST.md (nie blokuje). Przed READY_FOR_DEPLOY potwierdzić pełny cargo test silnika, client, view-model i clippy, bo nie były uruchomione w tej rundzie.
DEPLOY/PUSH: NIE WYKONANO

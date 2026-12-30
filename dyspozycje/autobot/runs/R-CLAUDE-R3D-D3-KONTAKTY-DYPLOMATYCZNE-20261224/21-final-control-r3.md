# 21 — FINAL CONTROL, runda 3/5 — R-CLAUDE-R3D-D3-KONTAKTY-DYPLOMATYCZNE-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KONTAKTY-DYPLOMATYCZNE-20261224 (D3 SILNIK-DTO, poz. 55)
GOAL: lista dyplomacji (GetDiploList) pokazuje dokładnie państwa odkryte przez gracza według stanu sesji, osobno dla każdego fotela człowieka, jak web `getDiplomaticContacts` (`gra/src/main.ts:22523`, pin 07d2fbd72); w nowej grze po odkryciu sąsiada sąsiad jest na liście.

## Zakres badany

- Stan: `2f98e65aeff7fa74d1ee57289d26e34ca56794dc` (gałąź `claude-wip/d3-kontakty`), świeży worktree `--detach` w `/tmp/claude-0/s/895838939024/scratchpad/kontrola/fc-Y-DYPLOMATYCZNE-20261224-r3` (usunięty na końcu).
- Baza: `181a32b9d` (podgląd D6-52) jest przodkiem HEAD; `b400d2e06` (dispatch tematu) też. Zakres = `git diff 181a32b9d HEAD`.
- Allowlista (dispatch + dopisek 2) sprawdzona plik po pliku. Wszystkie zmienione pliki są w allowliście: `engine/src/bridge.rs`, `engine/src/domain/diplo_list_view.rs`, `engine/tests/diplo_list_kontakty_nowa_gra.rs` (nowy, wpięty w `tests/suites/g01.rs`), `engine/tests/diplo_list_view.rs`, `engine/tests/diplo_list_web_vectors.rs`, `engine/tests/suites/{README.md,g01..g12.rs}`, `view-model/src/diplo_list.rs`, `view-model/tests/diplo_list_dto.rs`, `src-tauri/frontend-v2/src/controller/diploList.ts`, `.../diploList.test.mjs`, `src/diploList.fixture.mjs`, generator D2 `runs/R-CLAUDE-R3D-D2-LISTA-DYPLOMACJI-MONTAZ-20261224/gen-lista-dyplomacji.rs` (dopisek 2), pliki `runs/R-CLAUDE-R3D-D3-KONTAKTY-...` (dopisek 2: lock i opakowanie fixture).
- Poza zakresem (brak zmian, potwierdzone diffem): `gra/`, `player_war_session.rs`, `render_frame.rs`, `render_payload.rs`, `main.ts`, `ui/**`, `WERSJE.md`, `playbook.json`, locales (klucz luki nie był w locales).
- `git diff --check 181a32b9d HEAD`: czysto (rc 0).
- Nie commitowano, nie pushowano, nie scalano, nie uruchamiano Tauri, `gra/` nietknięte.

## Tabela kryteriów (K1)

Kryteria z dispatchu (KRYTERIA KOŃCA 1-5) i z dopisków rund (dopisek 1: pkt 1-2 jako bramki tej rundy; pkt 3 jako krok przed publikacją; dopisek 2: allowlista, contactEstablished, stopki).

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1.1 Test nowej gry przez publiczne komendy: przed odkryciem bez sąsiada, po wejściu w widoczność z sąsiadem, po utracie widoczności dalej z nim, po save/load bez zmian | `cargo test --locked --test suite_g01` (CARGO_TARGET_DIR prywatny): `diplo_list_kontakty_nowa_gra::contact_appears_after_the_unit_sees_the_neighbour_and_survives_losing_sight ... ok`; grupa g01: 535 passed, 0 failed. Test używa new_game, found_first_city, select_unit, move_unit, advance_turn, save_json/load_json; kontakty nie są wpisywane ręcznie (odkrycie z `contacts_from_visibility`/`refresh_discovered`, asercja klucza w sejwie). | spełnione |
| K1.2 Dwa fotele człowieka: każdy widzi własne kontakty (stan przygotowany w teście) | `diplo_list_kontakty_nowa_gra::each_human_seat_lists_only_its_own_discovered_contacts ... ok` (w g01: 535 passed) | spełnione |
| K1.3 Wektory weba listy dyplomacji zielone w nowym kształcie, bez osłabienia asercji, zmienione wejścia wymienione | g01: `diplo_list_web_vectors::*` (tier, zaufanie, kolor, city_state_flag, partner_lists) ok. Diff `diplo_list_web_vectors.rs` (14 linii): zmienia tylko sposób zapisu wejścia (`merge_discovered` na sejwie zamiast płaskiej tablicy) i dodaje `.expect`; asercje bez zmian. Zmienione wejście: `partner_lists_match_the_web_on_every_vector` (kontakty fotela VIEWER). | spełnione |
| K1.4 Zły kształt → nazwany błąd; mutacje (stały fotel, powrót do odczytu płaskiego, użycie read_established) czerwienią testy | `malformed_contacts_entry_is_a_named_error_not_an_empty_list ... ok` (błąd zawiera `diplomaticallyDiscoveredOwners`). Mutacje (na kopii roboczej, po każdej przywrócono `git checkout`): M1 stały fotel `read_discovered(.., 1)`: `each_human_seat_...` FAILED. M2 odczyt płaski (tablica bez zagnieżdżenia): 15 FAILED (m.in. `contact_appears...`, `malformed...`, `each_human_seat...`, testy `diplo_list_view`). M3 `read_established` (po dodaniu importu w mutancie; pierwsza próba nie kompilowała się z powodu braku importu, poprawiona): `formal_contact_alone_...` FAILED, `each_human_seat...` FAILED, `malformed...` FAILED i kolejne. M4 `unwrap_or_default()` zamiast błędu: `malformed_contacts_entry_...` FAILED. | spełnione |
| K1.5 Państwo wyeliminowane i barbarzyńcy: zachowanie jak web albo jawna luka | Jawna luka: `barbarzyncy` (`GAP_BARBARZYNCY`, `view-model/src/diplo_list.rs:32`) i `eliminacjaWlascicieli` (`GAP_ELIMINACJA`, `:36`) pozostają w `KNOWN_DIPLO_LIST_GAPS`; komentarz `contacts_of` w `diplo_list_view.rs` jawnie nazywa lukę (migracja nie usuwa barbarzyńców/wyeliminowanych, `main.ts:46849-46851`). Brak testu runtime na tę ścieżkę (pomiar statyczny). | spełnione (jako jawna luka; pomiar statyczny) |
| D1.1 (dopisek 1, pkt 1) KOD-EN: 0 trafień na liniach commitów tematu | `node tools/i18n/check-new-code-en.mjs --base b400d2e06 --head HEAD --mode error` → `new-code-en: 0 hit(s); 4 warning(s); ... own commits 13`, rc 0. Ostrzeżenia nieblokujące (zarzuty 2, 3). `node --test tools/i18n/check-new-code-en.test.mjs`: 94 pass, 0 fail. | spełnione |
| D1.2 (dopisek 1, pkt 2) MSRV: `cargo +1.88.0 check --locked` bez `--all-targets` oraz własne pliki testów nie dodają błędu | `cargo +1.88.0 check --locked` (engine): rc 0. `cargo +1.88.0 check --locked --test suite_g01` (własne pliki testów): rc 0. Błąd E0716 w `p6_forced_war_g2.rs` jest poza tematem (opisany w dopisku). | spełnione |
| D1.3 (dopisek 1, pkt 3) konflikty z wip tylko w tests/suites | Nie jest kryterium tej rundy (dopisek: „krok przed publikacją"). Pomiar informacyjny: `git merge-tree --write-tree HEAD origin/rust-port-wip/civ3-claude-20261220` → konflikty tylko w `rust-port/engine/tests/suites/{README.md,g09.rs,g10.rs,g11.rs}`; kod D6 bez konfliktów. | poza K1 (zmierzone informacyjnie) |
| D2.1 (dopisek 2) allowlista i zakres | `git diff --name-only 181a32b9d HEAD` (wszystkie w allowliście, lista w sekcji „Zakres badany"); brak zmian w plikach poza zakresem. | spełnione |
| D2.2 (dopisek 2) contactEstablished: bez pola i bez luki w tym temacie | `git grep contactEstablished` w diffie tematu: brak; `KNOWN_DIPLO_LIST_GAPS` nie zawiera luki o tej nazwie. | spełnione |
| D2.3, D2.4 (dopisek 2) refresh_discovered per fotel; stopki commitów | Poza K1: `refresh_discovered` przekazane D6; stopki zmienia D3 przy publikacji (zarzut 4). | poza K1 |

Kryteria nie dające się zmierzyć: brak (K1.5 zmierzone statycznie, z tego powodu oznaczone).

## Bramki uzupełniające (dispatch „BRAMKI", pomiary FC)

- engine `--lib`: 270 passed, 0 failed.
- engine `suite_guard`: 7 passed; `python3 tests/suites/generate.py --check`: „OK: grupy i Cargo.toml zgodne z generatorem".
- engine `bridge_contract`: 66 passed.
- grupy `suite_g01` (diplo_list): 535 passed; `suite_g11` (w tym `p6_wojna_gracza`): 589 passed.
- view-model `cargo test --locked`: wszystkie binarki ok, rc 0.
- clippy `cargo +1.100.1 clippy --locked --all-targets -- -D warnings`: view-model rc 0; engine rc 0.
- `cargo fmt -- --check`: engine rc 0, view-model rc 0.
- frontend (`src-tauri/frontend-v2`, `npm ci` w worktree FC): `npm run typecheck` (tsc --noEmit) rc 0; `node --test src/controller/diploList.test.mjs`: 23 pass, 0 fail.
- Łańcuch fixture (zarzut 5, zrealizowany): generator (SHA-256 `0b1da8e5...` = manifest) z kopii locka w katalogu runs (SHA-256 `25f90295...` = manifest) → `steps.json` SHA-256 `017abc21...` (= manifest) → `opakuj-fixture-kontakty.py` → `fixture.mjs` SHA-256 `591006b1...` (= manifest), `cmp` z `src-tauri/frontend-v2/src/diploList.fixture.mjs`: identyczny.
- NIE SPRAWDZONO w tej rundzie FC (poza zakresem kryteriów, do wykonania przed integracją przez operatora/orkiestratora): pełny `node tools/bramki-przed-push.mjs`; `npm run check` we frontendzie; `node --test` wszystkich `*.test.mjs` (tylko `diploList.test.mjs`); `harness:*`. Stan „NIE SPRAWDZONO" oznacza brak wyniku, nie wynik zielony.

## Rozstrzygnięcie zarzutów

1. ODDAL. Zarzut stwierdza brak ustaleń do naprawy; pomiary K1 i bramek tego nie podważają. Brak zmian kodu.
2. ODDAL (nie blokuje). `GAP_KOLEJNOSC_PARTNEROW` i `GAP_FLAGA_MIASTA_STARTOWA` istnieją w bazie `181a32b9d` (`rust-port/view-model/src/diplo_list.rs:51,56`); nowe linie w `diplo_list_dto.rs:4,47,48` tylko je importują/odwołują. KOD-EN: 0 trafień blokujących, 4 ostrzeżenia (ten sam zbiór). Zmiana nazw stałych wykracza poza ten temat (wpływa na mirror frontowy i inne pliki); do rozważenia jako osobny temat.
3. ODDAL (nie blokuje). Literał `podsumowanieGracza` jest wartością kontraktu z silnikiem (nazwa luki z `KNOWN_DIPLO_LIST_GAPS`). Linia 5 fixtura ma `i18n-allow` z powodem; checker mimo to zgłasza ostrzeżenie (w trybie `error` 0 trafień blokujących). To obserwacja dla narzędzia, nie wada kodu tematu.
4. DO DECYZJI CZŁOWIEKA (przy publikacji, zgodnie z dopiskiem 2). Commit `15f4cd241` ma `Co-Authored-By: Claude <noreply@anthropic.com>` bez modelu, zgodnie z dispatchem. Commit `2f98e65ae` ma stopkę `Claude <model>`, zgodnie z atrybucją tej sesji. Rozbieżność trzeba rozstrzygnąć przy publikacji; FC nie commituje i nie zmienia stopek.
5. ODDAL (zarzut zdezaktualizowany). Odtworzenie zostało wykonane w tej rundzie w całości: `steps.json` i `fixture.mjs` mają SHA-256 z manifestu, a `cmp` jest identyczny. Kopia locka generatora leży w katalogu runs tematu (nie poza repo). Uwaga dokumentacyjna: `Cargo.toml` generatora istnieje tylko jako tekst w manifeście, nie jako plik w repo.

## Ustalenia

Brak ustaleń wymagających naprawy przed integracją. Uwagi nieblokujące: zarzuty 2 i 3 (ostrzeżenia KOD-EN), zarzut 4 (stopka, decyzja przy publikacji), bramki wymienione jako NIE SPRAWDZONO.

## Uwagi do integracji (poza tą rundą)

- Przed publikacją: scalenie z `origin/rust-port-wip/civ3-claude-20261220` (konflikty w `tests/suites` wymagają ponownego przebiegu generatora, dopisek 1 pkt 3) i pełny `node tools/bramki-przed-push.mjs` (nie wykonany przez FC).
- Kod D6 nie był zmieniany; `contacts_of` nie obsługuje ścieżek barbarzyńców i wyeliminowanych (jawna luka, K1.5).

RUNDY: 3/5
BLOKADY: brak blokad FC; bramki wymienione wyżej jako NIE SPRAWDZONO.
NASTĘPNY KROK: integracja po decyzji właściciela o stopkach (zarzut 4) i przed publikacją: scalenie z wip, generator, pełna bramka przed push.
DEPLOY/PUSH: NIE WYKONANO

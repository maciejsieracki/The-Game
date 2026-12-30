# DISPATCH — R-CLAUDE-R3D-D3-KONTAKTY-DYPLOMATYCZNE-20261224 (D3 SILNIK-DTO, pozycja 55)
MODEL: HAIKU, effort high. LIMIT: 5 rund.
WYZWALACZ: D6-52 zapisuje poznane państwa per fotel w kształcie webu ([[0,[100]]], numeracja webowa), a rust-port/engine/src/domain/diplo_list_view.rs:88-103 (contacts_of) czyta płaską listę id portu. Po wejściu D6-52 lista dyplomacji byłaby pusta. Orkiestrator scali D6-52 dopiero razem z tą poprawką.
BAZA: 181a32b9d = podgląd D6-52 (gałąź rust-port-wip/claude-d6-wojna-gracza-podglad, runda 2, przed Final Control). Kod D6 na tej bazie jest tylko do odczytu; wersja po FC zostanie dołączona przed publikacją.

## GOAL
Lista dyplomacji (GetDiploList) pokazuje dokładnie te państwa, które gracz odkrył według stanu sesji, osobno dla każdego fotela człowieka, jak web getDiplomaticContacts (main.ts:22523, pin 07d2fbd72). W zwykłej nowej grze po odkryciu sąsiada sąsiad jest na liście.

## NAJPIERW
1. Web (git show 07d2fbd72): main.ts:22523-22533, 10021-10060, 37305-37314, 46820-46867; game/diplomacy-layers.ts:253-266; miejsca dopisania kontaktu: main.ts:13300, 13324, 24735, 24767, 27499, 27552.
2. Port: domain/player_war_session.rs (read_discovered, read_established, refresh_discovered), diplo_list_view.rs, view-model/src/diplo_list.rs (GAP_KONTAKTY), src-tauri/frontend-v2/src/controller/diploList.ts i diploListMount.ts, diploList.fixture.mjs, testy diplo_list_view.rs, diplo_list_web_vectors.rs, diplo_list_dto.rs, bridge_contract.rs.

## ZADANIE
1. contacts_of zastąp przez player_war_session::read_discovered(&state.war.opaque, id fotela). JSON-a nie czytaj bezpośrednio. Id wynikowe są w numeracji portu (web + 1).
2. Zły kształt zapisu: nazwany błąd odpowiedzi, nie cicha pusta lista.
3. Zbiór „zobaczeni” (read_discovered) steruje listą; „formalny kontakt” (read_established) nie zmienia listy, jeśli web tak robi. Sprawdź i podaj linię.
4. Luka kontaktyDyplomatyczne znika z KNOWN_DIPLO_LIST_GAPS, dekodera frontu i fixture, jeśli test nowej gry dowodzi, że zapis działa. Zachowanie frontu przy pustej liście: jak web, bez komunikatu o luce.
5. Tabela w raporcie: każde miejsce weba, które dopisuje kontakt → czy port je ma. Brakujące zgłoś jako kandydatów D6 z linią; kodu D6 nie zmieniaj.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Test nowej gry przez publiczne komendy: przed odkryciem lista bez sąsiada, po wejściu w pole widzenia z sąsiadem, po utracie widoczności dalej z nim, po zapisie i wczytaniu bez zmian.
2. Dwa fotele człowieka: każdy widzi własne kontakty (stan przygotowany w teście).
3. Wektory weba listy dyplomacji zielone w nowym kształcie, bez osłabienia asercji; zmienione wejścia wymienione.
4. Zły kształt → nazwany błąd; mutacje (stały fotel, powrót do odczytu płaskiego, użycie read_established) czerwienią testy.
5. Państwo wyeliminowane i barbarzyńcy: zachowanie jak web albo jawna luka, jak dotąd.

## ALLOWLISTA
rust-port/engine/src/domain/diplo_list_view.rs, rust-port/view-model/src/{diplo_list.rs,validate.rs}, rust-port/engine/tests/diplo_list_* i tests/suites/* z generatora, nowy test w engine/tests, rust-port/view-model/tests/diplo_list_dto.rs, rust-port/engine/tests/bridge_contract.rs (tylko lista luk dyplomacji), rust-port/engine/src/bridge.rs (tylko przekazanie błędu w obsłudze GetDiploList, minimum linii), src-tauri/frontend-v2/src/controller/diploList*.{ts,mjs}, src/diploList.fixture.mjs i jego generator, locales tylko gdy klucz luki znika, runs/ tego ID.
NIE: gra/, player_war_session.rs i inny kod D6, render_frame.rs, render_payload.rs, main.ts, ui/** poza koniecznym usunięciem luki w diploListHud.ts (uzasadnij), WERSJE.md, playbook.json.

## BRAMKI
engine: --lib, suite_guard, bridge_contract, grupy z testami diplo_list i p6_wojna_gracza; view-model cargo test; clippy --all-targets -D warnings (1.100.1), fmt --check, cargo +1.88.0 check --locked; front: npm ci, tsc --noEmit, npm run check, node --test wszystkich *.test.mjs z src i tools; node tools/bramki-przed-push.mjs; git diff --check. PRZED i PO. Pliki pomocnicze: kontakty-* w scratchDir. Prywatny CARGO_TARGET_DIR usunięty po bramkach.
Merge-tree z wip: konflikty kodu D6 opisz, nie rozwiązuj.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test nowej gry nie może wpisywać kontaktów do stanu ręcznie; odkrycie ma powstać z komend. Zakaz „jak web” bez linii pinu.

## PROCEDURA PRZY FAIL
Kolejna runda na tym samym ID i gałęzi. Bez pushu, scalania, PR, natywnego uruchomienia Tauri i zmian w gra/.
# Stałe zapisy do każdego nowego dispatchu / operatorBrief
- WEB ROZSTRZYGA (dyspozycja właściciela 2026-12-24): zanim zadasz pytanie, sprawdź web na pinie 07d2fbd72 (git show / git grep gra/src). Jeśli web rozstrzyga, rób dokładnie jak web, bez pytania, i zapisz w raporcie plik:linia. DECISION_REQUIRED / „DO DECYZJI CZŁOWIEKA" tylko, gdy web sprawy nie rozstrzyga albo dotyczy rzeczy spoza gry. Pytanie „czy zrobić jak w webie" jest zakazane. Obowiązuje też Final Control.
- Nowy plik w engine/tests: python3 tests/suites/generate.py + suite_guard. Testy w grupie: cargo test --test suite_gNN.
- MSRV: cargo +1.88.0 check --locked.
- Przed końcem: git fetch, merge-tree z origin/rust-port-wip/civ3-claude-20261220, node tools/bramki-przed-push.mjs (1 = czerwone, 2 = niesprawdzone).
- Nowy krok/ścieżka CI: tools/bramki-przed-push.map.json. Nowy tools/dom-harness/run-*.mjs: do CI albo tools/dom-harness-ci-exceptions.json z powodem.
- Zakaz pkill/killall po wzorcu. Stopka: Co-Authored-By: Claude <noreply@anthropic.com>, bez modelu, rozstrzygnięte.
- Nowe literały MeshBatch: pole sort_point; HexDynDto: zloze_ukryte.
- Brzmienie ostateczne zasady WEB ROZSTRZYGA (zasada 13, CLAUDE.md na claude/rust-sivvrn 5dcd158c2): najpierw sprawdź kod gry webowej na pinie; jeśli jest tam konkretny sposób działania, przyjmij go bez pytania. Pytanie tylko przy konflikcie, nierozwiązanym problemie albo gdy web tego nie przedstawia.
- REGUŁA KOD-EN (wip od 25752064e): komentarze i nazwy testów w kodzie wyłącznie po angielsku, bez polskich znaków w kodzie; dane gry w kodzie: `i18n-allow: <powód>` albo wpis w tools/i18n/kod-en-dopuszczenia.tsv. Dotyczy linii z commitów tematu. Sprawdzenie: krok i18n-kod-en w node tools/bramki-przed-push.mjs. Raporty w runs/ dalej po polsku.
- Rust 1.100.1 do fmt i clippy (cargo +1.100.1 …), taki sam jak w CI.
- BRAMKI FRONTU (wip od f054416f0, D5-70): node tools/bramki-przed-push.mjs przy zmianie src-tauri/frontend-v2 lub locales uruchamia typecheck, typecheck:harness, check, harness:i18n, mutacje i harness kreatora (ok. 2-3 min); testy node frontu tylko z --pelne. Najpierw npm ci w src-tauri/frontend-v2 i piny weba; NIE SPRAWDZONO oznacza brak tych warunków, nie wynik zielony.
# DOPISEK DO DISPATCHU (dział D3, 2026-12-25 01:05 UTC; obowiązuje od Evaluatora r1)
Trzy blokady z 10-operator-r1.md pochodzą z bazy (podgląd D6-52) i nie blokują tematu:
1. KOD-EN: 99 trafień na liniach commitów D6. Liczą się tylko linie commitów tematu (po b400d2e06): 0 trafień wymagane.
2. cargo +1.88.0 check: E0716 w engine/tests/p6_forced_war_g2.rs:151, takie samo na b400d2e06. Zgłoszone D6. Temat ma nie dodać własnego błędu MSRV: sprawdź `cargo +1.88.0 check --locked` bez --all-targets oraz własne pliki testów.
3. Konflikty z wip tylko w tests/suites: generator po scaleniu z wersją D6-52 po Final Control.
Dołączenie tej wersji i powtórzenie bramek to krok przed publikacją, nie kryterium tej rundy.

# DOPISEK 2 (dział D3, 2026-12-25 03:40 UTC; obowiązuje od Final Control r2)
- Allowlista rozszerzona o testy city_panel_bridge_tests w rust-port/engine/src/bridge.rs (wejścia kontaktów, liczba luk, komentarz) oraz generator fixture w runs/ D2. Zgoda, zmiany są konieczne.
- Pole contactEstablished (web main.ts:8354) nie jest danymi listy cywilizacji: steruje audiencją i negocjacją. Dostarczy je poz. 41 DYPLOMACJA-KOSZYK-ZAPYTANIA. W tym temacie bez pola i bez luki.
- refresh_discovered odświeżające każdy fotel (web: tylko ME()): przekazane D6, nie dotyczy tematu.
- Stopki commitów zmieni dział D3 przy publikacji.
Te punkty nie są już decyzjami do zgłaszania.

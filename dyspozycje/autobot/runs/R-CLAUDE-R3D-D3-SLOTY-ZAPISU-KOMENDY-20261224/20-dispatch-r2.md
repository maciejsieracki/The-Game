# DISPATCH RUNDA 2/5 — R-CLAUDE-R3D-D3-SLOTY-ZAPISU-KOMENDY-20261224
WYZWALACZ: runda 1 Operatora: DECISION_REQUIRED (10-operator-r1.md). Backend gotowy (8dc061b35), brak frontu, blokada testu listy komend. 00-dispatch.md i 01-dopisek-dispatchu.md obowiązują dalej.

## Rozstrzygnięcia (dział D3)
1. Allowlista rozszerzona o rust-port/engine/tests/bridge_contract.rs: wyłącznie dopisanie sześciu nazw save_slots::* na końcu listy oczekiwanej w tauri_shell_wires_the_same_command_and_event_contract. Nic innego w tym pliku (inny temat D3 zmienia jego pozostałe części).
2. Stopka commitów: Co-Authored-By: Claude <noreply@anthropic.com>, bez nazwy modelu. Rozstrzygnięte, nie zgłaszać ponownie.

## ZADANIE
1. Punkt 1 rozstrzygnięć.
2. Front (kryterium 6): prawdziwa usługa w controller/saveSlots.ts nad transportem Tauri z walidacją odpowiedzi i LocalizedError, wpisy w controller/commands.ts i index.ts, saveSlots.test.mjs. SaveSlotsDto jest wypełniane w całości: `autosaves` (pusta lista albo slot 'autosave', zgodnie z tym, co web pokazuje bez FSA; linia pinu w raporcie) i `diskSlotPrefix`. Front umie też zapisać tekst do slotu, odczytać go i ustawić ostatnio grany.
3. Kryterium 5: zapis prawdziwej sesji (save_game) → write_save → read_save → load_game daje ten sam stan; test w src-tauri.
4. Kryterium 9: test odmowy na poziomie wywołania komendy z okna battle-panels i map3d, jeśli runtime testowy Tauri jest dostępny w zależnościach projektu; jeśli nie, test, że każda z sześciu komend woła ensure_main_window (mutacja usunięcia wywołania w jednej komendzie czerwieni).
5. Filtr listy po poprawności slotu: własny test (mutacja M3 ma czerwienić) albo usuń zdublowaną walidację.
6. seed w metadanych: sprawdź, czy zapis portu nie niesie ziarna w innym miejscu (stan sesji, start_plan, ustawienia nowej gry). Jeśli niesie, czytaj stamtąd; to samo dla mapSize, civId i worldType. Luka tylko z dowodem.
7. Dołącz świeży wip (git fetch; konflikt w kodzie rozwiąż z zachowaniem obu stron) i uruchom komplet bramek z 00, w tym front.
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

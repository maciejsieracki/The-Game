# DISPATCH — R-CLAUDE-R3D-D3-SLOTY-ZAPISU-KOMENDY-20261224 (D3 SILNIK-DTO, pozycja 42)
MODEL: HAIKU, effort high. LIMIT: 5 rund.
WYZWALACZ: okno wczytania i zapisu gry ma w porcie tylko atrapę (createMockSaveSlotsService, src-tauri/frontend-v2/src/controller/mockCatalog.ts:139). Powłoka nie ma komend slotów, a „ostatni zapis” żyje w localStorage (controller/saveLoad.ts:23), choć web trzyma dowolnie wiele zapisów.
BAZA: rodzic commitu dispatchu (świeży wip).

## GOAL
Powłoka Tauri trzyma zapisy gry w plikach i udostępnia je komendami: lista slotów z metadanymi, zapis do slotu, odczyt slotu, usunięcie, nowy identyfikator slotu, ostatnio grany. Reguły jak web gra/src/game/save.ts na pinie 07d2fbd72. Front ma prawdziwą usługę SaveSlotsService zamiast atrapy.

## NAJPIERW (web, git show 07d2fbd72)
1. gra/src/game/save.ts: SaveSlotMeta (:214), extractSaveContextFields (:230), buildSaveSlotMeta (:250), saveToLocal (:810), loadFromLocal (:899), listSaves (:974), deleteLocal (:1014), getLastPlayedSlotId (:1052), slotSlugFromLabel (:1089), uniqueSlotIdFromLabel (:1106), AUTOSAVE_SLOT_ID (:166). Do tego gra/src/ui/saveLoadDialog.ts i gra/src/game/fsa-autosave.ts (autosaves).
2. Port: src-tauri/src/settings.rs (wzór pliku w katalogu aplikacji, zapis i błędy), src-tauri/frontend-v2/src/controller/{saveSlots.ts,saveLoad.ts,commands.ts:94-104}, viewmodel/types.ts:1754-1779, ui/saveLoadDialog.ts, kształt zapisu portu (rust-port/engine/src/domain/save_load.rs).
3. Tabela w raporcie: pole SaveSlotMetaDto → skąd w zapisie portu; pole, którego zapis portu nie niesie, dostaje wartość zastępczą weba („—”, 0, '') i jest wymienione jako luka.

## ZADANIE
1. Nowy moduł src-tauri/src/save_slots.rs: logika na katalogu podanym parametrem (testowalna bez Tauri) i cienkie komendy: list_saves, write_save, read_save, delete_save, allocate_save_slot, set_last_played (nazwy z commands.ts, gdy już tam są). W lib.rs tylko `mod` i rejestracja w guarded_commands.
2. Bezpieczeństwo ścieżek: slot dopuszczony wyłącznie jako prosta nazwa (znaki, które daje slotSlugFromLabel, plus myślnik i sufiks czasu, oraz 'autosave'). Odrzuć separatory ścieżki, `..`, puste, za długie, nazwy zastrzeżone Windows i zaczynające się od `_`. Zapis atomowy (plik tymczasowy i zamiana), bez utraty poprzedniego zapisu przy błędzie.
3. Metadane w osobnym małym pliku obok zapisu jak web (:194); brak lub uszkodzenie metadanych → odczyt z pełnego zapisu; uszkodzony zapis nie psuje całej listy.
4. slotSlugFromLabel 1:1 z webem (NFD, znaki łączące, małe litery, 40 znaków, przypadek pusty; polskie „ł” zachowuje się jak w webie), z wektorami wygenerowanymi z weba.
5. Front: prawdziwa usługa w controller/saveSlots.ts nad transportem, z dekodowaniem i walidacją odpowiedzi. Montaż okna wczytania w main.ts i zmiana ui/** należą do D2: nie rób.
6. Zawartość zapisu przechodzi bez zmiany bajtu: front oddaje i dostaje tekst z save_game / load_game.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Każda komenda ma test na katalogu tymczasowym: droga poprawna i błąd nazwany (brak pliku, zły slot, uszkodzony plik, brak praw).
2. Test ucieczki ze ścieżki: co najmniej `../x`, `a/b`, `a\\b`, `C:x`, `CON`, pusty, 300 znaków; żaden nie tworzy, nie czyta i nie usuwa pliku.
3. Lista: kolejność i pomijanie nazw z `_` jak web; stary zapis bez metadanych i uszkodzony plik pokryte testem.
4. Wektory slugów z weba zielone; generator w repo odtwarza plik bajt w bajt.
5. Zapis → odczyt → load_game daje ten sam stan (test silnika lub src-tauri na prawdziwym zapisie).
6. Test usługi frontu: list, delete, allocate, błąd komendy jako LocalizedError; atrapa zostaje tylko do podglądu i testów.
7. Mutacje: usunięcie walidacji slotu, zapisu atomowego i filtra `_` czerwieni testy.
8. Diff lib.rs: tylko moduł i rejestracja.

## ALLOWLISTA
src-tauri/src/save_slots.rs, src-tauri/src/save_slots_tests.rs, src-tauri/src/lib.rs (tylko kryterium 8), src-tauri/build.rs, src-tauri/capabilities/** i src-tauri/permissions/** tylko gdy wymaga ich rejestracja komend, src-tauri/Cargo.toml i Cargo.lock tylko gdy zależność jest niezbędna (uzasadnij, licencja), src-tauri/frontend-v2/src/controller/{saveSlots.ts,saveSlots.test.mjs,commands.ts,index.ts,bridgeTypes*.ts}, src-tauri/frontend-v2/src/viewmodel/types.ts (tylko doprecyzowanie §6.15), pliki wektorów i generator obok testów, klucze błędów w locales jeśli wymaga ich LocalizedError, i18n/kod-en-dopuszczenia.tsv, tools/bramki-przed-push.map.json, .github/workflows/frontend-v2.yml tylko wpis nowego testu, runs/ tego ID.
NIE: gra/, rust-port/engine/src/** (w tym bridge.rs i render_frame.rs), main.ts, ui/**, gpu3d/**, render_payload*, WERSJE.md, playbook.json, *.md poza runs/. Równolegle biegną tematy D3 zmieniające engine_command i render_session w lib.rs: nie ruszaj tych funkcji.

## BRAMKI
src-tauri: cargo test --lib, clippy --all-targets -D warnings (1.100.1), fmt --check, cargo +1.88.0 check --locked; front: npm ci, tsc --noEmit, npm run check, node --test wszystkich *.test.mjs z src i tools; harness:i18n; node tools/bramki-przed-push.mjs; git diff --check. PRZED i PO dla testów istniejących.
Pliki pomocnicze: nazwy sloty-* w scratchDir. Prywatny CARGO_TARGET_DIR usunięty po bramkach.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz „jak web” bez linii pinu. Zakaz uznania testu ucieczki ze ścieżki za dowód, jeśli sprawdza tylko kod błędu, a nie brak skutku na dysku. Zakaz pominięcia luk w metadanych.

## PROCEDURA PRZY FAIL
Kolejna runda na tym samym ID i tej samej gałęzi. Bez pushu, scalania, PR, natywnego uruchomienia Tauri i zmian w gra/. Prawdziwych zapisów użytkownika nie dotykaj: testy tylko w katalogach tymczasowych.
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

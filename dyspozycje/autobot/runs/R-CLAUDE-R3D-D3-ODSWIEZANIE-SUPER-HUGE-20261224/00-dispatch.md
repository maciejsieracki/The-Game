# DISPATCH R-CLAUDE-R3D-D3-ODSWIEZANIE-SUPER-HUGE-20261224 (dział D3 SILNIK-DTO, pozycja 34)
RUNDA: 1/5. DATA: 2026-12-24. DOMAIN: GAME. ŚCIEŻKA: A (Workflow). MODEL: OPUS/low na wszystkich etapach.
WYZWALACZ: D3-24 po Final Control (ten sam koder); pomiar D2: na mapie 672x476 (release) jedno odświeżenie main ok. 2,4 s (get_state 0,4-0,5 s, render_session 1,9-2,0 s), na standardowej ok. 0,12 s. Idzie po każdym rozkazie z okna 3D.
BAZA: e94f98f973c6ba03b35a9f29607966f89b5dd3ce = wip + D3-24 z D3-8 (34e79a665) + D3-36/37 (05a3b8b66).

## KONTEKST (wstępny odczyt, do potwierdzenia)
- src-tauri/src/lib.rs: engine_command i render_session są synchronicznymi komendami Tauri (wątek główny powłoki); compose_render_session (:255) tworzy za każdym razem nowego RenderClient i woła on_session_created_for_generation oraz on_state_changed_for_generation (możliwe podwójne składanie mapy albo ramki), klonuje payloady; koder render_payload.rs.
- rust-port/engine/src/domain/roads.rs:97 collect_road_keys: liniowe szukanie powtórzeń, koszt kwadratowy; wołający render_frame.rs ok. :1608 ogranicza wejście do heksów z drogą.
- snapshot_map_of (render_frame.rs:489): liniowe szukanie ulepszeń usunął już D3-36; sprawdź, czy zostało inne miejsce o koszcie rosnącym szybciej niż liczba heksów.
- Podział z pozycją 7 DTO-DELTA: ta runda NIE zmienia kontraktu (ten sam układ 3, te same dane). Odczyt ramki bez mapy i delta należą do poz. 7.

## NAJPIERW
1. Profil PRZED w release na mapie 672x476 i 168x120, start i późna gra (drogi, ulepszenia): czas każdego kroku get_state i render_session (składanie mapy, ramki, klient, klony, koder, serializacja). Tabela: krok → ms → udział.
2. Ile razy na jedno odświeżenie składana jest mapa i ramka.
3. Jak web odświeża widok po rozkazie (pin 07d2fbd72): plik:linia.

## GOAL
Jedno odświeżenie widoku na największej mapie jest wielokrotnie szybsze i nie zatrzymuje wątku głównego powłoki, a front dostaje dokładnie te same dane co dziś.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Tabele z „NAJPIERW” w raporcie; ten sam pomiar PO, przebiegi na zmianę, mediany.
2. render_session na 672x476: co najmniej 3 razy szybciej niż PRZED na tej samej maszynie. Jeśli pomiar pokaże, że bez zmiany kontraktu to niemożliwe, raport podaje dolną granicę z rozbiciem na kroki i osiągnięty wynik; to nie jest powód do BLOCK.
3. Na 168x120 żaden krok nie jest wolniejszy o więcej niż 5 %.
4. Odpowiedzi get_state i render_session bajt w bajt równe PRZED na zestawie stanów (cztery typy świata, start i późna gra, drogi, ulepszenia, miasta, mgła).
5. collect_road_keys: koszt liniowy albo n log n, wynik i kolejność identyczne (w tym powtórzone klucze i klucze będące indeksami JS); test porównujący ze starą wersją na losowych danych i test liczby operacji albo czasu odporny na obciążoną maszynę.
6. engine_command i render_session nie wykonują pracy silnika na wątku głównym. Kolejność rozkazów i odpowiedzi zostaje jak dziś: rozkazy wysłane po kolei wykonują się po kolei, zdarzenia idą przed odpowiedzią, siege_answer i notify_state_changed w tej samej kolejności, brak zakleszczenia z oknem 3D (kolejność blokad opisana w raporcie). Test współbieżności.
7. Test wydajności z progiem opartym na zliczaniu pracy (np. liczba składań na odświeżenie), nie tylko na czasie.
8. Mutacje: podwójne składanie przywrócone, zgubiona droga, zamieniona kolejność rozkazów; każda czerwieni test.

## ALLOWLISTA
rust-port/engine/src/domain/roads.rs, render_frame.rs (tylko wydajność); rust-port/engine/tests/ (nowe pliki odswiezanie_*); rust-port/engine/tests/suites/* i Cargo.toml wyłącznie jako wynik generatora; rust-port/client/src/ i rust-port/client/tests/ (tylko to, co usuwa podwójną pracę, bez zmiany zachowania dla okna 3D); src-tauri/src/lib.rs (engine_command, handle_request, compose_render_session, render_session_response, render_session i ich testy), src-tauri/src/render_payload.rs (wydajność, drut bez zmian), nowe pliki testów w src-tauri/src; dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-ODSWIEZANIE-SUPER-HUGE-20261224/.
NIE: rust-port/engine/src/bridge.rs, view-model, src-tauri/frontend-v2/** (w tym main.ts; pracuje na nich D3-38), src-tauri/src/gpu3d/** (D1, D2; jeśli zmiana jest konieczna, opisz ją), rust-port/renderer, gra/, WERSJE.md, playbook.json.

## BRAMKI
engine: nowe testy w ich grupie, p4_364_render_frame, r3d_sejw_stan_3d, r3d_podswietlenie_budowy, suite_guard, bridge_contract, testy dróg, --lib; client cargo test; src-tauri cargo test --lib oraz payload_limit -- --ignored, cargo check --lib --features gpu3d i testy gpu3d, które działają bez okna; clippy --all-targets -D warnings i cargo fmt --check w zmienionych pakietach; cargo +1.88.0 check --locked; git diff --check. Wynik obok stanu PRZED.
PLIKI POMOCNICZE: tylko nazwy odsw-* w scratchDir; mutacje cofaj z kopii pliku, nie przez git checkout. CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR, usunięty po bramkach.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz podania przyspieszenia bez pomiaru PRZED i PO w release na tej samej maszynie, na zmianę, z obciążeniem maszyny obok. Zakaz „te same dane” bez porównania bajtów odpowiedzi. Raport etapu zapisz do pliku w runDir.

## PROCEDURA PRZY FAIL
Konkretny defekt i poprawka, to samo ID i ta sama gałąź; po 5 rundach LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9. Bez pushu, merge, PR i deployu; bez uruchamiania natywnej aplikacji.

# Stałe zapisy do każdego nowego dispatchu / operatorBrief
- WEB ROZSTRZYGA (dyspozycja właściciela 2026-12-24): zanim zadasz pytanie, sprawdź web na pinie 07d2fbd72 (git show / git grep gra/src). Jeśli web rozstrzyga, rób dokładnie jak web, bez pytania, i zapisz w raporcie plik:linia. DECISION_REQUIRED / „DO DECYZJI CZŁOWIEKA" tylko, gdy web sprawy nie rozstrzyga albo dotyczy rzeczy spoza gry. Pytanie „czy zrobić jak w webie" jest zakazane. Obowiązuje też Final Control.
- Nowy plik w engine/tests: python3 tests/suites/generate.py + suite_guard. Testy w grupie: cargo test --test suite_gNN.
- MSRV: cargo +1.88.0 check --locked.
- Przed końcem: git fetch, merge-tree z origin/rust-port-wip/civ3-claude-20261220, node tools/bramki-przed-push.mjs (1 = czerwone, 2 = niesprawdzone).
- Nowy krok/ścieżka CI: tools/bramki-przed-push.map.json. Nowy tools/dom-harness/run-*.mjs: do CI albo tools/dom-harness-ci-exceptions.json z powodem.
- Zakaz pkill/killall po wzorcu. Stopka: Co-Authored-By: Claude <noreply@anthropic.com>, bez modelu, rozstrzygnięte.
- Nowe literały MeshBatch: pole sort_point; HexDynDto: zloze_ukryte.
- Brzmienie ostateczne zasady WEB ROZSTRZYGA (zasada 13, CLAUDE.md na claude/rust-sivvrn 5dcd158c2): najpierw sprawdź kod gry webowej na pinie; jeśli jest tam konkretny sposób działania, przyjmij go bez pytania. Pytanie tylko przy konflikcie, nierozwiązanym problemie albo gdy web tego nie przedstawia.
